import { forwardRef } from "react";
import { cn } from "@/lib/utils";

const fieldBase =
  "w-full text-sm text-text bg-card border rounded px-3 py-[9px] transition-[border-color,box-shadow] placeholder:text-text3 focus:outline-none focus:border-accent focus:ring-[3px] focus:ring-[var(--ring)] disabled:opacity-50 disabled:cursor-not-allowed";

export const Input = forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement> & { error?: boolean }
>(({ className, error, ...props }, ref) => (
  <input
    ref={ref}
    aria-invalid={error || undefined}
    className={cn(fieldBase, error && "border-danger-solid focus:border-danger-solid", !error && "border-border", className)}
    {...props}
  />
));
Input.displayName = "Input";

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement> & { error?: boolean }
>(({ className, error, ...props }, ref) => (
  <textarea
    ref={ref}
    aria-invalid={error || undefined}
    className={cn(
      fieldBase,
      "min-h-16 leading-[22px] resize-y",
      error ? "border-danger-solid focus:border-danger-solid" : "border-border",
      className
    )}
    {...props}
  />
));
Textarea.displayName = "Textarea";

/** Label + control + helper/error text. Pass `error` to color the hint red. */
export function Field({
  label,
  hint,
  error,
  children,
  className,
}: {
  label: string;
  hint?: string;
  error?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("flex flex-col gap-1.5", className)}>
      <span className="text-[13px] font-semibold text-text">{label}</span>
      {children}
      {hint && <span className={cn("text-xs", error ? "text-danger" : "text-text3")}>{hint}</span>}
    </label>
  );
}
