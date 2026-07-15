import { describe, it, expect } from "vitest";
import { isStage, isIsoDate, toGoal, isNonEmptyString, readJson } from "@/lib/api";

describe("isStage", () => {
  it("accepts every canonical stage", () => {
    for (const s of ["sourced", "qualified", "skip", "applied", "interview", "offer", "rejected", "closed"]) {
      expect(isStage(s)).toBe(true);
    }
  });
  it("rejects junk", () => {
    expect(isStage("deleted")).toBe(false);
    expect(isStage("")).toBe(false);
    expect(isStage(42)).toBe(false);
    expect(isStage(undefined)).toBe(false);
  });
});

describe("isIsoDate", () => {
  it("accepts plain calendar dates", () => {
    expect(isIsoDate("2026-07-14")).toBe(true);
    expect(isIsoDate("2026-01-01")).toBe(true);
  });
  it("rejects datetimes, impossible dates, and junk", () => {
    expect(isIsoDate("2026-07-14T12:00:00Z")).toBe(false); // would break string comparisons in listFollowupsDue
    expect(isIsoDate("2026-02-30")).toBe(false);
    expect(isIsoDate("07/14/2026")).toBe(false);
    expect(isIsoDate(20260714)).toBe(false);
    expect(isIsoDate("")).toBe(false);
  });
});

describe("toGoal", () => {
  it("clamps to 1..50 integers", () => {
    expect(toGoal(3)).toBe(3);
    expect(toGoal(0)).toBe(1);
    expect(toGoal(-5)).toBe(1);
    expect(toGoal(999)).toBe(50);
    expect(toGoal(2.7)).toBe(2);
  });
  it("rejects non-finite and non-numbers", () => {
    expect(toGoal(NaN)).toBeNull();
    expect(toGoal(Infinity)).toBeNull();
    expect(toGoal("3")).toBeNull();
    expect(toGoal(undefined)).toBeNull();
  });
});

describe("isNonEmptyString", () => {
  it("requires visible content", () => {
    expect(isNonEmptyString("Acme")).toBe(true);
    expect(isNonEmptyString("   ")).toBe(false);
    expect(isNonEmptyString("")).toBe(false);
    expect(isNonEmptyString(7)).toBe(false);
  });
});

describe("readJson", () => {
  const req = (body: string, type = "application/json") =>
    new Request("http://localhost:3200/api/x", { method: "POST", body, headers: { "content-type": type } });

  it("parses valid objects", async () => {
    expect(await readJson(req('{"a":1}'))).toEqual({ a: 1 });
  });
  it("returns {} for malformed, array, or empty bodies", async () => {
    expect(await readJson(req("not json"))).toEqual({});
    expect(await readJson(req("[1,2]"))).toEqual({});
    expect(await readJson(req(""))).toEqual({});
    expect(await readJson(req("null"))).toEqual({});
  });
});
