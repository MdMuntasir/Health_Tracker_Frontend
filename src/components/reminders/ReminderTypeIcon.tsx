import { Bell, Dumbbell, GlassWater, MoonStar, Utensils } from "lucide-react";
import { IconTile, type IconTileTone, type BadgeTone } from "@/components/ui";
import { normalizeReminderType } from "@/lib/reminders";

export interface ReminderVisual {
  icon: typeof Bell;
  tone: IconTileTone;
  badgeTone: BadgeTone;
}

/** Type language from the reference: water blue, nutrition teal, sleep violet, workout orange, other slate. */
export function reminderVisual(type: string | null | undefined): ReminderVisual {
  switch (normalizeReminderType(type)) {
    case "water":
      return { icon: GlassWater, tone: "blue", badgeTone: "blue" };
    case "nutrition":
      return { icon: Utensils, tone: "primary", badgeTone: "primary" };
    case "sleep":
      return { icon: MoonStar, tone: "violet", badgeTone: "violet" };
    case "workout":
      return { icon: Dumbbell, tone: "orange", badgeTone: "orange" };
    default:
      return { icon: Bell, tone: "slate", badgeTone: "neutral" };
  }
}

export function ReminderTypeTile({
  type,
  size = "md",
  className,
}: {
  type: string | null | undefined;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const visual = reminderVisual(type);
  const Icon = visual.icon;
  return (
    <IconTile tone={visual.tone} size={size} className={className}>
      <Icon aria-hidden="true" />
    </IconTile>
  );
}
