---
name: phase-runner
description: Execute a phased development plan file (e.g., FRONTEND_DEV_PLAN.md) end to end with minimal supervision, using a fast build-first or a thorough independently-verified mode chosen at preflight. Analyzes the plan's dependency structure and, when units don't depend on each other, derives its own parallel execution plan and runs them concurrently in verified waves of fresh subagent sessions. Collects every question up front, with independent verification gates, persistent on-disk state, bounded retries, and resumable progress. Use when the user asks to build or execute a plan phase by phase, run all phases automatically, or start each phase with a fresh session.
---

# Phase Runner

Execute a plan file unit by unit: one fresh session per unit of work, all questions asked before implementation starts, every unit independently verified before the run advances, and all state persisted to disk so an interrupted run resumes exactly where it stopped. Before execution, the coordinator analyzes the plan's dependency structure: if units can safely run at the same time, it derives its own parallel execution plan (waves of concurrent units with disjoint file scopes) and follows that instead of strict plan order.

## Operating contract

1. **Plan file = spec.** `docs/phase-runner/decisions.md` = binding user decisions. `docs/phase-runner/progress.md` = single source of truth for status. Nothing else — including chat history — is authoritative.
2. **Fresh context per unit.** Each unit runs in a new `general` subagent with no `sessionID`. The filesystem is the only memory between units.
3. **Waves, not chaos.** In `sequential` mode exactly one unit is in flight. In `parallel` mode a **wave** of independent units runs concurrently, but a wave is never started until every unit in the previous wave is `verified`. Never poll — wait for the background result notifications.
4. **Verify, don't trust — at the chosen depth.** In `thorough` mode the coordinator independently re-runs each unit's automated checks. In `fast` mode it re-runs the typecheck/build and relies on the report's captured primary-flow evidence. A unit is `verified` only on the coordinator's own command output.
5. **Bounded retries.** A failing unit gets exactly one remediation round (fresh subagent + failure evidence). Two consecutive failures → halt and hand off to the user with evidence. Never loop, never continue past a failure.
6. **Assume, record, continue** — except when truly blocked (see Question & failure policy).
7. **Verification depth is a preflight choice.** Every run is either `fast` (build-first) or `thorough` (independently verified). Record it in the ledger and `decisions.md`. It may change mid-run only on explicit user instruction; never silently tighten or relax it.
8. **Execution strategy is a preflight choice.** Every run is either `sequential` (plan order, one unit at a time) or `parallel` (the coordinator derives its own execution plan and runs independent units concurrently in waves). Record it in the ledger and `decisions.md`. It may change mid-run only on explicit user instruction.
9. **Parallelism is earned, never assumed.** Two units may run concurrently only when the derived execution plan shows they have no data dependency and disjoint file scopes. Any doubt → sequential.

## State files

All under `docs/phase-runner/`. Create on first run; never delete. Subagents own only their report file; the coordinator owns `progress.md`, `decisions.md`, and `execution-plan.md`.

### `docs/phase-runner/progress.md` — the ledger

```md
# Phase Runner — Progress Ledger

- plan: <PLAN_PATH>
- run-state: running | halted | complete
- current-unit: <UNIT_ID> | wave <N>: <UNIT_ID, UNIT_ID, ...>
- verification-mode: fast | thorough
- execution-strategy: sequential | parallel
- updated: <ISO timestamp>
- git-checkpoints: on | off (reason if off)

| Unit | Title | Status | Attempts | Checkpoint | Verified evidence |
|------|-------|--------|----------|------------|-------------------|
| 1 | Foundation & Auth | verified | 1 | <short sha or -> | npm run build — 0 errors |

## Pending user review
- [ ] <Unit> — <human-only acceptance criterion that could not be automated>

## Assumptions & deviations
| Unit | Kind (assumption / deviation / upstream-fix) | Note |
```

Unit statuses: `pending` → `in_progress` → `in_review` → `verified` | `failed`; plus `skipped` (explicit user instruction only, reason recorded).

### `docs/phase-runner/decisions.md` — binding preflight answers

```md
# Decisions — <PLAN_PATH>

Captured <date>. BINDING for every unit session. Do not re-open without user instruction.

| ID | Topic | Unit(s) affected | Question | Decision | Source (user / agent-default) |
|----|-------|------------------|----------|----------|-------------------------------|
```

Always include a `MODE` row recording the preflight verification-depth answer:
`| MODE | Verification depth | All | Fast build-first or thorough independent verification? | fast \| thorough | user |`

Always include an `EXECUTION` row recording the execution-strategy answer:
`| EXECUTION | Execution strategy | All | Run units sequentially in plan order, or derive a parallel execution plan with concurrent waves? | sequential \| parallel | user |`

### `docs/phase-runner/execution-plan.md` — derived parallel schedule (parallel runs only)

Created by the coordinator after preflight when `execution-strategy: parallel`. The original plan file stays the spec; this file only re-orders and groups its units — it never adds, drops, or re-scopes work.

```md
# Execution Plan — <PLAN_PATH>

Derived <date> from the plan's dependency structure. Source of truth for run
order in parallel mode; the plan file remains the spec for what each unit does.

- max-concurrency: <N>
- rationale: <one paragraph: why this grouping is safe>

## Dependency analysis

| Unit | Depends on | Shared files with other units | Parallelizable with | Reason |
|------|-----------|-------------------------------|---------------------|--------|
| 1 | — | router.tsx (creates) | — | Foundation; everything depends on it |

## Waves

| Wave | Units | Gate |
|------|-------|------|
| 1 | 1 | — |
| 2 | 2 | wave 1 verified |
| 3 | 3A, 3B | wave 2 verified; disjoint file scopes |
```

Update the dependency table as real dependencies surface during the run. If a wave turns out to be unsafe (two units touched the same file, or one needed another's output), stop scheduling new waves, finish/verify the current one, record the conflict, and re-derive before continuing.

### `docs/phase-runner/reports/<UNIT_ID>.md` — one per unit

```md
# <UNIT_ID> Report — <title>

- status: completed | failed | blocked
- mode: fast | thorough

## Summary
## Checklist progress
## Files changed
## Verification (commands run + real outcomes, not claims)
## Assumptions made
## Deviations from plan
## Blockers / handoff notes for later units
```

## Verification modes

The run has exactly one mode, chosen at preflight and stored as `verification-mode` in the ledger and as the `MODE` row in `decisions.md`. It changes mid-run only on explicit user instruction; record the change and the unit it applies from.

Ask it explicitly in preflight with the `question` tool, recommended option first:

- **How should I verify each unit?**
  - **Fast — build-first (recommended when you are time-boxed or will review the UI yourself):** typecheck + production build plus one short primary-flow smoke per unit. Much faster; visual and edge-case checks go to pending user review.
  - **Thorough — independently verified (recommended for production-bound work):** live API checks and headless browser flows at multiple viewports, re-run independently by the coordinator. Much slower, highest confidence.

Never infer the answer from the plan; only a mode recorded for this run counts.

### `fast` — build-first

Goal: a runnable, honest slice of the app quickly. This is the right default when the user is time-boxed or will review the UI themselves.

- **Subagent:** implement the unit, then run the typecheck and production build. Run at most **one short smoke check** of the unit's primary flow (manual, or a single happy-path script). Do **not** build a bespoke multi-viewport E2E suite, do **not** run a full live-backend CRUD matrix, and do **not** capture a screenshot set. In parallel mode, run the typecheck only (`npx tsc --noEmit`) and leave the production build to the coordinator's merged-tree gate — concurrent `vite build` runs would race on `dist/`.
- **Coordinator:** re-run the typecheck and build itself, read the report, and confirm the primary-flow evidence. Spot-check further only when a check is cheap. Do not recreate the subagent's E2E suite.
- **Deferred:** visual fidelity, exhaustive loading/empty/error states, cross-viewport behavior, and API edge cases go to **Pending user review** unless the unit cannot function without them.
- **Expected cost:** roughly one implementation pass; no QA-harness engineering.

### `thorough` — independently verified

Goal: maximum correctness; time is secondary. Use for production-bound work or when the user cannot review manually.

- **Subagent:** full unit acceptance checks, live API checks, headless browser flows across the plan-required viewports, loading/empty/error probes, screenshots.
- **Coordinator:** independently re-runs those automated checks (not just the build) before marking `verified`.
- **Expected cost:** roughly 2× a fast unit; commonly 45–90 minutes per unit.

Neither mode relaxes the hard rules: no fabricated evidence, no `verified` without the coordinator's own command output, and no continuing past a failed unit.

## Execution strategies

The run has exactly one strategy, chosen at preflight and stored as `execution-strategy` in the ledger and as the `EXECUTION` row in `decisions.md`. It changes mid-run only on explicit user instruction; record the change and the unit it applies from.

Ask it explicitly in preflight with the `question` tool **after** the parallelization analysis, recommended option first, presenting the draft wave grouping:

- **How should I schedule the units?**
  - **Parallel — concurrent waves (recommended when the analysis found at least one safe 2+ unit wave):** independent units run at the same time, each wave gated on the previous one being verified. Faster wall-clock time; the coordinator handles shared-file integration between waves.
  - **Sequential — plan order (recommended when no safe wave exists or the plan is mostly a dependency chain):** one unit at a time. Slowest but simplest and safest.

Never infer the answer from the plan; only a strategy recorded for this run counts. If the user picks `parallel` but the analysis found no safe wave, say so and run `sequential` instead of forcing unsafe concurrency.

## Parallelization analysis

Performed by the coordinator at preflight (after unit detection, before the execution-strategy question) so the question can be asked with real facts. For a plan of N units it is a dependency + file-scope pass, not a rewrite of the plan.

### What to extract per unit

For every unit, determine from the plan text (and the repo, if it already has code):

1. **Produces** — files/components/types it creates or owns (e.g. `src/pages/Nutrition.tsx`, `src/hooks/useNutrition.ts`).
2. **Consumes** — things it needs to already exist: shared primitives, API client functions, types, routes registered by an earlier unit.
3. **Shared touchpoints** — files it must modify that other units also modify: the router, `src/types/api.ts`, the API client, a sidebar nav, a shared barrel export.
4. **Ordering stated in the plan** — "Do not start a phase until the previous phase's Done when passes" or explicit "wire in later phases" notes are hard dependencies.

### Rules for grouping units into a wave

Two or more units may share a wave **only if all hold**:

- **No data dependency** — none of them consumes something another unit in the wave produces. Plan order alone is not a dependency; "Phase 3 needs Phase 1's API client" is.
- **Disjoint file scopes** — each unit's produced files are disjoint, and their shared touchpoints are either read-only or edited by at most one unit in the wave. Units must create their own files and must not edit shared files (router, types, api client) while running concurrently — see "Shared touchpoints" below.
- **No cross-ticking** — each unit's plan-file checkboxes are its own; checkbox regions don't overlap.
- **Independent verification** — each unit's automated checks can be run and attributed to that unit alone.

When two units fail any test, they run sequentially (directly ordered if one depends on the other, or in separate back-to-back waves otherwise).

### Shared touchpoints

Concurrent edits to one file are the main hazard. Handle them by:

- **Categorizing** every shared file in the dependency table as read-only or written-by-exactly-one-unit-in-wave.
- **Sequencing the writes**: shared-file changes (e.g. registering a new lazy route in the router) that a unit needs are either done by the unit that owns the file before the wave starts, or done by the coordinator itself between waves as a small recorded integration step. Subagents in a wave never edit the same shared file.
- **Scope-stating in the prompt**: each subagent prompt lists the files it may create/modify and the files it may only read.

### Deriving waves

1. Build a dependency DAG from the extraction above. If it has cycles, the extraction is wrong — re-read the plan and fall back to plan order where needed.
2. Greedily group units by topological level, then split levels that violate the file-scope rules into sequential sub-waves.
3. Cap concurrency (`max-concurrency`, default **3**, adjusted down for heavy units or up only on user instruction) — more concurrent agents means more token pressure and harder conflict review, not linear speedup.
4. Write the result to `docs/phase-runner/execution-plan.md` with the per-unit table and the wave table, each wave gated on all units of the previous wave being `verified`.
5. If the analysis yields no wave with 2+ units, say so and recommend `sequential` — do not force parallelism.

### What parallel mode does NOT change

- Unit scope, acceptance criteria, and checkboxes come from the plan file, unchanged.
- One report file per unit; the same completion requirements; the same remediation policy (a failed unit gets one remediation round, and a second failure halts the whole run — including its wave siblings).
- Git checkpoints: in parallel mode the coordinator commits one checkpoint per **verified wave** (`chore(phase-runner): wave <N> verified (<UNIT_IDS>)`), not per unit, so a checkpoint never contains a half-finished sibling.

## Procedure

### Step 0 — Initialize

1. If the user did not name a plan file, ask for its path. Read the entire plan.
2. Detect units. Grep for phase headings (e.g., `^##\s+Phase\s+\d+`); treat lettered sub-phases (`^###\s+\d+[A-Z]`, like 3A/3B) as separate units by default — smaller contexts are more reliable. Adapt patterns to the plan's heading style. If detection is uncertain, confirm the unit list with the user in preflight.
3. Extract each unit's acceptance criteria (its "Done when" / definition of done) and classify every criterion: `automated` (build, typecheck, test, lint — commands the coordinator can run) vs `human` (visual match, taste, external systems you cannot drive).
4. Check git. If the directory is a git repo, checkpoints are on (sequential mode: one commit per verified unit; parallel mode: one commit per verified wave). Otherwise set `git-checkpoints: off` and tell the user rollback protection is unavailable.
5. **Resume check.** If `progress.md` already exists: load it, announce `Resuming at <current-unit> (<status>)`, verify referenced files exist, and continue from the appropriate step. Do not re-run preflight if `decisions.md` is populated. Never restart verified units.
6. **Mode check.** Read `verification-mode` and `execution-strategy` from the ledger (or the `MODE` / `EXECUTION` rows in `decisions.md`). If either is missing — for example on a run started before that option existed — ask the missing question once and record the answer before spawning another unit. If the user changes either mid-run, record the change and the unit it applies from.
7. Create the state files from the templates above (all units `pending`).
8. **Parallelization analysis (before the execution-strategy question).** Run the analysis in "Parallelization analysis" over the detected units: extract produces/consumes/shared-touchpoints per unit, attempt wave grouping, and write the draft `docs/phase-runner/execution-plan.md`. The draft is what you show the user when asking the execution-strategy question; finalize or delete it based on the answer. Skip on resume if the ledger's `execution-strategy` is already set and the file exists, unless real dependencies have surfaced — in that case update the file and note why in the ledger.

### Step 1 — Preflight: ask everything once, before any implementation

Scan every unit for anything that could interrupt mid-run, then ask the user about all of it now — grouped into a small number of `question` batches, recommended option first. Cover at least:

- **Environment & config** — base URLs, env vars, ports, sample/test data, seed accounts.
- **Credentials & external services** — API keys, deployment targets (e.g., Cloudflare): should units that need them halt, or be left for the user?
- **Stack confirmation** — any version or tooling choice the plan leaves open.
- **Ambiguities & conflicts** — any requirement with two defensible readings; anything the plan's own discrepancy/appendix sections flag.
- **Execution granularity** — confirm the unit split (sub-phases separate vs whole phases).
- **Verification depth (always ask)** — `fast` (build the app quickly: typecheck + production build gates plus one short primary-flow smoke; deeper checks go to pending user review) or `thorough` (full independent verification: live API checks, headless browser flows, multi-viewport screenshots, all re-run by the coordinator; much longer). This is the biggest cost lever in the run — never assume the answer. Record it as `MODE` in `decisions.md` and `verification-mode` in the ledger.
- **Execution strategy (always ask, after the parallelization analysis)** — `sequential` (plan order, one unit at a time; safest) or `parallel` (run the derived execution plan: concurrent subagents in waves of units with no data dependencies and disjoint file scopes; faster wall-clock, more coordination overhead). Present the draft execution plan and its wave grouping when asking; if the analysis found no safe 2+ unit wave, recommend `sequential`. Record it as `EXECUTION` in `decisions.md` and `execution-strategy` in the ledger.
- **Human-only acceptance criteria** — e.g., visual match against `reference/`: should such units (a) proceed with the check recorded as pending user review (recommended), or (b) halt for review?
- **Destructive or irreversible operations** anywhere in the plan.

Write every answer into `decisions.md` — including cases where the user says "you decide" (record your default with source `agent-default`).

For the rest of the run: **no new questions unless truly blocking.** Everything else gets the safest default, recorded as an assumption.

### Step 2 — Execute units

#### Sequential mode (`execution-strategy: sequential`)

For each `pending` unit, in plan order:

1. **Prepare.** Re-read the ledger. Confirm the previous unit is `verified` (or `skipped` on user instruction). Mark the unit `in_progress`.
2. **Spawn** a fresh subagent: `subagent` with `agent: "general"`, `description: "<UNIT_ID>: <title>"`, **no `sessionID`**, and the prompt built from the template below. Fill the template's `VERIFICATION MODE` from the ledger. Do not paste the plan into the coordinator's chat — the subagent reads files itself.
3. **Wait** for the background result. Do not spawn other units. Do not poll.
4. **Incomplete result?** If no report file exists or `status` is not terminal, send exactly one follow-up to that sessionID: "Finish the unit and write the report file per your instructions." Still incomplete → treat as a failure.
5. **Verify independently — at the chosen depth.** Read `reports/<UNIT_ID>.md`, then:
   - `thorough` — run the unit's `automated` criteria yourself and compare, including the browser/API checks the unit used.
   - `fast` — run the typecheck and build yourself, confirm the report's primary-flow evidence, and spot-check only where a command is cheap. Do not recreate the subagent's E2E suite.
   Classify `human` criteria into "Pending user review" (or halt, if preflight chose that). Mark the unit `in_review` while checking.
6. **Pass** → mark `verified` with evidence, commit the checkpoint if git is on (`chore(phase-runner): <UNIT_ID> verified`), advance to the next unit.
7. **Fail** → mark `failed` (attempt 1). Spawn one remediation subagent: fresh session, same template, plus a "Remediation" section quoting the failing checks and output verbatim and referencing the prior report. Verify again. Fail again → set run-state `halted`, write the failure evidence into the ledger, and report to the user: what failed, both attempts' evidence, the checkpoint to roll back to, and options (retry / fix manually / skip on instruction). Never auto-skip a failed unit.

#### Parallel mode (`execution-strategy: parallel`)

Follow `docs/phase-runner/execution-plan.md`. For each wave, gated on every unit of the previous wave being `verified`:

1. **Prepare.** Re-read the ledger and the execution plan. Confirm all dependencies of the wave's units are `verified`. Mark every unit in the wave `in_progress` and set `current-unit: wave <N>: <ids>`.
2. **Spawn all units of the wave concurrently** — one fresh `general` subagent each (no `sessionID`), same prompt template as sequential mode, plus the `FILE SCOPE` block listing the files that unit may create/modify and the files it may only read. Respect `max-concurrency`; a wave larger than the cap splits into sequential sub-waves.
3. **Wait** for all background results. Do not start any other unit meanwhile. Do not poll.
4. **Incomplete result?** Same single follow-up per incomplete session as sequential mode.
5. **Verify each unit independently — at the chosen depth**, exactly as in sequential mode, attributing each check to its own unit. Run the typecheck/build **on the merged working tree** before marking any unit in the wave `verified`.
6. **Conflict review.** Before marking the wave verified, confirm each unit stayed inside its declared file scope (compare `git diff --name-only` and each report's "Files changed" against the execution plan). Any overlap or out-of-scope edit → that unit fails verification (attempt 1) with the conflict quoted as evidence; re-check the overlapping sibling too. If both are otherwise passing, keep the cleaner change and remediate the other.
7. **All pass** → mark each `verified` with evidence, commit **one checkpoint per wave** if git is on (`chore(phase-runner): wave <N> verified (<UNIT_IDS>)`), advance to the next wave.
8. **Any fail** → that unit gets exactly one remediation round (fresh subagent + failure evidence). Wave siblings that passed with disjoint scopes are unaffected: they may be marked `verified` and committed. A second failure of the same unit → set run-state `halted` (the whole run, not just the wave), write the failure evidence, and report to the user with options. Never auto-skip a failed unit.
9. **Shared-file integration steps** the coordinator performs itself between waves (e.g. registering new routes) are recorded in the ledger's assumptions/deviations table with the files touched.

### Step 3 — Finish

When the last unit is verified: set run-state `complete` and produce a final report — units verified, pending user-review items, all assumptions and deviations, checkpoint list, suggested next steps. In parallel mode, also summarize the actual wave structure used versus the derived plan (including any mid-run re-derivations and why). Offer to walk the pending review items one by one.

## Subagent prompt template

Fill every `<...>`; the prompt must be fully self-contained.

```
You are implementing exactly ONE unit of a phased development plan, in a fresh
session with no prior context. Work in the repository at the current working
directory.

READ FIRST, in this order:
1. <PLAN_PATH> — the full plan. Your scope is ONLY "<UNIT_TITLE>" (<UNIT_ID>).
   Other phases are context for interfaces and conventions only.
2. docs/phase-runner/decisions.md — user-approved decisions. BINDING. Do not
   re-open them.
3. docs/phase-runner/progress.md — ledger. Earlier units are verified; do not
   redo or refactor them.
4. (parallel runs only) docs/phase-runner/execution-plan.md — derived run
   order. Your wave siblings and their file scopes are listed there.

SCOPE
- Implement only <UNIT_ID>. Tick that unit's checkboxes in the plan file as
  you complete tasks.
- Do not start any later unit's work.
- If an earlier unit's verified work blocks you, apply the minimal fix and
  record it under "Deviations from plan".

FILE SCOPE (parallel runs only — include with the wave's assignments)
- Files you may create or modify (everything you produce goes here):
  <list>
- Files you may READ but must NOT modify (owned by other units or shared;
  if a change is genuinely needed, record it under "Blockers / handoff
  notes" instead of editing):
  <list, e.g. router file, src/types/api.ts, src/lib/api.ts, shared barrel
  exports, other units' files, docs/phase-runner/*>

CONCURRENCY (parallel runs only)
- Other units are being implemented in parallel right now. Stay inside your
  FILE SCOPE. Never edit a shared file (router, types, api client, barrel
  exports, plan checkboxes of other units); route or type registration you
  need will be integrated by the coordinator between waves. If your unit
  cannot build without such a change, note it as a handoff item rather than
  making the edit.
- Your typecheck/build runs on a working tree that siblings are also editing.
  In parallel mode run `npx tsc --noEmit` only; do NOT run `npm run build` or
  anything that writes `dist/` or binds a shared dev-server port. The
  coordinator runs the authoritative merged build after the wave.
  If the typecheck fails, first check whether every error is inside YOUR files.
  Errors located entirely in other units' in-flight files are not your failure:
  report the exact errors, confirm your own files are error-free, and finish.

ACCEPTANCE
- Your unit's acceptance criteria (from the plan, verbatim):
  <paste the unit's Done-when checklist>
- Automated checks you must run before finishing: <commands, e.g. npm run build>

VERIFICATION MODE: <fast | thorough>
- fast: implement, then run the typecheck and production build, plus ONE short
  smoke check of the unit's primary flow. Do NOT write a new multi-viewport
  Playwright suite, do NOT run a full live-backend CRUD matrix, and do NOT
  produce a screenshot set. Record visual and edge-case checks as "pending user
  review" in your report instead of testing them.
- thorough: run the unit's full acceptance checks, live API checks, and headless
  browser flows across the required viewports, with screenshots.

QUESTION POLICY
- Do not ask the user questions. If something is ambiguous and not covered by
  decisions.md, take the safest reading consistent with the plan's rules and
  record it under "Assumptions made".
- Set status: blocked and stop ONLY for: a missing credential or secret; a
  destructive or irreversible action; a direct contradiction in the plan with
  no safe default; a broken toolchain or environment.

COMPLETION REQUIREMENTS (all mandatory)
1. Run the automated checks yourself and capture real output.
2. Write your full report to docs/phase-runner/reports/<UNIT_ID>.md with
   sections: status (completed | failed | blocked); Summary; Checklist
   progress; Files changed; Verification (commands + outcomes); Assumptions
   made; Deviations from plan; Blockers / handoff notes.
3. Do not edit docs/phase-runner/progress.md, decisions.md, or
   execution-plan.md.
4. Do not spawn subagents and do not create automations.
5. End with a concise message: status, 3–5 line summary, verification
   outcome, assumptions, blockers.
```

## Question & failure policy

**Truly blocking (stop and surface to the user):** a missing credential or secret needed to proceed; a destructive or irreversible action not pre-approved; a direct contradiction in the plan with no safe default; toolchain or environment failure (e.g., dependencies cannot install).

**Not blocking (default + record):** ambiguity with a safe reading; naming or structure choices; missing nice-to-haves; minor plan typos. Choose the option most consistent with the plan's own rules, record it in the ledger's assumptions table, and continue.

**Halt, don't improvise, when:** a unit fails twice; a truly blocking issue appears; the user interrupts. Always leave the ledger accurate at halt.

## Guardrails

- **Sequential mode:** never run two units concurrently; never start unit N+1 before unit N is `verified`. **Parallel mode:** never exceed `max-concurrency`, never run units with a data dependency or overlapping file scopes in the same wave, and never start a new wave until every unit of the previous wave is terminal (`verified` / `failed`).
- Never let a unit edit another unit's scope, `progress.md`, or `decisions.md`. In parallel mode, subagents additionally never edit shared files (router, types, api client, barrel exports) — the coordinator integrates those between waves.
- Never parallelize on a guess: only the recorded dependency analysis in `execution-plan.md` authorizes a wave. When in doubt, sequential.
- Never use chat history or sibling reports as a substitute for the ledger.
- Subagents never spawn sub-agents and never create automations.
- Never mark `verified` without the coordinator's own command output; in parallel mode the merged-tree typecheck/build must pass for the whole wave first.
- Never change verification mode or execution strategy without explicit user instruction; record it in the ledger and `decisions.md` first.
- Never fabricate verification output; a check that cannot be run is "pending user review", not passed.
- Keep the plan file untouched except ticking its checkboxes; the derived execution plan re-orders units but never re-scopes them.
- Permission prompts pausing a run are expected, not failures — resume after approval.
- A unit may be marked `skipped` only on explicit user instruction, with the reason recorded.
