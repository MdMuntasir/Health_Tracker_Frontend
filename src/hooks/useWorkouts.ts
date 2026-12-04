import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getErrorMessage, workoutApi } from "@/lib/api";
import type { ExerciseInput } from "@/types/api";

/**
 * Stable query keys shared by the Workouts page, Dashboard, and future plan
 * editor. The exercise library is deliberately separate so invalidating a
 * mutation never refetches the static library.
 */
export const workoutKeys = {
  list: ["workouts", "list"] as const,
  streak: ["workouts", "streak"] as const,
  exercises: ["workouts", "exercises"] as const,
};

export interface LogWorkoutPayload {
  date: string;
  exercises: ExerciseInput[];
}

export function useWorkoutHistory() {
  return useQuery({
    queryKey: workoutKeys.list,
    queryFn: workoutApi.list,
  });
}

export function useWorkoutStreak() {
  return useQuery({
    queryKey: workoutKeys.streak,
    queryFn: workoutApi.streak,
  });
}

/**
 * The exercise library is public and static, so fetch it once and keep it for
 * the whole session. Reused by the Log workout drawer and the plan editor.
 */
export function useExerciseLibrary() {
  return useQuery({
    queryKey: workoutKeys.exercises,
    queryFn: () => workoutApi.exercises(),
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: 24 * 60 * 60 * 1000,
    meta: { suppressErrorToast: true },
  });
}

/**
 * Warm the static exercise library once the authenticated shell mounts, so the
 * first Workouts drawer / plan modal opens instantly. Public data means this is
 * safe before any user action; failures stay silent and the picker can retry.
 */
export function usePrefetchExerciseLibrary() {
  const queryClient = useQueryClient();

  useEffect(() => {
    void queryClient.prefetchQuery({
      queryKey: workoutKeys.exercises,
      queryFn: () => workoutApi.exercises(),
      staleTime: Number.POSITIVE_INFINITY,
      gcTime: 24 * 60 * 60 * 1000,
    });
  }, [queryClient]);
}

function invalidateWorkoutData(queryClient: ReturnType<typeof useQueryClient>): void {
  // Invalidate only the log list and streak. `["workouts"]` would also refetch
  // the static exercise library, which must stay cached.
  void queryClient.invalidateQueries({ queryKey: workoutKeys.list });
  void queryClient.invalidateQueries({ queryKey: workoutKeys.streak });
}

export function useLogWorkout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: LogWorkoutPayload) => workoutApi.create(payload),
    onSuccess: () => {
      invalidateWorkoutData(queryClient);
      toast.success("Workout logged", {
        description: "Your history and streak are up to date.",
      });
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, "Couldn't log your workout. Please try again."));
    },
  });
}

export function useDeleteWorkout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (workoutId: string) => workoutApi.remove(workoutId),
    onSuccess: () => {
      invalidateWorkoutData(queryClient);
      toast.success("Workout deleted", {
        description: "Your history and streak have been refreshed.",
      });
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, "Couldn't delete the workout. Please try again."));
    },
  });
}
