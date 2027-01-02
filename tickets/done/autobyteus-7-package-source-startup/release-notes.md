## Moving an agent package

You can remove an agent package, import it from its new place (for example from GitHub instead of a local folder) and start your agents, without deleting skill links by hand.

## Improvements
- Removing an agent package also removes the skill links AutoByteus made to it in your workspaces, unless an agent is using them.

## Fixes
- When old skill links keep an agent from starting, the message shows the old and the new location and a **Use new location** button. After pressing it, send the message again. In a single-agent chat you may need to type it again.
- When another agent still uses the old copy, the message names that agent. Stop it, then send the message again.
