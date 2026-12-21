# Solution Handoff — autobyteus-888

- Result: `Architecture Design Complete`, SR-002. Task size `Medium`, architectural risk `High`. Route: `/architecture_reviewer`.
- Task: autobyteus-888 in Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`, from `/project_task_manager`.

## The request, in short

On 2026-12-21 the founder switched the account of the runtimes on Settings → Agent Runtimes without meaning to. Existing conversations changed account with it: Codex refused to continue (#729), and Claude went on, billed to his API key, without a word. He wants the page to ask first, and existing conversations to keep the account they started with. History must not be lost, and billing must never change silently.

## State

- Requirements approved (SR-001): Solution Designer within the direction, founder informed. The founder approved the page himself.
- Design ready; its data contract (two small files) was shown to the founder. No decision is open.
- Nothing is implemented. No server or web tests have been run.
- Reproduced: Codex's refusal (P-1, Codex 0.179.0, no key, no paid call). Not reproduced in isolation: Claude's silent change (seen live, read in the code); the implementation starts with a failing test for it.

## Workspace

- Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-888-codex-provider-resume`, branch `codex/autobyteus-888-codex-provider-resume`, base `origin/personal` `673baca1f7`, finalization target `personal`. No `node_modules` yet.
- Page design: `/Users/normy/autobyteus_org/autobyteus-web-design`, `personal` `150d759c1ed7f609947eb73ac738a7a1c94a0bbc`, spec in `tickets/done/runtime-account-choice-888/ui-ux-spec.md`.

## Constraints of the Task

- No reading of secrets, no change to live data or settings, no retries or restarts of live runs, no paid calls. The founder's running app stays as it is.
- No live repair or release without the founder's explicit approval.
- The founder confirms runtime and model before a teammate is involved. Confirmed: Claude Opus with high reasoning (both reviewers). **Not confirmed yet: Codex `gpt-6.3-astra` (implementation, API/E2E, delivery).** Until the Solution Designer says it is confirmed, a Pass goes to the Solution Designer and not on to the implementation engineer.

## Where a second look helps most

- The rule table and its early write for runs from before this version (`Data Contract`).
- Whether any start, or any reader of the current choice on a run's path, is missing (DS-001, `Ownership Overlap Check`).
- The migration, and the choice it notes (DEC-003, E-18).

## Documents (this folder)

`requirements-doc.md`, `investigation-notes.md`, `design-spec.md`, `solution-revision-record.md`, `product-design-request.md`, `follow-ups.md` (FU-001, not sent), `probes/codex-provider-change-refusal-probe.mjs`.
