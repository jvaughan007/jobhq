import { eq } from "drizzle-orm";
import type { DB } from "@/lib/db";
import { jobs } from "@/lib/db/schema";
import { nextId } from "@/lib/ids";
import {
  deriveStage,
  derivePriority,
  computeGhostRisk,
  matchKey,
  type GhostRisk,
} from "@/lib/scoring";

export type AddJobInput = {
  company: string;
  role: string;
  url?: string | null;
  location?: string | null;
  workMode?: string | null;
  compMin?: number | null;
  compMax?: number | null;
  source?: string | null;
  score?: number | null;
  likelihood?: "high" | "medium" | "low" | null;
  rationale?: string | null;
  notes?: string | null;
  ghostJobRiskFloor?: GhostRisk;
};

export type AddJobResult = { action: "created" | "repost"; id: string };

function findExisting(database: DB, input: AddJobInput) {
  if (input.url) {
    const byUrl = database.select().from(jobs).where(eq(jobs.url, input.url)).get();
    if (byUrl) return byUrl;
  }
  const key = matchKey(input.company, input.role);
  return database
    .select()
    .from(jobs)
    .all()
    .find((j) => matchKey(j.company, j.role) === key);
}

export function addJob(database: DB, input: AddJobInput, now: string): AddJobResult {
  // Atomic find-or-insert: the Scout writes from a separate process, so the
  // dedup check and the write must not interleave with another writer.
  return database.transaction(() => addJobInner(database, input, now));
}

function addJobInner(database: DB, input: AddJobInput, now: string): AddJobResult {
  const existing = findExisting(database, input);

  if (existing) {
    const history: string[] = JSON.parse(existing.repostHistory || "[]");
    history.push(now);
    const timesSeen = existing.timesSeen + 1;
    const ghostJobRisk = computeGhostRisk({
      timesSeen,
      firstSeenAt: existing.firstSeenAt,
      lastSeenAt: now,
      floor: existing.ghostJobRisk as GhostRisk,
    });
    database
      .update(jobs)
      .set({
        timesSeen,
        lastSeenAt: now,
        repostHistory: JSON.stringify(history),
        ghostJobRisk,
      })
      .where(eq(jobs.id, existing.id))
      .run();
    return { action: "repost", id: existing.id };
  }

  const score = input.score ?? null;
  const stage = deriveStage(score);
  const id = nextId(database, "JOB");
  const ghostJobRisk = computeGhostRisk({
    timesSeen: 1,
    firstSeenAt: now,
    lastSeenAt: now,
    floor: input.ghostJobRiskFloor,
  });

  database
    .insert(jobs)
    .values({
      id,
      company: input.company,
      role: input.role,
      url: input.url ?? null,
      location: input.location ?? null,
      workMode: input.workMode ?? null,
      compMin: input.compMin ?? null,
      compMax: input.compMax ?? null,
      source: input.source ?? null,
      score,
      likelihood: input.likelihood ?? null,
      rationale: input.rationale ?? null,
      notes: input.notes ?? null,
      stage,
      priority: derivePriority(stage, score),
      firstSeenAt: now,
      lastSeenAt: now,
      timesSeen: 1,
      repostHistory: "[]",
      ghostJobRisk,
      qualifiedAt: stage === "qualified" ? now : null,
    })
    .run();

  return { action: "created", id };
}
