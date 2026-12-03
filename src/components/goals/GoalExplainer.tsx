import { Dumbbell, Flame, HelpCircle, Scale } from "lucide-react";
import { Card, IconTile } from "@/components/ui";

const ITEMS = [
  {
    title: "Weight and steps",
    description: "use your latest entry.",
    icon: <Scale />,
    tone: "primary" as const,
  },
  {
    title: "Calories",
    description: "use your logged nutrition total — every entry to date.",
    icon: <Flame />,
    tone: "orange" as const,
  },
  {
    title: "Workouts",
    description: "use your logged sessions — an all-time count.",
    icon: <Dumbbell />,
    tone: "green" as const,
  },
];

/** Explainer card aligned to the backend's actual `GET /goals/progress` math. */
export function GoalExplainer() {
  return (
    <Card className="p-6 sm:p-7">
      <div className="flex items-start gap-3">
        <IconTile tone="primary" size="md">
          <HelpCircle />
        </IconTile>
        <div className="min-w-0 pt-0.5">
          <h3 className="text-[16px] font-bold leading-tight tracking-[-0.01em] text-ink">
            How progress is calculated
          </h3>
          <p className="mt-1 text-[13px] leading-relaxed text-muted">
            Your goals stay grounded in the entries you make.
          </p>
        </div>
      </div>

      <div className="mt-6 grid gap-5 border-t border-line pt-5 sm:grid-cols-3 sm:gap-6">
        {ITEMS.map((item) => (
          <div key={item.title} className="flex items-start gap-2.5">
            <IconTile tone={item.tone} size="sm">
              {item.icon}
            </IconTile>
            <div className="min-w-0">
              <p className="text-[13px] font-semibold text-ink">{item.title}</p>
              <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted">{item.description}</p>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
