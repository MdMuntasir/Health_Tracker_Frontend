import { Flame } from "lucide-react";
import {
  Bar,
  BarChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Badge, Card, EmptyState, SectionHeader } from "@/components/ui";
import { ChartTooltip } from "@/components/charts/ChartTooltip";
import {
  ReportCardError,
  ReportChartSkeleton,
} from "@/components/reports/ReportPrimitives";
import {
  formatReportValue,
  hasCalorieData,
  type CaloriePoint,
  type ReportRange,
} from "@/lib/reports";

export function CaloriesPerDayCard({
  range,
  points,
  goal,
  isPending,
  isError,
  error,
  onRetry,
}: {
  range: ReportRange;
  points: CaloriePoint[];
  goal: { target: number; suggested: boolean };
  isPending: boolean;
  isError: boolean;
  error: unknown;
  onRetry: () => void;
}) {
  const empty = !isPending && !isError && !hasCalorieData(points);

  return (
    <Card className="flex h-full flex-col p-5 sm:p-6">
      <SectionHeader
        title="Calories per day"
        description={
          range.period === "weekly"
            ? "Daily intake compared with your target"
            : "Daily average per 7-day block against your target"
        }
        action={<Badge tone="orange">Goal {formatReportValue("calories", goal.target)} kcal</Badge>}
      />

      {isPending ? (
        <ReportChartSkeleton />
      ) : isError ? (
        <ReportCardError
          title="Couldn't load daily calories"
          error={error}
          onRetry={onRetry}
        />
      ) : empty ? (
        <EmptyState
          icon={<Flame />}
          title="No calories logged"
          description="Log meals in Nutrition to see daily intake against your target."
          className="flex-1 py-10"
        />
      ) : (
        <>
          <div
            className="mt-4 h-[230px] w-full"
            role="img"
            aria-label={`Calories per ${range.period === "weekly" ? "day" : "7-day block"}`}
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={points}
                margin={{ top: 18, right: 6, left: 6, bottom: 0 }}
                barCategoryGap="24%"
              >
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: "#8FA0A8", fontSize: 11 }}
                  dy={8}
                  interval={range.period === "monthly" ? 0 : undefined}
                />
                <YAxis
                  hide
                  domain={[0, (dataMax: number) => Math.max(dataMax, goal.target) * 1.14]}
                />
                <Tooltip
                  cursor={{ fill: "rgba(234, 122, 26, 0.06)" }}
                  wrapperStyle={{ outline: "none", zIndex: 20 }}
                  content={
                    <ChartTooltip
                      suffix="kcal"
                      maximumFractionDigits={0}
                      useDateHeading={range.period === "weekly"}
                    />
                  }
                />
                <ReferenceLine
                  y={goal.target}
                  stroke="#0E7C66"
                  strokeWidth={2}
                  strokeDasharray="5 5"
                  ifOverflow="extendDomain"
                />
                <Bar
                  dataKey="calories"
                  fill="#EA7A1A"
                  radius={[7, 7, 0, 0]}
                  maxBarSize={34}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] font-medium text-body">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-accent-orange" aria-hidden="true" />
              Calories
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-0 w-5 border-t-2 border-dashed border-primary"
                aria-hidden="true"
              />
              Target
            </span>
          </div>

          {goal.suggested ? (
            <p className="mt-2 text-[11px] text-muted">
              Using a suggested goal until you set a calorie target.
            </p>
          ) : null}

          {range.period === "monthly" ? (
            <p className="mt-2 text-[11px] text-muted">
              Each bar is the daily average for that 7-day block.
            </p>
          ) : null}
        </>
      )}
    </Card>
  );
}
