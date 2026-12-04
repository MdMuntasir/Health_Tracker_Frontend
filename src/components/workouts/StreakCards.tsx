import type { UseQueryResult } from "@tanstack/react-query";
import { AlertCircle, CalendarDays, Flame, RotateCcw, Trophy } from "lucide-react";
import { getErrorMessage } from "@/lib/api";
import { formatDate } from "@/lib/dates";
import { formatWorkoutCount } from "@/lib/workouts";
import type { StreakStats } from "@/types/api";
import { Badge, Button, Card, EmptyState, ProgressBar, Skeleton } from "@/components/ui";

function StreakCardSkeleton() {
  return (
    <div
      className="flex min-h-[158px] flex-col rounded-card border border-line bg-surface p-5 shadow-soft sm:p-6"
      aria-hidden="true"
    >
      <div className="flex items-start justify-between gap-3">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-11 w-11 rounded-xl" />
      </div>
      <Skeleton className="mt-5 h-9 w-16" />
      <Skeleton className="mt-3 h-3 w-20" />
      <Skeleton className="mt-auto h-6 w-36 rounded-full" />
    </div>
  );
}

export function StreakCards({ query }: { query: UseQueryResult<StreakStats> }) {
  if (query.isPending) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <StreakCardSkeleton />
        <StreakCardSkeleton />
      </div>
    );
  }

  if (query.isError) {
    return (
      <Card>
        <EmptyState
          icon={<AlertCircle />}
          title="Couldn't load your streak"
          description={getErrorMessage(query.error)}
          action={
            <Button
              size="sm"
              variant="outline"
              icon={<RotateCcw />}
              onClick={() => void query.refetch()}
            >
              Try again
            </Button>
          }
          className="py-8"
        />
      </Card>
    );
  }

  const streak = query.data;
  const current = streak.current_streak;
  const longest = streak.longest_streak;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div className="flex min-h-[158px] flex-col rounded-card border border-line bg-surface p-5 shadow-soft sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <p className="text-[13px] font-medium text-body">Current streak</p>
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent-orange-soft text-accent-orange">
            <Flame className="h-5 w-5" aria-hidden="true" />
          </span>
        </div>
        <p className="mt-4 text-[34px] font-bold leading-none tracking-[-0.03em] text-ink tabular-nums">
          {formatWorkoutCount(current)}
        </p>
        <p className="mt-2 text-[12.5px] font-semibold text-accent-orange">
          {current === 1 ? "day" : "days"}
        </p>
        <div className="mt-4">
          <ProgressBar
            value={current}
            max={longest > 0 ? longest : 1}
            tone="orange"
            size="sm"
            trackClassName="bg-accent-orange-soft"
            ariaLabel={`${current} day streak out of a ${longest} day best`}
          />
        </div>
        <div className="mt-auto pt-4">
          <Badge tone="neutral" icon={<CalendarDays />}>
            {formatWorkoutCount(streak.total_workout_days)} total workout days
          </Badge>
        </div>
      </div>

      <div className="flex min-h-[158px] flex-col rounded-card border border-line bg-surface p-5 shadow-soft sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <p className="text-[13px] font-medium text-body">Longest streak</p>
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent-amber-soft text-accent-amber">
            <Trophy className="h-5 w-5" aria-hidden="true" />
          </span>
        </div>
        <p className="mt-4 text-[34px] font-bold leading-none tracking-[-0.03em] text-ink tabular-nums">
          {formatWorkoutCount(longest)}
        </p>
        <p className="mt-2 text-[12.5px] font-medium text-muted">personal best</p>
        <div className="mt-auto pt-4">
          <Badge tone="neutral">
            {streak.last_workout_date
              ? `Last workout ${formatDate(streak.last_workout_date, "d MMM")}`
              : "No workouts yet"}
          </Badge>
        </div>
      </div>
    </div>
  );
}
