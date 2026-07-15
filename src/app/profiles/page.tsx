import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell";
import { ProfilesScreen } from "@/components/screens/profiles";
import { db } from "@/lib/db";
import { ensureDefaultProfile, listProfiles, parseCriteria, profileJobCount } from "@/lib/profiles";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Profiles" };

export default async function ProfilesPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>;
}) {
  const sp = await searchParams;
  ensureDefaultProfile(db);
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
  return (
    <AppShell active="profiles" title="Profiles">
      <ProfilesScreen profiles={profiles} openNew={sp.new === "1"} />
    </AppShell>
  );
}
