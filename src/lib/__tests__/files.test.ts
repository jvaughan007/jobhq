import { describe, it, expect, beforeEach, afterEach } from "vitest";
import path from "node:path";
import { mkdtempSync, mkdirSync, writeFileSync, symlinkSync, rmSync, realpathSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolveSafePath, resolveServablePath, dispositionFilename, contentTypeFor } from "@/lib/files";

const BASE = "/tmp/jobhq/applications";

describe("resolveSafePath", () => {
  it("resolves a normal relative path inside the base", () => {
    expect(resolveSafePath("acme/resume.docx", BASE)).toBe(path.join(BASE, "acme/resume.docx"));
  });
  it("strips a leading applications/ prefix", () => {
    expect(resolveSafePath("applications/acme/cover.docx", BASE)).toBe(path.join(BASE, "acme/cover.docx"));
  });
  it("rejects path traversal", () => {
    expect(resolveSafePath("../../../etc/passwd", BASE)).toBeNull();
    expect(resolveSafePath("acme/../../secret", BASE)).toBeNull();
  });
  it("rejects empty", () => {
    expect(resolveSafePath("", BASE)).toBeNull();
  });
});

describe("resolveServablePath (symlink escape)", () => {
  let root: string;
  let base: string;

  beforeEach(() => {
    root = mkdtempSync(path.join(tmpdir(), "jobhq-files-"));
    base = path.join(root, "applications");
    mkdirSync(base, { recursive: true });
    writeFileSync(path.join(root, "outside-secret.txt"), "secret");
    writeFileSync(path.join(base, "real.txt"), "ok");
  });

  afterEach(() => rmSync(root, { recursive: true, force: true }));

  it("serves a real file inside the base", async () => {
    // macOS tmpdir is itself behind a symlink (/var → /private/var), so
    // compare against the realpath of the expected file.
    await expect(resolveServablePath("real.txt", base)).resolves.toBe(
      realpathSync(path.join(base, "real.txt"))
    );
  });

  it("rejects a symlink inside the base that points outside it", async () => {
    symlinkSync(path.join(root, "outside-secret.txt"), path.join(base, "sneaky.txt"));
    await expect(resolveServablePath("sneaky.txt", base)).resolves.toBeNull();
  });

  it("returns null for missing files", async () => {
    await expect(resolveServablePath("nope.txt", base)).resolves.toBeNull();
  });
});

describe("dispositionFilename", () => {
  it("strips characters that would mangle the header", () => {
    expect(dispositionFilename('/a/b/we"ird\r\n.pdf')).toBe("weird.pdf");
    expect(dispositionFilename("/a/b/resume.docx")).toBe("resume.docx");
  });
});

describe("contentTypeFor", () => {
  it("maps known extensions", () => {
    expect(contentTypeFor("a/b/resume.docx")).toContain("wordprocessingml");
    expect(contentTypeFor("x.pdf")).toBe("application/pdf");
    expect(contentTypeFor("x.unknown")).toBe("application/octet-stream");
  });
});
