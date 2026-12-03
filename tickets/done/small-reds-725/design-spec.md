# Design Spec — small-reds-725, Round A

## Basis

SR-001 · Requirements Round A approved (Solution Designer within the direction, user informed) · Status `Ready` · Authorities: architecture-design, design-principles, `DESIGN.md`, `TESTING.md`.

## Task Size And Architectural Risk

- Round A: `Medium` (three suites' test-side fixes plus root-cause work, maybe a shared load-safe wait) / `Low` (test code; a product defect stops the round instead of a fix).
- Escalation: any product cause (report at once, stop); a change to a rule file (proposal only, unmerged commit).

## Intended Change And Method (per item)

- **A4 (first):** fix N1's fixture and every other test publisher of `TURN_STARTED` without `origin` (search the test folders, gated files included); then one whole server unit run (`pnpm -C autobyteus-server-ts test:unit` or the project's whole-suite command, load ≤ 40), fix same-cause failures, list others. Name the effect of `resolveAgentRunTurnStartOrigin`'s throw inside `onCanonicalEventsDispatched` (does the dispatch queue stop, does the run turn to error, is the event delivered?) by reading and, if cheap, a unit case; propose the safest behavior (e.g. one typed `TURN_STARTED` constructor every producer uses, so `origin` cannot be omitted at compile time, keeping the loud check) for a later Task; no product change in this round.

- **A1:** run the two-server suite whole (its cases share state) at a 1-minute load ≤ 20; record per-step times (the suite's receipt, `REMOTE_E2E_EVIDENCE_DIR`). Green → find the step whose time grows with load (beta's restore, the idle schedule's fire, the delegator's wake) and make that wait load-safe from its cause (Rule 12; the shared `os-latency-under-load.ts` pattern), not by widening blindly. Red at normal load → temporary diagnostics on beta (root events reaching `DelegatedTeamIdleShutdown.onRootEvent`, `shutDownIfQuiet` answers; the wake path of RC-13) to find the cause; product → stop and report. Answer "same rule local and remote" from the code (one owner, `delegated-team-idle-shutdown.ts`, for both) plus, if the cause points there, a scripted local Team copy whose non-coordinator member holds a background step.
- **A1b:** reproduce each under its condition (parallel unit run; whole E2E run) only if cheap; otherwise read the wait and its timeout source; make it load-safe or report.
- **A2:** first the `CONNECTED` hypothesis (`waitConnected` from `tests/e2e/helpers/agent-stream-frames.ts` before sending, as 706 did); then the probe's per-run folder for a member; record the probe's `result.json` for the lead (variables present) and the helper (none). A lead whose turn runs but has no variables: product defect, stop.
- **A3:** read Org members through `units` (agent unit: its run; Team unit: its own Team run file's members); wait for a member's turn by its status (`/ws/run-status`, as 701/702 helpers read statuses) rather than Team-stream frames; refresh onto 688 Part B once merged before the final run; record per RSM case whether the switch works (the product answer). RSM-01/05's "agent-team turn end" timeout: the same turn-by-status fix.

## Change Scope

- In scope: the three suites/probe and, if needed, a shared test helper for a load-safe wait; no product source.
- Left alone: rule files (proposals as unmerged commits only), Rounds B/C.
- Follow-ups: none yet.

## Guidance

Founder's rules: one result per round then stop; one committed tree for the round; stop background tasks before routing; evidence only in `evidence/`; delete only your own files by exact name; no Docker against the real daemon; the vault untouched (A2 with the fake GitHub). A product, data or security defect: to me at once, stop.
