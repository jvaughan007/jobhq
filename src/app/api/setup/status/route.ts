import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSetting } from "@/lib/settings";
import { getActiveProfile, parseCriteria } from "@/lib/profiles";
import {
  commandExists,
  libreofficeExists,
  careerProfileExists,
  searchesConfigExists,
  resumeWriterSkillExists,
  envKeyStatus,
} from "@/lib/setup";

export const dynamic = "force-dynamic";

// Deterministic setup-health checks (PATH lookups + file existence — no AI,
// no network). Used by onboarding and the Settings health section.
export function GET() {
  const active = getActiveProfile(db);
  const criteria = active ? parseCriteria(active) : {};
  return NextResponse.json({
    claudeCli: commandExists("claude"),
    libreoffice: libreofficeExists(),
    careerProfile: careerProfileExists(),
    resumeWriterSkill: resumeWriterSkillExists(),
    searchesConfig: searchesConfigExists(),
    envKeys: envKeyStatus(),
    activeProfile: active
      ? { name: active.name, hasCriteria: !!(criteria.roleIncludes?.length || criteria.queries?.length) }
      : null,
    onboardingComplete: getSetting(db, "onboarding_complete") === "1",
    scoutModel: getSetting(db, "scout_model") ?? "",
    workerModel: getSetting(db, "worker_model") ?? "",
  });
}
