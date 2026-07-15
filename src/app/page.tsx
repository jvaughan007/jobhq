import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { sessions as sessionsTable, jobs as jobsTable } from "@/lib/db/schema";
import { listFollowupsDue, listJobs, stageCounts } from "@/lib/queries";
import { getDailyGoal, getSetting, setSetting } from "@/lib/settings";
import { getToday } from "@/lib/sessions";
import { computeStreak } from "@/lib/streak";
import { weekStats } from "@/lib/stats";
import { ensureDefaultProfile } from "@/lib/profiles";
import { TodayScreen, type TodayData } from "@/components/screens/today";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Today" };

function dayDiff(fromDate: string, toDate: string): number {
  return Math.round((Date.parse(toDate) - Date.parse(fromDate)) / 86_400_000);
}

export default function HomePage() {
  // First run: route to the guided setup until it's been completed once.
  // Installs that predate onboarding (they already have jobs) are grandfathered.
  if (getSetting(db, "onboarding_complete") !== "1") {
    const hasJobs = db.select({ id: jobsTable.id }).from(jobsTable).limit(1).all().length > 0;
    if (hasJobs) setSetting(db, "onboarding_complete", "1");
    else redirect("/onboarding");
  }
  ensureDefaultProfile(db);
  const now = new Date().toISOString();
  const todayStr = now.slice(0, 10);

  // Today is the user-level command center: greeting + stats span the WHOLE search
  // (all profiles), independent of the active profile. The active profile only
  // scopes the Jobs pipeline and Find Jobs.
  const counts = stageCounts(db, { allProfiles: true });
  const qualified = counts.qualified ?? 0;
  const applied = counts.applied ?? 0;
  const interviewing = (counts.interview ?? 0) + (counts.offer ?? 0);
  const hasAnyJobs = Object.values(counts).some((n) => n > 0);
  const ws = weekStats(db, now);

  const goal = getDailyGoal(db);
  const session = getToday(db, todayStr);
  const nextQualified = listJobs(db, "qualified")[0] ?? null;
  const allSessions = db.select().from(sessionsTable).all();
  const streak = computeStreak(
    allSessions.map((s) => ({ date: s.date, goal: s.goal, completedCount: s.completedCount })),
    todayStr
  );

  const followups = listFollowupsDue(db, todayStr)
    .map((j) => {
      const overdue = (j.followUpAt ?? "") < todayStr;
      const d = j.followUpAt ? dayDiff(j.followUpAt.slice(0, 10), todayStr) : 0;
      return {
        id: j.id,
        role: `${j.company} — ${j.role}`,
        note: overdue ? `Overdue by ${d} day${d === 1 ? "" : "s"}` : "Due today",
        tone: (overdue ? "danger" : "warn") as "danger" | "warn",
      };
    });

  const date = new Date(now).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });

  const data: TodayData = {
    name: getSetting(db, "user_name") ?? "there",
    dateLine: `${date} · ${qualified} ${qualified === 1 ? "job" : "jobs"} ready to review`,
    stats: [
      { label: "Qualified", value: String(qualified), sub: "ready to review", subClass: "text-text3" },
      { label: "Applied", value: String(applied), sub: `${ws.replies} replies (7d)`, subClass: "text-text3" },
      { label: "Interviewing", value: String(interviewing), sub: "active", subClass: "text-text3" },
      { label: "This week", value: String(ws.apps), sub: "applications", subClass: "text-text3" },
    ],
    goalValue: session?.goal ?? goal,
    goalDone: session?.completedCount ?? 0,
    sessionStarted: !!session,
    streak,
    qualifiedCount: qualified,
    nextUp: nextQualified ? { id: nextQualified.id, company: nextQualified.company, role: nextQualified.role } : null,
    followups,
  };

  return <TodayScreen state={hasAnyJobs ? "ready" : "empty"} data={data} />;
}
