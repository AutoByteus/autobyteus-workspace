# Agent tools for a delegated Team's settings (autobyteus-729, SR-009)

Status: **Ready for Approval** (founder). Not designed in detail and not built. The rest of the ticket stays approved as it is.

## Why

The founder, 2026-12-21: "Eventually it's not a user who will do the changes. The user will just talk to it … the project task manager is able to call the tool … the implementation engineer in this software engineering team, I want to use Codex runtime." Today an agent can choose runtime, model and effort only when it starts a new Team (`delegate_task` with `runtime_model`, "never with a run id"). A resumed Team uses what was saved.

## Use cases

| ID | Kind | Trigger | Steps -> expected outcome | Refusals |
| --- | --- | --- | --- | --- |
| UC-015 | Agent | The user asks which settings a delegated Team has, or the agent is about to resume a stopped one | Read -> the Team's state and, per member, its state, runtime, model, settings and whether that model can run now. Nothing starts or changes | Not one of the caller's Teams; on another node |
| UC-016 | Agent | The user asks to change one or more members, or the whole Team | Change -> the tool follows the screen's rule, stop first and then change, in one call. Named members: only those are stopped; the others keep working. The whole Team: the Team is stopped. Then all is saved in one write and the result lists every member. A changed member uses the new choice from its next message, in the same run with its history | A member that would be stopped is working and stopping was not asked for: nothing is stopped or saved, the working members are named. A choice cannot be used: nothing is saved, the usable models or settings are named |
| UC-017 | Agent | As UC-016 and the user said to stop the working member now | Change with `stop_working: true` -> the working members that have to stop are stopped (their turn ends), then as UC-016; the result names them, so the agent can message them to continue | A member does not stop: nothing is saved |

## Tool contract

`get_team_run_settings`

```json
{"target_team_run_id": "software_engineering_team_…"}
```

```json
{"target_team_run_id": "…", "state": "running",
 "members": [
  {"name": "implementation_engineer", "target_agent_run_id": "…", "state": "idle",
   "runtime": "claude_agent_sdk", "model": "…", "settings": {"reasoning_effort": "high"}, "usable": true},
  {"name": "code_reviewer", "target_agent_run_id": "…", "state": "working", "runtime": "…", "model": "…",
   "usable": false, "problem": "… is no longer offered"}]}
```

`update_team_run_settings`: `runtime_model` has exactly the shape `delegate_task` takes (whole team, named members, or both; a named member wins).

```json
{"target_team_run_id": "…",
 "runtime_model": {"members": [{"name": "implementation_engineer", "runtime": "codex_app_server",
   "model": "gpt-6.3-astra", "settings": {"reasoning_effort": "high"}}]},
 "stop_working": false}
```

Answer: `{updated: true, stopped: [names], …the read's fields after the change}` or `{updated: false, message, working?: [names]}`.

Rules:
- Runtime and model come together; settings left out take the model's defaults (as in `delegate_task`). For an effort-only change the agent reads first and sends the same runtime and model.
- A whole-team choice changes every member and the Team's own choice (as REQ-009); with named members only, everyone else is unchanged.
- All or nothing: one invalid choice, one unnamed working member or one failed stop saves nothing.
- Neither tool starts or resumes a member. The agent resumes the Team as today: a message, or `delegate_task` with the Team's run ID.

## Requirements

| ID | Requirement |
| --- | --- |
| REQ-017 | The read tool of UC-015. |
| REQ-018 | The change tool of UC-016 and UC-017, on a stopped and on a live Team, with the Settings screen's rules (REQ-006, REQ-009, REQ-010: a member is stopped to change it, the Team is stopped to change the Team) and the same save: no second save path. |
| REQ-019 | Only the agent that delegated the Team (its latest assignment) can read or change it. Not its own Team, a teammate's, a Team the user started, an application's Team, or a Team on another node; each refusal says why. |
| REQ-020 | Both tools are opt-in: an agent has them only when its definition lists them; they appear in the tool picker and work the same on every runtime. |
| REQ-021 | The Project Task Manager's definition lists both. Its instructions: change only when the user asks; when a member is working, ask whether to wait or stop it; before it resumes a stopped Team, show each member's runtime, model and effort and get the user's yes. |

## Acceptance criteria

| ID | Requirement | Check |
| --- | --- | --- |
| AC-027 | REQ-017 | Three-member Team, one working, one idle, one stopped: the read shows the three states and saved choices; no member starts |
| AC-028 | REQ-018 | Stopped Team: one member changed from one runtime to another with an effort; the Team stays stopped; its next message runs that member on the new choice in the same run, history kept; the others unchanged |
| AC-029 | REQ-018 | Live Team, idle member changed: the working members' turns are not interrupted |
| AC-030 | REQ-018 | Live Team, working member, no `stop_working`: refused and named; its turn goes on; nothing saved. With `stop_working: true`: its turn ends, it is saved, the others go on |
| AC-031 | REQ-018 | Two members, one with a model that is not offered: nothing saved; the answer names usable models |
| AC-032 | REQ-019 | Another agent's Team, the caller's own Team, a Team on another node: refused, nothing read or changed |
| AC-033 | REQ-020 | An agent without the tools in its definition does not have them; with them, the same answers on AutoByteus and over Agent Tools MCP |
| AC-034 | REQ-021 | On a test node, "put the implementation engineer on Codex with <model>, high effort" in the manager's chat ends with that change saved, and the manager shows the members before it resumes the Team |

## Decisions

| ID | Decision | Why | Owner |
| --- | --- | --- | --- |
| DEC-011 | The change tool does the two steps, stop and then change, in one call | Same rule as the screen; between two separate calls a message could start the member again on the old choice | Proposed; founder |
| DEC-012 | For named members stop only those; for a whole-Team change stop the Team | The founder's rules: one member's change must not stop the others; the Team is stopped to change the Team (DEC-017) | Proposed; founder |
| DEC-013 | A working member is never cut off unless the user said so | Its unfinished turn is lost | Proposed; founder |
| DEC-014 | Before resuming a stopped Team the manager shows the settings and waits for a yes | Ryan's stopped Team on old choices (PM, 2026-12-21) | Proposed; founder |
| DEC-015 | First version: Teams on this node that the agent itself delegated | Smallest safe scope; single delegated agents, other nodes and a stop without a change are follow-ups | Proposed; founder |
| DEC-016 | Build order: finish the server Save (step 4), then these tools, then the screens | The tools need only the server part, and he needs them first | Proposed; founder |

## Checked against the code (personal 37759a4616 and this branch)

- `runtime_model`'s parsing, member matching and model check exist (`agent-collaboration/runtime-choice/`), with "Not started … delegate again" wording that must become the caller's.
- The Save for stopped Teams exists; for members of a live Team it is this ticket's `TeamLaunchSave` (uncommitted step 4), which SR-010 reduces to changed members only.
- The delegator is recorded per assignment (`DelegationIndex` entries' `delegatedFrom.delegatorAgentRunId`) and in the run's own file.
- An opt-in tool on every runtime has a pattern: `list_available_agent_runtimes` (registry tool, MCP adapter provider).
- No new stored data. The launch source `delegator` with its chooser exists, so Settings can say who chose it.
- The manager's definition is in the `autobyteus-agents` repository: a separate small change there.
