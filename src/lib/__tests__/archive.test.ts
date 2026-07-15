import { describe, it, expect } from "vitest";
import { makeTestDb } from "@/lib/db/__tests__/schema.test";
import { addJob } from "@/lib/jobs";
import { listJobs, listArchived, setArchived, getJob } from "@/lib/queries";

const NOW = "2026-06-23T00:00:00.000Z";

describe("archive (never delete)", () => {
  it("archived jobs leave active views but are kept", () => {
    const db = makeTestDb();
    const { id } = addJob(db, { company: "Glue", role: "FE", url: "u1", score: 85 }, NOW);
    expect(listJobs(db).length).toBe(1);
    setArchived(db, id, true, NOW);
    expect(listJobs(db).length).toBe(0); // hidden from active
    expect(listArchived(db).length).toBe(1); // still present
    expect(getJob(db, id)!.archived).toBe(1);
  });

  it("an archived job still blocks the Scout (dedup) from re-adding it", () => {
    const db = makeTestDb();
    const a = addJob(db, { company: "Glue", role: "FE", url: "u1", score: 85 }, NOW);
    setArchived(db, a.id, true, NOW);
    const b = addJob(db, { company: "Glue", role: "FE", url: "u1", score: 85 }, NOW);
    expect(b.action).toBe("repost"); // matched the archived row, not re-created
    expect(b.id).toBe(a.id);
    expect(listJobs(db).length).toBe(0); // still hidden, not resurrected
  });

  it("unarchive restores it to active views", () => {
    const db = makeTestDb();
    const { id } = addJob(db, { company: "Glue", role: "FE", url: "u1", score: 85 }, NOW);
    setArchived(db, id, true, NOW);
    setArchived(db, id, false, NOW);
    expect(listJobs(db).length).toBe(1);
    expect(getJob(db, id)!.archivedAt).toBeNull();
  });
});
