# Data Contract: Computers (autobyteus-739)

Status: draft for the founder's review (2026-12-07), cut to ticket 1 the same day (the application parts moved to
[follow-ups.md](follow-ups.md) FU-739-01). Written before the design (DESIGN.md rule 13).
Every field lists the code that reads it; a field nothing reads is left out.

## 0. Words

| Word | Meaning |
| --- | --- |
| **computer** | A disposable Linux desktop with Chromium, in a container on this node's Docker, that an agent creates and operates from outside. Replaces the word "sandbox" everywhere. |
| **computer with AutoByteus** | A computer that also runs an AutoByteus node, paired with this node (today's "sandbox node"). |
| **computer's node** | That AutoByteus node. |
| **computer desktop** | A computer's screen as Studio shows it (same viewer as the node desktop). |

One family of tools serves both kinds: `create_computer`, `run_in_computer`, `destroy_computer`.

## 1. Agent tools (native tool and MCP adapter, one manifest)

### 1.1 `create_computer`

Input:

| Field | Type | Rule | Read by |
| --- | --- | --- | --- |
| `sharedFolders` | `[{ path, name }]`, optional | Absolute existing folders on this computer, read-only inside at `/home/autobyteus/shared/<name>`; `name` 1–40 of `a-z 0-9 -`. Same protected-folder refusals as today. | ComputerManager → container mounts |
| `autobyteus` | `{ agentPackages: string[] }`, optional | Present = a computer with AutoByteus. `agentPackages`: at least one absolute folder, copied in and imported. | ComputerManager → node image, pairing, import |

No other field is accepted (`COMPUTER_ARGUMENT_INVALID`).

Output (returned only when the computer is ready: Chromium's debugging port answers inside it, and for
`autobyteus` the node is paired and the packages imported):

| Field | Type | Read by |
| --- | --- | --- |
| `computerId` | string `cmp_<10 hex>` | The agent (the other two tools); Studio (the run's computer tiles, §2) |
| `workspaceFolder` | absolute path on this computer, mapped to `/home/autobyteus/workspace` inside | The agent (put inputs in, read results, screenshots) |
| `sharedFolders` | `[{ name, pathInComputer }]` | The agent (paths to use in commands) |
| `node` | `null`, or the block below | The agent (only for a computer with AutoByteus) |

`node` block:

| Field | Type | Read by |
| --- | --- | --- |
| `peerName` | string (= `computerId`) | The agent: `node` in `delegate_task` |
| `runMemoryFolder` | absolute path on this computer | The agent: transcripts of the delegated runs |
| `agents`, `teams` | `[{ name, address }]` | The agent: `recipient_address` in `delegate_task` |

Over MCP (as every tool result there) empty fields are left out: `node` is absent when it is `null`, and `teams`
is absent when it is empty. An absent key reads as `null` or as an empty list.

Removed from today's result because nothing reads them: `nodeId`, `image`.

### 1.2 `run_in_computer`

Input: `computerId` (string), `argv` (non-empty list of strings, no shell; `["bash","-lc","…"]` for one),
`timeoutSeconds` (integer 1–600, default 60).

The command runs with the computer's workspace, `/home/autobyteus/workspace`, as its working directory, so files a
command writes with a relative path (a screenshot, a download) land in `workspaceFolder` on this computer. (Found by
the validation: without it, the browser skill's screenshot went to the image's default folder.)

Output:

| Field | Type | Meaning | Read by |
| --- | --- | --- | --- |
| `exitCode` | integer or `null` | The command's exit code; `null` when it timed out | The agent |
| `timedOut` | boolean | The time limit was reached **and the command was stopped inside the computer** (FU-731-02) | The agent |
| `stdout`, `stderr` | string | Each capped at 64 KiB | The agent |
| `truncated` | boolean | Output was cut at the cap | The agent |

Change from today: `timedOut` is its own field (today a timeout only shows as `truncated` with `exitCode: null`),
and the command really stops. How: the command runs as
`timeout --signal=TERM --kill-after=5 <N> <argv…>` inside the computer (proven in the first 739 prototype: the
foreground command stopped with 124; background jobs the agent started on purpose with `nohup` kept running);
the Docker client keeps a backstop limit of N + 15 s.

### 1.3 `destroy_computer`

Input: `computerId`. Output: `{ removed: true, foldersKept: true }`. Removes the container and its volumes,
and for a computer with AutoByteus, its pairing. Its workspace (and run-memory) folders stay.

### 1.4 Rules shared by all three

- Only the run that created a computer may use or remove it (`COMPUTER_NOT_YOURS`).
- At most 4 computers per node, both kinds counted together; 6 GB memory and 4 CPUs each.
- **Removed when idle** (DEC-011): 30 minutes after its last use, a computer is removed by the node. Use is a
  `run_in_computer` command, user input (keys, pointer) on its screen in Control mode, or, for a computer with
  AutoByteus, any request its node makes to this node (a model call through the relay, a delegated run's message,
  result or state notice: revised 2026-12-07 for ARCH-REV-001 AR-001, so a delegated run that is working keeps its
  computer). Only watching does not count, so a screen left open and forgotten does not keep it alive. Also removed at this node's next start. No
  lifetime is chosen up front (the `lifetimeMinutes` parameter and `expiresAt` are gone). An agent that comes back
  later gets `COMPUTER_NOT_FOUND` and creates a new one; the tool description says so.
- No key, token or credential is ever put inside a computer. A plain computer has no AutoByteus, no pairing
  and no provider access. A computer with AutoByteus uses the 581 relay exactly as a sandbox does today.

Refusal codes (tool result `error.code`), renamed one-for-one from today:
`COMPUTER_DOCKER_UNAVAILABLE`, `COMPUTER_PLATFORM_NOT_SUPPORTED`, `COMPUTER_LIMIT_REACHED`,
`COMPUTER_IMAGE_UNKNOWN`, `COMPUTER_PACKAGE_INVALID`, `COMPUTER_SHARED_FOLDER_INVALID`, `COMPUTER_START_FAILED`,
`COMPUTER_NOT_FOUND`, `COMPUTER_NOT_YOURS`, `COMPUTER_NOT_READY`, `COMPUTER_ARGUMENT_INVALID`, `COMPUTER_TOOL_FAILED`.

## 2. Studio: a computer's desktop (the login handoff)

Where (founder, 2026-12-07): Studio's right-hand tab, renamed **Computers** (DEC-009), shows one tile per computer of the run being
viewed, above the node desktop tile (Docker nodes only). A computer tile works like today's node desktop tile
(Connect, View/Control, Maximize); a removed computer shows as gone. The **Open computer**
action on a `create_computer` call in the conversation switches to that tab and connects that tile.

Which computers a run has: asked from the node, which alone knows which computers exist (a computer may expire or go
at a restart without any tool call). Studio asks when the tab opens, when a `create_computer` or `destroy_computer`
result arrives in the viewed run, and when a tile's stream ends as unavailable.

`GET /rest/computers?runId=<runId>` → `200 { computers: [{ computerId, state }] }`: the computers created by
that run, oldest first; an unknown run has none. Same gate as `/rest/node-desktop`; an owner route (design SR-007).

| Field | Read by |
| --- | --- |
| `computerId` | The tile (title, stream query) |
| `state` | The tile (`starting` shows starting; only `ready` connects) |

Flow: the agent meets a login → the user sees it on the screen (and the agent may say so in the conversation) →
the user switches to Control and logs in → the agent sees the login gone by checking the page itself and continues.
No new tool and no waiting state.

### 2.1 Stream `/ws/computer-desktop?computerId=<id>&mode=view|control[&access_token=]`

Same gate, same RFB input filter (View drops keys and pointer) and same stream bridge as
`/ws/node-desktop`; only the target differs: `127.0.0.1:<screenPort>` of that computer.

| Query | Rule |
| --- | --- |
| `computerId` | Exactly one; a computer on this node in state `ready` |
| `mode` | Exactly one: `view` or `control` |
| `access_token` | At most one (the gate's) |

Any other key refuses the request. Close codes: the gate's 4401/4403;
4400 `COMPUTER_DESKTOP_INVALID_REQUEST` / `COMPUTER_DESKTOP_VIEWER_PROTOCOL`;
4404 `COMPUTER_DESKTOP_UNAVAILABLE` (no such computer, not ready, or already removed);
4429 `COMPUTER_DESKTOP_TOO_MANY_VIEWERS`; 4502 `COMPUTER_DESKTOP_DISCONNECTED` (the computer went away while
viewed). Viewer limit: one count for every desktop stream on the node (node desktop and computers): 4, and 2
per phone.

Who may view: the owner (the desktop app's windows), through the node's gate. A paired phone is refused (403
`NODE_ROUTE_NOT_PERMITTED`) for this route and for `GET /rest/computers`: no phone screen shows computers in this
ticket (design SR-007; phones later, FU-739-05). The owning run is not checked: the user owns every run.

## 3. Stored and Docker-side data

### 3.1 `<appDataDir>/computers/computers.json` = `{ "computers": [ComputerRecord] }`

Replaces `<appDataDir>/sandboxes/sandboxes.json`. Only ComputerManager reads or writes it, one change at a time.

| Field | Type | Read by |
| --- | --- | --- |
| `computerId` | string | Every lookup; container name; desktop stream |
| `image` | string | Start |
| `workspaceFolder` | path | Start (mount), failed-start cleanup |
| `screenPort` | integer, loopback port mapped to 5900 inside | Desktop stream target |
| `node` | `null`, or `{ port, nodeId, runMemoryFolder }` | Start (pairing at `127.0.0.1:<port>`), removal (unpair by `nodeId`, `null` while starting) |
| `createdAt` | ISO time | Order of the run's computers (`GET /rest/computers`) |
| `lastUsedAt` | ISO time | Idle removal (30 minutes after it); written at creation, before and after each `run_in_computer`, on Control-mode input and on a request from the computer's node (each at most once a minute) |
| `createdByRunId` | string | Ownership check |
| `state` | `starting` \| `ready` \| `removing` | `run_in_computer`, desktop stream (only `ready`) |

An unreadable entry is logged and left out; the start sweep still finds its container by label.

### 3.2 Container

| Item | Value |
| --- | --- |
| Name | `autobyteus-<computerId>` |
| Labels | `autobyteus.computer=<computerId>`, `autobyteus.computer.host=<this node's ID>` (read by the start sweep) |
| Image, plain | `autobyteus/chrome-vnc@<baseImages.default>` from the release's `docker/system-level.json` (the same pinned base image the node image is built on; one source) |
| Image, with AutoByteus | `autobyteus/autobyteus-server:<this node's release>`, or `AUTOBYTEUS_COMPUTER_NODE_IMAGE` |
| Ports | `127.0.0.1:<screenPort>:5900` (both kinds); `127.0.0.1:<node.port>:8000` (with AutoByteus only). Chromium's debugging port is not published: the agent drives the browser from inside with `run_in_computer` |
| Mounts | workspace (read-write), shared folders (read-only), run memory (with AutoByteus only) |
| Environment | `CHROMIUM_NO_SANDBOX=1` (the base image's new switch, D3; both kinds); for a computer with AutoByteus, also today's relay and node settings. Never a key, token or credential |
| Host folders | `<appDataDir>/computers/<computerId>/workspace` and `/run-memory` |

### 3.3 Peer mark

A computer's node is a normal peer, marked so the start sweep can remove it: the peers row field
`sandbox: true` becomes `computer: true` (absent otherwise). The peers store reads rows tolerantly (unknown
fields are ignored and dropped on the next write, `peer-store.ts`), so an old `sandbox` field is simply dropped.

### 3.4 Upgrade from a release with sandboxes (D4, revised: a sealed migration)

DESIGN.md rule 10 and the Data Migration Guideline §3 ("Stored names follow the code"): a rename that removes a wrong
meaning renames the stored names too, by a registered migration; current code never reads the old names. Option B
(no transition code) broke that rule, so D4 is option A. One sealed startup migration, `20261207_sandboxes_to_computers`:

1. **Leftover sandboxes are removed**, as the old start sweep would have done (a sandbox never outlives the run that
   created it, and no run survives a restart): every container listed in `<appDataDir>/sandboxes/sandboxes.json` or
   labelled `autobyteus.sandbox.host=<this node>` (`docker rm -f -v`), every peers row with `sandbox: true`, and the
   old records file.
2. **Result folders keep their content under the new name:** `<appDataDir>/sandboxes/<sandboxId>/` moves to
   `<appDataDir>/computers/<sandboxId>/` (the ID is a value and stays).
3. **The setting key is renamed** in `<appDataDir>/.env` when set: `AUTOBYTEUS_SANDBOX_IMAGE` →
   `AUTOBYTEUS_COMPUTER_NODE_IMAGE`, value kept.

After it, no code reads a sandbox name. It gates nothing; a failure is logged and retried at the next start.

## 4. Settings

| Setting | Meaning |
| --- | --- |
| `AUTOBYTEUS_COMPUTER_NODE_IMAGE` | Replaces `AUTOBYTEUS_SANDBOX_IMAGE`: the image of a computer with AutoByteus (validation builds) |
| Limits | 4 computers, 6 GB, 4 CPUs (as sandboxes); idle removal after 30 minutes (DEC-011; replaces lifetime 120 / max 480) |

## 5. Removed (clean cut, no aliases)

`create_sandbox`, `run_in_sandbox`, `destroy_sandbox`; every `SANDBOX_*` code; `sandboxes.json`; the
`autobyteus.sandbox*` labels; the peers `sandbox` mark; `AUTOBYTEUS_SANDBOX_IMAGE`; the Work Journal converters and the Agent Tools MCP provider under the old names; the `autobyteus-sandboxes`
skill (replaced by `autobyteus-computers` in the skills PR). Agents configured with the old tool names need the
new names (the tools have shipped since v1.5.15-beta.5).

## 6. Validation (2026-12-07, DESIGN.md rule 13)

Probe: [probes/computer-flow-probe.mjs](probes/computer-flow-probe.mjs) with the real Docker Desktop, the pinned base
image plus the proposed `start-chrome.sh` ([probes/switch-image/](probes/switch-image/)), Xvnc, Chromium and the
browser-automation skill from the skills repository's `main`. Logs: [run 1](probes/computer-flow-probe-run1-no-workdir.log)
(found the working-directory gap), [run 2](probes/computer-flow-probe.log) (after the fix),
[node kind screen](probes/node-kind-screen.log).

| Flow through the contract | Result |
| --- | --- |
| No switch (`CHROMIUM_NO_SANDBOX` unset) | Chromium never answers within 25 s: the switch is needed (FU-731-01) |
| `create_computer` (plain), ready when CDP answers | Ready in 2.3 s (QR-001: 30 s); Chrome/156 |
| Nothing of ours inside | Processes: desktop, Xvnc, Chromium, socat, websockify, supervisord; no `node`; no credential-like variable |
| Start sweep finds it | `docker ps --filter label=autobyteus.computer.host=<node>` lists `cmp_probe739a` |
| `run_in_computer` | `echo` → exit 0 in 91 ms; `sleep 30` with 2 s → `timedOut: true`, `exitCode: null` in 2.1 s and **no `sleep 30` left**; an earlier `nohup sleep 300` still runs (FU-731-02) |
| Browser through the skill, inside | `open-tab https://example.com` → tab, `run-script` → title "Example Domain", `screenshot` → 85 KB PNG in `workspaceFolder` (run 2; run 1 lost it: working directory) |
| Computer desktop | `127.0.0.1:<screenPort>` → RFB 3.8, security None, 1920×1080; a Control-mode PointerEvent (321, 234) moved the X pointer to exactly (321, 234) |
| Computer with AutoByteus: screen | The server image (`1.5.15-beta.7`) answers RFB on its published 5900 the same way |
| `destroy_computer` | Container and volumes gone; workspace folder and its files kept |
| Refusals, limit, ownership, expiry | Manager rules carried over from 581 unchanged; proved by unit tests and the live E2E, not by this probe |
| Docker nodes and the switch | The launcher starts nodes with `--cap-add SYS_ADMIN --security-opt seccomp=unconfined` (`scripts/public/docker/autobyteus-docker.d/bash/container-config.sh:70-71`), so their Chromium keeps its own sandbox and never read `mobile-safe` (ASM-002) |

Contract changes from the validation: `run_in_computer`'s working directory (§1.2); the run's computers asked from the
node (§2); the switch's name (§3.2).

## 7. Decisions for the founder

- **D1. Name.** "computer" for both kinds, with one tool family and AutoByteus as an option. *Decided 2026-12-07.*
- **D2. Login handoff without a new tool.** The screen is the communication: the user sees the login and
  operates the screen; the agent sees the login gone by checking the page. *Decided 2026-12-07.*
- **D3. Chromium's no-sandbox switch.** Inside a container, Chromium starts only without its own sandbox.
  (a) Set the base image's existing switch `AUTOBYTEUS_NODE_PROFILE=mobile-safe`: works today, but the name is
  an old leftover. (b) Give the base image a clearly named switch: needs a new base image and digest.
  (c) Extra container privileges so Chromium's sandbox works: weakens the container. *Decided 2026-12-07 by
  the founder: (b), in 739: remove the `mobile-safe` leftover and give the base image a clearly named switch.
  To investigate: where the base image is built, every remaining reader of `mobile-safe`, and the release
  steps for a new base image digest (`docker/system-level.json`, `Dockerfile.monorepo`, the node image built
  on it).*
- **D4. Upgrade (§3.4).** *Revised 2026-12-07: A, a sealed migration*, because DESIGN.md rule 10 requires stored
  names to follow a rename that removes a wrong meaning. B was taken on the PM's instruction and is withdrawn.
  *Needs the founder's yes (the Task: no stored-data change without a sealed migration and his approval).*
- **D5. Not in 739:** remote computers from a paired node (the contract keeps Docker details out of what
  agents see, except host folder paths, which a remote computer will need to replace; FU-739-02); computers for
  applications (FU-739-01, ticket 2); an API for applications and a hosted service (FU-739-03).
- **D6, D7** (applications, standalone hosts): moved to ticket 2, [follow-ups.md](follow-ups.md) FU-739-01.
- **D8. Studio screens (§2).** Reuse the node desktop tile in the VNC Viewer tab, one tile per computer of the
  viewed run, with Open computer as a shortcut; no new design round. *Taken as recommended.* Tab name (DEC-009): "Computers", in Studio and on the phone; the call's
  action reads "Open computer" (revised 2026-12-07 through the PM).

## 8. Security statement

- **Removes the main risk of 731** for a plain computer: a website that takes over the browser gets the
  container only, with no AutoByteus, no keys, no pairing and no path to your providers.
- **Remaining risks:**
  - Full network access: the internet, your home network and your Mac's open ports.
  - The workspace (read-write) and shared folders (read-only).
  - Whatever you type into it yourself during a login handoff: those sessions live in that computer until it
    is destroyed.
  - The computer desktop port has no password: it is published only on this Mac's loopback, so any program
    running on your Mac can open it, as with today's sandbox node port.
  - Chromium runs without its own sandbox, so the container is the only wall.
  - A shared kernel: on a Mac, the wall behind it is Docker Desktop's Linux VM.
- **A computer with AutoByteus** keeps today's sandbox risks: a paired peer with normal rights and provider
  access through this node's relay.

## 9. Revision 2026-12-07: idle removal replaces the lifetime (DEC-011)

The founder found `lifetimeMinutes` strange ("do we really need this lifetime minutes? … you will decide") and left
the decision to the Solution Designer. Decision: no lifetime chosen up front; a computer is removed 30 minutes after
its last use (a command, user input in Control mode, or for a computer with AutoByteus a request from its node), and at node start. Reasons: the agent no longer guesses how
long its work takes; active work and a login in progress are never cut off; a forgotten computer still goes away. No
hard maximum: a computer in use is in use (start simple; add one only on evidence).
