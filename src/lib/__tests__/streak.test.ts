import { describe, it, expect } from "vitest";
import { computeStreak } from "@/lib/streak";

// 2026-06-15 Mon, 16 Tue, 17 Wed, 18 Thu, 19 Fri, 20 Sat, 21 Sun, 22 Mon
const met = (date: string) => ({ date, goal: 3, completedCount: 3 });

describe("computeStreak", () => {
  it("counts consecutive met days", () => {
    expect(computeStreak([met("2026-06-15"), met("2026-06-16"), met("2026-06-17")], "2026-06-17")).toBe(3);
  });

  it("does not break when today is not yet met", () => {
    // today 06-17 has no session yet; 15 + 16 met
    expect(computeStreak([met("2026-06-15"), met("2026-06-16")], "2026-06-17")).toBe(2);
  });

  it("treats Sunday as neutral (gap does not break)", () => {
    // Fri 19, Sat 20 met; Sun 21 no session; today Mon 22 met
    expect(
      computeStreak([met("2026-06-19"), met("2026-06-20"), met("2026-06-22")], "2026-06-22")
    ).toBe(3);
  });

  it("breaks on a missed past weekday", () => {
    // 06-15 met, 06-16 missed, today 06-17 met
    expect(computeStreak([met("2026-06-15"), met("2026-06-17")], "2026-06-17")).toBe(1);
  });

  it("unmet day (goal not reached) does not count", () => {
    expect(computeStreak([{ date: "2026-06-17", goal: 3, completedCount: 1 }], "2026-06-17")).toBe(0);
  });
});
