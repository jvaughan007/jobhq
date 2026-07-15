"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Archive,
  ArrowRight,
  Banknote,
  CalendarClock,
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  FilePlus2,
  Files,
  FileText,
  FolderSearch,
  History,
  Mail,
  MapPin,
  RefreshCw,
  RotateCcw,
  Scale,
  Sparkles,
  TerminalSquare,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/feedback";
import { useToast } from "@/components/ui/toast";
import { scoreBand, type ScoreBand } from "@/components/ui/badge";
import { ApplicationSteps, type StepItem } from "@/components/ApplicationSteps";
import { formatComp, formatDate, fileUrl } from "@/lib/format";

export interface JobDetailData {
  id: string;
  company: string;
  role: string;
  score: number | null;
  stage: string;
  rationale: string | null;
  jdText: string | null;
  url: string | null;
  source: string | null;
  compMin: number | null;
  compMax: number | null;
  location: string | null;
  workMode: string | null;
  postedAt: string | null;
  firstSeenAt: string | null;
  appliedAt: string | null;
  qualifiedAt: string | null;
  closedAt: string | null;
  followUpAt: string | null;
  createdAt: string;
  archived: boolean;
  profileName: string;
}
export interface DocItem {
  kind: string;
  path: string;
  createdAt: string | null;
}

const BAND_CHIP: Record<ScoreBand, string> = {
  strong: "bg-band-strong-soft border-band-strong text-band-strong",
  apply: "bg-band-apply-soft border-band-apply text-band-apply",
  borderline: "bg-band-border-soft border-band-border text-band-border",
  skip: "bg-band-skip-soft border-border text-band-skip",
};
const BAND_LABEL: Record<ScoreBand, string> = {
  strong: "Strong fit",
  apply: "Worth applying",
  borderline: "Borderline",
  skip: "Skip",
};
const STAGE_OPTIONS = [
  { db: "qualified", label: "Qualified" },
  { db: "applied", label: "Applied" },
  { db: "interview", label: "Interviewing" },
  { db: "offer", label: "Offer" },
  { db: "rejected", label: "Rejected" },
  { db: "closed", label: "Closed" },
  { db: "skip", label: "Skip" },
];

/** Stages where the guided application checklist applies. */
const STEP_STAGES = ["qualified", "applied", "interview", "offer"];

export function JobDetailScreen({
  job,
  documents,
  steps,
}: {
  job: JobDetailData;
  documents: DocItem[];
  steps: StepItem[];
}) {
  const router = useRouter();
  const toast = useToast();
  const [generating, setGenerating] = useState(false);
  const [workerCommand, setWorkerCommand] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmArchive, setConfirmArchive] = useState(false);
  const [stage, setStage] = useState(job.stage);

  const band = job.score != null ? scoreBand(job.score) : "skip";
  const docsReady = documents.length > 0;
  const showSteps = STEP_STAGES.includes(job.stage) && !job.archived && steps.length > 0;

  async function patch(body: object): Promise<boolean> {
    setBusy(true);
    try {
      const res = await fetch(`/api/jobs/${job.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error();
      router.refresh();
      return true;
    } catch {
      toast({ tone: "danger", title: "Couldn't save the change", description: "Please try again." });
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function generate() {
    setGenerating(true);
    try {
      const res = await fetch(`/api/jobs/${job.id}/generate`, { method: "POST" });
      if (!res.ok) throw new Error();
      const data = (await res.json()) as { command?: string };
      // The app never calls AI. Generation is queued; Claude Code does the
      // writing when the user runs the worker command.
      setWorkerCommand(data.command ?? null);
      router.refresh();
    } catch {
      toast({ tone: "danger", title: "Couldn't queue the documents", description: "Please try again." });
    } finally {
      setGenerating(false);
    }
  }

  async function copyCommand() {
    if (!workerCommand) return;
    try {
      await navigator.clipboard.writeText(workerCommand);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({ tone: "warning", title: "Couldn't copy", description: "Select the command text and copy it manually." });
    }
  }

  const activity = [
    { icon: Sparkles, title: job.score != null ? `Scored ${job.score} — ${BAND_LABEL[band]}` : "Sourced", time: formatDate(job.createdAt) },
    docsReady
      ? {
          icon: FileText,
          title: "Documents generated",
          time: formatDate(documents.map((d) => d.createdAt).filter(Boolean).sort().at(-1) ?? null),
        }
      : null,
    job.qualifiedAt ? { icon: ArrowRight, title: "Marked qualified", time: formatDate(job.qualifiedAt) } : null,
    job.appliedAt ? { icon: ArrowRight, title: "Stage changed to Applied", time: formatDate(job.appliedAt) } : null,
    job.followUpAt ? { icon: CalendarClock, title: `Follow-up set for ${formatDate(job.followUpAt)}`, time: formatDate(job.followUpAt) } : null,
  ].filter(Boolean) as { icon: typeof Sparkles; title: string; time: string }[];

  return (
    <AppShell
      active="jobs"
      title={
        <div className="flex items-center gap-[7px] text-[13px] font-medium text-text2 min-w-0">
          <Link href="/jobs" className="hover:text-text rounded-sm">Jobs</Link>
          <ChevronRight className="size-3.5 text-text3 shrink-0" aria-hidden />
          <h1 className="text-text truncate text-[13px] font-medium">{job.company} — {job.role}</h1>
        </div>
      }
      actions={
        <Button variant="secondary" size="sm" onClick={() => router.push("/jobs")}>
          <ChevronLeft className="size-[15px] -ml-1" aria-hidden />
          Back to Jobs
        </Button>
      }
    >
      <div className="max-w-[1024px] mx-auto flex flex-col gap-[18px]">
        {job.archived && (
          <div className="flex items-center gap-3 bg-card2 border border-border rounded-[10px] px-4 py-3.5">
            <Archive className="size-[18px] text-text3 shrink-0" aria-hidden />
            <div className="flex-1 text-[13px] leading-[19px] font-medium text-text2">
              This job is archived — read-only and hidden from your pipeline. Nothing has been deleted.
            </div>
            <Button variant="secondary" size="sm" onClick={() => patch({ archived: false })} loading={busy}>
              <RotateCcw className="size-[13px]" aria-hidden />
              Restore
            </Button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_332px] gap-5 items-start">
          {/* LEFT */}
          <div className="flex flex-col gap-[18px] min-w-0">
            <section className="bg-card border border-border rounded-lg p-[22px]">
              <div className="flex items-center gap-2 text-xs font-medium text-text2 mb-3">
                <FolderSearch className="size-3.5" aria-hidden />
                <span>From your <b className="font-semibold text-text2">{job.profileName}</b> profile</span>
              </div>
              <div className="flex items-start justify-between gap-4">
                <div className="flex flex-col gap-1.5 min-w-0">
                  <h2 className="text-2xl leading-[30px] font-semibold text-text">{job.role}</h2>
                  <div className="flex items-center gap-2.5 text-[15px] font-medium text-text2">
                    <span className="size-6 rounded-md bg-card2 border border-border flex items-center justify-center text-[11px] font-bold text-text2 shrink-0" aria-hidden>
                      {job.company.charAt(0).toUpperCase()}
                    </span>
                    {job.company}
                  </div>
                </div>
                {job.score != null && (
                  <span className={`inline-flex items-center gap-1.5 border rounded-full px-3 py-1.5 shrink-0 ${BAND_CHIP[band]}`}>
                    <b className="text-base font-bold tabular-nums">{job.score}</b>
                    <span className="text-xs font-semibold">{BAND_LABEL[band]}</span>
                  </span>
                )}
              </div>
              <div className="h-px bg-border my-[18px]" aria-hidden />
              <div className="grid grid-cols-2 gap-x-8 gap-y-4">
                {[
                  { icon: Banknote, label: "Compensation", value: formatComp(job.compMin, job.compMax) },
                  { icon: MapPin, label: "Location", value: job.location || (job.workMode === "remote" ? "Remote" : "—") },
                  { icon: CalendarPlus, label: "Posted", value: formatDate(job.postedAt) },
                  { icon: Eye, label: "First seen", value: formatDate(job.firstSeenAt) },
                ].map((m) => (
                  <div key={m.label} className="flex items-start gap-2.5">
                    <m.icon className="size-4 text-text3 mt-0.5 shrink-0" aria-hidden />
                    <div className="flex flex-col gap-px">
                      <span className="text-[11px] font-medium uppercase tracking-[0.03em] text-text2">{m.label}</span>
                      <span className="text-sm font-semibold text-text">{m.value}</span>
                    </div>
                  </div>
                ))}
              </div>
              {job.url && (
                <div className="flex items-center gap-2.5 mt-[18px]">
                  <a href={job.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-accent rounded-sm">
                    <ArrowRight className="size-[15px]" aria-hidden />
                    View original posting
                  </a>
                  {job.source && <span className="text-xs font-medium text-text2 bg-card2 border border-border rounded-sm px-[9px] py-[3px]">{job.source}</span>}
                </div>
              )}
            </section>

            {showSteps && (
              <ApplicationSteps
                jobId={job.id}
                steps={steps}
                jobUrl={job.url}
                docsReady={docsReady}
                onGenerate={generate}
                generating={generating}
              />
            )}

            {workerCommand && !docsReady && (
              <section className="bg-card border border-accent-border rounded-lg p-[22px] flex flex-col gap-3" aria-live="polite">
                <div className="flex items-center gap-2.5">
                  <TerminalSquare className="size-[17px] text-accent" aria-hidden />
                  <h2 className="text-base font-semibold text-text">Queued — now run the Worker</h2>
                </div>
                <p className="text-[13px] leading-5 text-text2">
                  JobHQ never calls AI itself. Paste this into your terminal — Claude Code will write the documents
                  on your subscription, usually in a minute or two.
                </p>
                <div className="flex items-stretch gap-2">
                  <code className="flex-1 text-xs font-mono text-text bg-card2 border border-border rounded-[7px] px-3 py-2.5 overflow-x-auto whitespace-nowrap">
                    {workerCommand}
                  </code>
                  <Button variant="secondary" size="sm" onClick={copyCommand} className="shrink-0">
                    <Copy className="size-[13px]" aria-hidden />
                    {copied ? "Copied" : "Copy"}
                  </Button>
                </div>
                <div>
                  <Button variant="ghost" size="sm" onClick={() => router.refresh()}>
                    <RefreshCw className="size-[13px]" aria-hidden />
                    Check for documents
                  </Button>
                </div>
              </section>
            )}

            {job.rationale && (
              <section className="bg-card border border-border rounded-lg p-[22px] flex flex-col gap-3">
                <div className="flex items-center gap-2.5">
                  <Scale className="size-[17px] text-text2" aria-hidden />
                  <h2 className="text-base font-semibold text-text">
                    {job.score != null ? `Why Claude scored this ${job.score}` : "Claude's take"}
                  </h2>
                </div>
                <div className="text-sm leading-[22px] text-text2">{job.rationale}</div>
              </section>
            )}

            <section className="bg-card border border-border rounded-lg p-[22px] flex flex-col gap-3.5">
              <div className="flex items-center gap-2.5">
                <FileText className="size-[17px] text-text2" aria-hidden />
                <h2 className="text-base font-semibold text-text">Job description</h2>
              </div>
              {job.jdText ? (
                <div className="text-sm leading-[23px] text-text2 whitespace-pre-wrap">{job.jdText}</div>
              ) : (
                <div className="text-sm text-text2">No description captured. Open the original posting to read it.</div>
              )}
            </section>

            <section className="bg-card border border-border rounded-lg p-[22px] flex flex-col gap-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Files className="size-[17px] text-text2" aria-hidden />
                  <h2 className="text-base font-semibold text-text">Documents</h2>
                </div>
                {docsReady && !job.archived && (
                  <Button variant="secondary" size="sm" onClick={generate} loading={generating} className="hover:border-accent hover:text-accent">
                    <RefreshCw className="size-[13px]" aria-hidden />
                    Regenerate
                  </Button>
                )}
              </div>
              {docsReady ? (
                <div className="flex flex-col gap-3">
                  {[
                    { kind: "resume", icon: FileText, label: "Resume" },
                    { kind: "cover", icon: Mail, label: "Cover letter" },
                  ]
                    .filter((x) => documents.some((d) => d.kind === x.kind))
                    .map(({ kind, icon: Icon, label }) => (
                      <div key={label} className="flex items-center gap-3.5 border border-border rounded-[10px] px-4 py-3.5 hover:border-accent-border hover:bg-card2">
                        <span className="size-[38px] rounded-[9px] bg-accent-soft flex items-center justify-center shrink-0" aria-hidden>
                          <Icon className="size-[19px] text-accent" />
                        </span>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-semibold text-text">{label} — {job.company}</div>
                          <div className="text-xs text-text2 truncate">Tailored by Claude</div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {documents.filter((x) => x.kind === kind).map((x) => (
                            <a key={x.path} href={fileUrl(x.path)} target="_blank" rel="noreferrer"
                              className={`inline-flex items-center gap-1.5 text-xs font-semibold rounded-[7px] px-3 py-2 ${x.path.endsWith(".pdf") ? "text-accent-fg bg-accent hover:brightness-110" : "text-text bg-card border border-border hover:bg-card2"}`}
                              aria-label={`Open ${label.toLowerCase()} ${x.path.endsWith(".pdf") ? "PDF" : "DOCX"}`}>
                              {x.path.endsWith(".pdf") ? "PDF" : "DOCX"}
                            </a>
                          ))}
                        </div>
                      </div>
                    ))}
                </div>
              ) : workerCommand ? (
                <div className="text-[13px] leading-5 text-text2">
                  Waiting for the Worker — run the command above, then check back here.
                </div>
              ) : (
                <div className="flex flex-col items-center text-center gap-3.5 px-6 pt-[18px] pb-2">
                  <span className="size-12 rounded-xl bg-accent-soft flex items-center justify-center" aria-hidden>
                    <FilePlus2 className="size-[23px] text-accent" />
                  </span>
                  <div className="flex flex-col gap-1.5 max-w-[380px]">
                    <div className="text-[15px] font-semibold text-text">No documents yet</div>
                    <div className="text-[13px] leading-5 text-text2">
                      Claude will write a résumé and cover letter tailored to this role using your profile and the job description.
                    </div>
                  </div>
                  {!job.archived && (
                    <Button onClick={generate} loading={generating}>
                      <Sparkles className="size-4" aria-hidden />
                      Generate documents
                    </Button>
                  )}
                </div>
              )}
            </section>

            <section className="bg-card border border-border rounded-lg p-[22px] flex flex-col gap-4">
              <div className="flex items-center gap-2.5">
                <History className="size-[17px] text-text2" aria-hidden />
                <h2 className="text-base font-semibold text-text">Activity</h2>
              </div>
              <div className="flex flex-col">
                {activity.map((ev, i) => (
                  <div key={i} className="flex gap-3.5">
                    <div className="flex flex-col items-center shrink-0 w-[22px]" aria-hidden>
                      <span className="size-[22px] rounded-full bg-card2 border border-border flex items-center justify-center">
                        <ev.icon className="size-3 text-text2" />
                      </span>
                      {i < activity.length - 1 && <span className="w-0.5 flex-1 bg-border min-h-3.5" />}
                    </div>
                    <div className="flex flex-col gap-0.5 pb-4">
                      <span className="text-sm font-medium text-text">{ev.title}</span>
                      <span className="font-mono text-xs text-text2 tabular-nums">{ev.time}</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* RIGHT RAIL */}
          <div className="flex flex-col gap-[18px]">
            {!job.archived && (
              <>
                <section className="bg-card border border-border rounded-lg p-[18px] flex flex-col gap-3">
                  <label htmlFor="stage-select" className="text-sm font-semibold text-text">
                    Change stage
                  </label>
                  <select
                    id="stage-select"
                    value={stage}
                    onChange={(e) => setStage(e.target.value)}
                    className="text-sm font-medium text-text bg-card border border-border rounded px-3 py-[9px] focus:outline-none focus:border-accent focus:ring-[3px] focus:ring-[var(--ring)]"
                  >
                    {STAGE_OPTIONS.map((o) => (
                      <option key={o.db} value={o.db}>{o.label}</option>
                    ))}
                  </select>
                  <Button className="w-full" disabled={stage === job.stage} loading={busy} onClick={() => patch({ stage })}>
                    Save stage change
                  </Button>
                </section>

                <section className="bg-card border border-border rounded-lg p-[18px] flex flex-col gap-3">
                  <h2 className="text-sm font-semibold text-text">Follow-up</h2>
                  <div className="flex items-center gap-2.5 bg-card2 border border-border rounded px-3 py-2.5">
                    <CalendarClock className="size-[17px] text-text2 shrink-0" aria-hidden />
                    <div className="flex-1">
                      <div className="text-sm font-semibold text-text tabular-nums">{job.followUpAt ? formatDate(job.followUpAt) : "Not set"}</div>
                      <div className="text-[11px] text-text2">{job.followUpAt ? "Reminder set" : "Set one in the steps checklist"}</div>
                    </div>
                  </div>
                </section>

                <section className="bg-card border border-border rounded-lg p-[18px] flex flex-col gap-2.5">
                  <Button variant="secondary" className="w-full hover:border-danger-solid hover:text-danger-solid" onClick={() => setConfirmArchive(true)}>
                    <Archive className="size-[15px]" aria-hidden />
                    Archive job
                  </Button>
                  <span className="text-[11px] leading-4 text-text2 text-center">
                    Moves it out of your pipeline. Restore anytime — it&apos;s never deleted.
                  </span>
                </section>
              </>
            )}
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmArchive}
        title="Archive this job?"
        description={`${job.company} — ${job.role} moves to Archived and stops appearing in your pipeline. Your documents and history are kept, and you can restore it anytime. Nothing is deleted.`}
        confirmLabel="Archive job"
        busy={busy}
        onCancel={() => setConfirmArchive(false)}
        onConfirm={async () => {
          const ok = await patch({ archived: true });
          if (ok) setConfirmArchive(false);
        }}
      />
    </AppShell>
  );
}
