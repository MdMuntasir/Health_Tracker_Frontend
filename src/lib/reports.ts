import {
  addDays,
  addMonths,
  endOfMonth,
  format,
  isValid,
  startOfMonth,
} from "date-fns";
import {
  formatWeekRange,
  monthISO,
  parseISODate,
  startOfWeekISO,
  toISODate,
} from "@/lib/dates";
import { formatNumber } from "@/lib/dashboard";
import { planDaySummaries, PLAN_DAY_SHORT } from "@/lib/plans";
import type {
  GoalProgress,
  Metric,
  ReportSummary,
  Workout,
  WorkoutPlan,
} from "@/types/api";

/* -------------------------------------------------------------------------- */
/* Periods                                                                     */
/* -------------------------------------------------------------------------- */

export type ReportPeriod = "weekly" | "monthly";

export interface ReportRange {
  period: ReportPeriod;
  /** `YYYY-MM-DD` week start for weekly, `YYYY-MM` month for monthly. */
  anchor: string;
  start: string;
  end: string;
  /** Every local date in the range, ascending. */
  days: string[];
  /** "Week of 27 Oct – 2 Nov 2026" or "November 2026". */
  label: string;
  /** "Weekly report" / "Monthly report" — the in-page heading. */
  heading: string;
  /** "Weekly Health Report" / "Monthly Health Report" — the PDF-style title. */
  reportTitle: string;
  reflectionTitle: string;
  periodNoun: "week" | "month";
}

function normalizeMonth(value: string): string {
  if (/^\d{4}-\d{2}$/.test(value)) return value;
  const parsed = parseISODate(value);
  return isValid(parsed) ? monthISO(parsed) : monthISO();
}

function eachDateInclusive(start: string, end: string): string[] {
  const dates: string[] = [];
  let cursor = parseISODate(start);
  const last = parseISODate(end);
  if (!isValid(cursor) || !isValid(last)) return dates;

  while (cursor <= last) {
    dates.push(toISODate(cursor));
    cursor = addDays(cursor, 1);
  }
  return dates;
}

/** Build the selected range with local `YYYY-MM-DD` / `YYYY-MM` values only. */
export function createReportRange(period: ReportPeriod, anchor: string): ReportRange {
  if (period === "weekly") {
    const base = isValid(parseISODate(anchor)) ? parseISODate(anchor) : new Date();
    const start = startOfWeekISO(base);
    const end = toISODate(addDays(parseISODate(start), 6));
    return {
      period,
      anchor: start,
      start,
      end,
      days: eachDateInclusive(start, end),
      label: `Week of ${formatWeekRange(start)}`,
      heading: "Weekly report",
      reportTitle: "Weekly Health Report",
      reflectionTitle: "This week's reflection",
      periodNoun: "week",
    };
  }

  const month = normalizeMonth(anchor);
  const monthStart = parseISODate(`${month}-01`);
  const start = toISODate(startOfMonth(monthStart));
  const end = toISODate(endOfMonth(monthStart));
  return {
    period,
    anchor: month,
    start,
    end,
    days: eachDateInclusive(start, end),
    label: format(monthStart, "MMMM yyyy"),
    heading: "Monthly report",
    reportTitle: "Monthly Health Report",
    reflectionTitle: "This month's reflection",
    periodNoun: "month",
  };
}

/** Current week start / current month for the user's local clock. */
export function reportAnchorFor(period: ReportPeriod, date: Date = new Date()): string {
  return period === "weekly" ? startOfWeekISO(date) : monthISO(date);
}

/** Move by whole weeks (weekly) or whole months (monthly). */
export function shiftReportAnchor(
  period: ReportPeriod,
  anchor: string,
  offset: number,
): string {
  if (period === "weekly") {
    const base = isValid(parseISODate(anchor)) ? parseISODate(anchor) : new Date();
    return toISODate(addDays(base, offset * 7));
  }
  const month = normalizeMonth(anchor);
  return format(addMonths(parseISODate(`${month}-01`), offset), "yyyy-MM");
}

export function previousReportRange(range: ReportRange): ReportRange {
  return createReportRange(
    range.period,
    shiftReportAnchor(range.period, range.anchor, -1),
  );
}

export function reportExportParams(
  range: ReportRange,
): { period: "weekly"; week_start: string } | { period: "monthly"; month: string } {
  return range.period === "weekly"
    ? { period: "weekly", week_start: range.start }
    : { period: "monthly", month: range.anchor };
}

/* -------------------------------------------------------------------------- */
/* Summary formatting and trends                                              */
/* -------------------------------------------------------------------------- */

export type ReportValueKind = "calories" | "count" | "sleep" | "steps" | "weight";

const REPORT_DECIMALS: Record<ReportValueKind, number> = {
  calories: 0,
  count: 0,
  sleep: 1,
  steps: 0,
  weight: 1,
};

export function formatReportValue(kind: ReportValueKind, value: number): string {
  if (!Number.isFinite(value)) return "—";
  return formatNumber(value, REPORT_DECIMALS[kind]);
}

export function reportUnit(kind: ReportValueKind): string {
  switch (kind) {
    case "calories":
      return "kcal";
    case "sleep":
      return "h";
    case "steps":
      return "steps";
    case "weight":
      return "kg";
    case "count":
      return "";
  }
}

export function isReportSummaryEmpty(summary: ReportSummary): boolean {
  return (
    summary.avg_calories === 0 &&
    summary.workouts_completed === 0 &&
    summary.total_workouts === 0 &&
    summary.avg_sleep === 0 &&
    summary.avg_steps === 0 &&
    summary.avg_weight === 0
  );
}

export interface ReportTrend {
  direction: "up" | "down" | "flat";
  text: string;
  tone: "good" | "bad" | "neutral";
  percent: number;
}

/**
 * Client-side comparison against the previous period. The backend only returns
 * the requested range, so the page fetches the prior range separately. When the
 * prior value is 0 (or absent) there is no meaningful percentage — the badge is
 * hidden rather than showing an infinite change.
 */
export function computeReportTrend(
  kind: ReportValueKind,
  current: number,
  prior: number,
): ReportTrend | null {
  if (!Number.isFinite(prior) || prior <= 0 || !Number.isFinite(current)) return null;

  const change = ((current - prior) / prior) * 100;
  if (!Number.isFinite(change)) return null;

  if (Math.abs(change) < 0.05) {
    return { direction: "flat", text: "No change vs prior", tone: "neutral", percent: 0 };
  }

  const direction = change > 0 ? "up" : "down";
  const arrow = direction === "up" ? "↑" : "↓";
  const amount = formatNumber(Math.abs(change), Math.abs(change) < 10 ? 1 : 0);
  const lowerIsBetter = kind === "weight";
  const good = lowerIsBetter ? direction === "down" : direction === "up";

  return {
    direction,
    text: `${arrow} ${amount}% vs prior`,
    tone: good ? "good" : "bad",
    percent: change,
  };
}

/* -------------------------------------------------------------------------- */
/* Per-day chart series                                                        */
/* -------------------------------------------------------------------------- */

export interface CaloriePoint {
  key: string;
  label: string;
  date: string;
  calories: number;
}

interface DateTotals {
  [date: string]: number;
}

function chunkDays(days: string[], size = 7): string[][] {
  const chunks: string[][] = [];
  for (let index = 0; index < days.length; index += size) {
    chunks.push(days.slice(index, index + size));
  }
  return chunks;
}

function bucketLabel(days: string[]): string {
  if (days.length === 0) return "";
  const first = format(parseISODate(days[0]), "d");
  const last = format(parseISODate(days[days.length - 1]), "d");
  return first === last ? first : `${first}–${last}`;
}

/**
 * Weekly: one bar per local day (Mon–Sun). Monthly: one compact bar per 7-day
 * block showing the daily average, keeping the daily calorie target meaningful.
 * Zeros are kept so missing days are visible rather than hidden.
 */
export function buildCalorieSeries(
  range: ReportRange,
  totalsByDate: DateTotals,
): CaloriePoint[] {
  if (range.period === "weekly") {
    return range.days.map((date) => ({
      key: date,
      label: format(parseISODate(date), "EEE"),
      date,
      calories: Math.round(totalsByDate[date] ?? 0),
    }));
  }

  return chunkDays(range.days).map((days) => {
    const total = days.reduce((sum, date) => sum + (totalsByDate[date] ?? 0), 0);
    return {
      key: days[0],
      label: bucketLabel(days),
      date: days[0],
      calories: days.length > 0 ? Math.round(total / days.length) : 0,
    };
  });
}

export function hasCalorieData(points: CaloriePoint[]): boolean {
  return points.some((point) => point.calories > 0);
}

export interface StepsSleepPoint {
  key: string;
  label: string;
  heading: string;
  steps: number;
  sleep: number | null;
}

interface DayMetricAggregate {
  steps: number | null;
  sleep: number | null;
}

/** One value per local date: peak steps (Dashboard convention) and mean sleep. */
function aggregateMetricsByDate(metrics: Metric[]): Map<string, DayMetricAggregate> {
  const stepsByDate = new Map<string, number>();
  const sleepByDate = new Map<string, { sum: number; count: number }>();

  for (const metric of metrics) {
    if (metric.steps !== null) {
      const existing = stepsByDate.get(metric.date);
      stepsByDate.set(
        metric.date,
        existing === undefined ? metric.steps : Math.max(existing, metric.steps),
      );
    }
    if (metric.sleep_hours !== null) {
      const existing = sleepByDate.get(metric.date) ?? { sum: 0, count: 0 };
      sleepByDate.set(metric.date, {
        sum: existing.sum + metric.sleep_hours,
        count: existing.count + 1,
      });
    }
  }

  const dates = new Set<string>([...stepsByDate.keys(), ...sleepByDate.keys()]);
  const result = new Map<string, DayMetricAggregate>();
  for (const date of dates) {
    const sleepEntry = sleepByDate.get(date);
    result.set(date, {
      steps: stepsByDate.get(date) ?? null,
      sleep: sleepEntry ? sleepEntry.sum / sleepEntry.count : null,
    });
  }
  return result;
}

/**
 * Weekly: Mon–Sun daily steps and sleep. Monthly: one compact point per 7-day
 * block with average daily steps and average logged sleep, matching the
 * monthly calories card's aggregation.
 */
export function buildStepsSleepSeries(
  range: ReportRange,
  metrics: Metric[],
): StepsSleepPoint[] {
  const aggregates = aggregateMetricsByDate(metrics);

  if (range.period === "weekly") {
    return range.days.map((date) => {
      const aggregate = aggregates.get(date);
      return {
        key: date,
        label: format(parseISODate(date), "EEE"),
        heading: format(parseISODate(date), "EEE, d MMM"),
        steps: aggregate?.steps ?? 0,
        sleep: aggregate?.sleep ?? null,
      };
    });
  }

  return chunkDays(range.days).map((days) => {
    const stepValues = days.map((date) => aggregates.get(date)?.steps ?? 0);
    const sleepValues = days
      .map((date) => aggregates.get(date)?.sleep ?? null)
      .filter((value): value is number => value !== null);

    return {
      key: days[0],
      label: bucketLabel(days),
      heading: `Days ${bucketLabel(days)}`,
      steps:
        days.length > 0
          ? Math.round(stepValues.reduce((sum, value) => sum + value, 0) / days.length)
          : 0,
      sleep:
        sleepValues.length > 0
          ? sleepValues.reduce((sum, value) => sum + value, 0) / sleepValues.length
          : null,
    };
  });
}

export function hasStepsSleepData(points: StepsSleepPoint[]): boolean {
  return points.some((point) => point.steps > 0 || (point.sleep ?? 0) > 0);
}

/* -------------------------------------------------------------------------- */
/* Workout completion (plan vs. actual, computed client-side)                  */
/* -------------------------------------------------------------------------- */

export interface CompletionDay {
  date: string;
  day: string;
  short: string;
  planned: boolean;
  workoutLogged: boolean;
}

export interface WorkoutCompletion {
  period: "weekly" | "monthly";
  pct: number;
  completed: number;
  planned: number;
  planNames: string[];
  days: CompletionDay[];
}

function comparePlanNames(a: WorkoutPlan, b: WorkoutPlan): number {
  return a.name.localeCompare(b.name, undefined, { sensitivity: "base" });
}

/**
 * A plan covers a week when its `week_start` is that Monday. A plan without a
 * week start is treated as a recurring weekly template and used as a fallback,
 * because the backend stores no explicit recurring-plan flag.
 */
export function selectCoveringPlan(
  plans: WorkoutPlan[],
  weekStart: string,
): WorkoutPlan | null {
  const exact = plans
    .filter((plan) => plan.week_start?.trim() === weekStart)
    .sort(comparePlanNames);
  if (exact.length > 0) return exact[0];

  const generic = plans
    .filter((plan) => !plan.week_start || plan.week_start.trim() === "")
    .sort(comparePlanNames);
  return generic[0] ?? null;
}

function planWeekDays(plan: WorkoutPlan, weekStart: string): CompletionDay[] {
  const start = parseISODate(weekStart);
  return planDaySummaries(plan).map((summary, index) => ({
    date: toISODate(addDays(start, index)),
    day: summary.day,
    short: summary.short ?? PLAN_DAY_SHORT[summary.day],
    planned: summary.count > 0,
    workoutLogged: false,
  }));
}

function weeksOverlappingMonth(month: string): string[] {
  const monthStart = parseISODate(`${month}-01`);
  if (!isValid(monthStart)) return [];
  const monthEnd = endOfMonth(monthStart);
  const weeks: string[] = [];
  let cursor = parseISODate(startOfWeekISO(monthStart));

  while (cursor <= monthEnd) {
    weeks.push(toISODate(cursor));
    cursor = addDays(cursor, 7);
  }
  return weeks;
}

function workoutsInRange(workouts: Workout[], start: string, end: string): Set<string> {
  return new Set(
    workouts
      .filter((workout) => workout.date >= start && workout.date <= end)
      .map((workout) => workout.date),
  );
}

/**
 * Weekly: the selected week's covering plan vs. logged workouts.
 * Monthly: every ISO week that overlaps the month, using that week's covering
 * plan, with planned days clipped to the month.
 *
 * Returns `null` when no plan covers the period, which hides the card entirely.
 */
export function getWorkoutCompletion(
  range: ReportRange,
  plans: WorkoutPlan[],
  workouts: Workout[],
): WorkoutCompletion | null {
  const workoutDates = workoutsInRange(workouts, range.start, range.end);

  if (range.period === "weekly") {
    const plan = selectCoveringPlan(plans, range.start);
    if (!plan) return null;

    const days = planWeekDays(plan, range.start).map((day) => ({
      ...day,
      workoutLogged: workoutDates.has(day.date),
    }));
    const plannedDays = days.filter((day) => day.planned);
    const completed = plannedDays.filter((day) => day.workoutLogged).length;

    return {
      period: "weekly",
      pct: plannedDays.length > 0 ? Math.round((completed / plannedDays.length) * 100) : 0,
      completed,
      planned: plannedDays.length,
      planNames: [plan.name],
      days,
    };
  }

  const plannedDates = new Map<string, string>();
  const planNames = new Set<string>();
  for (const weekStart of weeksOverlappingMonth(range.anchor)) {
    const plan = selectCoveringPlan(plans, weekStart);
    if (!plan) continue;
    planNames.add(plan.name);
    for (const day of planWeekDays(plan, weekStart)) {
      if (day.planned && day.date.startsWith(range.anchor)) {
        plannedDates.set(day.date, plan.name);
      }
    }
  }

  if (planNames.size === 0) return null;

  const completed = Array.from(plannedDates.keys()).filter((date) =>
    workoutDates.has(date),
  ).length;

  return {
    period: "monthly",
    pct: plannedDates.size > 0 ? Math.round((completed / plannedDates.size) * 100) : 0,
    completed,
    planned: plannedDates.size,
    planNames: Array.from(planNames).sort((a, b) => a.localeCompare(b)),
    days: [],
  };
}

export function formatPlanNames(names: string[]): string {
  if (names.length === 0) return "No plan";
  if (names.length === 1) return names[0];
  return `${names[0]} + ${names.length - 1} more`;
}

export function completionTone(pct: number): "green" | "orange" | "red" {
  if (pct >= 80) return "green";
  if (pct >= 50) return "orange";
  return "red";
}

/* -------------------------------------------------------------------------- */
/* Preview reflection                                                         */
/* -------------------------------------------------------------------------- */

export function buildReportReflection(
  summary: ReportSummary,
  completion: WorkoutCompletion | null,
  empty: boolean,
): string {
  if (empty) {
    return "Log a few meals, workouts and metrics and this space will summarise what changed.";
  }

  const sentences: string[] = [];

  if (completion && completion.planned > 0) {
    sentences.push(
      `You completed ${completion.completed} of ${completion.planned} planned sessions.`,
    );
  } else if (summary.workouts_completed > 0) {
    const count = summary.workouts_completed;
    sentences.push(`You logged ${formatReportValue("count", count)} workout${count === 1 ? "" : "s"}.`);
  }

  if (summary.avg_calories > 0) {
    sentences.push(
      `Calories averaged ${formatReportValue("calories", summary.avg_calories)} kcal per logged entry.`,
    );
  }

  if (summary.avg_steps > 0) {
    sentences.push(`Daily steps averaged ${formatReportValue("steps", summary.avg_steps)}.`);
  }

  if (summary.avg_sleep > 0) {
    sentences.push(
      `Sleep averaged ${formatReportValue("sleep", summary.avg_sleep)} h across your entries.`,
    );
  }

  if (summary.avg_weight > 0) {
    sentences.push(`Average weight was ${formatReportValue("weight", summary.avg_weight)} kg.`);
  }

  if (sentences.length === 0) {
    return "Your logged entries are too sparse to draw a trend yet — keep adding a little each day.";
  }

  return sentences.slice(0, 3).join(" ");
}

/* -------------------------------------------------------------------------- */
/* Calorie goal                                                               */
/* -------------------------------------------------------------------------- */

export function calorieGoalTarget(goals: GoalProgress[] | undefined): {
  target: number;
  suggested: boolean;
} {
  const goal = goals?.find((item) => item.type === "calories");
  if (goal && Number.isFinite(goal.target_value) && goal.target_value > 0) {
    return { target: goal.target_value, suggested: false };
  }
  return { target: 2200, suggested: true };
}
