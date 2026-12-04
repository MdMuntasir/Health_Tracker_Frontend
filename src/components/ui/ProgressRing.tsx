import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { ProgressTone } from "@/components/ui/ProgressBar";

const toneHex: Record<ProgressTone, string> = {
  primary: "#0E7C66",
  orange: "#EA7A1A",
  blue: "#3F82F6",
  violet: "#8B5CF6",
  green: "#22A45D",
  red: "#E05252",
  amber: "#D99A1B",
};

export interface ProgressRingProps {
  value: number;
  max?: number;
  size?: number;
  stroke?: number;
  tone?: ProgressTone;
  trackColor?: string;
  children?: ReactNode;
  className?: string;
  ariaLabel?: string;
}

export function ProgressRing({
  value,
  max = 100,
  size = 64,
  stroke = 6,
  tone = "orange",
  trackColor = "#F1E6DB",
  children,
  className,
  ariaLabel,
}: ProgressRingProps) {
  const safeMax = max > 0 ? max : 100;
  const pct = Math.max(0, Math.min(1, value / safeMax));
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const dash = circumference * pct;

  return (
    <div
      className={cn("relative inline-flex shrink-0 items-center justify-center", className)}
      style={{ width: size, height: size }}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={safeMax}
      aria-valuenow={Math.round(Math.min(value, safeMax))}
      aria-valuetext={`${Math.round(pct * 100)}%`}
      aria-label={ariaLabel ?? `${Math.round(pct * 100)}%`}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={toneHex[tone]}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circumference - dash}`}
          className="transition-[stroke-dasharray] duration-500 ease-out"
        />
      </svg>
      {children ? (
        <span className="absolute inset-0 flex items-center justify-center text-[11px] font-semibold text-ink">
          {children}
        </span>
      ) : null}
    </div>
  );
}
