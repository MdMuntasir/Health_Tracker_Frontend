import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Plus } from "lucide-react";
import { PageActions } from "@/components/layout/PageActions";
import { Button } from "@/components/ui";
import { LatestMeasurements } from "@/components/metrics/LatestMeasurements";
import { ProgressOverTimeCard } from "@/components/metrics/ProgressOverTimeCard";
import { MetricHistory } from "@/components/metrics/MetricHistory";
import { LogMetricsDrawer } from "@/components/metrics/LogMetricsDrawer";
import { useLatestMetric, useMetricsList } from "@/hooks/useMetrics";
import { useAuth } from "@/hooks/useAuth";
import { toISODate } from "@/lib/dates";
import { getMetricReferenceDate, latestMetricFromList } from "@/lib/metrics";

export default function Metrics() {
  const [searchParams, setSearchParams] = useSearchParams();
  const today = useMemo(() => toISODate(), []);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const { user } = useAuth();
  const metricsQuery = useMetricsList();
  const hasMetrics = (metricsQuery.data?.length ?? 0) > 0;
  const latestQuery = useLatestMetric(hasMetrics);
  const latest = latestQuery.data ?? latestMetricFromList(metricsQuery.data);
  const referenceDate = getMetricReferenceDate(latest, metricsQuery.data, today);

  const newFlag = searchParams.get("new") === "1";

  // Dashboard Quick Add: /metrics?new=1 opens the drawer and cleans the flag.
  useEffect(() => {
    if (!newFlag) return;
    setDrawerOpen(true);
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        next.delete("new");
        return next;
      },
      { replace: true },
    );
  }, [newFlag, setSearchParams]);

  return (
    <>
      <PageActions>
        <Button
          icon={<Plus />}
          aria-label="Log metrics"
          onClick={() => setDrawerOpen(true)}
          className="h-10 px-3 sm:h-11 sm:px-4"
        >
          <span className="hidden sm:inline">Log metrics</span>
        </Button>
      </PageActions>

      <div className="space-y-5 sm:space-y-6">
        <div className="min-w-0">
          <h2 className="text-[22px] font-bold leading-tight tracking-[-0.02em] text-ink">
            Latest measurements
          </h2>
          <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
            Your most recent health signals at a glance.
          </p>
        </div>

        <LatestMeasurements
          latestQuery={latestQuery}
          metricsQuery={metricsQuery}
          profileHeight={user?.height_cm ?? null}
        />

        <ProgressOverTimeCard
          metricsQuery={metricsQuery}
          referenceDate={referenceDate}
          onLogMetrics={() => setDrawerOpen(true)}
        />

        <MetricHistory query={metricsQuery} onLogMetrics={() => setDrawerOpen(true)} />
      </div>

      <LogMetricsDrawer
        open={drawerOpen}
        defaultDate={today}
        onClose={() => setDrawerOpen(false)}
      />
    </>
  );
}
