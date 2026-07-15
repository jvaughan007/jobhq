import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { setSetting } from "@/lib/settings";
import { readJson, badRequest } from "@/lib/api";
import { installResumeWriterSkill } from "@/lib/setup";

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
  // Foolproof-over-flexible: make sure the resume-writer skill is in place
  // before the user's first Worker run (no-op if one is already installed).
  try {
    installResumeWriterSkill();
  } catch {
    // Non-fatal — the render wrapper falls back to the bundled generator.
  }
  setSetting(db, "onboarding_complete", "1");
  return NextResponse.json({ ok: true });
}
