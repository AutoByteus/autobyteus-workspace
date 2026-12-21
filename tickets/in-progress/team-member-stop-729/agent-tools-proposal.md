# Agent tools to change what an agent or team runs on (autobyteus-729, SR-009; as the founder shaped them, SR-015)

Status: **Approved** (founder, 2026-12-21, in the Solution Designer's conversation): the two functions, their names and inputs, and that a change always stops what runs. His words: "get agent runtime model, update agent runtime model. This is correct."; "if it's running then it should stop"; "I can just update anyways … the system handles this for me." DEC-014 to DEC-016 are the Solution Designer's, told to him. Designed in `design-spec.md` (the parts marked **[tools]**), not built.

## Why

The founder, 2026-12-21: "Eventually it's not a user who will do the changes. The user will just talk to it … the project task manager is able to call the tool … the implementation engineer in this software engineering team, I want to use Codex runtime." Today an agent can choose runtime, model and effort only when it starts a new agent or team (`delegate_task` with `runtime_model`, "never with a run id"). A resumed one uses what was saved.

## Use cases

| ID | Kind | Trigger | Steps -> expected outcome | Refusals |
| --- | --- | --- | --- | --- |
| UC-015 | Agent | The user asks what a delegated agent or team runs on | Read -> its state, runtime, model and settings; for a team also each member's. Nothing starts or changes | Not one of the caller's; on another node; the wrong kind of ID |
| UC-016 | Agent | The user asks to change an individual agent, one or more members of a team, or the whole team | Change, without looking first whether something runs -> the choice is checked; what has to stop is stopped (the individual agent; only the named members; the whole team); all is saved in one write; the answer shows how things are now and who was cut off in its work. It uses the new choice from its next message, in the same run with its history | The choice cannot be used: nothing is stopped or saved, the usable ones are named. A stop or the write fails: nothing is saved, the answer says how things are now. A member's own run ID: the answer names the team ID and member name to use |
| UC-017 | — | Withdrawn (SR-015): a change always stops what runs | — | — |

## The two functions

```ts
get_agent_runtime_model(
  target_agent_run_id?: string,   // an individual agent
  target_team_run_id?: string     // a team; give exactly one
)

update_agent_runtime_model(
  target_agent_run_id?: string,   // an individual agent
  target_team_run_id?: string,    // a team; give exactly one
  runtime_model: {                // same as in delegate_task
    runtime?: string, model?: string, settings?: object,
    members?: [ { name: string, runtime: string, model: string, settings?: object } ]   // only for a team
  }
)
```

The answers are in `design-spec.md`, Data Contract.

Rules:
- Runtime and model come together; settings left out take the model's defaults (as in `delegate_task`).
- A whole-team choice changes every member and the team's own choice (as REQ-009); a named member's choice wins; with named members only, everyone else keeps working and is unchanged.
- All or nothing: one invalid choice or one failed stop saves nothing. The choice is checked before anything is stopped.
- Neither tool starts anything. The agent resumes as today: a message, or `delegate_task` with the run ID.
- States use the words of the screen and of `list_running_agents`: running, idle, error, stopped.

## Requirements

| ID | Requirement |
| --- | --- |
| REQ-017 | The read tool of UC-015. |
| REQ-018 | The change tool of UC-016, for an individual agent and a team, stopped or live. It follows the screen's rule (an agent is stopped to change it, the Team is stopped to change the Team), with the system doing the stop, and ends in the screen's saves: no second save path. The saved settings record who chose them. |
| REQ-019 | Only the agent that delegated the run (its latest assignment) can read or change it. Not itself, its own team, a teammate, a run the user started, an application's run, or a run on another node; each refusal says why. |
| REQ-020 | Both tools are opt-in: an agent has them only when its definition lists them; they appear in the tool picker and work the same on every runtime. |
| REQ-021 | The Project Task Manager's definition lists both, and `list_available_agent_runtimes`, which it does not have today and needs to name a model and its effort values. Its instructions: change only when the user asks; message whoever was cut off to go on; before it resumes a stopped team, show each member's runtime, model and effort and get the user's yes. |

## Acceptance criteria

| ID | Requirement | Check |
| --- | --- | --- |
| AC-027 | REQ-017 | Three-member team, one running, one idle, one stopped, and an individual agent: the read shows the states and saved choices; nothing starts |
| AC-028 | REQ-018 | Stopped team: one member changed from one runtime to another with an effort; the team stays stopped; its next message runs that member on the new choice in the same run, history kept; the others unchanged |
| AC-029 | REQ-018 | Live team, one member changed: the other members' turns are not interrupted |
| AC-030 | REQ-018 | Live team: a running member changed: its turn ends, it is saved and named as interrupted. The whole team changed: it stops, every member and the team have the choice, and a message that arrives meanwhile starts it on the new one |
| AC-031 | REQ-018 | Two members, one with a model that is not offered: nothing stopped or saved; the answer names usable models |
| AC-032 | REQ-019 | Another agent's run, the user's run, the caller itself, its own team, a run on another node: refused, nothing read or changed |
| AC-033 | REQ-020 | An agent without the tools in its definition does not have them; with them, the same answers on AutoByteus and over Agent Tools MCP |
| AC-034 | REQ-021 | On a test node, "put the implementation engineer on Codex with <model>, high effort" in the manager's chat ends with that change saved, and the manager shows the members before it resumes a stopped team |
| AC-035 | REQ-018 | An individual delegated agent, running, idle and stopped: it is stopped when needed and saved; a message that arrives meanwhile starts it on the new choice, history kept |
| AC-036 | REQ-018 | A member's own run ID, or `members` for an individual agent: nothing changed; the answer says what to use |

## Decisions

| ID | Decision | Why | Owner |
| --- | --- | --- | --- |
| DEC-011 | The change tool stops and then changes, in one call | Between two separate calls a message could start the agent again on the old choice | Founder, 2026-12-21 |
| DEC-012 | For named members stop only those; for a whole-team change stop the team | One member's change must not stop the others; the team is stopped to change the team (DEC-017) | Founder, 2026-12-21 |
| DEC-013 | What runs is always stopped; no permission input, and the agent need not look first | "From the agent perspective, I don't care if you're running or not, but the system handles this for me." The cut-off turn is named in the answer | Founder, 2026-12-21 (replaces "never without the user's word") |
| DEC-014 | Before resuming a stopped team the manager shows the settings and waits for a yes | His stopped team on old choices (PM, 2026-12-21) | Solution Designer; told to the founder |
| DEC-015 | First version: runs on this node that the agent itself delegated | Otherwise any agent with the tool could stop and change the user's own chats. The functions stay the same when it is widened | Solution Designer; told to the founder, who can widen it |
| DEC-016 | Build order: finish the server Save (step 4), then these tools, then the screens | The tools need only the server part, and he needs them first | Solution Designer; told to the founder |

## Checked against the code

`investigation-notes.md` A-57…A-68; the design uses them.
