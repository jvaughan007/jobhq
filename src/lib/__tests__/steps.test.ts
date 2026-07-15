import { describe, it, expect } from "vitest";
import { makeTestDb } from "@/lib/db/__tests__/schema.test";
import { ensureSteps, getSteps, completeStep, nextPendingStep, allDone, STEP_KEYS } from "@/lib/steps";

const NOW = "2026-06-21T00:00:00.000Z";

describe("steps", () => {
  it("creates the 6 ordered steps idempotently", () => {
    const db = makeTestDb();
    ensureSteps(db, "JOB-001");
    ensureSteps(db, "JOB-001"); // second call must not duplicate
    const steps = getSteps(db, "JOB-001");
    expect(steps.map((s) => s.stepKey)).toEqual([...STEP_KEYS]);
  });

  it("advances through pending steps and reports done", () => {
    const db = makeTestDb();
    ensureSteps(db, "JOB-001");
    expect(nextPendingStep(getSteps(db, "JOB-001"))!.stepKey).toBe("review_fit");
    for (const key of STEP_KEYS) completeStep(db, "JOB-001", key, NOW);
    expect(allDone(getSteps(db, "JOB-001"))).toBe(true);
    expect(nextPendingStep(getSteps(db, "JOB-001"))).toBeUndefined();
  });
});
