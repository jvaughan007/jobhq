import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getOrCreateToday } from "@/lib/sessions";
import { getDailyGoal } from "@/lib/settings";
import { readJson, badRequest, toGoal } from "@/lib/api";

export async function POST(req: NextRequest) {
  const body = await readJson(req);
  let goal = getDailyGoal(db);
  if (body.goal !== undefined) {
    const parsed = toGoal(body.goal);
    if (parsed === null) return badRequest("goal must be a number");
    goal = parsed;
  }
  const now = new Date().toISOString();
  return NextResponse.json(getOrCreateToday(db, now.slice(0, 10), goal, now));
}
