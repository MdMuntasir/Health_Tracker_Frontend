import {
  compareDesc,
  endOfMonth,
  endOfWeek,
  isWithinInterval,
  parseISO,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { formatDate } from "@/lib/dates";
import type { ExerciseLibraryItem, Workout } from "@/types/api";

export type WorkoutPeriod = "week" | "month";

export const WORKOUT_PERIOD_LABELS: Record<WorkoutPeriod, string> = {
  week: "This week",
  month: "This month",
};

export type WorkoutCategory = "strength" | "core" | "cardio" | "other";

/** Sort workout logs newest first (the API returns them unsorted). */
export function sortWorkoutsDesc(workouts: Workout[]): Workout[] {
  return [...workouts].sort((a, b) => compareDesc(parseISO(a.date), parseISO(b.date)));
}

/** Keep only logs inside the current calendar week (Mon–Sun) or month. */
export function filterWorkoutsByPeriod(
  workouts: Workout[],
  period: WorkoutPeriod,
  today: Date = new Date(),
): Workout[] {
  const start =
    period === "week" ? startOfWeek(today, { weekStartsOn: 1 }) : startOfMonth(today);
  const end = period === "week" ? endOfWeek(today, { weekStartsOn: 1 }) : endOfMonth(today);

  return sortWorkoutsDesc(
    workouts.filter((workout) => {
      const date = parseISO(workout.date);
      if (Number.isNaN(date.getTime())) return false;
      return isWithinInterval(date, { start, end });
    }),
  );
}

function normalizeName(value: string): string {
  return value.trim().toLowerCase();
}

/**
 * The workout log has no category or body-part field (see Appendix E). Infer a
 * colour from the first exercise name when it exists in the cached library;
 * otherwise fall back to a neutral tile. Never display the inferred category as
 * text — it only tints the icon.
 */
export function inferWorkoutCategory(
  workout: Workout,
  library: ExerciseLibraryItem[] | undefined,
): WorkoutCategory {
  const firstName = workout.exercises[0]?.name;
  if (!firstName || !library || library.length === 0) return "other";

  const match = library.find((item) => normalizeName(item.name) === normalizeName(firstName));
  if (match?.category === "strength" || match?.category === "core" || match?.category === "cardio") {
    return match.category;
  }
  return "other";
}

/** `Tue, 4 Nov` — the bold title on each history card. */
export function formatWorkoutDate(date: string): string {
  return formatDate(date, "EEE, d MMM");
}

/** Exact Appendix E meta line: `{n} exercises · {first exercise name}`. */
export function workoutMeta(workout: Workout): string {
  const count = workout.exercises.length;
  const countLabel = `${count} ${count === 1 ? "exercise" : "exercises"}`;
  const firstName = workout.exercises[0]?.name?.trim();
  return firstName ? `${countLabel} · ${firstName}` : countLabel;
}

/** “{n} exercises” pill used by the drawer header and delete confirmation. */
export function exerciseCountLabel(count: number): string {
  return `${count} ${count === 1 ? "exercise" : "exercises"}`;
}

export function formatWorkoutCount(value: number): string {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(
    Number.isFinite(value) ? value : 0,
  );
}
