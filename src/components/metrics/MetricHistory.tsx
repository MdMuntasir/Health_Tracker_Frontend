import { useMemo } from "react";
import type { UseQueryResult } from "@tanstack/react-query";
import { Activity, AlertCircle, Info, Plus, RotateCcw } from "lucide-react";
import { getErrorMessage } from "@/lib/api";
import {
  METRIC_EMPTY,
  formatMetricHistoryDate,
  formatMetricValue,
  sortMetricsDesc,
} from "@/lib/metrics";
import type { Metric } from "@/types/api";
import { Button, Card, EmptyState, Skeleton } from "@/components/ui";

const headCellClass = "whitespace-nowrap px-4 py-3 text-left text-[12px] font-medium text-muted";
const cellClass = "whitespace-nowrap px-4 py-4 text-left text-[13.5px] font-medium text-body";

function HistorySkeleton() {
  return (
    <div className="space-y-1 px-6 pb-4" aria-hidden="true">
      {Array.from({ length: 4 }).map((_, index) => (
        <div key={index} className="flex items-center gap-4 border-b border-line py-4 last:border-b-0">
          <Skeleton className="h-3.5 w-24" />
          <Skeleton className="hidden h-3.5 w-16 sm:block" />
          <Skeleton className="hidden h-3.5 w-12 sm:block" />
          <Skeleton className="hidden h-3.5 w-12 sm:block" />
        </div>
      ))}
    </div>
  );
}

function ValueCell({ value, unit }: { value: string; unit?: string }) {
  return (
    <span>
      {value}
      {value !== METRIC_EMPTY && unit ? <span className="font-normal text-muted"> {unit}</span> : null}
    </span>
  );
}

export interface MetricHistoryProps {
  query: UseQueryResult<Metric[]>;
  onLogMetrics: () => void;
}

export function MetricHistory({ query, onLogMetrics }: MetricHistoryProps) {
  const sorted = useMemo(() => sortMetricsDesc(query.data ?? []), [query.data]);

  return (
    <Card className="overflow-hidden">
      <div className="px-6 pb-4 pt-6">
        <h3 className="text-[17px] font-semibold leading-tight text-ink">History</h3>
        <p className="mt-1 text-[13px] leading-relaxed text-muted">
          Your recent measurements and daily activity
        </p>
        <p className="mt-1.5 flex items-start gap-1.5 text-[11.5px] leading-relaxed text-muted">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Deleting measurements isn&apos;t supported by the current API yet.</span>
        </p>
      </div>

      {query.isPending ? (
        <HistorySkeleton />
      ) : query.isError ? (
        <EmptyState
          icon={<AlertCircle />}
          title="Couldn't load your history"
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
          className="border-t border-line py-9"
        />
      ) : sorted.length === 0 ? (
        <EmptyState
          icon={<Activity />}
          title="No measurements yet"
          description="Log your first weight, sleep, or step count to build your history."
          action={
            <Button icon={<Plus />} onClick={onLogMetrics}>
              Log metrics
            </Button>
          }
          className="border-t border-line py-9"
        />
      ) : (
        <>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-y border-line bg-[#F5F9FA]">
                  <th scope="col" className={`${headCellClass} pl-6`}>
                    Date
                  </th>
                  <th scope="col" className={headCellClass}>
                    Weight (kg)
                  </th>
                  <th scope="col" className={headCellClass}>
                    BMI
                  </th>
                  <th scope="col" className={headCellClass}>
                    Sleep (h)
                  </th>
                  <th scope="col" className={headCellClass}>
                    Steps
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {sorted.map((metric, index) => (
                  <tr key={metric.metric_id || `${metric.date}-${index}`} className="bg-white">
                    <td className={`${cellClass} pl-6 font-semibold text-ink`}>
                      {formatMetricHistoryDate(metric.date)}
                    </td>
                    <td className={cellClass}>
                      <ValueCell value={formatMetricValue(metric.weight_kg, 1)} />
                    </td>
                    <td className={cellClass}>
                      <ValueCell value={formatMetricValue(metric.bmi, 1)} />
                    </td>
                    <td className={cellClass}>
                      <ValueCell value={formatMetricValue(metric.sleep_hours, 1)} />
                    </td>
                    <td className={cellClass}>
                      <ValueCell value={formatMetricValue(metric.steps, 0)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="divide-y divide-line border-t border-line md:hidden">
            {sorted.map((metric, index) => (
              <div key={metric.metric_id || `${metric.date}-${index}`} className="px-4 py-4">
                <p className="text-[13.5px] font-semibold text-ink">
                  {formatMetricHistoryDate(metric.date)}
                </p>
                <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2.5">
                  {[
                    ["Weight", `${formatMetricValue(metric.weight_kg, 1)} kg`],
                    ["BMI", formatMetricValue(metric.bmi, 1)],
                    ["Sleep", `${formatMetricValue(metric.sleep_hours, 1)} h`],
                    ["Steps", formatMetricValue(metric.steps, 0)],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <dt className="text-[9.5px] font-semibold uppercase tracking-[0.02em] text-muted">
                        {label}
                      </dt>
                      <dd className="mt-0.5 whitespace-nowrap text-[12.5px] font-semibold text-ink">
                        {value.includes(METRIC_EMPTY) ? METRIC_EMPTY : value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
          </div>
        </>
      )}
    </Card>
  );
}
