import { describe, it, expect } from "vitest";
import { makeTestDb } from "@/lib/db/__tests__/schema.test";
import { nextId } from "@/lib/ids";

describe("nextId", () => {
  it("generates zero-padded sequential ids per prefix", () => {
    const tdb = makeTestDb();
    expect(nextId(tdb, "JOB")).toBe("JOB-001");
    expect(nextId(tdb, "JOB")).toBe("JOB-002");
    expect(nextId(tdb, "CON")).toBe("CON-001");
  });
});
