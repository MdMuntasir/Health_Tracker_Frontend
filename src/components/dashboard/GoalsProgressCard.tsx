import type { UseQueryResult } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Target } from "lucide-react";
import type { GoalProgress, GoalType } from "@/types/api";
import {
  formatGoalNumber,
  goalLabel,
  goalPercent,
  goalUnit,
} from "@/lib/dashboard";
import { EmptyState, ProgressBar, SectionHeader, type ProgressTone } from "@/components/ui";
import { CardError, SectionCardSkeleton } from "@/components/dashboard/DashboardPrimitives";

const GOAL_ORDER: GoalType[] = ["weight", "calories", "workouts", "steps"];

const GOAL_TONE: Record<GoalType, ProgressTone> = {
  weight: "primary",
  calories: "orange",
  workouts: "green",
  steps: "blue",
};

const GOAL_TRACK: Record<GoalType, string> = {
  weight: "bg-primary-soft",
  calories: "bg-accent-orange-soft",
  workouts: "bg-accent-green-soft",
  steps: "bg-accent-blue-soft",
};

function GoalRow({ goal }: { goal: GoalProgress }) {
  const pct = goalPercent(goal.current_value, goal.target_value);
  const currentLabel =
    goal.current_value === null ? "—" : formatGoalNumber(goal.type, goal.current_value);

  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-[13px] font-medium text-ink">{goalLabel(goal.type)}</p>
        <p className="whitespace-nowrap text-[12px] text-body">
          {currentLabel} / {formatGoalNumber(goal.type, goal.target_value)} {goalUnit(goal.type)}
        </p>
      </div>
      <ProgressBar
        value={goal.current_value ?? 0}
        max={goal.target_value}
        tone={GOAL_TONE[goal.type]}
        size="md"
        className="mt-2"
        trackClassName={GOAL_TRACK[goal.type]}
        ariaLabel={`${goalLabel(goal.type)} progress`}
      />
      <p className="mt-1.5 text-[11.5px] text-muted">{pct === null ? "—" : `${pct}%`}</p>
    </div>
  );
}

export function GoalsProgressCard({ query }: { query: UseQueryResult<GoalProgress[]> }) {
  const goals = query.data
    ? [...query.data].sort(
        (a, b) => GOAL_ORDER.indexOf(a.type) - GOAL_ORDER.indexOf(b.type),
      )
    : [];

  const content = query.isPending ? (
    <SectionCardSkeleton rows={4} />
  ) : (
    <div className="rounded-card border border-line bg-surface p-6 shadow-soft">
      <SectionHeader
        title="Goals Progress"
        action={
          <Link
            to="/goals"
            className="text-[12.5px] font-semibold text-primary hover:underline"
          >
            View all
          </Link>
        }
      />

      {query.isError ? (
        <CardError label="goals" error={query.error} onRetry={() => void query.refetch()} />
      ) : goals.length === 0 ? (
        <EmptyState
          icon={<Target />}
          title="No goals yet"
          description="Set your first goal to see progress here."
          action={
            <Link
              to="/goals"
              className="inline-flex h-9 items-center rounded-[10px] border border-line bg-white px-3.5 text-[13px] font-medium text-ink hover:border-[#D3DDD9] hover:bg-[#FAFCFB]"
            >
              Set a goal
            </Link>
          }
          className="py-8"
        />
      ) : (
        <>
          <div className="mt-5 space-y-5">
            {goals.map((goal) => (
              <GoalRow key={goal.goal_id || goal.type} goal={goal} />
            ))}
          </div>
          <p className="mt-4 border-t border-line pt-3 text-[10.5px] leading-relaxed text-muted">
            Calories and workouts reflect your logged total.
          </p>
        </>
      )}
    </div>
  );

  return content;
}
