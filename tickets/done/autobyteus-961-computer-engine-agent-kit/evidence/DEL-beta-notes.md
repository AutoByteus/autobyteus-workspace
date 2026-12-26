## What you need to do

- If you use a node on another computer or in Docker, update it together with your desktop app: a newer app can't load Agent Teams from an older node, and an older app can't switch accounts on an updated node.
- Update the **Computer Engine** under Settings → Extensions.
- Then tick **Computer Engine** under Extensions on each agent that uses computers. Until then those agents have no computer tools.
- **Applications that use computers:** an application no longer starts if one of its agents or Teams still names a computer tool (`create_computer`, `list_computers`, `run_in_computer`, `stop_computer`, `destroy_computer`) in `toolNames`. AutoByteus says "tool 'create_computer' is not registered". If you rely on such an application, update it before you update AutoByteus. Its author removes these names and adds `"extensionIds": ["computer-engine"]` to the agent's `agent-config.json`. That version needs this beta or newer with Computer Engine 2.0.0; on an older AutoByteus its agents have no computer tools.

## What's New

- The Computer Engine itself now gives agents the computer tools and a skill that teaches them: one tick on an agent gives both, as with Desktop Control. Your computers, their files and their logins stay.
- Added a Tools section to Agent Teams. Tools you set on a Team are given to every member, on top of its own, on every runtime and wherever the Team runs. Members that are already running pick up a change without a restart and are told what changed.
- For a Team from a package, your choice of tools is your personal setting: package updates keep it, and you can reset it to the package's setting.
- Two limits for Team tools: a run that an application started gets a tool change only at the application's next run, and Claude Code may still list a removed tool until the agent's session ends, but using it is refused.

## Improvements

- Improved account switching: after you switch a runtime's account, or sign in again, agents that were working and agents that had stopped at the usage limit now continue by themselves. Each is told once what happened, so you no longer need to message them one by one.
- Idle agents are not woken, and an agent you stopped yourself stays stopped. A Team or Org you stopped with an earlier version was not remembered as stopped: if you use it again, its agent that had reached the usage limit may continue at your next account switch.

## Fixes

- An installed application's own tools keep working after an error in its run. Before, one error, in a team even a short loss of connection that mended by itself, made AutoByteus refuse every application tool of that run.
- An error a runtime recovers from within a turn is no longer reported to the application as a failed run.
- A run that failed and then works again counts as attached again, without any step from you. Applications do not need an update, and runs already marked as failed work again.
- An AutoByteus agent whose turn stops on an internal error (for example its memory file cannot be written) now shows a failed turn and answers your next message. Before, it stayed "working" and answered nothing more.
- Fixed pressing Enter in a text field of the agent form, which could add a whole group of tools by accident.

## For application authors

- An application's agent gets the computer tools by naming `computer-engine` in `extensionIds`. An application no longer starts if one of its agents or Teams still names `create_computer` or another computer tool in `toolNames`.
- `RUN_FAILED` now means a real failure. The binding status `FAILED` is not the run's end: it becomes `ATTACHED` again when the run works again, without an event.

## Good to know

- The Computer Engine update has not been checked on Linux yet.
- Claude was not checked for this beta: the release check with a real Claude conversation was skipped.
