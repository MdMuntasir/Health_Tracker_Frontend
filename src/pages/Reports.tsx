import { useMemo, useState } from "react";
import { AlertCircle, Download, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { PageActions } from "@/components/layout/PageActions";
import { Button, Card, EmptyState, Skeleton } from "@/components/ui";
import { CaloriesPerDayCard } from "@/components/reports/CaloriesPerDayCard";
import { ReportPreviewCard } from "@/components/reports/ReportPreviewCard";
import { ReportStatCards, type ReportStatItem } from "@/components/reports/ReportStatCards";
import { ReportToolbar } from "@/components/reports/ReportToolbar";
import { StepsSleepCard } from "@/components/reports/StepsSleepCard";
import { WorkoutCompletionCard } from "@/components/reports/WorkoutCompletionCard";
import { useGoalProgress } from "@/hooks/useGoals";
import { useMetricsList } from "@/hooks/useMetrics";
import { usePlans } from "@/hooks/usePlans";
import {
  useMonthlyReport,
  useReportCalorieTotals,
  useWeeklyReport,
} from "@/hooks/useReports";
import { useWorkoutHistory } from "@/hooks/useWorkouts";
import { getErrorMessage, isApiError, reportApi } from "@/lib/api";
import {
  buildCalorieSeries,
  buildReportReflection,
  buildStepsSleepSeries,
  calorieGoalTarget,
  computeReportTrend,
  createReportRange,
  getWorkoutCompletion,
  isReportSummaryEmpty,
  previousReportRange,
  reportAnchorFor,
  reportExportParams,
  shiftReportAnchor,
  type ReportPeriod,
} from "@/lib/reports";
import { useAuth } from "@/providers/AuthProvider";
import type { ReportSummary } from "@/types/api";

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = "noopener";
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  // Give the browser a beat to start the blob download before revoking it.
  window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
}

function StatsSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6" aria-hidden="true">
      {Array.from({ length: 6 }).map((_, index) => (
        <Card key={index} className="p-4 sm:p-5">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="mt-4 h-6 w-24" />
          <Skeleton className="mt-4 h-5 w-20 rounded-full" />
        </Card>
      ))}
    </div>
  );
}

function CardsSkeleton() {
  return (
    <>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {Array.from({ length: 2 }).map((_, index) => (
          <Card key={index} className="p-5 sm:p-6" aria-hidden="true">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-2">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-48" />
              </div>
              <Skeleton className="h-5 w-24 rounded-full" />
            </div>
            <Skeleton className="mt-5 h-[230px] w-full rounded-xl" />
            <Skeleton className="mt-3 h-3 w-44" />
          </Card>
        ))}
      </div>
      <Card className="p-5 sm:p-6" aria-hidden="true">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-2">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-3 w-56" />
          </div>
          <Skeleton className="h-7 w-16" />
        </div>
        <div className="mt-7 flex justify-between gap-2">
          {Array.from({ length: 7 }).map((_, index) => (
            <Skeleton key={index} className="h-10 w-10 rounded-full sm:h-12 sm:w-12" />
          ))}
        </div>
      </Card>
    </>
  );
}

function buildStats(
  summary: ReportSummary,
  prior: ReportSummary | undefined,
): ReportStatItem[] {
  const trend = (kind: Parameters<typeof computeReportTrend>[0], current: number, previous: number) =>
    prior ? computeReportTrend(kind, current, previous) : null;

  return [
    {
      key: "avg-calories",
      label: "Avg Calories",
      kind: "calories",
      value: summary.avg_calories,
      trend: prior ? trend("calories", summary.avg_calories, prior.avg_calories) : null,
    },
    {
      key: "workouts-completed",
      label: "Workouts Completed",
      kind: "count",
      value: summary.workouts_completed,
      trend: prior
        ? trend("count", summary.workouts_completed, prior.workouts_completed)
        : null,
    },
    {
      key: "total-workouts",
      label: "Total Workouts",
      kind: "count",
      value: summary.total_workouts,
      trend: prior ? trend("count", summary.total_workouts, prior.total_workouts) : null,
    },
    {
      key: "avg-sleep",
      label: "Avg Sleep",
      kind: "sleep",
      value: summary.avg_sleep,
      trend: prior ? trend("sleep", summary.avg_sleep, prior.avg_sleep) : null,
    },
    {
      key: "avg-steps",
      label: "Avg Steps",
      kind: "steps",
      value: summary.avg_steps,
      trend: prior ? trend("steps", summary.avg_steps, prior.avg_steps) : null,
    },
    {
      key: "avg-weight",
      label: "Avg Weight",
      kind: "weight",
      value: summary.avg_weight,
      trend: prior ? trend("weight", summary.avg_weight, prior.avg_weight) : null,
    },
  ];
}

export default function Reports() {
  const { user } = useAuth();
  const [period, setPeriod] = useState<ReportPeriod>("weekly");
  const [anchor, setAnchor] = useState(() => reportAnchorFor("weekly"));
  const [exporting, setExporting] = useState(false);

  const range = useMemo(() => createReportRange(period, anchor), [period, anchor]);
  const previousRange = useMemo(() => previousReportRange(range), [range]);

  const weeklyQuery = useWeeklyReport(range.anchor, period === "weekly");
  const monthlyQuery = useMonthlyReport(range.anchor, period === "monthly");
  const previousWeeklyQuery = useWeeklyReport(previousRange.anchor, period === "weekly");
  const previousMonthlyQuery = useMonthlyReport(previousRange.anchor, period === "monthly");

  const currentReport = period === "weekly" ? weeklyQuery : monthlyQuery;
  const previousReport = period === "weekly" ? previousWeeklyQuery : previousMonthlyQuery;

  const calorieTotals = useReportCalorieTotals(range.days);
  const metricsQuery = useMetricsList();
  const plansQuery = usePlans();
  const workoutsQuery = useWorkoutHistory();
  const goalsQuery = useGoalProgress();

  const summary = currentReport.data?.summary;
  const priorSummary = previousReport.data?.summary;
  const empty = summary ? isReportSummaryEmpty(summary) : true;

  const rangeMetrics = (metricsQuery.data ?? []).filter(
    (metric) => metric.date >= range.start && metric.date <= range.end,
  );
  const caloriePoints = buildCalorieSeries(range, calorieTotals.totals);
  const stepsSleepPoints = buildStepsSleepSeries(range, rangeMetrics);

  const completionPending = plansQuery.isPending || workoutsQuery.isPending;
  const completionError = plansQuery.error ?? workoutsQuery.error;
  const completion = completionPending || completionError
    ? null
    : getWorkoutCompletion(range, plansQuery.data ?? [], workoutsQuery.data ?? []);

  const goal = calorieGoalTarget(goalsQuery.data);
  const stats = summary ? buildStats(summary, priorSummary) : [];
  const reflection = summary
    ? buildReportReflection(summary, completion, empty)
    : "";

  const defaultName = user?.name ?? "there";

  const handleExport = async () => {
    if (exporting) return;
    setExporting(true);

    try {
      const file = await reportApi.export(reportExportParams(range));
      triggerDownload(file.blob, file.filename);
      toast.success("Report downloaded", {
        description: `${range.period === "weekly" ? "Weekly" : "Monthly"} health report is ready.`,
      });
    } catch (error: unknown) {
      if (isApiError(error) && (error.status === 400 || error.status === 422)) {
        toast.error("Couldn't export this report", {
          description: getErrorMessage(error),
        });
      } else {
        toast.error(
          getErrorMessage(error, "Couldn't download this report. Please try again."),
        );
      }
    } finally {
      setExporting(false);
    }
  };

  const changePeriod = (next: ReportPeriod) => {
    setPeriod(next);
    setAnchor(reportAnchorFor(next));
  };

  const shiftRange = (offset: number) => {
    setAnchor((current) => shiftReportAnchor(period, current, offset));
  };

  const retryReport = () => {
    void currentReport.refetch();
  };

  const retryCharts = () => {
    calorieTotals.refetch();
    void metricsQuery.refetch();
  };

  const retryCompletion = () => {
    void plansQuery.refetch();
    void workoutsQuery.refetch();
  };

  return (
    <>
      <PageActions>
        <Button
          variant="outline"
          icon={<Download />}
          loading={exporting}
          loadingText="Exporting…"
          onClick={() => void handleExport()}
          className="h-10 px-3 text-[13px] sm:px-4"
        >
          Export PDF
        </Button>
      </PageActions>

      <div className="space-y-5 sm:space-y-6">
        <ReportToolbar
          range={range}
          onPeriodChange={changePeriod}
          onShift={shiftRange}
        />

        {currentReport.isPending ? (
          <>
            <StatsSkeleton />
            <CardsSkeleton />
            <ReportPreviewCard
              range={range}
              summary={{
                avg_calories: 0,
                workouts_completed: 0,
                total_workouts: 0,
                avg_sleep: 0,
                avg_steps: 0,
                avg_weight: 0,
              }}
              completion={null}
              userName={defaultName}
              empty
              reflection=""
              exporting={exporting}
              onExport={() => void handleExport()}
              isPending
            />
          </>
        ) : currentReport.isError ? (
          <Card>
            <EmptyState
              icon={<AlertCircle />}
              title="Couldn't load this report"
              description={getErrorMessage(currentReport.error)}
              action={
                <Button
                  size="sm"
                  variant="outline"
                  icon={<RotateCcw />}
                  onClick={retryReport}
                >
                  Try again
                </Button>
              }
              className="py-12"
            />
          </Card>
        ) : summary ? (
          <>
            <ReportStatCards items={stats} />

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <CaloriesPerDayCard
                range={range}
                points={caloriePoints}
                goal={goal}
                isPending={calorieTotals.isPending}
                isError={calorieTotals.isError}
                error={calorieTotals.error}
                onRetry={retryCharts}
              />
              <StepsSleepCard
                range={range}
                points={stepsSleepPoints}
                avgSteps={summary.avg_steps}
                avgSleep={summary.avg_sleep}
                isPending={metricsQuery.isPending}
                isError={metricsQuery.isError}
                error={metricsQuery.error}
                onRetry={retryCharts}
              />
            </div>

            <WorkoutCompletionCard
              completion={completion}
              isPending={completionPending}
              isError={Boolean(completionError)}
              error={completionError}
              onRetry={retryCompletion}
            />

            <ReportPreviewCard
              range={range}
              summary={summary}
              completion={completion}
              userName={defaultName}
              empty={empty}
              reflection={reflection}
              exporting={exporting}
              onExport={() => void handleExport()}
              isPending={false}
            />

            <div className="text-[11px] leading-relaxed text-muted">
              Averages use logged entries, not calendar days — missing categories
              average to 0.
            </div>
          </>
        ) : null}
      </div>
    </>
  );
}
