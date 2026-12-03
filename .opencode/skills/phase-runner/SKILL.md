---
name: phase-runner
description: Execute a phased development plan file (e.g., FRONTEND_DEV_PLAN.md) end to end with minimal supervision. Collects every question up front, then runs each phase in a fresh subagent session with independent verification gates, persistent on-disk state, bounded retries, and resumable progress. Use when the user asks to build or execute a plan phase by phase, run all phases automatically, or start each phase with a fresh session.
---

# Phase Runner

Execute a plan file sequentially: one fresh session per unit of work, all questions asked before implementation starts, every unit independently verified before the next begins, and all state persisted to disk so an interrupted run resumes exactly where it stopped.

## Operating contract

1. **Plan file = spec.** `docs/phase-runner/decisions.md` = binding user decisions. `docs/phase-runner/progress.md` = single source of truth for status. Nothing else — including chat history — is authoritative.
2. **Fresh context per unit.** Each unit runs in a new `general` subagent with no `sessionID`. The filesystem is the only memory between units.
3. **One unit in flight.** Never spawn a second unit until the previous one is verified. Never poll — wait for the background result notification.
4. **Verify, don't trust.** The coordinator independently re-runs each unit's automated checks. A unit is `verified` only on the coordinator's own evidence.
5. **Bounded retries.** A failing unit gets exactly one remediation round (fresh subagent + failure evidence). Two consecutive failures → halt and hand off to the user with evidence. Never loop, never continue past a failure.
6. **Assume, record, continue** — except when truly blocked (see Question & failure policy).

## State files

All under `docs/phase-runner/`. Create on first run; never delete. Subagents own only their report file; the coordinator owns the other two.

### `docs/phase-runner/progress.md` — the ledger

```md
# Phase Runner — Progress Ledger

- plan: <PLAN_PATH>
- run-state: running | halted | complete
- current-unit: <UNIT_ID>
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

### `docs/phase-runner/reports/<UNIT_ID>.md` — one per unit

```md
# <UNIT_ID> Report — <title>

- status: completed | failed | blocked

## Summary
## Checklist progress
## Files changed
## Verification (commands run + real outcomes, not claims)
## Assumptions made
## Deviations from plan
## Blockers / handoff notes for later units
```

## Procedure

### Step 0 — Initialize

1. If the user did not name a plan file, ask for its path. Read the entire plan.
2. Detect units. Grep for phase headings (e.g., `^##\s+Phase\s+\d+`); treat lettered sub-phases (`^###\s+\d+[A-Z]`, like 3A/3B) as separate units by default — smaller contexts are more reliable. Adapt patterns to the plan's heading style. If detection is uncertain, confirm the unit list with the user in preflight.
3. Extract each unit's acceptance criteria (its "Done when" / definition of done) and classify every criterion: `automated` (build, typecheck, test, lint — commands the coordinator can run) vs `human` (visual match, taste, external systems you cannot drive).
4. Check git. If the directory is a git repo, checkpoints are on (one commit per verified unit). Otherwise set `git-checkpoints: off` and tell the user rollback protection is unavailable.
5. **Resume check.** If `progress.md` already exists: load it, announce `Resuming at <current-unit> (<status>)`, verify referenced files exist, and continue from the appropriate step. Do not re-run preflight if `decisions.md` is populated. Never restart verified units.
6. Create the state files from the templates above (all units `pending`).

### Step 1 — Preflight: ask everything once, before any implementation

Scan every unit for anything that could interrupt mid-run, then ask the user about all of it now — grouped into a small number of `question` batches, recommended option first. Cover at least:

- **Environment & config** — base URLs, env vars, ports, sample/test data, seed accounts.
- **Credentials & external services** — API keys, deployment targets (e.g., Cloudflare): should units that need them halt, or be left for the user?
- **Stack confirmation** — any version or tooling choice the plan leaves open.
- **Ambiguities & conflicts** — any requirement with two defensible readings; anything the plan's own discrepancy/appendix sections flag.
- **Human-only acceptance criteria** — e.g., visual match against `reference/`: should such units (a) proceed with the check recorded as pending user review (recommended), or (b) halt for review?
- **Execution granularity** — confirm the unit split (sub-phases separate vs whole phases).
- **Destructive or irreversible operations** anywhere in the plan.

Write every answer into `decisions.md` — including cases where the user says "you decide" (record your default with source `agent-default`).

For the rest of the run: **no new questions unless truly blocking.** Everything else gets the safest default, recorded as an assumption.

### Step 2 — Execute units sequentially

For each `pending` unit, in plan order:

1. **Prepare.** Re-read the ledger. Confirm the previous unit is `verified` (or `skipped` on user instruction). Mark the unit `in_progress`.
2. **Spawn** a fresh subagent: `subagent` with `agent: "general"`, `description: "<UNIT_ID>: <title>"`, **no `sessionID`**, and the prompt built from the template below. Do not paste the plan into the coordinator's chat — the subagent reads files itself.
3. **Wait** for the background result. Do not spawn other units. Do not poll.
4. **Incomplete result?** If no report file exists or `status` is not terminal, send exactly one follow-up to that sessionID: "Finish the unit and write the report file per your instructions." Still incomplete → treat as a failure.
5. **Verify independently.** Read `reports/<UNIT_ID>.md`, then run the unit's `automated` criteria yourself and compare. Classify `human` criteria into "Pending user review" (or halt, if preflight chose that). Mark the unit `in_review` while checking.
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
- Never fabricate verification output; a check that cannot be run is "pending user review", not passed.
- Keep the plan file untouched except ticking its checkboxes.
- Permission prompts pausing a run are expected, not failures — resume after approval.
- A unit may be marked `skipped` only on explicit user instruction, with the reason recorded.
