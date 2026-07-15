import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getJob, updateStage } from "@/lib/queries";
import { ensureSteps, completeStep, type StepKey, STEP_KEYS } from "@/lib/steps";
import { incrementCompleted, getOrCreateToday } from "@/lib/sessions";
import { evaluateMilestones } from "@/lib/milestones";
import { getDailyGoal } from "@/lib/settings";
import { badRequest, notFoundJson } from "@/lib/api";

export async function POST(
  _req: NextRequest,
  ctx: { params: Promise<{ id: string; stepKey: string }> }
) {
  const { id, stepKey } = await ctx.params;
  if (!STEP_KEYS.includes(stepKey as StepKey)) return badRequest("bad step");
  const job = getJob(db, id);
  if (!job) return notFoundJson();

  const now = new Date().toISOString();
  const today = now.slice(0, 10);
  let awarded: string[] = [];

  // Submit fans out into several writes (step, stage, session count, milestones) —
  // they must land together or not at all.
  db.transaction(() => {
    ensureSteps(db, id);
    completeStep(db, id, stepKey as StepKey, now);
    if (stepKey === "submit") {
      updateStage(db, id, "applied", now);
      // A session may not have been explicitly started — count the win anyway.
      getOrCreateToday(db, today, getDailyGoal(db), now);
      incrementCompleted(db, today, now);
      awarded = evaluateMilestones(db, now);
    }
  });
  return NextResponse.json({ ok: true, awarded });
}
