import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { setSetting } from "@/lib/settings";
import { readJson, badRequest, isNonEmptyString } from "@/lib/api";
import { writeCareerProfile, type CareerProfileInput, type WorkHistoryEntry } from "@/lib/setup";

type StringField = Exclude<keyof CareerProfileInput, "workHistory">;
const FIELDS: StringField[] = [
  "name", "email", "phone", "location", "linkedin", "github", "website",
  "targetRoles", "seniority", "compFloor", "locationRules", "dealBreakers",
  "summary", "experience", "skills", "education", "certifications",
  "resumeText", "linkedinText",
];

// Writes profile/career-profile.md from onboarding answers. Local file write
// only; the AI (Scout/Worker in Claude Code) reads it later.
export async function POST(req: NextRequest) {
  const body = await readJson(req);
  if (!isNonEmptyString(body.name)) return badRequest("name is required");

  const input = {} as CareerProfileInput;
  for (const f of FIELDS) {
    const v = body[f];
    if (v !== undefined && typeof v !== "string") return badRequest(`${f} must be a string`);
    if (typeof v === "string") input[f] = v;
  }
  // Structured work history (the no-resume path): array of string-field entries.
  if (body.workHistory !== undefined) {
    if (!Array.isArray(body.workHistory) || body.workHistory.length > 50) {
      return badRequest("workHistory must be an array of entries");
    }
    const entries: WorkHistoryEntry[] = [];
    for (const raw of body.workHistory) {
      if (raw === null || typeof raw !== "object") return badRequest("each workHistory entry must be an object");
      const e = raw as Record<string, unknown>;
      for (const k of ["title", "employer", "location", "startDate", "endDate", "summary"]) {
        if (e[k] !== undefined && typeof e[k] !== "string") return badRequest(`workHistory.${k} must be a string`);
      }
      if (e.current !== undefined && typeof e.current !== "boolean") return badRequest("workHistory.current must be a boolean");
      entries.push(e as unknown as WorkHistoryEntry);
    }
    input.workHistory = entries;
  }
  const path = writeCareerProfile(input);
  setSetting(db, "user_name", input.name.trim().split(/\s+/)[0]);
  return NextResponse.json({ ok: true, path: path.replace(process.cwd() + "/", "") });
}
