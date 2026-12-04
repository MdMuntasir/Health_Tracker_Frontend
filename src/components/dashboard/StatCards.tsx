import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import type { UseQueryResult } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, Flame, Minus, Plus, Scale } from "lucide-react";
import { cn } from "@/lib/cn";
import { formatShortDate } from "@/lib/dates";
import {
  formatNumber,
  displayPercent,
  getLatestMetric,
  getWeightStatDelta,
  weightChangeTone,
  type CalorieGoalInfo,
} from "@/lib/dashboard";
import type { Metric, NutritionSummary, StreakStats } from "@/types/api";
import { ProgressBar, ProgressRing } from "@/components/ui";
import { CardError, STAT_CARD_CLASS, StatCardSkeleton } from "@/components/dashboard/DashboardPrimitives";

function SuggestedBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full bg-[#EEF2F1] px-2 py-0.5 text-[10px] font-semibold text-body",
        className,
      )}
    >
      Suggested goal
    </span>
  );
}

function CardLabel({ children }: { children: ReactNode }) {
  return <p className="text-[13px] font-medium text-body">{children}</p>;
}

export function WorkoutStreakCard({ query }: { query: UseQueryResult<StreakStats> }) {
  if (query.isPending) return <StatCardSkeleton />;

  const streak = query.data;
  const current = streak?.current_streak ?? 0;
  const longest = streak?.longest_streak ?? 0;

  return (
    <div className={STAT_CARD_CLASS}>
      <div className="flex items-start justify-between gap-3">
        <CardLabel>Workout Streak</CardLabel>
        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-accent-orange-soft text-accent-orange">
          <Flame className="h-[18px] w-[18px]" aria-hidden="true" />
        </span>
      </div>

      {query.isError ? (
        <CardError label="streak" error={query.error} onRetry={() => void query.refetch()} compact />
      ) : (
        <>
          <div className="mt-3 flex items-baseline gap-1.5">
            <span className="text-[30px] font-bold leading-none tracking-[-0.02em] text-ink">
              {formatNumber(current)}
            </span>
            <span className="text-[14px] font-medium text-body">
              {current === 1 ? "day" : "days"}
            </span>
          </div>
          <p className="mt-2 text-[12px] text-muted">Longest: {formatNumber(longest)} days</p>
          <div className="mt-auto pt-5">
            <ProgressBar
              value={current}
              max={longest > 0 ? longest : 1}
              tone="orange"
              size="sm"
              trackClassName="bg-accent-orange-soft"
              ariaLabel={`${current} day streak out of a ${longest} day best`}
            />
          </div>
        </>
      )}
    </div>
  );
}

export function CaloriesCard({
  query,
  goal,
}: {
  query: UseQueryResult<NutritionSummary>;
  goal: CalorieGoalInfo;
}) {
  if (query.isPending) return <StatCardSkeleton />;

  const summary = query.data;
  const used = summary?.calories ?? 0;
  const pct = displayPercent(used, goal.target);

  return (
    <div className={STAT_CARD_CLASS}>
      <div className="flex items-start justify-between gap-3">
        <CardLabel>Calories Today</CardLabel>
        {!query.isError ? (
          <ProgressRing
            value={used}
            max={goal.target}
            size={52}
            stroke={5}
            tone="orange"
            trackColor="#F8E8D8"
            ariaLabel={`${pct}% of daily calorie goal`}
          >
            <span className="text-[10.5px] font-bold text-accent-orange">{pct}%</span>
          </ProgressRing>
        ) : null}
      </div>

      {query.isError ? (
        <CardError label="calories" error={query.error} onRetry={() => void query.refetch()} compact />
      ) : (
        <>
          <div className="mt-3 flex flex-wrap items-baseline gap-x-1.5">
            <span className="text-[29px] font-bold leading-none tracking-[-0.02em] text-ink">
              {formatNumber(used)}
            </span>
            <span className="text-[15px] font-semibold text-body">/ {formatNumber(goal.target)}</span>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <span className="text-[12px] text-muted">kcal</span>
            {goal.suggested ? <SuggestedBadge /> : null}
          </div>
          <p className="mt-auto pt-4 text-[12px] font-medium text-accent-orange">{pct}% of daily goal</p>
        </>
      )}
    </div>
  );
}

export function WaterCard({
  query,
  goal,
}: {
  query: UseQueryResult<NutritionSummary>;
  goal: number;
}) {
  if (query.isPending) return <StatCardSkeleton />;

  const used = query.data?.water_ml ?? 0;
  const pct = displayPercent(used, goal);

  return (
    <div className={STAT_CARD_CLASS}>
      <div className="flex items-start justify-between gap-3">
        <CardLabel>Water Today</CardLabel>
      </div>

      {query.isError ? (
        <CardError label="water" error={query.error} onRetry={() => void query.refetch()} compact />
      ) : (
        <>
          <div className="mt-3 flex flex-wrap items-baseline gap-x-1.5">
            <span className="text-[29px] font-bold leading-none tracking-[-0.02em] text-ink">
              {formatNumber(used)}
            </span>
            <span className="text-[15px] font-semibold text-body">/ {formatNumber(goal)}</span>
            <span className="text-[13px] font-medium text-body">ml</span>
          </div>
          <p className="mt-2 text-[12px] font-medium text-accent-blue">{pct}% of daily goal</p>
          <div className="mt-3">
            <ProgressBar
              value={used}
              max={goal}
              tone="blue"
              size="sm"
              trackClassName="bg-accent-blue-soft"
              ariaLabel={`${pct}% of daily water goal`}
            />
          </div>
          <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4">
            <Link
              to="/nutrition?water=1"
              className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-accent-blue hover:underline"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              + 250 ml
            </Link>
            <SuggestedBadge />
          </div>
        </>
      )}
    </div>
  );
}

function DeltaChip({
  delta,
  tone,
}: {
  delta: number;
  tone: "good" | "bad" | "neutral";
}) {
  const Icon = delta < 0 ? ArrowDown : delta > 0 ? ArrowUp : Minus;
  const color =
    tone === "good" ? "text-accent-green" : tone === "bad" ? "text-accent-red" : "text-muted";

  return (
    <span className={cn("inline-flex items-center gap-0.5 text-[12px] font-semibold", color)}>
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {Math.abs(delta) < 0.05 ? "0" : Math.abs(delta).toFixed(1)} kg
    </span>
  );
}

export function WeightCard({
  latestQuery,
  metricsQuery,
  goalTarget,
}: {
  latestQuery: UseQueryResult<Metric | null>;
  metricsQuery: UseQueryResult<Metric[]>;
  goalTarget: number | null;
}) {
  const hasMetrics = (metricsQuery.data?.length ?? 0) > 0;
  const latestPending = hasMetrics && latestQuery.isPending;
  if (metricsQuery.isPending || latestPending) return <StatCardSkeleton />;

  const metric = getLatestMetric(latestQuery.data, metricsQuery.data);
  const weight = metric?.weight_kg ?? null;
  const bmi = metric?.bmi ?? null;
  const delta = getWeightStatDelta(metricsQuery.data);
  const tone = weightChangeTone(delta, weight, goalTarget);
  const hasError = metricsQuery.isError || (hasMetrics && latestQuery.isError);
  const error = metricsQuery.error ?? latestQuery.error;
  const retry = () => {
    if (metricsQuery.isError) void metricsQuery.refetch();
    else void latestQuery.refetch();
  };

  return (
    <div className={STAT_CARD_CLASS}>
      <div className="flex items-start justify-between gap-3">
        <CardLabel>Weight</CardLabel>
        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-primary-soft text-primary">
          <Scale className="h-[18px] w-[18px]" aria-hidden="true" />
        </span>
      </div>

      {hasError ? (
        <CardError label="weight" error={error} onRetry={retry} compact />
      ) : weight === null ? (
        <>
          <div className="mt-3 flex items-baseline gap-1.5">
            <span className="text-[30px] font-bold leading-none tracking-[-0.02em] text-ink">—</span>
            <span className="text-[14px] font-medium text-body">kg</span>
          </div>
          <p className="mt-2 text-[12px] text-muted">No metrics yet</p>
          <Link
            to="/metrics?new=1"
            className="mt-auto inline-flex items-center gap-1 pt-4 text-[12.5px] font-semibold text-primary hover:underline"
          >
            Log your first entry
          </Link>
        </>
      ) : (
        <>
          <div className="mt-3 flex items-baseline gap-1.5">
            <span className="text-[30px] font-bold leading-none tracking-[-0.02em] text-ink">
              {formatNumber(weight, 1)}
            </span>
            <span className="text-[14px] font-medium text-body">kg</span>
          </div>
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            {bmi !== null ? (
              <span className="inline-flex items-center rounded-full bg-accent-blue-soft px-2.5 py-1 text-[11.5px] font-semibold text-[#2E6FDB]">
                BMI {formatNumber(bmi, 1)}
              </span>
            ) : null}
            {delta !== null ? <DeltaChip delta={delta} tone={tone} /> : null}
          </div>
          <p className="mt-auto pt-4 text-[11.5px] text-muted">
            Latest entry {metric ? formatShortDate(metric.date) : ""}
          </p>
        </>
      )}
    </div>
  );
}
