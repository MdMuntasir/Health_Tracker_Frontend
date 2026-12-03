# Decisions — FRONTEND_DEV_PLAN.md

Captured 2026-12-03. BINDING for every unit session. Do not re-open without user instruction.

| ID | Topic | Unit(s) affected | Question | Decision | Source (user / agent-default) |
|----|-------|------------------|----------|----------|-------------------------------|
| D1 | API base URL | All | Which backend should the frontend target? | `https://4n6s34wjkxz643aru7v3wvdur40jqfbl.lambda-url.ap-south-1.on.aws` (no trailing slash in code; verified `GET /` → 200 `{"status":"ok"}`). Local fallback in code stays `http://localhost:8000` per plan. | user |
| D2 | Verification strategy | All | Backend was unreachable locally; how are units verified? | Deployed backend is live and may be used for live API checks. Coordinator independently runs `npm run build` (zero TS errors) for every unit, plus any unit-specific automated checks. Browser/UI flows that cannot be automated are recorded as pending user review. | user |
| D3 | Git checkpoints | All | Folder is not a git repo. Initialize? | Initialize git; one commit per verified unit (`chore(phase-runner): <UNIT_ID> verified`). Roll back to the last verified checkpoint on unrecoverable failure. | user |
| D4 | Unit granularity | All | How should phases be split? | 12 units: 1, 2, 3A, 3B, 4A, 4B, 5A, 5B, 5C, 6A, 6B, 7. Sub-phases run as separate fresh sessions. | user |
| D5 | Visual acceptance | All | Reference-image fidelity is not fully automatable. | Implement to the reference; automatic verification covers build/typecheck/structure. Visual match items go to "Pending user review" in the ledger rather than halting. | user |
| D6 | Cloudflare deployment | 7 | No Cloudflare/GitHub credentials available. | Prepare all deployment artifacts (`_redirects`, `wrangler.toml`, `.env.example`, README) and complete local QA. Actual live deployment and production QA are pending user action; do not halt the run for it. | user |
| D7 | Test data | All | May units create test accounts/data on the backend? | Yes. Use throwaway accounts (e.g. `qa+<timestamp>@example.com`) and sample entries for live QA. Never modify or delete other users' data. | user |
| D8 | Stack | All | Stack confirmation. | Use the plan's recommended stack exactly: React 18 + Vite + TypeScript, Tailwind 3.4, React Router 6, TanStack Query 5, React Hook Form + Zod, Recharts, lucide-react, sonner, react-markdown + remark-gfm, date-fns, clsx + tailwind-merge. npm as package manager. No component library. | agent-default |
| D9 | Scaffolding in place | 1 | The folder already contains plan, backend snapshot, `reference/`, and `.opencode/`. | Scaffold the Vite app in place without deleting or overwriting those files. Existing docs/reference are read-only inputs. | agent-default |
| D10 | Node/tooling | All | Environment versions. | Node v25.9.0, npm 11.12.1. Pin widely compatible dependency versions (React 18.x, Vite 5.x or 6.x with Node 25 support, Tailwind 3.4.x). | agent-default |
| D11 | Auth/session storage | 1 | Where is auth state stored? | Single `localStorage` key holding token + user, per plan. On `401`, clear it and redirect to `/login`. | agent-default |
| D12 | Timezone/date handling | All | Dates are plain `YYYY-MM-DD` with no timezone. | Use date-fns with local-date formatting helpers; never use UTC math for display. "Today" is the user's local date. | agent-default |
| D13 | Suggested goals | 2 | What if the user has no calorie/water/macro goals? | Use the plan's suggested defaults (2,200 kcal / 3,000 ml / 120P·250C·65F) explicitly labelled "Suggested goal". | agent-default |
| D14 | Deployment branch | 7 | Which branch should be documented? | Document deploying the default branch (`main`) to Cloudflare Pages; do not push to any remote. | agent-default |
| D15 | Coordinator ownership | All | Who edits state files? | Only the coordinator edits `progress.md` and `decisions.md`. Subagents write only `reports/<UNIT_ID>.md` and tick their unit's checkboxes in the plan. | agent-default |
