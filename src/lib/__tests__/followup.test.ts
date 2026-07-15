import { describe, it, expect } from "vitest";
import { makeTestDb } from "@/lib/db/__tests__/schema.test";
import { addJob } from "@/lib/jobs";
import { updateStage, setFollowup, listFollowupsDue } from "@/lib/queries";

const NOW = "2026-06-21T00:00:00.000Z";

describe("follow-ups", () => {
  it("sets a follow-up date and lists those due", () => {
    const db = makeTestDb();
    const a = addJob(db, { company: "A", role: "r", url: "a", score: 80 }, NOW);
    const b = addJob(db, { company: "B", role: "r", url: "b", score: 80 }, NOW);
    setFollowup(db, a.id, "2026-06-20"); // due (past)
    setFollowup(db, b.id, "2026-06-30"); // future, not due
    const due = listFollowupsDue(db, "2026-06-21");
    expect(due.map((j) => j.id)).toEqual([a.id]);
  });

  it("excludes closed/rejected/skip jobs from due list", () => {
    const db = makeTestDb();
    const a = addJob(db, { company: "A", role: "r", url: "a", score: 80 }, NOW);
    setFollowup(db, a.id, "2026-06-20");
    updateStage(db, a.id, "rejected", NOW);
    expect(listFollowupsDue(db, "2026-06-21").length).toBe(0);
  });
});
