import { describe, it, expect } from "vitest";
import {
  mergeEnvContent,
  parseEnv,
  buildCareerProfileMarkdown,
  buildSearchesJson,
  linkedinRefreshAllowed,
  LINKEDIN_URL_RE,
} from "@/lib/setup";

describe("LINKEDIN_URL_RE", () => {
  it("accepts profile URLs only", () => {
    expect(LINKEDIN_URL_RE.test("https://www.linkedin.com/in/jordan-example")).toBe(true);
    expect(LINKEDIN_URL_RE.test("https://linkedin.com/in/jordan_example2/")).toBe(true);
  });
  it("rejects non-profile and non-LinkedIn URLs", () => {
    expect(LINKEDIN_URL_RE.test("https://www.linkedin.com/company/acme")).toBe(false);
    expect(LINKEDIN_URL_RE.test("https://evil.example/in/jordan")).toBe(false);
    expect(LINKEDIN_URL_RE.test("http://www.linkedin.com/in/jordan")).toBe(false);
    expect(LINKEDIN_URL_RE.test("https://www.linkedin.com/in/jordan?trk=x")).toBe(false);
  });
});

describe("linkedinRefreshAllowed (30-day throttle)", () => {
  const now = new Date("2026-07-15T12:00:00Z");
  it("always allows a first capture", () => {
    expect(linkedinRefreshAllowed(null, now).allowed).toBe(true);
  });
  it("blocks within 30 days and reports when the next refresh opens", () => {
    const r = linkedinRefreshAllowed("2026-07-01T00:00:00Z", now);
    expect(r.allowed).toBe(false);
    expect(r.nextAllowedAt).toBe("2026-07-31T00:00:00.000Z");
  });
  it("allows after 30 days", () => {
    expect(linkedinRefreshAllowed("2026-06-10T00:00:00Z", now).allowed).toBe(true);
  });
});

describe("mergeEnvContent", () => {
  it("updates existing keys in place and preserves comments/other lines", () => {
    const existing = "# my keys\nADZUNA_APP_ID=old\nOTHER=keepme\n";
    const merged = mergeEnvContent(existing, { ADZUNA_APP_ID: "new", RAPIDAPI_KEY: "rk" });
    expect(merged).toContain("# my keys");
    expect(merged).toContain("ADZUNA_APP_ID=new");
    expect(merged).toContain("OTHER=keepme");
    expect(merged).toContain("RAPIDAPI_KEY=rk");
    expect(merged).not.toContain("old");
  });
  it("works from an empty file", () => {
    expect(parseEnv(mergeEnvContent("", { RAPIDAPI_KEY: "abc" }))).toEqual({ RAPIDAPI_KEY: "abc" });
  });
});

describe("buildCareerProfileMarkdown", () => {
  const md = buildCareerProfileMarkdown({
    name: "Jordan Example",
    email: "jordan@example.com",
    targetRoles: "Frontend Engineer",
    summary: "Six years of frontend work.",
    resumeText: "RESUME BODY",
    linkedinText: "LINKEDIN BODY",
  });
  it("contains contact, target, and pasted sections", () => {
    expect(md).toContain("- **Name:** Jordan Example");
    expect(md).toContain("- **Email:** jordan@example.com");
    expect(md).toContain("## Summary\nSix years of frontend work.");
    expect(md).toContain("## Resume text (pasted)\nRESUME BODY");
    expect(md).toContain("## LinkedIn profile (pasted)\nLINKEDIN BODY");
  });
  it("omits empty optional sections", () => {
    const bare = buildCareerProfileMarkdown({ name: "A" });
    expect(bare).not.toContain("## Resume text");
    expect(bare).not.toContain("## Certifications");
  });
});

describe("buildSearchesJson", () => {
  const cfg = buildSearchesJson({
    targetTitles: ["Frontend Engineer", "Registered Nurse"],
    keywords: ["react", "icu"],
    remote: true,
    greenhouse: ["examplecorp"],
  }) as Record<string, unknown>;

  it("derives queries and title filters from any industry's titles", () => {
    expect(cfg.queries).toEqual(
      expect.arrayContaining(["frontend engineer", "registered nurse", "react", "icu"])
    );
    expect(cfg.roleIncludes).toEqual(expect.arrayContaining(["frontend engineer", "registered nurse"]));
    expect(cfg.location).toBe("remote");
    expect(cfg.greenhouse).toEqual(["examplecorp"]);
  });
  it("clears the remote filter when remote=false", () => {
    const onsite = buildSearchesJson({ targetTitles: ["Paralegal"], remote: false }) as Record<string, unknown>;
    expect(onsite.location).toBe("");
  });
  it("never excludes a title the user is targeting", () => {
    const pm = buildSearchesJson({ targetTitles: ["Project Manager"] }) as { excludeTitles: string[] };
    expect(pm.excludeTitles).not.toContain("project manager");
    expect(pm.excludeTitles).toContain("account executive");
  });
});
