import { forwardRef } from "react";
import { cn } from "@/lib/utils";

/** Standard content card: flat surface, hairline border. Set `interactive` for a hover-lift click target. */
export const Card = forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & { interactive?: boolean }
>(({ className, interactive, ...props }, ref) => (
  <div
    ref={ref}
    className={cn(
      "bg-card border border-border rounded-lg p-5",
      interactive &&
        "cursor-pointer transition-[transform,box-shadow,border-color] duration-150 hover:-translate-y-0.5 hover:shadow-[var(--shadow-lg)] hover:border-accent-border",
      className
    )}
    {...props}
  />
));
Card.displayName = "Card";

/** Metric/stat card: uppercase label + icon, large tabular number, optional delta line. */
export function StatCard({
  icon,
  label,
  value,
  delta,
  className,
}: {
  icon?: React.ReactNode;
  label: string;
  value: React.ReactNode;
  delta?: string;
  className?: string;
}) {
  return (
    <div className={cn("bg-card border border-border rounded-lg p-5 flex flex-col gap-1.5", className)}>
      <div className="flex items-center gap-2">
        {icon && <span className="text-text3 [&>svg]:size-[15px]">{icon}</span>}
        <span className="text-xs font-medium uppercase tracking-[0.04em] text-text3">{label}</span>
      </div>
      <div className="text-[28px] leading-none font-semibold text-text tabular-nums">{value}</div>
      {delta && <div className="text-xs text-success">{delta}</div>}
    </div>
  );
}
