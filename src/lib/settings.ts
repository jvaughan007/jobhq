import { eq } from "drizzle-orm";
import type { DB } from "@/lib/db";
import { settings } from "@/lib/db/schema";

export function getSetting(database: DB, key: string): string | undefined {
  return database.select().from(settings).where(eq(settings.key, key)).get()?.value;
}

export function setSetting(database: DB, key: string, value: string): void {
  database
    .insert(settings)
    .values({ key, value })
    .onConflictDoUpdate({ target: settings.key, set: { value } })
    .run();
}

// Model ids are interpolated into the shell commands the user copies into a
// terminal — restrict to a safe charset at BOTH write and read time so a
// poisoned settings row can never smuggle shell syntax into that command.
export const MODEL_ID_RE = /^[a-z0-9.-]{0,64}$/i;

/** The stored per-agent model, or "" if unset/invalid. Always shell-safe. */
export function getAgentModel(database: DB, key: "scout_model" | "worker_model"): string {
  const v = getSetting(database, key) ?? "";
  return MODEL_ID_RE.test(v) ? v : "";
}

export const DEFAULT_DAILY_GOAL = 3;

export function getDailyGoal(database: DB): number {
  const v = getSetting(database, "daily_goal");
  return v ? Number(v) : DEFAULT_DAILY_GOAL;
}

export function setDailyGoal(database: DB, n: number): void {
  setSetting(database, "daily_goal", String(Math.max(1, Math.floor(n))));
}
