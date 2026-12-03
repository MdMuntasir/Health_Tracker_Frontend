import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getErrorMessage, planApi } from "@/lib/api";
import type { WorkoutPlanPayload } from "@/types/api";

/**
 * Plan queries live under the workouts domain but use their own leaf key so a
 * plan mutation never invalidates the static exercise library.
 */
export const planKeys = {
  list: ["workouts", "plans"] as const,
};

export function usePlans() {
  return useQuery({
    queryKey: planKeys.list,
    queryFn: planApi.list,
  });
}

function invalidatePlans(queryClient: ReturnType<typeof useQueryClient>): void {
  void queryClient.invalidateQueries({ queryKey: planKeys.list });
}

export function useCreatePlan() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: WorkoutPlanPayload) => planApi.create(payload),
    onSuccess: () => {
      invalidatePlans(queryClient);
      toast.success("Plan created", {
        description: "Your weekly schedule has been saved.",
      });
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, "Couldn't save your plan. Please try again."));
    },
  });
}

export interface UpdatePlanVariables {
  planId: string;
  payload: Partial<WorkoutPlanPayload>;
}

export function useUpdatePlan() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ planId, payload }: UpdatePlanVariables) => planApi.update(planId, payload),
    onSuccess: () => {
      invalidatePlans(queryClient);
      toast.success("Plan updated", {
        description: "Your weekly schedule has been refreshed.",
      });
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, "Couldn't update your plan. Please try again."));
    },
  });
}

export function useDeletePlan() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (planId: string) => planApi.remove(planId),
    onSuccess: () => {
      invalidatePlans(queryClient);
      toast.success("Plan deleted", {
        description: "The weekly plan has been removed.",
      });
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, "Couldn't delete the plan. Please try again."));
    },
  });
}
