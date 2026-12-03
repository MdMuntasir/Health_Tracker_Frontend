import type { ReactNode } from "react";
import type { UseQueryResult } from "@tanstack/react-query";
import { Activity, AlertCircle, Home, RotateCcw, Ruler, Scale } from "lucide-react";
import { getErrorMessage } from "@/lib/api";
import { cn } from "@/lib/cn";
import {
  formatLatestEntryCaption,
  formatMetricValue,
  formatMonthWeightDelta,
  getBmiCategory,
  getMonthWeightDelta,
  latestMetricFromList,
  resolveHeight,
  weightMonthTone,
} from "@/lib/metrics";
import type { Metric } from "@/types/api";
import { Badge, Button, Card, EmptyState, IconTile, Skeleton } from "@/components/ui";

const LATEST_CARD_CLASS =
  "flex min-h-[188px] flex-col rounded-card border border-line bg-surface p-5 shadow-soft sm:p-6";

const toneClasses = {
  good: "text-[#1E9E63]",
  bad: "text-accent-red",
  neutral: "text-muted",
} as const;

function LatestCardLabel({ children, icon }: { children: string; icon?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <p className="text-[13px] font-medium text-body">{children}</p>
      {icon}
    </div>
  );
}

function HeroValue({ value, unit }: { value: string; unit?: string }) {
  return (
    <div className="mt-3 flex items-baseline gap-1.5">
      <span className="text-[30px] font-bold leading-none tracking-[-0.02em] text-ink">{value}</span>
      {unit ? <span className="text-[14px] font-medium text-body">{unit}</span> : null}
    </div>
  );
}

function LatestCaption({ children }: { children: ReactNode }) {
  return <p className="mt-auto pt-5 text-[12px] leading-snug text-muted">{children}</p>;
}

function LatestSkeleton() {
  return (
    <div className={LATEST_CARD_CLASS} aria-hidden="true">
      <div className="flex items-start justify-between gap-3">
        <Skeleton className="h-3.5 w-16" />
        <Skeleton className="h-9 w-9 rounded-[10px]" />
      </div>
      <Skeleton className="mt-4 h-8 w-28" />
      <Skeleton className="mt-3 h-3 w-32" />
      <Skeleton className="mt-auto h-3 w-24" />
    </div>
  );
}

export interface LatestMeasurementsProps {
  latestQuery: UseQueryResult<Metric | null>;
  metricsQuery: UseQueryResult<Metric[]>;
  profileHeight: number | null;
}

export function LatestMeasurements({
  latestQuery,
  metricsQuery,
  profileHeight,
}: LatestMeasurementsProps) {
  if (metricsQuery.isPending) {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <LatestSkeleton />
        <LatestSkeleton />
        <LatestSkeleton />
      </div>
    );
  }

  if (metricsQuery.isError) {
    return (
      <Card>
        <EmptyState
          icon={<AlertCircle />}
          title="Couldn't load measurements"
          description={getErrorMessage(metricsQuery.error)}
          action={
            <Button
              size="sm"
              variant="outline"
              icon={<RotateCcw />}
              onClick={() => {
                void metricsQuery.refetch();
                void latestQuery.refetch();
              }}
            >
              Try again
            </Button>
          }
          className="py-9"
        />
      </Card>
    );
  }

  const metrics = metricsQuery.data ?? [];
  const latest = latestQuery.data ?? latestMetricFromList(metrics);
  const monthDelta = getMonthWeightDelta(metrics, latest);
  const height = resolveHeight(latest, profileHeight);
  const weight = latest?.weight_kg ?? null;
  const bmi = latest?.bmi ?? null;
  const bmiCategory = getBmiCategory(bmi);
  const monthTone = weightMonthTone(monthDelta);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className={LATEST_CARD_CLASS}>
          <LatestCardLabel
            icon={
              <IconTile tone="primary" size="sm" aria-hidden="true">
                <Scale />
              </IconTile>
            }
          >
            Weight
          </LatestCardLabel>

          {weight !== null ? (
            <>
              <HeroValue value={formatMetricValue(weight, 1)} unit="kg" />
              <p className={cn("mt-2 text-[12px] font-medium leading-snug", toneClasses[monthTone])}>
                {monthDelta === null ? "This month's baseline" : formatMonthWeightDelta(monthDelta)}
              </p>
            </>
          ) : (
            <>
              <HeroValue value="—" />
              <p className="mt-2 text-[12px] leading-snug text-muted">No weight logged yet</p>
            </>
          )}

          <LatestCaption>{formatLatestEntryCaption(latest?.date)}</LatestCaption>
        </div>

        <div className={LATEST_CARD_CLASS}>
          <LatestCardLabel
            icon={
              <IconTile tone="blue" size="sm" aria-hidden="true">
                <Ruler />
              </IconTile>
            }
          >
            Height
          </LatestCardLabel>

          {height.value !== null ? (
            <>
              <HeroValue value={formatMetricValue(height.value, 1)} unit="cm" />
              <p className="mt-2 flex items-center gap-1.5 text-[12px] leading-snug text-muted">
                {height.source === "profile" ? (
                  <Home className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <Ruler className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                )}
                {height.label}
              </p>
            </>
          ) : (
            <>
              <HeroValue value="—" />
              <p className="mt-2 text-[12px] leading-snug text-muted">{height.label}</p>
            </>
          )}

          <LatestCaption>
            {latest ? formatLatestEntryCaption(latest.date) : "Add height in Profile or an entry"}
          </LatestCaption>
        </div>

        <div className={LATEST_CARD_CLASS}>
          <LatestCardLabel>BMI</LatestCardLabel>

          {bmi !== null ? (
            <>
              <HeroValue value={formatMetricValue(bmi, 1)} />
              {bmiCategory ? (
                <div className="mt-2">
                  <Badge tone={bmiCategory.tone} dot>
                    {bmiCategory.label}
                  </Badge>
                </div>
              ) : null}
            </>
          ) : (
            <>
              <HeroValue value="—" />
              <p className="mt-2 flex items-start gap-1.5 text-[12px] leading-snug text-muted">
                <Activity className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Add weight and height to estimate BMI
              </p>
            </>
          )}

          <LatestCaption>{formatLatestEntryCaption(latest?.date)}</LatestCaption>
        </div>
      </div>

      {latestQuery.isError ? (
        <p className="px-1 text-[11.5px] leading-relaxed text-muted">
          Couldn&apos;t refresh the newest summary — showing the most recent entry from your history.
        </p>
      ) : null}
    </div>
  );
}
