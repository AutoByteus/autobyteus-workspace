## Claude agents can watch long-running commands

- Agents on the Claude runtime can now use Claude's Monitor tool to watch a command or log and react to each new line, instead of failing when they try to wait. A monitor shows in the Background Tasks panel like any other background command, and counts as running while it watches.
- Claude agents can stop their own background tasks with TaskStop; the task then shows as stopped.
- With auto-execute off, a monitor that runs a command which changes files asks for your approval first, as a Bash command does.
