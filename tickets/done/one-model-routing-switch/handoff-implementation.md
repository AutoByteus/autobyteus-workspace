# Handoff — Architecture Design Complete (autobyteus-675), direct implementation

- Package `one-model-routing-switch`, Project Task **autobyteus-675** (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`): ONE global Model Routing switch; includes the router's "Switch requests" instructions (was autobyteus-667)
- From: Solution Designer (run `solution_designer_ab383b2a28394f6ba52dde1f7083f5bd`); To: Implementation Engineer
- Date 2026-11-30; solution revision SR-002; classification `Medium` / `Low` → direct implementation
- Task re-read with `get_project_task` 2026-11-30 (comments: scope = only two situations; item 6 split to autobyteus-683; the founder's decisions)

## The founder's direction and decisions (requirements-doc.md DEC-001…007)

Model Routing ON = the router chooses in two situations: (a) a delegated agent/member with no usable default, (b) a run whose runtime reached its usage limit (switch request; history → node → Error as safety net if the router does not answer in 40 s). OFF = completely as before autobyteus-646: no usage-limit event, no exhaustion memory, no switch, no exhausted-default skip; a run at its limit stops with the runtime's message. Default off. The usage-limit setting, its status field and mutation are removed; a stored value is left untouched (no migration). Router instructions text: written by the Solution Designer at the founder's request (design-spec § Data Contract).

**Done when (Task):** one switch exists; when it is on the router chooses in both situations; the usage-limit switch is gone; the router answers a switch request in a built-server test; the founder approved the router text (delegated) and the "off" behaviour; docs updated; merged into personal. No release.

## What to build

`design-spec.md` § Change Scope, Spines, Ownership, Tests. Data contract and validation W1…W9 are in § Data Contract. Key point: `readModelRoutingEnabled` is the only switch; detector and listener read it per event; the delegation's exhausted verdict only with the resolver's `routing` (null while off) — no second switch read.

## Testing

Normal tests (the founder's standing direction); synthesized data; real keys only from the test vault (`AUTOBYTEUS_TEST_VAULT=~/.autobyteus-test/vault`); never the founder's node or settings. Base note: test-only GraphQL fields `restoreAgentRun` / `agentRunCollaborationMemberProjection` were removed (autobyteus-546, `0c7f18de9d`); use `autobyteus-server-ts/tests/e2e/helpers/restore-agent-run.ts`.

## Artifacts (absolute paths)

- /Users/normy/autobyteus_org/autobyteus-worktrees/one-model-routing-switch/tickets/in-progress/one-model-routing-switch/requirements-doc.md
- /Users/normy/autobyteus_org/autobyteus-worktrees/one-model-routing-switch/tickets/in-progress/one-model-routing-switch/investigation-notes.md
- /Users/normy/autobyteus_org/autobyteus-worktrees/one-model-routing-switch/tickets/in-progress/one-model-routing-switch/design-spec.md
- /Users/normy/autobyteus_org/autobyteus-worktrees/one-model-routing-switch/tickets/in-progress/one-model-routing-switch/solution-revision-record.md

## Workspace

Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/one-model-routing-switch`, branch `codex/one-model-routing-switch`, base `origin/personal` `a6fbab07eb` (refresh before building; `0c7f18de9d` and later are newer); documents uncommitted; target `origin/personal`.

## Route taken

- 2026-11-30: rule "Architecture Design Complete with task_size=Small or Medium and architectural_risk=Low" → `/implementation_engineer` (team addresses are now relative to the team root), delivered.
