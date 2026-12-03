import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export type ProgressTone = "primary" | "orange" | "blue" | "violet" | "green" | "red" | "amber";

const toneClasses: Record<ProgressTone, string> = {
  primary: "bg-primary",
  orange: "bg-accent-orange",
  blue: "bg-accent-blue",
  violet: "bg-accent-violet",
  green: "bg-accent-green",
  red: "bg-accent-red",
  amber: "bg-accent-amber",
};

export interface ProgressBarProps {
  value: number;
  max?: number;
  tone?: ProgressTone;
  size?: "sm" | "md" | "lg";
  label?: ReactNode;
  className?: string;
  trackClassName?: string;
  ariaLabel?: string;
}

export function ProgressBar({
  value,
  max = 100,
  tone = "primary",
  size = "md",
  label,
  className,
  trackClassName,
  ariaLabel,
}: ProgressBarProps) {
  const safeMax = max > 0 ? max : 100;
  const pct = Math.max(0, Math.min(100, (value / safeMax) * 100));
  const heights = { sm: "h-1.5", md: "h-2", lg: "h-2.5" };

  return (
    <div className={cn("w-full", className)}>
      {label ? <div className="mb-1.5 flex items-center justify-between text-xs text-muted">{label}</div> : null}
      <div
        role="progressbar"
        aria-label={ariaLabel ?? "Progress"}
        aria-valuemin={0}
        aria-valuemax={safeMax}
        aria-valuenow={Math.round(value)}
        className={cn("w-full overflow-hidden rounded-full bg-[#EDF1F0]", heights[size], trackClassName)}
      >
        <div
          className={cn("h-full rounded-full transition-[width] duration-500 ease-out", toneClasses[tone])}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
