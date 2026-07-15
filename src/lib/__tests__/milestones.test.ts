import { describe, it, expect } from "vitest";
import { makeTestDb } from "@/lib/db/__tests__/schema.test";
import { addJob } from "@/lib/jobs";
import { updateStage } from "@/lib/queries";
import { evaluateMilestones, getEarned } from "@/lib/milestones";

const NOW = "2026-06-21T00:00:00.000Z";

describe("milestones", () => {
  it("awards first_app after an application, idempotently", () => {
    const db = makeTestDb();
    const { id } = addJob(db, { company: "A", role: "r", url: "a", score: 80 }, NOW);
    updateStage(db, id, "applied", NOW);
    const newly = evaluateMilestones(db, NOW);
    expect(newly).toContain("first_app");
    // second evaluation awards nothing new
    expect(evaluateMilestones(db, NOW)).toEqual([]);
    expect(getEarned(db)).toContain("first_app");
  });

  it("awards first_interview when a job reaches interview", () => {
    const db = makeTestDb();
    const { id } = addJob(db, { company: "B", role: "r", url: "b", score: 90 }, NOW);
    updateStage(db, id, "interview", NOW);
    expect(evaluateMilestones(db, NOW)).toContain("first_interview");
  });
});
