import { describe, it, expect } from "vitest";
import { withinDays, matchesAnyQuery, isRelevantRole, dedupePostings, truncateJd, type Posting } from "@/lib/fetching";

const INC = ["frontend", "software engineer", "ai engineer", "developer"];
const EXC = ["account executive", "manager", "architect", "staff ", "designer"];

describe("isRelevantRole (title-based)", () => {
  it("keeps real engineering titles", () => {
    expect(isRelevantRole("Senior Frontend Engineer", INC, EXC)).toBe(true);
    expect(isRelevantRole("AI Engineer", INC, EXC)).toBe(true);
  });
  it("drops non-engineering titles even if JD would mention React/AI", () => {
    expect(isRelevantRole("Account Executive, Nonprofits", INC, EXC)).toBe(false);
    expect(isRelevantRole("Product Designer", INC, EXC)).toBe(false);
    expect(isRelevantRole("Communications Lead", INC, EXC)).toBe(false);
  });
  it("drops excluded seniority/specialist titles", () => {
    expect(isRelevantRole("Staff Software Engineer, Claude.ai", INC, EXC)).toBe(false);
    expect(isRelevantRole("Applied AI Architect", INC, EXC)).toBe(false);
  });
});

const NOW = "2026-06-22T00:00:00.000Z";

describe("withinDays", () => {
  it("keeps recent, drops old, keeps undated", () => {
    expect(withinDays("2026-06-21T00:00:00Z", NOW, 1)).toBe(true);
    expect(withinDays("2026-06-10T00:00:00Z", NOW, 1)).toBe(false);
    expect(withinDays("2026-06-16T00:00:00Z", NOW, 7)).toBe(true);
    expect(withinDays(null, NOW, 1)).toBe(true);
  });
});

describe("matchesAnyQuery", () => {
  it("matches role or jd against any term", () => {
    const p = { role: "Senior Frontend Engineer", jdText: "React, TypeScript" };
    expect(matchesAnyQuery(p, ["frontend"])).toBe(true);
    expect(matchesAnyQuery(p, ["typescript"])).toBe(true);
    expect(matchesAnyQuery(p, ["golang"])).toBe(false);
    expect(matchesAnyQuery(p, [])).toBe(true);
  });
});

describe("dedupePostings", () => {
  it("drops known URLs and within-batch repeats", () => {
    const mk = (url: string, role = "r"): Posting => ({ company: "C", role, url, source: "s" });
    const postings = [mk("a"), mk("b"), mk("a"), mk("c")];
    const out = dedupePostings(postings, new Set(["c"]));
    expect(out.map((p) => p.url)).toEqual(["a", "b"]);
  });
});

describe("truncateJd", () => {
  it("strips html, collapses whitespace, caps length", () => {
    expect(truncateJd("<p>Hello   <b>world</b></p>")).toBe("Hello world");
    expect(truncateJd(null)).toBeNull();
    expect(truncateJd("x".repeat(9000))!.length).toBe(8001); // 8000 + ellipsis
  });
});
