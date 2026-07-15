import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdtempSync, rmSync, readFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { Document, Packer, Paragraph, TextRun } from "docx";
import {
  googleDocExportUrl,
  resumeExtension,
  saveResume,
  readResumeMeta,
  readResumeText,
  storedResumePath,
} from "@/lib/resume-upload";
import { buildCareerProfileMarkdown } from "@/lib/setup";

describe("googleDocExportUrl", () => {
  it("builds the docx export URL from a share link", () => {
    expect(googleDocExportUrl("https://docs.google.com/document/d/abc123DEF456/edit?usp=sharing")).toBe(
      "https://docs.google.com/document/d/abc123DEF456/export?format=docx"
    );
  });
  it("rejects non-Google-Doc URLs", () => {
    expect(googleDocExportUrl("https://drive.google.com/file/d/abc123DEF456/view")).toBeNull();
    expect(googleDocExportUrl("https://evil.example/document/d/abc123DEF456")).toBeNull();
  });
});

describe("resumeExtension", () => {
  it("accepts pdf/doc/docx only, case-insensitive", () => {
    expect(resumeExtension("Resume.PDF")).toBe(".pdf");
    expect(resumeExtension("resume.docx")).toBe(".docx");
    expect(resumeExtension("resume.doc")).toBe(".doc");
    expect(resumeExtension("resume.txt")).toBeNull();
    expect(resumeExtension("resume.pdf.exe")).toBeNull();
  });
});

describe("saveResume (docx round-trip)", () => {
  let dir: string;
  beforeEach(() => {
    dir = mkdtempSync(path.join(tmpdir(), "jobhq-resume-"));
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  async function makeDocx(text: string): Promise<Buffer> {
    const doc = new Document({
      sections: [{ children: [new Paragraph({ children: [new TextRun(text)] })] }],
    });
    return Packer.toBuffer(doc);
  }

  it("stores the file for later review and extracts its text", async () => {
    const buffer = await makeDocx("Jordan Example — ICU charge nurse at Springfield General since 2018.");
    const meta = await saveResume(buffer, "My Résumé (2026).docx", "upload", dir);
    expect(meta.hasText).toBe(true);
    expect(existsSync(path.join(dir, "profile", "resume", "resume.docx"))).toBe(true);
    expect(storedResumePath(dir)).toContain("resume.docx");
    expect(readResumeMeta(dir)?.originalName).toBe("My Résumé (2026).docx");
    expect(readResumeText(dir)).toContain("ICU charge nurse");
    // Stored bytes are the original upload, byte for byte (reviewable later).
    expect(readFileSync(path.join(dir, "profile", "resume", "resume.docx"))).toEqual(buffer);
  });
});

describe("buildCareerProfileMarkdown with structured work history", () => {
  it("renders roles like a standard application form", () => {
    const md = buildCareerProfileMarkdown({
      name: "Jordan Example",
      workHistory: [
        {
          title: "Store Manager",
          employer: "Acme Retail",
          location: "Springfield, ST",
          startDate: "2021-03",
          current: true,
          summary: "Ran a 12-person team; grew revenue 18% year over year.",
        },
        { title: "Assistant Manager", employer: "Retail Co", startDate: "2018-01", endDate: "2021-02", summary: "" },
      ],
    });
    expect(md).toContain("### Store Manager — Acme Retail");
    expect(md).toContain("- **Dates:** 2021-03 – Present");
    expect(md).toContain("- **Location:** Springfield, ST");
    expect(md).toContain("grew revenue 18%");
    expect(md).toContain("### Assistant Manager — Retail Co");
    expect(md).toContain("- **Dates:** 2018-01 – 2021-02");
  });
  it("skips blank entries", () => {
    const md = buildCareerProfileMarkdown({ name: "A", workHistory: [{ title: "", employer: "" }] });
    expect(md).not.toContain("###");
  });
});
