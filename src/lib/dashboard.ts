import { format, isValid, parseISO, subDays } from "date-fns";
import { toISODate } from "@/lib/dates";
import type {
  GoalProgress,
  GoalType,
  Metric,
  NutritionEntry,
  NutritionSummary,
  Workout,
} from "@/types/api";

/** Suggested goals used when the backend has no matching goal type (D13). */
export const SUGGESTED_CALORIE_GOAL = 2200;
export const SUGGESTED_WATER_GOAL_ML = 3000;
export const SUGGESTED_MACROS = { protein: 120, carbs: 250, fat: 65 } as const;

export interface WeightPoint {
  date: string;
  weight: number;
}

export interface StepPoint {
  date: string;
  label: string;
  steps: number;
}

export interface CalorieGoalInfo {
  target: number;
  suggested: boolean;
}

/** US-style thousands separators, with optional fixed decimals. */
export function formatNumber(value: number, maximumFractionDigits = 0): string {
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits,
    minimumFractionDigits: 0,
  }).format(Number.isFinite(value) ? value : 0);
}

export function getGreeting(date: Date = new Date()): string {
  const hour = date.getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function getFirstName(name: string | null | undefined): string {
  const first = (name ?? "").trim().split(/\s+/)[0];
  return first || "there";
}

export function findGoal(
  progress: GoalProgress[] | undefined,
  type: GoalType,
): GoalProgress | undefined {
  return progress?.find((goal) => goal.type === type);
}

export function getCalorieGoal(progress: GoalProgress[] | undefined): CalorieGoalInfo {
  const goal = findGoal(progress, "calories");
  if (goal && goal.target_value > 0) {
    return { target: goal.target_value, suggested: false };
  }
  return { target: SUGGESTED_CALORIE_GOAL, suggested: true };
}

export function percentOf(used: number, target: number): number {
  if (!Number.isFinite(target) || target <= 0) return 0;
  return (used / target) * 100;
}

export function clampPercent(value: number): number {
  return Math.max(0, Math.min(100, value));
}

/** Rounded, clamped percentage used inside rings/bars and their labels. */
export function displayPercent(used: number, target: number): number {
  return Math.round(clampPercent(percentOf(used, target)));
}

export function goalLabel(type: GoalType): string {
  switch (type) {
    case "weight":
      return "Weight";
    case "calories":
      return "Calories";
    case "workouts":
      return "Workouts";
    case "steps":
      return "Steps";
  }
}

export function goalUnit(type: GoalType): string {
  switch (type) {
    case "weight":
      return "kg";
    case "calories":
      return "kcal";
    case "workouts":
      return "sessions";
    case "steps":
      return "steps";
  }
}

export function formatGoalNumber(type: GoalType, value: number): string {
  return formatNumber(value, type === "weight" ? 1 : 0);
}

export function goalPercent(current: number | null, target: number): number | null {
  if (current === null) return null;
  return displayPercent(current, target);
}

/**
 * Weight entries from the last `days` days (inclusive of today), ascending by
 * date. Duplicate dates keep the latest value found in the response.
 */
export function getWeightTrend(metrics: Metric[] | undefined, today: Date, days = 30): WeightPoint[] {
  if (!metrics) return [];
  const start = toISODate(subDays(today, days - 1));
  const end = toISODate(today);
  const byDate = new Map<string, number>();

  for (const metric of metrics) {
    if (metric.weight_kg === null) continue;
    if (metric.date < start || metric.date > end) continue;
    byDate.set(metric.date, metric.weight_kg);
  }

  return Array.from(byDate.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, weight]) => ({ date, weight }));
}

/** Change across the charted window (latest minus earliest). */
export function getWeightTrendDelta(points: WeightPoint[]): number | null {
  if (points.length < 2) return null;
  return points[points.length - 1].weight - points[0].weight;
}

/**
 * Change since the previous weight entry (latest minus previous). This is a
 * short-term signal for the Weight stat card; the trend card uses the window.
 */
export function getWeightStatDelta(metrics: Metric[] | undefined): number | null {
  if (!metrics) return null;
  const byDate = new Map<string, number>();
  for (const metric of metrics) {
    if (metric.weight_kg !== null) byDate.set(metric.date, metric.weight_kg);
  }
  const sorted = Array.from(byDate.entries()).sort(([a], [b]) => b.localeCompare(a));
  if (sorted.length < 2) return null;
  return sorted[0][1] - sorted[1][1];
}

export type TrendTone = "good" | "bad" | "neutral";

/**
 * Green when the change moves toward the weight goal (or downward when no goal
 * exists); red when it moves away.
 */
export function weightChangeTone(
  delta: number | null,
  currentWeight: number | null,
  goalTarget: number | null,
): TrendTone {
  if (delta === null || Math.abs(delta) < 0.05) return "neutral";
  if (goalTarget !== null && currentWeight !== null) {
    const neededDirection = Math.sign(goalTarget - currentWeight);
    if (neededDirection === 0) return "neutral";
    return Math.sign(delta) === neededDirection ? "good" : "bad";
  }
  return delta < 0 ? "good" : "bad";
}

export function formatWeightDelta(delta: number): string {
  if (Math.abs(delta) < 0.05) return "0 kg";
  const sign = delta < 0 ? "-" : "+";
  return `${sign}${Math.abs(delta).toFixed(1)} kg`;
}

/**
 * Seven local days ending today, zero-filled for missing entries. If a date has
 * more than one metric, the largest step count is treated as the day's total.
 */
export function getLastSevenDaysSteps(metrics: Metric[] | undefined, today: Date): StepPoint[] {
  const byDate = new Map<string, number>();
  if (metrics) {
    for (const metric of metrics) {
      if (metric.steps === null) continue;
      const existing = byDate.get(metric.date);
      byDate.set(metric.date, existing === undefined ? metric.steps : Math.max(existing, metric.steps));
    }
  }

  return Array.from({ length: 7 }, (_, index) => {
    const date = subDays(today, 6 - index);
    const iso = toISODate(date);
    return {
      date: iso,
      label: format(date, "EEE"),
      steps: byDate.get(iso) ?? 0,
    };
  });
}

export function hasStepData(points: StepPoint[]): boolean {
  return points.some((point) => point.steps > 0);
}

export function getAverageSteps(points: StepPoint[]): number {
  if (points.length === 0) return 0;
  return Math.round(points.reduce((total, point) => total + point.steps, 0) / points.length);
}

/** Local "10:30 AM" label from a stored reminder timestamp; null when absent. */
export function reminderTimeLabel(remindAt: string | null): string | null {
  if (!remindAt) return null;
  const date = parseISO(remindAt);
  return isValid(date) ? format(date, "h:mm a") : null;
}

export function reminderTypeLabel(type: string): string {
  const normalized = type.trim().replace(/[_-]+/g, " ");
  if (!normalized) return "Reminder";
  return normalized.charAt(0).toUpperCase() + normalized.slice(1);
}

export function sortRemindersByTime<T extends { remind_at: string | null }>(reminders: T[]): T[] {
  return [...reminders].sort((a, b) => (a.remind_at ?? "").localeCompare(b.remind_at ?? ""));
}

export function hasTrackedToday(
  summary: NutritionSummary | undefined,
  entries: NutritionEntry[] | undefined,
  workouts: Workout[] | undefined,
  todayISO: string,
): boolean {
  if (entries && entries.length > 0) return true;
  if (workouts?.some((workout) => workout.date === todayISO)) return true;
  return Boolean(summary && (summary.calories > 0 || summary.water_ml > 0 || summary.protein > 0));
}

/** The most recent metric entry, preferring the latest API value but falling back to the list. */
export function getLatestMetric(
  latest: Metric | null | undefined,
  metrics: Metric[] | undefined,
): Metric | null {
  if (latest) return latest;
  if (!metrics || metrics.length === 0) return null;
  return [...metrics].sort((a, b) => b.date.localeCompare(a.date))[0];
}
