# Release notes

## What you need to do

- Update the **Computer Engine** under Settings → Extensions.
- Then tick **Computer Engine** under Extensions on each agent that uses computers. Until then those agents have no computer tools.
- **Applications that use computers:** an application no longer starts if one of its agents or Teams still names a computer tool (`create_computer`, `list_computers`, `run_in_computer`, `stop_computer`, `destroy_computer`) in `toolNames`. AutoByteus says "tool 'create_computer' is not registered". If you rely on such an application, update it before you update AutoByteus. Its author removes these names and adds `"extensionIds": ["computer-engine"]` to the agent's `agent-config.json`. That version needs this beta or newer with Computer Engine 2.0.0; on an older AutoByteus its agents have no computer tools.

## What's New

- The Computer Engine itself now gives agents the computer tools and a skill that teaches them: one tick on an agent gives both, as with Desktop Control. Your computers, their files and their logins stay.

## For application authors

- An application's agent gets the computer tools by naming `computer-engine` in `extensionIds`. An application no longer starts if one of its agents or Teams still names `create_computer` or another computer tool in `toolNames`.

## Good to know

- The Computer Engine update has not been checked on Linux yet.
- Claude was not checked for this beta: the release check with a real Claude conversation was skipped.
