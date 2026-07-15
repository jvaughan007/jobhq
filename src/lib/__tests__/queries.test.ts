import { describe, it, expect } from "vitest";
import { makeTestDb } from "@/lib/db/__tests__/schema.test";
import { addJob } from "@/lib/jobs";
import { listJobs, getJob, updateStage } from "@/lib/queries";

const NOW = "2026-06-21T00:00:00.000Z";

describe("queries", () => {
  it("lists by score desc and filters by stage", () => {
    const db = makeTestDb();
    addJob(db, { company: "A", role: "r", url: "a", score: 78 }, NOW);
    addJob(db, { company: "B", role: "r", url: "b", score: 90 }, NOW);
    const all = listJobs(db);
    expect(all.map((j) => j.company)).toEqual(["B", "A"]);
    expect(listJobs(db, "qualified").length).toBe(2);
  });

  it("updateStage to applied sets appliedAt", () => {
    const db = makeTestDb();
    const { id } = addJob(db, { company: "A", role: "r", url: "a", score: 90 }, NOW);
    const updated = updateStage(db, id, "applied", NOW);
    expect(updated!.stage).toBe("applied");
    expect(updated!.appliedAt).toBe(NOW);
    expect(getJob(db, id)!.stage).toBe("applied");
  });
});
