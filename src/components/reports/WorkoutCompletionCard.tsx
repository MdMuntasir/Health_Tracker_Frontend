import { Check, Minus } from "lucide-react";
import { Card, ProgressBar, Skeleton } from "@/components/ui";
import { ReportCardError } from "@/components/reports/ReportPrimitives";
import { cn } from "@/lib/cn";
import {
  completionTone,
  formatPlanNames,
  type WorkoutCompletion,
} from "@/lib/reports";

const TONE_TEXT = {
  green: "text-accent-green",
  orange: "text-accent-orange",
  red: "text-accent-red",
} as const;

const TONE_BAR = {
  green: "green",
  orange: "orange",
  red: "red",
} as const;

export function WorkoutCompletionCard({
  completion,
  isPending,
  isError,
  error,
  onRetry,
}: {
  completion: WorkoutCompletion | null;
  isPending: boolean;
  isError: boolean;
  error: unknown;
  onRetry: () => void;
}) {
  if (isPending) {
    return (
      <Card className="p-5 sm:p-6" aria-hidden="true">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-2">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-3 w-56 max-w-full" />
          </div>
          <Skeleton className="h-7 w-16" />
        </div>
        <div className="mt-7 flex justify-between gap-2">
          {Array.from({ length: 7 }).map((_, index) => (
            <Skeleton key={index} className="h-10 w-10 rounded-full sm:h-12 sm:w-12" />
          ))}
        </div>
      </Card>
    );
  }

  if (isError) {
    return (
      <Card className="p-5 sm:p-6">
        <ReportCardError
          title="Couldn't load workout completion"
          error={error}
          onRetry={onRetry}
        />
      </Card>
    );
  }

  if (!completion) return null;

  const tone = completionTone(completion.pct);
  const plannedCopy =
    completion.planned > 0
      ? `You completed ${completion.completed} of ${completion.planned} planned sessions`
      : "No sessions planned for this period";

  return (
    <Card className="p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="text-[17px] font-semibold leading-tight text-ink">
            Workout completion
          </h3>
          <p className="mt-1 text-[13px] leading-relaxed text-muted">{plannedCopy}</p>
        </div>
        <p className={cn("text-[26px] font-bold leading-none tracking-[-0.02em]", TONE_TEXT[tone])}>
          {completion.pct}%
        </p>
      </div>

      {completion.period === "weekly" ? (
        <div className="mt-6 grid grid-cols-7 gap-1 sm:gap-3">
          {completion.days.map((day) => (
            <div key={day.date} className="flex min-w-0 flex-col items-center gap-2">
              <div
                className={cn(
                  "flex h-8 w-8 items-center justify-center rounded-full border sm:h-12 sm:w-12",
                  day.workoutLogged
                    ? "border-accent-green/30 bg-accent-green-soft text-accent-green"
                    : "border-line bg-white text-muted",
                )}
                aria-label={`${day.day}: ${
                  day.workoutLogged ? "workout logged" : "no workout logged"
                }`}
              >
                {day.workoutLogged ? (
                  <Check className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
                ) : (
                  <Minus className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
                )}
              </div>
              <span className="truncate text-[10px] font-medium text-body sm:text-[11px]">
                {day.short}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-5">
          <ProgressBar
            value={completion.pct}
            tone={TONE_BAR[tone]}
            ariaLabel="Monthly workout completion"
          />
          <p className="mt-2 text-[12px] leading-relaxed text-muted">
            Planned sessions are counted across every week in the month that has a
            matching plan.
          </p>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line pt-3 text-[11px] text-muted">
        <span>Plan: {formatPlanNames(completion.planNames)}</span>
        {completion.period === "weekly" ? (
          <span className="inline-flex items-center gap-1.5">
            <Check className="h-3.5 w-3.5 text-accent-green" aria-hidden="true" />
            logged
            <span className="mx-0.5 text-line">·</span>
            <Minus className="h-3.5 w-3.5" aria-hidden="true" />
            rest or missed
          </span>
        ) : null}
      </div>
    </Card>
  );
}
