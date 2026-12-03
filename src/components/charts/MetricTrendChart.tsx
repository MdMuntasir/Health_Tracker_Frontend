import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ChartTooltip } from "@/components/charts/ChartTooltip";
import { formatDate } from "@/lib/dates";
import {
  formatMetricValue,
  metricTabConfig,
  type MetricPoint,
  type MetricRange,
  type MetricTab,
} from "@/lib/metrics";

const TEAL = "#0E7C66";
const MUTED = "#8FA0A8";

export interface MetricTrendChartProps {
  data: MetricPoint[];
  tab: MetricTab;
  range: MetricRange;
}

export function MetricTrendChart({ data, tab, range }: MetricTrendChartProps) {
  const config = metricTabConfig(tab);
  const values = data.map((point) => point.value);
  const padding = tab === "steps" ? 500 : tab === "sleep" ? 0.5 : 1;
  const minimum = Math.max(0, Math.min(...values) - padding);
  const maximum = Math.max(...values) + padding;

  return (
    <div
      className="h-[270px] w-full sm:h-[320px]"
      role="img"
      aria-label={`${config.label} trend over the last ${range === "7d" ? 7 : 30} days`}
    >
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 12, right: 10, left: 0, bottom: 0 }}>
          <XAxis
            dataKey="date"
            axisLine={false}
            tickLine={false}
            minTickGap={22}
            tick={{ fill: MUTED, fontSize: 11 }}
            tickFormatter={(value: string) => formatDate(value, range === "7d" ? "EEE" : "MMM d")}
          />
          <YAxis
            width={40}
            domain={[minimum, maximum]}
            axisLine={false}
            tickLine={false}
            tickCount={5}
            tick={{ fill: MUTED, fontSize: 11 }}
            tickFormatter={(value: number) => formatMetricValue(value, config.decimals)}
          />
          <Tooltip
            cursor={{ stroke: "#CFE4DD", strokeWidth: 1, strokeDasharray: "4 4" }}
            wrapperStyle={{ outline: "none", zIndex: 20 }}
            content={
              <ChartTooltip
                suffix={config.unit || undefined}
                maximumFractionDigits={config.decimals}
                useDateHeading
              />
            }
          />
          <Line
            type="monotone"
            dataKey="value"
            stroke={TEAL}
            strokeWidth={2.5}
            dot={{ r: 2.8, fill: TEAL, stroke: "#FFFFFF", strokeWidth: 1 }}
            activeDot={{ r: 4, fill: TEAL, stroke: "#FFFFFF", strokeWidth: 2 }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
