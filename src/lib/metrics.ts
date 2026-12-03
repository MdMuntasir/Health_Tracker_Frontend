import { subDays } from "date-fns";
import { formatDate, parseISODate, toISODate } from "@/lib/dates";
import { formatNumber } from "@/lib/dashboard";
import type { Metric, MetricPayload, SleepQuality } from "@/types/api";

/* -------------------------------------------------------------------------- */
/* Tabs, ranges and labels                                                     */
/* -------------------------------------------------------------------------- */

export type MetricRange = "7d" | "30d";
export type MetricTab = "weight" | "bmi" | "sleep" | "steps";

export interface MetricTabConfig {
  value: MetricTab;
  label: string;
  unit: string;
  decimals: number;
}

export const METRIC_TABS: MetricTabConfig[] = [
  { value: "weight", label: "Weight", unit: "kg", decimals: 1 },
  { value: "bmi", label: "BMI", unit: "", decimals: 1 },
  { value: "sleep", label: "Sleep", unit: "h", decimals: 1 },
  { value: "steps", label: "Steps", unit: "steps", decimals: 0 },
];

export const METRIC_RANGES: Array<{ value: MetricRange; label: string; days: number }> = [
  { value: "7d", label: "7D", days: 7 },
  { value: "30d", label: "30D", days: 30 },
];

export const SLEEP_QUALITY_OPTIONS: Array<{ value: SleepQuality; label: string }> = [
  { value: "poor", label: "Poor" },
  { value: "fair", label: "Fair" },
  { value: "good", label: "Good" },
  { value: "excellent", label: "Excellent" },
];

export function metricTabConfig(tab: MetricTab): MetricTabConfig {
  return METRIC_TABS.find((item) => item.value === tab) ?? METRIC_TABS[0];
}

export function rangeDays(range: MetricRange): number {
  return range === "7d" ? 7 : 30;
}

export function rangeLabel(range: MetricRange): string {
  return range === "7d" ? "7 days" : "30 days";
}

/* -------------------------------------------------------------------------- */
/* Formatting                                                                  */
/* -------------------------------------------------------------------------- */

/** Neutral dash for cells the API has no value for. */
export const METRIC_EMPTY = "—";

export function formatMetricValue(
  value: number | null | undefined,
  maximumFractionDigits = 1,
): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return METRIC_EMPTY;
  return formatNumber(value, maximumFractionDigits);
}

export function formatMetricEntryDate(date: string | null | undefined): string {
  if (!date) return METRIC_EMPTY;
  return formatDate(date, "d MMM");
}

export function formatMetricHistoryDate(date: string | null | undefined): string {
  if (!date) return METRIC_EMPTY;
  return formatDate(date, "d MMM yyyy");
}

export function formatMetricDeleteDate(date: string | null | undefined): string {
  if (!date) return METRIC_EMPTY;
  return formatDate(date, "EEE, d MMM");
}

export function formatLatestEntryCaption(date: string | null | undefined): string {
  return date ? `Latest entry: ${formatMetricEntryDate(date)}` : "No entries yet";
}

/* -------------------------------------------------------------------------- */
/* Sorting and latest values                                                   */
/* -------------------------------------------------------------------------- */

export function sortMetricsDesc(metrics: Metric[]): Metric[] {
  return [...metrics].sort(
    (a, b) => b.date.localeCompare(a.date) || b.metric_id.localeCompare(a.metric_id),
  );
}

export function latestMetricFromList(metrics: Metric[] | undefined): Metric | null {
  if (!metrics || metrics.length === 0) return null;
  return sortMetricsDesc(metrics)[0];
}

/** Window end: the newest metric date, falling back to local today. */
export function getMetricReferenceDate(
  latest: Metric | null | undefined,
  metrics: Metric[] | undefined,
  today: string,
): string {
  if (latest?.date) return latest.date;
  const fromList = latestMetricFromList(metrics);
  return fromList?.date ?? today;
}

/* -------------------------------------------------------------------------- */
/* Trend points and deltas                                                     */
/* -------------------------------------------------------------------------- */

export interface MetricPoint {
  date: string;
  value: number;
}

function valueForTab(metric: Metric, tab: MetricTab): number | null {
  switch (tab) {
    case "weight":
      return metric.weight_kg;
    case "bmi":
      return metric.bmi;
    case "sleep":
      return metric.sleep_hours;
    case "steps":
      return metric.steps;
  }
}

/**
 * Values for the selected metric in the last `rangeDays` calendar days, ending
 * on `endDate`, ascending by date. Dates are plain `YYYY-MM-DD`, so string
 * comparisons are safe and no UTC math is involved.
 */
export function getMetricTrendPoints(
  metrics: Metric[] | undefined,
  tab: MetricTab,
  range: MetricRange,
  endDate: string,
): MetricPoint[] {
  if (!metrics || metrics.length === 0) return [];

  const end = parseISODate(endDate);
  const start = toISODate(subDays(end, rangeDays(range) - 1));
  const byDate = new Map<string, number>();

  for (const metric of metrics) {
    const value = valueForTab(metric, tab);
    if (value === null) continue;
    if (metric.date < start || metric.date > endDate) continue;
    byDate.set(metric.date, value);
  }

  return Array.from(byDate.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, value]) => ({ date, value }));
}

export interface MetricTrendSummary {
  latest: number | null;
  first: number | null;
  delta: number | null;
  tone: "good" | "bad" | "neutral";
}

export function summarizeMetricTrend(
  points: MetricPoint[],
  tab: MetricTab,
): MetricTrendSummary {
  if (points.length === 0) {
    return { latest: null, first: null, delta: null, tone: "neutral" };
  }

  const latest = points[points.length - 1].value;
  const first = points[0].value;
  const delta = points.length > 1 ? latest - first : null;

  return { latest, first, delta, tone: deltaTone(tab, delta) };
}

export function deltaTone(tab: MetricTab, delta: number | null): "good" | "bad" | "neutral" {
  if (delta === null || Math.abs(delta) < 0.005) return "neutral";
  const lowerIsBetter = tab === "weight" || tab === "bmi";
  if (delta < 0) return lowerIsBetter ? "good" : "bad";
  return lowerIsBetter ? "bad" : "good";
}

export function formatMetricDelta(
  tab: MetricTab,
  delta: number | null,
  range: MetricRange,
): string {
  const window = rangeLabel(range);
  if (delta === null || Math.abs(delta) < 0.005) {
    return `No change from ${window} ago`;
  }

  const config = metricTabConfig(tab);
  const arrow = delta < 0 ? "↓" : "↑";
  const amount = formatNumber(Math.abs(delta), config.decimals);
  const unit = config.unit ? ` ${config.unit}` : "";
  return `${arrow} ${amount}${unit} from ${window} ago`;
}

export function formatTrendHero(tab: MetricTab, value: number | null): string {
  return formatMetricValue(value, metricTabConfig(tab).decimals);
}

/* -------------------------------------------------------------------------- */
/* Weight "this month" delta                                                   */
/* -------------------------------------------------------------------------- */

/**
 * Change since the first weight entry in the latest entry's calendar month.
 * Returns `null` when there is no earlier weight in that month.
 */
export function getMonthWeightDelta(metrics: Metric[] | undefined, latest: Metric | null): number | null {
  if (!latest || latest.weight_kg === null) return null;
  const month = latest.date.slice(0, 7);
  const weights = (metrics ?? [])
    .filter((metric) => metric.weight_kg !== null && metric.date.startsWith(month))
    .sort((a, b) => a.date.localeCompare(b.date));

  if (weights.length < 2) return null;
  const first = weights[0].weight_kg;
  return first === null ? null : latest.weight_kg - first;
}

/** `↓ 0.6 kg this month` — used on the Weight latest card. */
export function formatMonthWeightDelta(delta: number | null): string {
  if (delta === null) return METRIC_EMPTY;
  if (Math.abs(delta) < 0.05) return `0 kg this month`;
  const arrow = delta < 0 ? "↓" : "↑";
  return `${arrow} ${formatNumber(Math.abs(delta), 1)} kg this month`;
}

export function weightMonthTone(delta: number | null): "good" | "bad" | "neutral" {
  if (delta === null || Math.abs(delta) < 0.05) return "neutral";
  return delta < 0 ? "good" : "bad";
}

/* -------------------------------------------------------------------------- */
/* Height source and BMI category                                              */
/* -------------------------------------------------------------------------- */

export type HeightSource = "profile" | "entry" | "none";

export interface ResolvedHeight {
  value: number | null;
  source: HeightSource;
  label: string;
}

/**
 * The API stores the profile height into a metric entry when the entry omits
 * its own height, but it does not echo a source flag. Comparing the entry to
 * the profile is the only truthful inference available: equal heights are
 * presented as the profile measurement, differing heights as an entry
 * measurement. Entries without a height fall back to the profile.
 */
export function resolveHeight(
  latest: Metric | null,
  profileHeight: number | null,
): ResolvedHeight {
  const metricHeight = latest?.height_cm ?? null;

  if (metricHeight === null) {
    if (profileHeight !== null) {
      return { value: profileHeight, source: "profile", label: "Profile measurement" };
    }
    return { value: null, source: "none", label: "No height on file" };
  }

  if (profileHeight !== null && Math.abs(metricHeight - profileHeight) < 0.05) {
    return { value: metricHeight, source: "profile", label: "Profile measurement" };
  }

  return { value: metricHeight, source: "entry", label: "Entry measurement" };
}

export interface BmiCategory {
  label: "Underweight" | "Normal" | "Overweight" | "Obese";
  tone: "blue" | "green" | "orange" | "red";
}

export function getBmiCategory(bmi: number | null | undefined): BmiCategory | null {
  if (bmi === null || bmi === undefined || !Number.isFinite(bmi)) return null;
  if (bmi < 18.5) return { label: "Underweight", tone: "blue" };
  if (bmi < 25) return { label: "Normal", tone: "green" };
  if (bmi < 30) return { label: "Overweight", tone: "orange" };
  return { label: "Obese", tone: "red" };
}

/** Client-side estimated BMI used by the drawer preview. */
export function computeEstimatedBmi(weightKg: number | null, heightCm: number | null): number | null {
  if (
    weightKg === null ||
    heightCm === null ||
    !Number.isFinite(weightKg) ||
    !Number.isFinite(heightCm) ||
    weightKg < 0 ||
    heightCm <= 0
  ) {
    return null;
  }
  const metres = heightCm / 100;
  const bmi = weightKg / (metres * metres);
  return Number.isFinite(bmi) ? Math.round(bmi * 100) / 100 : null;
}

/* -------------------------------------------------------------------------- */
/* Drawer payload                                                              */
/* -------------------------------------------------------------------------- */

export interface MetricFormNumbers {
  weight: number | null;
  height: number | null;
  sleepHours: number | null;
  sleepQuality: SleepQuality;
  steps: number | null;
}

/**
 * Builds the POST body from validated values. Blank optional fields are omitted
 * entirely — never sent as `0` or `null`.
 */
export function buildMetricPayload(date: string, values: MetricFormNumbers): MetricPayload {
  const payload: MetricPayload = { date };

  if (values.weight !== null) payload.weight_kg = values.weight;
  if (values.height !== null) payload.height_cm = values.height;
  if (values.sleepHours !== null) {
    payload.sleep_hours = values.sleepHours;
    // Sleep quality describes sleep hours; omit it when no hours were entered.
    payload.sleep_quality = values.sleepQuality;
  }
  if (values.steps !== null) payload.steps = values.steps;

  return payload;
}
