# Health Tracker — Frontend

A calm, responsive health dashboard built as a **100% static Single Page App**. It talks directly
to the deployed FastAPI backend from the browser, so there is no server code, no SSR, and no secret
in the bundle.

Built with React 18 + Vite + TypeScript, Tailwind CSS 3.4, React Router 6, TanStack Query 5,
React Hook Form + Zod, Recharts, lucide-react, sonner, react-markdown, and date-fns.

## Requirements

- Node.js 20+ (developed on Node 25)
- npm 10+
- A running Health Tracker API (the deployed URL is configured in `.env.example`)

## Getting started

```bash
npm install
cp .env.example .env     # or create .env with VITE_API_BASE_URL
npm run dev
```

The dev server runs at <http://localhost:5173>.

### Environment

| Variable | Description |
|---|---|
| `VITE_API_BASE_URL` | Base URL of the Health Tracker API, without a trailing slash. |

`.env.example` documents both the deployed backend and the local fallback:

```dotenv
# Deployed
VITE_API_BASE_URL=https://4n6s34wjkxz643aru7v3wvdur40jqfbl.lambda-url.ap-south-1.on.aws

# Local backend (uvicorn app.main:app --port 8000)
# VITE_API_BASE_URL=http://localhost:8000
```

If `VITE_API_BASE_URL` is not set, the client falls back to `http://localhost:8000`. The variable is
read at **build time** by Vite. Never commit `.env` — it is gitignored. Only `VITE_*` values are
exposed to the browser, and they must never contain secrets.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the Vite development server. |
| `npm run build` | Type-check with `tsc --noEmit`, then build to `dist/`. |
| `npm run preview` | Preview the production build locally (use this to check deep links). |
| `npm run typecheck` | Type-check only. |

## Deployment — Cloudflare Pages

1. Push the repository to GitHub.
2. Cloudflare Dashboard → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
3. Select the repository and the default branch (`main`).
4. Framework preset: **Vite**.
5. Build command: `npm run build`.
6. Build output directory: `dist`.
7. Add the environment variable `VITE_API_BASE_URL` with the deployed API URL
   (Settings → Environment variables → Production **and** Preview).
8. Deploy.

Deep links work because `public/_redirects` contains the SPA fallback:

```text
/*    /index.html   200
```

The file is copied to `dist/_redirects` by Vite. The backend CORS policy allows browser calls from
any origin, so no proxy or Pages Function is required.

### Do not add a `wrangler.toml`

This project intentionally ships **no** `wrangler.toml`. Cloudflare Pages has a known behavior where
a Pages `wrangler.toml` causes dashboard environment variables to stop being injected into the build
(the build log shows `Build environment variables: (none found)`). For this Vite app that means
`VITE_API_BASE_URL` becomes undefined and the bundle falls back to `http://localhost:8000`.

Keep the build configuration in the Pages dashboard instead:

- Build command: `npm run build`
- Build output directory: `dist`
- Environment variable: `VITE_API_BASE_URL` (Production **and** Preview)

For a manual CLI deploy, export the variable in the shell and deploy without a Wrangler config:

```bash
export VITE_API_BASE_URL="https://4n6s34wjkxz643aru7v3wvdur40jqfbl.lambda-url.ap-south-1.on.aws"
npm run build
npx wrangler pages deploy dist --project-name health-tracker-frontend
```

Wrangler authentication is required for a live deploy; CI/CD through the Pages Git integration is
the recommended path.

## Project structure

```text
src/
  components/
    ai/          Planner forms, result panel, chat bubbles/composer, coach rail
    auth/        AuthShell, ProtectedRoute, PublicOnlyRoute
    charts/      Weight trend, steps bars, metric line chart, shared tooltip
    dashboard/   Stat cards, macros/weight, goals, reminders, steps, AI insight
    goals/       Goal cards, create/edit dialog, explainer
    layout/      AppLayout, Sidebar, MobileNav, PageActions
    metrics/     Latest measurements, progress chart, history, log drawer
    nutrition/   Summary cards, macro split, entries table, log-meal drawer
    plans/       Saved plans, plan builder, add-exercise modal
    reminders/   Reminder cards, drawer, notification hint
    reports/     Toolbar, stat cards, charts, completion, PDF preview
    system/      Top-level ErrorBoundary
    ui/          Design-system primitives (Button, Card, Drawer, Modal, Tabs, …)
    workouts/    Streak cards, history, log drawer, exercise picker
  hooks/         Auth, dashboard, workouts, plans, nutrition, metrics, goals,
                 reminders, reports, AI, focus trap, query helpers
  lib/           API client, auth storage, dates, formatters, domain helpers,
                 notifications, query client, route metadata
  pages/         Login, Register, Dashboard, Workouts, Plans, Nutrition, Metrics,
                 Goals, Reminders, Reports, AiCoach, AiPlanner, Profile,
                 NotFound, RouteError
  providers/     AuthProvider, QueryProvider
  styles/        index.css, tokens.css
  types/         api.ts
  App.tsx, main.tsx, router.tsx
public/          _redirects, favicon.svg
```

All routes except `/login`, `/register`, and the 404 page are protected. Route components are
lazy-loaded; the shared shell, auth, and error boundary load eagerly.

## Behaviour notes

- Auth state (token + user) is stored under a single `localStorage` key,
  `health-tracker-auth`. Any `401`/`403` from a protected request clears it and redirects to `/login`.
- The JWT lasts 7 days and there is no refresh endpoint.
- Numeric API fields such as `height_cm`, `calories`, and `target_value` arrive as strings and are
  normalized in `src/lib/api.ts` before they reach components or charts.
- Email and password cannot be changed through the API; the Profile page only edits name, avatar URL,
  and height.
- Reminders are client-scheduled only. The backend stores reminder data but sends no notifications;
  the app checks due reminders on a short interval while it is open and falls back to in-app toasts
  when browser notifications are unavailable or blocked.
- The deployed API currently exposes **no `DELETE /metrics/{id}`** route, so the Body Metrics history
  is intentionally read-only and says so. Logging and charting still work. Re-enable deletion when
  the route ships.
- AI endpoints can take 5–15 seconds; the client uses a 30-second timeout. The backend occasionally
  returns a `5xx` without CORS headers on `POST /ai/chat`; the UI restores the draft and lets the
  user retry rather than claiming success.
- The backend has no account-deletion endpoint, so test accounts created during QA cannot be removed
  from the app.
