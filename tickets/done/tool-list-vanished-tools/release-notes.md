## Fixes

- **Agents keep their MCP server tools after the app restarts.** A run that was brought back after a restart could lose the tools of MCP servers configured in Settings → MCP, and was told they were "No longer available" although its agent still lists them. It now gets those tools as soon as the servers have started, and is not told they are gone while the servers are still starting. If a server cannot start, the agent is told its tools are no longer available once the start has ended.
- **Running agents follow changes to your MCP servers.** After you re-discover a server's tools, running agents that list them get them (again) and are told "Now available". After you disable or delete a server, they lose its tools and are told "No longer available". A re-discovery that changes nothing shows nothing.

Checked with restarts of a built server on a real MCP server, on scripted Antigravity runs and on live Claude and Codex runs. Not tried live: Grok and DeepSeek (checked with scripted runs and unit tests).
