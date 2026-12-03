import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ChartTooltip } from "@/components/charts/ChartTooltip";
import type { StepPoint } from "@/lib/dashboard";

export function StepsBarChart({ data }: { data: StepPoint[] }) {
  return (
    <div className="h-[250px] w-full" aria-label="Daily steps for the last seven days" role="img">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 12, right: 4, left: 4, bottom: 0 }} barCategoryGap="32%">
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tick={{ fill: "#8FA0A8", fontSize: 11 }}
            dy={8}
          />
          <YAxis hide domain={[0, (dataMax: number) => Math.max(dataMax + 2000, 4000)]} />
          <Tooltip
            cursor={{ fill: "rgba(63, 130, 246, 0.06)" }}
            wrapperStyle={{ outline: "none", zIndex: 20 }}
            content={<ChartTooltip title="Steps" />}
          />
          <Bar
            dataKey="steps"
            fill="#3F82F6"
            radius={[8, 8, 0, 0]}
            maxBarSize={28}
            isAnimationActive={false}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
