import { and, eq } from "drizzle-orm";
import type { DB } from "@/lib/db";
import { applicationSteps } from "@/lib/db/schema";
import { nextId } from "@/lib/ids";

export const STEP_KEYS = [
  "review_fit",
  "generate_docs",
  "review_docs",
  "fill_application",
  "submit",
  "set_followup",
] as const;
export type StepKey = (typeof STEP_KEYS)[number];

export type Step = typeof applicationSteps.$inferSelect;

export function ensureSteps(database: DB, jobId: string): void {
  const existing = new Set(
    database.select().from(applicationSteps).where(eq(applicationSteps.jobId, jobId)).all().map((s) => s.stepKey)
  );
  for (const key of STEP_KEYS) {
    if (!existing.has(key)) {
      database.insert(applicationSteps).values({ id: nextId(database, "STP"), jobId, stepKey: key }).run();
    }
  }
}

export function getSteps(database: DB, jobId: string): Step[] {
  const rows = database.select().from(applicationSteps).where(eq(applicationSteps.jobId, jobId)).all();
  return [...rows].sort((a, b) => STEP_KEYS.indexOf(a.stepKey as StepKey) - STEP_KEYS.indexOf(b.stepKey as StepKey));
}

export function completeStep(database: DB, jobId: string, stepKey: StepKey, now: string): void {
  database
    .update(applicationSteps)
    .set({ status: "done", completedAt: now })
    .where(and(eq(applicationSteps.jobId, jobId), eq(applicationSteps.stepKey, stepKey)))
    .run();
}

export function nextPendingStep(steps: Step[]): Step | undefined {
  return steps.find((s) => s.status === "pending");
}

export function allDone(steps: Step[]): boolean {
  return steps.length > 0 && steps.every((s) => s.status !== "pending");
}
