import { useQueries, useQuery } from "@tanstack/react-query";
import { nutritionApi, reportApi } from "@/lib/api";
import type { NutritionEntry } from "@/types/api";

export const reportKeys = {
  weekly: (weekStart: string) => ["reports", "weekly", weekStart] as const,
  monthly: (month: string) => ["reports", "monthly", month] as const,
  nutritionTotal: (date: string) => ["reports", "nutrition-total", date] as const,
};

/**
 * The main period report. The page renders its own retry card, so the global
 * toast is suppressed to avoid duplicate error noise.
 */
export function useWeeklyReport(weekStart: string, enabled = true) {
  return useQuery({
    queryKey: reportKeys.weekly(weekStart),
    queryFn: () => reportApi.weekly(weekStart),
    enabled,
    staleTime: 60_000,
    meta: { suppressErrorToast: true },
  });
}

export function useMonthlyReport(month: string, enabled = true) {
  return useQuery({
    queryKey: reportKeys.monthly(month),
    queryFn: () => reportApi.monthly(month),
    enabled,
    staleTime: 60_000,
    meta: { suppressErrorToast: true },
  });
}

/**
 * The backend has no per-day summary endpoint, so the calories chart fetches
 * `GET /nutrition?date=` for every day in the selected range in parallel. The
 * hourly range is at most 31 calls (monthly) and results are cached per date.
 */
export function useReportCalorieTotals(dates: string[]) {
  const results = useQueries({
    queries: dates.map((date) => ({
      queryKey: reportKeys.nutritionTotal(date),
      queryFn: async (): Promise<number> => {
        const entries = await nutritionApi.list(date);
        return entries.reduce(
          (total: number, entry: NutritionEntry) => total + entry.calories,
          0,
        );
      },
      staleTime: 60_000,
      meta: { suppressErrorToast: true },
    })),
  });

  const totals: Record<string, number> = {};
  dates.forEach((date, index) => {
    totals[date] = results[index]?.data ?? 0;
  });

  return {
    totals,
    isPending: results.some((result) => result.isPending),
    isError: results.some((result) => result.isError),
    error: results.find((result) => result.error)?.error ?? null,
    refetch: () => {
      void Promise.all(results.map((result) => result.refetch()));
    },
  };
}
