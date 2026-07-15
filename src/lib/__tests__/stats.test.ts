import { describe, it, expect, beforeEach } from "vitest";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import path from "node:path";
import * as schema from "@/lib/db/schema";
import { jobs } from "@/lib/db/schema";
import { weekStats } from "@/lib/stats";
import type { DB } from "@/lib/db";

const NOW = "2026-07-14T12:00:00.000Z";

function makeDb(): DB {
  const sqlite = new Database(":memory:");
  const db = drizzle(sqlite, { schema });
  migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });
  return db as unknown as DB;
}

let db: DB;
let seq = 0;

function seedJob(patch: Partial<typeof jobs.$inferInsert>) {
  db.insert(jobs)
    .values({
      id: `JOB-${String(++seq).padStart(3, "0")}`,
      company: "Acme",
      role: `Role ${seq}`,
      stage: "qualified",
      priority: "medium",
      timesSeen: 1,
      repostHistory: "[]",
      ghostJobRisk: "low",
      archived: 0,
      createdAt: NOW,
      ...patch,
    })
    .run();
}

beforeEach(() => {
  db = makeDb();
  seq = 0;
});

describe("weekStats", () => {
  it("counts applications and replies within the 7-day window only", () => {
    seedJob({ appliedAt: "2026-07-12T00:00:00.000Z", stage: "applied" }); // in window
    seedJob({ appliedAt: "2026-07-01T00:00:00.000Z", stage: "applied" }); // out of window
    seedJob({ firstReplyAt: "2026-07-13T00:00:00.000Z", stage: "applied" });
    expect(weekStats(db, NOW)).toEqual({ apps: 1, replies: 1, interviews: 0 });
  });

  it("counts a windowed application even if the job was later archived (the event happened)", () => {
    seedJob({ appliedAt: "2026-07-12T00:00:00.000Z", stage: "applied", archived: 1, archivedAt: NOW });
    expect(weekStats(db, NOW).apps).toBe(1);
  });

  it("does not count archived jobs as active interviews", () => {
    seedJob({ stage: "interview" });
    seedJob({ stage: "interview", archived: 1, archivedAt: NOW });
    expect(weekStats(db, NOW).interviews).toBe(1);
  });
});
