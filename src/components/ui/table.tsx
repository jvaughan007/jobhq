"use client";

import { createContext, useContext } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp } from "lucide-react";
import { cn } from "@/lib/utils";

/** Shared grid column template so header and rows always align. */
const TemplateContext = createContext<string>("1fr");

export function Table({
  template,
  children,
  className,
}: {
  /** CSS grid-template-columns, e.g. "1.4fr 1.6fr 96px 110px 40px". */
  template: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <TemplateContext.Provider value={template}>
      <div className={cn("bg-card border border-border rounded-lg overflow-hidden", className)}>{children}</div>
    </TemplateContext.Provider>
  );
}

export function TableHead({ children, className }: { children: React.ReactNode; className?: string }) {
  const template = useContext(TemplateContext);
  return (
    <div
      className={cn("grid gap-3 px-4 py-[11px] bg-card2 border-b border-border", className)}
      style={{ gridTemplateColumns: template }}
    >
      {children}
    </div>
  );
}

export function TableHeadCell({
  children,
  sorted,
  className,
}: {
  children?: React.ReactNode;
  sorted?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.05em]",
        sorted ? "text-text" : "text-text2",
        className
      )}
    >
      {children}
    </span>
  );
}

/** A sortable column header — a real button with the current direction announced. */
export function SortableHeadCell({
  children,
  direction,
  onToggle,
  className,
}: {
  children: React.ReactNode;
  /** null = not currently sorted by this column. */
  direction: "asc" | "desc" | null;
  onToggle: () => void;
  className?: string;
}) {
  const Icon = direction === "asc" ? ArrowUp : ArrowDown;
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={`Sort by ${typeof children === "string" ? children : "column"}${
        direction ? `, currently ${direction === "asc" ? "ascending" : "descending"}` : ""
      }`}
      className={cn(
        "inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.05em] cursor-pointer rounded-sm w-fit",
        direction ? "text-text" : "text-text2 hover:text-text",
        className
      )}
    >
      {children}
      {direction && <Icon className="size-3" aria-hidden />}
    </button>
  );
}

export function TableRow({
  children,
  selected,
  last,
  href,
  onClick,
  className,
}: {
  children: React.ReactNode;
  selected?: boolean;
  /** Omit the bottom border on the final row. */
  last?: boolean;
  /** Renders the row as a real link — keyboard-focusable, middle-clickable. */
  href?: string;
  onClick?: () => void;
  className?: string;
}) {
  const template = useContext(TemplateContext);
  const rowClass = cn(
    "grid gap-3 px-4 py-[13px] items-center",
    !last && "border-b border-border",
    selected ? "bg-accent-soft" : "hover:bg-card2",
    (href || onClick) && "cursor-pointer",
    className
  );
  if (href) {
    return (
      <Link href={href} className={rowClass} style={{ gridTemplateColumns: template }}>
        {children}
      </Link>
    );
  }
  return (
    <div onClick={onClick} className={rowClass} style={{ gridTemplateColumns: template }}>
      {children}
    </div>
  );
}

export function TableCell({
  children,
  primary,
  className,
}: {
  children: React.ReactNode;
  /** Bold primary text (e.g. company name) vs. muted secondary. */
  primary?: boolean;
  className?: string;
}) {
  return (
    <span className={cn("text-sm", primary ? "font-semibold text-text" : "text-text2", className)}>
      {children}
    </span>
  );
}
