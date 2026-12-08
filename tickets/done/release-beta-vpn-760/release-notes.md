## What you need to do

- **Update your nodes together with the app.** This version's Settings → Extensions and its list of found nodes ask a node for information that an older node does not have.
- **Docker nodes need a new image for this release,** not only an in-place update. On their computer run `autobyteus-docker upgrade --all --tag 1.5.16-beta.1` (or `--tag beta` to keep following betas). A plain `upgrade --all` keeps each node's saved tag, so a node on `latest` would stay on 1.5.15. `autobyteus-docker status` shows why a node cannot update in place.
- **If your agents used sandboxes:** in each such agent's tool list, replace `create_sandbox`, `run_in_sandbox` and `destroy_sandbox` with `create_computer`, `run_in_computer` and `destroy_computer`, and use the `autobyteus-computers` skill instead of `autobyteus-sandboxes`. The old names no longer exist.
- **Do not go back to an older version after updating.** The first start converts sandbox data once. If you need to go back, contact support instead of installing an older version.

## What changed in this beta

- **Your VPN.** Use the VPN your computer is already on, such as WireGuard or OpenVPN, as the private network between your AutoByteus nodes. Install it from Settings → Extensions → Network providers, then on each node open Nodes and press **Use this network**, and use one access code once. Nothing is opened to the internet, and every request still needs its credential. While Your VPN is in use, a node accepts connections from that VPN at once, and access codes carry the node's VPN address. **Visible on my VPN** and **Found on your VPN** let nodes on the same VPN find each other. It is for AutoByteus running directly on a computer: a node in Docker cannot use it.
- **Switch between Tailscale and Your VPN in one step.** If the new network does not become ready within a minute, the node goes back to the old one.
- **Computers.** An agent can create a disposable Linux desktop with its own web browser, run commands in it and use the browser. Nothing of yours is inside it except the folders the agent shares with it. It can also hold AutoByteus, to try out an agent package. Needs a Mac with Docker Desktop. The **Computers** tab (formerly VNC Viewer) shows each computer of the run you are viewing: watch it, or switch to Control and sign in to a website yourself. A computer is removed 30 minutes after its last use. It has full access to the internet and your local network, and whatever you sign in to inside it stays there until the computer is removed. Sandboxes left from the previous version are removed at the first start; their result files are kept.
- **Attach any kind of file,** such as logs, patches and archives; agents get it by its path. This works in chat on the desktop and on the phone, and on a Project Task. A file the app can show opens in the file viewer; any other file downloads under its own name.

## Known gaps in this beta

- **Your VPN** was not tried with the official WireGuard app on macOS, nor on Windows with all traffic sent through the VPN, and phones over a VPN were not tested. A switch between the real Tailscale extension and Your VPN was not run (a stand-in provider took Tailscale's side).
- **Computers:** the web browser inside a computer shows a "--no-sandbox" warning bar.
- **Attached files:** in the phone apps, Download is offered only for PDFs and images. A file without an extension, such as `NOTES`, shows as `NOTES.bin` once sent.

**Full Changelog**: https://github.com/AutoByteus/autobyteus-workspace/compare/v1.5.15...v1.5.16-beta.1

