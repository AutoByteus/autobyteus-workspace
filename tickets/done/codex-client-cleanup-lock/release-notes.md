# Release Notes — Codex Agents No Longer Get Stuck In A Workspace

## Fixed
- A Codex agent no longer stays refused in a workspace with "Codex client generation for '…' has unresolved cleanup" until the server restarts. This happened after Codex's background process crashed, was killed, or could not be shut down cleanly.
- When the Codex process stops unexpectedly, the next message to any Codex agent in that workspace starts a fresh Codex process. The agents work again, without a server restart.
- An agent whose Codex process stopped while it was handling a message can be resumed and messaged again. It no longer fails with "Codex thread still owns preparation/cleanup".
- Messages to a Codex agent that arrive while another agent in the same workspace is finishing no longer fail now and then. They wait a moment and go through.

## Notes
- In the rare case that an old Codex process cannot be stopped, the message says so and names the process. AutoByteus tries again on the next message. If it keeps happening, restart the AutoByteus server.
- The server log now records when a Codex process stops unexpectedly, when stopping one fails or has to be forced, and when a start waited or was refused.
- When you run the AutoByteus server in a terminal, pressing Ctrl+C there no longer stops the Codex processes directly. The server stops them when it shuts down.
