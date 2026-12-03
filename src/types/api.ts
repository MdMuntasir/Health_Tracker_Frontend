/**
 * API domain types.
 *
 * Numeric fields that arrive from the backend as strings are normalized to
 * `number` at the API boundary (see `src/lib/api.ts`), so every type here is
 * safe to use directly in UI math and charts.
 */

export type ISODate = string; // YYYY-MM-DD
export type ISOMonth = string; // YYYY-MM

/* -------------------------------------------------------------------------- */
/* Auth & profile                                                              */
/* -------------------------------------------------------------------------- */

export interface User {
  user_id: string;
  email: string;
  name: string;
  height_cm: number | null;
  avatar_url: string | null;
}

export interface AuthResponse {
  access_token: string;
  user: User;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
  name: string;
  height_cm?: number;
}

export interface ProfileUpdatePayload {
  name?: string;
  avatar_url?: string;
  height_cm?: number;
}

export interface StoredAuth {
  token: string;
  user: User;
}

/* -------------------------------------------------------------------------- */
/* Workouts & plans                                                            */
/* -------------------------------------------------------------------------- */

export interface Exercise {
  name: string;
  sets: number;
  reps: number;
  weight: number | null;
}

export interface Workout {
  workout_id: string;
  user_id?: string;
  date: ISODate;
  exercises: Exercise[];
}

export interface PlanDay {
  day_of_week: string;
  exercises: Exercise[];
}

export interface WorkoutPlan {
  plan_id: string;
  user_id?: string;
  name: string;
  week_start: string | null;
  days: PlanDay[];
}

export interface WorkoutPlanDayPayload {
  day_of_week: string;
  exercises: ExerciseInput[];
}

export interface WorkoutPlanPayload {
  name: string;
  week_start?: string;
  days: WorkoutPlanDayPayload[];
}

export interface StreakStats {
  current_streak: number;
  longest_streak: number;
  total_workout_days: number;
  last_workout_date: ISODate | null;
}

export type ExerciseCategory = "strength" | "core" | "cardio" | string;

export interface ExerciseLibraryItem {
  exercise_id: string;
  name: string;
  category: ExerciseCategory;
  muscle_group: string;
  equipment: string;
}

export interface ExerciseFilters {
  category?: string;
  muscle_group?: string;
  search?: string;
}

/** Logged exercise input — weight is omitted rather than sent as null. */
export interface ExerciseInput {
  name: string;
  sets: number;
  reps: number;
  weight?: number;
}

/* -------------------------------------------------------------------------- */
/* Nutrition                                                                   */
/* -------------------------------------------------------------------------- */

export interface NutritionEntry {
  entry_id: string;
  user_id?: string;
  date: ISODate;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  water_ml: number;
}

export interface NutritionSummary {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  water_ml: number;
}

export interface NutritionPayload {
  date: ISODate;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  water_ml?: number;
}

/* -------------------------------------------------------------------------- */
/* Body metrics                                                                */
/* -------------------------------------------------------------------------- */

export type SleepQuality = "poor" | "fair" | "good" | "excellent";

export interface Metric {
  metric_id: string;
  user_id?: string;
  date: ISODate;
  weight_kg: number | null;
  height_cm: number | null;
  bmi: number | null;
  sleep_hours: number | null;
  sleep_quality: SleepQuality | null;
  steps: number | null;
}

export interface MetricPayload {
  date: ISODate;
  weight_kg?: number;
  height_cm?: number;
  bmi?: number;
  sleep_hours?: number;
  sleep_quality?: SleepQuality;
  steps?: number;
}

/* -------------------------------------------------------------------------- */
/* Goals                                                                       */
/* -------------------------------------------------------------------------- */

export type GoalType = "weight" | "calories" | "workouts" | "steps";

export interface Goal {
  goal_id: string;
  user_id?: string;
  type: GoalType;
  target_value: number;
}

export interface GoalProgress extends Goal {
  current_value: number | null;
}

/* -------------------------------------------------------------------------- */
/* Reminders                                                                   */
/* -------------------------------------------------------------------------- */

export interface Reminder {
  reminder_id: string;
  user_id?: string;
  title: string;
  reminder_type: string;
  message: string | null;
  remind_at: string | null;
  recurring: boolean;
  recurrence_pattern: string | null;
  is_active: boolean;
}

export interface ReminderPayload {
  title: string;
  reminder_type: string;
  message?: string;
  remind_at?: string;
  recurring?: boolean;
  recurrence_pattern?: string;
  is_active?: boolean;
}

/* -------------------------------------------------------------------------- */
/* Reports                                                                     */
/* -------------------------------------------------------------------------- */

export interface ReportSummary {
  avg_calories: number;
  workouts_completed: number;
  total_workouts: number;
  avg_sleep: number;
  avg_steps: number;
  avg_weight: number;
}

export interface WeeklyReport {
  period: "weekly";
  week_start: ISODate;
  week_end: ISODate;
  summary: ReportSummary;
}

export interface MonthlyReport {
  period: "monthly";
  month: ISOMonth;
  range_start: ISODate;
  range_end: ISODate;
  summary: ReportSummary;
}

export type ReportExportParams =
  | { period: "weekly"; week_start: string }
  | { period: "monthly"; month: string };

export interface ExportedFile {
  blob: Blob;
  filename: string;
}

/* -------------------------------------------------------------------------- */
/* AI                                                                          */
/* -------------------------------------------------------------------------- */

export interface AiResult {
  result: string;
}

export interface WorkoutAiPayload {
  goal: string;
  fitness_level: string;
  recent_activity: string;
}

export interface DietAiPayload {
  calorie_goal: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
}

export interface InsightsAiPayload {
  week_start_date: string;
}

export type ChatRole = "user" | "assistant";

export interface ChatMessage {
  role: ChatRole;
  content: string;
  created_at: string;
}

export interface ChatHistory {
  conversation_id: string;
  summary: string;
  message_count: number;
  updated_at: string | null;
  messages: ChatMessage[];
}

export interface ChatSendPayload {
  message: string;
  conversation_id: string;
}

export interface ChatSendResult extends AiResult {
  conversation_id: string;
  summary: string;
  message_count: number;
  updated_at: string;
}

/* -------------------------------------------------------------------------- */
/* Misc                                                                        */
/* -------------------------------------------------------------------------- */

export interface DeleteResult {
  deleted: string;
}

export interface ChatDeleteResult {
  deleted: boolean;
  conversation_id: string;
}

export interface ApiFieldError {
  loc: (string | number)[];
  msg: string;
  type?: string;
}
