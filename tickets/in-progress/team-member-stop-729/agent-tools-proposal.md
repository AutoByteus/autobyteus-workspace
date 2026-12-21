# Agent tools to change what an agent or team runs on (autobyteus-729, SR-009; as settled with the founder, SR-016)

Status: **Approved** (founder, 2026-12-21, in the Solution Designer's conversation, SR-016): the three functions, their names and inputs, and `stop_if_running`. His words: "get agent runtime model, update agent runtime model. This is correct."; "we provide tools to get the status for agent team or individual agent"; "Stop if running … I would also agree with this approach … now you can continue." DEC-014 to DEC-016 are the Solution Designer's, told to him. Designed in `design-spec.md` (the parts marked **[tools]**), not built.

## Why

The founder, 2026-12-21: "Eventually it's not a user who will do the changes. The user will just talk to it … the project task manager is able to call the tool … the implementation engineer in this software engineering team, I want to use Codex runtime." Today an agent can choose runtime, model and effort only when it starts a new agent or team (`delegate_task` with `runtime_model`, "never with a run id"). A resumed one uses what was saved.

## Use cases

| ID | Kind | Trigger | Steps -> expected outcome | Refusals |
| --- | --- | --- | --- | --- |
| UC-015 | Agent | The user asks what a delegated agent or team runs on | Read -> its runtime, model and settings; for a team also each member's. Nothing starts or changes | Not one of the caller's; on another node; the wrong kind of ID |
| UC-016 | Agent | The user asks to change an individual agent, one or more members of a team, or the whole team | Change -> the choice is checked; a stopped or idle one is changed at once, the system doing the stop (the individual agent; only the named members; the whole team); all is saved in one write; the answer shows what runs on what now. It uses the new choice from its next message, in the same run with its history | Something that has to stop is running: nothing is stopped or saved; it is named, with how to go on. The choice cannot be used: nothing is stopped or saved, the usable ones are named. A member's own run ID: the answer names the team ID and member name to use |
| UC-017 | Agent | As UC-016, and running work may be cut off | Change with `stop_if_running: true` -> what runs is stopped too; the answer names who was cut off, so the agent can message it to go on | A stop or the write fails: nothing is saved; the answer says who was cut off |
| UC-018 | Agent | The agent wants to know whether an agent or team it delegated is working, for example before a change | Status -> running, idle, error or stopped; for a team also each member's. Nothing starts | As UC-015 |

## The three functions

```ts
get_agent_status(
  target_agent_run_id?: string,   // an individual agent
  target_team_run_id?: string     // a team; give exactly one
)

get_agent_runtime_model(
  target_agent_run_id?: string,
  target_team_run_id?: string
)

update_agent_runtime_model(
  target_agent_run_id?: string,
  target_team_run_id?: string,
  runtime_model: {                // same as in delegate_task
    runtime?: string, model?: string, settings?: object,
    members?: [ { name: string, runtime: string, model: string, settings?: object } ]   // only for a team
  },
  stop_if_running?: boolean       // default false
)
```

The descriptions are part of the design: a model chooses and fills a tool by them. The change tool's, in substance:

> Change the runtime and model of an agent or team you delegated. An idle or stopped agent is changed directly. If an agent that has to change is running, nothing is changed unless you set stop_if_running to true; its current work is then cut off. For the whole team, this applies to every member. Check with get_agent_status first. The new choice is used from the next message.

The answers are in `design-spec.md`, Data Contract.

Rules:
- Runtime and model come together; settings left out take the model's defaults (as in `delegate_task`).
- A whole-team choice changes every member and the team's own choice (as REQ-009); a named member's choice wins; with named members only, everyone else keeps working and is unchanged.
- All or nothing: one invalid choice, one running agent without `stop_if_running`, or one failed stop saves nothing. The choice is checked before anything is stopped.
- None of the tools starts anything. The agent resumes as today: a message, or `delegate_task` with the run ID.
- The status words are those of the screen and of `list_running_agents`: running, idle, error; and stopped.

## Requirements

| ID | Requirement |
| --- | --- |
| REQ-017 | The read tool of UC-015. |
| REQ-018 | The change tool of UC-016 and UC-017, for an individual agent and a team, stopped or live. It follows the screen's rule (an agent is stopped to change it, the Team is stopped to change the Team), with the system doing the stop; it cuts running work off only with `stop_if_running`; and it ends in the screen's saves: no second save path. The saved settings record who chose them. |
| REQ-019 | Only the agent that delegated the run (its latest assignment) can read or change it. Not itself, its own team, a teammate, a run the user started, an application's run, or a run on another node; each refusal says why. |
| REQ-020 | The tools are opt-in: an agent has them only when its definition lists them; they appear in the tool picker and work the same on every runtime. |
| REQ-021 | The Project Task Manager's definition lists all three, and `list_available_agent_runtimes`, which it does not have today and needs to name a model and its effort values. Its instructions: change only when the user asks; when something is running, ask whether to wait or stop it; message whoever was cut off to go on; before it resumes a stopped team, show each member's runtime, model and effort and get the user's yes. |
| REQ-022 | The status tool of UC-018. |

## Acceptance criteria

| ID | Requirement | Check |
| --- | --- | --- |
| AC-027 | REQ-017 | A three-member team and an individual agent, live and stopped: the read shows the saved choices; nothing starts |
| AC-028 | REQ-018 | Stopped team: one member changed from one runtime to another with an effort; the team stays stopped; its next message runs that member on the new choice in the same run, history kept; the others unchanged |
| AC-029 | REQ-018 | Live team, one member changed: the other members' turns are not interrupted |
| AC-030 | REQ-018 | Live team, a running member changed without `stop_if_running`: refused and named, its turn goes on, nothing stopped or saved. With it: its turn ends, it is saved and named as interrupted. The whole team: the same rule for all members; it stops, every member and the team have the choice, and a message that arrives meanwhile starts it on the new one |
| AC-031 | REQ-018 | Two members, one with a model that is not offered: nothing stopped or saved; the answer names usable models |
| AC-032 | REQ-019 | Another agent's run, the user's run, the caller itself, its own team, a run on another node: refused, nothing read or changed |
| AC-033 | REQ-020 | An agent without the tools in its definition does not have them; with them, the same answers on AutoByteus and over Agent Tools MCP |
| AC-034 | REQ-021 | On a test node, "put the implementation engineer on Codex with <model>, high effort" in the manager's chat ends with that change saved, and the manager shows the members before it resumes a stopped team |
| AC-035 | REQ-018 | An individual delegated agent, stopped, idle and running: as AC-030; a message that arrives meanwhile starts it on the new choice, history kept |
| AC-036 | REQ-018 | A member's own run ID, or `members` for an individual agent: nothing changed; the answer says what to use |
| AC-037 | REQ-022 | A three-member team, one running, one idle, one stopped, and an individual agent: the status tool shows them and the team's; a stopped one is not started |
| AC-038 | REQ-018, REQ-022 | The status read as idle, then a message sets the agent to work, then the change without `stop_if_running`: refused and named |

## Decisions

| ID | Decision | Why | Owner |
| --- | --- | --- | --- |
| DEC-011 | The change tool stops and then changes, in one call; no separate stop tool | Between two separate calls a message could start the agent again on the old choice | Founder, 2026-12-21 |
| DEC-012 | For named members stop only those; for a whole-team change stop the team | One member's change must not stop the others; the team is stopped to change the team (DEC-017) | Founder, 2026-12-21 |
| DEC-013 | Running work is cut off only with `stop_if_running: true`; an idle agent is stopped without asking. The agent can read the status first | The founder: with a silent stop "it becomes a little bit intransparent" for the manager. The permission is needed beside the status, which can change between two calls | Founder, 2026-12-21 (the SR-015 answer "always stop" is withdrawn) |
| DEC-014 | Before resuming a stopped team the manager shows the settings and waits for a yes | His stopped team on old choices (PM, 2026-12-21) | Solution Designer; told to the founder |
| DEC-015 | First version: runs on this node that the agent itself delegated | Otherwise any agent with the tool could stop and change the user's own chats. The functions stay the same when it is widened | Solution Designer; told to the founder, who can widen it |
| DEC-016 | Build order: finish the server Save (step 4), then these tools, then the screens | The tools need only the server part, and he needs them first | Solution Designer; told to the founder |

## Checked against the code

`investigation-notes.md` A-57…A-68; the design uses them.
