import { describe, it, expect, beforeEach } from "vitest";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import path from "node:path";
import * as schema from "@/lib/db/schema";
import { setSetting, getAgentModel, MODEL_ID_RE } from "@/lib/settings";
import type { DB } from "@/lib/db";

let db: DB;
beforeEach(() => {
  const sqlite = new Database(":memory:");
  db = drizzle(sqlite, { schema }) as unknown as DB;
  migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });
});

// Model ids are interpolated into the shell command the user copies into a
// terminal — a poisoned settings row must never reach that string.
describe("getAgentModel", () => {
  it("returns valid stored models", () => {
    setSetting(db, "worker_model", "opus");
    expect(getAgentModel(db, "worker_model")).toBe("opus");
    setSetting(db, "scout_model", "claude-sonnet-5");
    expect(getAgentModel(db, "scout_model")).toBe("claude-sonnet-5");
  });
  it("returns empty for unset", () => {
    expect(getAgentModel(db, "scout_model")).toBe("");
  });
  it("rejects shell metacharacters even if written directly to the DB", () => {
    for (const evil of ['sonnet"; rm -rf ~; "', "a`whoami`", "$(curl evil)", "a b", "a|b", "a;b"]) {
      setSetting(db, "worker_model", evil);
      expect(getAgentModel(db, "worker_model")).toBe("");
    }
  });
  it("the write-time regex matches the read-time one", () => {
    expect(MODEL_ID_RE.test("opus")).toBe(true);
    expect(MODEL_ID_RE.test("bad value")).toBe(false);
  });
});
