import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getErrorMessage, goalApi } from "@/lib/api";
import type { GoalType } from "@/types/api";

/**
 * `["goals","progress"]` is shared with the Dashboard so create/edit/delete on
 * this page refreshes both surfaces. `["goals","list"]` is invalidated too, in
 * case a later page consumes `GET /goals`.
 */
export const goalKeys = {
  all: ["goals"] as const,
  list: ["goals", "list"] as const,
  progress: ["goals", "progress"] as const,
};

export function useGoalProgress() {
  return useQuery({
    queryKey: goalKeys.progress,
    queryFn: goalApi.progress,
  });
}

function invalidateGoals(queryClient: QueryClient): void {
  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: goalKeys.progress });
    void queryClient.invalidateQueries({ queryKey: goalKeys.list });
  };

  invalidate();
  // DynamoDB reads can lag a write by a moment; a second refetch keeps the
  // cards and the Dashboard's goals widget converged.
  window.setTimeout(invalidate, 600);
}

export interface CreateGoalVariables {
  type: GoalType;
  targetValue: number;
}

export function useCreateGoal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ type, targetValue }: CreateGoalVariables) =>
      goalApi.create(type, targetValue),
    onSuccess: (_goal, variables) => {
      invalidateGoals(queryClient);
      toast.success("Goal created", {
        description: `${variables.type.charAt(0).toUpperCase()}${variables.type.slice(1)} goal is now tracked.`,
      });
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, "Couldn't create this goal. Please try again."));
    },
  });
}

export interface UpdateGoalVariables {
  goalId: string;
  targetValue: number;
}

export function useUpdateGoal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ goalId, targetValue }: UpdateGoalVariables) =>
      // The API layer sends target_value as a query parameter, not a JSON body.
      goalApi.updateTarget(goalId, targetValue),
    onSuccess: () => {
      invalidateGoals(queryClient);
      toast.success("Goal updated", {
        description: "The new target is now tracking.",
      });
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, "Couldn't update this goal. Please try again."));
    },
  });
}

export function useDeleteGoal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (goalId: string) => goalApi.remove(goalId),
    onSuccess: () => {
      invalidateGoals(queryClient);
      toast.success("Goal deleted", {
        description: "The goal has been removed.",
      });
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, "Couldn't delete this goal. Please try again."));
    },
  });
}
