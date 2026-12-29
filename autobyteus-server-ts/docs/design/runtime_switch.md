# Agent Runtime Switch: The Standard Behavior

What happens when an agent that already has a conversation gets another agent
runtime, model or model setting. It is the same everywhere in AutoByteus; the
one exception is named below. A feature that switches agents uses it as it is. Words: `GLOSSARY.md`, *Agent
runtime switch*. How it is stored and carried out:
[Run History](../modules/run_history.md) and
[Agent Team Execution](../modules/agent_team_execution.md#agent-runtime-switch-of-a-member).

## The rule

**Stop, update, hand over.**

1. **Stop.** The agent's old program is stopped. An agent at work is stopped
   too, never waited for: its work can take hours.
2. **Update.** The new runtime, model and settings are saved for the run. It
   keeps its run ID, chat, history and workspace.
3. **Hand over.** The new program starts. When it is a new session, its first
   input carries the hand-over message: where the journals are, to read the
   newest one completely, that an interrupted step was cut off, and to check
   the background tasks it still needs. When the session goes on (another
   model of the same runtime, as a rule), there is no hand-over: the agent
   still has its conversation.

## Who stops an agent that works

| Where | An agent at work | The new program starts |
| --- | --- | --- |
| Settings of a run | The person presses Stop first; the settings are locked until then | With the next message |
| A pick in an application's chat | The person presses Stop first; the pick is refused until then | At once for a single agent, with the next message for a team member |
| Save in an application's Configure | The Save stops it (Configure says so beforehand) | At once for a live single agent, and for a team member that was at work; else with the next message. One that was at work goes on by itself |
| An agent changes a run it delegated, with `stop_if_running` | The change stops it, and says which work was cut off | With the next message, which the delegating agent sends |
| A switched or renewed account of a runtime | The platform stops it; the agent that asked for the change is stopped last, after its turn | At once for an agent that was at work, which goes on by itself; else with the next message. An application's agents: see below |
| "Switch and continue" after a failed answer | It is not at work | At once |

An agent that a Save in Configure or an account change stopped at its work goes
on by itself: it gets a short platform notice as its next input, which says why
it was stopped, that its turn did not finish and that its background tasks
ended. The hand-over message, if there is one, comes in front of it. An agent
that a person stopped, or that was at rest, gets no notice and waits for its
next message.

The exception: after an account change an application's agents are not told to
go on. A single one is started again at once, a team's member with its next
message; what it was working on waits until somebody writes to it.

## When it does not work

- **Refused before the update** (for example, the model is not offered now):
  nothing changes, and an agent at work is not stopped. The person is told why.
- **The new program does not start** (for example, it is not installed): the run
  **stays on the saved runtime and model**, stopped. The next message tries the
  start again and shows the reason if it fails; a Save in Configure names it
  at once. The person picks another model if he wants to. An application's
  single conversation has then ended, like any whose agent stops, and that
  message opens it again.
- **The runtime has no usage left:** this is not checked at the switch. The
  program starts, its first answer fails with the usage limit, and the chat
  offers to continue or to switch and continue. AutoByteus switches by itself
  only with Model Routing and auto-approve on, and never an application's agent
  ([Model Routing contract](../../../docs/model-routing-contract.md)).

## What the platform does not do

- It does not go back to the old runtime or model by itself.
- It does not wait until an agent has finished.
- It does not remember a switch that was refused and try it again later.

The last model a person chose is the one that counts, and he can see it. Each of
these three was once designed for one feature (autobyteus-98), without anybody
having asked for it, and made it much larger. A feature that seems to need
something beyond this page is a question for the user first; if he agrees, this
page changes with it.
