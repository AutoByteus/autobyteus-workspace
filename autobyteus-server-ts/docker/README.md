# AutoByteus Server Docker

This is the Docker stack for `autobyteus-server-ts`.
It was moved from `autobyteus_dev_docker/server-only` so the runtime config
now lives with the TypeScript server codebase.

This setup runs `autobyteus-server-ts` in Docker.
It automatically clones and builds the required workspace dependencies:

- `autobyteus-server-ts`
- `autobyteus-ts`

The runtime image also ships with:

- Codex CLI
- Claude Code
- Antigravity CLI (`agy`)
- Grok CLI (`grok`)
- DeepSeek Harness (`dsh`), on its own Node 24

The node keeps these agent runtimes up to date itself; see
[Agent Runtimes On A Node](#agent-runtimes-on-a-node).

## Quick Start

### No-clone users: public launcher

If you want to run the published image without cloning this repository, use the public launcher. It pulls `autobyteus/autobyteus-server:latest`, creates named volumes per node, chooses non-conflicting ports, and prints the Backend URL for **Nodes -> Manage Nodes -> Add Remote Node**.

Install the local launcher once:

macOS / Linux:

```bash
curl -fsSL https://raw.githubusercontent.com/AutoByteus/autobyteus-workspace/personal/scripts/public/docker/autobyteus-docker.sh | bash -s -- install
```

Windows PowerShell:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -Command "irm https://raw.githubusercontent.com/AutoByteus/autobyteus-workspace/personal/scripts/public/docker/autobyteus-docker.ps1 | iex; autobyteus-docker install"
```

The installer writes the public launcher entry plus its adjacent platform
modules into the local install directory. Normal installed CLI usage therefore
does not require this repository checkout.

Then use direct local commands. `new-container` checks/pulls the image and creates the next indexed managed container:

```bash
autobyteus-docker new-container
```

`new-container` prints the new node's **access code** when the node is ready. Every request to a node needs a key
([Node Access Model](../docs/design/node_access_model.md)): in the desktop app, open **Manage Nodes → Add node**
and paste the code in **Access code**; it carries the node and its address, so the one paste adds and connects it. The code works once,
for 30 minutes; it is never written to a file or a log. For another code later (a second desktop, a reinstalled app),
run on the node's computer:

```bash
autobyteus-docker access-code --name autobyteus-server-0
```

The address in the code is where another computer reaches the node: this computer's Tailscale address when Tailscale
runs here, else its local-network address with `--allow-local-network`, else `127.0.0.1` (the launcher then says only
AutoByteus on this computer can use it). A node that joined a private network itself puts its own private address in.
`access-code` replaces `setup-code`; an older launcher asking a newer node for a `setup-code` gets "unknown
command", and a newer launcher asks an older node to update first (`autobyteus-docker update --name <node>`).

The first node uses `autobyteus-server-0` as its friendly name and prefers Backend port `8001` when available. If the port is busy, the launcher retries with fresh ports. Repeated `new-container` calls create `autobyteus-server-1`, `autobyteus-server-2`, and so on.

Each node publishes one host port, its Backend port, on this computer
(`127.0.0.1`) and, when Tailscale runs here, on this computer's Tailscale
address: a container cannot tell this computer from the local network, so the
published addresses decide who reaches it. After you switch Tailscale on or off,
`autobyteus-docker access-code --name <node>` publishes the node anew and keeps
its port and data. `new-container --allow-local-network` publishes the node on
every address of this computer, your local network too
(kept in the node's launcher state). The desktop app's Computers tab
shows the node's desktop through that same Backend address
(`/ws/node-desktop`), so it works for a node on this computer, another machine
or a cloud VM; View only is the default and the node enforces it. The node's
VNC (container port 5900), websockify (6080) and Chrome DevTools (9223) ports
are not published, so a VNC app or `chrome://inspect` does not reach a node
from outside it. Nodes created by an earlier launcher keep their old port
publishing until you run `autobyteus-docker access-code`, `upgrade --all` (or
`autobyteus-docker workspace apply`); the launcher then recreates each node
once, keeping its Backend port and its named volumes.

Paste the printed access code in **Manage Nodes → Add node → Access code**. From another device, reach the node over
Tailscale (its Tailscale address), or create it with `--allow-local-network`;
do not expose the backend directly to the public internet. Phone pairing issues
separate `mra_...` phone credentials,
and the server Docker image packages the `/mobile` web shell into
`autobyteus-server-ts/mobile-web` so the QR target is served by a fresh
container.

Each launcher-managed container keeps private Docker named volumes outside the
container writable layer and also gets host-visible user folders:

- `/home/autobyteus/data` remains private server app data in `<node>-data`.
- `/root` remains the private root home/auth volume in `<node>-root-home`.
- `/home/vncuser/.config/chromium` remains private Chromium browser profile
  state in `<node>-chromium-profile`.
- `/home/autobyteus/server-packages` holds the server packages the node
  installs in place and the starter's state, in `<node>-server-packages`.
- `/home/autobyteus/workspace` is the node's host-backed user workspace.
- `/home/autobyteus/shared` is one host-backed folder shared by all managed
  Docker nodes.

The shared workspace host root defaults to
`$HOME/.autobyteus/docker-server/shared-workspace` on macOS/Linux and
`%LOCALAPPDATA%\AutoByteus\docker-server\shared-workspace` on Windows. Override
it with `AUTOBYTEUS_DOCKER_SHARED_WORKSPACE_DIR` if needed. The launcher sets
`AUTOBYTEUS_TEMP_WORKSPACE_DIR=/home/autobyteus/workspace`, so default
terminal/agent work appears in the node workspace.

Inspect paths and storage:

```bash
autobyteus-docker workspace paths
autobyteus-docker storage
```

Apply the host bind mounts to existing managed containers with a safe recreate
that keeps named volumes and host folders:

```bash
autobyteus-docker workspace apply --all
```

Existing files under `/home/autobyteus/data/temp_workspace` remain in the data
named volume, but `/home/autobyteus/workspace` becomes the default temp
workspace after apply.

Upgrade every managed Docker node while keeping named volumes. A plain upgrade
uses each node's saved image ref, so mixed fleets stay on their current image
line (for example, `latest` nodes stay on `latest` and `latest-zh` nodes stay
on `latest-zh`):

```bash
autobyteus-docker upgrade --all
```

**Update a node's server in place**

A node can replace its server inside its running container, without pulling a
new image or recreating the container:

```bash
autobyteus-docker update                         # autobyteus-server-0, newest release on its track
autobyteus-docker update --name autobyteus-server-1 --version 1.5.12
autobyteus-docker update --all                   # every managed node in turn
```

Without `--version`, a node follows its saved image tag: `latest` and
`latest-zh` nodes take the newest stable release, `beta` nodes the newest
release, beta or stable. A node pinned to a version tag or running another image
needs `--version`. The node downloads the server package of that release,
checks its AutoByteus signature and that it fits the image, starts it once on
its own, and only then restarts into it. The command prints the steps and the
result. Any refusal or failure before the switch changes nothing; if the new
version does not come up, the old version runs again (on the data as it was,
when the update brought a data migration). `autobyteus-docker status` shows the
version each node runs, an update in progress, and why a node cannot update in
place. When a release needs more than the image provides, the node refuses with
the `upgrade --all --tag <version>` command to use instead.

Nodes created by a launcher from before in-place updates have no
`<node>-server-packages` volume and refuse with `NO_PACKAGES_VOLUME`. Reinstall
the launcher, then run `autobyteus-docker upgrade --all` once.

**Release tracks: `latest` and `beta`**

- `latest` is the newest **stable** release. This is the default, and nodes on
  `latest` never receive beta images.
- `beta` always points to the **newest build**, beta or stable. It moves forward
  on every release tag and never moves back to an older build.

To follow betas, switch every managed node once. Later plain upgrades then
follow each newer build:

```bash
autobyteus-docker upgrade --all --tag beta   # once
autobyteus-docker upgrade --all              # later: pulls the newest build
```

To return to stable:

```bash
autobyteus-docker upgrade --all --tag latest
```

> **Caution:** only return to `latest` once a stable release **at least as new
> as the beta you are running** is available. While `latest` is older than
> your beta, switching back runs an older server on data that the newer
> version may already have migrated.

To intentionally retarget every managed node to a new tag or image, make that
explicit:

```bash
autobyteus-docker upgrade --all --tag latest-zh
autobyteus-docker upgrade --all --image autobyteus/custom-server:latest-zh
```

Remove every managed Docker node while keeping named volumes:

```bash
autobyteus-docker destroy --all
```

Remove one launcher-managed node, including stale launcher state left after a
manual `docker rm`, while keeping its named volumes and host workspaces. The
next `new-container` call reuses the lowest available indexed slot:

```bash
autobyteus-docker destroy --name autobyteus-server-5
autobyteus-docker new-container
```

Targeted destroy refuses ambiguous, conflicting, or unmanaged containers and
does not own Docker Buildx infrastructure. The builder created by
`build-multi-arch.sh` is removed through Buildx:

```bash
docker buildx rm multi-platform-builder
```

Reset to one fresh managed Docker node:

```bash
autobyteus-docker reset
```

Show the Backend URL again:

```bash
autobyteus-docker urls
```

### Memory Sync between Docker nodes and a hub

Launcher-managed Docker nodes can be Memory Sync sources or hubs. Add/open the
node in **Nodes -> Manage Nodes**, then use that node-bound window's
**Nodes -> Memory Sync** tab.

When the desktop embedded server is the hub and a Docker container is the
source, the hub's desktop loopback URL (`http://127.0.0.1:29695`) is usually not
reachable from inside the container. Use the Memory Hub URL candidates and choose
a source-reachable advertised URL such as `http://host.docker.internal:29695` on
Docker Desktop, or a LAN/VPN/tailnet URL if that is the trusted route. Then run
**Test connection** from the Docker source node before enabling background sync.
After source settings are saved, a blank token field tests the saved Docker
source configuration with its redacted saved token; paste a token only when you
want to test draft URL/source/token values before saving. The Source card shows
inline connection-test feedback plus `Current job` and `Last sync` status for
manual and background syncs.

When one Docker node is the hub for other Docker nodes, use the hub URL printed
by `autobyteus-docker urls` only if it is reachable from the source containers.
Otherwise provide the appropriate Docker network, host alias, LAN, VPN, or
tailnet route manually. Memory Sync uses hub-generated `mhub_...` source tokens;
copy them when created/regenerated because plaintext tokens are not shown again.

Stop the default node without removing named volumes:

```bash
autobyteus-docker stop
```

Launcher state is stored outside the source tree:

- macOS / Linux default: `$HOME/.autobyteus/docker-server`
- Windows default: `%LOCALAPPDATA%\AutoByteus\docker-server`
- Override: `AUTOBYTEUS_DOCKER_STATE_DIR`

A state directory manages only its own nodes (autobyteus-623). Container and volume names are global on a Docker
daemon, so every launcher node carries a state label, and `destroy`, `reset`, `storage`, `urls`, `workspace paths`,
`upgrade --all` and the other all-node commands act only on the nodes whose launcher state or label is this
directory's. A node another state directory owns is refused ("belongs to another launcher state directory"), and no
change is made to it. The default state directory keeps the names it always had (`autobyteus-server-<n>`); a node a
different state directory creates (for example under a scratch `HOME`, or with `AUTOBYTEUS_DOCKER_STATE_DIR` set) is
named `autobyteus-server-<state id>-<n>`, as are its volumes, so two directories never meet on a name. The default
directory is the account's own (`~/.autobyteus/docker-server`, read from the operating system's account record, not
`$HOME`), so a scratch `HOME` never selects it. The first `upgrade` after this change recreates each existing node
once, keeping its name and named volumes, to give it the label.

### Source checkout users: developer helper

If you have this repository locally, the `docker-start.sh` source helper remains available for local builds, source-checkout development, and release-image refresh testing:

```bash
cd autobyteus-server-ts/docker

# Start default server from local source build
./docker-start.sh up

# Start from the published remote release image instead of building locally
./docker-start.sh up --pull-remote

# Show mapped ports and URLs
./docker-start.sh ports
```

The source helper uses Docker Compose project names internally and stores project state under `autobyteus-server-ts/docker/.runtime/`. Packaged app users should use the public launcher above instead.

### Advanced direct Docker fallback

If you cannot use the launcher, the low-level `docker run` shape is:

```bash
docker run -d \
  --name autobyteus-server \
  --restart unless-stopped \
  --cap-add SYS_ADMIN \
  --security-opt seccomp=unconfined \
  -p 8001:8000 \
  -e AUTOBYTEUS_SERVER_HOST=http://localhost:8001 \
  -v autobyteus-server-workspace:/app/autobyteus-server-ts/workspace \
  -v autobyteus-server-data:/home/autobyteus/data \
  -v autobyteus-server-root-home:/root \
  -v autobyteus-server-chromium-profile:/home/vncuser/.config/chromium \
  autobyteus/autobyteus-server:latest
```

This direct command is intentionally not the primary no-clone path because it has fixed ports and no multi-node state management. It publishes the port on every address; use `-p 127.0.0.1:8001:8000` to keep the node on this computer. Get an access code with `docker exec autobyteus-server node /opt/autobyteus/server-package/dist/node-access-cli.js access-code --data-dir /home/autobyteus/data --address <host>:<port>`, where `<host>:<port>` is the address another computer reaches the published port at (`127.0.0.1:8001` for this computer only): inside a container the node has no address of its own.

## Compaction Runtime Settings

You can preseed the production compaction behavior with environment variables at
container start, or edit the same values later from **Settings → Server Settings
→ Compaction config**.

Optional compaction settings:

- `AUTOBYTEUS_COMPACTION_TRIGGER_RATIO`
  - decimal trigger ratio for post-response compaction checks
  - default runtime behavior is `0.8`
- `AUTOBYTEUS_ACTIVE_CONTEXT_TOKENS_OVERRIDE`
  - optional lower effective context ceiling in tokens
  - useful when a provider fails before its advertised maximum context
- `AUTOBYTEUS_COMPACTION_DEBUG_LOGS`
  - set to `true` / `1` / `yes` / `on` to enable detailed compaction budget and result logs

Example:

```bash
docker run -d \
  --name autobyteus-server \
  -p 8001:8000 \
  -e AUTOBYTEUS_SERVER_HOST=http://localhost:8001 \
  -e AUTOBYTEUS_COMPACTION_TRIGGER_RATIO=0.8 \
  -e AUTOBYTEUS_ACTIVE_CONTEXT_TOKENS_OVERRIDE=64000 \
  -e AUTOBYTEUS_COMPACTION_DEBUG_LOGS=true \
  autobyteus/autobyteus-server:latest
```

These settings affect subsequent runtime budget checks. They do not interrupt an already in-flight model stream.

For LM Studio and Ollama, the runtime also hardens long-running local requests
in code: idle transport body/header timeouts are disabled for those adapters,
and LM Studio uses a high finite SDK request timeout instead of the shorter
default. There is currently no separate env knob for that transport policy. If
a local runtime still fails under large prompts, lower
`AUTOBYTEUS_ACTIVE_CONTEXT_TOKENS_OVERRIDE` first.

## CLI Auth Model

Codex CLI, Claude Code, Antigravity CLI, Grok CLI and DeepSeek Harness are
preinstalled, not pre-authenticated. Installation does not add or change
AutoByteus runtime selectors; runtime availability still depends on the existing
integration and provider configuration. ZCode is not included. DeepSeek Harness
uses the DeepSeek API key saved in Settings → Key Vault, so it has no sign-in of
its own. The intended auth flow for the others is:

1. start the container,
2. open the container environment through terminal/noVNC,
3. log in inside the container with:
   - `codex login`
   - `claude auth login`
   - `agy` (follow the provider sign-in flow)
   - `grok` (follow the provider sign-in flow)

For Codex and Grok, the app can start this login for you: in that node's window,
open Settings -> Agent Runtimes and choose **Sign in**. The login runs on the node
and opens in its Chromium; finish it in the workspace's **Computers** tab. The row
shows Signed in when it is done. Claude and Antigravity are signed in from the
terminal as listed above.

Use the backend's root terminal, or `docker exec -it --user root <container> bash`
with `HOME=/root`. A terminal opened directly in the noVNC desktop can instead
run as `vncuser`; its login/configuration is separate from the root backend.

Antigravity settings normally live at
`/root/.gemini/antigravity-cli/settings.json`; its account authentication can
also depend on Linux Secret Service/DBus. Persisting `/root` alone does not prove
keyring-backed login durability. Follow the official
[Antigravity installation and authentication guide](https://antigravity.google/docs/cli/install/)
for browser sign-in or Gemini API-key configuration.

If the chat model menu lists Antigravity CLI as **Unavailable** with "Not
signed in on this node. Run `agy` to sign in.", the CLI is installed but that
node has no Antigravity sign-in. Open that node's Terminal (root), run `agy`
and finish sign-in, then reopen the model menu: it re-checks unavailable
runtimes each time it opens, so no app reload is needed. Each node's `/root`
volume keeps its own sign-in, so sign in separately on every node; the sign-in
survives image updates as long as that volume is kept.

Grok uses `/root/.grok` by default (including `config.toml`); this image does not
set a runtime `GROK_HOME`. Start `grok` for browser sign-in, or supply your own
`XAI_API_KEY` at runtime as described in the
[Grok getting-started guide](https://docs.x.ai/build/overview).
Never put tokens or API keys in Docker build arguments or the image. No provider
login or inference is performed by the build checks.

Use `codex login` directly in the default container shell. The container runs as
`root`, so `sudo codex login` is not required in the normal Docker setup.

Browser-opening auth commands run from the root shell route through the packaged
VNC browser bridge. The image sets `BROWSER=/usr/local/bin/open-vnc-browser-url.sh`;
that helper switches to `vncuser` only from root, skips the switch when it is
already running as `vncuser`, clears inherited `BROWSER`, and dispatches to the
system `/usr/bin/xdg-open` inside the VNC desktop session. This keeps CLI
device-login URLs opening in the container's Chromium/noVNC session without
recursing back through the root bridge. Existing containers need to be recreated
or upgraded to pick up browser-bridge script changes from a rebuilt image.

The container runs as `root`, and `/root` is persisted in a Docker-managed named volume per launcher node or source-helper project. That means:

- auth state is isolated per Docker node/instance,
- file-backed configuration/auth state stored under `/root` survives normal
  restart and recreate for the same friendly node (provider keyrings or other
  external credential stores are not covered by this volume guarantee),
- auth state is removed only if you explicitly remove that node's volumes.

Host credential folders are not mounted into the container by default.

Claude Agent SDK runtime sessions automatically load Claude Code filesystem
settings sources (`user`, `project`, and `local`). The `user` source means
`~/.claude/settings.json` for the OS user running the AutoByteus server process.
In this Docker image the server runs as `root`, so that path is normally
`/root/.claude/settings.json` inside the container. Mount or persist `/root` (as
the quick-start example does) if you want Claude Code gateway/model settings to
survive container recreation.

## Management Commands

Public launcher commands for no-clone users:

- `autobyteus-docker install`: Install or replace the local launcher without touching Docker containers, volumes, or state.
- `autobyteus-docker new-container [--allow-local-network]`: Check/pull the configured image, create the next indexed managed Docker node (`autobyteus-server-0`, `autobyteus-server-1`, ...) published on this computer and, while Tailscale runs here, its Tailscale address (every address with `--allow-local-network`), and print its access code.
- `autobyteus-docker access-code [--name <node>]`: Print a one-time access code (30 minutes) for the desktop app to add and connect a node (formerly `setup-code`). It first checks the node's image (Docker shows the download progress when a newer image is pulled) and brings the container up to date: it starts a stopped node, and it recreates the container, keeping its volumes and port, when the image or the launcher configuration changed (a node made by an older launcher included). Each step is announced on standard error, and while the node is still starting it says so, then repeats with the elapsed time every 10 seconds, for up to 90 seconds. Standard output holds only the code lines. A node whose server predates access codes is not waited for: update it first. One request to the node's control socket gives up after 5 seconds, and the wait goes on with the next one. `new-container` shows the same waiting message before its code.
- `autobyteus-docker vpn [--name <node>] [--port <port>] [--address <address>]`: Start the AutoByteus VPN on a node of a computer without a window. It uses the named node, else your only node, else it makes one. It publishes the VPN's UDP port (51820, `--port`, or the node's saved one), after Docker has confirmed that the port is free, waits up to 180 seconds until the node runs the VPN, and prints a join code for your own computer (valid once, until the printed time), the node's access code and the UDP port to allow in your provider's firewall. `--address` gives the server's public address or domain name when the node cannot find it. The node's container takes this computer's name (`--hostname`; the node's name when it can't be read), which members and phones then show for the server; a renamed computer does not recreate it. A node older than the VPN is not waited for: update it first. `--tag` or `--image` retargets this one node. The owner's guide is [`docs/private_vpn.md`](../../docs/private_vpn.md).
- `autobyteus-docker upgrade --all`: Recreate all managed containers with each node's saved image ref while keeping named volumes; pass `--tag` or `--image` only when intentionally retargeting every node.
- `autobyteus-docker destroy --all`: Remove all managed containers and unused old images while keeping named volumes.
- `autobyteus-docker destroy --name <node>`: Remove one uniquely proven managed server container and its launcher state while keeping named volumes and host workspaces; stale state is explicitly forgotten.
- `autobyteus-docker reset`: Destroy all managed containers, keep volumes, then create a fresh `autobyteus-server-0`.
- `autobyteus-docker workspace paths`: Show the host folders backing `/home/autobyteus/workspace` and `/home/autobyteus/shared`.
- `autobyteus-docker workspace apply --all`: Safely recreate managed containers to apply shared workspace bind mounts while keeping named volumes.
- `autobyteus-docker storage`: Show private named volumes, host bind mounts, and launcher state.
- `autobyteus-docker urls`: Show the Backend and GraphQL URLs for all managed nodes by default.
- `autobyteus-docker status`: Show managed launcher nodes.
- `autobyteus-docker logs`: Show Docker logs for `autobyteus-server-0` by default.
- `autobyteus-docker stop`: Stop `autobyteus-server-0` by default without removing named volumes.
- `autobyteus-docker stop --all`: Stop all launcher-managed nodes without removing named volumes.

Source helper commands for cloned-repository development:

- `./docker-start.sh ps`: Show source-helper instances and their names.
- `./docker-start.sh logs`: Tail logs for an instance.
- `./docker-start.sh ports`: Show mapped ports and URLs for an instance.
- `./docker-start.sh down`: Stop an instance.
- `./docker-start.sh down --delete-state`: Stop and remove saved port configuration.
- `./docker-start.sh up --pull-remote`: Pull the published Docker Hub release image, refresh the local compose alias if the remote digest is newer, and recreate the container only when needed.
- `./docker-start.sh up --build-local`: Explicit alias for the default local-build behavior.

## Release Image Refresh

The compose stack uses a local image name, `autobyteus-server:<tag>`, even when you want to consume the published Docker Hub release.

For release consumption, prefer:

```bash
cd autobyteus-server-ts/docker
./docker-start.sh up --pull-remote
```

That mode pulls `autobyteus/autobyteus-server:<tag>`, compares it against the local alias, retags the local compose image when the remote digest is newer, and force-recreates the container only when an update is actually needed.

If you are developing locally and want source changes to drive the container, use:

```bash
cd autobyteus-server-ts/docker
./docker-start.sh up
```

## Manual Build (Advanced)

If you only want to build the image without starting it:

```bash
./build.sh
./build.sh --variant zh
```

The runtime stage starts from the `autobyteus/chrome-vnc` base pinned by
digest. `system-level.json` records the digest of each base variant;
`--variant zh` builds from the `zh` digest, and a plain `docker build` uses the
default digest in `Dockerfile.monorepo`.

By default, the server Dockerfile asks npm for the current `latest` dist-tag of
the npm-distributed CLIs:

- `@openai/codex`
- `@anthropic-ai/claude-code`

Antigravity and Grok use their vendors' installers. The image takes the latest
Antigravity and the latest Grok on xAI's unified channel (2.x). The native
programs are `/usr/local/bin/agy` and `/usr/local/bin/grok`, outside the root
home. The build discards the installers' temporary homes. Both programs'
version checks must succeed and print the resolved versions in the build log.
A failed latest installation fails the build instead of falling back to an old
home-installed copy.

The build scripts pass a changing `CLI_INSTALL_CACHE_BUSTER` build arg so the
CLI install layer is re-run during scripted builds instead of silently reusing a
stale Docker cache layer. This covers all four CLI installations, including
AGY's download; release CI uses the same cache-buster for default/zh builds.
Raw Docker/Compose builds can reuse the layer if cache inputs do not change:
pass a fresh `--build-arg CLI_INSTALL_CACHE_BUSTER=$(date -u +%Y%m%d%H%M%S)`
or use `--no-cache` to force acquisition.

"Latest" means the version resolved when the image is built. A running node
keeps its agent runtimes up to date itself (see
[Agent Runtimes On A Node](#agent-runtimes-on-a-node)); a newer image brings
newer copies too. The image with Grok 2.x provides **system level 4**.
The server needs only level 3: updating it in place leaves the image and
the Grok channel alone. To get Grok 2.x, use **Switch** or recreate the
container with the new image, keeping the root-home, server data and
Chromium volumes. User shell PATH customizations can still deliberately select a
different executable; check `command -v agy`, `command -v grok`, `agy --version`
and `grok --version` when troubleshooting. Do not delete auth volumes to refresh
the commands.

DeepSeek Harness (`dsh`) needs Node 24.22.3 or newer, newer than the image's
Node 22, so the image installs it after the system part with its own Node 24
(pinned by SHA-256, the same pin the node uses for its own installs) under
`/opt/autobyteus/agent-runtimes`; `/usr/local/bin/dsh` runs it. Pass
`--build-arg DSH_VERSION=<version>` to pin it.

## Agent Runtimes On A Node

A node that runs this image installs and updates its own agent runtimes
(autobyteus-344). The server keeps them in its data volume, at
`/home/autobyteus/data/agent-runtimes`:

- `bin/` holds one small script per command (`codex`, `claude`, `agy`, `grok`,
  `dsh`) that runs the copy in use. The server puts this folder first on its
  `PATH`, and login shells do too (`/etc/profile.d/autobyteus-agent-runtimes.sh`),
  so the agents and a terminal run the same copy.
- `<command>/<version>/` holds a version the node installed. `node/<version>/`
  is the private Node for Codex and DeepSeek Harness (24.24.0, checked by SHA-256).
- `state.json` records the copy in use and any version skipped because it
  did not start.

At startup the node uses the image's copy if the installed program is
missing or the image's copy is newer. The node checks for newer versions
with the other update checks (Settings -> Update checks). Automatic updates
of agent runtimes are on by default here. Settings -> Agent Runtimes offers
**Update** from any window of the node. An update installs beside the copy
in use and checks the new version before and after the switch. If it does
not start, the working copy stays in use and the failed version is skipped.

A running agent may still need files from a replaced copy, including its
private Node. The node removes the replaced folder at the next server start
or before the next install of that command.

For Grok, the node asks xAI for the latest version on the installed channel
(stable or unified). A missing Grok gets unified. Update never changes channels.
On 1.x the row can say “Up to date on the stable channel” and still offer
**Switch** to a newer version on unified. Any window of the node can request
this. The node runs xAI's installer in a temporary home. It keeps just the
program, not the installer's home.

Measured sizes per version: Codex about 400 MB, Claude Code
about 310 MB, Grok about 292 MB, Antigravity about 310 MB, DeepSeek Harness
about 830 MB, and Node about 180 MB: about 2 GB for the five, and up to about
4 GB in the data volume before old folders are removed. Allow about 700 MB
during a Grok install. Separately, running Grok 2.x can add about 375 MB per
version under `/root/.grok/runtime`. Older runtime folders can remain there.

The vendors' own self-updaters are switched off on such a node
(`DISABLE_AUTOUPDATER=1` for Claude Code, `AGY_CLI_DISABLE_AUTO_UPDATE=true` for
Antigravity, `GROK_DISABLE_AUTOUPDATER=1` for Grok), so only the node changes
the copies. A temporary computer started for a run uses the image's copies and
installs nothing.

The existing Codex/Claude version overrides remain available for an emergency
pin (AGY/Grok continue to resolve latest):

```bash
docker buildx build \
  --build-arg CODEX_CLI_VERSION=0.135.0 \
  --build-arg CLAUDE_CODE_VERSION=2.1.158 \
  -f autobyteus-server-ts/docker/Dockerfile.monorepo \
  .
```

## Server Package, Starter And System Level

The image carries its server as the **built-in server package** at
`/opt/autobyteus/server-package`: the deployed server with its own
`node_modules` (native modules built for the image's Node and architecture),
its Prisma client, the mobile web and `server-package.json`. That file records
the release version, the architecture, the Node module version, the system
level the package needs and its data migration folders. The package holds
runtime content only (`dist`, `prisma`, `application-packages`, production
packages: the server's `package.json` `files` list, and `pnpm deploy --prod`),
and the builder installs with `--frozen-lockfile` from the manifests of the
server and the workspace packages it links to. Each release publishes
the same folder per architecture (see GitHub Release Automation).

supervisord runs the **starter** (`/opt/autobyteus/starter/starter.mjs`), which
runs the node's server package. At each start it chooses the package:

- a package the node installed in place (in `<node>-server-packages`) keeps
  running when it fits this image and is not older than the built-in one;
- otherwise the built-in package runs, if it is not older than the newest
  version that already ran on this node;
- otherwise no server runs (`NEEDS_NEW_IMAGE`): the node already ran a newer
  version than this image can run, so starting an older one could meet data
  it migrated. The starter stays up and says which image is needed.

Ask the starter what it runs:

```bash
docker exec <container> node /opt/autobyteus/starter/cli.mjs status
```

An update by command runs inside the container as
`node /opt/autobyteus/starter/cli.mjs update (--version <X.Y.Z[-beta.N]> | --track stable|beta)`;
the launcher's `update` uses it. It prints the starter's answer (`accepted`, or
`refused` with a code) and returns; `status` then shows the update's `step` and
result. Test containers can point the starter at a local release source with
`AUTOBYTEUS_SERVER_PACKAGE_SOURCE=<base URL>`; packages from it still need a
signature for the public key the image carries
(`/opt/autobyteus/starter/server-package-signing-key.pem`).

`status` prints one JSON line, for example
`{"version":"1.5.12","state":"running","server":{"pid":57,"packageVersion":"1.5.12","source":"builtIn"},"update":{"state":"idle",…}}`,
or `"state":"needsNewImage"` with a `message` naming the
`autobyteus-docker upgrade --all --tag <version>` command. The starter's own
log lines (one JSON object each) are in
`/var/log/supervisor/autobyteus_server.log` with the server's output.

To get this worktree's server package for the host architecture without
building the whole image:

```bash
docker buildx build -f autobyteus-server-ts/docker/Dockerfile.monorepo \
  --target server-package --output type=local,dest=<new folder> .
```

The **system level** is a whole number naming what an image provides beyond
Node and the architecture: the base image and the runtime stage of
`Dockerfile.monorepo` up to the line
`# ---- end of the system part (system-level.json) ----` (system tools and agent
CLIs). `system-level.json` answers two different questions:

- **What does the image provide?** `level` (now 4) goes into
  `/opt/autobyteus/system-level`. Whenever those inputs change, raise
  `level` and update `systemInputsSha256`. The check below prints both.
- **What does the server need?** `serverPackage.needsLevel` (now 3) goes
  into the package and its signed description as `systemLevel`. A starter
  refuses a package that needs more than the image provides. Raise the
  minimum only if the server actually depends on a newer system part,
  including tools it calls after startup. Set `serverPackage.checkedOn`
  to the first stable image of the needed level, pinned by digest.
  Windows keeps the Linux from first setup. The check blocks a minimum
  above 3 until the app can replace that Linux.

Run the release's pre-build check from the repository root, then test the
package folder built above on the minimum image with Docker:

```bash
node scripts/server-package/check-system-level.mjs
node scripts/server-package/check-package-on-needed-level.mjs --package-dir <new folder>
```

The second check mounts only the package, read-only. It verifies the image's
actual level, checks the package version and server PID reported by the
starter, and requires two
successful health requests ten seconds apart from the same server process.
It publishes no ports and removes its test container and anonymous volumes.

## CLI Packaging Regression Checks

From the repository root, run the network-free packaging checks:

```bash
python3 -m unittest discover -s scripts/tests -p 'test_server_docker*.py' -v
python3 -m unittest discover -s scripts/tests -p test_docker_build_context_sources.py -v
python3 -m unittest scripts/tests/test_server_package_release.py -v
pnpm -C autobyteus-server-ts test:starter
```

For a locally built **full production image**, run the opt-in offline check:

```bash
python3 scripts/tests/server_docker_cli_smoke.py --image <local-image> --platform linux/arm64
```

Repeat for `linux/amd64` and the default/`zh` variants as appropriate. The harness
neither builds nor pulls images. It checks native command resolution and versions
for all four CLIs in clean/reused-home default and root login shells, preserving
synthetic home/data/browser markers. It owns and removes its temporary containers
and volumes; no user credentials or existing volumes are used. This is not a
server-startup, full noVNC UI, authentication/keyring, or inference test.

## Multi-Arch Release Image

For a publishable image that is fully built at image-build time, use the multi-arch script:

```bash
./build-multi-arch.sh --push
./build-multi-arch.sh --push --variant zh
```

Default target image is:

- `autobyteus/autobyteus-server:<version>-<variant>`
- `autobyteus/autobyteus-server:latest-<variant>`

## GitHub Release Automation

Workflow file: `.github/workflows/release-server-docker.yml`

What it does:
- Triggers on Git tags (e.g. `v1.2.3`).
- Runs the licensing release gate `python3 scripts/check_licensing.py` right after checking out the release ref. The release fails before any build if it fails.
- Checks the system level (`scripts/server-package/check-system-level.mjs`) and takes the base image digest of the run's variant from `system-level.json`. A release ref without `system-level.json` (from before server packages) is refused: re-publish it with that ref's own workflow (`gh workflow run release-server-docker.yml --ref <tag> -f release_tag=<tag>`, plus `-f publish_zh=true` for the `zh` variant; without it, that run publishes the default variant again).
- Builds `autobyteus-server-ts/docker/Dockerfile.monorepo` from the repository root, each architecture natively on its own runner at the same time (`linux/amd64` on `ubuntu-latest`, `linux/arm64` on `ubuntu-24.04-arm`), with no layer cache (a release never reused one). Each architecture's image is pushed untagged, by digest. When both have built, "Publish Server Image" checks that the multi-arch index of those two digests lists exactly `linux/amd64` and `linux/arm64`, pushes the tags, and checks the pushed version tag's index again. When one architecture fails, nothing is tagged; `gh run rerun <run-id> --failed` rebuilds only that architecture and completes the publish (RELEASE.md, Recovery). The runtime image contains `/app/LICENSE`, `/app/LICENSING.md` and `/app/NOTICE` and carries the label `org.opencontainers.image.licenses="AGPL-3.0-only"`. The same files and label are declared in the separate `autobyteus-message-gateway/docker/Dockerfile`.
- For the default variant, the package job also runs natively (`x64` on `ubuntu-latest`, `arm64` on `ubuntu-24.04-arm`). Each runner extracts `/opt/autobyteus/server-package` from its image by the checked digest, runs that folder on the minimum image (1.5.16 for level 3) and checks the package's `arch` before signing, including in build-only runs. On a release it uploads three files per architecture to the GitHub release:
  - `autobyteus-server-<version>-linux-<arch>.tar.gz`: the package folder;
  - `autobyteus-server-<version>-linux-<arch>.json`: the package description (`server-package.json` plus the archive's name, SHA-256, size and unpacked size);
  - `autobyteus-server-<version>-linux-<arch>.json.sig`: the base64 Ed25519 signature of the description, made with the `SERVER_PACKAGE_SIGNING_KEY` secret and checked against `server-package-signing-key.pem` before upload.

  The job waits up to 60 minutes for the GitHub release, which the Desktop Release or the Android APK Release workflow creates, whichever gets there first. A manual re-publish replaces the files (archive first, then description, then signature). The `zh` variant publishes no package.
- Push-tag releases publish only the default runtime image.
- Stable default releases publish:
  - `<image>:<version>`
  - `<image>:latest`
- Default prereleases such as `v1.2.3-beta.1` publish:
  - `<image>:1.2.3-beta.1`
- Default releases, stable or beta, then move the forward-only `<image>:beta`
  tag to the version image just pushed. This happens only when the tag is the
  newest recognized release tag (`vX.Y.Z` or `vX.Y.Z-beta.N`, checked with
  `scripts/release_versions.py is-newest` after a fresh tag fetch).
  - A manual re-publish of an older tag leaves `:beta` on the newer build.
  - If a newer tag's build fails, `:beta` stays one build behind until that
    run is re-run.
  - The `zh` variant has no `beta` tag.
- Manual `workflow_dispatch` runs can publish only the `zh` runtime variant by enabling `publish_zh`.
- A manual build-only run (`build_only=true`) proves a change to this workflow or to `autobyteus-server-ts/docker/**` before the merge, publishing nothing: `gh workflow run release-server-docker.yml --ref <branch> -f build_only=true`. It builds and pushes both architectures untagged, checks the multi-arch index without pushing a tag, then extracts, tests, describes and signs both server packages under the package's own version, without uploading them. It refuses `release_tag` and runs in its own concurrency group, so it never waits for or blocks a release. Its job and step timings: `gh run view <run-id> --json jobs`.
- Stable manual `zh` publishes use:
  - `<image>:<version>-zh`
  - `<image>:latest-zh`
- Manual `zh` prereleases use:
  - `<image>:1.2.3-beta.1-zh`

Required GitHub repository secrets:

- `DOCKERHUB_USERNAME`
- `DOCKERHUB_TOKEN`
- `SERVER_PACKAGE_SIGNING_KEY`: the Ed25519 private key that signs server packages. It is created once with `node scripts/server-package/generate-signing-key.mjs`, which writes the public key to `autobyteus-server-ts/docker/server-package-signing-key.pem` (commit it) and sets the secret through `gh` without showing the private key. Rotating it (`--replace`) makes every older image refuse newer packages.

Optional GitHub repository variable:

- `DOCKERHUB_IMAGE_NAME`

Default image name:

- `autobyteus/autobyteus-server`

Manual republish:

- Run the `Server Docker Release` workflow with `workflow_dispatch`.
- Provide `release_tag`.
- Optionally provide `release_ref` if you need to rebuild an existing release tag from a different branch or SHA after a workflow-only fix.
- Optionally provide `image_name` if you want to override the default repository.
- Enable `publish_zh` when you want the manual run to publish the `zh` variant instead of the default image.

## Endpoints (Default When Available)

- GraphQL: `http://localhost:8001/graphql`
- REST: `http://localhost:8001/rest/*`
- WS: `ws://localhost:8001/ws/...`
- Node desktop (its tile in the Computers tab): through the Backend, `ws://localhost:8001/ws/node-desktop`
  ([Node Desktop](../docs/modules/node_desktop.md))

VNC (container port 5900), websockify (6080) and the Chrome debug proxy (9223) are not published.

## Data and Persistence

Public launcher named volumes (per friendly node):
- `<node-name>-workspace`: built artifacts
- `<node-name>-data`: private server app data at `/home/autobyteus/data` (`.env`, SQLite DB, logs, media, memory, agents, skills, workspaces)
- `<node-name>-root-home`: in-container root home, including file-backed CLI configuration/auth state (see CLI Auth Model)
- `<node-name>-chromium-profile`: private Chromium browser profile state at `/home/vncuser/.config/chromium` (cookies, local storage, preferences)
- `<node-name>-server-packages`: server packages the node installed in place and the starter's state (`state.json`, `update.json`) at `/home/autobyteus/server-packages`

Public launcher host bind mounts (additional, per friendly node unless noted):
- `$HOME/.autobyteus/docker-server/shared-workspace/nodes/<node-name>` on macOS/Linux, or `%LOCALAPPDATA%\AutoByteus\docker-server\shared-workspace\nodes\<node-name>` on Windows, to `/home/autobyteus/workspace`.
- `$HOME/.autobyteus/docker-server/shared-workspace/shared` on macOS/Linux, or `%LOCALAPPDATA%\AutoByteus\docker-server\shared-workspace\shared` on Windows, to `/home/autobyteus/shared` for every managed node.
- Override the host root with `AUTOBYTEUS_DOCKER_SHARED_WORKSPACE_DIR`.

Source helper named volumes (per Compose project):
- `<project>_autobyteus-server-workspace`: built artifacts
- `<project>_autobyteus-server-data`: `.env`, SQLite DB, logs, media, memory
- `<project>_autobyteus-server-root-home`: in-container root home, including file-backed CLI configuration/auth state (see CLI Auth Model)
- `<project>_autobyteus-server-chromium-profile`: private Chromium browser profile state at `/home/vncuser/.config/chromium`
- `<project>_autobyteus-server-server-packages`: server packages for in-place updates at `/home/autobyteus/server-packages`

Server data directory in container: `/home/autobyteus/data`

The launcher leaves `/home/autobyteus/data` as private app/server state. Do not
bind-mount over that directory for the normal workflow; use
`/home/autobyteus/workspace` for node-specific user files and
`/home/autobyteus/shared` for cross-node collaboration. Adding or changing
Docker bind mounts on an existing container requires recreation, but
`autobyteus-docker workspace apply --all` keeps existing named volumes and host
folders. On Linux, files written from the current root-running container may be
root-owned on the host.

**Destructive reset, not an upgrade step:** removing source-helper project
volumes also deletes persisted server data, root-home CLI state and browser
profile state. Back up anything needed first. Do not use this to refresh CLI
binaries or as a routine provider logout:

```bash
./docker-start.sh down --volumes
```
