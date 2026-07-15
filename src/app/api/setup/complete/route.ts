import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { setSetting } from "@/lib/settings";
import { readJson, badRequest } from "@/lib/api";

// Claude Code model ids/aliases the per-agent picker may store. Empty string
// means "same as the orchestrator" (no --model flag).
const MODEL_RE = /^[a-z0-9.-]{0,64}$/i;

export async function POST(req: NextRequest) {
  const body = await readJson(req);
  for (const key of ["scoutModel", "workerModel"] as const) {
    const v = body[key];
    if (v !== undefined) {
      if (typeof v !== "string" || !MODEL_RE.test(v)) return badRequest(`${key} must be a short model id`);
      setSetting(db, key === "scoutModel" ? "scout_model" : "worker_model", v.trim());
    }
  }
  setSetting(db, "onboarding_complete", "1");
  return NextResponse.json({ ok: true });
}
