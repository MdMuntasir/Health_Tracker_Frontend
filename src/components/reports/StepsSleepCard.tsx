import { Footprints } from "lucide-react";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, EmptyState, SectionHeader } from "@/components/ui";
import {
  ReportCardError,
  ReportChartSkeleton,
} from "@/components/reports/ReportPrimitives";
import {
  formatReportValue,
  hasStepsSleepData,
  type ReportRange,
  type StepsSleepPoint,
} from "@/lib/reports";

interface ComboTooltipProps {
  active?: boolean;
  payload?: Array<{
    dataKey?: string | number;
    value?: number | string | null;
    payload?: StepsSleepPoint;
  }>;
  label?: string | number;
}

function ComboTooltip({ active, payload, label }: ComboTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  const point = payload[0]?.payload;
  const steps = payload.find((item) => item.dataKey === "steps")?.value;
  const sleep = payload.find((item) => item.dataKey === "sleep")?.value;

  return (
    <div className="min-w-[136px] rounded-xl border border-line bg-white px-3 py-2 shadow-lift">
      <p className="text-[11px] font-medium text-muted">
        {point?.heading ?? (typeof label === "string" ? label : "")}
      </p>
      <p className="mt-1 flex items-center gap-1.5 text-[12px] font-semibold text-ink">
        <span className="h-2 w-2 rounded-full bg-accent-blue" aria-hidden="true" />
        {formatReportValue("steps", Number(steps ?? 0))} steps
      </p>
      <p className="mt-0.5 flex items-center gap-1.5 text-[12px] font-semibold text-ink">
        <span className="h-2 w-2 rounded-full bg-accent-violet" aria-hidden="true" />
        {typeof sleep === "number"
          ? `${formatReportValue("sleep", sleep)} h sleep`
          : "No sleep entry"}
      </p>
    </div>
  );
}

export function StepsSleepCard({
  range,
  points,
  avgSteps,
  avgSleep,
  isPending,
  isError,
  error,
  onRetry,
}: {
  range: ReportRange;
  points: StepsSleepPoint[];
  avgSteps: number;
  avgSleep: number;
  isPending: boolean;
  isError: boolean;
  error: unknown;
  onRetry: () => void;
}) {
  const empty = !isPending && !isError && !hasStepsSleepData(points);
  const maxSteps = Math.max(...points.map((point) => point.steps), 0);
  const sleepValues = points
    .map((point) => point.sleep)
    .filter((value): value is number => value !== null);
  const maxSleep = sleepValues.length > 0 ? Math.max(...sleepValues, 0) : 10;

  return (
    <Card className="flex h-full flex-col p-5 sm:p-6">
      <SectionHeader
        title="Steps and Sleep"
        description={`Movement and recovery across the ${range.periodNoun}`}
        action={
          <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-1 pt-1 text-[11px] font-medium text-body">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-accent-blue" aria-hidden="true" />
              Steps
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-accent-violet" aria-hidden="true" />
              Sleep
            </span>
          </div>
        }
      />

      {isPending ? (
        <ReportChartSkeleton />
      ) : isError ? (
        <ReportCardError
          title="Couldn't load steps and sleep"
          error={error}
          onRetry={onRetry}
        />
      ) : empty ? (
        <EmptyState
          icon={<Footprints />}
          title="No steps or sleep logged"
          description="Log daily steps and sleep in Body Metrics to see this trend."
          className="flex-1 py-10"
        />
      ) : (
        <>
          <div
            className="mt-4 h-[230px] w-full"
            role="img"
            aria-label={`Steps and sleep for the ${range.periodNoun}`}
          >
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={points}
                margin={{ top: 18, right: 8, left: 8, bottom: 0 }}
                barCategoryGap="24%"
              >
                <CartesianGrid vertical={false} stroke="#EEF2F0" />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: "#8FA0A8", fontSize: 11 }}
                  dy={8}
                  interval={range.period === "monthly" ? 0 : undefined}
                />
                <YAxis
                  yAxisId="steps"
                  hide
                  domain={[0, (dataMax: number) => Math.max(dataMax + 2000, 4000)]}
                />
                <YAxis
                  yAxisId="sleep"
                  orientation="right"
                  hide
                  domain={[0, Math.max(maxSleep * 1.8, 4)]}
                />
                <Tooltip
                  cursor={{ fill: "rgba(63, 130, 246, 0.05)" }}
                  wrapperStyle={{ outline: "none", zIndex: 20 }}
                  content={<ComboTooltip />}
                />
                <Bar
                  yAxisId="steps"
                  dataKey="steps"
                  fill="#3F82F6"
                  radius={[7, 7, 0, 0]}
                  maxBarSize={30}
                  isAnimationActive={false}
                />
                <Line
                  yAxisId="sleep"
                  type="monotone"
                  dataKey="sleep"
                  stroke="#8B5CF6"
                  strokeWidth={2.5}
                  connectNulls={false}
                  dot={{ r: 3, fill: "#8B5CF6", stroke: "#FFFFFF", strokeWidth: 1.5 }}
                  activeDot={{ r: 4.5, fill: "#8B5CF6", stroke: "#FFFFFF", strokeWidth: 2 }}
                  isAnimationActive={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          <p className="mt-3 text-[12px] leading-relaxed text-body">
            Average {formatReportValue("steps", avgSteps)} steps and{" "}
            {formatReportValue("sleep", avgSleep)} hours of sleep
          </p>
          {range.period === "monthly" ? (
            <p className="mt-1 text-[11px] text-muted">
              Each point is a 7-day block; steps show a daily average.
            </p>
          ) : null}
          {maxSteps === 0 ? (
            <p className="mt-1 text-[11px] text-muted">No step entries in this range.</p>
          ) : null}
        </>
      )}
    </Card>
  );
}
