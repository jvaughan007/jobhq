"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

/* ---------- Switch (toggle) ---------- */
export function Switch({
  checked,
  onCheckedChange,
  label,
  className,
}: {
  checked: boolean;
  onCheckedChange?: (v: boolean) => void;
  label?: string;
  className?: string;
}) {
  return (
    <label className={cn("inline-flex items-center gap-2.5 cursor-pointer", className)}>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onCheckedChange?.(!checked)}
        className={cn(
          "relative w-10 h-6 rounded-full shrink-0 transition-colors",
          checked ? "bg-accent" : "bg-card2 border border-border"
        )}
      >
        <span
          aria-hidden
          className={cn(
            "absolute top-[3px] size-[18px] rounded-full shadow transition-[left]",
            checked ? "left-[19px] bg-white" : "left-0.5 bg-text3"
          )}
        />
      </button>
      {label && <span className={cn("text-sm font-medium", checked ? "text-text" : "text-text2")}>{label}</span>}
    </label>
  );
}

/* ---------- Checkbox ---------- */
export function Checkbox({
  checked,
  onCheckedChange,
  label,
  className,
}: {
  checked: boolean;
  onCheckedChange?: (v: boolean) => void;
  label?: string;
  className?: string;
}) {
  return (
    <label className={cn("inline-flex items-center gap-2 cursor-pointer", className)}>
      <button
        type="button"
        role="checkbox"
        aria-checked={checked}
        onClick={() => onCheckedChange?.(!checked)}
        className={cn(
          "size-[18px] rounded-[5px] shrink-0 flex items-center justify-center",
          checked ? "bg-accent" : "bg-card border border-border"
        )}
      >
        {checked && <Check className="size-[13px] text-white" aria-hidden />}
      </button>
      {label && <span className={cn("text-sm font-medium", checked ? "text-text" : "text-text2")}>{label}</span>}
    </label>
  );
}

/* ---------- Radio ---------- */
export function Radio({
  checked,
  onSelect,
  label,
  className,
}: {
  checked: boolean;
  onSelect?: () => void;
  label?: string;
  className?: string;
}) {
  return (
    <label className={cn("inline-flex items-center gap-2 cursor-pointer", className)}>
      <button
        type="button"
        role="radio"
        aria-checked={checked}
        onClick={onSelect}
        className={cn(
          "size-[18px] rounded-full shrink-0 bg-card",
          checked ? "border-[5px] border-accent" : "border border-border"
        )}
      />
      {label && <span className={cn("text-sm font-medium", checked ? "text-text" : "text-text2")}>{label}</span>}
    </label>
  );
}

/* ---------- Segmented control ---------- */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
  className,
}: {
  options: readonly T[];
  value: T;
  onChange?: (v: T) => void;
  /** Accessible name for the group (announced by screen readers). */
  label?: string;
  className?: string;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn("inline-flex bg-card2 border border-border rounded p-[3px] gap-[3px] w-fit", className)}
    >
      {options.map((opt) => {
        const active = opt === value;
        return (
          <button
            key={opt}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange?.(opt)}
            className={cn(
              "text-[13px] font-semibold rounded-sm px-3.5 py-1.5 transition-colors cursor-pointer",
              active ? "text-text bg-card shadow-[var(--shadow)]" : "text-text2 hover:text-text"
            )}
          >
            {opt}
          </button>
        );
      })}
    </div>
  );
}
