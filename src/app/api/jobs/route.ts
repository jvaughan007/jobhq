import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getJob, listJobs } from "@/lib/queries";
import { addJob } from "@/lib/jobs";
import { getActiveProfile } from "@/lib/profiles";
import { jobs } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { readJson, badRequest, isStage, isNonEmptyString } from "@/lib/api";

export function GET(req: NextRequest) {
  const stage = req.nextUrl.searchParams.get("stage");
  if (stage !== null && !isStage(stage)) return badRequest("invalid stage");
  return NextResponse.json(listJobs(db, stage ?? undefined));
}

// Manual add ("Add a job" in the UI). Roles the user found themselves are
// already vetted by them, so they land in Qualified, attributed to the active
// profile. Dedup/repost handling is the same as the Scout's (via addJob).
export async function POST(req: NextRequest) {
  const body = await readJson(req);
  if (!isNonEmptyString(body.company)) return badRequest("company is required");
  if (!isNonEmptyString(body.role)) return badRequest("role is required");
  if (body.url !== undefined && typeof body.url !== "string") return badRequest("url must be a string");
  if (body.notes !== undefined && typeof body.notes !== "string") return badRequest("notes must be a string");

  const now = new Date().toISOString();
  const result = addJob(
    db,
    {
      company: body.company.trim(),
      role: body.role.trim(),
      url: isNonEmptyString(body.url) ? body.url.trim() : null,
      notes: isNonEmptyString(body.notes) ? body.notes.trim() : null,
      source: "manual",
      // Manual adds are user-vetted: qualify them (the qualify floor).
      score: 75,
      rationale: "Added manually.",
    },
    now
  );

  const profile = getActiveProfile(db);
  if (result.action === "created" && profile) {
    db.update(jobs).set({ profileId: profile.id }).where(eq(jobs.id, result.id)).run();
  }
  return NextResponse.json({ ...result, job: getJob(db, result.id) }, { status: result.action === "created" ? 201 : 200 });
}
