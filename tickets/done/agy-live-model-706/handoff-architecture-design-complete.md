# Architecture Design Complete — agy-live-model-706 (Project Task autobyteus-706)

- From: Solution Designer, 2026-12-03 · To: `/implementation_engineer` (direct route: `Medium` / `Low`)
- Requested by: `/project_task_manager` (Task autobyteus-706, urgent FU-002 of 701)
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/agy-live-model-706` · Branch: `codex/agy-live-model-706` · Base: `origin/personal` @ `ca6f2adb64` · Target: `origin/personal`
- Ticket folder: `tickets/in-progress/agy-live-model-706/` — `requirements-doc.md` (Approved), `investigation-notes.md`, `design-spec.md` (Ready), `solution-revision-record.md`, `follow-ups.md` (FU-001), `evidence/SD-agy-models-20261203.txt`

## The request

`agy` 1.5.22 no longer offers `gemini-3.8-flash-*`. Live AGY suites naming it are refused, or a delegated copy runs silently on another runtime. Pick the replacement, put ONE shared constant with the `AGY_E2E_MODEL` override in a shared helper, move every live AGY path to it, make a refused model FAIL a live AGY suite, run a sample green, and answer what a user sees.

## What to build

- **Model (DEC-001):** `gemini-4-hydrogen-medium` (Hydrogen is the fast executor tier, Flash's successor; available on more plans than Neon). If the sample shows it unreliable on exact tool calls, use `gemini-4-neon-medium` (701 proved it) and record why.
- **Helper** `autobyteus-server-ts/tests/e2e/helpers/agy-live-model.ts`: `AGY_LIVE_MODEL`, `requireOfferedAgyModel` (before any run: the server's Antigravity catalog must offer it, else a thrown failure naming the model, `agy models` and `AGY_E2E_MODEL`), `expectAgyLaunch` (a run's or copy's launch must be `antigravity_cli` with that model, else a failure with the fallback's layer, reason, detail). 701's `delegated-copy-live-gate.ts` uses `expectAgyLaunch` for AGY workers.
- **Suites (DEC-002):** classify every suite naming an AGY model as live / scripted / both / historical data / Gemini API, and list them in your handoff. My check corrects 701's list of 17: `projects/{project-change-feed,project-task-context-files-delegation,ad-hoc-task-delegation,task-closure-root-visibility}` and `agy-native-image-step-output` are scripted through `ANTIGRAVITY_CLI_COMMAND` from the environment; confirm. Live paths use the helper; remove hard-coded AGY models, `AGY_E2E_TOOL_MODEL`, and first-offered pickers. Scripted suites, the fixture CLI and historical-data fixtures stay.
- **Proof:** one live suite with `AGY_E2E_MODEL=gemini-3.8-flash-high` fails at the preflight (no inference); sample green, one at a time: `agy-background-task-live`, `agy-delegated-background-task`, `agy-context-files-live` (DEC-003).
- **Step 4 (DEC-004):** evidence for what a user sees, with no product change: scripted runs (fixture not offering the copy's model) capturing the delegator's `launch_notes`, the run tree's fallback record and the copy's conversation; a standalone start and a stopped run's resume with an unoffered model (the refusal text); the unit tests named in the requirements. The answer so far (Task comment): shown passively, not silent, medium. A run that changes runtime with no record anywhere would be an urgent product defect: stop and report it to me.

## Constraints

TESTING.md and DESIGN.md: `env -i` allowlist; AGY on the host login with the real `HOME` (adds to the user's `agy` history: state it); test vault for any provider key; one live run at a time at a 1-minute load ≤ 40, `uptime` before/after; no wait loops; no Docker; nothing of the user's touched; evidence only in `evidence/` (never loose in `/tmp`; delete only your own files by exact name). Founder's rules: one result per round then stop; stop background tasks before routing; one committed tree per validation round. No release.

## Route

- 2026-12-03: `Architecture Design Complete` → `/implementation_engineer`.
