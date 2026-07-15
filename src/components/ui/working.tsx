"use client";

import { useState } from "react";
import { AlertCircle, ChevronDown, ChevronRight, Loader2, Square } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./button";

/* ---------- Progress primitives ---------- */

export function LinearProgress({ value, className }: { value: number; className?: string }) {
  return (
    <div className={cn("h-2 rounded-full bg-card2 overflow-hidden", className)}>
      <div className="h-full rounded-full bg-accent transition-[width]" style={{ width: `${value}%` }} />
    </div>
  );
}

export function IndeterminateBar({ className }: { className?: string }) {
  return (
    <div className={cn("h-1.5 rounded-full bg-card2 overflow-hidden relative", className)}>
      <div className="absolute top-0 h-full w-2/5 rounded-full bg-accent animate-indeterminate" />
    </div>
  );
}

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cn("size-[18px] text-accent animate-spin-slow", className)} aria-hidden />;
}

/* ---------- Claude connection pill ---------- */

export type ConnectionStatus = "connected" | "working" | "attention";

export function ConnectionPill({ status, className }: { status: ConnectionStatus; className?: string }) {
  if (status === "attention") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-2 bg-warn-soft border border-warn-border rounded-full px-[13px] py-[7px] text-[13px] font-semibold text-warn",
          className
        )}
      >
        <AlertCircle className="size-3.5" aria-hidden />
        Needs to reconnect
      </span>
    );
  }
  const working = status === "working";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 bg-card border rounded-full px-[13px] py-[7px] text-[13px] font-semibold",
        working ? "border-accent-border text-accent" : "border-border text-text",
        className
      )}
    >
      <span
        className={cn(
          "size-2 rounded-full",
          working ? "bg-accent animate-pulse-dot" : "bg-success"
        )}
      />
      {working ? "Claude is working…" : "Claude connected"}
    </span>
  );
}

/* ---------- "Claude is working" panel ---------- */

export interface ActivityLine {
  time: string;
  text: string;
  /** Render this line in primary text (the current step) rather than muted. */
  active?: boolean;
}

export function WorkingPanel({
  title,
  subtitle = "This usually takes 1–3 minutes. You can keep using JobHQ.",
  percent,
  stepLabel,
  activity = [],
  onStop,
  className,
}: {
  title: string;
  subtitle?: string;
  percent: number;
  stepLabel?: string;
  activity?: ActivityLine[];
  onStop?: () => void;
  className?: string;
}) {
  const [open, setOpen] = useState(true);
  return (
    <div
      className={cn(
        "bg-card border border-border rounded-lg p-[22px] flex flex-col gap-4 shadow-[var(--shadow)]",
        className
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="inline-flex gap-1 items-center" aria-hidden>
            <span className="size-[7px] rounded-full bg-accent animate-blink" />
            <span className="size-[7px] rounded-full bg-accent animate-blink [animation-delay:0.2s]" />
            <span className="size-[7px] rounded-full bg-accent animate-blink [animation-delay:0.4s]" />
          </span>
          <div className="flex flex-col gap-0.5">
            <div className="text-base font-semibold text-text">{title}</div>
            <div className="text-xs text-text3">{subtitle}</div>
          </div>
        </div>
        {onStop && (
          <Button
            variant="secondary"
            size="sm"
            onClick={onStop}
            className="text-text2 hover:border-danger-solid hover:text-danger-solid"
          >
            <Square className="size-[13px]" aria-hidden />
            Stop
          </Button>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <LinearProgress value={percent} />
        <div className="flex justify-between text-xs font-medium text-text3">
          <span>{stepLabel}</span>
          <span className="tabular-nums">{percent}%</span>
        </div>
      </div>

      {activity.length > 0 && (
        <div className="border-t border-border pt-3.5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="flex items-center gap-2 text-xs font-medium text-text2"
          >
            {open ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
            Activity
          </button>
          {open &&
            activity.map((line, i) => (
              <div key={i} className="flex gap-3 text-[13px] leading-[18px]">
                <span className="font-mono text-xs text-text3 tabular-nums whitespace-nowrap">{line.time}</span>
                <span className={line.active ? "text-text" : "text-text2"}>{line.text}</span>
              </div>
            ))}
        </div>
      )}
    </div>
  );
}
