# Health Tracker — Frontend

A calm, responsive health dashboard built as a **100% static SPA**. It talks directly to the
deployed FastAPI backend from the browser, so there is no server code, no SSR, and no secret in
the bundle.

Built with React 18 + Vite + TypeScript, Tailwind CSS 3.4, React Router 6, TanStack Query 5,
React Hook Form + Zod, Recharts, lucide-react, sonner, react-markdown, and date-fns.

## Requirements

- Node.js 20+ (developed on Node 25)
- npm 10+

## Getting started

```bash
npm install
cp .env.example .env     # already present in this workspace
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

If `VITE_API_BASE_URL` is not set, the client falls back to `http://localhost:8000`.
Never commit `.env` — it is gitignored.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the Vite development server. |
| `npm run build` | Type-check with `tsc --noEmit`, then build to `dist/`. |
| `npm run preview` | Preview the production build locally. |
| `npm run typecheck` | Type-check only. |

## Deployment — Cloudflare Pages

1. Push the repository to GitHub.
2. Cloudflare Dashboard → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
3. Select the repository and the default branch (`main`).
4. Framework preset: **Vite**.
5. Build command: `npm run build`.
6. Build output directory: `dist`.
7. Add the environment variable `VITE_API_BASE_URL` with the deployed API URL.
8. Deploy.

Deep links work because `public/_redirects` contains the SPA fallback:

```
/*    /index.html   200
```

## Project structure

```
src/
  components/
    auth/      AuthShell, ProtectedRoute
    layout/    AppLayout, Sidebar, MobileNav, PageActions, PhasePlaceholder
    ui/        Design-system primitives (Button, Card, Drawer, Modal, …)
  hooks/       useAuth
  lib/         api, authStorage, cn, dates, queryClient, routes
  pages/       Login, Register, Profile + phase stubs
  providers/   AuthProvider, QueryProvider
  styles/      index.css, tokens.css
  types/       api.ts
  App.tsx, main.tsx, router.tsx
public/        _redirects, favicon.svg
```

## Notes

- Auth state (token + user) is stored under a single `localStorage` key,
  `health-tracker-auth`. A `401` from any protected request clears it and redirects to `/login`.
- The JWT lasts 7 days and there is no refresh endpoint.
- Numeric API fields such as `height_cm`, `calories`, and `target_value` arrive as strings and
  are normalized in `src/lib/api.ts` before they reach components.
- Email and password cannot be changed through the API; the Profile page only edits name,
  avatar URL, and height.
