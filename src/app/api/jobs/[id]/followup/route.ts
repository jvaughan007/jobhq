import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getJob, setFollowup } from "@/lib/queries";
import { ensureSteps, completeStep } from "@/lib/steps";
import { readJson, badRequest, notFoundJson, isIsoDate } from "@/lib/api";

export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!getJob(db, id)) return notFoundJson();

  const body = await readJson(req);
  if (body.date !== undefined && !isIsoDate(body.date)) {
    return badRequest("date must be YYYY-MM-DD");
  }
  const date = body.date as string | undefined;
  const now = new Date().toISOString();
  db.transaction(() => {
    if (date) setFollowup(db, id, date);
    ensureSteps(db, id); // step rows may not exist yet — completing must never silently no-op
    completeStep(db, id, "set_followup", now); // completing the step is the point, with or without a date
  });
  return NextResponse.json({ ok: true, followUpAt: date ?? null });
}
