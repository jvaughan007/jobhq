"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ExternalLink, ListChecks } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { formatDate } from "@/lib/format";

export interface StepItem {
  stepKey: string;
  status: "pending" | "done" | "skipped";
  completedAt: string | null;
}

const STEP_COPY: Record<string, { title: string; desc: string; action: string }> = {
  review_fit: { title: "Review the fit", desc: "Read the score rationale and the original posting.", action: "Mark reviewed" },
  generate_docs: { title: "Generate documents", desc: "Claude tailors your résumé and cover letter to this role.", action: "Mark done" },
  review_docs: { title: "Review documents", desc: "Open and skim both documents before you send anything.", action: "Mark reviewed" },
  fill_application: { title: "Fill the application", desc: "Complete the company's form with your details.", action: "Mark filled" },
  submit: { title: "Submit the application", desc: "You submit it yourself — JobHQ never auto-submits.", action: "Mark submitted" },
  set_followup: { title: "Set a follow-up", desc: "Pick a date to check back if you haven't heard anything.", action: "Set follow-up" },
};

const MILESTONE_TOAST: Record<string, string> = {
  first_app: "First application — it's officially a job search!",
  ten_apps: "10 applications submitted.",
  twenty_five_apps: "25 applications submitted.",
  seven_day_streak: "7-day streak.",
  first_interview: "First interview!",
  first_offer: "First offer!",
};

function defaultFollowup(): string {
  const d = new Date();
  d.setDate(d.getDate() + 7);
  return d.toISOString().slice(0, 10);
}

/**
 * The guided 6-step application checklist, shown on the job detail page for
 * roles being pursued. Completing "Submit" advances the job to Applied and
 * counts toward today's goal (handled server-side, transactionally).
 */
export function ApplicationSteps({
  jobId,
  steps,
  jobUrl,
  docsReady,
  onGenerate,
  generating,
}: {
  jobId: string;
  steps: StepItem[];
  jobUrl: string | null;
  docsReady: boolean;
  /** Owned by the parent so the Documents card and this step share one flow. */
  onGenerate: () => void;
  generating: boolean;
}) {
  const router = useRouter();
  const toast = useToast();
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [followupDate, setFollowupDate] = useState(defaultFollowup());

  const doneCount = steps.filter((s) => s.status !== "pending").length;
  const activeKey = steps.find((s) => s.status === "pending")?.stepKey ?? null;

  async function completeStep(stepKey: string) {
    setBusyKey(stepKey);
    try {
      const res = await fetch(`/api/jobs/${jobId}/steps/${stepKey}/complete`, { method: "POST" });
      if (!res.ok) throw new Error();
      const data = (await res.json()) as { awarded?: string[] };
      if (stepKey === "submit") {
        toast({ tone: "success", title: "Marked as applied", description: "This counts toward today's goal." });
      }
      for (const key of data.awarded ?? []) {
        toast({ tone: "success", title: "Milestone earned", description: MILESTONE_TOAST[key] ?? key });
      }
      router.refresh();
    } catch {
      toast({ tone: "danger", title: "Couldn't save that step", description: "Please try again." });
    } finally {
      setBusyKey(null);
    }
  }

  async function setFollowup() {
    setBusyKey("set_followup");
    try {
      const res = await fetch(`/api/jobs/${jobId}/followup`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ date: followupDate }),
      });
      if (!res.ok) throw new Error();
      toast({ tone: "success", title: "Follow-up set", description: `You'll see a reminder on ${formatDate(followupDate)}.` });
      router.refresh();
    } catch {
      toast({ tone: "danger", title: "Couldn't set the follow-up", description: "Please try again." });
    } finally {
      setBusyKey(null);
    }
  }

  function actionFor(stepKey: string) {
    const copy = STEP_COPY[stepKey];
    if (stepKey === "generate_docs" && !docsReady) {
      return (
        <Button size="sm" onClick={onGenerate} loading={generating}>
          Generate documents
        </Button>
      );
    }
    if (stepKey === "set_followup") {
      return (
        <div className="flex items-center gap-2">
          <label htmlFor={`followup-${jobId}`} className="sr-only">
            Follow-up date
          </label>
          <input
            id={`followup-${jobId}`}
            type="date"
            value={followupDate}
            onChange={(e) => setFollowupDate(e.target.value)}
            className="text-[13px] font-medium text-text bg-card border border-border rounded-[7px] px-2.5 py-[7px] focus:outline-none focus:border-accent focus:ring-[3px] focus:ring-[var(--ring)]"
          />
          <Button size="sm" onClick={setFollowup} loading={busyKey === "set_followup"}>
            Set follow-up
          </Button>
        </div>
      );
    }
    return (
      <div className="flex items-center gap-2.5">
        {stepKey === "fill_application" && jobUrl && (
          <a
            href={jobUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-accent rounded-[7px] px-1 py-1"
          >
            <ExternalLink className="size-[13px]" aria-hidden />
            Open posting
          </a>
        )}
        <Button
          size="sm"
          variant={stepKey === "submit" ? "primary" : "secondary"}
          onClick={() => completeStep(stepKey)}
          loading={busyKey === stepKey}
        >
          {copy.action}
        </Button>
      </div>
    );
  }

  return (
    <section className="bg-card border border-border rounded-lg p-[22px] flex flex-col gap-4" aria-label="Application steps">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <ListChecks className="size-[17px] text-text2" aria-hidden />
          <h2 className="text-base font-semibold text-text">Application steps</h2>
        </div>
        <span className="text-[13px] font-medium text-text2 tabular-nums" aria-live="polite">
          {doneCount} of {steps.length} done
        </span>
      </div>
      <ol className="flex flex-col">
        {steps.map((s, i) => {
          const copy = STEP_COPY[s.stepKey] ?? { title: s.stepKey, desc: "", action: "Mark done" };
          const done = s.status !== "pending";
          const active = s.stepKey === activeKey;
          return (
            <li key={s.stepKey} className="flex gap-3.5">
              <div className="flex flex-col items-center shrink-0 w-[26px]">
                <span
                  className={
                    done
                      ? "size-[26px] rounded-full bg-success-soft border border-success-border flex items-center justify-center"
                      : active
                        ? "size-[26px] rounded-full bg-accent text-accent-fg flex items-center justify-center text-xs font-bold"
                        : "size-[26px] rounded-full bg-card2 border border-border flex items-center justify-center text-xs font-semibold text-text3"
                  }
                >
                  {done ? <Check className="size-3.5 text-success" aria-hidden /> : i + 1}
                </span>
                {i < steps.length - 1 && <span className="w-0.5 flex-1 bg-border min-h-3" aria-hidden />}
              </div>
              <div className={`flex-1 flex items-start justify-between gap-4 min-w-0 ${i < steps.length - 1 ? "pb-4" : ""}`}>
                <div className="flex flex-col gap-0.5 min-w-0">
                  <span className={`text-sm font-semibold ${done ? "text-text2 line-through decoration-border" : active ? "text-text" : "text-text3"}`}>
                    {copy.title}
                    {done && <span className="sr-only"> (done)</span>}
                  </span>
                  <span className={`text-[13px] leading-[19px] ${active ? "text-text2" : "text-text3"}`}>
                    {done && s.completedAt ? `Done ${formatDate(s.completedAt)}` : copy.desc}
                  </span>
                </div>
                {active && <div className="shrink-0">{actionFor(s.stepKey)}</div>}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
