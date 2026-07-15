import { NextRequest, NextResponse } from "next/server";
import { readJson, badRequest } from "@/lib/api";
import { writeEnvKeys, envKeyStatus } from "@/lib/setup";

// Writes the optional free job-API keys into the local, gitignored .env.
// Values never leave this machine and are never echoed back.
export async function POST(req: NextRequest) {
  const body = await readJson(req);
  const pairs: Record<string, string> = {};
  for (const k of ["ADZUNA_APP_ID", "ADZUNA_APP_KEY", "RAPIDAPI_KEY"]) {
    const v = body[k];
    if (v !== undefined && typeof v !== "string") return badRequest(`${k} must be a string`);
    if (typeof v === "string" && v.trim()) pairs[k] = v;
  }
  writeEnvKeys(pairs);
  return NextResponse.json({ ok: true, envKeys: envKeyStatus() });
}
