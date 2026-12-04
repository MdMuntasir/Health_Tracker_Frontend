import { clampPercent, formatNumber, formatGoalNumber, goalUnit } from "@/lib/dashboard";
import type { GoalProgress, GoalType } from "@/types/api";

/** Cards are shown in the reference's Weight → Calories → Workouts → Steps order. */
export const GOAL_TYPE_ORDER: GoalType[] = ["weight", "calories", "workouts", "steps"];

export interface GoalTypeMeta {
  label: string;
  title: string;
  description: string;
  unit: string;
  /** Hint shown inside the empty target input. */
  placeholder: string;
  /** Calories/workouts/steps are whole numbers; weight accepts decimals. */
  integer: boolean;
}

export const GOAL_TYPE_META: Record<GoalType, GoalTypeMeta> = {
  weight: {
    label: "Weight",
    title: "Weight goal",
    description: "Reach your goal weight",
    unit: "kg",
    placeholder: "68",
    integer: false,
  },
  calories: {
    label: "Calories",
    title: "Calories goal",
    description: "Compared with your logged total",
    unit: "kcal",
    placeholder: "2,200",
    integer: true,
  },
  workouts: {
    label: "Workouts",
    title: "Workouts goal",
    description: "Your logged sessions, all time",
    unit: "sessions",
    placeholder: "5",
    integer: true,
  },
  steps: {
    label: "Steps",
    title: "Steps goal",
    description: "A little more each day",
    unit: "steps",
    placeholder: "10,000",
    integer: true,
  },
};

export function sortGoals(goals: GoalProgress[]): GoalProgress[] {
  return [...goals].sort((a, b) => {
    const aIndex = GOAL_TYPE_ORDER.indexOf(a.type);
    const bIndex = GOAL_TYPE_ORDER.indexOf(b.type);
    return aIndex - bIndex;
  });
}

/**
 * The percentage suggested by the backend: `current_value / target_value * 100`.
 * Returns null when the backend could not compute a current value or the target
 * is unusable, so the UI can render a neutral dash instead of NaN/Infinity.
 */
export function goalPercent(goal: GoalProgress): number | null {
  if (
    goal.current_value === null ||
    !Number.isFinite(goal.current_value) ||
    !Number.isFinite(goal.target_value) ||
    goal.target_value <= 0
  ) {
    return null;
  }
  return (goal.current_value / goal.target_value) * 100;
}

/** Width for the progress bar — the raw percentage is clamped to 0–100. */
export function goalVisualPercent(goal: GoalProgress): number {
  const percent = goalPercent(goal);
  return percent === null ? 0 : clampPercent(percent);
}

/**
 * A weight goal is reached when the latest weight is at or below the target
 * (the usual weight-loss direction); every other goal is reached at or above
 * its target. This is why the reference can show a weight card above 100% of
 * its target while only counting the step goal as "reached".
 */
export function isGoalReached(goal: GoalProgress): boolean {
  if (goal.current_value === null || goal.target_value <= 0) return false;
  return goal.type === "weight"
    ? goal.current_value <= goal.target_value
    : goal.current_value >= goal.target_value;
}

export function countGoalStatus(goals: GoalProgress[]): { active: number; reached: number } {
  let reached = 0;
  for (const goal of goals) {
    if (isGoalReached(goal)) reached += 1;
  }
  return { active: goals.length - reached, reached };
}

export function formatGoalPercent(goal: GoalProgress): string {
  const percent = goalPercent(goal);
  return percent === null ? "—" : `${formatNumber(Math.round(percent))}%`;
}

/** "{current} / {target} {unit}" content, with a dash when current is absent. */
export function goalHeroValues(goal: GoalProgress): { current: string; target: string; unit: string } {
  return {
    current: goal.current_value === null ? "—" : formatGoalNumber(goal.type, goal.current_value),
    target: formatGoalNumber(goal.type, goal.target_value),
    unit: goalUnit(goal.type),
  };
}

/**
 * The reference's footer hint: "Still 4.4 kg to go", "Keep it going" at the
 * goal, or a neutral note when the backend has no current value yet.
 */
export function goalCaption(goal: GoalProgress): string {
  if (goal.current_value === null) return "No entry logged yet.";
  if (isGoalReached(goal)) return "Keep it going";
  const remaining = Math.abs(goal.target_value - goal.current_value);
  return `Still ${formatGoalNumber(goal.type, remaining)} ${goalUnit(goal.type)} to go`;
}

/** Plain input value — `68.0` becomes `"68"`, decimals are preserved. */
export function goalInputValue(value: number): string {
  return Number.isFinite(value) ? String(value) : "";
}
