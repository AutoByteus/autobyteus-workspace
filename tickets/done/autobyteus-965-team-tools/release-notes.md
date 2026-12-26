## What you need to do
- If you use a node on another computer or in Docker, update it together with your desktop app: a newer app can't load Agent Teams from an older node.

## What's New
- Added a Tools section to Agent Teams. Tools you set on a Team are given to every member, on top of its own, on every runtime and wherever the Team runs. Members that are already running pick up a change without a restart and are told what changed.
- For a Team from a package, your choice of tools is your personal setting: package updates keep it, and you can reset it to the package's setting.
- Two limits: a run that an application started gets a tool change only at the application's next run, and Claude Code may still list a removed tool until the agent's session ends, but using it is refused.

## Fixes
- Fixed pressing Enter in a text field of the agent form, which could add a whole group of tools by accident.
