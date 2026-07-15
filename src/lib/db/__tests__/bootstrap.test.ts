import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

// The app opens the DB at module scope. A fresh clone has no data/jobs.db and
// has never run `npm run db:migrate` — importing the module must still yield a
// database with the full schema (migrations auto-applied on open).
describe("db bootstrap", () => {
  let dir: string;
  const origPath = process.env.DATABASE_PATH;

  beforeEach(() => {
    dir = mkdtempSync(path.join(tmpdir(), "jobhq-bootstrap-"));
    vi.resetModules();
  });

  afterEach(() => {
    process.env.DATABASE_PATH = origPath;
    rmSync(dir, { recursive: true, force: true });
  });

  it("creates the schema on first open (fresh clone, nested missing dir)", async () => {
    process.env.DATABASE_PATH = path.join(dir, "nested", "jobs.db");
    const { db } = await import("@/lib/db");
    const { jobs } = await import("@/lib/db/schema");
    // Throws "no such table: jobs" without the migration bootstrap.
    expect(db.select().from(jobs).all()).toEqual([]);
  });

  it("is idempotent on an already-migrated database", async () => {
    process.env.DATABASE_PATH = path.join(dir, "jobs.db");
    await import("@/lib/db");
    vi.resetModules();
    const { db } = await import("@/lib/db");
    const { jobs } = await import("@/lib/db/schema");
    expect(db.select().from(jobs).all()).toEqual([]);
  });
});
