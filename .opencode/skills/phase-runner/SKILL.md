---
name: phase-runner
description: Execute a phased development plan file (e.g., FRONTEND_DEV_PLAN.md) end to end with minimal supervision, using a fast build-first or a thorough independently-verified mode chosen at preflight. Analyzes the plan's dependency structure and, when units don't depend on each other, derives its own parallel execution plan and runs them concurrently in verified waves of fresh subagent sessions. Collects every question up front, with independent verification gates, persistent on-disk state, bounded retries, and resumable progress. Use when the user asks to build or execute a plan phase by phase, run all phases automatically, or start each phase with a fresh session.
---

# Phase Runner

Execute a plan file unit by unit: one fresh session per unit of work, all questions asked before implementation starts, every unit independently verified before the run advances, and all state persisted to disk so an interrupted run resumes exactly where it stopped. Before execution, the coordinator analyzes the plan's dependency structure: if units can safely run at the same time, it derives its own parallel execution plan (waves of concurrent units with disjoint file scopes) and follows that instead of strict plan order.

## Operating contract

1. **Plan file = spec.** `docs/phase-runner/decisions.md` = binding user decisions. `docs/phase-runner/progress.md` = single source of truth for status. Nothing else — including chat history — is authoritative.
2. **Fresh context per unit.** Each unit runs in a new `general` subagent with no `sessionID`. The filesystem is the only memory between units.
3. **One unit in flight.** Never spawn a second unit until the previous one is verified. Never poll — wait for the background result notification.
4. **Verify, don't trust — at the chosen depth.** In `thorough` mode the coordinator independently re-runs each unit's automated checks. In `fast` mode it re-runs the typecheck/build and relies on the report's captured primary-flow evidence. A unit is `verified` only on the coordinator's own command output.
5. **Bounded retries.** A failing unit gets exactly one remediation round (fresh subagent + failure evidence). Two consecutive failures → halt and hand off to the user with evidence. Never loop, never continue past a failure.
6. **Assume, record, continue** — except when truly blocked (see Question & failure policy).
7. **Verification depth is a preflight choice.** Every run is either `fast` (build-first) or `thorough` (independently verified). Record it in the ledger and `decisions.md`. It may change mid-run only on explicit user instruction; never silently tighten or relax it.

## State files

All under `docs/phase-runner/`. Create on first run; never delete. Subagents own only their report file; the coordinator owns the other two.

### `docs/phase-runner/progress.md` — the ledger

```md
# Phase Runner — Progress Ledger

- plan: <PLAN_PATH>
- run-state: running | halted | complete
- current-unit: <UNIT_ID>
- verification-mode: fast | thorough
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

Always include a `MODE` row recording the preflight verification-depth answer:
`| MODE | Verification depth | All | Fast build-first or thorough independent verification? | fast \| thorough | user |`
```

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

- **Subagent:** implement the unit, then run the typecheck and production build. Run at most **one short smoke check** of the unit's primary flow (manual, or a single happy-path script). Do **not** build a bespoke multi-viewport E2E suite, do **not** run a full live-backend CRUD matrix, and do **not** capture a screenshot set.
- **Coordinator:** re-run the typecheck and build itself, read the report, and confirm the primary-flow evidence. Spot-check further only when a check is cheap. Do not recreate the subagent's E2E suite.
- **Deferred:** visual fidelity, exhaustive loading/empty/error states, cross-viewport behavior, and API edge cases go to **Pending user review** unless the unit cannot function without them.
- **Expected cost:** roughly one implementation pass; no QA-harness engineering.

### `thorough` — independently verified

Goal: maximum correctness; time is secondary. Use for production-bound work or when the user cannot review manually.

- **Subagent:** full unit acceptance checks, live API checks, headless browser flows across the plan-required viewports, loading/empty/error probes, screenshots.
- **Coordinator:** independently re-runs those automated checks (not just the build) before marking `verified`.
- **Expected cost:** roughly 2× a fast unit; commonly 45–90 minutes per unit.

Neither mode relaxes the hard rules: no fabricated evidence, no `verified` without the coordinator's own command output, and no continuing past a failed unit.

## Procedure

### Step 0 — Initialize

1. If the user did not name a plan file, ask for its path. Read the entire plan.
2. Detect units. Grep for phase headings (e.g., `^##\s+Phase\s+\d+`); treat lettered sub-phases (`^###\s+\d+[A-Z]`, like 3A/3B) as separate units by default — smaller contexts are more reliable. Adapt patterns to the plan's heading style. If detection is uncertain, confirm the unit list with the user in preflight.
3. Extract each unit's acceptance criteria (its "Done when" / definition of done) and classify every criterion: `automated` (build, typecheck, test, lint — commands the coordinator can run) vs `human` (visual match, taste, external systems you cannot drive).
4. Check git. If the directory is a git repo, checkpoints are on (one commit per verified unit). Otherwise set `git-checkpoints: off` and tell the user rollback protection is unavailable.
5. **Resume check.** If `progress.md` already exists: load it, announce `Resuming at <current-unit> (<status>)`, verify referenced files exist, and continue from the appropriate step. Do not re-run preflight if `decisions.md` is populated. Never restart verified units.
6. **Mode check.** Read `verification-mode` from the ledger (or the `MODE` row in `decisions.md`). If neither exists — for example on a run started before this option existed — ask the verification-depth question once and record the answer before spawning another unit. If the user changes the mode mid-run, record the change and the unit it applies from.
7. Create the state files from the templates above (all units `pending`).

### Step 1 — Preflight: ask everything once, before any implementation

Scan every unit for anything that could interrupt mid-run, then ask the user about all of it now — grouped into a small number of `question` batches, recommended option first. Cover at least:

- **Environment & config** — base URLs, env vars, ports, sample/test data, seed accounts.
- **Credentials & external services** — API keys, deployment targets (e.g., Cloudflare): should units that need them halt, or be left for the user?
- **Stack confirmation** — any version or tooling choice the plan leaves open.
- **Ambiguities & conflicts** — any requirement with two defensible readings; anything the plan's own discrepancy/appendix sections flag.
- **Execution granularity** — confirm the unit split (sub-phases separate vs whole phases).
- **Verification depth (always ask)** — `fast` (build the app quickly: typecheck + production build gates plus one short primary-flow smoke; deeper checks go to pending user review) or `thorough` (full independent verification: live API checks, headless browser flows, multi-viewport screenshots, all re-run by the coordinator; much longer). This is the biggest cost lever in the run — never assume the answer. Record it as `MODE` in `decisions.md` and `verification-mode` in the ledger.
- **Human-only acceptance criteria** — e.g., visual match against `reference/`: should such units (a) proceed with the check recorded as pending user review (recommended), or (b) halt for review?
- **Destructive or irreversible operations** anywhere in the plan.

Write every answer into `decisions.md` — including cases where the user says "you decide" (record your default with source `agent-default`).

For the rest of the run: **no new questions unless truly blocking.** Everything else gets the safest default, recorded as an assumption.

### Step 2 — Execute units sequentially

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

### Step 3 — Finish

When the last unit is verified: set run-state `complete` and produce a final report — units verified, pending user-review items, all assumptions and deviations, checkpoint list, suggested next steps. Offer to walk the pending review items one by one.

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

SCOPE
- Implement only <UNIT_ID>. Tick that unit's checkboxes in the plan file as
  you complete tasks.
- Do not start any later unit's work.
- If an earlier unit's verified work blocks you, apply the minimal fix and
  record it under "Deviations from plan".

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
3. Do not edit docs/phase-runner/progress.md or decisions.md.
4. Do not spawn subagents and do not create automations.
5. End with a concise message: status, 3–5 line summary, verification
   outcome, assumptions, blockers.
```

## Question & failure policy

**Truly blocking (stop and surface to the user):** a missing credential or secret needed to proceed; a destructive or irreversible action not pre-approved; a direct contradiction in the plan with no safe default; toolchain or environment failure (e.g., dependencies cannot install).

**Not blocking (default + record):** ambiguity with a safe reading; naming or structure choices; missing nice-to-haves; minor plan typos. Choose the option most consistent with the plan's own rules, record it in the ledger's assumptions table, and continue.

**Halt, don't improvise, when:** a unit fails twice; a truly blocking issue appears; the user interrupts. Always leave the ledger accurate at halt.

## Guardrails

- Never run two units concurrently; never start unit N+1 before unit N is `verified`.
- Never let a unit edit another unit's scope, `progress.md`, or `decisions.md`.
- Subagents never spawn sub-agents and never create automations.
- Never mark `verified` without the coordinator's own command output.
- Never change verification mode without explicit user instruction; record it in the ledger and `decisions.md` first.
- Never fabricate verification output; a check that cannot be run is "pending user review", not passed.
- Keep the plan file untouched except ticking its checkboxes.
- Permission prompts pausing a run are expected, not failures — resume after approval.
- A unit may be marked `skipped` only on explicit user instruction, with the reason recorded.
