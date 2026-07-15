import path from "node:path";
import fs from "node:fs/promises";

// Generated docs live under jobhq/applications/. Serve only files inside it.
export const APPLICATIONS_DIR = path.join(process.cwd(), "applications");

/**
 * Resolve a user-supplied relative path to an absolute path, but only if it
 * stays inside APPLICATIONS_DIR. Returns null on any traversal attempt.
 * Pure given `baseDir` (injected for testing).
 */
export function resolveSafePath(relPath: string, baseDir: string = APPLICATIONS_DIR): string | null {
  if (!relPath) return null;
  // Strip a leading "applications/" if the stored path includes it.
  const stripped = relPath.replace(/^applications[\\/]/, "");
  const abs = path.resolve(baseDir, stripped);
  const baseWithSep = baseDir.endsWith(path.sep) ? baseDir : baseDir + path.sep;
  if (abs !== baseDir && !abs.startsWith(baseWithSep)) return null;
  return abs;
}

/**
 * Like resolveSafePath, but also resolves symlinks: a link planted inside the
 * base dir must not smuggle reads outside it. Returns the real path to serve,
 * or null if the file is missing or escapes the base after link resolution.
 */
export async function resolveServablePath(
  relPath: string,
  baseDir: string = APPLICATIONS_DIR
): Promise<string | null> {
  const abs = resolveSafePath(relPath, baseDir);
  if (!abs) return null;
  let realBase: string;
  let realAbs: string;
  try {
    realBase = await fs.realpath(baseDir);
    realAbs = await fs.realpath(abs);
  } catch {
    return null; // base or file doesn't exist — caller treats as not found
  }
  const baseWithSep = realBase.endsWith(path.sep) ? realBase : realBase + path.sep;
  if (realAbs !== realBase && !realAbs.startsWith(baseWithSep)) return null;
  return realAbs;
}

/** Header-safe filename for content-disposition (strips quotes and CR/LF). */
export function dispositionFilename(filePath: string): string {
  return path.basename(filePath).replace(/["\r\n]/g, "");
}

const MIME: Record<string, string> = {
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".doc": "application/msword",
  ".pdf": "application/pdf",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
};

export function contentTypeFor(filePath: string): string {
  return MIME[path.extname(filePath).toLowerCase()] || "application/octet-stream";
}
