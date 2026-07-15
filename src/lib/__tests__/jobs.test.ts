import { describe, it, expect } from "vitest";
import { makeTestDb } from "@/lib/db/__tests__/schema.test";
import { addJob } from "@/lib/jobs";
import { jobs } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

const T0 = "2026-04-02T12:00:00.000Z";
const T1 = "2026-04-05T12:00:00.000Z";

describe("addJob", () => {
  it("creates a new qualified job with derived fields", () => {
    const db = makeTestDb();
    const r = addJob(db, { company: "Acme Corp", role: "Frontend / AI Engineer", url: "u1", score: 84 }, T0);
    expect(r.action).toBe("created");
    const row = db.select().from(jobs).where(eq(jobs.id, r.id)).get()!;
    expect(row.stage).toBe("qualified");
    expect(row.priority).toBe("high");
    expect(row.timesSeen).toBe(1);
    expect(row.firstSeenAt).toBe(T0);
  });

  it("treats same URL as a repost, not a new card", () => {
    const db = makeTestDb();
    const a = addJob(db, { company: "Acme Corp", role: "Frontend / AI Engineer", url: "u1", score: 84 }, T0);
    const b = addJob(db, { company: "Acme Corp", role: "FE / AI Engineer", url: "u1" }, T1);
    expect(b.action).toBe("repost");
    expect(b.id).toBe(a.id);
    const row = db.select().from(jobs).where(eq(jobs.id, a.id)).get()!;
    expect(row.timesSeen).toBe(2);
    expect(row.lastSeenAt).toBe(T1);
    expect(JSON.parse(row.repostHistory)).toEqual([T1]);
    expect(db.select().from(jobs).all().length).toBe(1);
  });

  it("matches on normalized company+role when URL differs", () => {
    const db = makeTestDb();
    const a = addJob(db, { company: "Acme", role: "Frontend  Engineer", url: "x" }, T0);
    const b = addJob(db, { company: "acme", role: "frontend engineer", url: "y" }, T1);
    expect(b.action).toBe("repost");
    expect(b.id).toBe(a.id);
  });

  it("escalates ghost risk as reposts accumulate", () => {
    const db = makeTestDb();
    const a = addJob(db, { company: "Ghost", role: "Eng", url: "g" }, T0);
    for (let i = 0; i < 5; i++) addJob(db, { company: "Ghost", role: "Eng", url: "g" }, T1);
    const row = db.select().from(jobs).where(eq(jobs.id, a.id)).get()!;
    expect(row.timesSeen).toBe(6);
    expect(row.ghostJobRisk).toBe("high");
  });
});
