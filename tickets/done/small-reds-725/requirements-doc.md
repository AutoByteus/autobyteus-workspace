# Requirements Document — autobyteus-725 (carrier of 714, 715, 711, 722, 724, 723, 709)

## Document Status

- Status: `Approved` for **Round A** (Rounds B and C are written when Round A is finalized)
- SR: `SR-001` · Package `small-reds-725` · Task autobyteus-725 · Requested by `/project_task_manager` (the founder's word, 2026-12-03: "Merge small tickets into one and dispatch.")
- Owner: Solution Designer · Date: 2026-12-03 · Approved by: Solution Designer within the direction (user informed 2026-12-03)
- Sources: Task 725 description and comment; attached context files (copies under `evidence/source/`)

## Problem And Desired Outcome (Round A)

Three gated suites fail on the base, and each may hide a product defect:
- **A1 (714):** `remote-delegation-two-server.e2e.test.ts` RC-12 ("Timed out waiting for remote Team shut down after the idle grace period", after a member's 90 s background task) and RC-13 ("standalone delegator woken: expected [] to have a length of 1") under this machine's load (12-80) — on the base `8b912c1ee4` alone (RC-13) and without 219's round 2 (RC-12). Plus two load-sensitive reds: `tests/unit/e2e-helpers/os-file-event-probe.test.ts:33` (5 s timeout once in a parallel run) and `DCF-E2E-007` (fails in a whole server E2E run, passes alone).
- **A2 (715):** `github-credential-proxy-runtime-shells.e2e.test.ts` (scripted AGY, fake GitHub): both Team cells fail: the member's AGY never runs the shell probe (no `result.json` after 90 s); same on the base.
- **A3 (711):** `autobyteus-web/tests/e2e/runtime-switch-members-probe.mjs` RSM-02/03/07 (Org cases) fail at once: `memberNode('org', …)` reads members from `agent_org_run_execution_tree.json`, which holds `units` since 1c77d18f56 (2026-11-22). Product question: does switching an Org member's runtime work today?

- **A4 (new, the PM, 2026-12-03; FIRST):** `tests/agent-work-journal/services/work-journal-run-updater.test.ts` N1 fails 3/3 alone on `personal`: "TURN_STARTED has no valid turn origin (origin: null)", thrown by `resolveAgentRunTurnStartOrigin` (`agent-execution/domain/agent-run-event-turn-id.ts`) from the input lifecycle (`agent-run-input-lifecycle.ts:16`) during event dispatch (`agent-run.ts:348`); red since autobyteus-695's `4ee91427f6`, which made `origin` required on every `TURN_STARTED`. Its fixture publishes `TURN_STARTED` without a payload (`evidence/source/A4-API-004b-work-journal-base-red.txt`).

Desired outcome: each item's cause named (test stale, or product broken with evidence), the test fixed to read current behavior or the product defect reported at once (and the round stopped for the PM), each suite green where its environment allows.

## Behaviors

| ID | Item | Current | Desired |
| --- | --- | --- | --- |
| BEH-A1 | A1 | RC-12/RC-13 red under load; never run at normal load since | Cause known: load-sensitive bound (made load-safe per TESTING.md Rule 12) or a product defect in remote delegated Team idle shutdown / delegator wake (reported) |
| BEH-A1b | A1 | Two load-sensitive reds | Cause found; waits made load-safe (TESTING.md Rule 12, `tests/helpers/os-latency-under-load.ts`), or reported |
| BEH-A2 | A2 | Team cells: no probe result | Cause known; if the test (e.g. it sends on `/ws/agent-team` before `CONNECTED`, lines ~391-393, the rule since autobyteus-461; or the probe CLI's per-run folder for a member), fixed; if a skill-holding Team member does not get the credential-proxy variables, a product defect |
| BEH-A3 | A3 | Org cases crash on the file shape | The probe reads Org members through `units` (a Team unit through its own Team file) and waits for an Org member's turn by its status; RSM-02/03/07 answer whether an Org member's runtime switch works |

## Scope Guardrail

- In scope: UC-A1 (two-server idle shutdown and wake, at normal load), UC-A1b (two load-sensitive reds), UC-A2 (credential-proxy Team cells), UC-A3 (runtime-switch Org cases and the product answer).
- Out of scope this round: Rounds B and C; product fixes (a product defect: report at once and stop, the PM decides); TESTING.md, RELEASE.md, DESIGN.md (no change without the founder's yes; proposals only, as their own unmerged commits); the test vault (OpenAI key and GitHub token expired: founder-only; A2 runs with the local fake GitHub and a made-up token, as 219 did).
- Preserved: each suite's assertions of current product behavior; a timing bound is changed only with its cause found (Rule 9/12), never widened blindly.

## Requirements

| ID | Requirement | Priority |
| --- | --- | --- |
| REQ-A1 | (RC-13 only in Round A; RC-12 moved to Round C, DEC-A5) Run `remote-delegation-two-server` at normal load (1-minute load ≤ 20 at start, per the Task); if green, find which step is slow under load and make that wait load-safe; if red at normal load, find the cause (temporary diagnostics allowed in the worktree, finding-the-cause.md), bisect if needed; state whether the local and remote delegated-Team paths apply the same idle rule (`delegated-team-idle-shutdown.ts`), with a scripted local check of a Team copy whose NON-coordinator member holds a background task if needed | Must |
| REQ-A1b | Find the cause of `os-file-event-probe.test.ts:33`'s timeout and of `DCF-E2E-007`'s whole-run failure; make each load-safe or report | Must |
| REQ-A2 | Find why the Team member's scripted AGY never runs the shell probe; fix the suite if stale; a member that does not get the variables when its turn does run is a product defect | Must |
| REQ-A3 | Fix the probe's Org reads (units; Team unit through its Team file; turn by status); run RSM-01..07; answer per case whether switching the runtime works (an Org's direct agent unit and an Org Team unit's member) | Must |
| REQ-A4 | (1) Producer question — answered by the Solution Designer (DEC-A4, Read): every product producer of a `TURN_STARTED` run event sets `origin`; (2) fix every test publisher of `TURN_STARTED` that lacks `origin` (`origin: "input"`, or `"provider"` where the case means a runtime-started turn); (3) one WHOLE server unit run (one heavy run, load ≤ 40) and fix every other test failing the same way; list any other base reds; (4) name the effect of the resolver's throw in the dispatch path (what a run does if a producer ever omits `origin`) and propose the safest behavior, without changing the product in this round | Must |
| REQ-AX | A product defect (any item): report it to the Solution Designer at once with evidence and stop the round (the PM decides); a data or security defect even more so | Must |
| REQ-AY | New base reds found on the way: one list in the round's result (no message each) | Must |

## Acceptance Criteria

| AC | REQ | Expected |
| --- | --- | --- |
| AC-A1 | REQ-A1 | Two-server suite green at normal load (or red with a named product cause, reported); the load cause named and its wait made load-safe; the local/remote rule answer |
| AC-A1b | REQ-A1b | Both causes named; fixed or reported |
| AC-A2 | REQ-A2 | Both Team cells green with the fake GitHub (or a product defect reported) |
| AC-A3 | REQ-A3 | RSM-01..07 green (RSM-01/05 Team cases too, which the 688-era log shows failing on "Timed out waiting for agent-team turn end"), with the per-case answer, or a product defect reported |
| AC-A4 | REQ-A4 | N1 green; every `TURN_STARTED` publisher in tests carries `origin`; the whole unit suite's result recorded (same-cause failures fixed, other reds listed); the throw's effect named and a proposal made |
| AC-AZ | all | One committed tree for the round; server typecheck at baseline; evidence in `evidence/`; nothing of the user's touched |

## Decisions

| ID | Question | Decision | Owner |
| --- | --- | --- | --- |
| DEC-A4 | Does any product producer emit `TURN_STARTED` without `origin`? | **No (Read, 2026-12-03).** The run's input lifecycle sees only canonical events of its own backend (`agent-run.ts:337-351`, `dispatchProcessedAgentRunEvents` → `observeAgentRunInputEvents`). The producers: native AutoByteus `autobyteus-stream-event-converter.ts:185-187` (`origin: "input"`), Codex `codex-turn-event-converter.ts:53-56` (`"input"`), Antigravity `agy-stream-event-converter.ts:64` (`"input"`), Claude `claude-session.ts:451-462` → `claude-session-event-converter.ts:231-235` (typed `AgentRunTurnStartOrigin` from the turn tracker), ACP/Grok `acp-agent-session.ts:182, 355, 364` → `acp-session-update-converter.ts:81-88` (typed origin); `grok` and `deepseek-harness` have no producer of their own (`grep` finds none). Nothing else publishes `TURN_STARTED` into a run (`publishEvent` callers publish notices and inter-agent messages only); peer frames from another node are relayed to views, never dispatched into a local run; replayed history builds projections, not run dispatch. So only test publishers lack it. 695's design listed the five runtime producers (its design spec L36-40, L56) but not test publishers: the gap design case 37 (autobyteus-707) names | Solution Designer | Decided |
| DEC-A5 | Round A scope after the A3 product finding (the PM, 2026-12-03) | Option (b): Round A commits and hands off what is done: A4, A2, A3's probe fix, A1b, RC-13 (test code only). RC-12 moves to Round C with C1 (the same subject: the Team idle schedule; a possible missed re-arm when a fire finds the Team not quiet), with a quiet-load run (≤ 20) the PM arranges; a confirmed product defect is reported at once. FU-001 = autobyteus-727 (product, not in 725). FU-002 = a Round C design note, not built without the founder's word | PM | Decided |
| DEC-A1 | 688 Part B is not yet on `origin/personal` (checked 2026-12-03 16:40) | Round A starts on `origin/personal` @ `4a8c53c0f4`; when 688 Part B merges, A3 is refreshed onto it (its member turn frames move to the member's own stream, 688 C-6) before A3's final run | Solution Designer |
| DEC-A2 | Load | The Task asks for A1 at a 1-minute load ≤ 20; the other items at ≤ 40 (701 DEC-005). The load was 72 at 16:35: start other work and come back (TESTING.md: no wait loops) | Task / Solution Designer |
| DEC-A3 | The 219 worktree's evidence | Copied into `evidence/source/` now (the worktree may be removed) | Solution Designer |
