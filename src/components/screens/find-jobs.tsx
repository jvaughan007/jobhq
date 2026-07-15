"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Copy,
  FolderSearch,
  Inbox,
  Radar,
  RefreshCw,
  ShieldCheck,
  TerminalSquare,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { ScoreChip } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";

export interface RecentJob {
  id: string;
  company: string;
  role: string;
  source: string | null;
  score: number | null;
  stage: string;
}

/**
 * Find Jobs is deliberately honest about how sourcing works: the app never
 * calls AI, so this screen hands the user the exact Scout command to run in
 * Claude Code and shows the real results of the latest run from the database.
 */
export function FindJobsScreen({
  profileName,
  criteriaSummary,
  scoutCommand,
  recentJobs,
  recentWindowLabel,
}: {
  profileName: string;
  criteriaSummary: string;
  scoutCommand: string;
  /** Jobs added recently (the latest Scout run's output), newest first. */
  recentJobs: RecentJob[];
  recentWindowLabel: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const [copied, setCopied] = useState(false);

  async function copyCommand() {
    try {
      await navigator.clipboard.writeText(scoutCommand);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({ tone: "warning", title: "Couldn't copy", description: "Select the command text and copy it manually." });
    }
  }

  return (
    <AppShell active="find" title="Find Jobs">
      <div className="max-w-[760px] mx-auto flex flex-col gap-[22px]">
        <section className="bg-card border border-border rounded-xl px-[34px] py-9 flex flex-col items-center text-center gap-[18px] shadow-[var(--shadow)]">
          <span className="size-[60px] rounded-xl bg-accent-soft flex items-center justify-center" aria-hidden>
            <Radar className="size-[29px] text-accent" />
          </span>
          <div className="flex flex-col gap-2.5 max-w-[520px]">
            <h2 className="text-2xl leading-[30px] font-semibold text-text">Find new jobs for {profileName}</h2>
            <div className="text-[15px] leading-[23px] text-text2">
              The Scout searches compliant job boards and scores every role it finds against{" "}
              <b className="font-semibold text-text">this profile&apos;s</b> criteria — your target titles, comp floor,
              location, and skills. Only roles you haven&apos;t seen before are added.
            </div>
          </div>
          <div className="inline-flex flex-wrap items-center justify-center gap-3 bg-card2 border border-border rounded-[10px] px-3.5 py-2.5">
            <span className="inline-flex items-center gap-2 text-[13px] font-semibold text-text">
              <FolderSearch className="size-[15px] text-text2" aria-hidden />
              Searching as: <span className="text-accent">{profileName}</span>
            </span>
            <span className="w-px h-4 bg-border" aria-hidden />
            <span className="text-xs font-medium text-text2">{criteriaSummary}</span>
            <Link href="/profiles" className="text-xs font-semibold text-text2 hover:text-accent rounded-sm">
              Change
            </Link>
          </div>

          <div className="w-full max-w-[560px] flex flex-col gap-2.5 text-left">
            <div className="flex items-center gap-2 text-[13px] font-semibold text-text">
              <TerminalSquare className="size-4 text-accent" aria-hidden />
              Run the Scout in your terminal
            </div>
            <div className="flex items-stretch gap-2">
              <code className="flex-1 text-xs font-mono text-text bg-card2 border border-border rounded-[7px] px-3 py-2.5 overflow-x-auto whitespace-nowrap">
                {scoutCommand}
              </code>
              <Button variant="secondary" size="sm" onClick={copyCommand} className="shrink-0">
                <Copy className="size-[13px]" aria-hidden />
                {copied ? "Copied" : "Copy"}
              </Button>
            </div>
            <p className="text-xs leading-[18px] text-text2">
              JobHQ never calls AI itself — Claude Code does the searching and scoring on your subscription, usually in
              1–3 minutes. When it finishes, refresh this page to see what it found.
            </p>
          </div>
        </section>

        <div className="flex items-center gap-2.5 bg-card2 border border-border rounded-[10px] px-4 py-3">
          <ShieldCheck className="size-4 text-text2 shrink-0" aria-hidden />
          <span className="text-xs leading-[18px] text-text2">
            Nothing is applied automatically. The Scout only finds and scores roles — you decide what to do next.
          </span>
        </div>

        <section className="bg-card border border-border rounded-lg overflow-hidden">
          <div className="flex items-center justify-between px-[18px] py-3.5 border-b border-border">
            <h2 className="text-[15px] font-semibold text-text">Recently added {recentWindowLabel}</h2>
            <div className="flex items-center gap-3">
              <button
                onClick={() => router.refresh()}
                className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-text2 hover:text-accent cursor-pointer rounded-sm"
              >
                <RefreshCw className="size-3.5" aria-hidden />
                Refresh
              </button>
              <Link href="/jobs" className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-accent rounded-sm">
                View all in Jobs
                <ArrowRight className="size-[15px]" aria-hidden />
              </Link>
            </div>
          </div>
          {recentJobs.length === 0 ? (
            <div className="flex flex-col items-center text-center gap-3 px-8 py-10">
              <span className="size-[52px] rounded-xl bg-card2 border border-border flex items-center justify-center" aria-hidden>
                <Inbox className="size-6 text-text2" />
              </span>
              <div className="flex flex-col gap-1 max-w-[400px]">
                <div className="text-base font-semibold text-text">No new roles yet</div>
                <div className="text-[13px] leading-5 text-text2">
                  Run the Scout command above, then refresh. New roles arrive in waves — an empty day is normal.
                </div>
              </div>
            </div>
          ) : (
            recentJobs.map((r) => (
              <Link
                key={r.id}
                href={`/jobs/${r.id}`}
                className="flex items-center gap-4 px-[18px] py-[15px] border-b border-border last:border-b-0 hover:bg-card2"
              >
                <span className="size-[38px] rounded-[9px] bg-card2 border border-border flex items-center justify-center text-sm font-bold text-text2 shrink-0" aria-hidden>
                  {r.company.charAt(0).toUpperCase()}
                </span>
                <span className="flex flex-col gap-0.5 min-w-0 flex-1">
                  <span className="text-[15px] font-semibold text-text truncate">{r.role}</span>
                  <span className="flex items-center gap-2 text-[13px] text-text2">
                    {r.company}
                    {r.source && (
                      <>
                        <span className="size-[3px] rounded-full bg-text3" aria-hidden />
                        <span className="text-xs font-medium text-text2">{r.source}</span>
                      </>
                    )}
                  </span>
                </span>
                {r.score != null && <ScoreChip score={r.score} />}
              </Link>
            ))
          )}
        </section>
      </div>
    </AppShell>
  );
}
