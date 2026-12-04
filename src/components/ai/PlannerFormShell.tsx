import type { ReactNode } from "react";
import { Clock3 } from "lucide-react";
import { Card, IconTile, type IconTileTone } from "@/components/ui";

export interface PlannerFormShellProps {
  icon: ReactNode;
  tone?: IconTileTone;
  title: string;
  description: string;
  children: ReactNode;
  footer: ReactNode;
}

/** Shared white form card used by all three AI Planner generators. */
export function PlannerFormShell({
  icon,
  tone = "primary",
  title,
  description,
  children,
  footer,
}: PlannerFormShellProps) {
  return (
    <Card className="p-5 sm:p-6">
      <div className="flex items-start gap-3.5">
        <IconTile tone={tone} size="md">
          {icon}
        </IconTile>
        <div className="min-w-0">
          <h3 className="text-[17px] font-semibold leading-tight text-ink">{title}</h3>
          <p className="mt-1 text-[12.5px] leading-relaxed text-muted">{description}</p>
        </div>
      </div>

      <div className="mt-5">{children}</div>

      <div className="mt-5 space-y-3 border-t border-line pt-5">{footer}</div>
    </Card>
  );
}

/** Reassuring, truthful note about how long the AI endpoints take. */
export function AiTimingHint() {
  return (
    <p className="flex items-start gap-2 text-[11.5px] leading-relaxed text-muted">
      <Clock3 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
      <span>
        AI generation usually takes 5–15 seconds. We stop waiting after 30 seconds so a stalled
        request never locks the form.
      </span>
    </p>
  );
}
