import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export interface FilterChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
  count?: number;
}

export function FilterChip({ className, active = false, count, children, type = "button", ...props }: FilterChipProps) {
  return (
    <button
      type={type}
      aria-pressed={active}
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium transition-colors",
        "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15",
        active
          ? "border-transparent bg-primary-soft text-primary"
          : "border-line bg-white text-body hover:border-[#D3DDD9] hover:text-ink",
        className,
      )}
      {...props}
    >
      {children}
      {typeof count === "number" ? (
        <span className={cn("text-xs font-semibold", active ? "text-primary/70" : "text-muted")}>{count}</span>
      ) : null}
    </button>
  );
}
