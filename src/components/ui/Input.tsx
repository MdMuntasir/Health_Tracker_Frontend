import { forwardRef, type InputHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean;
  /** Optional unit/addon rendered inside the right edge (e.g. "kg", "kcal"). */
  suffix?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { className, invalid = false, suffix, ...props },
  ref,
) {
  const field = (
    <input
      ref={ref}
      aria-invalid={invalid || undefined}
      className={cn(
        "h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-ink transition placeholder:text-muted/80",
        "focus:outline-none focus:ring-4",
        "disabled:cursor-not-allowed disabled:bg-[#F7F9F8] disabled:text-muted",
        invalid
          ? "border-accent-red focus:border-accent-red focus:ring-accent-red/10"
          : "border-line focus:border-primary focus:ring-primary/10",
        suffix ? "pr-14" : undefined,
        className,
      )}
      {...props}
    />
  );

  if (!suffix) return field;

  return (
    <div className="relative">
      {field}
      <span className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-[13px] text-muted">
        {suffix}
      </span>
    </div>
  );
});
