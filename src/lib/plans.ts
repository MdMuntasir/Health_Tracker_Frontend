import { formatDate } from "@/lib/dates";
import type { ExerciseInput, WorkoutPlan, WorkoutPlanPayload } from "@/types/api";

/* -------------------------------------------------------------------------- */
/* Week structure                                                              */
/* -------------------------------------------------------------------------- */

export const PLAN_DAY_NAMES = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

export type PlanDayName = (typeof PLAN_DAY_NAMES)[number];

export const PLAN_DAY_SHORT: Record<PlanDayName, string> = {
  Monday: "Mon",
  Tuesday: "Tue",
  Wednesday: "Wed",
  Thursday: "Thu",
  Friday: "Fri",
  Saturday: "Sat",
  Sunday: "Sun",
};

/** Match the full name we store, and tolerate the three-letter form from older data. */
function matchPlanDay(value: string): PlanDayName | null {
  const normalized = value.trim().toLowerCase();
  if (!normalized) return null;
  const exact = PLAN_DAY_NAMES.find((day) => day.toLowerCase() === normalized);
  if (exact) return exact;
  return PLAN_DAY_NAMES.find((day) => PLAN_DAY_SHORT[day].toLowerCase() === normalized) ?? null;
}

/* -------------------------------------------------------------------------- */
/* Draft model                                                                 */
/* -------------------------------------------------------------------------- */

export interface DraftExercise {
  id: string;
  name: string;
  sets: number;
  reps: number;
  /** Kept as a string so the input can be blank (optional weight). */
  weight: string;
}

export interface DraftDay {
  day_of_week: PlanDayName;
  exercises: DraftExercise[];
}

export interface PlanDraft {
  name: string;
  week_start: string;
  days: DraftDay[];
}

let draftExerciseSequence = 0;

export function createDraftExercise(exercise: {
  name: string;
  sets: number;
  reps: number;
  weight?: number | null;
}): DraftExercise {
  draftExerciseSequence += 1;
  return {
    id: `draft-exercise-${draftExerciseSequence}`,
    name: exercise.name,
    sets: exercise.sets,
    reps: exercise.reps,
    weight: exercise.weight === null || exercise.weight === undefined ? "" : String(exercise.weight),
  };
}

export function createEmptyDraft(): PlanDraft {
  return {
    name: "",
    week_start: "",
    days: PLAN_DAY_NAMES.map((day) => ({ day_of_week: day, exercises: [] })),
  };
}

/** Build a seven-column editable draft from a saved plan. */
export function draftFromPlan(plan: WorkoutPlan | null): PlanDraft {
  const draft = createEmptyDraft();
  if (!plan) return draft;

  draft.name = plan.name;
  draft.week_start = plan.week_start ?? "";

  for (const planDay of plan.days) {
    const dayName = matchPlanDay(planDay.day_of_week);
    if (!dayName) continue;
    const draftDay = draft.days.find((day) => day.day_of_week === dayName);
    if (!draftDay) continue;
    draftDay.exercises.push(...planDay.exercises.map((exercise) => createDraftExercise(exercise)));
  }

  return draft;
}

export function draftExerciseTotal(draft: PlanDraft): number {
  return draft.days.reduce((total, day) => total + day.exercises.length, 0);
}

export function draftTrainingDayCount(draft: PlanDraft): number {
  return draft.days.filter((day) => day.exercises.length > 0).length;
}

function toExerciseInput(exercise: DraftExercise): ExerciseInput {
  const numericWeight = exercise.weight.trim() === "" ? null : Number(exercise.weight);
  return {
    name: exercise.name.trim(),
    sets: exercise.sets,
    reps: exercise.reps,
    // Optional weight is omitted entirely — never sent as null or 0.
    ...(numericWeight !== null && Number.isFinite(numericWeight) && numericWeight > 0
      ? { weight: numericWeight }
      : {}),
  };
}

/**
 * Build the API payload. Only days with at least one exercise are stored, so
 * `days.length` keeps its natural meaning ("training days") for every consumer.
 * An intentionally blank week-start is omitted on create; on edit an explicit
 * empty string clears a previously saved value.
 */
export function draftToPayload(
  draft: PlanDraft,
  options: { clearWeekStart?: boolean } = {},
): WorkoutPlanPayload {
  const days = draft.days
    .filter((day) => day.exercises.length > 0)
    .map((day) => ({
      day_of_week: day.day_of_week,
      exercises: day.exercises.map(toExerciseInput),
    }));

  const payload: WorkoutPlanPayload = {
    name: draft.name.trim(),
    days,
  };

  if (draft.week_start) {
    payload.week_start = draft.week_start;
  } else if (options.clearWeekStart) {
    payload.week_start = "";
  }

  return payload;
}

/* -------------------------------------------------------------------------- */
/* Saved plan display                                                          */
/* -------------------------------------------------------------------------- */

export interface PlanDaySummary {
  day: PlanDayName;
  short: string;
  count: number;
}

/** Seven ordered entries with the exercise count for each day (duplicates merged). */
export function planDaySummaries(plan: WorkoutPlan): PlanDaySummary[] {
  const counts = new Map<PlanDayName, number>();
  for (const planDay of plan.days) {
    const dayName = matchPlanDay(planDay.day_of_week);
    if (!dayName) continue;
    counts.set(dayName, (counts.get(dayName) ?? 0) + planDay.exercises.length);
  }
  return PLAN_DAY_NAMES.map((day) => ({
    day,
    short: PLAN_DAY_SHORT[day],
    count: counts.get(day) ?? 0,
  }));
}

export function planTrainingDayCount(plan: WorkoutPlan): number {
  return planDaySummaries(plan).filter((day) => day.count > 0).length;
}

export function planExerciseTotal(plan: WorkoutPlan): number {
  return planDaySummaries(plan).reduce((total, day) => total + day.count, 0);
}

export function planMeta(plan: WorkoutPlan): string {
  const days = planTrainingDayCount(plan);
  const exercises = planExerciseTotal(plan);
  return `${days} ${days === 1 ? "day" : "days"} · ${exercises} ${
    exercises === 1 ? "exercise" : "exercises"
  }`;
}

/** "Starts Mon, 3 Nov" or "No week start set" — the card's muted second line. */
export function planStartsLabel(plan: WorkoutPlan): string {
  const weekStart = plan.week_start?.trim();
  if (!weekStart) return "No week start set";
  const formatted = formatDate(weekStart, "EEE, d MMM");
  return formatted === "—" ? "No week start set" : `Starts ${formatted}`;
}

export function dayStripLabel(plan: WorkoutPlan): string {
  return planDaySummaries(plan)
    .map((day) =>
      `${day.day}: ${day.count === 0 ? "rest" : `${day.count} ${day.count === 1 ? "exercise" : "exercises"}`}`,
    )
    .join(", ");
}

/** Effective saved-plan order: week_start ascending, plans without one last, then name. */
export function sortPlans(plans: WorkoutPlan[]): WorkoutPlan[] {
  return [...plans].sort((a, b) => {
    const aStart = a.week_start?.trim() ?? "";
    const bStart = b.week_start?.trim() ?? "";
    if (aStart && bStart) {
      const byStart = aStart.localeCompare(bStart);
      if (byStart !== 0) return byStart;
    } else if (aStart) {
      return -1;
    } else if (bStart) {
      return 1;
    }
    return a.name.localeCompare(b.name, undefined, { sensitivity: "base" });
  });
}

/** Short relative label for the post-save indicator, e.g. "2 min ago". */
export function formatRelativeSaved(value: Date, now: Date = new Date()): string {
  const seconds = Math.max(0, Math.round((now.getTime() - value.getTime()) / 1000));
  if (seconds < 45) return "just now";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} ${hours === 1 ? "hr" : "hrs"} ago`;
  const days = Math.round(hours / 24);
  return `${days} ${days === 1 ? "day" : "days"} ago`;
}
