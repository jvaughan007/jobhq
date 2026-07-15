"use client";

import { useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle,
  CloudOff,
  FileEdit,
  Flame,
  Play,
  Plus,
  RefreshCw,
  Rocket,
  Search,
} from "lucide-react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { CountBadge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/feedback";
import { useToast } from "@/components/ui/toast";
import { AddJobDialog } from "@/components/AddJobDialog";

export type TodayState = "ready" | "loading" | "empty" | "error";

export interface TodayData {
  name: string;
  dateLine: string;
  stats: { label: string; value: string; sub: string; subClass: string }[];
  goalValue: number;
  goalDone: number;
  sessionStarted: boolean;
  streak: number;
  qualifiedCount: number;
  /** The top qualified role — where "Continue" sends the user. */
  nextUp: { id: string; company: string; role: string } | null;
  followups: { id: string; role: string; note: string; tone: "danger" | "warn" }[];
}

function ReadyView({ data }: { data: TodayData }) {
  const router = useRouter();
  const toast = useToast();
  const [starting, setStarting] = useState(false);

  async function startSession() {
    setStarting(true);
    try {
      const res = await fetch("/api/session/start", { method: "POST" });
      if (!res.ok) throw new Error();
      toast({ tone: "success", title: "Session started", description: `Goal: ${data.goalValue} application${data.goalValue === 1 ? "" : "s"} today.` });
      if (data.nextUp) router.push(`/jobs/${data.nextUp.id}`);
      router.refresh();
    } catch {
      toast({ tone: "danger", title: "Couldn't start the session", description: "Please try again." });
    } finally {
      setStarting(false);
    }
  }

  const quick = [
    { icon: Search, title: "Find new jobs", desc: "Search boards and score fresh roles.", count: undefined as number | undefined, href: "/find" },
    { icon: CheckCircle, title: "Review qualified", desc: "New strong-fit roles waiting.", count: data.qualifiedCount, href: "/jobs" },
    ...(data.nextUp
      ? [{ icon: FileEdit, title: "Continue application", desc: `${data.nextUp.company} — ${data.nextUp.role}`, count: undefined as number | undefined, href: `/jobs/${data.nextUp.id}` }]
      : []),
  ];
  const dots = Array.from({ length: data.goalValue });
  return (
    <div className="max-w-[960px] mx-auto flex flex-col gap-6">
      <div>
        <div className="text-2xl leading-[30px] font-semibold text-text">Good morning, {data.name}</div>
        <div className="text-sm text-text2 mt-1">{data.dateLine}</div>
      </div>

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3.5">
        {data.stats.map((s) => (
          <div key={s.label} className="bg-card border border-border rounded-lg px-[18px] py-4 flex flex-col gap-1.5">
            <span className="text-xs font-medium uppercase tracking-[0.03em] text-text2">{s.label}</span>
            <span className="text-[26px] leading-none font-semibold text-text tabular-nums">{s.value}</span>
            <span className={`text-xs font-medium ${s.subClass}`}>{s.sub}</span>
          </div>
        ))}
      </div>

      <section className="bg-card border border-border rounded-lg p-[22px] flex flex-wrap items-center justify-between gap-6">
        <div className="flex flex-col gap-3 flex-1 min-w-[260px]">
          <div className="flex items-center gap-2.5">
            <h2 className="text-base font-semibold text-text">Daily goal</h2>
            {data.streak > 0 && (
              <span className="inline-flex items-center gap-[5px] text-xs font-semibold text-warn bg-warn-soft border border-warn-border rounded-full px-[9px] py-0.5">
                <Flame className="size-3" aria-hidden />
                {data.streak}-day streak
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <span className="flex items-center gap-1.5" aria-hidden>
              {dots.map((_, i) => (
                <span
                  key={i}
                  className={
                    i < data.goalDone
                      ? "size-[30px] rounded-full bg-success-soft border border-success-border flex items-center justify-center"
                      : "size-[30px] rounded-full bg-card2 border border-dashed border-border"
                  }
                >
                  {i < data.goalDone && <Check className="size-[15px] text-success" />}
                </span>
              ))}
            </span>
            <span className="text-sm font-medium text-text2 ml-2" aria-live="polite">
              {data.goalDone} of {data.goalValue} applications done
            </span>
          </div>
        </div>
        {!data.sessionStarted && data.qualifiedCount > 0 && (
          <Button onClick={startSession} loading={starting}>
            <Play className="size-4" aria-hidden />
            Start today&apos;s session
          </Button>
        )}
      </section>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {quick.map(({ icon: Icon, title, desc, count, href }) => (
          <Link
            key={title}
            href={href}
            className="text-left bg-card border border-border rounded-lg p-[18px] flex flex-col gap-2.5 transition-[transform,box-shadow,border-color] duration-150 hover:-translate-y-0.5 hover:shadow-[var(--shadow-lg)] hover:border-accent-border motion-reduce:transition-none motion-reduce:hover:translate-y-0"
          >
            <span className="size-[38px] rounded-[10px] bg-accent-soft flex items-center justify-center" aria-hidden>
              <Icon className="size-[19px] text-accent" />
            </span>
            <span className="flex items-center gap-2">
              <span className="text-[15px] font-semibold text-text">{title}</span>
              {count !== undefined && count > 0 && <CountBadge count={count} />}
            </span>
            <span className="text-[13px] leading-[19px] text-text2">{desc}</span>
          </Link>
        ))}
      </div>

      <section className="bg-card border border-border rounded-lg overflow-hidden">
        <div className="flex items-center justify-between px-[18px] py-4 border-b border-border">
          <h2 className="text-[15px] font-semibold text-text">Follow-ups due</h2>
          <span className="text-[13px] font-medium text-text2">{data.followups.length} due</span>
        </div>
        {data.followups.length === 0 ? (
          <div className="px-[18px] py-6 text-sm text-text2 text-center">Nothing due — you&apos;re all caught up.</div>
        ) : (
          data.followups.map((f, i) => (
            <Link
              key={f.id}
              href={`/jobs/${f.id}`}
              className={`w-full text-left flex items-center justify-between gap-4 px-[18px] py-3.5 hover:bg-card2 ${
                i < data.followups.length - 1 ? "border-b border-border" : ""
              }`}
            >
              <span className="flex flex-col gap-[3px]">
                <span className="text-sm font-semibold text-text">{f.role}</span>
                <span className={`inline-flex items-center gap-[5px] text-xs font-medium ${f.tone === "danger" ? "text-danger" : "text-warn"}`}>
                  <span className={`size-[5px] rounded-full ${f.tone === "danger" ? "bg-danger" : "bg-warn"}`} aria-hidden />
                  {f.note}
                </span>
              </span>
              <span className="text-xs font-semibold text-text2 shrink-0">Open job →</span>
            </Link>
          ))
        )}
      </section>
    </div>
  );
}

function LoadingView() {
  return (
    <div className="max-w-[960px] mx-auto flex flex-col gap-6" aria-busy="true">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-6 w-60 rounded-[7px]" />
        <Skeleton className="h-3 w-[300px]" />
      </div>
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3.5">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-24 rounded-lg" />
        ))}
      </div>
      <Skeleton className="h-[108px] rounded-lg" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-[130px] rounded-lg" />
        ))}
      </div>
    </div>
  );
}

function EmptyView() {
  const router = useRouter();
  return (
    <div className="max-w-[960px] mx-auto flex flex-col items-center text-center gap-[18px] py-[72px] px-6">
      <span className="size-16 rounded-xl bg-accent-soft flex items-center justify-center" aria-hidden>
        <Rocket className="size-[30px] text-accent" />
      </span>
      <div className="flex flex-col gap-2 max-w-[420px]">
        <h2 className="text-[22px] leading-7 font-semibold text-text">You&apos;re all set up</h2>
        <div className="text-[15px] leading-[23px] text-text2">
          Let Claude find roles that fit your background and score each one — it usually takes a minute or two.
        </div>
      </div>
      <Button size="lg" onClick={() => router.push("/find")}>
        <Search className="size-[17px]" aria-hidden />
        Find your first jobs
      </Button>
    </div>
  );
}

function ErrorView() {
  const router = useRouter();
  return (
    <div className="max-w-[960px] mx-auto flex flex-col gap-5">
      <div className="flex items-center gap-3 bg-danger-soft border border-danger-border rounded-[10px] px-4 py-3.5">
        <AlertCircle className="size-[18px] text-danger shrink-0" aria-hidden />
        <div className="flex-1 text-[13px] leading-[19px] font-medium text-text">
          We couldn&apos;t load your dashboard. Your data is safe — this is usually a temporary glitch.
        </div>
        <button
          onClick={() => router.refresh()}
          className="inline-flex items-center gap-1.5 text-xs font-semibold border border-danger-border bg-card text-danger rounded-[7px] px-3 py-2 cursor-pointer whitespace-nowrap"
        >
          <RefreshCw className="size-[13px]" aria-hidden />
          Try again
        </button>
      </div>
      <div className="flex flex-col items-center text-center gap-2 py-12 px-6">
        <CloudOff className="size-[34px] text-text2" aria-hidden />
        <div className="text-base font-semibold text-text">Dashboard unavailable</div>
        <div className="text-[13px] leading-5 text-text2 max-w-[320px]">
          Once it loads, you&apos;ll see your goal, follow-ups, and pipeline here.
        </div>
      </div>
    </div>
  );
}

export function TodayScreen({ state, data }: { state: TodayState; data?: TodayData }) {
  const router = useRouter();
  const [addOpen, setAddOpen] = useState(false);
  return (
    <AppShell
      active="today"
      title="Today"
      actions={
        <>
          <Button variant="secondary" size="sm" onClick={() => setAddOpen(true)}>
            <Plus className="size-[15px]" aria-hidden />
            Add a job
          </Button>
          <Button size="sm" onClick={() => router.push("/find")}>
            <Search className="size-[15px]" aria-hidden />
            Find new jobs
          </Button>
        </>
      }
    >
      {state === "ready" && data && <ReadyView data={data} />}
      {state === "loading" && <LoadingView />}
      {state === "empty" && <EmptyView />}
      {state === "error" && <ErrorView />}
      <AddJobDialog open={addOpen} onClose={() => setAddOpen(false)} />
    </AppShell>
  );
}
