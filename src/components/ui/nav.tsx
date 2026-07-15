import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/* ---------- Sidebar ---------- */

export function Sidebar({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <nav className={cn("bg-card border border-border rounded-lg p-2.5 flex flex-col gap-1", className)}>
      {children}
    </nav>
  );
}

export function SidebarItem({
  icon,
  label,
  active,
  href,
  onClick,
  trailing,
}: {
  icon: React.ReactNode;
  label: string;
  active?: boolean;
  href?: string;
  onClick?: () => void;
  trailing?: React.ReactNode;
}) {
  const cls = cn(
    "flex items-center gap-2.5 px-3 py-[9px] rounded text-sm [&>svg]:size-[18px]",
    active
      ? "bg-accent-soft text-accent font-semibold"
      : "text-text2 font-medium cursor-pointer hover:bg-card2 hover:text-text"
  );
  const inner = (
    <>
      {icon}
      <span className="flex-1">{label}</span>
      {trailing}
    </>
  );
  return href ? (
    <a href={href} className={cls} aria-current={active ? "page" : undefined}>
      {inner}
    </a>
  ) : (
    <button type="button" onClick={onClick} className={cn(cls, "text-left w-full")}>
      {inner}
    </button>
  );
}

/* ---------- Top bar ---------- */

export function TopBar({
  title,
  actions,
  className,
}: {
  title: string;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "bg-card border border-border rounded-lg px-[18px] py-3.5 flex items-center justify-between",
        className
      )}
    >
      <div className="text-lg font-semibold text-text">{title}</div>
      {actions && <div className="flex items-center gap-2.5">{actions}</div>}
    </div>
  );
}

/* ---------- Breadcrumb ---------- */

export function Breadcrumb({ items, className }: { items: string[]; className?: string }) {
  return (
    <div className={cn("flex items-center gap-[7px] text-[13px] font-medium text-text2", className)}>
      {items.map((item, i) => {
        const last = i === items.length - 1;
        return (
          <span key={i} className="flex items-center gap-[7px]">
            <span className={last ? "text-text" : "cursor-pointer hover:text-text"}>{item}</span>
            {!last && <ChevronRight className="size-3.5 text-text3" aria-hidden />}
          </span>
        );
      })}
    </div>
  );
}
