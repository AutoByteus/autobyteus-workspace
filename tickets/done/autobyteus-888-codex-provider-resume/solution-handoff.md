# Solution Handoff — autobyteus-888

- Result: `Architecture Design Complete`, SR-006. Task size `Medium`, architectural risk `Low`. Route: `/implementation_engineer`.
- Task: autobyteus-888 in Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`, from `/project_task_manager`.

## The request, in short

v1.5.20-beta.5 let the user switch Codex, Claude, Antigravity and Grok between their sign-in and an API key. The founder clicked it without meaning to: the billing moved to his key, Codex conversations broke and open ones kept billing. After looking at a repair he decided to remove the choice completely: these runtimes always use their sign-in, and the page only shows whether they are signed in. API keys are for AutoByteus's own runtime.

## State

- Requirements approved by the founder (SR-006). SR-001 to SR-005 are withdrawn, with the architecture review of SR-004 (`design-review-report.md` is history).
- Nothing is implemented and no server or web tests have been run. The probes ran on real command lines (P-1 to P-6).
- Not proven: a real answer from Anthropic in the live Claude tests (the test key has no quota left this month).

## Workspace

- Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-888-codex-provider-resume`, branch `codex/autobyteus-888-codex-provider-resume`, `origin/personal` `0ba72e1eaa` merged in, finalization target `personal`. No `node_modules` yet.

## Constraints of the Task

- No reading of secrets, no change to live data or settings, no retries or restarts of live runs, no paid calls. The founder's running app stays as it is.
- No live repair or release without the founder's explicit approval.
- Models, the founder on 2026-12-21: go for implementation. "For testing, please don't use 6.3 Astra. Testing will use much cheaper model … 6.1 [Terra]."
  - He clarified the same day what he meant: the model of the agents inside the tests, not the testing engineer's own ("Why does the testing engineer needs to change its model? I think the testing is in the separate like a electron instance"). All teammates stay as configured; the hold on API/E2E is lifted.
  - Live Codex tests of every role: `gpt-6.1-terra` (`TESTING.md`, "Live Codex model").
- The four runtimes of the founder have to stay signed in: no test signs in or out on them.

## Where to look first

- Design: Removal Plan, The Live Claude Tests, Tests To Write First.
- DeepSeek's row and relayed nodes must stay as they are (AC-022, AC-023).

## Documents (this folder)

`requirements-doc.md`, `design-spec.md`, `investigation-notes.md`, `solution-revision-record.md`, `follow-ups.md` (FU-002, not sent), `probes/`. Page: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/runtime-account-choice-888/ui-ux-spec.md` at `fd5fbcb0333ed5ac5a2c8dd5d8e9c12708024862`.
