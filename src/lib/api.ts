import { NextResponse } from "next/server";
import type { Stage } from "@/lib/scoring";

/** Parse a JSON body, treating malformed/missing bodies as an empty object. */
export async function readJson(req: Request): Promise<Record<string, unknown>> {
  const body = await req.json().catch(() => null);
  return body && typeof body === "object" && !Array.isArray(body)
    ? (body as Record<string, unknown>)
    : {};
}

export function badRequest(message: string): NextResponse {
  return NextResponse.json({ error: message }, { status: 400 });
}

export function notFoundJson(): NextResponse {
  return NextResponse.json({ error: "not found" }, { status: 404 });
}

export const STAGES = [
  "sourced",
  "qualified",
  "skip",
  "applied",
  "interview",
  "offer",
  "rejected",
  "closed",
] as const satisfies readonly Stage[];

export function isStage(v: unknown): v is Stage {
  return typeof v === "string" && (STAGES as readonly string[]).includes(v);
}

/** Plain calendar date, YYYY-MM-DD (the format all followup comparisons assume). */
export function isIsoDate(v: unknown): v is string {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

/** Coerce a daily-goal value: finite number → clamped 1..50 integer, else null. */
export function toGoal(v: unknown): number | null {
  if (typeof v !== "number" || !Number.isFinite(v)) return null;
  return Math.min(50, Math.max(1, Math.floor(v)));
}

export function isNonEmptyString(v: unknown): v is string {
  return typeof v === "string" && v.trim().length > 0;
}
