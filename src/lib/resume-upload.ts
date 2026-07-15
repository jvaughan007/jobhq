// Resume upload: store the user's résumé file locally (for later review) and
// deterministically extract its text for the career profile. No AI here —
// extraction is mammoth (docx), unpdf (pdf), or LibreOffice (legacy .doc).

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export const RESUME_EXTENSIONS = [".pdf", ".doc", ".docx"] as const;
export type ResumeExt = (typeof RESUME_EXTENSIONS)[number];

export const MAX_RESUME_BYTES = 10 * 1024 * 1024; // 10 MB

export const GOOGLE_DOC_URL_RE =
  /^https:\/\/docs\.google\.com\/document\/d\/([A-Za-z0-9_-]{10,})(\/.*)?$/;

/** The docx export URL for a (link-shared) Google Doc. Pure — unit-tested. */
export function googleDocExportUrl(url: string): string | null {
  const m = url.trim().match(GOOGLE_DOC_URL_RE);
  return m ? `https://docs.google.com/document/d/${m[1]}/export?format=docx` : null;
}

/** Validate a filename's extension against the allowed set. Pure — unit-tested. */
export function resumeExtension(filename: string): ResumeExt | null {
  const ext = path.extname(filename).toLowerCase();
  return (RESUME_EXTENSIONS as readonly string[]).includes(ext) ? (ext as ResumeExt) : null;
}

export function resumeDir(cwd: string = process.cwd()): string {
  return path.join(cwd, "profile", "resume");
}

export interface ResumeMeta {
  filename: string; // stored name inside resumeDir
  originalName: string;
  uploadedAt: string;
  bytes: number;
  /** Whether deterministic text extraction succeeded. */
  hasText: boolean;
  source: "upload" | "google-doc";
}

export function readResumeMeta(cwd: string = process.cwd()): ResumeMeta | null {
  try {
    return JSON.parse(fs.readFileSync(path.join(resumeDir(cwd), "meta.json"), "utf8"));
  } catch {
    return null;
  }
}

export function readResumeText(cwd: string = process.cwd()): string | null {
  try {
    return fs.readFileSync(path.join(resumeDir(cwd), "resume-text.txt"), "utf8");
  } catch {
    return null;
  }
}

/** Absolute path of the stored résumé file, if one exists. */
export function storedResumePath(cwd: string = process.cwd()): string | null {
  const meta = readResumeMeta(cwd);
  if (!meta) return null;
  const p = path.join(resumeDir(cwd), meta.filename);
  return fs.existsSync(p) ? p : null;
}

/** Deterministic PDF → text. Exported so the LinkedIn PDF path can reuse it. */
export async function extractPdfText(buffer: Buffer): Promise<string | null> {
  try {
    const { extractText: unpdfExtract, getDocumentProxy } = await import("unpdf");
    const doc = await getDocumentProxy(new Uint8Array(buffer));
    const { text } = await unpdfExtract(doc, { mergePages: true });
    const joined: string = Array.isArray(text) ? (text as string[]).join("\n") : String(text);
    return joined.trim() || null;
  } catch {
    return null;
  }
}

async function extractText(buffer: Buffer, ext: ResumeExt): Promise<string | null> {
  try {
    if (ext === ".docx") {
      const mammoth = await import("mammoth");
      const { value } = await mammoth.extractRawText({ buffer });
      return value?.trim() || null;
    }
    if (ext === ".pdf") {
      return extractPdfText(buffer);
    }
    // Legacy .doc: LibreOffice converts it well when available.
    const soffice =
      ["/Applications/LibreOffice.app/Contents/MacOS/soffice", "soffice"].find((c) => {
        try {
          execFileSync(process.platform === "win32" ? "where" : "which", [c], { stdio: "pipe" });
          return true;
        } catch {
          return fs.existsSync(c);
        }
      }) ?? null;
    if (!soffice) return null;
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "jobhq-doc-"));
    try {
      const src = path.join(tmp, "resume.doc");
      fs.writeFileSync(src, buffer);
      execFileSync(soffice, ["--headless", "--convert-to", "txt:Text", "--outdir", tmp, src], {
        stdio: "pipe",
        timeout: 60_000,
      });
      return fs.readFileSync(path.join(tmp, "resume.txt"), "utf8").trim() || null;
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  } catch {
    return null;
  }
}

/**
 * Store the uploaded résumé (kept for later review) and extract its text.
 * Returns the metadata that GET /api/setup/resume reports.
 */
export async function saveResume(
  buffer: Buffer,
  originalName: string,
  source: "upload" | "google-doc",
  cwd: string = process.cwd()
): Promise<ResumeMeta> {
  const ext = resumeExtension(originalName) ?? ".docx";
  const dir = resumeDir(cwd);
  fs.mkdirSync(dir, { recursive: true });
  const filename = `resume${ext}`;
  fs.writeFileSync(path.join(dir, filename), buffer);

  const text = await extractText(buffer, ext);
  if (text) fs.writeFileSync(path.join(dir, "resume-text.txt"), text);
  else fs.rmSync(path.join(dir, "resume-text.txt"), { force: true });

  const meta: ResumeMeta = {
    filename,
    originalName: path.basename(originalName).replace(/["\r\n]/g, ""),
    uploadedAt: new Date().toISOString(),
    bytes: buffer.length,
    hasText: !!text,
    source,
  };
  fs.writeFileSync(path.join(dir, "meta.json"), JSON.stringify(meta, null, 2));
  return meta;
}
