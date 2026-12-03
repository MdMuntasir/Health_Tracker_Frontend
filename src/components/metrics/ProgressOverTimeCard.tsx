import { useMemo, useState, type ReactNode } from "react";
import type { UseQueryResult } from "@tanstack/react-query";
import { Activity, AlertCircle, Plus, RotateCcw } from "lucide-react";
import { getErrorMessage } from "@/lib/api";
import { cn } from "@/lib/cn";
import {
  formatMetricDelta,
  formatMetricValue,
  getMetricTrendPoints,
  metricTabConfig,
  summarizeMetricTrend,
} from "@/lib/metrics";
import type { MetricRange, MetricTab } from "@/lib/metrics";
import type { Metric } from "@/types/api";
import { MetricTrendChart } from "@/components/charts/MetricTrendChart";
import {
  Button,
  Card,
  EmptyState,
  SegmentedControl,
  Skeleton,
  Tabs,
} from "@/components/ui";

const METRIC_TAB_ITEMS: Array<{ value: MetricTab; label: string }> = [
  { value: "weight", label: "Weight" },
  { value: "bmi", label: "BMI" },
  { value: "sleep", label: "Sleep" },
  { value: "steps", label: "Steps" },
];

const RANGE_OPTIONS: Array<{ value: MetricRange; label: string }> = [
  { value: "7d", label: "7D" },
  { value: "30d", label: "30D" },
];

const toneClasses = {
  good: "text-[#1E9E63]",
  bad: "text-accent-red",
  neutral: "text-muted",
} as const;

function ProgressHeading({ action }: { action?: ReactNode }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <h3 className="text-[17px] font-semibold leading-tight text-ink">Progress over time</h3>
        <p className="mt-1 text-[13px] leading-relaxed text-muted">
          A steady view of your body metrics
        </p>
      </div>
      {action ? <div className="shrink-0 self-start">{action}</div> : null}
    </div>
  );
}

function ChartSkeleton() {
  return (
    <Card aria-hidden="true">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-3 w-44" />
        </div>
        <Skeleton className="h-8 w-[92px] rounded-xl" />
      </div>
      <Skeleton className="mt-5 h-8 w-[260px] rounded-xl" />
      <Skeleton className="mt-6 h-8 w-24" />
      <Skeleton className="mt-3 h-3 w-40" />
      <Skeleton className="mt-6 h-[270px] w-full sm:h-[320px]" />
    </Card>
  );
}

export interface ProgressOverTimeCardProps {
  metricsQuery: UseQueryResult<Metric[]>;
  referenceDate: string;
  onLogMetrics: () => void;
}

export function ProgressOverTimeCard({
  metricsQuery,
  referenceDate,
  onLogMetrics,
}: ProgressOverTimeCardProps) {
  const [range, setRange] = useState<MetricRange>("30d");
  const [tab, setTab] = useState<MetricTab>("weight");

  const points = useMemo(
    () => getMetricTrendPoints(metricsQuery.data, tab, range, referenceDate),
    [metricsQuery.data, tab, range, referenceDate],
  );
  const summary = useMemo(() => summarizeMetricTrend(points, tab), [points, tab]);
  const config = metricTabConfig(tab);

  if (metricsQuery.isPending) return <ChartSkeleton />;

  if (metricsQuery.isError) {
    return (
      <Card>
        <div className="p-6 pb-0">
          <ProgressHeading />
        </div>
        <EmptyState
          icon={<AlertCircle />}
          title="Couldn't load your progress"
          description={getErrorMessage(metricsQuery.error)}
          action={
            <Button
              size="sm"
              variant="outline"
              icon={<RotateCcw />}
              onClick={() => void metricsQuery.refetch()}
            >
              Try again
            </Button>
          }
          className="py-9"
        />
      </Card>
    );
  }

  const hasPoints = points.length > 0;

  return (
    <Card>
      <div className="p-6">
        <ProgressHeading
          action={
            <SegmentedControl
              options={RANGE_OPTIONS}
              value={range}
              onChange={setRange}
              ariaLabel="Trend range"
            />
          }
        />

        <div className="mt-5">
          <Tabs
            items={METRIC_TAB_ITEMS}
            value={tab}
            onChange={setTab}
            ariaLabel="Body metric"
            className="max-w-full"
          />
        </div>

        <div className="mt-6">
          {summary.latest !== null ? (
            <div className="flex items-baseline gap-1.5">
              <span className="text-[30px] font-bold leading-none tracking-[-0.02em] text-ink">
                {formatMetricValue(summary.latest, config.decimals)}
              </span>
              {config.unit ? (
                <span className="text-[14px] font-medium text-body">{config.unit}</span>
              ) : null}
            </div>
          ) : (
            <span className="text-[30px] font-bold leading-none tracking-[-0.02em] text-muted">—</span>
          )}

          <p className={cn("mt-2 text-[12px] font-medium leading-snug", toneClasses[summary.tone])}>
            {summary.delta !== null
              ? formatMetricDelta(tab, summary.delta, range)
              : hasPoints
                ? `One ${config.label.toLowerCase()} entry in the last ${range === "7d" ? "7 days" : "30 days"}`
                : `No ${config.label.toLowerCase()} entries in the last ${range === "7d" ? "7 days" : "30 days"}`}
          </p>
        </div>

        <div className="mt-4">
          {hasPoints ? (
            <MetricTrendChart data={points} tab={tab} range={range} />
          ) : (
            <EmptyState
              icon={<Activity />}
              title={`No ${config.label.toLowerCase()} data for this range`}
              description="Log a measurement for this metric or switch to a wider range."
              action={
                <Button size="sm" icon={<Plus />} onClick={onLogMetrics}>
                  Log metrics
                </Button>
              }
              className="rounded-xl border border-dashed border-[#D5DFDB] bg-[#FAFCFB] py-10"
            />
          )}
        </div>
      </div>
    </Card>
  );
}
