import { format, isValid, parseISO } from "date-fns";
import { SUGGESTED_CALORIE_GOAL, SUGGESTED_MACROS, formatNumber } from "@/lib/dashboard";
import type { GoalProgress, NutritionSummary } from "@/types/api";

/* -------------------------------------------------------------------------- */
/* Tabs                                                                        */
/* -------------------------------------------------------------------------- */

export type PlannerTab = "workout" | "diet" | "insights";

export interface PlannerTabMeta {
  value: PlannerTab;
  /** Tab label (exact copy from the plan). */
  label: string;
  /** Form card heading. */
  formTitle: string;
  /** One-line form subtitle. */
  formDescription: string;
  /** Result panel heading. */
  panelTitle: string;
  /** Empty-state heading before the first generation. */
  emptyTitle: string;
  /** Empty-state supporting copy. */
  emptyDescription: string;
  /** Loading headline. */
  pendingTitle: string;
}

export const PLANNER_TAB_META: Record<PlannerTab, PlannerTabMeta> = {
  workout: {
    value: "workout",
    label: "Workout Plan",
    formTitle: "Workout brief",
    formDescription: "Share your goal, current level, and what you've been doing lately.",
    panelTitle: "Your workout plan",
    emptyTitle: "Your workout plan will appear here",
    emptyDescription:
      "Describe what you want to work toward and the AI coach will draft a training plan you can review.",
    pendingTitle: "Writing your workout plan…",
  },
  diet: {
    value: "diet",
    label: "Diet Plan",
    formTitle: "Nutrition targets",
    formDescription: "We prefill what we can from your saved goals — adjust anything you like.",
    panelTitle: "Your diet plan",
    emptyTitle: "Your diet plan will appear here",
    emptyDescription:
      "Set a calorie target and macros, then generate a sample day of meals built around them.",
    pendingTitle: "Building your diet plan…",
  },
  insights: {
    value: "insights",
    label: "Weekly Insights",
    formTitle: "Choose your week",
    formDescription: "Pick the Monday that starts the week you want reviewed.",
    panelTitle: "Your weekly insights",
    emptyTitle: "Your weekly insights will appear here",
    emptyDescription:
      "Choose a week and the AI will read your logged movement, meals, sleep, and recovery.",
    pendingTitle: "Reading your week…",
  },
};

export const PLANNER_TAB_ORDER: PlannerTab[] = ["workout", "diet", "insights"];

/* -------------------------------------------------------------------------- */
/* Dates                                                                       */
/* -------------------------------------------------------------------------- */

/**
 * Strict `YYYY-MM-DD` check. `parseISO` would happily roll `2026-02-31` into
 * March, so the round-trip comparison is what makes this a real calendar check.
 * The insights endpoint throws a 500 on malformed dates, hence the client gate.
 */
export function isValidISODateString(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = parseISO(value);
  return isValid(parsed) && format(parsed, "yyyy-MM-dd") === value;
}

export function formatGeneratedAt(timestamp: number | undefined): string {
  if (!timestamp) return "";
  const date = new Date(timestamp);
  return isValid(date) ? format(date, "h:mm a") : "";
}

/* -------------------------------------------------------------------------- */
/* Diet prefill                                                                */
/* -------------------------------------------------------------------------- */

export type CalorieGoalSource = "goal" | "suggested";

export interface DietPrefill {
  calorie_goal: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  calorieSource: CalorieGoalSource;
}

/**
 * Only a calories goal exists in the backend — there are no stored macro goals.
 * So calories come from the user's goal when one exists, and the macros always
 * use the plan's suggested split (120P / 250C / 65F), labelled as such in the UI.
 */
export function buildDietPrefill(goals: GoalProgress[] | undefined): DietPrefill {
  const calorieGoal = goals?.find((goal) => goal.type === "calories" && goal.target_value > 0);
  return {
    calorie_goal: calorieGoal ? Math.round(calorieGoal.target_value) : SUGGESTED_CALORIE_GOAL,
    protein_g: SUGGESTED_MACROS.protein,
    carbs_g: SUGGESTED_MACROS.carbs,
    fat_g: SUGGESTED_MACROS.fat,
    calorieSource: calorieGoal ? "goal" : "suggested",
  };
}

/** "1,850 kcal · 120P / 210C / 55F logged today", or null when nothing is logged. */
export function nutritionContextLine(summary: NutritionSummary | undefined): string | null {
  if (!summary) return null;
  const hasValues =
    summary.calories > 0 || summary.protein > 0 || summary.carbs > 0 || summary.fat > 0;
  if (!hasValues) return null;
  return `${formatNumber(summary.calories)} kcal · ${formatNumber(summary.protein)}P / ${formatNumber(
    summary.carbs,
  )}C / ${formatNumber(summary.fat)}F logged today`;
}

/* -------------------------------------------------------------------------- */
/* Clipboard                                                                   */
/* -------------------------------------------------------------------------- */

/**
 * Copy text with a clipboard-API fast path and a hidden-textarea fallback for
 * browsers/contexts where the async Clipboard API is unavailable or denied.
 * Returns whether the copy succeeded so callers can toast truthfully.
 */
export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (!text.trim()) return false;

  if (typeof navigator !== "undefined" && navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to the legacy path.
    }
  }

  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.left = "-9999px";
    textarea.style.top = "0";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const copied = document.execCommand("copy");
    textarea.remove();
    return copied;
  } catch {
    return false;
  }
}
