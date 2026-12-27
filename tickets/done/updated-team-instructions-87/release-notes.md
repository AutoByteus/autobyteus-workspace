## What you need to do

- If you use a node on another computer or in Docker, update it together with your desktop app: a newer app can't load Agent Teams from an older node, and an older app can't switch accounts on an updated node.
- Update the **Computer Engine** under Settings → Extensions.
- Then tick **Computer Engine** under Extensions on each agent that uses computers. Until then those agents have no computer tools.
- **Applications that use computers:** an application no longer starts if one of its agents or Teams still names a computer tool (`create_computer`, `list_computers`, `run_in_computer`, `stop_computer`, `destroy_computer`) in `toolNames`. AutoByteus says "tool 'create_computer' is not registered". If you rely on such an application, update it before you update AutoByteus. Its author removes these names and adds `"extensionIds": ["computer-engine"]` to the agent's `agent-config.json`. That version needs v1.5.21-beta.16 or newer with Computer Engine 2.0.0; on an older AutoByteus its agents have no computer tools.

## Improvements

- After you install a newer version of an application, its agents work with the new instructions. A continued conversation keeps its history, and you no longer have to restart AutoByteus.
- After you edit an agent team, new and continued runs use the new team instructions, also without a restart.
- An application's existing team conversations follow the new version's members and handoff rules: new members can be reached, removed members leave, and the others are told.
- A team member that is removed or replaced while it works finishes its turn, and its result still reaches the application.

## Changes

- Installing over a running application (Update, Reinstall, Reload or Replace) now stops the application and its agents first. It starts again when you open it. The Replace question says so.
- If you build an application with Studio mode, each rebuild now stops the running application. Open it again to see the new build.

## Fixes

- Stopping a run no longer cuts off a view that is open on it: the view receives the last updates of the stop, such as why a background step that was still running has stopped.
- In the model menu, when several runtimes are unavailable, the last ones no longer hang over the message box. The list now scrolls inside the menu.

## Good to know

- The Computer Engine update from 1.0.0 to 2.0.0 is now checked on Linux x86_64.
- A continued conversation on Grok Build or Antigravity keeps the instructions it began with. New conversations use the new ones.

**Full Changelog**: https://github.com/AutoByteus/autobyteus-workspace/compare/v1.5.21-beta.16...v1.5.21-beta.17

**Full Changelog**: https://github.com/AutoByteus/autobyteus-workspace/compare/v1.5.21-beta.16...v1.5.21-beta.17
