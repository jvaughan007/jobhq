import { describe, it, expect } from "vitest";
import { makeTestDb } from "@/lib/db/__tests__/schema.test";
import { getDailyGoal, setDailyGoal, getSetting, setSetting } from "@/lib/settings";

describe("settings", () => {
  it("defaults daily goal to 3", () => {
    expect(getDailyGoal(makeTestDb())).toBe(3);
  });
  it("sets and reads daily goal (min 1)", () => {
    const db = makeTestDb();
    setDailyGoal(db, 5);
    expect(getDailyGoal(db)).toBe(5);
    setDailyGoal(db, 0);
    expect(getDailyGoal(db)).toBe(1);
  });
  it("upserts generic settings", () => {
    const db = makeTestDb();
    setSetting(db, "k", "a");
    setSetting(db, "k", "b");
    expect(getSetting(db, "k")).toBe("b");
  });
});
