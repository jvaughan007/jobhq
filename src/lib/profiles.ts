import { and, eq, sql } from "drizzle-orm";
import type { DB } from "@/lib/db";
import { profiles, jobs } from "@/lib/db/schema";
import { nextId } from "@/lib/ids";

/** Search criteria a Query Profile feeds to the Scout. All fields optional. */
export interface ProfileCriteria {
  queries?: string[];
  keywordsAny?: string[];
  roleIncludes?: string[];
  excludeTitles?: string[];
  lanes?: string[];
  compMin?: number;
  locations?: string[];
  remote?: boolean;
  scoringNotes?: string;
}

export type Profile = typeof profiles.$inferSelect;

export interface ProfileInput {
  name: string;
  careerDirection?: string;
  baseResumePath?: string;
  skills?: string;
  criteria?: ProfileCriteria;
}

const now = () => sql`(datetime('now'))`;

/** All non-archived profiles, active first then by name. */
export function listProfiles(database: DB, opts: { includeArchived?: boolean } = {}): Profile[] {
  const rows = database.select().from(profiles).all();
  return rows
    .filter((p) => opts.includeArchived || !p.archived)
    .sort((a, b) => b.isActive - a.isActive || a.name.localeCompare(b.name));
}

export function getProfile(database: DB, id: string): Profile | undefined {
  return database.select().from(profiles).where(eq(profiles.id, id)).get();
}

/** The active profile (the one the Scout runs and the pipeline scopes to). */
export function getActiveProfile(database: DB): Profile | undefined {
  return database.select().from(profiles).where(eq(profiles.isActive, 1)).get();
}

/** Make `id` the sole active profile (atomic flip). */
export function setActiveProfile(database: DB, id: string): void {
  database.transaction((tx) => {
    tx.update(profiles).set({ isActive: 0 }).run();
    tx.update(profiles).set({ isActive: 1, updatedAt: now() }).where(eq(profiles.id, id)).run();
  });
}

export function createProfile(database: DB, input: ProfileInput, makeActive = false): Profile {
  const id = nextId(database, "PRF");
  database
    .insert(profiles)
    .values({
      id,
      name: input.name,
      careerDirection: input.careerDirection ?? null,
      baseResumePath: input.baseResumePath ?? null,
      skills: input.skills ?? null,
      criteria: JSON.stringify(input.criteria ?? {}),
      isActive: 0,
    })
    .run();
  if (makeActive) setActiveProfile(database, id);
  return getProfile(database, id)!;
}

export function updateProfile(
  database: DB,
  id: string,
  patch: Partial<Omit<ProfileInput, "criteria">> & { criteria?: ProfileCriteria }
): void {
  const set: Record<string, unknown> = { updatedAt: now() };
  if (patch.name !== undefined) set.name = patch.name;
  if (patch.careerDirection !== undefined) set.careerDirection = patch.careerDirection;
  if (patch.baseResumePath !== undefined) set.baseResumePath = patch.baseResumePath;
  if (patch.skills !== undefined) set.skills = patch.skills;
  if (patch.criteria !== undefined) set.criteria = JSON.stringify(patch.criteria);
  database.update(profiles).set(set).where(eq(profiles.id, id)).run();
}

/** Archive (never hard-delete). Re-points the active flag to another profile if needed. */
export function archiveProfile(database: DB, id: string): void {
  // Archiving and re-pointing the active flag must be atomic, or a crash could
  // leave the app with no active profile.
  database.transaction(() => {
    database
      .update(profiles)
      .set({ archived: 1, archivedAt: now(), isActive: 0, updatedAt: now() })
      .where(eq(profiles.id, id))
      .run();
    if (!getActiveProfile(database)) {
      const next = listProfiles(database)[0];
      if (next) setActiveProfile(database, next.id);
    }
  });
}

/** Copy a profile (résumé + criteria) under a new name; not active by default. */
export function duplicateProfile(database: DB, id: string, newName: string): Profile {
  const src = getProfile(database, id);
  if (!src) throw new Error(`No profile ${id}`);
  return createProfile(database, {
    name: newName,
    careerDirection: src.careerDirection ?? undefined,
    baseResumePath: src.baseResumePath ?? undefined,
    skills: src.skills ?? undefined,
    criteria: parseCriteria(src),
  });
}

export function parseCriteria(p: Profile): ProfileCriteria {
  try {
    return JSON.parse(p.criteria) as ProfileCriteria;
  } catch {
    return {};
  }
}

/** Count of non-archived jobs scoped to a profile (for the Queries list). */
export function profileJobCount(database: DB, id: string): number {
  const row = database.get<{ n: number }>(
    sql`SELECT COUNT(*) AS n FROM ${jobs} WHERE ${jobs.profileId} = ${id} AND ${jobs.archived} = 0`
  );
  return row?.n ?? 0;
}

/**
 * Ensure at least one profile exists. Seeds a default "My Search" profile (active)
 * and backfills any job with a null profile_id onto it. Idempotent — safe to call
 * on every startup. Used by migration backfill and first-run.
 */
export function ensureDefaultProfile(database: DB): Profile {
  const existing = listProfiles(database, { includeArchived: true });
  let active = existing.find((p) => p.isActive) ?? existing[0];
  if (!active) {
    active = createProfile(database, { name: "My Search", careerDirection: "General job search" }, true);
  } else if (!getActiveProfile(database)) {
    setActiveProfile(database, active.id);
  }
  database
    .update(jobs)
    .set({ profileId: active.id })
    .where(and(sql`${jobs.profileId} IS NULL`))
    .run();
  return getActiveProfile(database)!;
}
