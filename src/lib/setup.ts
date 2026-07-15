// First-run setup: deterministic environment checks and config writers used by
// the onboarding wizard. No AI, no network — file existence, PATH lookups, and
// local file writes only.

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { readResumeMeta, readResumeText, extractPdfText } from "@/lib/resume-upload";

/* ---------------- checks ---------------- */

export function commandExists(cmd: string): boolean {
  try {
    execFileSync(process.platform === "win32" ? "where" : "which", [cmd], { stdio: "pipe" });
    return true;
  } catch {
    return false;
  }
}

export function libreofficeExists(): boolean {
  return (
    commandExists("soffice") ||
    fs.existsSync("/Applications/LibreOffice.app/Contents/MacOS/soffice") ||
    fs.existsSync("C:\\Program Files\\LibreOffice\\program\\soffice.exe")
  );
}

export function careerProfilePaths(cwd: string = process.cwd()): { local: string; skill: string } {
  return {
    local: path.join(cwd, "profile", "career-profile.md"),
    skill: path.join(os.homedir(), ".claude", "skills", "resume-writer", "assets", "career-profile.md"),
  };
}

export function careerProfileExists(cwd: string = process.cwd()): boolean {
  const p = careerProfilePaths(cwd);
  return fs.existsSync(p.local) || fs.existsSync(p.skill);
}

export function searchesConfigExists(cwd: string = process.cwd()): boolean {
  return fs.existsSync(path.join(cwd, "scout", "searches.json"));
}

/** The resume-writer skill is the primary résumé template when installed. */
export function resumeWriterSkillExists(): boolean {
  const dir = process.env.RESUME_WRITER_DIR || path.join(os.homedir(), ".claude", "skills", "resume-writer");
  return fs.existsSync(path.join(dir, "scripts", "generate-resume.js"));
}

/**
 * Install the resume-writer skill that SHIPS with the repo (skills/resume-writer)
 * into the user's Claude Code skills folder, so Claude can use it in any
 * session. Never overwrites an existing installation — a user's own customized
 * skill always wins. Plain file copy; no AI, no network.
 */
export function installResumeWriterSkill(
  cwd: string = process.cwd(),
  home: string = os.homedir()
): { installed: boolean; alreadyPresent: boolean; path: string } {
  const target = path.join(home, ".claude", "skills", "resume-writer");
  if (fs.existsSync(path.join(target, "scripts", "generate-resume.js")) || fs.existsSync(path.join(target, "SKILL.md"))) {
    return { installed: false, alreadyPresent: true, path: target };
  }
  const source = path.join(cwd, "skills", "resume-writer");
  if (!fs.existsSync(path.join(source, "SKILL.md"))) {
    throw new Error("bundled skill not found at skills/resume-writer");
  }
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.cpSync(source, target, { recursive: true });
  return { installed: true, alreadyPresent: false, path: target };
}

/** Which optional job-API keys are present in .env (booleans only — never values). */
export function envKeyStatus(cwd: string = process.cwd()): { adzuna: boolean; jsearch: boolean } {
  const envPath = path.join(cwd, ".env");
  if (!fs.existsSync(envPath)) return { adzuna: false, jsearch: false };
  const vars = parseEnv(fs.readFileSync(envPath, "utf8"));
  return {
    adzuna: !!(vars.ADZUNA_APP_ID && vars.ADZUNA_APP_KEY),
    jsearch: !!vars.RAPIDAPI_KEY,
  };
}

/* ---------------- LinkedIn snapshot ---------------- */

export const LINKEDIN_URL_RE = /^https:\/\/(www\.)?linkedin\.com\/in\/[A-Za-z0-9\-_.%]+\/?$/;

/** Refresh throttle: one capture per 30 days (keeps usage unmistakably human-scale). */
export const LINKEDIN_REFRESH_DAYS = 30;

/**
 * Whether a new capture is allowed given the last capture time. Pure —
 * unit-tested. `lastCapturedAt` null (never captured) is always allowed.
 */
export function linkedinRefreshAllowed(
  lastCapturedAt: string | null,
  now: Date
): { allowed: boolean; nextAllowedAt: string | null } {
  if (!lastCapturedAt) return { allowed: true, nextAllowedAt: null };
  const next = new Date(new Date(lastCapturedAt).getTime() + LINKEDIN_REFRESH_DAYS * 86_400_000);
  return { allowed: now >= next, nextAllowedAt: next.toISOString() };
}

export interface LinkedinSnapshot {
  url: string;
  capturedAt: string;
  text: string;
}

export function linkedinDir(cwd: string = process.cwd()): string {
  return path.join(cwd, "profile", "linkedin");
}

export function readLinkedinMeta(cwd: string = process.cwd()): { url: string; capturedAt: string } | null {
  try {
    return JSON.parse(fs.readFileSync(path.join(linkedinDir(cwd), "latest.json"), "utf8"));
  } catch {
    return null;
  }
}

export function readLinkedinStatus(cwd: string = process.cwd()): { state: string; message: string; at: string } | null {
  try {
    return JSON.parse(fs.readFileSync(path.join(linkedinDir(cwd), "status.json"), "utf8"));
  } catch {
    return null;
  }
}

export function readLinkedinSnapshot(cwd: string = process.cwd()): LinkedinSnapshot | null {
  const meta = readLinkedinMeta(cwd);
  if (!meta) return null;
  try {
    const text = fs.readFileSync(path.join(linkedinDir(cwd), "profile.txt"), "utf8");
    return { ...meta, text };
  } catch {
    return null;
  }
}

/**
 * Store a LinkedIn profile PDF (LinkedIn's own "Save to PDF" export) as the
 * snapshot — no browser automation, no Google login gate. Extracts the text so
 * it flows into the career profile exactly like the browser capture would.
 * The original PDF is kept for review.
 */
export async function saveLinkedinPdf(buffer: Buffer, cwd: string = process.cwd()): Promise<LinkedinSnapshot> {
  const dir = linkedinDir(cwd);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "profile.pdf"), buffer);
  const text = (await extractPdfText(buffer)) ?? "";
  const capturedAt = new Date().toISOString();
  fs.writeFileSync(path.join(dir, "profile.txt"), `Uploaded ${capturedAt} (LinkedIn PDF export)\n\n${text}\n`);
  const url = "LinkedIn PDF export (uploaded)";
  fs.writeFileSync(
    path.join(dir, "latest.json"),
    JSON.stringify({ url, capturedAt, chars: text.length, source: "pdf" }, null, 2)
  );
  fs.writeFileSync(
    path.join(dir, "status.json"),
    JSON.stringify({ state: "done", message: `Imported ${text.length.toLocaleString()} characters from your PDF.`, at: capturedAt }, null, 2)
  );
  return { url, capturedAt, text };
}

/* ---------------- .env merge (pure core) ---------------- */

export function parseEnv(content: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const line of content.split("\n")) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
  return out;
}

/**
 * Merge key/value pairs into existing .env content, preserving unrelated lines
 * and comments. Existing keys are updated in place; new keys are appended.
 * Pure — unit-tested; the fs write happens in writeEnvKeys.
 */
export function mergeEnvContent(existing: string, pairs: Record<string, string>): string {
  const lines = existing.length ? existing.split("\n") : [];
  const remaining = { ...pairs };
  const updated = lines.map((line) => {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=/);
    if (m && m[1] in remaining) {
      const v = remaining[m[1]];
      delete remaining[m[1]];
      return `${m[1]}=${v}`;
    }
    return line;
  });
  const appended = Object.entries(remaining).map(([k, v]) => `${k}=${v}`);
  const body = [...updated, ...appended].join("\n");
  return body.endsWith("\n") || body.length === 0 ? body : body + "\n";
}

const ALLOWED_ENV_KEYS = ["ADZUNA_APP_ID", "ADZUNA_APP_KEY", "RAPIDAPI_KEY"] as const;

export function writeEnvKeys(pairs: Record<string, string>, cwd: string = process.cwd()): void {
  const safe: Record<string, string> = {};
  for (const k of ALLOWED_ENV_KEYS) {
    const v = pairs[k];
    if (typeof v === "string" && v.trim()) safe[k] = v.trim().replace(/[\r\n]/g, "");
  }
  if (Object.keys(safe).length === 0) return;
  const envPath = path.join(cwd, ".env");
  const existing = fs.existsSync(envPath) ? fs.readFileSync(envPath, "utf8") : "";
  fs.writeFileSync(envPath, mergeEnvContent(existing, safe), { mode: 0o600 });
}

/* ---------------- career profile (pure builder + writer) ---------------- */

/** One structured work-history entry (the no-resume onboarding path). */
export interface WorkHistoryEntry {
  title: string;
  employer: string;
  location?: string;
  startDate?: string;
  endDate?: string;
  current?: boolean;
  summary?: string;
}

export interface CareerProfileInput {
  name: string;
  email?: string;
  phone?: string;
  location?: string;
  linkedin?: string;
  github?: string;
  website?: string;
  targetRoles?: string;
  seniority?: string;
  compFloor?: string;
  locationRules?: string;
  dealBreakers?: string;
  summary?: string;
  experience?: string;
  skills?: string;
  education?: string;
  certifications?: string;
  resumeText?: string;
  linkedinText?: string;
  workHistory?: WorkHistoryEntry[];
}

const line = (label: string, v?: string) => `- **${label}:** ${v?.trim() ?? ""}`;

/** Compose career-profile.md from onboarding answers. Pure — unit-tested. */
export function buildCareerProfileMarkdown(input: CareerProfileInput): string {
  const sections: string[] = [
    "# Career profile — the single source of truth",
    "",
    "<!-- Generated by JobHQ onboarding. The Scout scores against this file and",
    "the Worker writes résumés/covers from it — and ONLY from it. Honesty rules:",
    "never invent employers, titles, dates, metrics, or skills. Keep it updated. -->",
    "",
    "## Contact",
    line("Name", input.name),
    line("Email", input.email),
    line("Phone", input.phone),
    line("Location", input.location),
    line("LinkedIn", input.linkedin),
    line("GitHub", input.github),
    line("Portfolio/Website", input.website),
    "",
    "## Target",
    line("Target roles / titles", input.targetRoles),
    line("Seniority (honest)", input.seniority),
    line("Compensation floor", input.compFloor),
    line("Location rules", input.locationRules),
    line("Deal-breakers", input.dealBreakers),
  ];
  if (input.summary?.trim()) sections.push("", "## Summary", input.summary.trim());
  const history = (input.workHistory ?? []).filter((e) => e.title?.trim() || e.employer?.trim());
  if (history.length) {
    sections.push("", "## Experience");
    for (const e of history) {
      const dates = [e.startDate?.trim(), e.current ? "Present" : e.endDate?.trim()].filter(Boolean).join(" – ");
      sections.push(`### ${e.title?.trim() || "Role"} — ${e.employer?.trim() || "Employer"}`);
      if (dates) sections.push(`- **Dates:** ${dates}`);
      if (e.location?.trim()) sections.push(`- **Location:** ${e.location.trim()}`);
      if (e.summary?.trim()) sections.push(e.summary.trim());
      sections.push("");
    }
  } else if (input.experience?.trim()) {
    sections.push("", "## Experience", input.experience.trim());
  }
  if (input.skills?.trim()) sections.push("", "## Skills", input.skills.trim());
  if (input.education?.trim()) sections.push("", "## Education", input.education.trim());
  if (input.certifications?.trim()) sections.push("", "## Certifications", input.certifications.trim());
  if (input.resumeText?.trim()) sections.push("", "## Resume text (pasted)", input.resumeText.trim());
  if (input.linkedinText?.trim()) sections.push("", "## LinkedIn profile (pasted)", input.linkedinText.trim());
  return sections.join("\n") + "\n";
}

export function writeCareerProfile(input: CareerProfileInput, cwd: string = process.cwd()): string {
  const target = careerProfilePaths(cwd).local;
  fs.mkdirSync(path.dirname(target), { recursive: true });
  let md = buildCareerProfileMarkdown(input);

  // The uploaded résumé is the résumé source of truth — its extracted text is
  // appended server-side (or, failing extraction, a pointer to the stored file
  // that Claude reads directly). Nothing is pasted.
  const resumeMeta = readResumeMeta(cwd);
  const resumeText = readResumeText(cwd);
  if (resumeText && resumeMeta) {
    md +=
      `\n## Resume (extracted from ${resumeMeta.originalName}, uploaded ${resumeMeta.uploadedAt.slice(0, 10)})\n` +
      `<!-- Original file kept at profile/resume/${resumeMeta.filename} for review. -->\n` +
      resumeText.trim() +
      "\n";
  } else if (resumeMeta) {
    md +=
      `\n## Resume file (uploaded ${resumeMeta.uploadedAt.slice(0, 10)})\n` +
      `Text extraction wasn't available for this file. Read the original directly:\n` +
      `\`profile/resume/${resumeMeta.filename}\` (originally "${resumeMeta.originalName}").\n`;
  }

  // The imported LinkedIn snapshot (captured from the user's own browser) is
  // the LinkedIn source of truth — appended server-side, never pasted.
  const snapshot = readLinkedinSnapshot(cwd);
  if (snapshot) {
    md +=
      `\n## LinkedIn profile (imported ${snapshot.capturedAt.slice(0, 10)})\n` +
      `<!-- Captured from ${snapshot.url} by scripts/linkedin-import.mjs. ` +
      `Validate against the resume once (scripts/validate-profile.md). -->\n` +
      snapshot.text.trim() +
      "\n";
  }
  fs.writeFileSync(target, md);
  return target;
}

/* ---------------- searches.json (pure builder + writer) ---------------- */

export interface SearchesInput {
  /** Target titles, e.g. ["Frontend Engineer", "Product Engineer"]. */
  targetTitles: string[];
  /** Extra query keywords beyond the titles. */
  keywords?: string[];
  remote?: boolean;
  /** Greenhouse/Lever board handles for dream companies. */
  greenhouse?: string[];
  lever?: string[];
}

const DEFAULT_EXCLUDES = [
  "account executive", "customer success", "sales", "recruit", "marketing",
  "product manager", "program manager", "project manager", "engineering manager",
  "director", "intern", "principal", "staff",
];

/** Build the fetcher config from onboarding answers. Pure — unit-tested. */
export function buildSearchesJson(input: SearchesInput): object {
  const titles = input.targetTitles.map((t) => t.trim()).filter(Boolean);
  const keywords = (input.keywords ?? []).map((k) => k.trim()).filter(Boolean);
  // Never exclude something the user is explicitly targeting — a Project
  // Manager's search must not be filtered by the generic PM exclusion.
  const titleBlob = titles.join(" | ").toLowerCase();
  const excludeTitles = DEFAULT_EXCLUDES.filter(
    (ex) => !titleBlob.includes(ex) && !ex.split(" ").every((w) => titleBlob.includes(w))
  );
  return {
    _comment:
      "Generated by JobHQ onboarding — edit freely. queries = phrases sent to keyword APIs. A posting is kept only if its ROLE TITLE matches roleIncludes and not excludeTitles. greenhouse/lever = company board handles.",
    queries: [...new Set([...titles.map((t) => t.toLowerCase()), ...keywords.map((k) => k.toLowerCase())])],
    roleIncludes: [...new Set(titles.flatMap((t) => t.toLowerCase().split(/[,/]| - /).map((s) => s.trim()).filter(Boolean)))],
    excludeTitles,
    location: input.remote === false ? "" : "remote",
    adzunaCountry: "us",
    defaultDays: 7,
    greenhouse: input.greenhouse ?? [],
    lever: input.lever ?? [],
  };
}

export function writeSearches(input: SearchesInput, cwd: string = process.cwd()): string {
  const target = path.join(cwd, "scout", "searches.json");
  fs.writeFileSync(target, JSON.stringify(buildSearchesJson(input), null, 2) + "\n");
  return target;
}
