import { describe, it, expect } from "vitest";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import * as schema from "@/lib/db/schema";

export function makeTestDb() {
  const sqlite = new Database(":memory:");
  sqlite.pragma("foreign_keys = ON");
  const tdb = drizzle(sqlite, { schema });
  migrate(tdb, { migrationsFolder: "./drizzle" });
  return tdb;
}

describe("schema", () => {
  it("inserts and reads a job with defaults", () => {
    const tdb = makeTestDb();
    tdb.insert(schema.jobs).values({ id: "JOB-001", company: "Acme", role: "FE Eng" }).run();
    const row = tdb.select().from(schema.jobs).all()[0];
    expect(row.stage).toBe("sourced");
    expect(row.priority).toBe("medium");
    expect(row.timesSeen).toBe(1);
    expect(row.repostHistory).toBe("[]");
    expect(row.ghostJobRisk).toBe("low");
  });
});
