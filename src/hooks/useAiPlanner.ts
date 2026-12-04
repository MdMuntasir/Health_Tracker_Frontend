import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { aiApi, getErrorMessage } from "@/lib/api";
import type { DietAiPayload, InsightsAiPayload, WorkoutAiPayload } from "@/types/api";

/**
 * The three AI Planner generators. Each is user-triggered (never on mount) and
 * shares the API layer's explicit 30s timeout. The hooks own toasts so every
 * generation has success/error feedback; the page additionally renders an
 * inline result/error panel with a retry affordance.
 */

function errorToast(title: string, error: unknown, fallback: string): void {
  toast.error(title, { description: getErrorMessage(error, fallback) });
}

export function useWorkoutPlanGeneration() {
  return useMutation({
    mutationFn: (payload: WorkoutAiPayload) => aiApi.workout(payload),
    onSuccess: () => {
      toast.success("Workout plan ready", {
        description: "Review the draft before adding it to your routine.",
      });
    },
    onError: (error: unknown) => {
      errorToast(
        "Couldn't generate a workout plan",
        error,
        "The AI service didn't respond. Please try again.",
      );
    },
  });
}

export function useDietPlanGeneration() {
  return useMutation({
    mutationFn: (payload: DietAiPayload) => aiApi.diet(payload),
    onSuccess: () => {
      toast.success("Diet plan ready", {
        description: "Review the sample day before following it.",
      });
    },
    onError: (error: unknown) => {
      errorToast(
        "Couldn't generate a diet plan",
        error,
        "The AI service didn't respond. Please try again.",
      );
    },
  });
}

export function useInsightsGeneration() {
  return useMutation({
    mutationFn: (payload: InsightsAiPayload) => aiApi.insights(payload),
    onSuccess: () => {
      toast.success("Weekly insights ready", {
        description: "Your AI read on the week is ready to review.",
      });
    },
    onError: (error: unknown) => {
      errorToast(
        "Couldn't generate weekly insights",
        error,
        "The AI service didn't respond. Please try again.",
      );
    },
  });
}
