import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ChartTooltip } from "@/components/charts/ChartTooltip";
import type { WeightPoint } from "@/lib/dashboard";

export function WeightTrendChart({ data }: { data: WeightPoint[] }) {
  const showDots = data.length <= 4;

  return (
    <div
      className="h-full min-h-[240px] w-full"
      aria-label="Weight trend over the last 30 days"
      role="img"
    >
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
          <defs>
            <linearGradient id="dashboard-weight-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0E7C66" stopOpacity={0.22} />
              <stop offset="100%" stopColor="#0E7C66" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <XAxis dataKey="date" hide />
          <YAxis hide domain={["dataMin - 1", "dataMax + 1"]} />
          <Tooltip
            cursor={{ stroke: "#CFE4DD", strokeWidth: 1, strokeDasharray: "4 4" }}
            wrapperStyle={{ outline: "none", zIndex: 20 }}
            content={<ChartTooltip suffix="kg" useDateHeading />}
          />
          <Area
            type="monotone"
            dataKey="weight"
            stroke="#0E7C66"
            strokeWidth={2.5}
            fill="url(#dashboard-weight-fill)"
            dot={showDots ? { r: 3.5, fill: "#0E7C66", strokeWidth: 0 } : false}
            activeDot={{ r: 4, fill: "#0E7C66", stroke: "#FFFFFF", strokeWidth: 2 }}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
