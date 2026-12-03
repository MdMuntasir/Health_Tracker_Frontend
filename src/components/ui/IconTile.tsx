import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export type IconTileTone = "primary" | "orange" | "blue" | "violet" | "green" | "red" | "amber" | "slate";
export type IconTileSize = "sm" | "md" | "lg";

const toneClasses: Record<IconTileTone, string> = {
  primary: "bg-primary-soft text-primary",
  orange: "bg-accent-orange-soft text-accent-orange",
  blue: "bg-accent-blue-soft text-accent-blue",
  violet: "bg-accent-violet-soft text-accent-violet",
  green: "bg-accent-green-soft text-accent-green",
  red: "bg-accent-red-soft text-accent-red",
  amber: "bg-accent-amber-soft text-accent-amber",
  slate: "bg-[#EEF2F1] text-body",
};

const sizeClasses: Record<IconTileSize, string> = {
  sm: "h-9 w-9 rounded-[10px] [&_svg]:h-4 [&_svg]:w-4",
  md: "h-11 w-11 rounded-xl [&_svg]:h-5 [&_svg]:w-5",
  lg: "h-12 w-12 rounded-xl [&_svg]:h-[22px] [&_svg]:w-[22px]",
};

export interface IconTileProps extends HTMLAttributes<HTMLDivElement> {
  tone?: IconTileTone;
  size?: IconTileSize;
  filled?: boolean;
}

export function IconTile({
  className,
  tone = "primary",
  size = "md",
  filled = false,
  children,
  ...props
}: IconTileProps) {
  return (
    <div
      className={cn(
        "inline-flex shrink-0 items-center justify-center",
        filled ? "bg-primary text-white" : toneClasses[tone],
        sizeClasses[size],
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}
