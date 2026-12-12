# Handoff — autobyteus-789 to architecture review, round 3

- From: Solution Designer (run `solution_designer_56b5592895ea429e9a346b7eeef9f0d8`), 2026-12-12
- Answers: code review CRR-003 (failure-origin review of API/E2E round 1): Design Impact CR-005 and CR-006. The Local Fixes CR-003 and CR-004 are carried for the same implementation round.
- Classification: **Architecture Design Complete (revised)**, SR-008; task_size `Large`, architectural_risk `High`. Your Pass counts as the founder's design approval (his standing rule).

## Where the package is

- AutoByteus worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-789-lead-radar`, branch `codex/autobyteus-789-lead-radar-chat-order-phone`.
  - I fast-forwarded it to `codex/autobyteus-789-api-e2e` `4e64142ecb`, which holds the API/E2E round 1 commits and CRR-003.
  - My ticket-doc edits since then (SR-006..SR-008) are uncommitted in its ticket folder: `requirements-doc.md`, `design-spec.md`, `solution-revision-record.md`, and this file.
- Lead Radar clone `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-789-lead-radar-app`, implementation as reviewed in CRR-002/CRR-003.
- Ticket folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-789-lead-radar/tickets/in-progress/autobyteus-789-lead-radar-chat-order-phone/`. The evidence and the code review report are there after the fast-forward.

## Documents attached

- `design-spec.md` (SR-008). Its section "Failure-Origin Response (CRR-003)" indexes the changes.
- `requirements-doc.md` (SR-007 plus DEC-017). DEC-015 and DEC-016 were recorded after your round 2:
  - DEC-015: evidence route for real Tavily;
  - DEC-016: both releases are in scope, on the founder's word.
- `solution-revision-record.md` (SR-006..SR-008).
- `code-review-report.md` (CRR-003), `evidence/api-e2e/logs/API-09-upgrade-from-1.1.0.log`, `PROBE-first-turn-race.log`.

## What changed

1. **CR-005: a restored run's instructions.** The native runtime's restore put the stored working context back with its old system message. It ignored the current prompt that `SystemPromptProcessingStep` had just built.
   - The design now replaces the leading system message with the current prompt (`WorkingContextSnapshotBootstrapper`, through a new `MemoryManager.replaceWorkingContextSystemMessage`).
   - This matches Codex, which passes `baseInstructions` on `thread/resume`, and Claude, which rebuilds `carpenterSystemPrompt` at restore.
   - Recorded as DEC-017. It also applies to users' own native runs, the way Codex and Claude runs already behave.
   - Rejected: a fresh Lead Radar run seeded from the search's data. It loses the conversation's memory, needs a second binding per search, and leaves the gap between runtimes for every other app.
   - Remaining check: AC-011 live on Codex.
2. **CR-006: failed turns.** My SR-005 evidence row was wrong.
   - Each runtime reports a failure in its own raw shape: native sends only diagnostic ERRORs, Codex sends three. The lifecycle turns every shape into one `TURN_FAILED` per turn, before the turn ends.
   - The app's `ERROR` is now projected from `TURN_FAILED` for agents and teams. `TeamAgentEvent` gains the `TURN_FAILED` variant that the presentation adapter already publishes.
   - The subscription drops a re-emitted `TURN_FAILED` for a turn it already reported (a usage-limit classification).
   - The raw `ERROR` case is removed. Run failures outside a turn stay RUN_FAILED.
   - Lead Radar's pairing therefore always carries a failed turn's message, so a failed turn never reads as `incomplete`.
3. **CR-004, carried:** DS-L1's launch order is now `startAgent` (no input) → watch → `sendInput`, inside the per-search queue. A refused first send counts as a launch failure.
4. **CR-003, carried:** implementation only (the cursor uses the replay turn ID); no design change.

## For the implementation round after your Pass

Carry CR-005, CR-006, CR-004 and CR-003 together. After that, source review and API/E2E run again. They should include AC-011 on native and Codex, a native failed turn (AC-005 / AC-014), the first-turn race probe, and earlier pages (CR-003).

## Constraints that bind every later stage

- DESIGN.md and TESTING.md: isolated nodes and test data; keys only from the test vault, never from files or the environment, and nothing printed.
- Machine load: one heavy run at a time, none above load 20, no wait loops. The load was about 35 during this revision.
- Do not touch the founder's running node or installed copy.
- Releases are in scope (DEC-016), each by its own RELEASE.md. Lead Radar's release needs the real Tavily search (DEC-009 key; asked of the founder). FU-005 is urgent before that release.
- One ticket, one team: follow-ups go in `follow-ups.md`; create no tickets.
