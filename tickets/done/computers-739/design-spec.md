# Design Spec: Computers (autobyteus-739, ticket 1)

## Solution And Approval Basis

- Current solution revision ID: `SR-009`
- Approved requirements baseline: [requirements-doc.md](requirements-doc.md) at `SR-006`. The founder approved the
  complete rename and the sealed migration on 2026-12-07 ("renaming should be complete …"). The remaining
  requirements were approved by the Solution Designer within the direction, on the founder's go relayed by the PM.
  `SR-007` corrects three leftovers of DEC-011 in the requirements: `expiresAt` in AC-002, and "time left" in
  REQ-007 and in the UI section. These are consistency fixes of an approved decision, not new behavior.
- Behavior-defining supplements: [data-contract.md](data-contract.md), approved with the requirements and refined
  by this design (§ Data Contract below, which records two refinements);
  [rename-inventory.md](rename-inventory.md), approved with REQ-001.
- User approval of the design: `Delegated`. The Task says "the founder approves requirements and design before
  anything is built". On 2026-12-07 the founder, shown this design, delegated it: "you will validate the data flow
  spines for each use cases, if working then you send for review for arhictcture reiewer. i will not do review
  myself". The Solution Designer validated every use case against the code (§ Spine Validation Per Use Case) and
  approved the design under that delegation (`SR-008`). Independent architecture review follows.
  `SR-009` answers ARCH-REV-001: AR-001 refines what counts as use (DEC-011, the Solution Designer's decision by the
  founder's delegation, "you will decide"; it keeps DEC-011's own aim, "active work … never cut off", and REQ-003);
  AR-002 to AR-005 are design corrections.
- Design status: `Ready`.
- Canonical investigation notes: [investigation-notes.md](investigation-notes.md) (§5 and §6 are the design phase).
- Authorities read (design reading gate, 2026-12-07):
  - `references/architecture-design.md`;
  - `references/design-principles.md`;
  - the project's `DESIGN.md` (rules 1–13, Best practices, Anti-patterns);
  - `autobyteus-server-ts/docs/design/data_migration_guideline.md` (§1–§6);
  - `browser_docker/RELEASE.md` (origin/main `f6fde98`).
  - `references/design-examples.md` was not needed.
- Conflicts between project and general principles: none.

## Current-State Read

Today a **sandbox** is always a whole AutoByteus node. Its flow:

- The three tools are `create_sandbox`, `run_in_sandbox` and `destroy_sandbox`, built from one manifest that serves
  both the native tool and the MCP adapter (`src/agent-tools/sandboxes/sandbox-tool-manifest.ts`).
- The tools reach the manager through a process binding (`sandbox-process-binding.ts`), which the studio
  composition binds (`compositions/sandbox-composition.ts`).
- `SandboxManager` (`src/sandboxes/sandbox-manager.ts`, 349 lines) owns the whole lifecycle:
  - checks (platform, image, folders), then the limit check, serialized;
  - the `starting` record, then the container, then pairing and package import, then `ready`;
  - an expiry timer per sandbox, `runIn`, `destroy`, and a sweep at node start.
- Container work goes through `SandboxDocker`, the only owner of Docker calls. On timeout, `exec` kills only the
  local `docker` client (`sandbox-docker.ts:124`), so the command keeps running inside (FU-731-02).
- Records live in `sandboxes/sandboxes.json`. A peer is marked with `sandbox: true` (`peer-store.ts:48,58,73`), and
  containers carry the labels `autobyteus.sandbox*`.

The **node desktop** is a separate, well-structured pipe:

- `/ws/node-desktop` passes the node access gate, then the query check, then `resolveNodeDesktop`, then the viewer
  registry, then `NodeDesktopStream` (WebSocket ⇄ TCP, with the RFB input filter).
- Its target is fixed at `127.0.0.1:5900`, and each registration creates its own registry
  (`api/websocket/node-desktop.ts:44`).
- On the web side the route is hard-wired in three places:
  - `nodeDesktopClient.ts`, the only owner of the route and its close codes;
  - `useVncSession` (`nodeDesktopStreamUrl`);
  - `NodeDesktopTile`, which has no props.
- The "VNC Viewer" tab (`useRightSideTabs.ts:61`, `RightSideTabs.vue:69`) shows exactly one tile.

What constrains the design:

- Ownership is healthy. The work is a rename plus extension, not a restructure, except that the desktop pipe must
  serve two targets. Three things would be wrong to reuse unchanged: the names `NodeDesktopStream` and
  `NodeDesktopTile`, the fixed target, and the per-route registry, which would break the single viewer count of
  data-contract §2.1.
- The plain image is pinned only in `autobyteus-server-ts/docker/system-level.json`. The server package ships only
  `dist`, `prisma` and `application-packages` (`package.json` "files"; `pnpm deploy` respects it,
  `autobyteus-web/scripts/prepare-server.mjs`). So the runtime cannot read the pin today.
- Migration code is sealed in `src/app-data-migrations/` (Guideline §4).

## Task Size And Architectural Risk (Mandatory)

- Task size: `Large`.
- Size rationale:
  - about 77 files of the renamed concept (rename-inventory), across the server, web, Electron comments, docs,
    GLOSSARY and TESTING;
  - new behavior: a plain kind, readiness through CDP, a timeout that really stops the command, idle removal;
  - a generalized desktop pipe on both server and web, a new REST route and a new WebSocket route;
  - a sealed startup migration;
  - two more repositories: browser-docker (the switch) and the skills PR.
- Architectural risk: `High`.
- Risk rationale:
  - a stored-data migration that also removes Docker containers;
  - a new network-reachable route that streams a screen and accepts input (security);
  - a change to the base image every Docker node runs on;
  - a cross-repository release order (image, then pin, then product);
  - the removal of agent-facing tool names without aliases.
- Escalation trigger: return to the Solution Designer when any of these happens:
  - the default base image has no `curl` or `timeout`;
  - the Agent Tools MCP event names are not canonical for some runtime;
  - the packaged server lacks `docker/system-level.json`;
  - a Docker node behaves differently on the new base image;
  - the migration meets a stored shape this design does not list.

## Architecture Investigation Evidence

| Source | Reference | Observation | Decision supported | Remaining uncertainty |
| --- | --- | --- | --- | --- |
| Code | `src/sandboxes/*.ts` (read in full) | One owner per concern; the manager governs; Docker is called only from `sandbox-docker.ts` | Rename the files and extend them; keep the owners | — |
| Code | `sandbox-docker.ts:70-72,124` | `exec` = `docker exec <name> argv`; a timeout kills only the client | `timeout` inside, with a backstop (§ Spines DS-002) | A command that itself exits 124 (handled: elapsed-time check) |
| Probe | [probes/computer-flow-probe.log](probes/computer-flow-probe.log) | Ready in 2.3 s; `timeout` stops `sleep 30`; `nohup` survives; `curl` to CDP inside works; `-w` workspace | Readiness = `curl` to `127.0.0.1:9222/json/version` inside | — |
| Code | `api/websocket/node-desktop.ts:40-66`, `node-desktop-stream.ts`, `node-desktop-viewers.ts` | The registry is created per registration; the close reasons are fixed in the stream and registry | One shared `DesktopViewers`; close reasons chosen per route | — |
| Code | `rfb-viewer-input-filter.ts:7-17` | The filter knows KeyEvent (4), PointerEvent (5) and QEMU key (255) forwarded in Control | "User input" for idle use = those forwarded messages | — |
| Code | `node-route-permissions.ts:31-42,107-126` | A WebSocket route not listed for phones is owner-only; `/rest/*` defaults to owner+phone | `/ws/computer-desktop` owner-only; `/rest/computers` listed as an owner action | — |
| Code | `build-studio-server.ts:354-356,464-482` | The sandboxes are composed before the routes are registered, in the same function | Pass the manager into the REST and WS registration (no new binding) | — |
| Code | `server package.json` "files"; `scripts/write-release-identity.mjs` | `docker/` is not shipped; `dist/release-identity.json` is the precedent for a build stamp | Ship `docker/system-level.json` in "files"; read it by one relative path | Verify it is in the staged Electron server |
| Code | `docker/system-level.json`, `Dockerfile.monorepo:6`, `check-system-level.mjs` | The pin lives in two places that are kept equal; changing the base raises `level` and the hash | Pin steps (Change Sequence step 9) | — |
| Repo | browser-docker `origin/main` `start-chrome.sh:11`; `tests/validate-source-contract.sh:94` | The only reader of `mobile-safe` in code (the rest is ticket history) | Replace it with `CHROMIUM_NO_SANDBOX=1` | — |
| Repo | browser-docker `RELEASE.md` §Release Decision, §Watching The Rollout | Publish only on the founder's word; the pin follows the publish | DEC-008 at the end | — |
| Code | `claude-session-event-converter.ts:51-60`, `agy-mcp-tool-call.ts:23`, `codex-agent-tools-mcp-event-payload.ts` | Agent Tools MCP names reach events without their prefix | Studio recognizes `create_computer` by its bare name | Prove per runtime in web/E2E tests |
| Code | `autobyteus-web/utils/toolCardPresentation.ts`, `ToolCallIndicator.vue:84,174`, `types/segments.ts:20-29` | A card has `toolName`, `arguments`, `result`, `status`; a card click opens Progress | "Open computer" is a card action derived in the presentation | — |
| Code | `localization/messages/en/agentRuntimesSettings.ts:10,43` and its spec | Sign-in notes name the tab "VNC Viewer" | Derived consumer: update with the tab label | — |
| Code | `app-data-migrations/` layout; `peers-to-node-keys-migration.ts:64-138` (edits `.env`); `frozen/released-node-identity-file.ts` | The precedents: editing `.env`, the node ID frozen reader, per-migration folders | Migration design (§ Migration Plan) | — |
| Repo | skills `origin/main`: `autobyteus-sandboxes/SKILL.md`, `README.md:31` | Two places name our concept; the Codex `sandbox_mode` lines are another meaning | Skills PR scope | — |

## Intended Change

Rename the sandbox concept to **computer** everywhere, and add the plain kind (a desktop with Chromium and nothing
of ours). Make a timeout really stop the command. Replace the lifetime with idle removal. Let Studio show each
computer's screen through a generalized desktop pipe, under a "Computers" tab with an "Open computer" shortcut.
Give the base image a clearly named Chromium switch and pin it. Move the stored names with one sealed migration.

## Change Scope (Mandatory)

- **In scope:** UC-001, UC-002, UC-004, UC-005, UC-006, UC-007. Areas:
  - server: `computers/`, the computer agent tools, one observing hook on the remote routes (DS-009; the relay
    and peer rights are unchanged), the MCP provider, journal converters, desktop streams, REST and
    WS routes, route permissions, settings, peers mark, GraphQL `PeerNodeGql`, composition, the migration;
  - the server package "files";
  - web: Computers tab and panel, desktop tile, desktop client, the Open computer card action, the peer chip,
    settings text, phone label, localization, generated GraphQL;
  - Electron comments;
  - docs: GLOSSARY, TESTING, server and web docs, Node Access Model;
  - browser-docker `start-chrome.sh`, its tests and README;
  - the skills PR.
- **Derived consumers** (Principle 11):
  - the agent-runtime sign-in notes that name the tab: updated to "Computers";
  - the localization spec that asserts them: updated;
  - the Work Journal converters: renamed to the new tool names;
  - the generated GraphQL types: regenerated;
  - `PHONE_WEBSOCKET_ROUTES`: deliberately not extended;
  - the shared viewer count: one registry for both routes;
  - the start sweep: reads the new label.
- **Deliberately left alone:**
  - the other meanings of "sandbox" (rename-inventory "Kept");
  - the node desktop's behavior and limits;
  - DEC-111 peer rights and the 581 relay;
  - `useVncSession`'s name (it really is a VNC session);
  - the phone view's content (it keeps the node desktop only; FU-739-05);
  - the zh variant of plain computers (FU-739-04);
  - Linux and Windows hosts.
- **Follow-ups:** FU-739-01 (ticket 2, autobyteus-752), FU-739-02, FU-739-03, FU-739-04 (new), FU-739-05 (new).

## Relevant Behavior And Production-Path Map (Mandatory)

| Behavior | Kind | REQ / AC | Trigger / contract | Existing evidence | Change or preserved outcome | Target path / spine |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | Contract | REQ-001 / AC-001 | Tool manifest | Notes §2.1 | Three computer tools; `COMPUTER_*`; old names unknown | DS-001, DS-002, DS-003 |
| BEH-002 | System | REQ-002 / AC-002 | `create_computer({})` | Probe | Plain container from the pinned base, ready on CDP | DS-001 |
| BEH-003 | System | REQ-003 / AC-003 | `create_computer({autobyteus})` | 581 | As today, plus a published screen port | DS-001 |
| BEH-004 | System | REQ-004 / AC-002 | Ready gate | Probe | Wait for CDP inside (both kinds) | DS-001 |
| BEH-005 | System | REQ-006 / AC-005 | `run_in_computer` | Probe | `timeout` inside, with a client backstop; `timedOut` | DS-002 |
| BEH-006 | User | REQ-007 / AC-006 | Computers tab, Open computer | Notes §2.2, §5 | Tiles per computer of the viewed run; shared desktop pipe | DS-004, DS-005 |
| BEH-009 | Operational | REQ-010 / AC-009 | Base image | browser-docker | `CHROMIUM_NO_SANDBOX=1`; `mobile-safe` gone; pin | DS-008 |
| BEH-010 | Operational | REQ-005, REQ-011 / AC-004, AC-010 | Destroy, idle, start, upgrade | Notes §2.1 | Idle removal; start sweep; sealed migration | DS-003, DS-006, DS-007 |

## Relevant Supplemental Task Artifacts

| Artifact | Purpose | IDs | Relationship | Status |
| --- | --- | --- | --- | --- |
| [data-contract.md](data-contract.md) | Every field of the tools, routes, record and container | All | The contract this design realizes; refined below | Approved with requirements; 2 refinements in SR-007 |
| [rename-inventory.md](rename-inventory.md) | What is renamed, and what is kept | REQ-001, AC-001 | The removal checklist; the final search must match it | Approved |
| [probes/](probes/) | Real-Docker validation | AC-002, AC-005, AC-006 | Evidence for readiness, timeout and RFB | Evidence |
| [follow-ups.md](follow-ups.md) | Out-of-ticket work | — | FU-739-01…05 | Current |

## Task Design Health Assessment (Mandatory)

- Change posture: `Larger Requirement` (a rename, new behavior and a refactor of the desktop pipe).
- Current design issue found: `Yes`, two of them.
  1. The desktop pipe is bound to one target and one name, with one registry per route.
  2. The sandbox concept's name promises an isolation it only partly gives, and a stored mark (`sandbox: true`)
     carries that name.
- Structural triggers that fire:
  - **Same mechanism, second subject.** A screen stream for computers beside the node desktop. Response:
    - generalize the stream and the registry into `desktop-streams/`, with the target and the close reasons given
      by the route;
    - keep node-only availability in `node-desktop/`;
    - one registry instance serves both routes (Principle 1: each subject has its row in the spine inventory).
  - **A rename crossing stored data.** Response: a sealed migration (DESIGN.md rule 10), with no aliases
    (rule 8 spirit, Principle 8).
  - **A new configuration source at runtime** (the plain image). Response: one source, `system-level.json`,
    shipped and read in place. No new setting, no copy.
  - **A file grows past one responsibility** (the manager). Response: readiness and the time-limited command go
    to their own small owners; the manager stays the governor.
  - Not firing, and why:
    - no new process-wide binding (the routes get the manager by argument);
    - no dual path (old names are removed).
- Deliberate deviations: `None`.
- Root cause classification: `Boundary Or Ownership Issue` (the desktop pipe) and `Legacy Or Compatibility
  Pressure` (the stored names).
- Refactor needed now: `Yes`, the desktop pipe generalization and the full rename.
- Evidence: the Architecture Investigation Evidence rows 4–6 and 12–14.
- Design response: see the spines, the file mapping and the removal plan.
- Refactor rationale: ticket 2 builds the application screen on the same pipe. A node-desktop-only pipe would force
  a copy then, or a "node" name on non-node screens.
- Deferrals: the phone shows no computer tiles (FU-739-05); zh plain computers (FU-739-04). Both leave this ticket
  coherent: the phone keeps today's view, and plain computers run on the default image.

## Terminology

- **Computer, computer with AutoByteus, computer's node, computer desktop:** as in data-contract §0. The GLOSSARY
  section "Sandboxes" becomes "Computers".
- **Desktop stream:** one viewer's WebSocket bridged to an RFB server, either the node desktop or a computer
  desktop.
- **Idle removal:** removal 30 minutes after `lastUsedAt`.

## Legacy Removal Policy (Mandatory)

- Obsolete paths: everything in rename-inventory "Renamed". In addition:
  - `lifetimeMinutes`, `expiresAt` and the per-sandbox expiry timers;
  - `SANDBOX_LIMITS.defaultLifetimeMinutes` and `maxLifetimeMinutes`;
  - the result fields `nodeId` and `image`;
  - `truncated || timedOut` folded together;
  - `AUTOBYTEUS_NODE_PROFILE=mobile-safe` in the base image;
  - the node-desktop-only stream and registry names.
- Compatibility wrappers or dual paths kept: `None`. The migration is not a compatibility path. It is sealed, and
  runtime code never reads an old name (Guideline §4).

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

- Contract location: [data-contract.md](data-contract.md), the authority. This section records only the design's
  refinements and the validation.
- Shown to the user: the contract was presented and discussed with the founder on 2026-12-07. Its approval basis
  is SR-003 / SR-006. The two refinements below go to the founder with this design.

**Refinements in SR-007** (they narrow or clarify; they add no behavior):

1. **§2.1 Who may view: owner only.**
   - `/ws/computer-desktop` and `/rest/computers` are owner routes. A phone is refused with 403
     `NODE_ROUTE_NOT_PERMITTED`.
   - Reason: in this ticket no phone screen shows computers. A route nothing on the phone uses should not be open
     to phones (least exposure).
   - The viewer count stays shared: 4 on the node, and 2 per phone (the phone's streams are node-desktop streams).
   - Phone computers are FU-739-05.
2. **§2 Tab name.** The contract text "VNC Viewer tab" reads "Computers tab" (DEC-009). The tile shows no time left
   (DEC-011).

Identities, invariants and examples: data-contract §1–§3 are unchanged, apart from the two refinements above.
Two invariants this design relies on:

- `computerId` is unique on the node and is both the container name suffix and the peer name.
- A record exists from the `starting` write until removal completes. `state` moves only forward:
  `starting → ready → removing`, and `starting → removing` when a start fails.

### Data Contract Validation

| Scenario | Flow step | Reads | Writes | Served? |
| --- | --- | --- | --- | --- |
| SCN-001 | create (plain) → limit → `starting` → `docker run` → CDP wait → `ready` | records, `system-level.json` | record, container | Yes (probe) |
| SCN-001 | refusal: Docker off / not macOS / 5th computer / bad shared folder | platform, records | nothing | Yes |
| SCN-001 | `run_in_computer`, timed out | record (`state`, owner) | `lastUsedAt` | Yes (probe) |
| SCN-001 | the user opens the tile, Control, types | `GET /rest/computers` (`computerId`, `state`); stream (`screenPort`) | `lastUsedAt` (once a minute) | Yes (probe: RFB pointer) |
| SCN-001 | computer removed while viewed | stream TCP close | — | Yes: 4502, then the list refreshes |
| SCN-003 | create with `autobyteus` → pairing → import → CDP → `ready` | records, release / setting image | record `node`, peer `computer: true` | Yes (581 plus probe of the node image's 5900) |
| SCN-004 | idle sweep / destroy / start sweep | records, labels, peers | removal | Yes |
| SCN-004 | upgrade | `sandboxes.json`, labels, peers, `.env` | removal, move, key rename | Yes (fixtures per shape, below) |

- Checks against real dependencies: the probes (data-contract §6), and a read-only check of the founder's node:
  no sandbox data (SR-005).
- Contract changes the validation caused: §1.2 working directory, §2 list from the node, §3.2 switch name (SR-004).
  The design added the two refinements above.

## Persisted Data / State Transition Decision

- **Stored subjects:**
  - `<appDataDir>/sandboxes/sandboxes.json`: at most 4 rows, usually absent;
  - `<appDataDir>/sandboxes/<sbx_id>/{workspace,run-memory}`: result folders, any size;
  - `remote-collaboration/peers.json` rows with `sandbox: true`: at most 4;
  - `.env` key `AUTOBYTEUS_SANDBOX_IMAGE`: validation builds only;
  - Docker containers labelled `autobyteus.sandbox.host=<node>`.
- **Change:** every stored name of the concept is renamed (data-contract §3.4).
- **Normal reader:** `PeerStore` reads tolerantly and drops unknown fields on the next write (`peer-store.ts`). Left
  alone, an old sandbox peer would silently become a normal, permanent peer. The old records file would be ignored,
  and its containers would never be removed.
- **Required semantics:** no leftover sandbox runs or stays paired; results stay readable; no runtime code knows an
  old name.
- **Decision:** `Migration Required` (DEC-004 A, approved by the founder).
- **Rationale:**
  - Direct use would leave live containers (6 GB each) and a falsely permanent peer.
  - Discarding the folders would lose results.
  - The cost is a few files and, only when old data exists, one `docker ps` plus at most 4 `docker rm`.
- **Supports:** AC-010, REQ-011.

### Migration Plan

- Current canonical shapes: `computers/computers.json` (data-contract §3.1); peers rows with optional
  `computer: true`; `.env` key `AUTOBYTEUS_COMPUTER_NODE_IMAGE`.
- Older shapes: the records file `{ "sandboxes": [ { sandboxId, nodeId, image, workspaceFolder, runMemoryFolder,
  hostPort, createdAt, expiresAt, createdByRunId, state } ] }` (released v1.5.15-beta.5 onward); peers rows with
  `sandbox: true` in the output shape of `20261206_peer_private_network_provider`; folders `sandboxes/sbx_*/`; the
  `.env` key.
- Why not direct use or discard: see above.
- Trigger: `Startup` (`STARTUP_ONLY`), gating nothing (`holdsBackCapabilities: []`).
- Owner and location: `src/app-data-migrations/migrations/sandboxes-to-computers/`:
  - `sandboxes-to-computers-migration.ts`;
  - `frozen/released-sandbox-data.ts`: the released records file, folder, ID and peer-row shapes (with the strict
    reader of the records file);
  - `frozen/released-node-identity.ts`: where the released node identity file is;
  - `released-sandbox-containers.ts`: a small `docker` CLI caller through `node:child_process`, with an injectable
    command, `ps --filter label=autobyteus.sandbox.host=<id>` and `rm -f -v`.
  - The node ID's shape check (`isReleasedNodeId`) comes from the shared `frozen/released-node-identity-file.ts`.
- Registry: one line in `app-data-migration-registry.ts`, constructed with `appDataDir`, `dockerCommand: "docker"`
  and `platform: process.platform`. The release records its ID in `released-migration-order.json` (RELEASE.md,
  Cutting The Release); nobody edits that list by hand.
  `prerequisiteMigrationIds: ["20261206_peer_private_network_provider"]`.
- Normal runtime path: current-schema only. `ComputerManager`, `PeerStore` and the settings never read a sandbox
  name.
- Historical shapes confined to the migration folder. Nothing in it imports application code. The boundary test
  `tests/architecture/app-data-migration-boundaries.test.ts` enforces this.
- Completion marker: the runner's ledger. Each item is idempotent: a second start finds nothing and reports
  SKIPPED.
- Items, in order. Each item ends in one outcome: `MIGRATED`, `SKIPPED`, `FAILED-RETRY` (a condition that can
  clear by itself: Docker not answering) or `FAILED-FINAL` (a condition only a person can fix: an unreadable file).
  The runner's item detail has `MIGRATED`, `SKIPPED` and `FAILED`; both failure kinds are recorded as `FAILED`, and
  the item's message starts with "Will retry at the next start:" or "Needs a manual fix:" (ARCH-REV-001 AR-002).
  1. **`containers`**
     - Runs only if `sandboxes/sandboxes.json` exists, any peer row has `sandbox: true`, or a `sbx_*` folder is under
       `sandboxes/` or `computers/` (so a retried run still finds a node whose records and peers are gone). Otherwise
       `SKIPPED` without calling Docker: every node that never used sandboxes.
     - Not macOS, or the `docker` command is not installed (spawn `ENOENT`): `SKIPPED` ("Docker is not installed;
       no sandbox container can exist"). Sandboxes only ever ran on macOS with Docker Desktop (DEC-105), and an
       uninstalled Docker takes its containers with it.
     - Otherwise: `docker ps -a --filter label=autobyteus.sandbox.host=<node> --format {{.Label "autobyteus.sandbox"}}`
       (timeout 20 s), then `docker rm -f -v autobyteus-<id>` for every ID from the labels and the readable records
       (timeout 60 s each; "No such container" counts as removed). All removed: `MIGRATED`.
     - `docker ps` or any `rm` exits non-zero ("Cannot connect to the Docker daemon") or reaches its timeout (the
       child is killed with SIGKILL): `FAILED-RETRY`. Old containers have no restart policy
       (`sandbox-docker.ts:55-66`), so with Docker down they are not running; the next start tries again. The
       timeouts bound the node's start: at most 20 s + 60 s per container (4 at most from the records, plus any
       labelled ones).
  2. **`records`**
     - Deletes `sandboxes/sandboxes.json` only when item 1 is `MIGRATED` or `SKIPPED`; with item 1 `FAILED-RETRY`
       it is `SKIPPED` this time ("kept for the retry").
     - A records file that cannot be parsed: item 1 still uses the labels; this item is `FAILED-FINAL` and leaves
       the file untouched (AC-010: "left as it is and reported").
  3. **`peers`**
     - Rewrites `peers.json` without the rows that have `sandbox: true`, atomically and keeping the file mode, as
       the 20261206 migration does. Every other row stays as it was serialized. No such row: `SKIPPED`.
     - An unreadable file: `FAILED-FINAL`, untouched (the prerequisite migration would already have failed on it).
  4. **`folders`**
     - Moves each `sandboxes/<id>/` (every directory except the records file) to `computers/<id>/` with `rename`.
     - A target that already exists: that folder is left in place and the item is `SKIPPED` for it, with the message
       naming both paths. This cannot arise from the product (new IDs are `cmp_…`, old ones `sbx_…`) and is not
       retried.
     - Removes `sandboxes/` when it is empty.
  5. **`setting`**
     - In `.env`, renames the key in an `AUTOBYTEUS_SANDBOX_IMAGE=` assignment line to
       `AUTOBYTEUS_COMPUTER_NODE_IMAGE`, keeping every other byte (the `.env` precedent in `peers-to-node-keys`).
     - If both keys are present: the old line is removed and the new one kept. No old key: `SKIPPED`.
     - An unreadable `.env`: `FAILED-FINAL`.
- **Migration status from the items** (the runner re-runs only `NOT_RUN`, `FAILED` and `RUNNING`,
  `app-data-migration-runner.ts:87`):
  - any item `FAILED-RETRY` → `FAILED`: re-run at the next start; every item is idempotent, so the finished ones
    report `SKIPPED` then;
  - else any item `FAILED-FINAL` → `SUCCEEDED_WITH_WARNINGS`: recorded once with the item messages, never re-run;
    the file stays as it is for a person to look at;
  - else → `SUCCEEDED`.
  This deliberately differs from `peers-to-node-keys-migration.ts:99`, which maps any partial failure to
  `SUCCEEDED_WITH_WARNINGS`.
- Validation before runtime proceeds: none needed. The runtime ignores everything the migration handles, and
  gates nothing (`holdsBackCapabilities: []`).
- Recovery: only Docker not answering is retried, at every start until it answers. A node whose Docker stays down
  logs one warning per start and loses nothing. Final failures are reported once. The folders are never deleted.
- Concurrent access: none. App-data migrations run at startup before services are composed
  (`server-runtime.ts:174` before `:201`). The computer start sweep runs after that and reads only new names.
- Retention: retire under Guideline §4 "Retiring a migration" when the minimum upgrade-from version passes
  v1.5.15-beta.5.

| Step | Source | Target | Owner | Validation | Failure |
| --- | --- | --- | --- | --- | --- |
| containers | records file, labels | none | migration | `docker ps` after it shows none | Docker down or timeout: `FAILED-RETRY`; Docker absent: `SKIPPED` |
| records | `sandboxes.json` | absent | migration | file absent | Unparsable: `FAILED-FINAL`, untouched; kept while containers retry |
| peers | rows `sandbox: true` | removed | migration | strict re-read | `FAILED-FINAL`, untouched |
| folders | `sandboxes/<id>/` | `computers/<id>/` | migration | target present, source gone | Existing target: `SKIPPED` for that folder, reported |
| setting | old key | new key | migration | one assignment of the new key | `FAILED-FINAL`, untouched |

Fixtures (tests in `tests/app-data-migrations/sandboxes-to-computers/`; Docker through a fake command script):

- no data: `SUCCEEDED`, Docker never called;
- records with 2 rows plus a running container each: removed, records file gone, `SUCCEEDED`;
- a label-only container (no records file, a `sandbox: true` peer): removed;
- **Docker down, then up**: first run `FAILED` (records file kept, peers, folders and setting done); second run
  removes the containers and the records file, `SUCCEEDED`, the other items `SKIPPED`;
- **Docker hangs**: the fake `docker ps` sleeps past the timeout; the run ends within the bound as `FAILED`;
- Docker not installed (`ENOENT`): `SKIPPED`, records file removed;
- an unparsable records file: `SUCCEEDED_WITH_WARNINGS`, file untouched; a second start does not run it;
- a sandbox peer among 2 normal peers: one row removed, the others unchanged;
- 2 folders moved with their files; **an existing target folder**: left, reported, `SUCCEEDED`, not re-run;
- `.env` with the old key, with both keys, and with neither;
- a second run after success: nothing changes.

## Data-Flow Spine Inventory

| Spine | Scope | Behaviors | Start | End | Governing owner | Why it matters |
| --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | BEH-002, BEH-003, BEH-004 | `create_computer` call | ready result | `ComputerManager` | Both kinds, one lifecycle |
| DS-002 | Primary | BEH-005 | `run_in_computer` call | command result | `ComputerManager` | The timeout really stops the command |
| DS-003 | Primary | BEH-010 | `destroy_computer` / idle sweep / start sweep | container, peer and record gone | `ComputerManager` | No leftovers |
| DS-004 | Primary | BEH-006 | Studio Computers tab / Open computer | tiles listed and connected | `ComputersPanel` (web) | The login handoff |
| DS-005 | Primary | BEH-006, BEH-010 | `/ws/computer-desktop` upgrade | stream end | `computer-desktop` route → `DesktopStream` | Screen and input; input counts as use |
| DS-006 | Bounded local | BEH-010 | idle sweep tick | removals | `ComputerManager` | Idle removal |
| DS-009 | Primary | BEH-003, BEH-010 | a signed request from a computer's node to this node (`/rest/remote/*`) | `lastUsedAt` | `ComputerManager` | Delegated work keeps a computer with AutoByteus alive (AR-001) |
| DS-007 | Primary | BEH-010 | node start, after an upgrade | old names gone | `SandboxesToComputersMigration` | Sealed upgrade |
| DS-008 | Operational | BEH-009 | browser-docker change | product pinned | image repo → `system-level.json` | Release order |

## Primary Execution Spine(s)

- **DS-001:** `Tool (native | MCP) → manifest → ComputerManager.create → platform check → image resolution →
  folder checks → [serialized: limit + starting record] → ComputerDocker.startContainer → (with AutoByteus:
  ComputerPairing.connect → pair → record.node → importPackages) → ComputerReadiness.waitForBrowser → record ready
  → result`
- **DS-002:** `Tool → manifest → ComputerManager.runIn → owner + ready check → record lastUsedAt →
  ComputerDocker.exec(workdir, ["timeout", "--signal=TERM", "--kill-after=5", N, …argv], backstop N+15 s) →
  classify (timedOut = exit 124|137 and elapsed ≥ N s) → record lastUsedAt → result`
- **DS-003:** `destroy | idle sweep | start sweep → ComputerManager.remove(record) → state removing →
  ComputerDocker.remove → peers.remove(node.nodeId or the computer-marked peer named computerId) → record deleted
  (folders kept)`
- **DS-004:** `RightSideTabs (computers) → ComputersPanel → useRunComputers(viewed runId =
  activeContextStore.activeAgentContext.state.runId) → fetchRunComputers (GET /rest/computers?runId=) → DesktopTile
  (target computer) per computer + DesktopTile (target node) when the node has a desktop`. The two sources are
  independent: computer tiles show whether or not the node has a desktop; with neither, the panel says the run has no
  computers (and, on a Docker node without them, shows the node desktop alone). Open computer is: `ToolCallIndicator action → openComputer(computerId) → setActiveTab
  ('computers') + focus request → ComputersPanel → that tile connects (View)`.
- **DS-005:** `gate → computer-desktop route → parse query (computerId, mode) → ComputerManager.desktopTarget
  (ready only) → DesktopStream (closes: COMPUTER_DESKTOP_*) → DesktopViewers.admit (shared) → start →
  filter forwards input → onInput → ComputerManager.noteControlInput(computerId)`
- **DS-009:** `computer's node → signed request to /rest/remote/* (a provider relay call, a delegated run's message
  or result, a run-state notice, any peer call) → node access gate (peer identity by node key) → remote-routes
  preHandler hook (caller.kind === "peer") → ComputerManager.notePeerActivity(caller.nodeId) → [throttle: once a
  minute per node] → record with node.nodeId === nodeId ? lastUsedAt = now`

## Spine Narratives (Mandatory)

| Spine | Narrative | Main nodes | Owner | Off-spine |
| --- | --- | --- | --- | --- |
| DS-001 | The manager checks everything it can before it writes anything. It takes a slot by writing a `starting` record under the serialized limit check, then starts one container. The plain image is the pinned base; the node kind is the release image. Both get `CHROMIUM_NO_SANDBOX=1` and a loopback screen port. The node kind also pairs and imports as today. The manager waits until Chromium's debugging port answers inside, then marks the computer `ready` and returns. Any failure removes what was made, including the new empty folders. | Manager, Docker, Pairing, Readiness | `ComputerManager` | refusals, folder checks, image resolution |
| DS-002 | Only the creating run may run commands, and only while the computer is `ready`. The command runs in the workspace under `timeout`, so the computer itself stops it, and the Docker client's own limit is only a backstop. The result says `timedOut` apart from `truncated`. Use is recorded before and after the command. | Manager, Docker | `ComputerManager` | output caps |
| DS-003 | Every removal path goes through one method: mark `removing`, remove the container and its volumes, unpair the computer's node, drop the record, keep the folders. | Manager, Docker, PeerDirectory | `ComputerManager` | logging |
| DS-004 | The tab asks the node which computers the viewed run has. It asks again when the tab opens, when a `create_computer` or `destroy_computer` result arrives for that run, and when a computer tile's stream ends as unavailable (4404) or disconnected (4502). Each computer gets the same tile as the node desktop. Open computer switches to the tab and asks that tile to connect. | ComputersPanel, useRunComputers, DesktopTile | `ComputersPanel` | parsing the tool result |
| DS-005 | The route resolves the computer's screen only while it is `ready`. It bridges through the same stream and input filter as the node desktop, inside one viewer count. Control-mode key and pointer input tells the manager the computer is in use, at most once a minute. | route, Manager, DesktopStream, DesktopViewers | route (entry) → `DesktopStream` | throttle |
| DS-006 | Once a minute an unref'd timer looks for `ready` computers whose `lastUsedAt` is 30 minutes old and removes them through DS-003. | Manager | `ComputerManager` | clock |
| DS-009 | A computer with AutoByteus is used by delegating to its node, which produces no `run_in_computer` and no screen input. But a working delegated run on that node calls this node all the time: every model call goes through this node's provider relay (581), and its messages, results and run-state notices are peer calls too. Every such request reaches this node signed by the computer node's key, so the remote routes know the caller's node ID. One hook on those routes tells the manager, which writes `lastUsedAt` for the computer whose node it is, at most once a minute. A delegated run that is working therefore keeps its computer; a node that has gone quiet for 30 minutes is idle. | remote routes, Manager | `ComputerManager` | throttle |
| DS-007 | At the first start after the upgrade, the sealed migration removes leftover sandboxes, moves the result folders and renames the setting key. | Migration | migration | Docker CLI |
| DS-008 | The base image gets the switch, its checks pass, and the founder's word publishes it. The product then pins the new digests and raises the system level, and the server image is rebuilt on it. | browser-docker, `system-level.json` | maintainers | release guides |

## Spine Validation Per Use Case (SR-008, UC-004 revised in SR-009)

The founder delegated the design review to this check. Each use case was walked through its spines against the
current code; "holds" means every step has an owner, its inputs exist at that point, and its failure path ends in a
defined state.

| Use case | Spines | Walk-through (evidence) | Result |
| --- | --- | --- | --- |
| UC-001 plain computer: create, use, destroy | DS-001, DS-002, DS-003 | Caller run ID: native `this.agentId`, MCP `session.owner.runId` (`sandbox-native-tools.ts:22`, MCP provider), unchanged. Plain image: `new URL("../../docker/system-level.json", import.meta.url)` resolves to `autobyteus-server-ts/docker/` from both `src/computers/` and `dist/computers/` (`tsconfig.build.json` `rootDir: src`, `outDir: dist`), and in the packaged server once "files" lists it. Container start, CDP readiness with `curl`, workspace `-w`, `timeout` stop, `nohup` survival, removal keeping the folders: all proven on real Docker (probe log). Failed start: the existing cleanup path (`sandbox-manager.ts:142-151`) removes container, record and new folders. | Holds |
| UC-002 screen in Studio, login handoff | DS-004, DS-005, DS-006 | Viewed run = `activeContextStore.activeAgentContext.state.runId` (`RightSideTabs.vue:137`; `activeContextStore.ts:153-154`), the same run ID the tools record as `createdByRunId`; results per run in `agentActivityStore` (ASM-003); a run on another node shows the existing remote-run note (`RightSideTabs.vue:137-140`). Stream: gate → owner-only route → `desktopTarget` (ready only) → shared viewers → bridge; RFB and Control input proven (probe). Control input → `noteControlInput` keeps it alive; View does not. Removal while viewed → TCP close → 4502 → list refresh. | Holds, with refinements 1 and 2 |
| UC-004 computer with AutoByteus | DS-001, DS-002, DS-003, DS-006, DS-009 | As 581 (pairing, relay env, package import, `peerName` = `computerId`), plus the published screen port (the server image answers RFB on 5900, probe) and the CDP wait (its Chromium runs with the switch once the server image is built on the new base, Change Sequence step 9 uses a locally built one). Removal unpairs by `node.nodeId`, or by the `computer`-marked peer named `computerId` while `nodeId` is still `null`. Idle (revised for ARCH-REV-001 AR-001): an agent delegates to the computer's node (`delegate_task` with `node = computerId`) and waits. The delegated run's model calls arrive at this node's provider relay as signed peer requests (`/remote/provider-relays/:relayId/:kind/*`, caller from `getClientIdentity`, `api/rest/remote.ts`); its messages and results arrive on the other `/remote/*` routes (`remote.ts`, the gateway posts) with the same caller identity. DS-009 turns each into `lastUsedAt`, so DS-006 never removes a computer whose node is working. Residual: a delegated run silent for 30 minutes (no model call, no message), for example one tool step running that long, is treated as idle, as a plain computer with no command for 30 minutes is. | Holds (revised) |
| UC-005 removal: destroy, idle, start, upgrade | DS-003, DS-006, DS-007 | One removal method for all three runtime paths. Start sweep: records, `autobyteus.computer.host` label, `computer: true` peers. Upgrade: app-data migrations run before the studio server is built (`server-runtime.ts:174` before `:201`), so the start sweep never sees old names; the migration's items and fixtures cover every stored shape. | Holds |
| UC-006 base image switch and pin | DS-008 | Only `start-chrome.sh:11` reads `mobile-safe` (browser-docker `origin/main`); no product code sets it; Docker nodes keep Chromium's own sandbox through `SYS_ADMIN` + `seccomp=unconfined` (ASM-002). Pin: `system-level.json` (both variants, `level` 3, hash) and `Dockerfile.monorepo`, checked by `check-system-level.mjs`. | Holds |
| UC-007 skill | — | Skills `origin/main`: `autobyteus-sandboxes/SKILL.md` and `README.md:31`; the skill tells agents to copy `browser-automation` into `workspaceFolder` and run it inside, as the probe did (`computer-flow-probe.mjs:96-97`). | Holds |

Refinements the walk-through made (no behavior added):

1. **The panel's two sources are independent** (DS-004). Today's viewer shows "no shared desktop" when the node has
   no desktop (`VncViewer.vue:11-16`), which is every Mac node, the only kind that creates computers. Computer tiles
   must therefore show regardless of the node desktop's availability, with an empty state when neither exists.
2. **The list is refreshed on 4502 as well as 4404** (DS-004), so a computer removed while viewed disappears without
   a Reconnect click.
3. **Journal lines of earlier runs.** `platform-tool-converters.ts` keeps literal names "a journal of an earlier run
   keeps", and `project-task-tool-converters.ts` keeps retired names as recorded history. For this concept the
   founder's complete rename wins: no converter keeps `create_sandbox`, `run_in_sandbox` or `destroy_sandbox`.
   Earlier runs' calls render through the generic line (`tool-call-line.ts:35`, `generic-tool-line.ts`), which
   shows the recorded name, arguments and result: truthful history, nothing lost. Data-contract §5 already lists
   these converters as removed.
4. **A team member's computers.** The E2E proves that a computer created by a team member is listed when that
   member's conversation is focused (the run ID the tool records is the focused agent context's run ID).

## Spine Actors / Main-Line Nodes

`ComputerToolManifest`; `ComputerManager`; `ComputerDocker`; `ComputerPairing`; `ComputerReadiness`; the
`computer-desktop` and `computers` routes; `DesktopStream`; `DesktopViewers`; `ComputersPanel`; `DesktopTile`;
`SandboxesToComputersMigration`.

## Ownership Map

- `ComputerManager`: the lifecycle, state transitions, ownership rule, limits, idle policy and use recording. It is
  the only reader and writer of the records. It is the governor of DS-001, DS-002, DS-003 and DS-006.
- `ComputerDocker`: every Docker CLI call, and the container spec in argument form.
- `ComputerPairing`: pairing and package import for the node kind (renamed from `SandboxPairing`, unchanged).
- `ComputerReadiness`: waiting for CDP inside, by exec of `curl` against `127.0.0.1:9222/json/version`, with a
  deadline.
- `computer-images.ts`: which image each kind uses.
- `DesktopStream`: one viewer's bridge, the filter application, the close mapping and the input notification.
- `DesktopViewers`: the node-wide viewer count.
- The routes: query validation and target resolution. They are thin.
- Web `desktopStreamClient.ts`: the only owner of both desktop routes, their queries and close codes, and
  `GET /rest/computers`.
- `ComputersPanel`: which tiles exist and which tile has the focus.
- `DesktopTile`: one screen's UI.
- The migration owns all knowledge of the old names.

## Thin Entry Facades / Public Wrappers

| Facade | Owner behind | Why | Must not own |
| --- | --- | --- | --- |
| `computer-native-tools.ts`, `computer-tools-mcp-adapter-provider.ts` | manifest → `ComputerManager` | Two runtime entry forms | Argument rules (the contract file owns them), lifecycle |
| `api/rest/computers.ts`, `api/websocket/computer-desktop.ts` | `ComputerManager`, `DesktopStream` | HTTP/WS transport | Records, state rules |

## Removal / Decommission Plan (Mandatory)

| Item | Why unnecessary | Replaced by | Notes |
| --- | --- | --- | --- |
| `src/sandboxes/*` (8 files) | Renamed concept | `src/computers/*` | `git mv`, then edit |
| `src/agent-tools/sandboxes/*` (3) | Same | `src/agent-tools/computers/*` | |
| `sandbox-tools-mcp-adapter-provider.ts` | Same | `computer-tools-mcp-adapter-provider.ts` | Registered in `default-agent-tool-mcp-adapter-providers.ts` |
| `sandbox-tool-converters.ts` | Same | `computer-tool-converters.ts` | New tool names; no converters for the old names |
| `compositions/sandbox-composition.ts` | Same | `compositions/computer-composition.ts` | |
| `lifetimeMinutes`, `expiresAt`, `expiryTimers`, `scheduleExpiry`, lifetime limits | DEC-011 | `lastUsedAt` + idle sweep | |
| `CreatedSandbox.nodeId`, `.image` | Nothing reads them (contract §1.1) | — | |
| `src/node-desktop/node-desktop-stream.ts`, `node-desktop-viewers.ts`, `rfb-viewer-input-filter.ts` | Serve two targets | `src/desktop-streams/*` | `node-desktop-availability.ts` stays |
| Web `NodeDesktopTile.vue`, `VncViewer.vue`, `useNodeDesktopConnection.ts`, `nodeDesktopClient.ts` | Serve two targets; the tab is renamed | `DesktopTile.vue`, `ComputersPanel.vue`, `useDesktopConnection.ts`, `desktopStreamClient.ts` | Localization keys move to `DesktopTile.*` and `ComputersPanel.*` |
| Tab `vnc`, key `shell.rightTabs.vncViewer` | DEC-009 | `computers`, `shell.rightTabs.computers` | |
| `PeerNodeGql.sandbox`, `row.sandboxLabel`, store field | Renamed concept | `computer` | |
| `AUTOBYTEUS_SANDBOX_IMAGE` setting (server + web descriptions) | Renamed | `AUTOBYTEUS_COMPUTER_NODE_IMAGE` | |
| browser-docker `AUTOBYTEUS_NODE_PROFILE` check | Leftover (DEC-003) | `CHROMIUM_NO_SANDBOX` | |
| `tests/e2e/sandboxes/sandbox-live.e2e.test.ts`, `tests/unit/sandboxes/*` | Renamed | `tests/e2e/computers/*`, `tests/unit/computers/*` | |
| Skills `autobyteus-sandboxes/` | Renamed | `autobyteus-computers/` | PR |

## Return Or Event Spine(s)

- Tool results return along DS-001 and DS-002.
- Studio learns of changes from the run's tool results (`agentActivityStore`, ASM-003). The server pushes no event
  in this ticket; ticket 2 adds `computerReady` / `computerRemoved` for applications.

## Bounded Local / Internal Spines

- **Idle sweep (DS-006).** Parent: `ComputerManager`. `setInterval(60 s, unref) → records.read → filter ready &&
  now − lastUsedAt ≥ 30 min → remove(record)`. It matters because it is the only removal without a caller.
  `close()` clears it.
- **Readiness loop.** Parent: `ComputerReadiness`. `exec curl … → answer contains webSocketDebuggerUrl ? done :
  wait 500 ms`, until the 60 s deadline. A miss is `COMPUTER_START_FAILED` "Chromium did not start".

## Off-Spine Concerns Around The Spine

| Concern | Spines | Serves | Responsibility | Why | Risk if on the main line |
| --- | --- | --- | --- | --- | --- |
| Folder checks (`computer-folders.ts`) | DS-001 | Manager | Protected folders, shared names | Safety | Mixed into lifecycle code |
| Image resolution (`computer-images.ts`) | DS-001 | Manager | Plain image from `system-level.json`; node image from release or setting | One source | A manager that reads files |
| Use throttle | DS-005, DS-009 | Manager | At most one `lastUsedAt` write per minute per computer for screen input, and at most one records read per minute per peer node for peer activity (an in-memory map keyed by computer ID or node ID; a peer that is not a computer's node costs one read a minute while it calls) | File I/O volume | A write per keystroke or per relayed model call |
| Tool result parsing (web `computerToolResult.ts`) | DS-004 | Panel, card | `computerId` from a JSON string or object result | Native and MCP results differ in form | Parsing scattered over components |
| Close mapping | DS-005 | Stream | Per-route close reasons | Clear viewer states | Wrong texts |

## Ownership Boundaries

- Agents reach computers only through the manifest and `ComputerManager`.
- Studio reaches them only through `GET /rest/computers` and `/ws/computer-desktop`.
- Docker is reached only by `ComputerDocker` at runtime, and by the migration's own sealed caller.
- The desktop pipe knows targets as `{host, port}` and nothing of computers. The routes translate.

## Boundary Encapsulation Map

| Boundary | Encapsulates | Callers | Forbidden bypass | If too thin |
| --- | --- | --- | --- | --- |
| `ComputerManager` | records store, Docker, pairing, readiness, idle sweep | tools, routes, composition | A route or tool reading `computers.json` or calling Docker | Add a manager method (`listForRun`, `desktopTarget`, `noteControlInput`, `notePeerActivity`) |
| `DesktopStream` + `DesktopViewers` | TCP bridge, filter, backpressure, count | the two WS routes | A route building its own bridge or registry | Extend the options |
| `desktopStreamClient.ts` (web) | routes, queries, close codes | `useVncSession`, `useRunComputers` | A component building a URL | Add a function |

## Dependency Rules

- `src/computers/*` may import `remote-collaboration` (peers, pairing), `credential-proxy` (relay setting name),
  `persistence/file`, and logging. It must not import `api/*` or web code.
- `src/desktop-streams/*` imports only `node-access` types and Node. `src/node-desktop/` imports `desktop-streams`
  types.
- The API routes import `computers` types (narrowed `Pick<ComputerManager, …>`) and `desktop-streams`.
- `registerRemoteCollaborationRoutes` (`api/rest/remote.ts`) receives `notePeerActivity: (nodeId: string) => void`
  by argument from `registerRestRoutes`, which gets it from `build-studio-server.ts` with the other computer
  methods. It attaches the hook only to the routes it defines: either it registers them inside a child plugin
  (`app.register`) that holds one `preHandler` hook, or it passes the same `preHandler` in each route's options. A
  hook added straight to the `/rest` scope it is called with would run for every REST route and is not allowed. The
  hook runs after the gate's request hooks: for `caller.kind === "peer"` it
  calls the function and never awaits or fails the request. Remote collaboration itself does not depend on
  computers: it only calls a function it was given.
- The migration imports nothing outside `app-data-migrations/`.
- How collaborators are received:
  - `ComputerManager` gets everything by constructor from `computer-composition.ts`;
  - the routes get the manager and the shared `DesktopViewers` by argument from `build-studio-server.ts` →
    `registerRestRoutes` / `registerWebsocketRoutes`.
- Process-wide bindings: one, kept and renamed, `computer-process-binding.ts`. The statically registered tools
  need it (they are registered before the composition). Principle 16 holds:
  - it is bound before the server serves;
  - a missing binding fails loudly ("Computers are not available on this server.");
  - it hides no loop.
- No new binding is added.

## Interface Boundary Mapping

| Interface | Subject | Responsibility | Identity | Notes |
| --- | --- | --- | --- | --- |
| `ComputerManager.create(caller, {sharedFolders, autobyteus?})` | computer | Lifecycle start | caller `{runId}` | `autobyteus` present means the node kind |
| `.runIn(caller, computerId, argv, timeoutSeconds)` | computer | Command | `computerId` + owner | |
| `.destroy(caller, computerId)` | computer | Removal | `computerId` + owner | |
| `.listForRun(runId)` | the run's computers | `[{computerId, state}]`, oldest first | `runId` | REST only |
| `.desktopTarget(computerId)` | screen | `{host: "127.0.0.1", port}` or `null` unless `ready` | `computerId` | No owner check (contract §2.1: the user owns every run) |
| `.noteControlInput(computerId)` | use | Throttled `lastUsedAt` | `computerId` | |
| `.notePeerActivity(nodeId)` | use | Throttled `lastUsedAt` of the computer whose `node.nodeId` is `nodeId`; nothing for other peers | peer node ID | Synchronous to the caller (fire-and-forget); errors are logged |
| `GET /rest/computers?runId=` | the run's computers | Listing | exactly one `runId` | 400 when it is missing or repeated |
| `/ws/computer-desktop?computerId=&mode=` | screen stream | Stream | exactly one `computerId`, one `mode` | Other keys: 4400 |
| `DesktopStream({socket, target, mode, closes, onInput?})` | one viewer | Bridge | — | `closes` is the per-route reason set; it adds the second target (not empty indirection) |
| `DesktopViewers.admit(viewer, stream, mode)` | node-wide count | Admission | client identity | Returns `"admitted"` or `{refused: "too-many", limit, openStreams}`; the route picks its own 4429 reason |

## Interface Boundary Check

| Interface | Singular | Identity explicit | Selector risk | Action |
| --- | --- | --- | --- | --- |
| Manager methods | Yes | Yes | Low | — |
| `/rest/computers` | Yes | Yes | Low | — |
| `/ws/computer-desktop` | Yes | Yes | Low | Separate from `/ws/node-desktop` (a different subject) rather than one route with `target=` |
| `DesktopStream` | Yes | Yes | Low | — |

## Main Domain Subject Naming Check

| Subject | Name | Natural | Consistent with the glossary | Drift risk | Action |
| --- | --- | --- | --- | --- | --- |
| computer | `computer`, `computerId` `cmp_…` | Yes | Yes (new GLOSSARY section) | Low | Final search per rename-inventory |
| node image setting | `AUTOBYTEUS_COMPUTER_NODE_IMAGE` | Yes | Yes | Low | — |
| desktop pipe | `DesktopStream`, `DesktopViewers`, `DesktopTile` | Yes | "desktop stream" is defined in Terminology | Low | — |
| tab | "Computers" (`computers`) | Yes | DEC-009 | Low: it also holds the node desktop tile on Docker nodes | Accepted: the node's own screen is a desktop beside the computers |
| switch | `CHROMIUM_NO_SANDBOX` | Yes ("sandbox" is Chromium's meaning) | Kept meaning | Low | — |

## Existing Capability / Subsystem Reuse Check

| Need | Existing | Decision | Why |
| --- | --- | --- | --- |
| Lifecycle, limits, folders, pairing | `src/sandboxes/*` | Extend (renamed) | Healthy owners |
| Screen bridge, filter, count | `src/node-desktop/*` | Extend (generalized, moved) | Same mechanism, second target |
| Screen UI | `NodeDesktopTile`, `useVncSession`, `useNodeDesktopConnection` | Extend | DEC-007 |
| Plain image reference | `docker/system-level.json` | Reuse (ship it) | One source |
| Migration patterns | 20261206 and peers-to-node-keys | Reuse the patterns | Precedents |
| Readiness | none | Create `computer-readiness.ts` | A new concern; keeps the manager small |

## Subsystem / Capability-Area Allocation

| Area | Owns | Spines | Decision |
| --- | --- | --- | --- |
| `src/computers/` | Lifecycle, records, Docker, pairing, readiness, images, folders, platform, settings | DS-001, DS-002, DS-003, DS-006 | Extend (renamed) |
| `src/agent-tools/computers/` + MCP provider | Tool contract and entry forms | DS-001, DS-002, DS-003 | Extend (renamed) |
| `src/desktop-streams/` | Generic screen streaming | DS-005 | Create (moved from node-desktop) |
| `src/node-desktop/` | The node's own desktop availability | — | Keep (smaller) |
| `src/api/{rest,websocket}/` | Transport | DS-004, DS-005 | Extend |
| `src/app-data-migrations/migrations/sandboxes-to-computers/` | Upgrade | DS-007 | Create |
| Web `components/workspace/tools/`, `composables/`, `utils/` | Tab, tile, client | DS-004 | Extend |
| browser-docker | Switch | DS-008 | Extend |
| skills repo | `autobyteus-computers` | — | Rename (PR) |

## Final File Responsibility Mapping

The draft and the final mapping are the same after the extraction check (one table, to avoid duplication).

| File | Owner | Concern |
| --- | --- | --- |
| `server/src/computers/computer-manager.ts` | `ComputerManager` | Lifecycle, ownership, limits, idle sweep, use recording, `listForRun`, `desktopTarget` |
| `…/computer-refusal.ts` | — | `ComputerRefusal`, `ComputerRefusalCode` (imported by the manager, tools and routes; split from the manager so tools do not import the manager module) |
| `…/computer-docker.ts` | `ComputerDocker` | Docker CLI: `run` (screen port, node port, env, mounts, labels), `exec` (workdir, backstop), `remove`, `listHostComputers`, `copyInto`, `makeDirectory`, `info` |
| `…/computer-readiness.ts` | `ComputerReadiness` | Waits for CDP inside |
| `…/computer-images.ts` | — | `plainComputerImage()` from `../../docker/system-level.json` (`autobyteus/chrome-vnc@<baseImages.default>`, `null` if unreadable → `COMPUTER_IMAGE_UNKNOWN`); `computerNodeImage(read)` |
| `…/computer-records-store.ts` | store | `computers/computers.json`, tolerant read, exact write |
| `…/computer-pairing.ts` | `ComputerPairing` | Unchanged behavior, renamed |
| `…/computer-folders.ts`, `computer-platform.ts`, `computer-settings.ts`, `computer-process-binding.ts` | — | Renamed. Settings: `COMPUTER_LIMITS {maxComputers 4, memory "6g", cpus "4", idleMinutes 30}`, `COMPUTER_NODE_IMAGE_SETTING` |
| `server/src/agent-tools/computers/computer-tool-contract.ts`, `computer-tool-manifest.ts`, `computer-native-tools.ts` | manifest | Names, descriptions (the idle rule and `COMPUTER_NOT_FOUND` after removal), schemas, parsers |
| `server/src/agent-tools/mcp/providers/computer-tools-mcp-adapter-provider.ts` | — | MCP entry form |
| `server/src/agent-work-journal/rendering/platform/computer-tool-converters.ts` | — | Journal lines |
| `server/src/compositions/computer-composition.ts` | — | Builds the manager, binds it, starts the sweeps; returns the manager |
| `server/src/desktop-streams/desktop-stream.ts`, `desktop-viewers.ts`, `rfb-viewer-input-filter.ts`, `desktop-stream-query.ts` | pipe | Bridge with `closes` and `onInput`; shared count; filter (`accept` also reports `input: boolean`); query parsing with the allowed keys |
| `server/src/node-desktop/node-desktop-availability.ts` | — | Unchanged |
| `server/src/api/websocket/node-desktop.ts` | route | Uses the shared viewers and `NODE_DESKTOP_*` closes |
| `server/src/api/websocket/computer-desktop.ts` | route | New |
| `server/src/api/rest/computers.ts` | route | New |
| `server/src/api/rest/remote.ts` | route | One `preHandler` hook: a peer caller's node ID → `notePeerActivity` (DS-009) |
| `server/src/api/security/node-route-permissions.ts` | — | `/rest/computers` is an owner action; `/ws/computer-desktop` is not a phone route |
| `server/src/app-data-migrations/migrations/sandboxes-to-computers/*` | migration | As in the Migration Plan |
| `server/package.json` | — | "files" + `docker/system-level.json` |
| `web/components/workspace/tools/ComputersPanel.vue` | `ComputersPanel` | Tiles of the viewed run, plus the node desktop tile, the remote-run note and the focus request |
| `web/components/workspace/tools/DesktopTile.vue` | `DesktopTile` | Prop `target: {kind: 'node'} \| {kind: 'computer', computerId}`; title; "gone" state |
| `web/composables/useDesktopConnection.ts`, `useVncSession.ts` (takes the target), `useRunComputers.ts` (new), `useComputerFocus.ts` (new: the focus request) | — | |
| `web/utils/desktopStreamClient.ts` | client | Both routes, close mapping (`COMPUTER_DESKTOP_UNAVAILABLE` → "gone"), `fetchRunComputers` |
| `web/utils/computerToolResult.ts` | — | `computerIdOfCreateResult` |
| `web/utils/toolCardPresentation.ts`, `components/conversation/ToolCallIndicator.vue` | — | `action: {kind: 'open-computer', computerId}` on a successful `create_computer`; the button (`@click.stop`) |
| `web/composables/useRightSideTabs.ts`, `components/layout/RightSideTabs.vue` | — | Tab `computers` |
| `web/components/mobile/views/MobileNodeDesktop.vue` | — | Uses the node target; title key → "Computers" |
| `web/localization/messages/{en,zh-CN}/*` | — | Tab, tile, panel, phone title, sign-in notes, settings description, peer chip |
| `web/components/settings/…/NodeRow.vue`, `stores/remoteCollaborationStore.ts`, `generated/graphql.ts` | — | `computer` mark |

## Reusable Owned Structures Check

| Structure | Shared file | Owner | Why | Must not become |
| --- | --- | --- | --- | --- |
| Desktop target `{host, port}` | `desktop-streams/desktop-stream.ts` | pipe | Used by both routes | A computer record |
| Desktop close set | `desktop-streams/desktop-stream.ts` (type), constants in each route | routes | Per-route reasons | One merged reason set |
| Web desktop target | `utils/desktopStreamClient.ts` | client | Session, tile and panel | A store |

## Shared Structure Tightness Check

| Structure | One meaning per field | Redundant attributes removed | Overlap risk | Action |
| --- | --- | --- | --- | --- |
| `ComputerRecord` | Yes | Yes (`expiresAt` gone; `runMemoryFolder` moved into `node`; `hostPort` → `screenPort` plus `node.port`) | Low | — |
| Create result | Yes | Yes (`nodeId`, `image` gone) | Low | — |

## Applied Patterns

- One manifest for two entry forms (kept).
- The serialized tail for record changes (kept).
- A sealed migration with per-item SKIPPED, MIGRATED or FAILED (Guideline).
- The strategy-by-option `closes` in `DesktopStream`.

## Target Subsystem / Folder / File Mapping

See Final File Responsibility Mapping. The folder decisions:

- `src/computers/` stays flat: 11 small files around one governor; deeper folders would hide nothing.
- `src/desktop-streams/` is a new folder because two routes and ticket 2 use it.
- Server tests mirror the source: `tests/unit/computers/`, `tests/unit/desktop-streams/`,
  `tests/e2e/computers/`, `tests/app-data-migrations/sandboxes-to-computers/`.

## Folder Boundary Check

| Folder | Depth | Clear | Risk | Note |
| --- | --- | --- | --- | --- |
| `src/computers/` | Main-line domain plus its adapters (Docker) | Yes | Low | Docker is the only provider; its own folder would be over-splitting |
| `src/desktop-streams/` | Off-spine shared mechanism | Yes | Low | — |
| `src/node-desktop/` | One file | Yes | Low | Kept: it is the node's own concept |

## Concrete Examples / Shape Guidance

| Topic | Good | Avoided | Why |
| --- | --- | --- | --- |
| Timed-out command | `docker exec -w /home/autobyteus/workspace autobyteus-cmp_x timeout --signal=TERM --kill-after=5 60 bash -lc "…"`; client limit 75 s | Client SIGKILL only (today) | FU-731-02 |
| timedOut classification | exit ∈ {124, 137} **and** elapsed ≥ N s | exit 124 alone | A program may itself exit 124 |
| Viewer count | one `DesktopViewers` created in `registerWebsocketRoutes`, passed to both routes | `new NodeDesktopViewers()` per route | Contract §2.1 |
| Plain image | `autobyteus/chrome-vnc@sha256:<baseImages.default>` read from the shipped `docker/system-level.json` | A copied constant in TS, or a new setting | One source |
| Open computer | A card action built by `buildToolCardPresentation` | A per-tool component tree | One place decides card actions |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Why considered | Decision | Replacement |
| --- | --- | --- | --- |
| Alias tools `create_sandbox` … | Agents configured with old names | Rejected | The new names. The tools have shipped only in betas; the skill and release notes say it |
| Reading `sandboxes.json` or `sandbox: true` in runtime code | Upgrade | Rejected | Sealed migration |
| Accepting both `AUTOBYTEUS_NODE_PROFILE=mobile-safe` and `CHROMIUM_NO_SANDBOX` in the base image | Older product versions | Rejected | No product release ever set `mobile-safe` (ASM-002); the product pins the new image |
| Both setting keys | Upgrade | Rejected | Migration item `setting` |
| `lifetimeMinutes` accepted and ignored | Old agents | Rejected | Unknown argument → `COMPUTER_ARGUMENT_INVALID` |

## Change / Refactor Sequence

Each step leaves the build green. The implementation engineer may merge adjacent steps.

1. **browser-docker** (own branch `codex/chromium-no-sandbox-switch` from `origin/main`):
   - `start-chrome.sh`: the switch;
   - tests: in `validate-source-contract.sh`, `CHROMIUM_NO_SANDBOX` is present and `AUTOBYTEUS_NODE_PROFILE` is
     absent; `validate-running-container.sh` checks the `--no-sandbox` argument with the switch and its absence
     without it;
   - README: the switch;
   - VERSION `1.5.0` (an input is replaced);
   - build default and `zh` locally. **No publish.**
2. **Server rename, mechanical:** `git mv` the sandbox files and tests to the computer names; rename symbols, codes,
   labels and the records path; tool names. Tests are green.
3. **Contract changes in the manager and tools:**
   - the `autobyteus` option and the plain kind;
   - `computer-images.ts` and the package "files";
   - readiness;
   - the screen port for both kinds;
   - `CHROMIUM_NO_SANDBOX=1`;
   - the `exec` workdir and `timeout`, and `timedOut`;
   - idle removal, `lastUsedAt`, `listForRun`, `desktopTarget`, `noteControlInput`, `notePeerActivity` (and the
     remote-routes hook, step 4);
   - the result shape;
   - unit tests with a fake clock and a fake Docker.
4. **Desktop pipe:**
   - move to `desktop-streams/`, with `closes`, `onInput` and the shared viewers;
   - adapt `/ws/node-desktop`: its behavior is unchanged. Route-level tests keep their assertions
     (`tests/unit/api/websocket/node-desktop.test.ts`, `tests/e2e/node-desktop/node-desktop-routes.e2e.test.ts`).
     The registry and stream tests move with the new shapes: `DesktopViewers.admit` returns `{refused: "too-many",
     limit, openStreams}` and each route maps it to its own 4429 reason (`NODE_DESKTOP_TOO_MANY_VIEWERS`,
     `COMPUTER_DESKTOP_TOO_MANY_VIEWERS`) (`node-desktop-viewers.test.ts:43-51,74-75` change accordingly);
   - log labels: each route passes `logLabel` to the registry and the stream, `node-desktop` or
     `computer-desktop`, so the node desktop's lines stay exactly `[node-desktop] stream refused …` and
     `[node-desktop] stream ended …`; a computer stream logs `[computer-desktop] …` with `computerId`;
   - add `/ws/computer-desktop` and `/rest/computers`;
   - route permissions;
   - pass the manager from `build-studio-server.ts`.
5. **Peers mark and GraphQL:** `computer: true`, `PeerNodeGql.computer`, settings registration, journal converters.
6. **Migration** with fixtures; registry; order file; boundary test.
7. **Web:**
   - client, session target, `DesktopTile`, `ComputersPanel`, `useRunComputers`, the focus request;
   - the tab rename; the Open computer action; the phone title;
   - localization; the peer chip; the settings text; generated GraphQL;
   - web tests.
8. **Docs, GLOSSARY, TESTING, Electron comments.** Then the final search (ARCH-REV-001 AR-004): `git grep -il sandbox`
   outside `tickets/` folders; every hit must belong to one of the meanings listed in rename-inventory "Kept", whose
   path patterns cover them; the implementation records the classified hit list in the rename inventory as evidence.
9. **Live validation** with the locally built base image (the live E2E constructs the manager with that image):
   - AC-002 to AC-006 and AC-010 (seeded data);
   - QR-001 to QR-004;
   - the browser-automation skill completing a small real task;
   - Docker node regression on the new base (AC-009).
10. **Skills PR** `autobyteus-computers` (branch, PR, not `main`).
11. **Release gate (DEC-008, founder):**
    - on his word, publish browser-docker 1.5.0 (default and zh, both architectures, its RELEASE.md);
    - then pin the digests in `system-level.json` (both variants), raise `level` to 3 with the new
      `systemInputsSha256`, and set the `Dockerfile.monorepo` default;
    - re-run the live check against the pinned digest.
    - Only then may delivery merge. The product release itself stays the founder's later word (Task constraint).

## Key Tradeoffs

- **A shipped `docker/system-level.json` vs a build stamp.** The shipped file keeps one source and works the same in
  source runs, `dist` and the packaged server. A stamp would be a second copy and absent in source runs.
- **A separate `/ws/computer-desktop` vs one desktop route with a target parameter.** Separate: different subjects,
  different refusals, and the node desktop's contract stays untouched.
- **Owner-only computer routes.** Less exposure now; phones later (FU-739-05).
- **One idle timer for all vs a timer per computer.** One timer is simpler and survives record rewrites. The cost is
  up to one minute of lateness.

## Risks

- **The merge waits for the base image publish** (DEC-008). Without it, a plain computer's Chromium does not start.
  This is the intended order; the founder's word is needed near the end.
- **The base image change affects every Docker node.** Mitigation: ASM-002 (nodes never set the old profile) and
  the AC-009 regression run.
- **A packaging gap.** If the staged Electron server lacks `docker/system-level.json`, plain computers refuse with
  `COMPUTER_IMAGE_UNKNOWN`. Mitigation: a packaging test asserts the file is present.
- **Agents with old tool names** fail with an unknown tool. Accepted: there are no aliases, by the founder's
  direction. Release notes and the skill say it.
- **The `.env` key renamed by the migration** is seen by the config only from the next start. The setting serves
  validation builds only; accepted and noted in the migration's message.
- **zh nodes get the default (English) plain image** (FU-739-04).

## Guidance For Implementation

- Reproduction to start from: [probes/computer-flow-probe.mjs](probes/computer-flow-probe.mjs) with
  [probes/switch-image/](probes/switch-image/). The local probe image `autobyteus-probe/computer-739:switch` may be
  reused for steps 2–9 and must be removed at the end.
- Follow TESTING.md:
  - live tests from a test-owned host node;
  - one computer at a time, named and removed by exact name;
  - the founder's real nodes and the Docker launcher's state untouched;
  - keys only through the test vault (computers with AutoByteus relay through the host's vault keys).
- Unit tests:
  - manager: fake Docker, fake clock, the idle sweep, the throttle, all refusals, the failed-start cleanup;
  - peer activity (DS-009): a relayed call from a computer's node moves its `lastUsedAt` and the idle sweep keeps
    it; calls from another peer change nothing; a node silent for 30 minutes is removed; the hook never fails a
    request; the live E2E keeps a computer with AutoByteus through a delegated run longer than the idle time with
    the idle minutes shortened by injection (for example 2 minutes);
  - contract parsing: an unknown `lifetimeMinutes` is refused;
  - desktop streams: the input notification, per-route closes, one count across both routes;
  - routes: the query rules and owner-only access;
  - migration: the fixtures listed above;
  - web: card action, panel refresh triggers, tile states including "gone", tab label.
