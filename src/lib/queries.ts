import { and, eq } from "drizzle-orm";
import type { DB } from "@/lib/db";
import { jobs } from "@/lib/db/schema";
import type { Stage } from "@/lib/scoring";

export type Job = typeof jobs.$inferSelect;

// Active views exclude archived rows. Archived jobs are NEVER deleted — they stay
// for history and so the Scout's dedup still blocks them from re-surfacing.
export function listJobs(database: DB, stage?: Stage): Job[] {
  const conds = [eq(jobs.archived, 0)];
  if (stage) conds.push(eq(jobs.stage, stage));
  const rows = database.select().from(jobs).where(and(...conds)).all();
  return rows.sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
}

// Profile-scoped, active-only listing for the redesigned pipeline. When
// allProfiles is true the profile filter is dropped (the "All profiles" view).
export function listJobsScoped(
  database: DB,
  opts: { profileId?: string; stage?: Stage; allProfiles?: boolean } = {}
): Job[] {
  const conds = [eq(jobs.archived, 0)];
  if (opts.stage) conds.push(eq(jobs.stage, opts.stage));
  if (!opts.allProfiles && opts.profileId) conds.push(eq(jobs.profileId, opts.profileId));
  return database
    .select()
    .from(jobs)
    .where(and(...conds))
    .all()
    .sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
}

// Non-archived job counts per stage for a profile (Today stat cards).
export function stageCounts(
  database: DB,
  opts: { profileId?: string; allProfiles?: boolean } = {}
): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const j of listJobsScoped(database, opts)) counts[j.stage] = (counts[j.stage] ?? 0) + 1;
  return counts;
}

export function listArchived(database: DB): Job[] {
  return database
    .select()
    .from(jobs)
    .where(eq(jobs.archived, 1))
    .all()
    .sort((a, b) => (b.archivedAt ?? "").localeCompare(a.archivedAt ?? ""));
}

export function getJob(database: DB, id: string): Job | undefined {
  return database.select().from(jobs).where(eq(jobs.id, id)).get();
}

// Archive instead of delete. Reversible. Preserves the row (and dedup).
export function setArchived(database: DB, id: string, archived: boolean, now: string): Job | undefined {
  database
    .update(jobs)
    .set({ archived: archived ? 1 : 0, archivedAt: archived ? now : null })
    .where(eq(jobs.id, id))
    .run();
  return getJob(database, id);
}

export function setFollowup(database: DB, id: string, date: string): Job | undefined {
  database.update(jobs).set({ followUpAt: date }).where(eq(jobs.id, id)).run();
  return getJob(database, id);
}

const OPEN_EXCLUDED: Stage[] = ["rejected", "closed", "skip"];

export function listFollowupsDue(database: DB, today: string): Job[] {
  return database
    .select()
    .from(jobs)
    .all()
    .filter((j) => !j.archived && !!j.followUpAt && j.followUpAt <= today && !OPEN_EXCLUDED.includes(j.stage as Stage))
    .sort((a, b) => (a.followUpAt ?? "").localeCompare(b.followUpAt ?? ""));
}

const CLOSED: Stage[] = ["rejected", "closed", "offer"];

export function updateStage(database: DB, id: string, stage: Stage, now: string): Job | undefined {
  const patch: Partial<Job> = { stage };
  if (stage === "applied") patch.appliedAt = now;
  if (CLOSED.includes(stage)) patch.closedAt = now;
  if (stage === "qualified") patch.qualifiedAt = now;
  database.update(jobs).set(patch).where(eq(jobs.id, id)).run();
  return getJob(database, id);
}
