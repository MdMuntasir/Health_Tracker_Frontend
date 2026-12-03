import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { ProgressBar, type ProgressTone } from "@/components/ui/ProgressBar";

export interface StatCardProps {
  label: string;
  value: ReactNode;
  unit?: string;
  caption?: ReactNode;
  icon?: ReactNode;
  iconClassName?: string;
  badge?: ReactNode;
  progress?: { value: number; max?: number; tone?: ProgressTone };
  footer?: ReactNode;
  className?: string;
}

/** Reference-style compact metric card: label + icon, hero value, caption, progress. */
export function StatCard({
  label,
  value,
  unit,
  caption,
  icon,
  iconClassName,
  badge,
  progress,
  footer,
  className,
}: StatCardProps) {
  return (
    <div className={cn("rounded-card border border-line bg-surface p-6 shadow-soft", className)}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-[13px] font-medium text-body">{label}</p>
        {icon ? (
          <span
            className={cn(
              "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-primary-soft text-primary [&_svg]:h-[18px] [&_svg]:w-[18px]",
              iconClassName,
            )}
          >
            {icon}
          </span>
        ) : null}
      </div>
      <div className="mt-3 flex flex-wrap items-end gap-x-1.5 gap-y-1">
        <span className="text-[29px] font-bold leading-none tracking-[-0.02em] text-ink">{value}</span>
        {unit ? <span className="pb-0.5 text-[13px] font-medium text-body">{unit}</span> : null}
        {badge ? <span className="pb-0.5">{badge}</span> : null}
      </div>
      {caption ? <div className="mt-2.5 text-[12px] leading-relaxed text-muted">{caption}</div> : null}
      {progress ? (
        <ProgressBar
          value={progress.value}
          max={progress.max}
          tone={progress.tone ?? "primary"}
          size="sm"
          className="mt-4"
          ariaLabel={`${label} progress`}
        />
      ) : null}
      {footer ? <div className="mt-3.5">{footer}</div> : null}
    </div>
  );
}
