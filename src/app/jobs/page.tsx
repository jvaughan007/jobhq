import type { Metadata } from "next";
import { db } from "@/lib/db";
import { listJobsScoped } from "@/lib/queries";
import { ensureDefaultProfile, getActiveProfile } from "@/lib/profiles";
import { JobsScreen, type JobRow } from "@/components/screens/jobs";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Jobs" };

export default async function JobsPage({ searchParams }: { searchParams: Promise<{ all?: string }> }) {
  ensureDefaultProfile(db);
  const active = getActiveProfile(db);
  const allProfiles = (await searchParams).all === "1";
  // Trim the payload: the list never needs full JD text (up to 8 KB per job),
  // only whether a full description was captured.
  const jobs: JobRow[] = listJobsScoped(db, { profileId: active?.id, allProfiles }).map((j) => ({
    id: j.id,
    company: j.company,
    role: j.role,
    score: j.score,
    stage: j.stage,
    source: j.source,
    hasFullJd: !!j.jdText && j.jdText.length >= 400,
    followUpAt: j.followUpAt,
  }));
  return <JobsScreen jobs={jobs} profileName={active?.name ?? "your search"} allProfiles={allProfiles} />;
}
