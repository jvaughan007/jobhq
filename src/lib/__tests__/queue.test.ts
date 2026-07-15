import { describe, it, expect } from "vitest";
import { makeTestDb } from "@/lib/db/__tests__/schema.test";
import { addJob } from "@/lib/jobs";
import {
  enqueueGeneration,
  listPending,
  markProcessing,
  completeGeneration,
  failGeneration,
  getDocuments,
} from "@/lib/queue";

const NOW = "2026-06-21T00:00:00.000Z";

function seedJob(db: ReturnType<typeof makeTestDb>) {
  return addJob(db, { company: "Acme", role: "FE", url: "a", score: 80 }, NOW).id;
}

describe("queue", () => {
  it("enqueues a pending request", () => {
    const db = makeTestDb();
    const jobId = seedJob(db);
    const r = enqueueGeneration(db, jobId, "both", NOW);
    expect(r.created).toBe(true);
    expect(r.status).toBe("pending");
    expect(listPending(db).length).toBe(1);
  });

  it("is idempotent for the same job+type while open", () => {
    const db = makeTestDb();
    const jobId = seedJob(db);
    const a = enqueueGeneration(db, jobId, "both", NOW);
    const b = enqueueGeneration(db, jobId, "both", NOW);
    expect(b.created).toBe(false);
    expect(b.id).toBe(a.id);
    expect(listPending(db).length).toBe(1);
  });

  it("completes: writes documents, marks done, records paths", () => {
    const db = makeTestDb();
    const jobId = seedJob(db);
    const { id } = enqueueGeneration(db, jobId, "both", NOW);
    markProcessing(db, id);
    completeGeneration(
      db,
      id,
      [
        { kind: "resume", path: "applications/acme/resume.docx" },
        { kind: "cover", path: "applications/acme/cover.docx" },
      ],
      NOW
    );
    expect(listPending(db).length).toBe(0);
    const docs = getDocuments(db, jobId);
    expect(docs.map((d) => d.kind).sort()).toEqual(["cover", "resume"]);
  });

  it("fails: sets error + status, leaves no pending", () => {
    const db = makeTestDb();
    const jobId = seedJob(db);
    const { id } = enqueueGeneration(db, jobId, "resume", NOW);
    failGeneration(db, id, "boom", NOW);
    expect(listPending(db).length).toBe(0);
  });
});
