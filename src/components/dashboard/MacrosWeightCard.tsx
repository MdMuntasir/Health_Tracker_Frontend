import { useMemo } from "react";
import { Link } from "react-router-dom";
import type { UseQueryResult } from "@tanstack/react-query";
import { LineChart } from "lucide-react";
import type { Metric, NutritionSummary } from "@/types/api";
import {
  SUGGESTED_MACROS,
  displayPercent,
  formatNumber,
  formatWeightDelta,
  getWeightTrend,
  getWeightTrendDelta,
  weightChangeTone,
  type TrendTone,
} from "@/lib/dashboard";
import { Badge, EmptyState, ProgressBar, SectionHeader, Skeleton } from "@/components/ui";
import { WeightTrendChart } from "@/components/charts/WeightTrendChart";
import { CardError, DashboardCard } from "@/components/dashboard/DashboardPrimitives";

function MacroColumn({
  label,
  used,
  goal,
  tone,
  trackClassName,
}: {
  label: string;
  used: number;
  goal: number;
  tone: "primary" | "orange" | "violet";
  trackClassName: string;
}) {
  const pct = displayPercent(used, goal);

  return (
    <div className="min-w-0">
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-[13px] font-semibold text-ink">{label}</p>
        <p className="whitespace-nowrap text-[12px] text-muted">
          <span className="font-semibold text-ink">{formatNumber(used)} g</span> / {formatNumber(goal)} g
        </p>
      </div>
      <ProgressBar
        value={used}
        max={goal}
        tone={tone}
        size="md"
        className="mt-2.5"
        trackClassName={trackClassName}
        ariaLabel={`${label} ${pct}% of goal`}
      />
      <p className="mt-1.5 text-[11.5px] text-muted">{pct}% of goal</p>
    </div>
  );
}

function MacroSectionSkeleton() {
  return (
    <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-3" aria-hidden="true">
      {Array.from({ length: 3 }).map((_, index) => (
        <div key={index} className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <Skeleton className="h-3.5 w-16" />
            <Skeleton className="h-3 w-20" />
          </div>
          <Skeleton className="h-2 w-full" />
          <Skeleton className="h-2.5 w-12" />
        </div>
      ))}
    </div>
  );
}

export function MacrosWeightCard({
  summaryQuery,
  metricsQuery,
  today,
  weightGoalTarget,
}: {
  summaryQuery: UseQueryResult<NutritionSummary>;
  metricsQuery: UseQueryResult<Metric[]>;
  today: Date;
  weightGoalTarget: number | null;
}) {
  const summary = summaryQuery.data;
  const total = summary ? summary.protein + summary.carbs + summary.fat : 0;

  const trend = useMemo(
    () => getWeightTrend(metricsQuery.data, today),
    [metricsQuery.data, today],
  );
  const delta = useMemo(() => getWeightTrendDelta(trend), [trend]);
  const latestWeight = trend.length > 0 ? trend[trend.length - 1].weight : null;
  const deltaTone: TrendTone = weightChangeTone(delta, latestWeight, weightGoalTarget);
  const deltaClassName =
    deltaTone === "good"
      ? "text-accent-green"
      : deltaTone === "bad"
        ? "text-accent-red"
        : "text-muted";

  return (
    <DashboardCard className="flex h-full flex-col">
      <SectionHeader
        title="Today's Macros"
        description="Balanced fuel for your goals"
        action={
          <div className="flex flex-col items-end gap-1">
            <Badge tone="primary">{formatNumber(total)} g total</Badge>
            <span className="text-[10px] font-medium text-muted">Suggested goals</span>
          </div>
        }
      />

      {summaryQuery.isPending ? (
        <MacroSectionSkeleton />
      ) : summaryQuery.isError ? (
        <CardError
          label="today's macros"
          error={summaryQuery.error}
          onRetry={() => void summaryQuery.refetch()}
        />
      ) : (
        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-3">
          <MacroColumn
            label="Protein"
            used={summary?.protein ?? 0}
            goal={SUGGESTED_MACROS.protein}
            tone="primary"
            trackClassName="bg-primary-soft"
          />
          <MacroColumn
            label="Carbs"
            used={summary?.carbs ?? 0}
            goal={SUGGESTED_MACROS.carbs}
            tone="orange"
            trackClassName="bg-accent-orange-soft"
          />
          <MacroColumn
            label="Fat"
            used={summary?.fat ?? 0}
            goal={SUGGESTED_MACROS.fat}
            tone="violet"
            trackClassName="bg-accent-violet-soft"
          />
        </div>
      )}

      <div className="mt-6 flex flex-1 flex-col border-t border-line pt-5">
        <SectionHeader
          title="Weight Trend"
          description="Last 30 days · kg"
          action={
            delta !== null ? (
              <span className={`text-[12.5px] font-semibold ${deltaClassName}`}>
                {formatWeightDelta(delta)}
              </span>
            ) : null
          }
        />

        {metricsQuery.isPending ? (
          <div className="mt-4 space-y-3" aria-hidden="true">
            <Skeleton className="h-[220px] w-full rounded-xl" />
          </div>
        ) : metricsQuery.isError ? (
          <CardError
            label="weight trend"
            error={metricsQuery.error}
            onRetry={() => void metricsQuery.refetch()}
          />
        ) : trend.length === 0 ? (
          <EmptyState
            icon={<LineChart />}
            title="No metrics yet"
            description="Log your weight to see your 30-day trend."
            action={
              <Link
                to="/metrics?new=1"
                className="inline-flex h-9 items-center rounded-[10px] border border-line bg-white px-3.5 text-[13px] font-medium text-ink hover:border-[#D3DDD9] hover:bg-[#FAFCFB]"
              >
                Log metrics
              </Link>
            }
            className="py-8"
          />
        ) : (
          <div className="mt-2 min-h-[240px] flex-1">
            <WeightTrendChart data={trend} />
          </div>
        )}
      </div>
    </DashboardCard>
  );
}
