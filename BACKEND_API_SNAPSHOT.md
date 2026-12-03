# Health Tracker API — Backend Snapshot & Frontend Integration Guide

This document is a complete snapshot of the backend **as it exists in this repository**. It is written for the frontend developer: every endpoint, its exact request shape, its exact response shape, and the quirks you must account for.

Sources used: `lambda_function.py`, `app/main.py`, `app/routes/*`, `app/models/*`, `app/services/*`, `app/utils/*`, `app/config.py`, `requirements.txt`, `.env.example`, `README.md`.

---

## 1. What the backend is

| Aspect | Detail |
|---|---|
| Framework | FastAPI, Pydantic v2 models |
| App objects | `app.main:app` (local) and `app` inside `lambda_function.py` (deployed) — identical route sets |
| Production handler | `lambda_function.handler` — a Mangum-wrapped FastAPI app for AWS Lambda |
| Storage | AWS DynamoDB, single table, default name `HealthTracker` |
| Table keys | Partition key `user_id` (string), sort key `sk` (string, prefix-encoded item type) |
| Authentication | JWT HS256, 7-day expiry, `Authorization: Bearer <token>` |
| AI provider | Google Gemini: `gemini-2.5-flash-lite`, falling back to `gemini-2.5-flash` |
| AI chat state | Server-side, per `conversation_id`: every message is stored plus a rolling model-written summary (`app/services/chat_service.py`) |
| CORS | `allow_origins=["*"]`, all methods and all headers allowed |
| Response format | JSON everywhere except `GET /reports/export` (PDF bytes) |

### 1.1 Running it locally

```bash
pip install -r requirements.txt
cp .env.example .env     # fill in AWS credentials, JWT_SECRET, GEMINI_API_KEY
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

- Local base URL: `http://localhost:8000`
- Health check: `GET /` → `{"status":"ok","message":"Health Tracker API"}`
- Swagger UI: `/docs`, ReDoc: `/redoc`, OpenAPI JSON: `/openapi.json`
- Deployed: API Gateway invokes `lambda_function.handler`; the same routes apply.

### 1.2 Environment variables

| Variable | Default | Purpose |
|---|---|---|
| `JWT_SECRET` | `secret` | Signs and verifies auth tokens |
| `GEMINI_API_KEY` | none | Required for `/ai/*` endpoints |
| `AWS_REGION` | `ap-south-1` | DynamoDB client region |
| `TABLE_NAME` | `HealthTracker` | DynamoDB table name |

Boto3 reads AWS credentials from the standard environment (`AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, …) or from the Lambda execution role. There is no frontend-visible config endpoint.

---

## 2. Authentication

### Public endpoints (no token)

- `GET /`
- `POST /auth/register`
- `POST /auth/login`
- `GET /workouts/exercises`
- `/docs`, `/redoc`, `/openapi.json`

### Protected endpoints

Everything else requires:

```http
Authorization: Bearer <access_token>
```

The token comes from `POST /auth/register` or `POST /auth/login`. It is a JWT with payload `{"sub": "<user_id>", "exp": <now + 7 days>}`. The backend reads the user ID from `sub`; there are **no roles, scopes, or refresh tokens**. When it expires, the user must log in again.

| Status | `detail` | Meaning |
|---|---|---|
| `403` | `Not authenticated` | Header missing/malformed or wrong scheme (FastAPI `HTTPBearer`) |
| `401` | `invalid token` | Bad signature or malformed token |
| `401` | `token expired` | Older than 7 days |

**Frontend recommendation:** store the token (e.g. `localStorage`), attach it via an HTTP-client interceptor, and on `401` clear it and redirect to login. A `403` on a protected route means the header was not sent at all.

```
POST /auth/register ─┐
                     ├─> { access_token, user } ─> store token ─> call protected routes
POST /auth/login   ──┘
```

---

## 3. Global conventions (read this before writing the API layer)

1. **Dates are plain strings** in `YYYY-MM-DD` format (e.g. `2026-11-26`). Reports use months as `YYYY-MM` (e.g. `2026-11`). No timezone handling exists anywhere.
2. **IDs are server-generated UUID v4 strings**: `user_id`, `workout_id`, `plan_id`, `entry_id`, `metric_id`, `goal_id`, `reminder_id`. The only client-chosen identifier is the AI chat `conversation_id` (default `"default"`).
3. **Many numeric fields come back as strings** because routes call `str()` before writing to DynamoDB. Normalize with `Number(...)` / `parseFloat(...)`:
   - `height_cm`, `calories`, `protein`, `carbs`, `fat`, `water_ml`
   - `weight_kg`, `bmi`, `sleep_hours`, `steps`
   - goal `target_value` in `GET /goals` and `GET /goals/progress` (but a number in the `PUT /goals/{id}` response)
   - Exercise `sets`, `reps`, `weight` and summary/report values are real JSON numbers.
4. **Every stored item includes `sk`** (`PROFILE`, `WORKOUT#<uuid>`, etc.). It is a DynamoDB sort key echoed back in responses — ignore it in the UI; navigate by the typed `*_id` fields.
5. **List endpoints return a bare JSON array**, never `{items: [...]}`. The one exception is `GET /ai/chat`, which returns an object with a `messages` array.
6. **Timestamps are UTC ISO-8601 strings** with microseconds and a `Z` suffix, e.g. `2026-11-26T04:03:38.123456Z` (only AI chat uses them today: `created_at`, `updated_at`).
7. **No pagination or sorting**: queries return whatever a single DynamoDB query returns (~1 MB limit). Sort client-side.
8. **Deletes are idempotent**: `DELETE /.../{id}` returns a success marker even if nothing existed. `404` only applies to single-item `GET`/`PUT` routes.
9. **No update endpoints** for workout logs, nutrition entries, or metric entries — delete and recreate to edit them. Plans, goals, reminders, and the profile do support updates.
10. Requests use `Content-Type: application/json` with a JSON body, except endpoints that use query parameters (noted explicitly below).
11. Errors are always `{"detail": "..."}`. FastAPI validation errors are `422` with `detail` as an array describing each bad field.

---

## 4. Endpoint index (42 routes)

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/` | No | Health check |
| POST | `/auth/register` | No | Create account, returns token |
| POST | `/auth/login` | No | Log in, returns token |
| GET | `/auth/me` | Yes | Current user profile |
| PUT | `/auth/profile` | Yes | Update name / avatar / height |
| GET | `/workouts/exercises` | No | Static exercise library (filterable) |
| POST | `/workouts/plans` | Yes | Create weekly workout plan |
| GET | `/workouts/plans` | Yes | List workout plans |
| GET | `/workouts/plans/{plan_id}` | Yes | Get one workout plan |
| PUT | `/workouts/plans/{plan_id}` | Yes | Update workout plan (partial) |
| DELETE | `/workouts/plans/{plan_id}` | Yes | Delete workout plan |
| GET | `/workouts/streak` | Yes | Workout streak statistics |
| POST | `/workouts` | Yes | Log a completed workout |
| GET | `/workouts` | Yes | List workouts |
| GET | `/workouts/{workout_id}` | Yes | Get one workout |
| DELETE | `/workouts/{workout_id}` | Yes | Delete workout |
| POST | `/nutrition` | Yes | Log nutrition + water |
| GET | `/nutrition` | Yes | List nutrition entries (optional `date`) |
| GET | `/nutrition/summary` | Yes | Totals for one date |
| DELETE | `/nutrition/{entry_id}` | Yes | Delete nutrition entry |
| POST | `/metrics` | Yes | Log body metrics (BMI auto-computed) |
| GET | `/metrics` | Yes | List metric entries |
| GET | `/metrics/latest` | Yes | Most recent metric entry |
| POST | `/goals` | Yes | Create a goal |
| GET | `/goals` | Yes | List goals |
| PUT | `/goals/{goal_id}` | Yes | Update goal target (query param!) |
| DELETE | `/goals/{goal_id}` | Yes | Delete goal |
| GET | `/goals/progress` | Yes | Goals with computed current values |
| POST | `/reminders` | Yes | Create a reminder |
| GET | `/reminders` | Yes | List reminders (optional `is_active`) |
| GET | `/reminders/{reminder_id}` | Yes | Get one reminder |
| PUT | `/reminders/{reminder_id}` | Yes | Update reminder (partial) |
| DELETE | `/reminders/{reminder_id}` | Yes | Delete reminder |
| GET | `/reports/weekly` | Yes | Weekly summary JSON |
| GET | `/reports/monthly` | Yes | Monthly summary JSON |
| GET | `/reports/export` | Yes | Download summary as PDF |
| POST | `/ai/workout` | Yes | AI workout plan (text) |
| POST | `/ai/diet` | Yes | AI diet plan (text) |
| POST | `/ai/insights` | Yes | AI weekly insights (text) |
| POST | `/ai/chat` | Yes | AI chat turn (persisted, returns updated summary) |
| GET | `/ai/chat` | Yes | Chat history + summary for a conversation |
| DELETE | `/ai/chat` | Yes | Clear a conversation (messages + summary) |

Route precedence note: `/workouts/exercises`, `/workouts/streak`, `/workouts/plans`, `/nutrition/summary`, `/metrics/latest`, and `/goals/progress` are declared before their respective `/{id}` routes, so they resolve correctly.

---

## 5. Endpoint reference

### 5.1 Health check

#### `GET /`

No auth. **Response `200`:**

```json
{ "status": "ok", "message": "Health Tracker API" }
```

---

### 5.2 Auth — `/auth`

#### `POST /auth/register`

Creates an account and immediately returns a usable token — no separate login call needed.

**Body** (`UserRegister`):

| Field | Type | Required | Notes |
|---|---|---|---|
| `email` | string | yes | Uniqueness checked by a table scan; no format validation |
| `password` | string | yes | Stored as a bcrypt hash; no length/complexity validation |
| `name` | string | yes | |
| `height_cm` | number | no | Stored and returned as a string |

```json
{ "email": "alex@example.com", "password": "secret123", "name": "Alex", "height_cm": 175 }
```

**Response `200`:**

```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "user_id": "9f1c...",
    "email": "alex@example.com",
    "name": "Alex",
    "height_cm": "175.0"
  }
}
```

`height_cm` appears in `user` only if supplied. **Errors:** `400 {"detail":"email already registered"}`, `422` validation.

---

#### `POST /auth/login`

**Body:** `{"email": "alex@example.com", "password": "secret123"}`

**Response `200`:** same envelope as register:

```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIs...",
  "user": { "user_id": "...", "email": "...", "name": "...", "height_cm": "175.0", "avatar_url": "..." }
}
```

`user` contains every stored profile field **except** `password` and `sk`. **Errors:** `401 {"detail":"invalid credentials"}` for unknown email or wrong password; `422` validation.

---

#### `GET /auth/me`

**Response `200`:** current profile without `password` and `sk`:

```json
{ "user_id": "...", "email": "...", "name": "...", "height_cm": "175.0" }
```

**Errors:** `404 {"detail":"user not found"}` (valid token, missing profile); auth errors as above.

---

#### `PUT /auth/profile`

Partial update — only provided fields change.

**Body** (`UserProfileUpdate`, all optional):

| Field | Type | Notes |
|---|---|---|
| `name` | string | |
| `avatar_url` | string | Profile picture URL |
| `height_cm` | number | Stored/returned as a string |

```json
{ "name": "Alex Morgan", "avatar_url": "https://.../avatar.png", "height_cm": 176.5 }
```

**Response `200`:** updated profile (same shape as `GET /auth/me`, includes `email`).
**Errors:** `404 {"detail":"user not found"}`.

> Email and password **cannot** be changed through any endpoint.

---

### 5.3 Workouts — `/workouts`

#### `GET /workouts/exercises` — public

Static library of 14 exercises. Filters are optional and combinable; matching is case-insensitive (`search` is a substring match on `name`).

**Query parameters:** `category`, `muscle_group`, `search`.

Known values in the library:

- `category`: `strength`, `core`, `cardio`
- `muscle_group`: `chest`, `legs`, `back`, `shoulders`, `arms`, `core`, `full-body`
- `equipment` (returned only): `barbell`, `dumbbell`, `machine`, `bodyweight`, `cable`, `bike`, `none`

**Response `200`:**

```json
[
  { "exercise_id": "bench-press", "name": "Bench Press", "category": "strength", "muscle_group": "chest", "equipment": "barbell" }
]
```

Examples: `GET /workouts/exercises?category=strength&muscle_group=chest`, `GET /workouts/exercises?search=press`.

---

#### `POST /workouts/plans`

**Body** (`WorkoutPlanCreate`):

| Field | Type | Required | Notes |
|---|---|---|---|
| `name` | string | yes | |
| `week_start` | string | no | `YYYY-MM-DD` expected but not validated server-side |
| `days` | array | yes | Items: `{"day_of_week": string, "exercises": Exercise[]}` |

`Exercise` = `{"name": string, "sets": int, "reps": int, "weight": number | null}`.

```json
{
  "name": "Push / Pull / Legs",
  "week_start": "2026-11-23",
  "days": [
    {
      "day_of_week": "Monday",
      "exercises": [
        { "name": "Bench Press", "sets": 3, "reps": 10, "weight": 60 },
        { "name": "Lateral Raise", "sets": 3, "reps": 15 }
      ]
    }
  ]
}
```

**Response `200`:** stored item with generated `plan_id`, `user_id`, `sk`, and echoed fields. Exercises that omit `weight` come back with `"weight": null`.

---

#### `GET /workouts/plans`

**Response `200`:** array of all workout plan items for the user (unsorted).

#### `GET /workouts/plans/{plan_id}`

**Response `200`:** single plan item. **Errors:** `404 {"detail":"workout plan not found"}`.

#### `PUT /workouts/plans/{plan_id}`

Partial update of `name`, `week_start`, and/or `days` (`WorkoutPlanUpdate`, all optional, same shapes as create):

```json
{ "name": "New name", "days": [ { "day_of_week": "Tuesday", "exercises": [] } ] }
```

**Response `200`:** full updated plan. **Errors:** `404 {"detail":"workout plan not found"}`.

#### `DELETE /workouts/plans/{plan_id}`

**Response `200`:** `{"deleted": "<plan_id>"}` (always succeeds).

---

#### `GET /workouts/streak`

Streak stats computed from the dates of logged workouts (`POST /workouts`), **not** from plans.

**Response `200`:**

```json
{
  "current_streak": 3,
  "longest_streak": 12,
  "total_workout_days": 42,
  "last_workout_date": "2026-11-25"
}
```

Behaviour: only workouts whose `date` parses as `YYYY-MM-DD` count; invalid dates are ignored. `current_streak` counts back from today, using yesterday as the anchor when today has no workout (so it doesn't reset mid-day). With no workouts, all numbers are `0` and `last_workout_date` is `null`.

---

#### `POST /workouts`

**Body** (`WorkoutLogCreate`):

| Field | Type | Required |
|---|---|---|
| `date` | string (`YYYY-MM-DD`) | yes |
| `exercises` | array of `Exercise` (`name`, `sets`, `reps`, optional `weight`) | yes |

```json
{
  "date": "2026-11-26",
  "exercises": [
    { "name": "Squat", "sets": 4, "reps": 8, "weight": 100 },
    { "name": "Plank", "sets": 3, "reps": 60 }
  ]
}
```

**Response `200`:** stored item with `workout_id`, `user_id`, `sk`, `date`, `exercises`.

#### `GET /workouts`

**Response `200`:** array of all workout log items.

#### `GET /workouts/{workout_id}`

**Response `200`:** single workout. **Errors:** `404 {"detail":"workout not found"}`.

#### `DELETE /workouts/{workout_id}`

**Response `200`:** `{"deleted": "<workout_id>"}`.

---

### 5.4 Nutrition — `/nutrition`

#### `POST /nutrition`

Log one entry; multiple entries per day are allowed and expected (e.g. per meal).

**Body** (`NutritionCreate`):

| Field | Type | Required |
|---|---|---|
| `date` | string (`YYYY-MM-DD`) | yes |
| `calories` | number | yes |
| `protein` | number | yes |
| `carbs` | number | yes |
| `fat` | number | yes |
| `water_ml` | number | no (defaults to `0`) |

```json
{ "date": "2026-11-26", "calories": 650, "protein": 40, "carbs": 70, "fat": 20, "water_ml": 500 }
```

**Response `200`:** stored item — all five numeric fields are **strings**, e.g. `"calories": "650.0"`, `"water_ml": "500.0"`.

---

#### `GET /nutrition`

**Query parameter:** `date` (optional) — exact string match.

```http
GET /nutrition?date=2026-11-26
```

**Response `200`:** array of nutrition items.

---

#### `GET /nutrition/summary`

**Required query parameter:** `date=YYYY-MM-DD`.

**Response `200`:** totals as JSON floats:

```json
{ "calories": 1850.0, "protein": 120.0, "carbs": 210.0, "fat": 55.0, "water_ml": 1500.0 }
```

**Errors:** `422` if `date` is missing.

---

#### `DELETE /nutrition/{entry_id}`

**Response `200`:** `{"deleted": "<entry_id>"}`.

---

### 5.5 Body metrics — `/metrics`

#### `POST /metrics`

**BMI is computed automatically** when both `weight_kg` and a usable `height_cm` are available: `round(weight / (height/100)^2, 2)`.

**Body** (`MetricCreate`; only `date` required):

| Field | Type | Notes |
|---|---|---|
| `date` | string (`YYYY-MM-DD`) | required |
| `weight_kg` | number | stored as string |
| `height_cm` | number | if omitted, falls back to the profile's `height_cm` |
| `bmi` | number | used only when BMI could not be computed from weight/height |
| `sleep_hours` | number | stored as string |
| `sleep_quality` | enum | `poor`, `fair`, `good`, `excellent` |
| `steps` | integer | stored as string |

```json
{ "date": "2026-11-26", "weight_kg": 72.5, "sleep_hours": 7.5, "sleep_quality": "good", "steps": 8400 }
```

**Response `200`:**

```json
{
  "user_id": "...", "sk": "METRIC#...", "metric_id": "...", "date": "2026-11-26",
  "weight_kg": "72.5", "height_cm": "175.0", "bmi": "23.67",
  "sleep_hours": "7.5", "sleep_quality": "good", "steps": "8400"
}
```

**Errors:** `422` for invalid `sleep_quality` or wrong types.

---

#### `GET /metrics`

**Response `200`:** array of all metric items.

#### `GET /metrics/latest`

**Response `200`:** the item with the greatest `date` (ISO strings sort correctly).
**Errors:** `404 {"detail":"no metrics found"}`.

---

### 5.6 Goals — `/goals`

#### `POST /goals`

**Body** (`GoalCreate`):

| Field | Type | Notes |
|---|---|---|
| `type` | enum | exactly `weight`, `calories`, `workouts`, or `steps` (lowercase) |
| `target_value` | number | stored/returned as a string in lists |

```json
{ "type": "steps", "target_value": 10000 }
```

**Response `200`:**

```json
{ "user_id": "...", "sk": "GOAL#...", "goal_id": "...", "type": "steps", "target_value": "10000.0" }
```

**Errors:** `422` if `type` is not one of the four values.

---

#### `GET /goals`

**Response `200`:** array of goal items (`target_value` as a string).

---

#### `PUT /goals/{goal_id}?target_value=...`

⚠️ **`target_value` is a query parameter, not a JSON body** — the backend declares it as a scalar `float` argument. Sending a body yields `422` for a missing parameter.

```http
PUT /goals/9f1c...?target_value=12000
```

**Response `200`:** `{"goal_id": "9f1c...", "target_value": 12000.0}` (real number).

> The backend does not verify the goal exists — DynamoDB `update_item` creates an item for an unknown ID and still returns `200`. Fetch `GET /goals` first if you need to guard against typos.

---

#### `DELETE /goals/{goal_id}`

**Response `200`:** `{"deleted": "<goal_id>"}`.

---

#### `GET /goals/progress`

**Response `200`:** array of goals plus computed `current_value` (number or `null`):

```json
[
  {
    "user_id": "...", "sk": "GOAL#...", "goal_id": "...",
    "type": "steps", "target_value": "10000.0", "current_value": 8400
  }
]
```

Exact computation (match it in the UI):

| Goal type | `current_value` source |
|---|---|
| `weight` | `weight_kg` from the most recent metric entry (`0` if absent) |
| `steps` | `steps` from the most recent metric entry |
| `calories` | **sum of `calories` across all nutrition entries** — not just today |
| `workouts` | total count of all workout log entries |
| unknown | `null` |

Suggested percentage: `current_value / Number(target_value) * 100`. For "today" values, compute them in the frontend from `GET /nutrition?date=…` and `GET /workouts`.

---

### 5.7 Reminders — `/reminders`

#### `POST /reminders`

**Body** (`ReminderCreate`):

| Field | Type | Required | Default |
|---|---|---|---|
| `title` | string | yes | — |
| `reminder_type` | string (free-form, e.g. `water`, `workout`, `sleep`) | yes | — |
| `message` | string | no | `null` |
| `remind_at` | string | no | `null` |
| `recurring` | boolean | no | `false` |
| `recurrence_pattern` | string | no | `null` |
| `is_active` | boolean | no | `true` |

```json
{
  "title": "Drink water",
  "reminder_type": "water",
  "message": "Stay hydrated!",
  "remind_at": "2026-11-26T09:00:00",
  "recurring": true,
  "recurrence_pattern": "daily",
  "is_active": true
}
```

**Response `200`:** stored item with generated `reminder_id`, `user_id`, `sk`; booleans remain booleans.

> `remind_at` and `recurrence_pattern` are stored verbatim — no parsing or validation. Pick a format in the frontend (ISO-8601 recommended) and use it consistently.

---

#### `GET /reminders`

**Query parameter:** `is_active` (optional boolean: `true`/`false`) filters by active state.

```http
GET /reminders?is_active=true
```

**Response `200`:** array of reminder items.

#### `GET /reminders/{reminder_id}`

**Response `200`:** single reminder. **Errors:** `404 {"detail":"reminder not found"}`.

#### `PUT /reminders/{reminder_id}`

Partial update. Body (`ReminderUpdate`) accepts any subset of `title`, `reminder_type`, `message`, `remind_at`, `recurring`, `recurrence_pattern`, `is_active`:

```json
{ "is_active": false }
```

**Response `200`:** full updated item. **Errors:** `404 {"detail":"reminder not found"}`.

#### `DELETE /reminders/{reminder_id}`

**Response `200`:** `{"deleted": "<reminder_id>"}`.

> Reminders are data only: the backend sends no notifications and schedules no jobs. All scheduling belongs in the frontend.

---

### 5.8 Reports — `/reports`

Summaries are computed over entries whose `date` falls inside the requested range.

#### `GET /reports/weekly?week_start=YYYY-MM-DD`

Required `week_start`; range is that date through `week_start + 6 days`.

**Response `200`:**

```json
{
  "period": "weekly",
  "week_start": "2026-11-23",
  "week_end": "2026-11-29",
  "summary": {
    "avg_calories": 1820.5,
    "workouts_completed": 4,
    "total_workouts": 4,
    "avg_sleep": 7.2,
    "avg_steps": 8100.0,
    "avg_weight": 72.3
  }
}
```

Averages divide by the number of **entries** in the range, not by days. Missing categories average to `0`.

**Errors:** `400 {"detail":"week_start must be YYYY-MM-DD"}`, `422` if missing.

---

#### `GET /reports/monthly?month=YYYY-MM`

Required `month` (e.g. `2026-11`); range is the first through the last day of that month.

**Response `200`:**

```json
{
  "period": "monthly",
  "month": "2026-11",
  "range_start": "2026-11-01",
  "range_end": "2026-11-30",
  "summary": { "avg_calories": 0.0, "workouts_completed": 0, "total_workouts": 0,
               "avg_sleep": 0.0, "avg_steps": 0.0, "avg_weight": 0.0 }
}
```

**Errors:** `400 {"detail":"month must be YYYY-MM"}`, `422` if missing.

---

#### `GET /reports/export`

Returns a one-page PDF (not JSON) containing five summary lines: average calories, workouts completed, average sleep hours, average steps, average weight.

**Query parameters:**

| Parameter | Required | Notes |
|---|---|---|
| `period` | no | `weekly` (default) or `monthly` |
| `week_start` | yes when `period=weekly` | `YYYY-MM-DD` |
| `month` | yes when `period=monthly` | `YYYY-MM` |

```
GET /reports/export?period=weekly&week_start=2026-11-23
GET /reports/export?period=monthly&month=2026-11
```

**Response `200`:** `Content-Type: application/pdf` and `Content-Disposition: attachment; filename="weekly-report-2026-11-23.pdf"` (or `monthly-report-2026-11.pdf`).

**Errors:** `400` for invalid/missing period parameters or bad dates.

Frontend download example (TypeScript):

```ts
const res = await fetch(`/reports/export?period=weekly&week_start=${weekStart}`, {
  headers: { Authorization: `Bearer ${token}` },
});
if (!res.ok) throw new Error((await res.json()).detail);
const blob = await res.blob();
const url = URL.createObjectURL(blob);
const a = document.createElement("a");
a.href = url;
a.download = "weekly-report.pdf"; // or parse Content-Disposition for the server filename
a.click();
URL.revokeObjectURL(url);
```

---

### 5.9 AI — `/ai`

All endpoints are `POST`/`GET`/`DELETE` under `/ai`, require auth. `/ai/workout`, `/ai/diet`, and `/ai/insights` return the simple envelope `{"result": "..."}`. `/ai/chat` returns a richer envelope (below).

`result` is **raw Gemini text** (plain text/markdown), not structured JSON — render it as text; don't assume a schema. Identical prompts are cached in-process for 1 hour (except chat, which is never cached), and the service may sleep up to 8 seconds when retrying a rate limit, so use generous request timeouts (20–30s) and show a loading state. If `GEMINI_API_KEY` is unset or Gemini errors, the exception propagates (typically `500`).

#### `POST /ai/workout`

**Body:** `{"goal": string, "fitness_level": string, "recent_activity": string}` — all required free-form strings.

```json
{ "goal": "lose weight", "fitness_level": "beginner", "recent_activity": "walking 30 min daily" }
```

**Response:** `{"result": "<workout plan text>"}`.

#### `POST /ai/diet`

**Body:** `{"calorie_goal": int, "protein_g": int, "carbs_g": int, "fat_g": int}` — all required.

```json
{ "calorie_goal": 2000, "protein_g": 150, "carbs_g": 200, "fat_g": 60 }
```

**Response:** `{"result": "<diet plan text>"}`.

#### `POST /ai/insights`

Builds a weekly summary for the given week and asks Gemini for insights.

**Body:** `{"week_start_date": "2026-11-23"}` (required, `YYYY-MM-DD`).

**Response:** `{"result": "<insights text>"}`.

> ⚠️ The date goes straight into `datetime.strptime` with no error handling — an invalid format produces a `500`. Validate in the frontend.

---

#### `POST /ai/chat`

Stateful chat: each call stores the user message and the assistant reply in DynamoDB, and updates a **rolling summary** of the whole conversation. The next call automatically receives that summary, so the backend remembers context without the frontend resending history.

**Body** (`ChatRequest`):

| Field | Type | Required | Default | Notes |
|---|---|---|---|---|
| `message` | string | yes | — | Stored truncated to 20,000 chars |
| `conversation_id` | string | no | `"default"` | 1–64 chars, `^[A-Za-z0-9_-]+$`; use one id per chat thread, e.g. `chat-2026-11-26` |

```json
{ "message": "How can I improve my sleep?", "conversation_id": "default" }
```

**Response `200`:**

```json
{
  "result": "<assistant reply (markdown)>",
  "conversation_id": "default",
  "summary": "<updated conversation summary>",
  "message_count": 4,
  "updated_at": "2026-11-26T04:03:38.123456Z"
}
```

- `result` is the assistant reply (kept for symmetry with the other AI endpoints). Prefer it over `summary` for display.
- `summary` is a model-written (or heuristic fallback) summary of the entire conversation, ≤ 6,000 chars; the UI normally doesn't need to show it.
- `message_count` counts stored messages (user + assistant), i.e. it starts at `2` after the first turn and grows by `2` per call. It is **not** a token count.
- `updated_at` is UTC ISO-8601 with microseconds and `Z`.

**Errors:** `422` for a missing `message` or a `conversation_id` that violates the length/character rules; `500` for provider failures.

> One request = one model call that produces both the reply and the new summary (to stay within Lambda timeouts). If the model returns malformed JSON, the raw text is used as the reply and a heuristic summary is stored.

---

#### `GET /ai/chat`

Returns the stored history and summary for a conversation, oldest message first.

**Query parameters:**

| Parameter | Type | Default | Notes |
|---|---|---|---|
| `conversation_id` | string | `"default"` | Same rules as above |
| `limit` | int | `100` | `1`–`500`; returns the **most recent** N messages, still in ascending order |

```http
GET /ai/chat?conversation_id=default&limit=50
```

**Response `200`:**

```json
{
  "conversation_id": "default",
  "summary": "<rolling summary or \"\">",
  "message_count": 4,
  "updated_at": "2026-11-26T04:03:38.123456Z",
  "messages": [
    { "role": "user", "content": "How can I improve my sleep?", "created_at": "2026-11-26T04:03:30.000000Z" },
    { "role": "assistant", "content": "Here are a few ideas…", "created_at": "2026-11-26T04:03:38.000000Z" }
  ]
}
```

- `role` is `"user"` or `"assistant"`.
- `message_count` is the all-time count from the summary record, so it can exceed `messages.length` when `limit` is applied (or when storage was truncated).
- A brand-new conversation returns `summary: ""`, `message_count: 0`, `updated_at: null`, `messages: []` — not a `404`.

---

#### `DELETE /ai/chat`

Deletes every stored message for the conversation and its summary record.

**Query parameter:** `conversation_id` (default `"default"`, same rules).

```http
DELETE /ai/chat?conversation_id=default
```

**Response `200`:**

```json
{ "deleted": true, "conversation_id": "default" }
```

> Always succeeds, even for an unknown/empty conversation. Note that `deleted` is a **boolean** here, unlike the string ids returned by the other delete routes. Deletion iterates one DynamoDB query page (~1 MB), so an extremely long chat could leave older messages behind; clearing again removes the rest.

---

**Frontend chat flow:** keep the current `conversation_id` (e.g. `localStorage`); on mount call `GET /ai/chat` to restore messages; on send call `POST /ai/chat` and append the returned `result`; on "new chat" generate a fresh id (or call `DELETE /ai/chat` to reuse an id). No client-side history needs to be sent.

---

## 6. Error reference

| Status | Typical `detail` | Where |
|---|---|---|
| `400` | `email already registered` | `POST /auth/register` |
| `400` | `week_start must be YYYY-MM-DD`, `month must be YYYY-MM` | Reports |
| `400` | `week_start is required for weekly export`, `month is required for monthly export`, `period must be weekly or monthly` | `GET /reports/export` |
| `401` | `invalid credentials` | `POST /auth/login` |
| `401` | `invalid token`, `token expired` | Any protected endpoint |
| `403` | `Not authenticated` | Protected endpoint without a Bearer header |
| `404` | `user not found` | `/auth/me`, `/auth/profile` |
| `404` | `workout plan not found`, `workout not found`, `reminder not found` | Single-item GET/PUT routes |
| `404` | `no metrics found` | `GET /metrics/latest` |
| `422` | Validation detail array | Bad/missing body fields or query params (incl. `conversation_id` pattern on `/ai/chat`) |
| `500` | Provider/DynamoDB/Gemini error | External failures, e.g. invalid `/ai/insights` date |

---

## 7. Frontend checklist / gotchas

1. **Normalize numeric strings** once in your API layer (`Number(item.calories)`, `Number(item.target_value)`, etc.) before charts or progress bars.
2. **Don't use `sk`** for navigation — it is a storage key. Use `*_id` fields.
3. **Sort and filter client-side** — lists are unsorted and unpaginated. Usually sort logs/metrics/reminders by `date` descending.
4. **`GET /goals/progress` semantics:** calories sums all history, workouts counts all logs. Compute "today" values yourself if needed.
5. **`PUT /goals/{goal_id}` uses a query parameter** — a JSON body will be ignored and cause `422`.
6. **Create-then-refresh:** after POST/PUT/DELETE, refetch the affected list; mutations return only the single item (or a `deleted` marker).
7. **Deletes always report success** — fetch first if you need confirmation or a toast with the item name.
8. **Exercise library is public and static** — fetch once at startup and cache it. Its `exercise_id` is informational; logged exercises are free-form `{name, sets, reps, weight}` and are not validated against the library. A frontend picker built from `GET /workouts/exercises` is recommended.
9. **AI endpoints are slow and text-only** — spinners, disable double-submit, long timeout, render as markdown/plain text, optionally cache repeated prompts client-side. `POST /ai/chat` is the exception: its state lives on the server, so never cache it and always refetch history with `GET /ai/chat`.
10. **Reminders need frontend scheduling** — there is no push mechanism or webhook.
11. **No password/email change endpoint** — don't build that UI.
12. **CORS is wide open** — local dev from any origin works without a proxy.
13. **Token lifetime is 7 days with no refresh** — handle expiry by clearing storage and redirecting to login.
14. **BMI may be omitted** if no weight/height is available; don't assume the field exists on a metric entry.

---

## 8. Data model / storage reference (debugging aid)

Single DynamoDB table, partition key `user_id` (string), sort key `sk` (string). Sort-key prefixes:

| `sk` | Item | Main fields |
|---|---|---|
| `PROFILE` | User profile | `email`, `name`, `password` (bcrypt hash), `height_cm?`, `avatar_url?` |
| `WORKOUT#<uuid>` | Workout log | `workout_id`, `date`, `exercises[]` |
| `WORKOUT_PLAN#<uuid>` | Workout plan | `plan_id`, `name`, `week_start?`, `days[]` |
| `NUTRITION#<uuid>` | Nutrition entry | `entry_id`, `date`, `calories`, `protein`, `carbs`, `fat`, `water_ml` |
| `METRIC#<uuid>` | Metric entry | `metric_id`, `date`, `weight_kg?`, `height_cm?`, `bmi?`, `sleep_hours?`, `sleep_quality?`, `steps?` |
| `GOAL#<uuid>` | Goal | `goal_id`, `type`, `target_value` |
| `REMINDER#<uuid>` | Reminder | `reminder_id`, `title`, `reminder_type`, `message?`, `remind_at?`, `recurring`, `recurrence_pattern?`, `is_active` |
| `AI_CHAT#<conversation_id>#SUMMARY` | Chat summary | `conversation_id`, `summary`, `message_count`, `updated_at` |
| `AI_CHAT#<conversation_id>#MSG#<created_at>#<uuid>` | Chat message | `conversation_id`, `role` (`user`/`assistant`), `content`, `created_at` |

All reads are scoped by `user_id` (login is the exception: it scans for `PROFILE` + `email`), so one user cannot retrieve another user's items.
