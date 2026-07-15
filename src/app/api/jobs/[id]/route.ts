import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getJob, updateStage, setArchived } from "@/lib/queries";
import { readJson, badRequest, notFoundJson, isStage } from "@/lib/api";

export async function GET(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const job = getJob(db, id);
  return job ? NextResponse.json(job) : notFoundJson();
}

export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const body = await readJson(req);
  const now = new Date().toISOString();

  // Archive is the ONLY supported "remove from view" — we never hard-delete.
  if (body.archived !== undefined) {
    if (typeof body.archived !== "boolean") return badRequest("archived must be a boolean");
    const job = setArchived(db, id, body.archived, now);
    return job ? NextResponse.json(job) : notFoundJson();
  }
  if (body.stage !== undefined) {
    if (!isStage(body.stage)) return badRequest("invalid stage");
    const job = updateStage(db, id, body.stage, now);
    return job ? NextResponse.json(job) : notFoundJson();
  }
  return badRequest("nothing to update: provide stage or archived");
}
