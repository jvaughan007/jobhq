import { describe, it, expect } from "vitest";
import { deriveStage, derivePriority, matchKey, computeGhostRisk } from "@/lib/scoring";

describe("deriveStage", () => {
  it("maps score to stage", () => {
    expect(deriveStage(null)).toBe("sourced");
    expect(deriveStage(80)).toBe("qualified");
    expect(deriveStage(75)).toBe("qualified");
    expect(deriveStage(74)).toBe("skip");
  });
});

describe("derivePriority", () => {
  it("uses stage overrides then score bands", () => {
    expect(derivePriority("interview", 10)).toBe("critical");
    expect(derivePriority("qualified", null)).toBe("medium");
    expect(derivePriority("qualified", 80)).toBe("high");
    expect(derivePriority("qualified", 76)).toBe("medium");
    expect(derivePriority("skip", 40)).toBe("low");
  });
});

describe("matchKey", () => {
  it("normalizes company + role", () => {
    expect(matchKey("  Acme Corp ", "Frontend / AI  Engineer")).toBe(
      matchKey("acme corp", "frontend / ai engineer")
    );
  });
});

describe("computeGhostRisk", () => {
  const day = 86400000;
  const iso = (msAgo: number) => new Date(1_700_000_000_000 - msAgo).toISOString();
  it("low for fresh single sighting", () => {
    expect(computeGhostRisk({ timesSeen: 1, firstSeenAt: iso(0), lastSeenAt: iso(0) })).toBe("low");
  });
  it("medium at 3 sightings or aging post", () => {
    expect(computeGhostRisk({ timesSeen: 3, firstSeenAt: iso(70 * day), lastSeenAt: iso(0) })).toBe("medium");
  });
  it("high at 6 sightings or very old", () => {
    expect(computeGhostRisk({ timesSeen: 6, firstSeenAt: iso(10 * day), lastSeenAt: iso(0) })).toBe("high");
    expect(computeGhostRisk({ timesSeen: 1, firstSeenAt: iso(130 * day), lastSeenAt: iso(0) })).toBe("high");
  });
  it("respects an AI-provided floor (never downgrades it)", () => {
    expect(computeGhostRisk({ timesSeen: 1, firstSeenAt: iso(0), lastSeenAt: iso(0), floor: "high" })).toBe("high");
  });
});
