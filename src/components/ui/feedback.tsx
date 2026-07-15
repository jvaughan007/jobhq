"use client";

import { useEffect, useId, useRef } from "react";
import { AlertCircle, AlertTriangle, CheckCircle, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./button";

type Tone = "success" | "danger" | "warning" | "info";

const TONE_ICON: Record<Tone, React.ComponentType<{ className?: string }>> = {
  success: CheckCircle,
  danger: AlertCircle,
  warning: AlertTriangle,
  info: Info,
};
const TONE_TEXT: Record<Tone, string> = {
  success: "text-success",
  danger: "text-danger",
  warning: "text-warn",
  info: "text-info",
};
const TONE_LEFT: Record<Tone, string> = {
  success: "border-l-success",
  danger: "border-l-danger-solid",
  warning: "border-l-warn",
  info: "border-l-info",
};
const TONE_BANNER: Record<Tone, string> = {
  success: "bg-success-soft border-success-border",
  danger: "bg-danger-soft border-danger-border",
  warning: "bg-warn-soft border-warn-border",
  info: "bg-info-soft border-info-border",
};

/* ---------- Skeleton ---------- */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "rounded-sm bg-[linear-gradient(90deg,var(--card2)_25%,var(--border)_37%,var(--card2)_63%)] bg-[length:200%_100%] animate-shimmer",
        className
      )}
    />
  );
}

/* ---------- Toast ---------- */
export function Toast({
  tone = "info",
  title,
  description,
  actionLabel,
  onAction,
  onDismiss,
  className,
}: {
  tone?: Tone;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  onDismiss?: () => void;
  className?: string;
}) {
  const Icon = TONE_ICON[tone];
  return (
    <div
      className={cn(
        "flex items-start gap-3 bg-card border border-border border-l-[3px] rounded-[10px] px-3.5 py-3.5 shadow-[var(--shadow-lg)]",
        TONE_LEFT[tone],
        className
      )}
      role="status"
    >
      <Icon className={cn("size-[18px] shrink-0 mt-px", TONE_TEXT[tone])} aria-hidden />
      <div className="flex-1">
        <div className="text-[13px] font-semibold text-text">{title}</div>
        {description && <div className="text-xs text-text2 mt-0.5">{description}</div>}
      </div>
      {actionLabel ? (
        <button
          type="button"
          onClick={onAction}
          className="text-xs font-semibold text-accent cursor-pointer whitespace-nowrap"
        >
          {actionLabel}
        </button>
      ) : onDismiss ? (
        <button type="button" onClick={onDismiss} aria-label="Dismiss">
          <X className="size-[15px] text-text3 cursor-pointer" />
        </button>
      ) : null}
    </div>
  );
}

/* ---------- Inline banner ---------- */
export function Banner({
  tone = "warning",
  children,
  actionLabel,
  onAction,
  className,
}: {
  tone?: Tone;
  children: React.ReactNode;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}) {
  const Icon = TONE_ICON[tone];
  return (
    <div className={cn("flex items-center gap-3 border rounded-[10px] px-4 py-3.5", TONE_BANNER[tone], className)}>
      <Icon className={cn("size-[18px] shrink-0", TONE_TEXT[tone])} aria-hidden />
      <div className="flex-1 text-[13px] leading-[19px] font-medium text-text">{children}</div>
      {actionLabel && (
        <button
          type="button"
          onClick={onAction}
          className={cn(
            "text-xs font-semibold bg-card border rounded-[7px] px-3 py-[7px] cursor-pointer whitespace-nowrap",
            TONE_TEXT[tone],
            tone === "warning" ? "border-warn-border" : "border-border"
          )}
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

/* ---------- Tooltip (hover) ---------- */
export function Tooltip({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <span className="relative inline-flex group">
      {children}
      <span
        role="tooltip"
        className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:inline-flex group-focus-within:inline-flex whitespace-nowrap text-xs font-medium text-bg bg-text rounded-[7px] px-[11px] py-[7px] shadow-[var(--shadow-lg)] z-50"
      >
        {label}
      </span>
    </span>
  );
}

/* ---------- Empty state ---------- */
export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "bg-card border border-border rounded-xl px-6 py-8 flex flex-col items-center text-center gap-3",
        className
      )}
    >
      <span className="size-[52px] rounded-full bg-accent-soft flex items-center justify-center text-accent [&>svg]:size-6">
        {icon}
      </span>
      <div className="flex flex-col gap-1">
        <div className="text-base font-semibold text-text">{title}</div>
        {description && <div className="text-[13px] leading-5 text-text2 max-w-[280px]">{description}</div>}
      </div>
      {action}
    </div>
  );
}

/* ---------- Dialog (accessible base) ---------- */

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Accessible modal base: focus trap, Escape to close, initial focus, focus
 * return, body scroll lock. Set `dismissOnBackdrop={false}` for forms so a
 * stray click can't silently discard the user's input.
 */
export function Dialog({
  open,
  onClose,
  labelledBy,
  dismissOnBackdrop = true,
  className,
  children,
}: {
  open: boolean;
  onClose: () => void;
  /** id of the element that titles the dialog (aria-labelledby). */
  labelledBy?: string;
  dismissOnBackdrop?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const restoreRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    restoreRef.current = document.activeElement as HTMLElement | null;
    const panel = panelRef.current;
    const focusables = () =>
      panel ? Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)) : [];
    (panel?.querySelector<HTMLElement>("[data-autofocus]") ?? focusables()[0] ?? panel)?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onCloseRef.current();
      } else if (e.key === "Tab") {
        const f = focusables();
        if (f.length === 0) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      restoreRef.current?.focus();
    };
  }, [open]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={dismissOnBackdrop ? onClose : undefined}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        tabIndex={-1}
        className={cn(
          "bg-card border border-border rounded-xl p-[22px] shadow-[var(--shadow-lg)] flex flex-col gap-2 max-w-md w-full focus:outline-none",
          className
        )}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}

/* ---------- Confirm dialog ---------- */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  destructive,
  busy,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  /** Keeps the dialog open with a spinner while the action resolves. */
  busy?: boolean;
  onConfirm?: () => void;
  onCancel?: () => void;
}) {
  const titleId = useId();
  return (
    <Dialog open={open} onClose={() => onCancel?.()} labelledBy={titleId}>
      <h2 id={titleId} className="text-[17px] font-semibold text-text">
        {title}
      </h2>
      {description && <div className="text-[13px] leading-5 text-text2">{description}</div>}
      <div className="flex justify-end gap-2.5 mt-2">
        <Button variant="secondary" size="sm" onClick={onCancel} disabled={busy}>
          {cancelLabel}
        </Button>
        <Button
          variant={destructive ? "destructive" : "primary"}
          size="sm"
          onClick={onConfirm}
          loading={busy}
          data-autofocus
        >
          {confirmLabel}
        </Button>
      </div>
    </Dialog>
  );
}
