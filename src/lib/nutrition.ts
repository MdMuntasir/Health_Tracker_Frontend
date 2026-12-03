import { addDays, parseISO } from "date-fns";
import { formatDate, toISODate } from "@/lib/dates";
import {
  SUGGESTED_CALORIE_GOAL,
  SUGGESTED_MACROS,
  SUGGESTED_WATER_GOAL_ML,
  displayPercent,
  formatNumber,
} from "@/lib/dashboard";
import type { NutritionEntry, NutritionSummary } from "@/types/api";

/** Macro goals have no backend goal type, so these are always suggested (D13). */
export const NUTRITION_MACRO_GOALS = SUGGESTED_MACROS;
export const NUTRITION_WATER_GOAL_ML = SUGGESTED_WATER_GOAL_ML;
export const NUTRITION_CALORIE_FALLBACK = SUGGESTED_CALORIE_GOAL;
export const WATER_QUICK_ADD_ML = 250;

export const MACRO_COLORS = {
  protein: "#0E7C66",
  carbs: "#22A45D",
  fat: "#8B5CF6",
} as const;

export const MACRO_LABELS = {
  protein: "Protein",
  carbs: "Carbs",
  fat: "Fat",
} as const;

export type MacroKey = keyof typeof MACRO_LABELS;

export interface MacroSegment {
  key: MacroKey;
  label: string;
  grams: number;
  calories: number;
  percent: number;
  color: string;
}

export interface MacroSplit {
  segments: MacroSegment[];
  totalGrams: number;
  totalCalories: number;
}

/** Shift a `YYYY-MM-DD` value by whole local days without UTC math. */
export function shiftISODate(date: string, days: number): string {
  return toISODate(addDays(parseISO(date), days));
}

/** `Wed, 5 Nov` style heading used by the entries card. */
export function formatEntryDateHeading(date: string): string {
  return formatDate(date, "EEE, d MMM");
}

/** True when the selected date is the user's local today. */
export function isTodayISO(date: string, today: string = toISODate()): boolean {
  return date === today;
}

/** True when the entry carries no calories or macros and only water. */
export function isWaterOnlyEntry(entry: NutritionEntry): boolean {
  return (
    entry.water_ml > 0 &&
    entry.calories === 0 &&
    entry.protein === 0 &&
    entry.carbs === 0 &&
    entry.fat === 0
  );
}

/** True when the summary has any logged signal worth charting. */
export function hasMacroData(summary: NutritionSummary | undefined): boolean {
  if (!summary) return false;
  return summary.protein + summary.carbs + summary.fat > 0;
}

/**
 * Integer percentages that always sum to 100, using the largest-remainder
 * method. Keeps the legend honest even when rounding would otherwise reach 99.
 */
function distributePercents(values: number[]): number[] {
  const total = values.reduce((sum, value) => sum + value, 0);
  if (total <= 0) return values.map(() => 0);

  const raw = values.map((value) => (value / total) * 100);
  const result = raw.map(Math.floor);
  let remainder = 100 - result.reduce((sum, value) => sum + value, 0);

  const order = raw
    .map((value, index) => ({ index, fraction: value - Math.floor(value) }))
    .sort((a, b) => b.fraction - a.fraction);

  let cursor = 0;
  while (remainder > 0 && order.length > 0) {
    result[order[cursor % order.length].index] += 1;
    remainder -= 1;
    cursor += 1;
  }

  return result;
}

/**
 * Macro split by calorie contribution (4 kcal/g protein & carbs, 9 kcal/g fat),
 * matching the reference's "How today's calories are distributed" copy.
 */
export function getMacroSplit(summary: NutritionSummary | undefined): MacroSplit {
  const protein = summary?.protein ?? 0;
  const carbs = summary?.carbs ?? 0;
  const fat = summary?.fat ?? 0;

  const proteinCalories = protein * 4;
  const carbsCalories = carbs * 4;
  const fatCalories = fat * 9;
  const percents = distributePercents([proteinCalories, carbsCalories, fatCalories]);

  return {
    segments: [
      {
        key: "protein",
        label: MACRO_LABELS.protein,
        grams: protein,
        calories: proteinCalories,
        percent: percents[0],
        color: MACRO_COLORS.protein,
      },
      {
        key: "carbs",
        label: MACRO_LABELS.carbs,
        grams: carbs,
        calories: carbsCalories,
        percent: percents[1],
        color: MACRO_COLORS.carbs,
      },
      {
        key: "fat",
        label: MACRO_LABELS.fat,
        grams: fat,
        calories: fatCalories,
        percent: percents[2],
        color: MACRO_COLORS.fat,
      },
    ],
    totalGrams: protein + carbs + fat,
    totalCalories: proteinCalories + carbsCalories + fatCalories,
  };
}

/**
 * One-line, data-aware tip under the legend. Mirrors the reference's
 * "You're close to your protein goal" idea without inventing meal times.
 */
export function getMacroTip(
  summary: NutritionSummary | undefined,
  calorieGoal: number,
): string {
  if (!summary || summary.protein + summary.carbs + summary.fat === 0) {
    return "Log your first meal to see how today's calories are distributed.";
  }

  const proteinGoal = NUTRITION_MACRO_GOALS.protein;
  if (summary.protein >= proteinGoal * 0.7) {
    return "You're close to your protein goal. A Greek yogurt or lentil snack would be an easy finish.";
  }
  if (summary.protein < proteinGoal * 0.5) {
    return "Protein is today's gap — add eggs, yogurt, or lentils to your next meal.";
  }
  if (calorieGoal > 0 && summary.calories >= calorieGoal) {
    return "You've reached your calorie goal. Keep the rest of the day light and protein-led.";
  }
  return "Your macros look balanced today. Keep the same rhythm for your next meal.";
}

/**
 * The API returns entries unsorted and stores no timestamp. Preserve a stable
 * order, but float entries created in this session to the top (newest first).
 */
export function sortNutritionEntries(
  entries: NutritionEntry[],
  recentIds: string[] = [],
): NutritionEntry[] {
  const recent = recentIds
    .map((id) => entries.find((entry) => entry.entry_id === id))
    .filter((entry): entry is NutritionEntry => Boolean(entry));
  const recentSet = new Set(recent.map((entry) => entry.entry_id));
  return [...recent, ...entries.filter((entry) => !recentSet.has(entry.entry_id))];
}

/**
 * Display label for a row. Labels are session-only (the backend stores none);
 * water-only entries default to "Water", and food entries are numbered
 * sequentially (Entry 1…n) regardless of where water rows sit.
 */
export function getEntryLabel(
  entry: NutritionEntry,
  entryNumber: number,
  sessionLabels: Record<string, string>,
): string {
  const sessionLabel = sessionLabels[entry.entry_id]?.trim();
  if (sessionLabel) return sessionLabel;
  if (isWaterOnlyEntry(entry)) return "Water";
  return `Entry ${entryNumber}`;
}

export function formatNutritionValue(value: number): string {
  return formatNumber(value, 0);
}

/** Percent helper re-exported so cards share the Dashboard's clamping rules. */
export function nutritionPercent(used: number, goal: number): number {
  return displayPercent(used, goal);
}

/** Protein/carbs/fat goal labels are always suggested in Phase 4A. */
export const SUGGESTED_GOAL_LABEL = "Suggested goal";
