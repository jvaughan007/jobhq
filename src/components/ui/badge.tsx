import { AlertTriangle, Archive } from "lucide-react";
import { cn } from "@/lib/utils";

/* ---------- Score chip (band = recommendation) ---------- */

export type ScoreBand = "strong" | "apply" | "borderline" | "skip";

const BAND_CLASS: Record<ScoreBand, string> = {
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

/** Map a 0-100 score to its recommendation band (matches the scout rubric bands). */
export function scoreBand(score: number): ScoreBand {
  if (score >= 80) return "strong";
  if (score >= 75) return "apply";
  if (score >= 60) return "borderline";
  return "skip";
}

export function ScoreChip({
  score,
  label,
  compact,
  className,
}: {
  score: number;
  label?: string;
  /** Number only (used inside dense table rows). */
  compact?: boolean;
  className?: string;
}) {
  const band = scoreBand(score);
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border w-fit",
        compact ? "gap-[5px] px-2 py-[3px]" : "gap-[7px] px-3 py-[5px]",
        BAND_CLASS[band],
        className
      )}
    >
      <b className={cn("font-bold tabular-nums", compact ? "text-xs" : "text-sm")}>{score}</b>
      {!compact && <span className="text-xs font-semibold">{label ?? BAND_LABEL[band]}</span>}
    </span>
  );
}

/* ---------- Stage pill ---------- */

// One pill per DB stage — collapsing distinct stages (e.g. rejected → "Skip")
// shows the user wrong information.
export type Stage =
  | "sourced"
  | "qualified"
  | "applied"
  | "interviewing"
  | "offer"
  | "skip"
  | "rejected"
  | "closed"
  | "archived";

/** Map a jobs.stage DB value to its pill. (DB uses "interview"; pill says "Interviewing".) */
export function pillStage(dbStage: string, archived?: boolean): Stage {
  if (archived) return "archived";
  if (dbStage === "interview") return "interviewing";
  return (
    ["sourced", "qualified", "applied", "interviewing", "offer", "skip", "rejected", "closed"].includes(dbStage)
      ? dbStage
      : "sourced"
  ) as Stage;
}

const STAGE_CLASS: Record<Stage, string> = {
  sourced: "bg-card2 border-border text-text2",
  qualified: "bg-info-soft border-info-border text-info",
  applied: "bg-accent-soft border-accent-border text-accent",
  interviewing: "bg-success-soft border-success-border text-success",
  offer: "bg-success-soft border-success-border text-success",
  skip: "bg-card2 border-border text-text2",
  rejected: "bg-danger-soft border-danger-border text-danger",
  closed: "bg-card2 border-border text-text2",
  archived: "bg-card2 border-border text-text2",
};

const STAGE_DOT: Record<Exclude<Stage, "archived">, string> = {
  sourced: "bg-info",
  qualified: "bg-info",
  applied: "bg-accent",
  interviewing: "bg-success",
  offer: "bg-success",
  skip: "bg-text3",
  rejected: "bg-danger",
  closed: "bg-text3",
};

const STAGE_LABEL: Record<Stage, string> = {
  sourced: "Sourced",
  qualified: "Qualified",
  applied: "Applied",
  interviewing: "Interviewing",
  offer: "Offer",
  skip: "Skip",
  rejected: "Rejected",
  closed: "Closed",
  archived: "Archived",
};

export function StagePill({ stage, className }: { stage: Stage; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-[11px] py-1 text-xs font-semibold w-fit",
        STAGE_CLASS[stage],
        className
      )}
    >
      {stage === "archived" ? (
        <Archive className="size-3" aria-hidden />
      ) : (
        <span className={cn("size-1.5 rounded-full", STAGE_DOT[stage])} />
      )}
      {STAGE_LABEL[stage]}
    </span>
  );
}

/* ---------- Tag, Verify badge, Count badge ---------- */

export function Tag({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center text-xs font-medium text-text2 bg-card2 border border-border rounded-sm px-[9px] py-[3px]",
        className
      )}
    >
      {children}
    </span>
  );
}

export function VerifyBadge({ label = "Verify JD", className }: { label?: string; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-[5px] text-xs font-semibold text-warn bg-warn-soft border border-warn-border rounded-sm px-[9px] py-[3px]",
        className
      )}
    >
      <AlertTriangle className="size-3" aria-hidden />
      {label}
    </span>
  );
}

export function CountBadge({ count, className }: { count: number; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center justify-center min-w-5 h-5 rounded-full bg-accent text-accent-fg text-[11px] font-bold px-1.5 tabular-nums",
        className
      )}
    >
      {count}
    </span>
  );
}
