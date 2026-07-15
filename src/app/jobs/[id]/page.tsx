import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getJob } from "@/lib/queries";
import { getDocuments } from "@/lib/queue";
import { getProfile, getActiveProfile } from "@/lib/profiles";
import { ensureSteps, getSteps } from "@/lib/steps";
import { JobDetailScreen, type JobDetailData } from "@/components/screens/job-detail";

export const dynamic = "force-dynamic";

const STEP_STAGES = ["qualified", "applied", "interview", "offer"];

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const job = getJob(db, id);
  return { title: job ? `${job.company} — ${job.role}` : "Job" };
}

export default async function JobDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const job = getJob(db, id);
  if (!job) notFound();

  const profile = (job.profileId ? getProfile(db, job.profileId) : null) ?? getActiveProfile(db);
  const documents = getDocuments(db, job.id).map((d) => ({ kind: d.kind, path: d.path, createdAt: d.createdAt }));

  // The guided checklist applies to roles being pursued; create the step rows
  // lazily on first view so completion never silently no-ops.
  let steps: ReturnType<typeof getSteps> = [];
  if (STEP_STAGES.includes(job.stage) && !job.archived) {
    ensureSteps(db, job.id);
    steps = getSteps(db, job.id);
  }

  const data: JobDetailData = {
    id: job.id,
    company: job.company,
    role: job.role,
    score: job.score,
    stage: job.stage,
    rationale: job.rationale,
    jdText: job.jdText,
    url: job.url,
    source: job.source,
    compMin: job.compMin,
    compMax: job.compMax,
    location: job.location,
    workMode: job.workMode,
    postedAt: job.postedAt,
    firstSeenAt: job.firstSeenAt,
    appliedAt: job.appliedAt,
    qualifiedAt: job.qualifiedAt,
    closedAt: job.closedAt,
    followUpAt: job.followUpAt,
    createdAt: job.createdAt,
    archived: !!job.archived,
    profileName: profile?.name ?? "your search",
  };

  return (
    <JobDetailScreen
      job={data}
      documents={documents}
      steps={steps.map((s) => ({ stepKey: s.stepKey, status: s.status, completedAt: s.completedAt }))}
    />
  );
}
