import { useEffect, useRef, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronDown, Dumbbell, Droplets, Plus, Scale, Utensils } from "lucide-react";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui";

export interface QuickAddItem {
  label: string;
  /** Target route including the handoff query flag for later phases. */
  to: string;
  icon: ReactNode;
  iconClassName: string;
}

/**
 * Phase 2 handoff contract for later units:
 * - `/workouts?new=1`  → open the Log workout drawer
 * - `/nutrition?new=1` → open the Log meal drawer
 * - `/nutrition?water=1` → open the water flow
 * - `/metrics?new=1`   → open the Log metrics drawer
 */
export const DEFAULT_QUICK_ADD_ITEMS: QuickAddItem[] = [
  {
    label: "Log workout",
    to: "/workouts?new=1",
    icon: <Dumbbell />,
    iconClassName: "text-primary",
  },
  {
    label: "Log meal",
    to: "/nutrition?new=1",
    icon: <Utensils />,
    iconClassName: "text-accent-orange",
  },
  {
    label: "Add water",
    to: "/nutrition?water=1",
    icon: <Droplets />,
    iconClassName: "text-accent-blue",
  },
  {
    label: "Log metrics",
    to: "/metrics?new=1",
    icon: <Scale />,
    iconClassName: "text-accent-violet",
  },
];

export interface QuickAddMenuProps {
  items?: QuickAddItem[];
  label?: string;
  className?: string;
}

/** Header "Quick Add" button with the reference "ADD TO TODAY" dropdown. */
export function QuickAddMenu({
  items = DEFAULT_QUICK_ADD_ITEMS,
  label = "Quick Add",
  className,
}: QuickAddMenuProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: MouseEvent | TouchEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const handleSelect = (to: string) => {
    setOpen(false);
    navigate(to);
  };

  return (
    <div ref={containerRef} className={cn("relative shrink-0", className)}>
      <Button
        icon={<Plus />}
        iconRight={<ChevronDown className={cn("transition-transform duration-150", open && "rotate-180")} />}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="h-10 rounded-xl px-3 text-[13px] sm:h-11 sm:px-4 sm:text-sm"
      >
        <span className="hidden sm:inline">{label}</span>
      </Button>

      {open ? (
        <div
          role="menu"
          aria-label="Add to today"
          className="absolute right-0 top-[calc(100%+10px)] z-50 w-[264px] animate-scale-in rounded-2xl border border-line bg-white p-2 shadow-lift"
        >
          <p className="px-3 pb-1.5 pt-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
            Add to today
          </p>
          <div className="space-y-0.5">
            {items.map((item) => (
              <button
                key={item.to}
                type="button"
                role="menuitem"
                onClick={() => handleSelect(item.to)}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] font-medium text-ink transition-colors hover:bg-canvas focus-visible:bg-canvas focus-visible:outline-none"
              >
                <span
                  className={cn(
                    "inline-flex h-5 w-5 shrink-0 items-center justify-center [&_svg]:h-[17px] [&_svg]:w-[17px]",
                    item.iconClassName,
                  )}
                  aria-hidden="true"
                >
                  {item.icon}
                </span>
                {item.label}
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
