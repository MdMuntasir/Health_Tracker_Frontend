import { Pencil, Sparkles, Trash2 } from "lucide-react";
import { cn } from "@/lib/cn";
import {
  formatGoalPercent,
  goalCaption,
  goalHeroValues,
  goalVisualPercent,
  isGoalReached,
  GOAL_TYPE_META,
} from "@/lib/goals";
import type { GoalProgress, GoalType } from "@/types/api";
import type { IconTileTone, ProgressTone } from "@/components/ui";
import { Badge, Card, IconButton, IconTile, ProgressBar } from "@/components/ui";
import { GoalTypeIcon } from "@/components/goals/GoalTypeIcon";

const TILE_TONES: Record<GoalType, IconTileTone> = {
  weight: "primary",
  calories: "orange",
  workouts: "green",
  steps: "blue",
};

const PROGRESS_TONES: Record<GoalType, ProgressTone> = {
  weight: "primary",
  calories: "orange",
  workouts: "green",
  steps: "blue",
};

function percentClass(type: GoalType, reached: boolean): string {
  if (type === "calories") return "text-accent-orange";
  if (reached) return "text-accent-green";
  return "text-primary";
}

function barTone(type: GoalType, reached: boolean): ProgressTone {
  if (type === "calories") return "orange";
  if (reached) return "green";
  return PROGRESS_TONES[type];
}

export interface GoalCardProps {
  goal: GoalProgress;
  onEdit: (goal: GoalProgress) => void;
  onRequestDelete: (goal: GoalProgress) => void;
}

export function GoalCard({ goal, onEdit, onRequestDelete }: GoalCardProps) {
  const meta = GOAL_TYPE_META[goal.type];
  const reached = isGoalReached(goal);
  const hero = goalHeroValues(goal);

  return (
    <Card className="flex h-full flex-col p-5 sm:p-6">
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-start gap-3">
          <IconTile tone={TILE_TONES[goal.type]} size="md">
            <GoalTypeIcon type={goal.type} />
          </IconTile>
          <div className="min-w-0 pt-0.5">
            <h3 className="truncate text-[15px] font-bold leading-tight tracking-[-0.01em] text-ink">
              {meta.title}
            </h3>
            <p className="mt-1 text-[12.5px] leading-snug text-muted">{meta.description}</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          <IconButton
            label={`Edit ${meta.label.toLowerCase()} goal`}
            size="sm"
            onClick={() => onEdit(goal)}
          >
            <Pencil />
          </IconButton>
          <IconButton
            label={`Delete ${meta.label.toLowerCase()} goal`}
            size="sm"
            variant="danger"
            onClick={() => onRequestDelete(goal)}
          >
            <Trash2 />
          </IconButton>
        </div>
      </div>

      {reached ? (
        <div className="mt-3.5">
          <Badge tone="green" icon={<Sparkles />}>
            Goal reached
          </Badge>
        </div>
      ) : null}

      <div className="mt-4 flex flex-wrap items-end justify-between gap-x-3 gap-y-2 sm:mt-5">
        <p className="min-w-0 leading-none">
          <span className="text-[28px] font-bold tracking-[-0.02em] text-ink sm:text-[30px]">
            {hero.current}
          </span>
          <span className="text-[12.5px] font-medium text-body">
            {" / "}
            {hero.target} {hero.unit}
          </span>
        </p>
        <p
          className={cn(
            "ml-auto text-[26px] font-bold leading-none tracking-[-0.02em] sm:text-[28px]",
            percentClass(goal.type, reached),
          )}
        >
          {formatGoalPercent(goal)}
        </p>
      </div>

      <ProgressBar
        value={goalVisualPercent(goal)}
        max={100}
        tone={barTone(goal.type, reached)}
        size="md"
        className="mt-3"
        ariaLabel={`${meta.label} goal progress`}
      />

      <p className="mt-2 text-right text-[11.5px] leading-relaxed text-muted">{goalCaption(goal)}</p>
    </Card>
  );
}
