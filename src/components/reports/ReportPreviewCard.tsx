import { FileBarChart, FileText, HeartPulse } from "lucide-react";
import { Button, Card, Skeleton } from "@/components/ui";
import { formatReportValue, type ReportRange, type WorkoutCompletion } from "@/lib/reports";
import type { ReportSummary } from "@/types/api";

function PreviewStat({
  label,
  value,
  unit,
}: {
  label: string;
  value: string;
  unit?: string;
}) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-medium text-muted">{label}</p>
      <p className="mt-1 flex flex-wrap items-baseline gap-x-1 text-[16px] font-bold leading-tight text-ink">
        {value}
        {unit ? <span className="text-[12px] font-semibold text-body">{unit}</span> : null}
      </p>
    </div>
  );
}

export function ReportPreviewCard({
  range,
  summary,
  completion,
  userName,
  empty,
  reflection,
  exporting,
  onExport,
  isPending,
}: {
  range: ReportRange;
  summary: ReportSummary;
  completion: WorkoutCompletion | null;
  userName: string;
  empty: boolean;
  reflection: string;
  exporting: boolean;
  onExport: () => void;
  isPending: boolean;
}) {
  if (isPending) {
    return (
      <Card className="p-6 sm:p-8" aria-hidden="true">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <Skeleton className="h-11 w-11 rounded-xl" />
            <div className="space-y-2">
              <Skeleton className="h-3 w-28" />
              <Skeleton className="h-6 w-48 max-w-full" />
            </div>
          </div>
          <Skeleton className="h-8 w-24" />
        </div>
        <Skeleton className="mt-4 h-3 w-72 max-w-full" />
        <div className="mt-6 grid grid-cols-2 gap-5 border-t border-line pt-5 sm:grid-cols-5">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="space-y-2">
              <Skeleton className="h-3 w-16" />
              <Skeleton className="h-5 w-20" />
            </div>
          ))}
        </div>
        <div className="mt-6 border-t border-line pt-5">
          <Skeleton className="h-4 w-36" />
          <Skeleton className="mt-3 h-3 w-full" />
          <Skeleton className="mt-2 h-3 w-5/6" />
        </div>
      </Card>
    );
  }

  const avgEmpty = (value: number) => value <= 0;
  const caloriesValue = avgEmpty(summary.avg_calories)
    ? "—"
    : formatReportValue("calories", summary.avg_calories);
  const caloriesUnit = avgEmpty(summary.avg_calories) ? undefined : "kcal";
  const sleepValue = avgEmpty(summary.avg_sleep)
    ? "—"
    : formatReportValue("sleep", summary.avg_sleep);
  const sleepUnit = avgEmpty(summary.avg_sleep) ? undefined : "h";
  const stepsValue = avgEmpty(summary.avg_steps)
    ? "—"
    : formatReportValue("steps", summary.avg_steps);
  const weightValue = avgEmpty(summary.avg_weight)
    ? "—"
    : formatReportValue("weight", summary.avg_weight);
  const weightUnit = avgEmpty(summary.avg_weight) ? undefined : "kg";

  const workoutsValue = completion
    ? `${completion.completed} of ${completion.planned}`
    : `${formatReportValue("count", summary.total_workouts)} logged`;

  return (
    <Card className="p-5 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary text-white shadow-sm">
            <HeartPulse className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-primary">
              HEALTH TRACKER
            </p>
            <h3 className="mt-1 text-[21px] font-bold leading-tight tracking-[-0.02em] text-ink sm:text-[24px]">
              {range.reportTitle}
            </h3>
          </div>
        </div>

        <Button
          variant="ghost"
          size="sm"
          icon={<FileText />}
          loading={exporting}
          loadingText="Exporting…"
          onClick={onExport}
          className="shrink-0"
        >
          Export preview
        </Button>
      </div>

      <p className="mt-4 text-[13px] leading-relaxed text-muted">
        {range.label} · Prepared for {userName || "you"}
      </p>

      <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-5 border-t border-line pt-5 sm:grid-cols-5">
        <PreviewStat label="Avg Calories" value={caloriesValue} unit={caloriesUnit} />
        <PreviewStat label="Workouts" value={workoutsValue} />
        <PreviewStat label="Avg Sleep" value={sleepValue} unit={sleepUnit} />
        <PreviewStat label="Avg Steps" value={stepsValue} />
        <PreviewStat label="Avg Weight" value={weightValue} unit={weightUnit} />
      </div>

      <div className="mt-6 grid gap-5 border-t border-line pt-5 lg:grid-cols-[1fr_330px]">
        <div className="min-w-0">
          <h4 className="text-[13px] font-semibold text-ink">{range.reflectionTitle}</h4>
          <p className="mt-1.5 text-[13px] leading-relaxed text-body">{reflection}</p>
        </div>

        {empty ? (
          <div className="rounded-xl border border-dashed border-[#CBDAD5] bg-[#FAFCFB] p-4">
            <div className="flex items-start gap-2.5">
              <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                <FileBarChart className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-[12px] font-semibold text-ink">No data for this period</p>
                <p className="mt-1 text-[11px] leading-relaxed text-muted">
                  New accounts will see this hint until enough entries are recorded.
                </p>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </Card>
  );
}
