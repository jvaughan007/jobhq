import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getJob } from "@/lib/queries";
import { enqueueGeneration, type GenType } from "@/lib/queue";
import { readJson, badRequest, notFoundJson } from "@/lib/api";
import { getAgentModel } from "@/lib/settings";

const GEN_TYPES: readonly GenType[] = ["resume", "cover", "both"];

export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const job = getJob(db, id);
  if (!job) return notFoundJson();

  const body = await readJson(req);
  if (body.type !== undefined && !(GEN_TYPES as readonly string[]).includes(String(body.type))) {
    return badRequest("type must be resume, cover, or both");
  }
  const type: GenType = (body.type as GenType) ?? "both";
  const queue = enqueueGeneration(db, id, type, new Date().toISOString());

  // The app never calls a model. This command runs the Worker in Claude Code.
  // We unset ANTHROPIC_API_KEY (in a subshell) so the Worker uses the Claude
  // subscription via OAuth, not a stray/invalid env API key — otherwise headless
  // `claude -p` fails with "Invalid API key · Fix external API key".
  // Per-agent model override (set during onboarding); empty = orchestrator
  // default. getAgentModel re-validates the charset so the interpolation below
  // can never carry shell syntax.
  const model = getAgentModel(db, "worker_model");
  const modelFlag = model ? ` --model ${model}` : "";
  const command = `cd ${process.cwd()} && (unset ANTHROPIC_API_KEY; claude -p "$(cat scripts/process-queue.md)"${modelFlag})`;
  return NextResponse.json({ queue, command });
}
