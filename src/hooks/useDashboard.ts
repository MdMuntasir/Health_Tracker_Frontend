import { useMutation, useQuery } from "@tanstack/react-query";
import { aiApi, goalApi, metricApi, nutritionApi, reminderApi, workoutApi } from "@/lib/api";
import { toISODate } from "@/lib/dates";

/**
 * All Dashboard data sources. Each query is independent so a slow or failing
 * card never blocks the rest of the page. Keys are stable across reloads and
 * are invalidated by later-phase mutations under the same prefixes
 * (`workouts`, `nutrition`, `metrics`, `goals`, `reminders`).
 */
export function useDashboard(today: string = toISODate()) {
  const streak = useQuery({
    queryKey: ["workouts", "streak"],
    queryFn: workoutApi.streak,
  });

  const summary = useQuery({
    queryKey: ["nutrition", "summary", today],
    queryFn: () => nutritionApi.summary(today),
  });

  const metrics = useQuery({
    queryKey: ["metrics", "list"],
    queryFn: metricApi.list,
  });

  // Only ask for "latest" once we know entries exist: a brand-new account's
  // documented 404 would otherwise surface as a browser network-console error.
  const latestMetric = useQuery({
    queryKey: ["metrics", "latest"],
    queryFn: metricApi.latest,
    enabled: (metrics.data?.length ?? 0) > 0,
    meta: { suppressErrorToast: true },
  });

  const goalsProgress = useQuery({
    queryKey: ["goals", "progress"],
    queryFn: goalApi.progress,
  });

  const activeReminders = useQuery({
    queryKey: ["reminders", "active"],
    queryFn: () => reminderApi.list(true),
  });

  const workouts = useQuery({
    queryKey: ["workouts", "list"],
    queryFn: workoutApi.list,
  });

  const nutritionEntries = useQuery({
    queryKey: ["nutrition", "entries", today],
    queryFn: () => nutritionApi.list(today),
  });

  return {
    today,
    streak,
    summary,
    latestMetric,
    goalsProgress,
    activeReminders,
    metrics,
    workouts,
    nutritionEntries,
  };
}

export type DashboardQueries = ReturnType<typeof useDashboard>;

/** User-triggered weekly AI insight (never runs on mount). */
export function useInsightMutation() {
  return useMutation({
    mutationFn: (weekStartDate: string) => aiApi.insights({ week_start_date: weekStartDate }),
  });
}
