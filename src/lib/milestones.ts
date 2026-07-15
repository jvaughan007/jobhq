import type { DB } from "@/lib/db";
import { jobs, milestones, sessions } from "@/lib/db/schema";
import { computeStreak } from "@/lib/streak";

export const MILESTONE_LABELS: Record<string, string> = {
  first_app: "First Application",
  ten_apps: "10 Applications",
  twenty_five_apps: "25 Applications",
  seven_day_streak: "7-Day Streak",
  first_interview: "First Interview",
  first_offer: "First Offer",
};

export function getEarned(database: DB): string[] {
  return database.select().from(milestones).all().map((m) => m.key);
}

export function evaluateMilestones(database: DB, now: string): string[] {
  // Milestones are lifetime achievements (insert-only, never revoked), so
  // archived jobs still count: an application or interview happened even if
  // the job was archived later.
  const all = database.select().from(jobs).all();
  const applied = all.filter((j) => j.appliedAt).length;
  const interviews = all.filter((j) => j.stage === "interview").length;
  const offers = all.filter((j) => j.stage === "offer").length;
  const sess = database.select().from(sessions).all();
  const streak = computeStreak(
    sess.map((s) => ({ date: s.date, goal: s.goal, completedCount: s.completedCount })),
    now.slice(0, 10)
  );

  const shouldHave: string[] = [];
  if (applied >= 1) shouldHave.push("first_app");
  if (applied >= 10) shouldHave.push("ten_apps");
  if (applied >= 25) shouldHave.push("twenty_five_apps");
  if (streak >= 7) shouldHave.push("seven_day_streak");
  if (interviews >= 1) shouldHave.push("first_interview");
  if (offers >= 1) shouldHave.push("first_offer");

  const earned = new Set(getEarned(database));
  const newly: string[] = [];
  for (const key of shouldHave) {
    if (!earned.has(key)) {
      database.insert(milestones).values({ key, earnedAt: now }).onConflictDoNothing().run();
      newly.push(key);
    }
  }
  return newly;
}
