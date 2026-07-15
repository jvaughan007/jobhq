import { describe, it, expect } from "vitest";
import { makeTestDb } from "@/lib/db/__tests__/schema.test";
import { getOrCreateToday, incrementCompleted, getToday } from "@/lib/sessions";

const NOW = "2026-06-21T12:00:00.000Z";
const DATE = "2026-06-21";

describe("sessions", () => {
  it("creates today once and reuses it", () => {
    const db = makeTestDb();
    const a = getOrCreateToday(db, DATE, 3, NOW);
    const b = getOrCreateToday(db, DATE, 3, NOW);
    expect(a.id).toBe(b.id);
  });

  it("increments completed and flips to complete at goal", () => {
    const db = makeTestDb();
    getOrCreateToday(db, DATE, 2, NOW);
    incrementCompleted(db, DATE, NOW);
    expect(getToday(db, DATE)!.status).toBe("active");
    const s = incrementCompleted(db, DATE, NOW);
    expect(s!.completedCount).toBe(2);
    expect(s!.status).toBe("complete");
  });
});
