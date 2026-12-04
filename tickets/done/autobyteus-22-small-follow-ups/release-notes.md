# Release Notes — small follow-ups (autobyteus-22)

## What's new

- **A clear message when an agent's runtime is not signed in.** When Codex App Server, Claude Agent SDK, Grok Build or Antigravity CLI is not signed in on the node an agent runs on, the chat now shows one error at once instead of a series of "Reconnecting…" or "Authentication required" messages:
  "*Runtime* isn't signed in on the node this agent runs on. Sign in to *Runtime* in Settings → Agent Runtimes for that node."
  The runtime's own words stay available: under Show Details for Codex App Server and Claude Agent SDK, and at the end of the message for Grok Build (and for Antigravity CLI when it refuses to start), as "(*Runtime* said: …)". The chat can be used again right away.
- **The same message when delegating or adding a collaborator.** When an agent delegates to, or adds, an agent whose runtime is not signed in (on this node or another node), the refusal now says: "*Runtime* isn't signed in on the node the agent would run on (sign in to *Runtime* in Settings → Agent Runtimes for that node)." This replaces "*Runtime* is signed out." and Antigravity CLI's "Not signed in on this node. Run `agy` to sign in." in those messages. Settings → Agent Runtimes keeps its own status texts.
- **Relay login-token settings can be saved in Settings.** `AUTOBYTEUS_PROVIDER_RELAY_LOGIN_TOKEN_RUNTIMES` and `AUTOBYTEUS_PROVIDER_RELAY_LOGIN_TOKENS` now save and show in Settings → Server Settings like the other relay settings, instead of being refused as secrets. A value the node could not start with is refused when you save it (an unknown runtime name, or anything other than `true` or `false`). Like the other relay settings, a change applies after the node restarts.

## Fixes

- **Connecting a Docker node: the hint now works.** A node shown as "Needs connecting" now tells you to run `autobyteus-docker status` on its computer to find its node name (the one with the node's port), then `autobyteus-docker access-code --name <node>`. Before, the hint put the app's name for the node into the command, which the launcher does not know. In English and Simplified Chinese.
- **Phone Setup for a Docker node on this computer.** A Docker node added from its access code, at this computer's Tailscale or local network address, is now treated as a node on this computer: Phone Setup shows this computer's Tailscale and network state for it (for example "Ready: Tailscale is on, on this computer.") instead of saying it isn't reachable through Tailscale.

## Rolling back

Possible: this release stores no new kind of data. The two relay settings, if saved, are ordinary settings that an older version reads at startup as before.
