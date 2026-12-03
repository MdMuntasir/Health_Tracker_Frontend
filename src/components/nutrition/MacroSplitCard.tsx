import type { UseQueryResult } from "@tanstack/react-query";
import { AlertCircle, RotateCcw } from "lucide-react";
import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";
import { getErrorMessage } from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/dashboard";
import {
  getMacroSplit,
  getMacroTip,
  hasMacroData,
  type MacroSegment,
} from "@/lib/nutrition";
import type { NutritionSummary } from "@/types/api";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  SectionHeader,
  Skeleton,
} from "@/components/ui";

function MacroCardSkeleton() {
  return (
    <Card aria-hidden="true">
      <div className="space-y-2">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-3 w-60" />
      </div>
      <div className="mt-6 grid gap-6 md:grid-cols-[220px_minmax(0,340px)]">
        <Skeleton className="mx-auto h-[200px] w-[200px] rounded-full md:mx-0" />
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="flex items-center justify-between gap-6">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-3.5 w-10" />
            </div>
          ))}
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-4/5" />
        </div>
      </div>
    </Card>
  );
}

function Donut({ segments }: { segments: MacroSegment[] }) {
  // Visual order matches the reference: protein from 12 o'clock, then fat,
  // then carbs sweeping back to the top. The legend keeps its own order.
  const data = [segments[0], segments[2], segments[1]];

  return (
    <div
      className="mx-auto h-[200px] w-[200px] md:mx-0"
      role="img"
      aria-label={segments
        .map((segment) => `${segment.label} ${segment.percent}%`)
        .join(", ")}
    >
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="calories"
            nameKey="label"
            cx="50%"
            cy="50%"
            innerRadius={62}
            outerRadius={92}
            startAngle={90}
            endAngle={-270}
            paddingAngle={0}
            stroke="none"
            isAnimationActive={false}
          >
            {data.map((segment) => (
              <Cell key={segment.key} fill={segment.color} />
            ))}
          </Pie>
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

function EmptyDonut() {
  return (
    <div className="relative mx-auto h-[200px] w-[200px] md:mx-0">
      <div
        className="absolute inset-0 rounded-full border-[30px] border-[#E8EEEC]"
        aria-label="No macros logged for this day"
        role="img"
      />
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-[12px] font-medium text-muted">No macros yet</span>
      </div>
    </div>
  );
}

function LegendRow({ segment }: { segment: MacroSegment }) {
  return (
    <div className="flex items-center justify-between gap-6 py-1.5">
      <span className="flex min-w-0 items-center gap-2.5">
        <span
          className="h-2.5 w-2.5 shrink-0 rounded-full"
          style={{ backgroundColor: segment.color }}
          aria-hidden="true"
        />
        <span className="truncate text-[13.5px] font-medium text-ink">{segment.label}</span>
      </span>
      <span className="shrink-0 text-[13.5px] font-semibold text-ink">{segment.percent}%</span>
    </div>
  );
}

export interface MacroSplitCardProps {
  query: UseQueryResult<NutritionSummary>;
  calorieGoal: number;
}

export function MacroSplitCard({ query, calorieGoal }: MacroSplitCardProps) {
  if (query.isPending) return <MacroCardSkeleton />;

  if (query.isError) {
    return (
      <Card>
        <EmptyState
          icon={<AlertCircle />}
          title="Couldn't load the macro split"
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
          className="py-9"
        />
      </Card>
    );
  }

  const summary = query.data;
  const hasData = hasMacroData(summary);
  const split = getMacroSplit(summary);
  const tip = getMacroTip(summary, calorieGoal);

  return (
    <Card>
      <SectionHeader
        title="Macro split"
        description="How today's calories are distributed"
        action={
          <Badge tone="primary" className="shrink-0">
            {formatNumber(split.totalGrams)} g total
          </Badge>
        }
      />

      <div
        className={cn(
          "mt-5 grid items-center gap-6 md:grid-cols-[220px_minmax(0,340px)] md:justify-start",
          !hasData && "md:items-center",
        )}
      >
        {hasData ? <Donut segments={split.segments} /> : <EmptyDonut />}

        <div className="min-w-0">
          <div>
            <LegendRow segment={split.segments[0]} />
            <LegendRow segment={split.segments[1]} />
            <LegendRow segment={split.segments[2]} />
          </div>

          <div className="mt-4 border-t border-line pt-4">
            <p className="max-w-[340px] text-[12.5px] leading-relaxed text-body">{tip}</p>
          </div>
        </div>
      </div>
    </Card>
  );
}
