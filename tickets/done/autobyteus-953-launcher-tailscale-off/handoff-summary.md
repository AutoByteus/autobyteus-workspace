# Handoff Summary: autobyteus-953, the Docker launcher with Tailscale switched off

## What changed

- Both public launchers (bash and PowerShell) use the Tailscale address only while this computer has it. With Tailscale installed and off, a node is published on this computer only and keeps its port and named volumes.
- A refusal for a missing address gets one attempt and a clear error, not five ports.
- The final error says the node's named volumes are kept and that the same command starts it.
- Launcher revision 3: installed launchers print the reinstall command.
- Docs: where a node's port is published (two READMEs, Node Access Model).

## What you need to do

1. Install the launcher again (an installed launcher is a local copy):
   `curl -fsSL https://raw.githubusercontent.com/AutoByteus/autobyteus-workspace/personal/scripts/public/docker/autobyteus-docker.sh | bash -s -- install`
2. Then `autobyteus-docker access-code --name autobyteus-server-0`: it starts that node on its saved port with its volumes, published on this computer only while Tailscale is off.
3. After you switch Tailscale on again, run the same `access-code` command to publish the node on the Tailscale address.

## Tell the user

- **FU-003 (older, not fixed here):** under Windows PowerShell 5.1, which the README's Windows install line runs, the PowerShell launcher cannot create a node, before and after this change. The Windows proof (AC-008) is for PowerShell 7.

## State

- Base: `origin/personal` `6a569d8bd7`, not moved; nothing to rerun.
- Verification: from evidence, no user check needed (release/deployment report).
- Release: none. The merge into `personal` publishes the launcher.
- Published: merge `9629361781`; Windows run `51754599354` passed; public files and the macOS/Linux install command checked (`evidence/DLV-02-published-launcher.log`).
- Your node: `autobyteus-server-0` still had no container after the merge (read only); `autobyteus-server-1` and `-2` are stopped. None was touched.

## Not measured

- Windows with a real Tailscale switched off; Docker Desktop for Windows' refusal text (an unknown wording gives the old retries, then the "volumes are kept" line).
- The user's own Mac with its Tailscale on (measured in a macOS VM with a real client).

## Follow-ups (`follow-ups.md`)

- FU-001, FU-002, FU-003, FU-006: not urgent. FU-004, FU-005: urgent, already sent to `/project_task_manager` on 2026-12-25.
