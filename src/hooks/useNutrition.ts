import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getErrorMessage, goalApi, nutritionApi } from "@/lib/api";
import type { NutritionPayload } from "@/types/api";
import { WATER_QUICK_ADD_ML } from "@/lib/nutrition";

/**
 * Query keys match the Dashboard exactly (`["nutrition", "summary", date]` and
 * `["nutrition", "entries", date]`) so mutations refresh both pages.
 */
export const nutritionKeys = {
  all: ["nutrition"] as const,
  summary: (date: string) => ["nutrition", "summary", date] as const,
  entries: (date: string) => ["nutrition", "entries", date] as const,
  goals: ["goals", "progress"] as const,
};

export function useNutritionSummary(date: string) {
  return useQuery({
    queryKey: nutritionKeys.summary(date),
    queryFn: () => nutritionApi.summary(date),
  });
}

export function useNutritionEntries(date: string) {
  return useQuery({
    queryKey: nutritionKeys.entries(date),
    queryFn: () => nutritionApi.list(date),
  });
}

/**
 * Used only to resolve the user's real calorie target. Calorie `current_value`
 * is an all-history sum and is deliberately not shown as today's intake.
 */
export function useNutritionGoals() {
  return useQuery({
    queryKey: nutritionKeys.goals,
    queryFn: goalApi.progress,
  });
}

function invalidateNutritionDate(queryClient: QueryClient, date: string): void {
  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: nutritionKeys.entries(date) });
    void queryClient.invalidateQueries({ queryKey: nutritionKeys.summary(date) });
    // The calories goal's current_value sums all entries, so keep it fresh too.
    void queryClient.invalidateQueries({ queryKey: nutritionKeys.goals });
  };

  invalidate();
  // DynamoDB reads can lag a write by a moment; a second refetch shortly after
  // keeps the totals accurate instead of leaving a stale summary on screen.
  window.setTimeout(invalidate, 600);
}

export function useCreateNutritionEntry() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: NutritionPayload) => nutritionApi.create(payload),
    onSuccess: (_entry, payload) => {
      invalidateNutritionDate(queryClient, payload.date);
      toast.success("Entry saved", {
        description: "Your daily totals are up to date.",
      });
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, "Couldn't save this entry. Please try again."));
    },
  });
}

/** Creates the water-only entry used by the card link and `/nutrition?water=1`. */
export function useQuickAddWater() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      date,
      amountMl = WATER_QUICK_ADD_ML,
    }: {
      date: string;
      amountMl?: number;
    }) =>
      nutritionApi.create({
        date,
        calories: 0,
        protein: 0,
        carbs: 0,
        fat: 0,
        water_ml: amountMl,
      }),
    onSuccess: (entry, variables) => {
      invalidateNutritionDate(queryClient, variables.date);
      toast.success(`${variables.amountMl ?? WATER_QUICK_ADD_ML} ml of water added`, {
        description: `Water logged for ${entry.date === variables.date ? "that day" : entry.date}.`,
      });
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, "Couldn't add water. Please try again."));
    },
  });
}

export interface DeleteNutritionEntryVariables {
  entryId: string;
  date: string;
}

export function useDeleteNutritionEntry() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ entryId }: DeleteNutritionEntryVariables) => nutritionApi.remove(entryId),
    onSuccess: (_result, variables) => {
      invalidateNutritionDate(queryClient, variables.date);
      toast.success("Entry deleted", {
        description: "Your daily totals have been refreshed.",
      });
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, "Couldn't delete this entry. Please try again."));
    },
  });
}
