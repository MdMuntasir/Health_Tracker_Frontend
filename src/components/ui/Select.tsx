import { forwardRef, type SelectHTMLAttributes } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  invalid?: boolean;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { className, invalid = false, children, ...props },
  ref,
) {
  return (
    <div className="relative">
      <select
        ref={ref}
        aria-invalid={invalid || undefined}
        className={cn(
          "h-11 w-full appearance-none rounded-xl border bg-white pl-3.5 pr-10 text-sm text-ink transition",
          "focus:outline-none focus:ring-4",
          "disabled:cursor-not-allowed disabled:bg-[#F7F9F8] disabled:text-muted",
          invalid
            ? "border-accent-red focus:border-accent-red focus:ring-accent-red/10"
            : "border-line focus:border-primary focus:ring-primary/10",
          className,
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
      />
    </div>
  );
});
