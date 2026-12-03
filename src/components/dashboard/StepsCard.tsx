import { useMemo } from "react";
import { Link } from "react-router-dom";
import type { UseQueryResult } from "@tanstack/react-query";
import { Footprints } from "lucide-react";
import type { Metric } from "@/types/api";
import {
  formatNumber,
  getAverageSteps,
  getLastSevenDaysSteps,
  hasStepData,
} from "@/lib/dashboard";
import { Badge, EmptyState, SectionHeader, Skeleton } from "@/components/ui";
import { StepsBarChart } from "@/components/charts/StepsBarChart";
import { CardError, DashboardCard } from "@/components/dashboard/DashboardPrimitives";

export function StepsCard({
  query,
  today,
}: {
  query: UseQueryResult<Metric[]>;
  today: Date;
}) {
  const points = useMemo(
    () => getLastSevenDaysSteps(query.data, today),
    [query.data, today],
  );
  const average = getAverageSteps(points);
  const hasData = hasStepData(points);

  if (query.isPending) {
    return (
      <DashboardCard className="h-full" aria-hidden="true">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-3 w-20" />
          </div>
          <Skeleton className="h-6 w-20 rounded-full" />
        </div>
        <Skeleton className="mt-5 h-[240px] w-full rounded-xl" />
      </DashboardCard>
    );
  }

  return (
    <DashboardCard className="flex h-full flex-col">
      <SectionHeader
        title="Last 7 days"
        description="Daily steps"
        action={<Badge tone="blue">Avg. {formatNumber(average)}</Badge>}
      />

      {query.isError ? (
        <CardError label="daily steps" error={query.error} onRetry={() => void query.refetch()} />
      ) : !hasData ? (
        <EmptyState
          icon={<Footprints />}
          title="No steps logged yet"
          description="Log daily steps in Body Metrics to see your week here."
          action={
            <Link
              to="/metrics?new=1"
              className="inline-flex h-9 items-center rounded-[10px] border border-line bg-white px-3.5 text-[13px] font-medium text-ink hover:border-[#D3DDD9] hover:bg-[#FAFCFB]"
            >
              Log metrics
            </Link>
          }
          className="py-10"
        />
      ) : (
        <div className="mt-3">
          <StepsBarChart data={points} />
        </div>
      )}
    </DashboardCard>
  );
}
