import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  listProfiles,
  createProfile,
  getActiveProfile,
  profileJobCount,
  parseCriteria,
  ensureDefaultProfile,
} from "@/lib/profiles";

export const dynamic = "force-dynamic";

export function GET() {
  ensureDefaultProfile(db);
  const active = getActiveProfile(db);
  const profiles = listProfiles(db).map((p) => ({
    id: p.id,
    name: p.name,
    careerDirection: p.careerDirection,
    baseResumePath: p.baseResumePath,
    skills: p.skills,
    criteria: parseCriteria(p),
    isActive: !!p.isActive,
    jobCount: profileJobCount(db, p.id),
  }));
  return NextResponse.json({ profiles, activeId: active?.id ?? null });
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  if (!body.name || typeof body.name !== "string" || !body.name.trim()) {
    return NextResponse.json({ error: "name is required" }, { status: 400 });
  }
  if (body.criteria !== undefined && (body.criteria === null || typeof body.criteria !== "object" || Array.isArray(body.criteria))) {
    return NextResponse.json({ error: "criteria must be an object" }, { status: 400 });
  }
  const makeActive = body.makeActive ?? listProfiles(db).length === 0;
  const profile = createProfile(
    db,
    {
      name: body.name,
      careerDirection: body.careerDirection,
      baseResumePath: body.baseResumePath,
      skills: body.skills,
      criteria: body.criteria,
    },
    makeActive
  );
  return NextResponse.json({ profile }, { status: 201 });
}
