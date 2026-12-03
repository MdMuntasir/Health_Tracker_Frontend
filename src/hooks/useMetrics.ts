import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getErrorMessage, isApiError, metricApi } from "@/lib/api";
import type { MetricPayload } from "@/types/api";

/**
 * Query keys match the Dashboard exactly so a mutation on either page refreshes
 * both surfaces.
 */
export const metricKeys = {
  all: ["metrics"] as const,
  list: ["metrics", "list"] as const,
  latest: ["metrics", "latest"] as const,
  goals: ["goals", "progress"] as const,
};

export function useMetricsList() {
  return useQuery({
    queryKey: metricKeys.list,
    queryFn: metricApi.list,
  });
}

/**
 * `GET /metrics/latest` 404s for a brand-new account. The API layer already
 * turns that into `null`; the query is only enabled once the list confirms
 * entries exist so the expected 404 never reaches the browser console.
 */
export function useLatestMetric(enabled: boolean) {
  return useQuery({
    queryKey: metricKeys.latest,
    queryFn: metricApi.latest,
    enabled,
    meta: { suppressErrorToast: true },
  });
}

function invalidateMetrics(queryClient: QueryClient): void {
  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: metricKeys.list });
    void queryClient.invalidateQueries({ queryKey: metricKeys.latest });
    // Weight and steps goal progress read the most recent metric entry.
    void queryClient.invalidateQueries({ queryKey: metricKeys.goals });
  };

  invalidate();
  // DynamoDB reads can briefly lag a write; a second refetch keeps the latest
  // card, chart and history converged without a manual reload.
  window.setTimeout(invalidate, 600);
}

export function useCreateMetric() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: MetricPayload) => metricApi.create(payload),
    onSuccess: () => {
      invalidateMetrics(queryClient);
      toast.success("Measurements saved", {
        description: "Your latest health signals are up to date.",
      });
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, "Couldn't save these measurements. Please try again."));
    },
  });
}

export interface DeleteMetricVariables {
  metricId: string;
  date: string;
}

export function useDeleteMetric() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ metricId }: DeleteMetricVariables) => metricApi.remove(metricId),
    onSuccess: (_result, variables) => {
      invalidateMetrics(queryClient);
      toast.success("Measurement deleted", {
        description: `The entry for ${variables.date} has been removed.`,
      });
    },
    onError: (error: unknown) => {
      // The deployed API currently exposes no DELETE /metrics/{id} route even
      // though the snapshot documents one. A route-missing 404 should read as a
      // truthful limitation rather than a raw "Not Found".
      if (isApiError(error) && error.status === 404) {
        toast.error("Deleting measurements isn't available on this server yet.", {
          description: "The API has no metrics delete endpoint, so this entry was kept.",
        });
        return;
      }
      toast.error(getErrorMessage(error, "Couldn't delete this measurement. Please try again."));
    },
  });
}
