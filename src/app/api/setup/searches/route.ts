import { NextRequest, NextResponse } from "next/server";
import { readJson, badRequest } from "@/lib/api";
import { writeSearches } from "@/lib/setup";

function toStringArray(v: unknown): string[] | null {
  if (v === undefined) return [];
  if (!Array.isArray(v) || v.some((x) => typeof x !== "string")) return null;
  return v as string[];
}

// Writes scout/searches.json (the deterministic fetcher's config) from
// onboarding answers.
export async function POST(req: NextRequest) {
  const body = await readJson(req);
  const targetTitles = toStringArray(body.targetTitles);
  const keywords = toStringArray(body.keywords);
  const greenhouse = toStringArray(body.greenhouse);
  const lever = toStringArray(body.lever);
  if (!targetTitles || targetTitles.filter((t) => t.trim()).length === 0) {
    return badRequest("targetTitles must be a non-empty string array");
  }
  if (!keywords || !greenhouse || !lever) return badRequest("keywords/greenhouse/lever must be string arrays");
  if (body.remote !== undefined && typeof body.remote !== "boolean") return badRequest("remote must be a boolean");

  const path = writeSearches({
    targetTitles,
    keywords,
    remote: body.remote as boolean | undefined,
    greenhouse,
    lever,
  });
  return NextResponse.json({ ok: true, path: path.replace(process.cwd() + "/", "") });
}
