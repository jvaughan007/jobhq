import type { Metadata } from "next";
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
import { OnboardingWizard } from "@/components/onboarding/wizard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Welcome" };

export default function OnboardingPage() {
  const active = getActiveProfile(db);
  const criteria = active ? parseCriteria(active) : {};
  const initialStatus = {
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
  };
  return <OnboardingWizard initialStatus={initialStatus} />;
}
