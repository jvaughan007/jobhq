import { eq } from "drizzle-orm";
import type { DB } from "@/lib/db";
import { sessions } from "@/lib/db/schema";
import { nextId } from "@/lib/ids";

export type Session = typeof sessions.$inferSelect;

export function getToday(database: DB, date: string): Session | undefined {
  return database.select().from(sessions).where(eq(sessions.date, date)).get();
}

export function getOrCreateToday(database: DB, date: string, goal: number, now: string): Session {
  const existing = getToday(database, date);
  if (existing) return existing;
  const id = nextId(database, "SES");
  database.insert(sessions).values({ id, date, goal, completedCount: 0, status: "active", startedAt: now }).run();
  return getToday(database, date)!;
}

export function incrementCompleted(database: DB, date: string, now: string): Session | undefined {
  // Read-modify-write must be atomic — the Worker CLI and the app can both
  // touch today's session.
  return database.transaction(() => {
    const s = getToday(database, date);
    if (!s) return undefined;
    const completedCount = s.completedCount + 1;
    const reachedGoal = completedCount >= s.goal;
    database
      .update(sessions)
      .set({
        completedCount,
        status: reachedGoal ? "complete" : s.status,
        endedAt: reachedGoal ? now : s.endedAt,
      })
      .where(eq(sessions.date, date))
      .run();
    return getToday(database, date);
  });
}
