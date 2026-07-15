import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { setDailyGoal, getDailyGoal, getSetting, setSetting, MODEL_ID_RE } from "@/lib/settings";
import { readJson, badRequest, toGoal } from "@/lib/api";

export const dynamic = "force-dynamic";

// Only keys the app actually reads may be written — arbitrary key/value writes
// would let any request squat on future settings semantics.
const SETTING_KEYS = ["user_name", "notify_completions", "notify_followups", "scout_model", "worker_model"] as const;

export function GET() {
  return NextResponse.json({
    dailyGoal: getDailyGoal(db),
    userName: getSetting(db, "user_name") ?? "",
    notifyCompletions: getSetting(db, "notify_completions") === "1",
    notifyFollowups: getSetting(db, "notify_followups") === "1",
  });
}

export async function POST(req: NextRequest) {
  const body = await readJson(req);
  if (body.dailyGoal !== undefined) {
    const goal = toGoal(body.dailyGoal);
    if (goal === null) return badRequest("dailyGoal must be a number");
    setDailyGoal(db, goal);
  }
  if (body.key !== undefined) {
    if (!(SETTING_KEYS as readonly string[]).includes(String(body.key))) {
      return badRequest("unknown setting key");
    }
    if (body.value !== undefined && typeof body.value !== "string") {
      return badRequest("value must be a string");
    }
    const value = (body.value as string) ?? "";
    // Model ids end up inside a copyable shell command — enforce a safe charset.
    if ((body.key === "scout_model" || body.key === "worker_model") && !MODEL_ID_RE.test(value)) {
      return badRequest("model must be a short id (letters, digits, dots, dashes)");
    }
    setSetting(db, String(body.key), value);
  }
  return NextResponse.json({ dailyGoal: getDailyGoal(db), userName: getSetting(db, "user_name") ?? "" });
}
