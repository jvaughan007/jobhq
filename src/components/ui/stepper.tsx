import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Vertical wizard stepper (onboarding). Steps before `current` render done,
 * `current` renders active, the rest upcoming. Connectors fill up to `current`.
 */
export function WizardStepper({
  steps,
  current,
  className,
}: {
  steps: string[];
  current: number;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "bg-card border border-border rounded-lg p-[22px] flex flex-col gap-0.5 w-fit min-w-[260px]",
        className
      )}
    >
      {steps.map((label, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <div key={label} className="flex flex-col">
            <div className="flex items-center gap-3">
              <span
                className={cn(
                  "size-[26px] rounded-full flex items-center justify-center shrink-0 text-xs font-bold",
                  done && "bg-accent text-white",
                  active && "bg-card border-2 border-accent text-accent",
                  !done && !active && "bg-card2 border border-border text-text3 font-semibold"
                )}
              >
                {done ? <Check className="size-[15px]" aria-hidden /> : i + 1}
              </span>
              <span
                className={cn(
                  "text-sm",
                  done || active ? "font-semibold text-text" : "font-medium text-text3"
                )}
              >
                {label}
              </span>
            </div>
            {i < steps.length - 1 && (
              <div className={cn("w-0.5 h-4 ml-3", i < current ? "bg-accent" : "bg-border")} />
            )}
          </div>
        );
      })}
    </div>
  );
}
