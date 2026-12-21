# Solution Handoff — autobyteus-888

- Result: `Architecture Design Complete`, SR-004. Task size `Medium`, architectural risk `High`. Route: `/architecture_reviewer`.
- Task: autobyteus-888 in Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`, from `/project_task_manager`.

## The request, in short

On 2026-12-21 the founder switched the account of the runtimes on Settings → Agent Runtimes without meaning to. Codex conversations then repeated an error, and open ones kept billing his key after he had changed back. He wants the page to ask first, and the switch to work in every conversation: where a runtime cannot continue the session, hand over as a runtime switch does.

## State

- Requirements approved by the founder (SR-003). SR-001 and SR-002 (an account kept per run) are withdrawn; do not review against them.
- The page is approved; its last sentence is being corrected by the designer (DC-04). REQ-001 has the text.
- Nothing is implemented and no server or web tests have been run. The probes ran on real command lines (P-1 to P-5).
- Unproven: Anthropic's and Google's answers on a key (test keys out of quota).

## Workspace

- Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-888-codex-provider-resume`, branch `codex/autobyteus-888-codex-provider-resume`, base `origin/personal` `673baca1f7`, finalization target `personal`. No `node_modules` yet.
- Page design: `/Users/normy/autobyteus_org/autobyteus-web-design`, `personal` `150d759c1ed7f609947eb73ac738a7a1c94a0bbc`, spec in `tickets/done/runtime-account-choice-888/ui-ux-spec.md`.

## Constraints of the Task

- No reading of secrets, no change to live data or settings, no retries or restarts of live runs, no paid calls. The founder's running app stays as it is.
- No live repair or release without the founder's explicit approval.
- The founder confirms runtime and model before a teammate is involved. Confirmed: Claude Opus with high reasoning (both reviewers). **Not confirmed yet: Codex `gpt-6.3-astra` (implementation, API/E2E, delivery).** Until the Solution Designer says it is confirmed, a Pass goes to the Solution Designer and not on to the implementation engineer.

## Where a second look helps most

- Whether any way to a ready agent bypasses the two owners (`StandaloneAgentRunLifecycleService`, `ConfiguredAgentExecutionHandle`).
- `retireIfAccountChanged` inside the owners' lanes: races with a message, a stop, a start.
- Grok's own folder.

## Documents (this folder)

`requirements-doc.md`, `investigation-notes.md`, `design-spec.md`, `solution-revision-record.md`, `product-design-request.md`, `follow-ups.md` (FU-001, not sent), `probes/codex-provider-change-refusal-probe.mjs`.
