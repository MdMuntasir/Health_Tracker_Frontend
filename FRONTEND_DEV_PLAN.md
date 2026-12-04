# Health Tracker — Frontend Development Plan

> **Build target:** a fully static Single Page App (SPA) deployable to **Cloudflare Pages** (free tier).
> **Backend contract:** [`BACKEND_API_SNAPSHOT.md`](./BACKEND_API_SNAPSHOT.md) — treat it as the single source of truth. Never invent fields or endpoints.
> **Visual design:** [`reference/`](./reference/) — open and study **all 8 images** before writing any UI. They cover eight pages (see **Appendix E** for the image→page map) and define layout, spacing, color, typography, card shapes, charts, drawers, and interaction patterns. When this plan and the reference disagree on *looks*, the reference wins; when the reference's *copy/semantics* conflict with the backend, the backend wins (also in Appendix E).

---

## How to use this document

This plan is written for a coding agent. Work **phase by phase, top to bottom**. Do not start a phase until the previous phase's **Done when** checklist passes. Every task is a checkbox — tick it as you go. Each phase ends with a runnable, visually coherent slice of the app.

**Non-negotiables**

1. The app is **100% static**. No server code, no SSR, no API routes, no secrets in the bundle. All backend calls happen from the browser.
2. The backend is already deployed and CORS is `*`, so call it **directly** from the browser via `VITE_API_BASE_URL`.
3. Match the reference UI closely: same sidebar structure, card style, spacing rhythm, chart style, and color language.
4. Every screen must handle **loading**, **empty**, and **error** states.
5. Use TypeScript everywhere. No `any` in API-facing code (normalize at the boundary instead).

---

## 0. Ground rules (apply to every phase)

### 0.1 Recommended stack

| Concern | Choice | Notes |
|---|---|---|
| Framework | **React 18 + Vite + TypeScript** | Static build to `dist/` |
| Styling | **Tailwind CSS v3.4** | Design tokens in `tailwind.config.ts` |
| Routing | **React Router v6** | `createBrowserRouter`, lazy routes |
| Server state | **TanStack Query v5** | Caching, refetch, mutations |
| Forms | **React Hook Form + Zod** | Validation + typed schemas |
| Charts | **Recharts** | Line/area/bar/donut — matches reference |
| Icons | **lucide-react** | Consistent line icons |
| Toasts | **sonner** | Success/error feedback |
| Markdown (AI) | **react-markdown + remark-gfm** | AI `result` is raw markdown/text |
| Dates | **date-fns** | `YYYY-MM-DD` helpers |
| Utilities | **clsx + tailwind-merge** | `cn()` helper |
| Notifications | Web Notifications API | Reminders are client-scheduled only |

Keep dependencies lean; do not add a component library (MUI/Chakra) — build primitives on Tailwind so the look matches the reference.

### 0.2 Cloudflare Pages specifics

- SPA fallback: create `public/_redirects` containing exactly:
  ```
  /*    /index.html   200
  ```
- Build command: `npm run build` · Output directory: `dist`
- Environment variable on Pages: `VITE_API_BASE_URL` (e.g. the deployed API Gateway URL). Local fallback: `http://localhost:8000`.
- Never commit `.env`. Ship `.env.example`.
- Do **not** use Node APIs (`fs`, `path`, `process`) in runtime code — only `import.meta.env`.

### 0.3 Backend conventions to encode in the API layer (do this once)

| Rule | Action |
|---|---|
| Many numbers arrive as **strings** (`calories`, `protein`, `water_ml`, `weight_kg`, `bmi`, `sleep_hours`, `steps`, `height_cm`, goal `target_value`) | Normalize with `toNum()` in the API layer before returning to components |
| Lists are **bare arrays**, unsorted, unpaginated | Sort client-side (usually date desc) |
| Every item has `sk` | **Ignore it.** Navigate by `*_id` |
| Dates are `YYYY-MM-DD`; months `YYYY-MM`; **no timezone** | Use date-fns, never `Date` UTC math for display |
| Errors are `{"detail": ...}`; 422 `detail` is an **array** | Central error parser → readable toast message |
| `PUT /goals/{id}` uses a **query param**, not a body | `?target_value=...` |
| No update endpoints for workout logs / nutrition / metrics | Edit = delete + recreate (or omit edit) |
| Deletes always "succeed" | Confirm in UI before delete; refetch after |
| Token = JWT, 7-day expiry, **no refresh** | On `401`, clear auth + redirect to `/login` |
| `/reports/export` returns **PDF bytes** | `fetch` → `blob()` → download with auth header |

### 0.4 Design system (derived from `reference/` — sample exact pixels before finalizing)

The eight screenshots share one coherent visual language. Encode it as tokens in `tailwind.config.ts` + `src/styles/tokens.css`. Values below are sampled from the images — verify by sampling before shipping.

**Palette**

| Token | Value (approx.) | Used for |
|---|---|---|
| `primary` | `#0E7C66` deep teal-green | Brand tile, primary buttons (Quick Add, New plan, Save), toggles-on, active states |
| `primary-soft` | `#E7F1EC` pale green | Active nav pill, selected type tiles, tinted icon tiles, hint rows |
| `accent-orange` | `#F18F2F` / `#EA7A1A` | Calories (ring, bars, badges), streak flame, workout reminders |
| `accent-blue` | `#3F82F6` | Water, steps bars, water chips |
| `accent-violet` | `#8B5CF6` | Fat macro, sleep line, sleep reminders |
| `accent-green` | `#22A45D` | Success, "Goal reached", 100% state, carbs |
| `accent-red` | `#E05252` | Negative deltas, overdue "Due…" badge |
| `surface` | `#FFFFFF` | Cards, sidebar, drawers |
| `bg` | `#F1F4F3` cool light gray | App background behind content |
| `border` | `#E4E9E7` (1px) | Card and input borders |
| `text` | `#1F2A33` headings · `#5B6B75` body · `#8FA0A8` muted | Slate-like scale |
| `ai-card` | deep teal gradient `#0B5E4F → #0E7C66` | AI Insight feature card, AI result accents |

**Typography** — Inter (or the reference's sans): page titles 26–28px/700; card hero values 28–32px/700; section titles 18–20px/600; body 14px; labels 12–13px/500 muted; uppercase micro-labels 11px/600 tracking-wide ("PERSONAL GUIDANCE", "ADD TO TODAY", "HEALTH TRACKER").

**Shape & elevation** — cards `rounded-[20px]` + 1px border + very soft shadow; inputs/buttons `rounded-xl` (12px); badges/icon tiles/pills `rounded-full`; iOS-style toggles 44×24 (primary when on); icon tiles 40–44px rounded-xl with ~10% tinted bg of their accent color.

**Layout**

- Sidebar ~264px white full-height: brand block (40px green rounded-xl tile with white heart-pulse icon, "Health Tracker" 16px/700, tagline "Small steps, stronger you" 12px muted) → nav items (15px/500, pale-green pill when active) → "PERSONAL GUIDANCE" micro-label → AI Coach, AI Planner, Profile → spacer → user row (36px initials-avatar circle, name 13px/600, email 12px muted, logout icon button).
- Page header inside content: title + muted subtitle `Wed, 5 Nov · {tagline}`; right: page's primary button + 36px initials avatar. **Exact taglines from the reference:** Dashboard "Your daily health snapshot" · Workouts "Build strength through consistency" · Plans "Plan your week with intention" · Nutrition "Fuel your best day" · Body Metrics "Understand your progress over time" · Goals "Keep your next milestone in sight" · Reminders "Stay gently on track" · Reports "See the bigger picture".
- Content: max-width ~1200–1400px, 24px padding, card grids with 12–16px gaps; most pages open with an intro block (h2 + one-line muted subtitle).

**Drawers (right-side panel ~480px)** — full-height white, slide-in; header = 22px/700 title + muted subtitle + ✕; sections separated by hairlines; 12px labels above inputs; tinted hint rows (info icon + text); footer = two ~half-width buttons: Cancel (light `#F1F5F9`) and Save (primary, leading ✓ icon). Used by: Log workout, Log meal, Log metrics, New/Edit reminder.

**Modals (centered, max-w-lg)** — rounded-2xl, 24–32px padding, title + subtitle + ✕. Used by: Create/Edit goal, Add exercise.

**Charts (Recharts)** — rounded bar tops, minimal grid, muted 12px axes, card-styled tooltips; teal line charts with dot markers; 3-color macro donut; dashed target/reference line; colored dot legends.

**Badges/pills** — rounded-full, 12px/600, tinted bg + darker text of the same hue (e.g. "65%", "3 saved plans", "Goal reached", "↑ 8% vs prior", "Avg 7,840", "{n} exercises").

Create **UI primitives** in `src/components/ui/`: `Button`, `IconButton`, `Card`, `StatCard`, `Input`, `Textarea`, `Select`, `Label`, `Field`, `Badge`, `ProgressBar`, `ProgressRing`, `Toggle`, `SegmentedControl`, `FilterChip`, `IconTile`, `Modal`, `Drawer`, `Tabs`, `Skeleton`, `EmptyState`, `PageHeader`, `Toast` (sonner wrapper). These are used by every later phase.

### 0.5 Routing map

| Route | Page | Auth |
|---|---|---|
| `/login` | Login | public |
| `/register` | Register | public |
| `/` | Dashboard | protected |
| `/workouts` | Workouts (logs + streak) | protected |
| `/plans` | Workout plans | protected |
| `/nutrition` | Nutrition | protected |
| `/metrics` | Body metrics | protected |
| `/goals` | Goals | protected |
| `/reminders` | Reminders | protected |
| `/reports` | Reports | protected |
| `/ai/coach` | AI Coach (chat) | protected |
| `/ai/planner` | AI Planner | protected |
| `/profile` | Profile | protected |
| `*` | NotFound | public |

Sidebar (exact reference structure): nav = **Dashboard, Workouts, Plans, Nutrition, Body Metrics, Goals, Reminders, Reports**, then the uppercase micro-label **PERSONAL GUIDANCE** with **AI Coach, AI Planner, Profile**. Bottom row: initials avatar + name + email + logout icon button.

### 0.6 Definition of Done (global)

- [ ] `npm run build` passes with zero TypeScript errors.
- [ ] No runtime `any`, no unhandled promise rejections.
- [ ] All protected routes redirect unauthenticated users to `/login`.
- [ ] Every list page has loading skeleton, empty state, and error state.
- [ ] Every mutation shows a success/error toast and refetches affected data.
- [ ] Layout is responsive at 360px, 768px, 1280px.
- [ ] UI matches the reference images (sidebar, cards, charts, color).

---

## Phase 1 — Foundation, Design System & Authentication

**Goal:** a deployable shell with the full visual language, routing, typed API client, and working auth.

**Build**

- [x] Scaffold Vite + React + TS; configure path alias `@/` → `src/`.
- [x] Install and configure Tailwind, PostCSS, fonts, and the design tokens from §0.4.
- [x] Create `cn()` utility, `formatDate`/`toISODate`/`startOfWeekISO`/`monthISO` helpers.
- [x] Build the app shell exactly per §0.4 layout spec: `AppLayout` (sidebar + header + `<Outlet/>`) — brand block ("Health Tracker" + "Small steps, stronger you"), nav with pale-green active pill, "PERSONAL GUIDANCE" section, user block (initials avatar derived from name, email, logout). Per-page header: title + `Wed, 5 Nov · {tagline}` subtitle + page primary action + avatar. Mobile: hamburger → slide-in drawer.
- [x] Build all UI primitives listed in §0.4.
- [x] Add `react-router` with lazy-loaded route stubs for every route in §0.5 and a `ProtectedRoute` guard.
- [x] **Types** in `src/types/api.ts`: `User`, `Workout`, `Exercise`, `WorkoutPlan`, `PlanDay`, `NutritionEntry`, `NutritionSummary`, `Metric`, `Goal`, `GoalProgress`, `Reminder`, `WeeklyReport`, `MonthlyReport`, `ChatMessage`, `ChatHistory`, `AiResult`.
- [x] **API client** in `src/lib/api.ts`:
  - [x] base URL from `import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8000"`.
  - [x] `request<T>()` that injects `Authorization: Bearer <token>`, sets JSON headers, parses errors (`detail` string or 422 array), throws typed `ApiError`.
  - [x] On `401`: clear token, redirect to `/login`.
  - [x] Normalization helpers (`toNum`, `toNumOrNull`, `normalizeNutrition`, `normalizeMetric`, `normalizeGoal`, `normalizeUser`) applied to every response.
  - [x] Typed endpoint functions grouped per domain (`authApi`, `workoutApi`, `planApi`, `nutritionApi`, `metricApi`, `goalApi`, `reminderApi`, `reportApi`, `aiApi`).
- [x] **Auth**: `AuthProvider` + `useAuth` (token + user in `localStorage` under one key), `login`, `register`, `logout`, `refreshMe`.
- [x] **Login** and **Register** pages (email/password/name/height) with Zod validation, inline errors, loading buttons, link between them. No reference screenshot exists for auth — design on-brand per §0.4: centered white card on the cool-gray bg, green brand tile, teal CTAs.
- [x] **Profile** page: show name/email/avatar; edit name, avatar URL, height via `PUT /auth/profile`; refetch `GET /auth/me`.
- [x] Add `public/_redirects`, `.env.example`, `README.md` (run/build/deploy), favicon + document title.
- [x] Query client defaults: `retry: 1`, sensible `staleTime`, global error handling.

**API used:** `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, `PUT /auth/profile`.

**Rules / gotchas**

- Register returns `{ access_token, user }` — log the user in immediately, no extra login call.
- `height_cm` returns as a string; normalize for display/inputs.
- Email/password cannot be changed — do not build that UI.
- Token expires in 7 days with no refresh — the `401` interceptor is the whole strategy.

**Done when**

- [x] User can register, log in, reload the page and stay logged in, edit profile, and log out.
- [x] Visiting a protected route while logged out redirects to `/login`; visiting `/login` while logged in redirects to `/`.
- [x] The empty shell (sidebar/header) is visually indistinguishable in style from the reference.
- [x] `npm run build` succeeds.

---

## Phase 2 — Dashboard

**Goal:** the reference's flagship screen — a live daily health snapshot.

**Build**

- [x] `useDashboard` hooks (TanStack Query) for: `GET /workouts/streak`, `GET /nutrition/summary?date=<today>`, `GET /metrics/latest`, `GET /goals/progress`, `GET /reminders?is_active=true`, `GET /metrics`, `GET /workouts`, `GET /nutrition?date=<today>`.
- [x] Page header: "Dashboard" + `Wed, 5 Nov · Your daily health snapshot`; right: **Quick Add** primary button opening an "ADD TO TODAY" dropdown (Log workout / Log meal / Add water / Log metrics, with icons) that opens the relevant drawer (stub now, wire in later phases) + initials avatar.
- [x] Greeting block: "Good morning, {first name}" (time-of-day aware) + "Here's your health snapshot for today."
- [x] **Four stat cards** (exact reference content):
  - [x] Workout Streak — "{n} days" hero value, "Longest: {n}" sub, orange flame icon tile, thin orange progress bar.
  - [x] Calories Today — "{used} / {goal}" + "kcal" caption, orange progress ring with %, "{pct}% of daily goal" sub.
  - [x] Water Today — "{used} / {goal} ml", blue progress bar, "{pct}% of daily goal" sub, "+ 250 ml" inline quick-add.
  - [x] Weight — "{n} kg" hero, "BMI {n}" pill badge, "↓ 0.6 kg" delta chip (green when trending toward the weight goal), scale icon tile.
- [x] **Today's Macros** card: header + "Balanced fuel for your goals" sub + "{total} g total" pill; three columns Protein / Carbs / Fat: "{used} g / {goal} g", tinted bar (teal / orange / violet), "{pct}% of goal".
- [x] **Weight Trend** card: "Last 30 days · kg" sub + delta pill (e.g. "-1.2 kg"), teal area/line chart from `GET /metrics`.
- [x] **Goals Progress** card: "View all" link; per-goal rows: label, "{current} / {target} {unit}", colored bar, "{pct}%".
- [x] **Today's Reminders** card: bell icon header; rows: type-tinted icon tile, title, "{time} · {type label}", iOS toggle (read-only now, wired in Phase 5).
- [x] **Last 7 Days** card: "Daily steps" sub + "Avg {n}" pill; blue rounded bars for the last 7 days (zero-filled).
- [x] **AI Insight** feature card: dark-teal gradient card, sparkle icon tile, "AI Insight of the week" micro-label, bold headline + 2–3 supporting lines from `POST /ai/insights` for the current week (user-triggered with loading + retry), "Show less / Show more" toggle.
- [x] Skeleton loaders for every card; graceful empty states ("No metrics yet", "No goals yet", …).
- [x] Goals for calories/water/macros: use `GET /goals/progress` when present; otherwise suggested defaults (2,200 kcal / 3,000 ml / 120P·250C·65F) explicitly labeled "Suggested goal" (Appendix E).

**API used:** listed above.

**Rules / gotchas**

- `GET /metrics/latest` returns **404 `no metrics found`** when empty — catch it and show an empty state, not an error toast.
- Goal `current_value` for **calories** sums all history and **workouts** counts all logs — do not present these as "today" numbers. Compute today's values from `/nutrition/summary` and `/workouts` filtered by date.
- `target_value` is a string — normalize.
- Chart data must be sorted ascending by date and zero-filled for missing days.
- AI insights endpoint is slow — generous timeout (30s), disable double-submit, render markdown.

**Done when**

- [x] Dashboard renders real backend data for a user with entries and degrades cleanly for a brand-new user.
- [x] Charts match reference styling (colors, grid, tooltips, rounded bars).
- [x] Quick Add menu opens the correct flows (or navigates).
- [x] No layout shift; responsive down to 360px.

---

## Phase 3 — Workouts (Logs + Plans)

**Goal:** log workouts, review history/streak, and build/edit weekly plans.

### 3A — Workouts page (`/workouts`)

- [x] Header: "Workouts" + "Build strength through consistency"; primary action "Log workout".
- [x] Two streak stat cards (`GET /workouts/streak`): "Current streak" — "{n}" hero + flame icon tile (orange) + "days" caption; "Longest streak" — "{n}" hero + trophy icon tile (amber) + "personal best" caption. Secondary chips: total workout days, last workout date.
- [x] **Workout History** section: "{count} sessions recorded" sub + right-aligned filter chips (This week / This month); session cards sorted date-desc: left category-tinted icon tile, "{Day}, {d Mon}" bold title, meta line "{n} exercises · {first exercise name}" (⚠ no duration/body-part in API — Appendix E), delete via kebab/hover + confirm → `DELETE /workouts/{id}` → refetch workouts + streak.
- [x] **Log Workout drawer** (reference layout): Date field (default today); section header "Exercises" + "Add sets, reps, and weight" + "{n} exercises" pill badge; per-exercise group card: "Exercise{n}" label + trash icon, name input, three-up row Sets / Reps / Weight kg (weight placeholder "Optional"); dashed full-width "+ Add exercise" button; footer: Cancel + "Save workout" (✓ icon) → `POST /workouts` → refetch.
- [x] **Exercise picker** (shared component, reused by the plan editor): search + category/muscle filters over cached `GET /workouts/exercises`; selecting fills the row.
- [x] Empty state ("No workouts yet — log your first session") + skeleton list.

### 3B — Plans page (`/plans`)

- [x] Header: "Workout Plans" + "Plan your week with intention"; primary "+ New plan"; avatar.
- [x] Intro block: "Your weekly plans" + "Keep your training simple, structured, and consistent." + "{n} saved plans" pill badge.
- [x] Two-column layout (stacks on mobile):
  - [x] **Saved plans** column with "Manage" link; plan cards: name (600), "Starts Mon, {d Mon}" or "No week start set", meta row "{d} days · {n} exercises" with calendar icon, **day strip** of 7 small rounded bars — colored (green/blue/orange) for days with exercises, muted for rest days; kebab menu (Edit / Delete with confirm → `DELETE /workouts/plans/{id}`).
  - [x] Dashed promo card: sparkle icon tile, "Need a fresh routine?" + "Ask AI Planner to build one for you." + "Create with AI ↗" link → `/ai/planner`.
  - [x] **Builder/edit surface** (route or panel): plan name + week-start inputs; "Weekly schedule" heading + "Tap a day to shape your week" sub; seven day columns (Mon–Sun) each listing exercise chips ("{name}", "{sets} × {reps} · {weight} kg", ✕ to remove) plus a dashed "+ Add exercise" chip; empty day = rest-day styling.
- [x] **Add exercise modal**: title "Add exercise" + "Adding to {Day}"; library search; result rows: name, "{muscle_group} · {equipment}" sub, category badge (Strength / Core / Cardio); Sets / Reps / Weight fields; full-width primary "Add to {Day}".
- [x] Save → `POST /workouts/plans` (create) or `PUT /workouts/plans/{id}` (edit); footer note "Rest days are part of the plan, not a pause from it." + "Last saved {relative time}" indicator after save.
- [x] Empty state + skeleton.

**API used:** `GET /workouts/exercises`, `GET /workouts`, `POST /workouts`, `GET /workouts/{id}`, `DELETE /workouts/{id}`, `GET /workouts/streak`, `GET/POST/PUT/DELETE /workouts/plans`.

**Rules / gotchas**

- Exercise library is **public** and static — fetch once, cache (long `staleTime`), reuse everywhere.
- Logged exercises are **free-form** `{name, sets, reps, weight?}` — not validated against the library. Omit `weight` rather than sending `0`/`null` unless the user enters it.
- No workout update endpoint — edit = delete + recreate; expose delete only (or a "recreate" flow).
- Plans are unsorted — sort by `week_start`/name client-side.
- Plan `days` items are `{ day_of_week: string, exercises: Exercise[] }`; keep `day_of_week` as full day names for consistency.

**Done when**

- [x] A user can log a workout, see it in history, and see the streak update.
- [x] A user can create, edit, and delete a weekly plan with multiple days/exercises.
- [x] Exercise picker is fast and searchable; forms validate (positive sets/reps).
- [x] All mutations toast + refetch.

---

## Phase 4 — Nutrition & Body Metrics

**Goal:** the daily fuel view and the body/health tracking view.

### 4A — Nutrition page (`/nutrition`)

- [x] Header: "Nutrition" + "Fuel your best day"; primary action "Log meal".
- [x] Intro block: "Daily nutrition" + "A clear view of what is powering you today."
- [x] Date selector (default today) driving all queries.
- [x] **Summary cards** (`GET /nutrition/summary?date=`): Calories — hero value + orange ring with %, "of {goal} kcal" sub; Protein — "{n} g" hero + "of {goal} g goal" sub + teal bar + icon tile; Carbs — green bar; Fat — violet bar; Water — blue card with ml total.
- [x] **Macro split** card: donut (teal protein / green carbs / violet fat) + legend with percentages + one-line tip paragraph (e.g. "You're close to your protein goal…").
- [x] **Today's Entries** card: title + "Everything logged for {Day, d Mon}"; table columns "Time or label" / Calories / Protein / Carbs / Fat / Water / delete; rows with icon tile + label. ⚠ API has no label or timestamp (Appendix E): render generic labels ("Entry 1…n") or a local non-persisted label input — never fabricate times.
- [x] **Log meal drawer** (reference layout): Date; "Entry label" input (local only); side-by-side "Calories" (kcal suffix) + "Water" (ml, optional); tinted hint row "For water only, leave macros at 0."; three-up Protein / Carbs / Fat (g suffixes); footer Cancel + "Save entry" (✓) → `POST /nutrition` → refetch entries + summary.
- [x] Water quick-add "+ 250 ml" (creates a water-only entry).
- [x] Empty state + skeleton.

### 4B — Body Metrics page (`/metrics`)

- [x] Header: "Body Metrics" + "Understand your progress over time"; primary action "Log metrics".
- [x] Intro block: "Latest measurements" + "Your most recent health signals at a glance."
- [x] **Latest cards** (`GET /metrics/latest`, handle 404): Weight — "{n} kg" hero + "{±x} kg this month" delta + "Latest entry: {d Mon}"; Height — "{n} cm" + "Profile measurement" sub with home icon; BMI — "{n}" + condition badge (Normal / Underweight / Overweight / Obese) + latest-entry caption.
- [x] **Progress over time** card: 7D/30D segmented range toggle; metric tabs (Weight / BMI / Sleep / Steps); hero value + delta line ("↓ 1.2 kg from 30 days ago"); teal line chart with dot markers (tab/range switch slices or refetches `GET /metrics`).
- [ ] **History** table: Date / Weight (kg) / BMI / Sleep (h) / Steps / delete (`DELETE /metrics/{id}`), sorted date-desc.
- [x] **Log metrics drawer** (reference layout): Date*; side-by-side Weight (kg) + Height (cm, helper "Leave blank to use your profile height."); Sleep hours; Sleep quality segmented control (Poor / Fair / Good / Excellent); Steps; live **"Estimated BMI {n}"** preview card (green tint, activity icon) computed client-side from weight + height; footer Cancel + "Save" (✓) → `POST /metrics` → refetch.
- [x] Empty state + skeleton.

**API used:** `POST/GET /nutrition`, `GET /nutrition/summary`, `DELETE /nutrition/{id}`, `POST/GET /metrics`, `GET /metrics/latest`, `DELETE /metrics/{id}`.

**Rules / gotchas**

- Nutrition/metrics fields return as **strings** — normalize before math/charts.
- **There is no meal-label or timestamp field** in nutrition entries. Do not build a "Breakfast/Lunch/Dinner" or time-of-day UI that expects persistence — display entries by row order/values only. (If a label is desired, keep it local-only and clearly non-persistent, or omit it.)
- BMI is computed server-side only when weight + height exist; it may be **absent** — guard the UI.
- No update endpoints for nutrition/metrics — delete + recreate.
- `GET /metrics/latest` 404 = empty, not an error.

**Done when**

- [x] User can log a meal, see totals/macros update, and delete an entry.
- [ ] User can log body metrics, see charts populate, and delete entries.
- [x] Charts and donut visually match the reference.
- [x] All numeric strings are normalized (no `"650.0"` leaking into UI math).

---

## Phase 5 — Goals, Reminders & Reports

**Goal:** goal tracking, reminder management (with client-side scheduling), and report export.

### 5A — Goals page (`/goals`)

- [x] Header: "Goals" + "Keep your next milestone in sight"; primary "+ New goal".
- [x] Intro block: "Your goals" + "A little progress each day adds up." + status pill "{a} active · {r} reached".
- [x] **Goal cards** (2-col grid, `GET /goals/progress`): icon tile per type (scale / flame / dumbbell / shoe), "{Type} goal" title + short sub copy; hero "{current} / {target} {unit}"; large % (green at 100%, orange for calories, teal otherwise); colored progress bar; top-right pencil (edit target) + trash (delete with confirm); "Goal reached" sparkle badge + "Keep it going" caption at 100%.
- [x] **Create/Edit goal modal**: "Create goal" + "Choose a target that keeps you moving."; Goal type = four selectable tiles (Weight / Calories / Workouts / Steps, icons, tinted selected state); "Target value" input with unit suffix (kg / kcal / sessions / steps); helper "You can edit this target anytime."; footer Cancel + "Create goal" (✓). Edit variant: "Edit target" → `PUT /goals/{id}?target_value=` (**query param, not body**) → refetch.
- [x] **"How progress is calculated"** explainer card with copy aligned to the BACKEND (not the reference's "daily total"): Weight and steps use your latest entry · Calories use your logged nutrition total · Workouts use your logged sessions. Include the reference's empty-state copy "No goals yet. Set your first goal."
- [x] Empty state + skeleton; handle `current_value: null`.

### 5B — Reminders page (`/reminders`)

- [x] Header: "Reminders" + "Stay gently on track"; primary action "New reminder".
- [x] Intro block: "Your reminders" + "Simple nudges for the habits that matter."
- [x] Filter chips with counts: "All {n}" / "Active {n}" / "Inactive {n}" (client-side filter; optionally `GET /reminders?is_active=`).
- [x] **Reminder cards**: left type-tinted icon tile (water=blue, nutrition=teal, sleep=violet, workout=orange, other=slate); title (600) + description muted; right: iOS toggle (`PUT /reminders/{id}` `{is_active}`) + pencil edit; chip row: clock chip ("Today, 6:30 PM" or "Every day, 12:30 PM") + recurrence chip (Daily / Weekly / Weekdays); orange "Due {x} ago" badge when overdue; inactive cards dimmed.
- [x] **New/Edit reminder drawer** (reference layout): Title; Type select (Workout / Water / Nutrition / Sleep / Custom); Message (optional); side-by-side Date + Time pickers; tinted "Recurring" toggle row ("Repeat this reminder automatically"); "Recurrence pattern" select (Daily / Weekly / Weekdays / Custom) shown when recurring; tinted "Active" toggle row ("Show this reminder in your day"); footer Cancel + "Save reminder" (✓).
- [x] Store `remind_at` as local ISO `YYYY-MM-DDTHH:mm`; render friendly chips.
- [x] **Client-side scheduling:** request Notification permission on demand; while the app is open, check `remind_at` + recurrence on an interval and fire browser notifications (backend sends nothing — document this in the UI).
- [x] Delete with confirm → `DELETE /reminders/{id}`; empty state + skeleton.

### 5C — Reports page (`/reports`)

- [x] Header: "Reports" + "See the bigger picture"; header-right "Export PDF" button (download icon).
- [x] Toolbar: Weekly/Monthly segmented toggle + ‹ › arrow buttons + center pill "Week of {d Mon} – {d Mon yyyy}" / "{MMMM yyyy}".
- [x] **Six stat cards** with trend badges: Avg Calories ("{n} kcal"), Workouts Completed ("{n}"), Total Workouts ("{n}"), Avg Sleep ("{n} h"), Avg Steps ("{n}"), Avg Weight ("{n} kg"); "↑ {x}% vs prior"-style badges computed client-side by also fetching the **previous** period (Appendix E); direction colors sensible (weight-down = green).
- [x] **Calories per day** card: orange rounded bars Mon–Sun + dashed target line at the calorie goal + "Goal {n} kcal" badge + legend (Calories / Target). Data: per-day totals via `GET /nutrition?date=` for each day of the range (parallel calls).
- [x] **Steps and Sleep** card: blue bars (steps) + violet line (sleep, secondary axis) combo chart, legend, footnote "Average {n} steps and {n} hours of sleep".
- [x] **Workout completion** card: "{pct}%" hero + "You completed {n} of {m} planned sessions"; seven day circles Mon–Sun (✓ = logged workout, – = planned rest / missed) computed from plan days vs logged workouts (Appendix E); hide the card when no plan covers the period.
- [x] **Branded report preview** card mimicking the PDF: green logo tile + "HEALTH TRACKER" micro-label + "Weekly Health Report" title + "Week of … · Prepared for {name}"; stats row; "This week's reflection" short paragraph; "Export preview" affordance; dashed "No data for this period — New accounts will see this hint until enough entries are recorded." hint when the range is empty.
- [x] **Export PDF** → authenticated `fetch('/reports/export?...')` → `blob()` → download; parse `Content-Disposition` filename; success toast "Report downloaded — Weekly health report is ready."; handle 400/422 with clear messages.
- [x] Empty/zero states when the range has no data.

**API used:** `GET/POST/PUT/DELETE /goals`, `GET /goals/progress`, `GET/POST/PUT/DELETE /reminders`, `GET /reports/weekly`, `GET /reports/monthly`, `GET /reports/export`.

**Rules / gotchas**

- Goal update **must** use the query param; a JSON body returns `422`.
- Goal update doesn't verify existence — always edit from the fetched list.
- Reports averages divide by **entry count**, not days; missing categories are `0` — label accordingly.
- Reminders persist no scheduling; all notification logic is client-side.
- PDF export needs the `Authorization` header — plain `<a href>` will not work.

**Done when**

- [x] Goals can be created, retargeted (via query param), and deleted; progress renders correctly for all four types.
- [x] Reminders can be created/edited/toggled/deleted; in-app notification fires at the set time while the app is open.
- [x] Weekly and monthly reports load and the PDF downloads successfully.
- [x] Every mutation toasts + refetches.

---

## Phase 6 — AI Suite

**Goal:** the three AI generators and the persistent AI Coach chat.

> No reference screenshot exists for the AI pages (or Profile/NotFound) — extend the established language from §0.4: white cards on the cool-gray bg, teal primary, tinted icon tiles, right-side drawers. Reuse the dark-teal "AI Insight" card styling from the Dashboard for AI result panels.

### 6A — AI Planner (`/ai/planner`)

- [x] Tabbed UI: **Workout Plan**, **Diet Plan**, **Weekly Insights**.
- [x] Workout form: goal, fitness_level, recent_activity (all required) → `POST /ai/workout` → render markdown result.
- [x] Diet form: calorie_goal, protein_g, carbs_g, fat_g → `POST /ai/diet` → render markdown. Prefill from goals/nutrition where sensible.
- [x] Insights form: week_start_date (validate `YYYY-MM-DD` **client-side** — backend 500s on bad format) → `POST /ai/insights` → render markdown.
- [x] Result panel: markdown rendering, copy-to-clipboard, regenerate, and a "Save as plan" affordance for workout results (optional: parse or let user copy into plan editor).
- [x] Loading states with 30s timeout, disabled submit, friendly error on `500`.

### 6B — AI Coach chat (`/ai/coach`)

- [x] Persist `conversation_id` in `localStorage` (pattern `^[A-Za-z0-9_-]+$`, 1–64 chars); default to a generated id like `chat-<timestamp>`.
- [x] On mount: `GET /ai/chat?conversation_id=&limit=100` → render history (oldest → newest).
- [x] Message list with user/assistant bubbles, timestamps, markdown for assistant, typing indicator.
- [x] Send: append optimistic user message → `POST /ai/chat` `{ message, conversation_id }` → append `result` → refetch/scroll. Disable double-submit; 30s timeout.
- [x] **New chat**: generate a fresh conversation id (or `DELETE /ai/chat?conversation_id=` then reuse) and clear the view.
- [x] **Clear chat**: `DELETE /ai/chat?conversation_id=` with confirm.
- [x] Handle brand-new conversation (`messages: []`, `summary: ""`, `updated_at: null`) without error.
- [x] Sidebar/quick actions linking to planner; matches reference AI cards.

**API used:** `POST /ai/workout`, `POST /ai/diet`, `POST /ai/insights`, `POST/GET/DELETE /ai/chat`.

**Rules / gotchas**

- `result` is **raw Gemini markdown/text** — render as markdown, never JSON-parse.
- AI endpoints are slow and may retry up to ~8s — 30s timeout, spinner, no double-submit.
- Chat state lives on the server; **never cache** chat responses; always restore via `GET /ai/chat`.
- `message_count` counts stored messages (starts at 2), not tokens — don't display it as such.
- Validate `week_start_date` before calling insights (backend throws 500 on bad input).
- `DELETE /ai/chat` returns `{ deleted: true }` (boolean) — different from other deletes.

**Done when**

- [x] All three generators produce rendered markdown with proper loading/error handling.
- [x] Chat history survives reload; sending works; new chat and clear chat work.
- [x] Invalid insights date is blocked client-side.

---

## Phase 7 — Polish, QA & Cloudflare Deployment

**Goal:** production-grade finish and a live static deployment.

**Build**

- [x] Responsive audit: sidebar → mobile drawer, tables → stacked cards, charts resize, drawers full-width on mobile.
- [x] Loading skeletons everywhere; consistent empty states with helpful CTAs.
- [x] Error boundary + global query error handling; retry buttons.
- [x] Toast coverage for every mutation (create/update/delete/export/AI).
- [x] Accessibility: focus rings, labels tied to inputs, keyboard-accessible modals/drawers (Esc to close, focus trap), `aria-*` on progress bars.
- [x] Performance: lazy-load routes, memoize chart data, tune `staleTime`, prefetch exercise library, avoid layout shift.
- [x] Meta: title, description, OG tags, favicon, `theme-color`, 404 page.
- [x] Add `.env.example` with `VITE_API_BASE_URL`; document Pages env var.
- [x] Add `public/_redirects` (verify) and optional `wrangler.toml` for Pages.
- [x] **QA pass** against the full endpoint matrix below.
- [x] Final visual QA side-by-side with each reference image; fix spacing/color/radius mismatches.
- [x] Update `README.md` with setup, scripts, env, and deploy steps.

**QA checklist (must pass)**

- [x] Auth: register, login, me, profile update, 401 redirect, 403 handling.
- [x] Workouts: streak, log, list, get, delete, exercise filters.
- [x] Plans: create/list/get/update/delete with multi-day schedules.
- [x] Nutrition: log, list by date, summary, delete; numeric normalization.
- [ ] Metrics: log, list, latest (incl. 404 empty), delete; BMI optional. (Delete remains unsupported by the deployed API — D16; the UI omits the affordance and this item stays pending backend support.)
- [x] Goals: create/list/progress/update-via-query-param/delete.
- [x] Reminders: create/list(filter)/get/update/toggle/delete; notification scheduling.
- [x] Reports: weekly, monthly, PDF export download.
- [x] AI: workout, diet, insights (date validation), chat send/history/clear.
- [x] Cross-cutting: loading/empty/error states, mobile layout, build passes.

**Cloudflare Pages deploy steps**

1. Push repo to GitHub.
2. Cloudflare Dashboard → Pages → Connect to Git → select repo.
3. Framework preset: **Vite**. Build command `npm run build`. Output directory `dist`.
4. Add environment variable `VITE_API_BASE_URL=<deployed API base URL>`.
5. Deploy. Confirm deep links work (thanks to `_redirects`) and API calls succeed (CORS is open).

**Done when**

- [ ] The app is deployed on Cloudflare Pages and every QA item passes in production.
- [x] Deep links (e.g. `/nutrition`) load directly without 404.
- [ ] Build is green and the UI matches the reference across desktop and mobile.

---

## Appendix A — Suggested file tree

```
src/
  components/
    layout/        AppLayout, Sidebar, Header, MobileNav
    ui/            Button, Card, StatCard, Input, Select, Drawer, Modal,
                   ProgressBar, ProgressRing, Skeleton, EmptyState, Tabs, Badge
    charts/        WeightTrend, StepsBar, MacroDonut, MetricTrend
    workouts/      WorkoutDrawer, ExercisePicker, WorkoutHistoryItem, StreakCards
    plans/         PlanCard, PlanEditor, DayColumn
    nutrition/     MealDrawer, NutritionSummary, EntriesTable
    metrics/       MetricDrawer, MetricHistory
    goals/         GoalCard, GoalDialog
    reminders/     ReminderCard, ReminderDialog
    ai/            ChatBubble, ChatComposer, AiResultPanel, PlannerForm
  hooks/           useAuth, useDashboard, useWorkouts, usePlans, useNutrition,
                   useMetrics, useGoals, useReminders, useReports, useChat
  lib/             api.ts, auth.ts, dates.ts, cn.ts, notifications.ts, queryClient.ts
  pages/           Login, Register, Dashboard, Workouts, Plans, Nutrition, Metrics,
                   Goals, Reminders, Reports, AiCoach, AiPlanner, Profile, NotFound
  providers/       AuthProvider, QueryProvider
  types/           api.ts
  styles/          index.css, tokens.css
  App.tsx, main.tsx, router.tsx
public/            _redirects, favicon, og-image
```

## Appendix B — Endpoint → UI mapping

| Endpoint | Used on |
|---|---|
| `POST /auth/register`, `POST /auth/login` | Login/Register |
| `GET /auth/me`, `PUT /auth/profile` | Profile, App shell |
| `GET /workouts/exercises` | Workout/Plan exercise pickers (cached) |
| `GET /workouts/streak` | Dashboard, Workouts |
| `POST/GET /workouts`, `GET/DELETE /workouts/{id}` | Workouts |
| `GET/POST/PUT/DELETE /workouts/plans` | Plans |
| `POST/GET /nutrition`, `GET /nutrition/summary`, `DELETE /nutrition/{id}` | Nutrition |
| `POST/GET /metrics`, `GET /metrics/latest`, `DELETE /metrics/{id}` | Metrics, Dashboard charts |
| `POST/GET/PUT/DELETE /goals`, `GET /goals/progress` | Goals, Dashboard |
| `GET/POST/PUT/DELETE /reminders` | Reminders, Dashboard |
| `GET /reports/weekly`, `GET /reports/monthly`, `GET /reports/export` | Reports |
| `POST /ai/workout`, `POST /ai/diet`, `POST /ai/insights` | AI Planner, Dashboard insight |
| `POST/GET/DELETE /ai/chat` | AI Coach |

## Appendix C — Normalization helper sketch

```ts
export const toNum = (v: unknown, fallback = 0): number => {
  const n = typeof v === "number" ? v : parseFloat(String(v ?? ""));
  return Number.isFinite(n) ? n : fallback;
};

export const toNumOrNull = (v: unknown): number | null => {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "number" ? v : parseFloat(String(v));
  return Number.isFinite(n) ? n : null;
};

// Apply at the API boundary, e.g.:
const normalizeNutrition = (e: any): NutritionEntry => ({
  ...e,
  calories: toNum(e.calories),
  protein: toNum(e.protein),
  carbs: toNum(e.carbs),
  fat: toNum(e.fat),
  water_ml: toNum(e.water_ml),
});
```

## Appendix D — Tricky calls (copy-paste references)

```ts
// Goal update — query param, NOT body
await api.put(`/goals/${goalId}?target_value=${encodeURIComponent(target)}`);

// PDF export — authenticated blob download
const res = await fetch(`${BASE}/reports/export?period=weekly&week_start=${weekStart}`, {
  headers: { Authorization: `Bearer ${token}` },
});
if (!res.ok) throw new ApiError((await res.json()).detail, res.status);
const blob = await res.blob();
const url = URL.createObjectURL(blob);
const a = document.createElement("a");
a.href = url;
a.download = "weekly-report.pdf";
a.click();
URL.revokeObjectURL(url);
```

## Appendix E — Reference image map & reference-vs-backend discrepancies

### Image → page map (`reference/`)

| Image | Page shown |
|---|---|
| `…9.46.36 AM.jpeg` | Dashboard (full desktop) |
| `…9.46.36 AM (1).jpeg` | Workouts + Log workout drawer |
| `…9.46.37 AM.jpeg` | Nutrition + Log meal drawer |
| `…9.46.37 AM (1).jpeg` | Workout Plans + Add exercise modal |
| `…9.46.38 AM (1).jpeg` | Goals + Create goal modal |
| `…9.46.38 AM.jpeg` | Body Metrics + Log metrics drawer |
| `…9.46.39 AM (1).jpeg` | Reports (weekly) |
| `…9.46.39 AM.jpeg` | Reminders + New reminder drawer |

No reference exists for Login/Register, Profile, AI Coach, AI Planner, or NotFound — design them by extending the established language (§0.4).

### Discrepancies: follow the BACKEND, adapt the copy

| Reference shows | Backend reality | What to build |
|---|---|---|
| Workout history rows with "42 min" duration and "Upper body" focus | Workout logs store only `date` + `exercises[]` — no duration/body-part | Meta line = "{n} exercises · {first exercise name}". Never fake durations. |
| Nutrition entries with "Time or label" ("Breakfast · 8:10 AM") | Nutrition entries store only date + macros/water | Generic labels ("Entry 1…n") or local non-persisted labels; no timestamps. |
| Goals copy "Calories use your daily total" / "Resets at midnight" | `GET /goals/progress` sums calories across **all history** | Keep backend semantics; copy = "Calories use your logged total". Skip "resets at midnight". |
| Reports "↑ 8% vs prior" trend badges | API returns only the requested period | Fetch the previous period too and compute deltas client-side; hide badge when prior period is 0. |
| Reports "Workout completion 4 of 5 planned sessions" + day circles | API has no plan-vs-actual join | Compute client-side from `GET /workouts/plans` + `GET /workouts` for the range; hide when no plan covers it. |
| Reports "Calories per day" chart | No per-day summary endpoint | Fetch `GET /nutrition?date=` for each day of the range in parallel. |
| Dashboard fixed goals (2,200 kcal, 3,000 ml water) | Goals come only from `GET /goals` | Use the user's goals when present; otherwise show suggested defaults explicitly labeled "Suggested goal". |
| Metrics "Height 175 cm — Profile measurement" | `height_cm` may come from the metric entry or fall back to the profile | Label the source truthfully ("Profile" vs "Entry"). |

---

**End of plan.** Build in order; keep each phase shippable; let the reference images drive every visual decision.
