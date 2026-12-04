import type {
  AiResult,
  ApiFieldError,
  AuthResponse,
  ChatDeleteResult,
  ChatHistory,
  ChatMessage,
  ChatSendPayload,
  ChatSendResult,
  DeleteResult,
  DietAiPayload,
  Exercise,
  ExerciseFilters,
  ExerciseInput,
  ExerciseLibraryItem,
  ExportedFile,
  Goal,
  GoalProgress,
  GoalType,
  InsightsAiPayload,
  LoginPayload,
  Metric,
  MetricPayload,
  MonthlyReport,
  NutritionEntry,
  NutritionPayload,
  NutritionSummary,
  PlanDay,
  ProfileUpdatePayload,
  RegisterPayload,
  Reminder,
  ReminderPayload,
  ReportExportParams,
  ReportSummary,
  SleepQuality,
  StreakStats,
  User,
  WeeklyReport,
  Workout,
  WorkoutAiPayload,
  WorkoutPlan,
  WorkoutPlanPayload,
} from "@/types/api";
import { clearStoredAuth, getStoredToken } from "@/lib/authStorage";

const rawBaseUrl: string = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8000";
export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, "");

const DEFAULT_TIMEOUT_MS = 30_000;

/**
 * AI generation is slow: the provider may sleep up to ~8s while retrying a rate
 * limit on top of normal model latency. All `/ai` calls get an explicit 30s
 * budget (the plan's required timeout) instead of relying on the generic default.
 */
export const AI_TIMEOUT_MS = 30_000;

/* -------------------------------------------------------------------------- */
/* Errors                                                                      */
/* -------------------------------------------------------------------------- */

export class ApiError extends Error {
  readonly status: number;
  readonly detail: string;
  readonly fields: ApiFieldError[];

  constructor(message: string, status: number, fields: ApiFieldError[] = []) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.detail = message;
    this.fields = fields;
  }

  get isUnauthorized(): boolean {
    return this.status === 401 || this.status === 403;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

export function getErrorMessage(error: unknown, fallback = "Something went wrong. Please try again."): string {
  if (error instanceof ApiError) return error.detail;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

function fieldLabel(error: ApiFieldError): string {
  const location = error.loc.filter((part) => part !== "body" && part !== "query");
  const last = location[location.length - 1];
  if (last === undefined || last === "") return "This field";
  return String(last).replace(/_/g, " ");
}

function extractError(payload: unknown, status: number): ApiError {
  if (!isRecord(payload)) {
    return new ApiError(
      status >= 500 ? "The server ran into a problem. Please try again." : "Request failed.",
      status,
    );
  }

  const detail = payload.detail;

  if (typeof detail === "string" && detail.trim().length > 0) {
    return new ApiError(detail, status);
  }

  if (Array.isArray(detail)) {
    const fields: ApiFieldError[] = detail.filter(isRecord).map((item) => {
      const loc = Array.isArray(item.loc)
        ? item.loc.filter((part): part is string | number => typeof part === "string" || typeof part === "number")
        : [];
      return {
        loc,
        msg: typeof item.msg === "string" ? item.msg : "Invalid value",
        type: typeof item.type === "string" ? item.type : undefined,
      };
    });
    const message =
      fields.length > 0
        ? fields.map((field) => `${fieldLabel(field)}: ${field.msg}`).join(" · ")
        : "Some fields need attention.";
    return new ApiError(message, status, fields);
  }

  return new ApiError(
    status >= 500 ? "The server ran into a problem. Please try again." : "Request failed.",
    status,
  );
}

async function parseErrorResponse(response: Response): Promise<ApiError> {
  let payload: unknown = null;
  try {
    const text = await response.text();
    payload = text ? (JSON.parse(text) as unknown) : null;
  } catch {
    payload = null;
  }
  return extractError(payload, response.status);
}

function handleUnauthorized(): void {
  clearStoredAuth();
  window.dispatchEvent(new CustomEvent("health-tracker:unauthorized"));
  if (window.location.pathname !== "/login") {
    window.location.assign("/login");
  }
}

/* -------------------------------------------------------------------------- */
/* Request plumbing                                                            */
/* -------------------------------------------------------------------------- */

type QueryValue = string | number | boolean | undefined | null;

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  query?: Record<string, QueryValue>;
  /** Send the stored bearer token (default true). */
  auth?: boolean;
  /** Do not redirect on 401 — used by login/register. */
  skipAuthRedirect?: boolean;
  signal?: AbortSignal;
  timeoutMs?: number;
}

function buildUrl(path: string, query?: Record<string, QueryValue>): string {
  const search = new URLSearchParams();
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null) search.set(key, String(value));
    }
  }
  const qs = search.toString();
  return `${API_BASE_URL}${path}${qs ? `?${qs}` : ""}`;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const {
    method = "GET",
    body,
    query,
    auth = true,
    skipAuthRedirect = false,
    signal,
    timeoutMs = DEFAULT_TIMEOUT_MS,
  } = options;

  const headers: Record<string, string> = { Accept: "application/json" };
  const token = auth ? getStoredToken() : null;
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";

  const controller = new AbortController();
  const abortFromCaller = () => controller.abort();
  signal?.addEventListener("abort", abortFromCaller, { once: true });
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  let response: Response;
  try {
    response = await fetch(buildUrl(path, query), {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new ApiError("The request timed out. Please try again.", 408);
    }
    throw new ApiError("Could not reach the server. Check your connection and try again.", 0);
  } finally {
    window.clearTimeout(timer);
    signal?.removeEventListener("abort", abortFromCaller);
  }

  if ((response.status === 401 || response.status === 403) && auth && !skipAuthRedirect) {
    const parsed = await parseErrorResponse(response);
    handleUnauthorized();
    throw parsed;
  }

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  if (response.status === 204) return undefined as T;

  const text = await response.text();
  if (!text) return undefined as T;

  try {
    return JSON.parse(text) as T;
  } catch {
    throw new ApiError("The server returned an unexpected response.", response.status);
  }
}

/* -------------------------------------------------------------------------- */
/* Normalization                                                               */
/* -------------------------------------------------------------------------- */

/** Coerce an API numeric string/number to a finite number. */
export function toNum(value: unknown, fallback = 0): number {
  if (typeof value === "number") return Number.isFinite(value) ? value : fallback;
  if (typeof value === "string") {
    const parsed = parseFloat(value);
    return Number.isFinite(parsed) ? parsed : fallback;
  }
  return fallback;
}

/** Coerce an API numeric string/number to a number, preserving blank as null. */
export function toNumOrNull(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value === "string") {
    const parsed = parseFloat(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function readString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function readNullableString(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function asRecords(value: unknown): Record<string, unknown>[] {
  return Array.isArray(value) ? value.filter(isRecord) : [];
}

function toSleepQuality(value: unknown): SleepQuality | null {
  return value === "poor" || value === "fair" || value === "good" || value === "excellent" ? value : null;
}

function toGoalType(value: unknown): GoalType | null {
  return value === "weight" || value === "calories" || value === "workouts" || value === "steps" ? value : null;
}

export function normalizeUser(value: unknown): User {
  const raw = isRecord(value) ? value : {};
  return {
    user_id: readString(raw.user_id),
    email: readString(raw.email),
    name: readString(raw.name),
    height_cm: toNumOrNull(raw.height_cm),
    avatar_url: readNullableString(raw.avatar_url),
  };
}

export function normalizeExercise(value: unknown): Exercise {
  const raw = isRecord(value) ? value : {};
  return {
    name: readString(raw.name),
    sets: toNum(raw.sets),
    reps: toNum(raw.reps),
    weight: toNumOrNull(raw.weight),
  };
}

export function normalizeWorkout(value: unknown): Workout {
  const raw = isRecord(value) ? value : {};
  return {
    workout_id: readString(raw.workout_id),
    user_id: readNullableString(raw.user_id) ?? undefined,
    date: readString(raw.date),
    exercises: asRecords(raw.exercises).map(normalizeExercise),
  };
}

export function normalizePlanDay(value: unknown): PlanDay {
  const raw = isRecord(value) ? value : {};
  return {
    day_of_week: readString(raw.day_of_week),
    exercises: asRecords(raw.exercises).map(normalizeExercise),
  };
}

export function normalizePlan(value: unknown): WorkoutPlan {
  const raw = isRecord(value) ? value : {};
  return {
    plan_id: readString(raw.plan_id),
    user_id: readNullableString(raw.user_id) ?? undefined,
    name: readString(raw.name),
    week_start: readNullableString(raw.week_start),
    days: asRecords(raw.days).map(normalizePlanDay),
  };
}

export function normalizeNutrition(value: unknown): NutritionEntry {
  const raw = isRecord(value) ? value : {};
  return {
    entry_id: readString(raw.entry_id),
    user_id: readNullableString(raw.user_id) ?? undefined,
    date: readString(raw.date),
    calories: toNum(raw.calories),
    protein: toNum(raw.protein),
    carbs: toNum(raw.carbs),
    fat: toNum(raw.fat),
    water_ml: toNum(raw.water_ml),
  };
}

export function normalizeNutritionSummary(value: unknown): NutritionSummary {
  const raw = isRecord(value) ? value : {};
  return {
    calories: toNum(raw.calories),
    protein: toNum(raw.protein),
    carbs: toNum(raw.carbs),
    fat: toNum(raw.fat),
    water_ml: toNum(raw.water_ml),
  };
}

export function normalizeMetric(value: unknown): Metric {
  const raw = isRecord(value) ? value : {};
  return {
    metric_id: readString(raw.metric_id),
    user_id: readNullableString(raw.user_id) ?? undefined,
    date: readString(raw.date),
    weight_kg: toNumOrNull(raw.weight_kg),
    height_cm: toNumOrNull(raw.height_cm),
    bmi: toNumOrNull(raw.bmi),
    sleep_hours: toNumOrNull(raw.sleep_hours),
    sleep_quality: toSleepQuality(raw.sleep_quality),
    steps: toNumOrNull(raw.steps),
  };
}

export function normalizeGoal(value: unknown): Goal {
  const raw = isRecord(value) ? value : {};
  const type = toGoalType(raw.type);
  return {
    goal_id: readString(raw.goal_id),
    user_id: readNullableString(raw.user_id) ?? undefined,
    type: type ?? "steps",
    target_value: toNum(raw.target_value),
  };
}

export function normalizeGoalProgress(value: unknown): GoalProgress {
  const raw = isRecord(value) ? value : {};
  const goal = normalizeGoal(raw);
  return { ...goal, current_value: toNumOrNull(raw.current_value) };
}

export function normalizeReminder(value: unknown): Reminder {
  const raw = isRecord(value) ? value : {};
  return {
    reminder_id: readString(raw.reminder_id),
    user_id: readNullableString(raw.user_id) ?? undefined,
    title: readString(raw.title),
    reminder_type: readString(raw.reminder_type, "other"),
    message: readNullableString(raw.message),
    remind_at: readNullableString(raw.remind_at),
    recurring: raw.recurring === true,
    recurrence_pattern: readNullableString(raw.recurrence_pattern),
    is_active: raw.is_active !== false,
  };
}

export function normalizeStreak(value: unknown): StreakStats {
  const raw = isRecord(value) ? value : {};
  return {
    current_streak: toNum(raw.current_streak),
    longest_streak: toNum(raw.longest_streak),
    total_workout_days: toNum(raw.total_workout_days),
    last_workout_date: readNullableString(raw.last_workout_date),
  };
}

export function normalizeReportSummary(value: unknown): ReportSummary {
  const raw = isRecord(value) ? value : {};
  return {
    avg_calories: toNum(raw.avg_calories),
    workouts_completed: toNum(raw.workouts_completed),
    total_workouts: toNum(raw.total_workouts),
    avg_sleep: toNum(raw.avg_sleep),
    avg_steps: toNum(raw.avg_steps),
    avg_weight: toNum(raw.avg_weight),
  };
}

export function normalizeWeeklyReport(value: unknown): WeeklyReport {
  const raw = isRecord(value) ? value : {};
  return {
    period: "weekly",
    week_start: readString(raw.week_start),
    week_end: readString(raw.week_end),
    summary: normalizeReportSummary(raw.summary),
  };
}

export function normalizeMonthlyReport(value: unknown): MonthlyReport {
  const raw = isRecord(value) ? value : {};
  return {
    period: "monthly",
    month: readString(raw.month),
    range_start: readString(raw.range_start),
    range_end: readString(raw.range_end),
    summary: normalizeReportSummary(raw.summary),
  };
}

export function normalizeExerciseLibraryItem(value: unknown): ExerciseLibraryItem {
  const raw = isRecord(value) ? value : {};
  return {
    exercise_id: readString(raw.exercise_id),
    name: readString(raw.name),
    category: readString(raw.category),
    muscle_group: readString(raw.muscle_group),
    equipment: readString(raw.equipment),
  };
}

function normalizeAuthResponse(value: unknown): AuthResponse {
  const raw = isRecord(value) ? value : {};
  return {
    access_token: readString(raw.access_token),
    user: normalizeUser(raw.user),
  };
}

function normalizeChatMessage(value: unknown): ChatMessage {
  const raw = isRecord(value) ? value : {};
  return {
    role: raw.role === "assistant" ? "assistant" : "user",
    content: readString(raw.content),
    created_at: readString(raw.created_at),
  };
}

function normalizeChatHistory(value: unknown): ChatHistory {
  const raw = isRecord(value) ? value : {};
  return {
    conversation_id: readString(raw.conversation_id, "default"),
    summary: readString(raw.summary),
    message_count: toNum(raw.message_count),
    updated_at: readNullableString(raw.updated_at),
    messages: asRecords(raw.messages).map(normalizeChatMessage),
  };
}

function normalizeAiResult(value: unknown): AiResult {
  const raw = isRecord(value) ? value : {};
  return { result: readString(raw.result) };
}

function normalizeChatSendResult(value: unknown): ChatSendResult {
  const raw = isRecord(value) ? value : {};
  return {
    result: readString(raw.result),
    conversation_id: readString(raw.conversation_id, "default"),
    summary: readString(raw.summary),
    message_count: toNum(raw.message_count),
    updated_at: readString(raw.updated_at),
  };
}

/* -------------------------------------------------------------------------- */
/* Auth                                                                        */
/* -------------------------------------------------------------------------- */

export const authApi = {
  register: async (payload: RegisterPayload): Promise<AuthResponse> =>
    normalizeAuthResponse(
      await request<unknown>("/auth/register", {
        method: "POST",
        body: payload,
        auth: false,
        skipAuthRedirect: true,
      }),
    ),

  login: async (payload: LoginPayload): Promise<AuthResponse> =>
    normalizeAuthResponse(
      await request<unknown>("/auth/login", {
        method: "POST",
        body: payload,
        auth: false,
        skipAuthRedirect: true,
      }),
    ),

  me: async (): Promise<User> => normalizeUser(await request<unknown>("/auth/me")),

  updateProfile: async (payload: ProfileUpdatePayload): Promise<User> =>
    normalizeUser(
      await request<unknown>("/auth/profile", {
        method: "PUT",
        body: payload,
      }),
    ),
};

/* -------------------------------------------------------------------------- */
/* Workouts                                                                    */
/* -------------------------------------------------------------------------- */

type WorkoutCreatePayload = { date: string; exercises: ExerciseInput[] };

export const workoutApi = {
  exercises: async (filters: ExerciseFilters = {}): Promise<ExerciseLibraryItem[]> => {
    const data = await request<unknown>("/workouts/exercises", {
      auth: false,
      query: {
        category: filters.category,
        muscle_group: filters.muscle_group,
        search: filters.search,
      },
    });
    return asRecords(data).map(normalizeExerciseLibraryItem);
  },

  streak: async (): Promise<StreakStats> => normalizeStreak(await request<unknown>("/workouts/streak")),

  list: async (): Promise<Workout[]> =>
    asRecords(await request<unknown>("/workouts")).map(normalizeWorkout),

  create: async (payload: WorkoutCreatePayload): Promise<Workout> =>
    normalizeWorkout(await request<unknown>("/workouts", { method: "POST", body: payload })),

  get: async (workoutId: string): Promise<Workout> =>
    normalizeWorkout(await request<unknown>(`/workouts/${encodeURIComponent(workoutId)}`)),

  remove: async (workoutId: string): Promise<DeleteResult> =>
    (await request<DeleteResult>(`/workouts/${encodeURIComponent(workoutId)}`, { method: "DELETE" })),
};

/* -------------------------------------------------------------------------- */
/* Workout plans                                                               */
/* -------------------------------------------------------------------------- */

export const planApi = {
  list: async (): Promise<WorkoutPlan[]> =>
    asRecords(await request<unknown>("/workouts/plans")).map(normalizePlan),

  create: async (payload: WorkoutPlanPayload): Promise<WorkoutPlan> =>
    normalizePlan(await request<unknown>("/workouts/plans", { method: "POST", body: payload })),

  get: async (planId: string): Promise<WorkoutPlan> =>
    normalizePlan(await request<unknown>(`/workouts/plans/${encodeURIComponent(planId)}`)),

  update: async (planId: string, payload: Partial<WorkoutPlanPayload>): Promise<WorkoutPlan> =>
    normalizePlan(
      await request<unknown>(`/workouts/plans/${encodeURIComponent(planId)}`, {
        method: "PUT",
        body: payload,
      }),
    ),

  remove: async (planId: string): Promise<DeleteResult> =>
    await request<DeleteResult>(`/workouts/plans/${encodeURIComponent(planId)}`, { method: "DELETE" }),
};

/* -------------------------------------------------------------------------- */
/* Nutrition                                                                   */
/* -------------------------------------------------------------------------- */

export const nutritionApi = {
  list: async (date?: string): Promise<NutritionEntry[]> =>
    asRecords(await request<unknown>("/nutrition", { query: { date } })).map(normalizeNutrition),

  summary: async (date: string): Promise<NutritionSummary> =>
    normalizeNutritionSummary(await request<unknown>("/nutrition/summary", { query: { date } })),

  create: async (payload: NutritionPayload): Promise<NutritionEntry> =>
    normalizeNutrition(await request<unknown>("/nutrition", { method: "POST", body: payload })),

  remove: async (entryId: string): Promise<DeleteResult> =>
    await request<DeleteResult>(`/nutrition/${encodeURIComponent(entryId)}`, { method: "DELETE" }),
};

/* -------------------------------------------------------------------------- */
/* Body metrics                                                                */
/* -------------------------------------------------------------------------- */

export const metricApi = {
  list: async (): Promise<Metric[]> =>
    asRecords(await request<unknown>("/metrics")).map(normalizeMetric),

  /** Returns `null` for the documented empty state (`404 no metrics found`). */
  latest: async (): Promise<Metric | null> => {
    try {
      return normalizeMetric(await request<unknown>("/metrics/latest"));
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) return null;
      throw error;
    }
  },

  create: async (payload: MetricPayload): Promise<Metric> =>
    normalizeMetric(await request<unknown>("/metrics", { method: "POST", body: payload })),

  remove: async (metricId: string): Promise<DeleteResult> =>
    await request<DeleteResult>(`/metrics/${encodeURIComponent(metricId)}`, { method: "DELETE" }),
};

/* -------------------------------------------------------------------------- */
/* Goals                                                                       */
/* -------------------------------------------------------------------------- */

export const goalApi = {
  list: async (): Promise<Goal[]> =>
    asRecords(await request<unknown>("/goals")).map(normalizeGoal),

  progress: async (): Promise<GoalProgress[]> =>
    asRecords(await request<unknown>("/goals/progress")).map(normalizeGoalProgress),

  create: async (type: GoalType, targetValue: number): Promise<Goal> =>
    normalizeGoal(
      await request<unknown>("/goals", { method: "POST", body: { type, target_value: targetValue } }),
    ),

  /** The backend expects `target_value` as a query parameter, not a body. */
  updateTarget: async (goalId: string, targetValue: number): Promise<{ goal_id: string; target_value: number }> => {
    const data = await request<unknown>(
      `/goals/${encodeURIComponent(goalId)}?target_value=${encodeURIComponent(String(targetValue))}`,
      { method: "PUT" },
    );
    const raw = isRecord(data) ? data : {};
    return { goal_id: readString(raw.goal_id), target_value: toNum(raw.target_value) };
  },

  remove: async (goalId: string): Promise<DeleteResult> =>
    await request<DeleteResult>(`/goals/${encodeURIComponent(goalId)}`, { method: "DELETE" }),
};

/* -------------------------------------------------------------------------- */
/* Reminders                                                                   */
/* -------------------------------------------------------------------------- */

export const reminderApi = {
  list: async (isActive?: boolean): Promise<Reminder[]> =>
    asRecords(
      await request<unknown>("/reminders", {
        query: { is_active: isActive === undefined ? undefined : isActive },
      }),
    ).map(normalizeReminder),

  get: async (reminderId: string): Promise<Reminder> =>
    normalizeReminder(await request<unknown>(`/reminders/${encodeURIComponent(reminderId)}`)),

  create: async (payload: ReminderPayload): Promise<Reminder> =>
    normalizeReminder(await request<unknown>("/reminders", { method: "POST", body: payload })),

  update: async (reminderId: string, payload: Partial<ReminderPayload>): Promise<Reminder> =>
    normalizeReminder(
      await request<unknown>(`/reminders/${encodeURIComponent(reminderId)}`, {
        method: "PUT",
        body: payload,
      }),
    ),

  remove: async (reminderId: string): Promise<DeleteResult> =>
    await request<DeleteResult>(`/reminders/${encodeURIComponent(reminderId)}`, { method: "DELETE" }),
};

/* -------------------------------------------------------------------------- */
/* Reports                                                                     */
/* -------------------------------------------------------------------------- */

function filenameFromDisposition(header: string | null): string | null {
  if (!header) return null;
  const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(header);
  if (!match || !match[1]) return null;
  try {
    return decodeURIComponent(match[1].trim());
  } catch {
    return match[1].trim();
  }
}

export const reportApi = {
  weekly: async (weekStart: string): Promise<WeeklyReport> =>
    normalizeWeeklyReport(
      await request<unknown>("/reports/weekly", { query: { week_start: weekStart } }),
    ),

  monthly: async (month: string): Promise<MonthlyReport> =>
    normalizeMonthlyReport(await request<unknown>("/reports/monthly", { query: { month } })),

  /** Authenticated PDF download — returns a blob plus the server filename. */
  export: async (params: ReportExportParams): Promise<ExportedFile> => {
    const query =
      params.period === "weekly"
        ? { period: "weekly", week_start: params.week_start }
        : { period: "monthly", month: params.month };
    const token = getStoredToken();
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);

    let response: Response;
    try {
      response = await fetch(buildUrl("/reports/export", query), {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        signal: controller.signal,
      });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        throw new ApiError("The report took too long to generate. Please try again.", 408);
      }
      throw new ApiError("Could not reach the server. Check your connection and try again.", 0);
    } finally {
      window.clearTimeout(timer);
    }

    if (response.status === 401 || response.status === 403) {
      const error = await parseErrorResponse(response);
      handleUnauthorized();
      throw error;
    }

    if (!response.ok) throw await parseErrorResponse(response);

    const blob = await response.blob();
    const filename =
      filenameFromDisposition(response.headers.get("content-disposition")) ??
      (params.period === "weekly" ? `weekly-report-${params.week_start}.pdf` : `monthly-report-${params.month}.pdf`);

    return { blob, filename };
  },
};

/* -------------------------------------------------------------------------- */
/* AI                                                                          */
/* -------------------------------------------------------------------------- */

export const aiApi = {
  workout: async (payload: WorkoutAiPayload): Promise<AiResult> =>
    normalizeAiResult(
      await request<unknown>("/ai/workout", {
        method: "POST",
        body: payload,
        timeoutMs: AI_TIMEOUT_MS,
      }),
    ),

  diet: async (payload: DietAiPayload): Promise<AiResult> =>
    normalizeAiResult(
      await request<unknown>("/ai/diet", {
        method: "POST",
        body: payload,
        timeoutMs: AI_TIMEOUT_MS,
      }),
    ),

  insights: async (payload: InsightsAiPayload): Promise<AiResult> =>
    normalizeAiResult(
      await request<unknown>("/ai/insights", {
        method: "POST",
        body: payload,
        timeoutMs: AI_TIMEOUT_MS,
      }),
    ),

  chatSend: async (payload: ChatSendPayload): Promise<ChatSendResult> =>
    normalizeChatSendResult(
      await request<unknown>("/ai/chat", {
        method: "POST",
        body: payload,
        timeoutMs: AI_TIMEOUT_MS,
      }),
    ),

  chatHistory: async (conversationId: string, limit = 100): Promise<ChatHistory> =>
    normalizeChatHistory(
      await request<unknown>("/ai/chat", {
        query: { conversation_id: conversationId, limit },
        timeoutMs: AI_TIMEOUT_MS,
      }),
    ),

  chatClear: async (conversationId: string): Promise<ChatDeleteResult> => {
    const data = await request<unknown>("/ai/chat", {
      method: "DELETE",
      query: { conversation_id: conversationId },
    });
    const raw = isRecord(data) ? data : {};
    return {
      deleted: raw.deleted === true,
      conversation_id: readString(raw.conversation_id, conversationId),
    };
  },
};
