import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdtempSync, rmSync, existsSync, mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { installResumeWriterSkill } from "@/lib/setup";

describe("installResumeWriterSkill", () => {
  let home: string;
  beforeEach(() => {
    home = mkdtempSync(path.join(tmpdir(), "jobhq-home-"));
  });
  afterEach(() => rmSync(home, { recursive: true, force: true }));

  it("copies the bundled skill into ~/.claude/skills/resume-writer", () => {
    const result = installResumeWriterSkill(process.cwd(), home);
    expect(result.installed).toBe(true);
    const target = path.join(home, ".claude", "skills", "resume-writer");
    expect(existsSync(path.join(target, "SKILL.md"))).toBe(true);
    expect(existsSync(path.join(target, "scripts", "generate-resume.js"))).toBe(true);
    expect(existsSync(path.join(target, "references", "template-structure.md"))).toBe(true);
    // The shipped copy must be white-labeled.
    const all = ["SKILL.md", "scripts/generate-resume.js", "references/template-structure.md"]
      .map((f) => readFileSync(path.join(target, f), "utf8"))
      .join("\n");
    expect(all).not.toMatch(/josh|vaughan|aiguyjosh|832\.284/i);
  });

  it("never overwrites an existing (possibly customized) skill", () => {
    const target = path.join(home, ".claude", "skills", "resume-writer");
    mkdirSync(path.join(target, "scripts"), { recursive: true });
    writeFileSync(path.join(target, "scripts", "generate-resume.js"), "// my customized generator");
    const result = installResumeWriterSkill(process.cwd(), home);
    expect(result.installed).toBe(false);
    expect(result.alreadyPresent).toBe(true);
    expect(readFileSync(path.join(target, "scripts", "generate-resume.js"), "utf8")).toBe("// my customized generator");
  });
});
