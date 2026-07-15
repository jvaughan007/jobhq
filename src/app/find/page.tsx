import type { Metadata } from "next";
import { db } from "@/lib/db";
import { jobs } from "@/lib/db/schema";
import { and, eq, gte, sql } from "drizzle-orm";
import { ensureDefaultProfile, getActiveProfile, parseCriteria } from "@/lib/profiles";
import { getAgentModel } from "@/lib/settings";
import { FindJobsScreen } from "@/components/screens/find-jobs";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Find Jobs" };

// The sourcing trigger screen, scoped to the active profile. The app is
// deterministic — it hands the user the Scout command and shows the real
// results of the latest run from the database.
export default function FindPage() {
  ensureDefaultProfile(db);
  const active = getActiveProfile(db);
  const c = active ? parseCriteria(active) : {};
  const parts: string[] = [];
  if (c.roleIncludes?.length) parts.push(c.roleIncludes.slice(0, 2).join(" / "));
  if (c.compMin) parts.push(`$${Math.round(c.compMin / 1000)}k floor`);
  if (c.remote) parts.push("Remote");
  const criteriaSummary = parts.join(" · ") || "No criteria set yet — add some in Profiles";

  // The Worker command pattern, mirrored for the Scout. ANTHROPIC_API_KEY is
  // unset in a subshell so Claude Code uses the subscription, not an env key.
  // Per-agent model override comes from onboarding; empty = orchestrator
  // default. getAgentModel re-validates the charset (shell-safe by construction).
  const scoutModel = getAgentModel(db, "scout_model");
  const modelFlag = scoutModel ? ` --model ${scoutModel}` : "";
  const scoutCommand = `cd ${process.cwd()} && (unset ANTHROPIC_API_KEY; claude -p "$(cat scout/scout-playbook.md)"${modelFlag})`;

  // "Last 24 hours" is computed in SQL so the page render stays pure. Only
  // qualified roles (score ≥ threshold) are ever shown as results — sub-threshold
  // roles exist solely for dedup and never surface.
  const conds = [
    eq(jobs.archived, 0),
    eq(jobs.stage, "qualified"),
    gte(jobs.createdAt, sql<string>`datetime('now', '-1 day')`),
  ];
  if (active) conds.push(eq(jobs.profileId, active.id));
  const recentJobs = db
    .select()
    .from(jobs)
    .where(and(...conds))
    .all()
    .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""))
    .slice(0, 8)
    .map((j) => ({ id: j.id, company: j.company, role: j.role, source: j.source, score: j.score, stage: j.stage }));

  return (
    <FindJobsScreen
      profileName={active?.name ?? "your active profile"}
      criteriaSummary={criteriaSummary}
      scoutCommand={scoutCommand}
      recentJobs={recentJobs}
      recentWindowLabel="(last 24 hours)"
    />
  );
}
