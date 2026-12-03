import { useEffect, useRef, useState } from "react";
import { CalendarDays, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { cn } from "@/lib/cn";
import { dayStripLabel, planDaySummaries, planMeta, planStartsLabel } from "@/lib/plans";
import type { WorkoutPlan } from "@/types/api";
import { Card, IconButton } from "@/components/ui";

export type PlanAccent = "green" | "blue" | "orange";

const ACCENT_BAR: Record<PlanAccent, string> = {
  green: "bg-primary",
  blue: "bg-accent-blue",
  orange: "bg-accent-orange",
};

const ACCENT_RING: Record<PlanAccent, string> = {
  green: "ring-primary/15",
  blue: "ring-accent-blue/15",
  orange: "ring-accent-orange/15",
};

function DayStrip({ plan, accent }: { plan: WorkoutPlan; accent: PlanAccent }) {
  return (
    <div
      className="flex items-center gap-1.5"
      role="img"
      aria-label={dayStripLabel(plan)}
    >
      {planDaySummaries(plan).map((day) => (
        <span
          key={day.day}
          title={`${day.day}: ${day.count === 0 ? "Rest day" : `${day.count} exercises`}`}
          className={cn(
            "h-1.5 flex-1 rounded-full",
            day.count > 0 ? ACCENT_BAR[accent] : "bg-[#EAF0EE]",
          )}
        />
      ))}
    </div>
  );
}

export interface PlanCardProps {
  plan: WorkoutPlan;
  accent: PlanAccent;
  selected: boolean;
  manageMode: boolean;
  onEdit: (plan: WorkoutPlan) => void;
  onRequestDelete: (plan: WorkoutPlan) => void;
}

export function PlanCard({
  plan,
  accent,
  selected,
  manageMode,
  onEdit,
  onRequestDelete,
}: PlanCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (event: MouseEvent | TouchEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  return (
    <Card
      className={cn(
        "px-4 py-4 transition-shadow sm:px-5",
        selected && `ring-2 ${ACCENT_RING[accent]}`,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-[16px] font-semibold leading-snug tracking-[-0.01em] text-ink">
            {plan.name}
          </h3>
          <p className="mt-1 text-[12.5px] text-muted">{planStartsLabel(plan)}</p>
        </div>

        {manageMode ? null : (
          <div ref={menuRef} className="relative shrink-0">
            <IconButton
              label={`Options for ${plan.name}`}
              size="sm"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((value) => !value)}
            >
              <MoreHorizontal />
            </IconButton>

            {menuOpen ? (
              <div
                role="menu"
                aria-label={`${plan.name} actions`}
                className="absolute right-0 top-[calc(100%+6px)] z-20 w-40 animate-scale-in rounded-xl border border-line bg-white p-1.5 shadow-lift"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onEdit(plan);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] font-medium text-body transition-colors hover:bg-primary-soft hover:text-primary focus-visible:bg-primary-soft focus-visible:outline-none"
                >
                  <Pencil className="h-4 w-4" aria-hidden="true" />
                  Edit plan
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onRequestDelete(plan);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] font-medium text-accent-red transition-colors hover:bg-accent-red-soft focus-visible:bg-accent-red-soft focus-visible:outline-none"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  Delete plan
                </button>
              </div>
            ) : null}
          </div>
        )}
      </div>

      <div className="mt-4 flex items-center gap-1.5 text-[12.5px] text-body">
        <CalendarDays className="h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />
        <span>{planMeta(plan)}</span>
      </div>

      <div className="mt-3">
        <DayStrip plan={plan} accent={accent} />
      </div>

      {manageMode ? (
        <div className="mt-3 flex items-center justify-end gap-3 border-t border-line pt-3">
          <button
            type="button"
            onClick={() => onEdit(plan)}
            className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-primary transition-colors hover:text-primary-dark focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            Edit
          </button>
          <button
            type="button"
            onClick={() => onRequestDelete(plan)}
            className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-accent-red transition-colors hover:text-[#C33F3F] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-red/15"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Delete
          </button>
        </div>
      ) : null}
    </Card>
  );
}

/** Kept next to the card so callers can cycle the three reference accents. */
export const PLAN_ACCENTS: PlanAccent[] = ["green", "blue", "orange"];

export function accentForIndex(index: number): PlanAccent {
  return PLAN_ACCENTS[index % PLAN_ACCENTS.length] ?? "green";
}
