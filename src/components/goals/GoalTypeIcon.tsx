import { Dumbbell, Flame, Footprints, Scale } from "lucide-react";
import type { GoalType } from "@/types/api";

export function GoalTypeIcon({ type, className }: { type: GoalType; className?: string }) {
  switch (type) {
    case "weight":
      return <Scale className={className} aria-hidden="true" />;
    case "calories":
      return <Flame className={className} aria-hidden="true" />;
    case "workouts":
      return <Dumbbell className={className} aria-hidden="true" />;
    case "steps":
      return <Footprints className={className} aria-hidden="true" />;
  }
}
