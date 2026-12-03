import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

export type BadgeTone = "neutral" | "primary" | "green" | "orange" | "blue" | "violet" | "red" | "amber";

const toneClasses: Record<BadgeTone, string> = {
  neutral: "bg-[#EEF2F1] text-body",
  primary: "bg-primary-soft text-primary",
  green: "bg-accent-green-soft text-[#178047]",
  orange: "bg-accent-orange-soft text-[#C4630E]",
  blue: "bg-accent-blue-soft text-[#2E6FDB]",
  violet: "bg-accent-violet-soft text-[#7443D9]",
  red: "bg-accent-red-soft text-[#C33F3F]",
  amber: "bg-accent-amber-soft text-[#9C6B0B]",
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  dot?: boolean;
  icon?: ReactNode;
}

export function Badge({ className, tone = "primary", dot = false, icon, children, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold leading-none",
        toneClasses[tone],
        className,
      )}
      {...props}
    >
      {dot ? <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" aria-hidden="true" /> : null}
      {icon ? <span className="[&_svg]:h-3.5 [&_svg]:w-3.5" aria-hidden="true">{icon}</span> : null}
      {children}
    </span>
  );
}
