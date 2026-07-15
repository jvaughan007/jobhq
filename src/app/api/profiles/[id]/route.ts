import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  getProfile,
  setActiveProfile,
  archiveProfile,
  updateProfile,
  duplicateProfile,
  type ProfileCriteria,
} from "@/lib/profiles";
import { readJson, badRequest, notFoundJson, isNonEmptyString } from "@/lib/api";

export const dynamic = "force-dynamic";

function readCriteria(v: unknown): ProfileCriteria | undefined | null {
  if (v === undefined) return undefined;
  if (v === null || typeof v !== "object" || Array.isArray(v)) return null; // invalid
  return v as ProfileCriteria;
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!getProfile(db, id)) return notFoundJson();
  const body = await readJson(req);

  switch (body.action) {
    case "activate":
      setActiveProfile(db, id);
      break;
    case "archive":
      archiveProfile(db, id);
      break;
    case "duplicate": {
      const name = body.name !== undefined ? body.name : `${getProfile(db, id)!.name} copy`;
      if (!isNonEmptyString(name)) return badRequest("name must be a non-empty string");
      return NextResponse.json({ profile: duplicateProfile(db, id, name) });
    }
    case undefined: {
      if (body.name !== undefined && !isNonEmptyString(body.name)) {
        return badRequest("name must be a non-empty string");
      }
      const criteria = readCriteria(body.criteria);
      if (criteria === null) return badRequest("criteria must be an object");
      updateProfile(db, id, {
        name: body.name as string | undefined,
        careerDirection: body.careerDirection as string | undefined,
        baseResumePath: body.baseResumePath as string | undefined,
        skills: body.skills as string | undefined,
        criteria,
      });
      break;
    }
    default:
      return badRequest("unknown action");
  }
  return NextResponse.json({ profile: getProfile(db, id) });
}
