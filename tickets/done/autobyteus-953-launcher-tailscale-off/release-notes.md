## The Docker launcher works with Tailscale switched off

(For the release that includes this change. User-facing. No release is made with this ticket: the launcher change is live from the `personal` branch as soon as it is merged.)

## What you need to do

- **Docker nodes on a computer with Tailscale: update the launcher.** Run the install command again. An installed launcher prints it in its "A newer AutoByteus Docker launcher is available" line.
  - macOS / Linux: `curl -fsSL https://raw.githubusercontent.com/AutoByteus/autobyteus-workspace/personal/scripts/public/docker/autobyteus-docker.sh | bash -s -- install`
  - Windows PowerShell: `powershell -NoProfile -ExecutionPolicy Bypass -Command "irm https://raw.githubusercontent.com/AutoByteus/autobyteus-workspace/personal/scripts/public/docker/autobyteus-docker.ps1 | iex; autobyteus-docker install"`
- **A node that was left without a container:** run `autobyteus-docker access-code --name <node>`. It starts again on its saved port with its data.

## Fixed

- With Tailscale installed but switched off, `new-container`, `access-code`, `vpn`, `upgrade --all`, `workspace apply` and `reset` no longer fail and leave a node without a container. The node is published on this computer only and keeps its port and data. After you switch Tailscale on again, run `autobyteus-docker access-code --name <node>` to reach it over Tailscale.
- When Docker refuses to publish on an address the computer does not have, the launcher stops after one attempt and says why, instead of trying five ports.
- When starting a node fails after its old container was removed, the message says that the node's data is kept and that the same command starts it again.

## Good to know

- On Windows this was checked with PowerShell 7.
