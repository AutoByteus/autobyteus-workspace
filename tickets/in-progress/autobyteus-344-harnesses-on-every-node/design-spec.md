# Design Spec

## Solution And Approval Basis

- Current solution revision ID: `SR-002`
- Approved requirements baseline: `requirements-doc.md` at SR-001, approved by `User` (the founder, in the Solution Designer conversation, 2026-12-14: DEC-002, DEC-004), with the SR-002 wording alignment of UC-007, DEC-005 and QR-003 to DEC-002 (no change of intent)
- Behavior-defining supplements: None
- User approval of the design: `Obtained`. The founder, in the Solution Designer conversation, 2026-12-14, after the plain-words summary and a clarification (Windows is the app's own WSL node, not a computer; the Mac/Linux desktop keeps user installs with automatic updates off by default): "That's great … sent for architecture review kick off it"
- Design status: `Ready`
- Canonical investigation notes: `tickets/in-progress/autobyteus-344-harnesses-on-every-node/investigation-notes.md`
- Authorities read (design reading gate, 2026-12-14): `references/design-principles.md` (in full); superrepo `DESIGN.md` (in full: rules 1–13, rule 9's exceptions, rule 12, rule 13, Data Migration Guideline); `templates/design-spec-template.md`; `references/handoff.md`; `references/design-examples.md` (headings only, no example applied)
- Conflicts or discrepancies: none between the project and the general principles. One project-rule tension, decided in Key Tradeoffs T-1: the image's system level (F-13).

## Current-State Read

- **Where harnesses come from.** The image's system part installs Codex, Claude Code and Grok Build with the base image's Node 22 into `/usr/lib/node_modules`, and Antigravity (`agy`) into `/usr/local/bin` (`Dockerfile.monorepo:76-118`, F-01). DeepSeek Harness (`dsh`) is missing. It needs Node ≥ 24.22.3 (F-02).
- **How AutoByteus finds them.** Codex, Grok, agy and dsh by command name through `PATH` at each start. Claude through `which claude`, cached for the process's life (F-18). Users can override each command with an environment setting (`CODEX_APP_SERVER_COMMAND`, `DEEPSEEK_HARNESS_COMMAND`, …).
- **How they are updated.** `AgentRuntimeStatusService.beginUpdate` is the one update path. It checks the refusals (not installed, busy, agents running), runs the vendor's own command (`codex update`, `claude update`, `agy update`, `grok update`, `npm install -g @deepseek-ai/dsh@latest`), then reads the version again (`agent-runtime-status-service.ts:303-336`, F-16). Nothing keeps a previous version.
- **Who updates.** Runtimes take part in update notifications only on the desktop's own node (`update-notifications-composition.ts:36`). Automatic updates are off unless the user turns them on (`domain/settings.ts:14-19`). The web offers Update only in the desktop's own window (`agentRuntimesPresentation.ts:10`, F-17).
- **Constraints the target must respect:**
  - The image is set up once on Windows. A Windows node, and a Docker node updated in place, changes only its server package later (F-12, F-13). Image changes never reach them, and on Windows the server runs as `vncuser`, who cannot write the image's folders (F-12).
  - Raising the image's system level makes every new server package refuse older images. Windows has no way to get a newer image (F-13).
  - `/home/autobyteus/data` persists and is writable by the server's user on every long-lived node that runs the image. On a temporary computer it is removed with the computer (F-15).
  - Every image that runs a server package has `/opt/autobyteus/system-level` (F-14).
- **No current design problem in the area.** The status service already owns refusals and the update result. What is missing is a second way to install: by the node itself.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Large`
- Size rationale:
  - A new server capability (the node's own harness installs: store, state file, installer, shims), a change to the one update path, and a new GraphQL action.
  - The image build, computers, the web's Agent Runtimes page and Update checks card, and both launchers (bash and PowerShell).
  - About 30 files across `autobyteus-server-ts`, `autobyteus-web` and `scripts/public/docker`.
- Architectural risk: `High`
- Risk rationale:
  - It changes the server's own process `PATH` on image nodes.
  - It adds a persisted store of about 2–4 GB that programs run from.
  - It turns automatic updates on by default there, and changes which nodes check runtimes.
  - It touches the image build next to the system-level contract (rule 9's node-update contracts).
  - Failure modes reach every agent run on those nodes.
- Escalation trigger:
  - The image's system part has to change after all (T-1).
  - A harness cannot run from a versioned folder or through a shim.
  - dsh 0.3.0-rc.1 fails a real AutoByteus run (U-02). That changes DEC-009 (follow npm `latest`) and needs the founder.

## Architecture Investigation Evidence

| Source / Command / Probe | Exact Path / Reference | Observation | Design Decision Supported | Remaining Uncertainty |
| --- | --- | --- | --- | --- |
| Code | F-13: `check-system-level.mjs`, `starter/system-facts.mjs:18`, `windowsServerManager.ts:134-168` | A system-part change raises the level; older images refuse new packages; Windows cannot get a newer image | The image's system part stays byte-identical; the new image content goes after the end-of-system-part marker, and the server never depends on it (T-1) | None |
| Code | F-14: `Dockerfile.monorepo:118-151` | `/opt/autobyteus/system-level` is in every server-package image, the WSL image included | It marks a node that runs the image | None |
| Code | F-15: `computer-container-spec.ts`, `container-config.sh:61-91`, `Dockerfile.wsl:10` | `/home/autobyteus/data` persists and is writable on Docker, kept computers and Windows | The store lives at `<data>/agent-runtimes` | None |
| Code | F-16: status service, strategies, update pass | One update path; dsh is already a row of the update source (U-03) | The new install route plugs into that path through one port | None |
| Code | F-17: composition gate, settings default, GraphQL, web gates | Desktop-only gates in four places | One policy owner replaces them | None |
| Code | F-18: command resolvers | Four resolve through `PATH` each start; Claude caches the found path | Shims at a fixed path, first on `PATH`, always present for all five | None |
| Probe | F-19, RT-01…RT-03: `probes/managed-store-probe.sh`, `evidence/managed-store-probe-run1.log` | All five install as uid 1000 into versioned folders in ≈134 s, ≈2.1 GB. Native bins run directly, JS bins with the private Node. dsh answers ACP `initialize` on Node 24.24.0 | Store layout, shim kinds, private Node pin | A full dsh agent run (U-02): validation |
| Probe | F-20, RT-04: `probes/selfupdate.sh`, `evidence/self-update-switches.txt` | Claude `DISABLE_AUTOUPDATER`; Grok `GROK_DISABLE_AUTOUPDATER`; agy `AGY_CLI_DISABLE_AUTO_UPDATE`; Codex notice only; dsh none | Shims set each switch | U-05: confirm agy's name by running it |
| Code | F-09, F-10, F-11 | FU-006 fixed but untested under pwsh. FU-004 mount in both launchers, part of the config hash. FU-009: the launcher has no revision | Launcher changes below | None |

## Intended Change

Every long-lived node that runs the AutoByteus image installs, updates and, when needed, rolls back its own copies of the five harnesses. They go into a store in its data folder, which the server finds first on its `PATH`. The image adds dsh (with its own Node 24) after the system part, so a new node, temporary computers included, has all five without downloading anything. Existing Windows and Docker nodes get dsh and updates from a server update alone. The Mac and Linux desktop and standalone servers stay as they are. Plus the three launcher follow-ups.

## Change Scope (Mandatory)

- **In scope:** UC-001…UC-007 and UC-009…UC-012, with UC-008 and UC-013 preserved.
  - Server: a new `agent-runtime-installs` capability, a port in the update path, the runtime-checks policy, settings defaults, GraphQL.
  - Web: Agent Runtimes page, Update checks card, presentation rules, localization.
  - Image: dsh and its Node after the system part, and a `profile.d` line.
  - Computers: the temporary flag in the environment.
  - Launcher: FU-004, FU-006 test, FU-009.
  - Docs.
- **Derived consumers (Principle 14):**
  - GraphQL `UpdateAutomationSettings.desktopEmbeddedNode` is replaced by `checksAgentRuntimes`. Its web reader `showsAgentRuntimeUpdates` and the generated types change with it.
  - The `AgentRuntime` GraphQL row gains `previousVersion` and `skippedVersion`. Its web reader is the row component.
  - The runtime update source (`runtime-update-source.ts`) reads `listUpdateStates()`, whose `latestVersion` now leaves out a skipped version (decision: keep the source as is; the status service filters).
  - The launcher's config hash text: changed only for new nodes (FU-004).
- **Deliberately left alone:**
  - The image's system part, including today's four harness installs (T-1).
  - The starter and server-package contracts C1–C4.
  - Sign-in of every harness (UC-008).
  - The Mac/Linux desktop's own node and standalone servers (UC-013: same vendor commands, same default).
  - Model Routing and the available-runtimes report (they find harnesses through the same commands).
  - The Extension Manager (only a precedent).
- **Follow-ups:** FU-001 (Windows has no path to a newer image, so a system-level raise would stop its server updates); FU-002 (the four harnesses stay in the image's system part until FU-001 is settled). See `follow-ups.md`.

## Terminology

- **Node installs.** The harness copies a node installs and updates itself, in its store. The opposite is **user installs**: the user installs, and updates run the vendor's own command (today's behavior).
- **Store.** `<data>/agent-runtimes/` on a node with node installs.
- **Image copy.** A harness the image already holds, found on the server's `PATH` as it was before the store was put first: today's four in the system part, and dsh after it.
- **Store copy.** A version the node installed into the store.
- **Active copy.** The copy a harness's shim runs. **Previous copy**: the one active before the last switch. Both are kept.
- **Shim.** `<store>/bin/<command>`, a small script that runs the active copy. Always present for all five commands on a node with node installs.
- **Skipped version.** A version automatic updates leave out: it failed its check, or the owner went back from it. Cleared once a newer version is installed.
- **Private Node.** The Node 24 build the store runs its JS harnesses with and installs npm packages with. Its version and checksums are pinned in the server package.

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Production Path / Lifecycle (Evidence) | Target Production Path / Lifecycle | Spine IDs |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | Image holds four; dsh not installed (F-01) | New image: five image copies (dsh after the system part). The store is prepared at start, with shims to the image copies. A node on an older image installs dsh into the store at start | DS-001, DS-002 |
| UC-002 | Changed | WSL from the release image; vendor update fails as `vncuser` (F-12) | Same as UC-001; store in `/home/autobyteus/data`, writable by `vncuser` | DS-001, DS-002, DS-003 |
| UC-003 | Changed | Computer from the release image; four harnesses | New image's five image copies; no checks, installs or updates on a temporary computer (`AUTOBYTEUS_TEMPORARY_COMPUTER=1`). A kept computer behaves like a Docker node | DS-001 |
| UC-004 | Changed | Desktop node only; automatic off by default; no recovery (F-04, F-17) | The update pass runs on image nodes, automatic on by default. Node update: install the newest into the store, check, switch, check through the shim, roll back on failure | DS-003, DS-005 |
| UC-005 | Changed | Update in the desktop's own window only | The same path as UC-004, from any window bound to a node with node installs; the desktop's own node as today | DS-003 |
| UC-006 | New | No current behavior | "Use previous version" on the row: the shim switches back; the left version is skipped | DS-004 |
| UC-007 | Changed | Per-kind switch, off by default, desktop only | Same switch (`AUTO_UPDATE_AGENT_RUNTIMES`), on by default on image nodes, shown in any window of such a node. Off: no installs, no automatic updates; manual Update still works | DS-002, DS-005 |
| UC-008 | Passing through | Vendor logins in the user's home | Unchanged; every copy reads the same home folders (ASM-001) | — |
| UC-009 | Changed | Image upgrade replaces harnesses; in-place update keeps old ones | The store survives every upgrade (data folder). At start, a newer image copy wins over an older store copy; an older one never replaces a newer one | DS-002 |
| UC-010 | Changed | `<node>-workspace` mounted on every node (F-10) | Mounted only when the volume already exists | DS-006 |
| UC-011 | New | No current behavior | Upgrade, update and status print one line when the published launcher revision is newer | DS-007 |
| UC-012 | Passing through | Fixed (F-09); no pwsh run | A test runs the port selection under pwsh | — |
| UC-013 | Passing through | User installs, vendor commands | Unchanged: user installs, no store, no `PATH` change | DS-003 (user branch) |

## Relevant Supplemental Task Artifacts

| Artifact Path | Purpose | Related IDs | Relationship To This Design | Status |
| --- | --- | --- | --- | --- |
| `probes/managed-store-probe.sh`, `evidence/managed-store-probe-run1.log` | Store feasibility as a normal user | REQ-001, REQ-003, QR-003 | Validates the store layout, shims and private Node | Evidence |
| `probes/selfupdate.sh`, `evidence/self-update-switches.txt` | Vendor self-updaters | REQ-009 | Shim switches | Evidence |

## Task Design Health Assessment (Mandatory)

- Change posture: `Larger Requirement`
- Current design issue found: `No`. The status service is the healthy single owner of the update path; the missing piece is a second way to install.
- Structural triggers:
  - **A second variant of one decision** (how a harness is installed and updated). Response: one port, `AgentRuntimeInstaller`, with two owners: `UserInstalls`, holding today's logic moved out of the status service unchanged, and `AgentRuntimeNodeInstalls`. Not an `if` in the status service.
  - **Node-kind policy scattered in four places** (F-17). Response: one owner, `agent-runtime-node-policy.ts`; the four readers ask it.
  - **New persisted data** (store, state file). Response: Data Contract below. It is rebuilt from the image and the vendors, so no migration.
  - **A process-wide mutation** (`PATH`). Response: one binding at the composition root before anything starts (Principle 13, see Dependency Rules).
- Deliberate deviations: None.
- Root cause classification: `No Design Issue Found` (new capability)
- Refactor needed now: `No`. The vendor-command logic moves into `UserInstalls` as part of the port, which this feature needs anyway.
- Evidence: `agent-runtime-status-service.ts:303-336`, `update-notifications-composition.ts:36`, `update-automation-settings-service.ts:13-80`, `agentRuntimesPresentation.ts:10`, `ownNodeWindow.ts`.
- Design response: as above.
- Refactor rationale: N/A
- Intentional deferrals: FU-002 (the four harnesses stay in the system part), at the cost of ≈1.2 GB of image copies that a store copy can supersede on long-lived nodes.

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

- Contract location: this section. On implementation, `docs/modules/agent_runtimes.md` gets a "Node installs" section, the owner's document.
- Shown to the user: in the design summary to the founder, 2026-12-14; approved with the design.

### C-1 The store layout (`<data>/agent-runtimes/`, `<data>` = `AUTOBYTEUS_DATA_DIR`, `/home/autobyteus/data` in every image)

```text
agent-runtimes/
  state.json                         C-2
  bin/codex  bin/claude  bin/agy  bin/grok  bin/dsh    C-4 shims (always all five)
  node/24.24.0/bin/node …            private Node (official linux-x64/arm64 tarball, SHA-256 pinned)
  codex/0.178.0/install.json         C-3, written last: its presence means the install is complete
  codex/0.178.0/node_modules/…       npm install --prefix <folder> @openai/codex@0.178.0
  claude/2.1.346/…  grok/1.0.112/…  dsh/0.3.0-rc.1/…
  agy/1.5.31/agy                     install.sh --dir <folder>
  .staging/<command>-<random>/       one install in progress; removed at start and after each install
```

Folder names are the commands (`codex`, `claude`, `agy`, `grok`, `dsh`); the catalog (C-5) maps each to its `AgentRuntimeKind`.

### C-2 `state.json`

| Record / Message | Stored Where | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- |
| NodeInstallsState | `<store>/state.json`, written atomically (temp file + rename) | `schemaVersion` | `1` | `AgentRuntimeNodeInstalls` | same |
|  |  | `runtimes.<command>.active` | `{ "source": "image" \| "store", "version": "x.y.z[-pre]" }`, or absent when no copy exists | same | same |
|  |  | `runtimes.<command>.previous` | Same shape, or absent | same | same |
|  |  | `runtimes.<command>.skipped` | `{ "version", "reason": "failedCheck" \| "wentBack" }`, or absent | same | same, and the status row through the port |

Example after an update, a failed one and a manual return:

```json
{
  "schemaVersion": 1,
  "runtimes": {
    "codex":  { "active": { "source": "store", "version": "0.178.0" }, "previous": { "source": "image", "version": "0.177.4" } },
    "claude": { "active": { "source": "image", "version": "2.1.346" }, "skipped": { "version": "2.1.350", "reason": "failedCheck" } },
    "dsh":    { "active": { "source": "store", "version": "0.2.2-rc.4" }, "previous": { "source": "store", "version": "0.3.0-rc.1" },
                "skipped": { "version": "0.3.0-rc.1", "reason": "wentBack" } }
  }
}
```

### C-3 `install.json` (per store version)

`{ "version": "0.178.0", "entry": "node_modules/@openai/codex/bin/codex.js", "runner": "node", "nodeVersion": "24.24.0" }`. For a native bin it is `"runner": "native"` and has no `nodeVersion` (Claude `node_modules/@anthropic-ai/claude-code/bin/claude.exe`, Grok `node_modules/@xai-official/grok/bin/grok-native`, agy `agy`). The entry path is relative to the version folder.

### C-4 Shim (`<store>/bin/<command>`, mode 0755, written atomically)

```sh
#!/bin/sh
# AutoByteus node installs: codex 0.178.0 (store). Rewritten by the node; do not edit.
exec '/home/autobyteus/data/agent-runtimes/node/24.24.0/bin/node' '/home/autobyteus/data/agent-runtimes/codex/0.178.0/node_modules/@openai/codex/bin/codex.js' "$@"
```

- **Image copy:** `exec '/usr/bin/claude' "$@"`, the absolute path found on the start `PATH`.
- **Self-update switches** (from the catalog) are exported before `exec`: Claude `DISABLE_AUTOUPDATER=1`, Grok `GROK_DISABLE_AUTOUPDATER=1`, agy `AGY_CLI_DISABLE_AUTO_UPDATE=1` (U-05).
- **No copy:** the shim prints `<command> is not installed on this node yet.` to stderr and exits 127. So the path is stable, and a version read reads "not installed".

### C-5 The catalog (code, `agent-runtime-install-catalog.ts`)

Per command: its `AgentRuntimeKind`; its source; its runner; its self-update switch.

- **Sources:**
  - `npm` package `@openai/codex`, `@anthropic-ai/claude-code`, `@xai-official/grok`, `@deepseek-ai/dsh`. The newest version comes from `https://registry.npmjs.org/<package>/latest`.
  - The `agy` installer `https://antigravity.google/cli/install.sh`. The newest version comes from the agy manifest the strategy already reads.
- **Runners:** `node` for codex and dsh; `native` for claude, grok and agy.

### C-6 The private Node pin (code)

`{ version: "24.24.0", sha256: { "linux-x64": "…", "linux-arm64": "…" } }`, from nodejs.org's `SHASUMS256.txt` at implementation time. The tarball comes from `https://nodejs.org/dist/v24.24.0/`.

### C-7 GraphQL

- `AgentRuntime` gains `previousVersion: String` and `skippedVersion: AgentRuntimeSkippedVersion { version: String!, reason: FAILED_CHECK | WENT_BACK }`. Both are null on user installs.
- `AgentRuntimeOperationKind` gains `INSTALL` and `USE_PREVIOUS`.
- New query `agentRuntimeInstallMode: AgentRuntimeInstallMode!` (`USER` | `NODE`).
- New mutation `useAgentRuntimePreviousVersion(runtimeKind: String!): Boolean`. Refusals: `AGENT_RUNTIME_AGENTS_RUNNING`, `AGENT_RUNTIME_BUSY`, and the new `AGENT_RUNTIME_NO_PREVIOUS_VERSION`.
- `UpdateAutomationSettings.desktopEmbeddedNode` is replaced by `checksAgentRuntimes: Boolean!`.

### C-8 Environment and settings

- `AUTOBYTEUS_TEMPORARY_COMPUTER=1` is set by the host for a temporary computer's node only, so a kept computer's environment is unchanged and it is not rebuilt.
- `AUTO_UPDATE_AGENT_RUNTIMES`: absent means on where the node installs its harnesses, off elsewhere, as today.

### C-9 `scripts/public/docker/launcher-revision.json`

`{ "revision": 1, "filesSha256": "<sha256 of the launcher entry scripts and modules>" }`. Both entry scripts carry `AUTOBYTEUS_DOCKER_LAUNCHER_REVISION=1`.

### Identities, invariants and lifecycle

- A store version is identified by (command, version). It is complete if and only if its `install.json` exists.
- `active` and `previous` refer to a complete store version or to the image copy (by version), never to anything else.
- Invariants:
  - Every shim's target equals the `state.json` `active` of its command.
  - Store folders other than `active` and `previous` are removed (pruning).
  - A skipped version is never installed automatically.
  - A switch never happens while that harness's agents run.
- Lifecycle per command: `none → active(image)` at the first start on an image that has it, or `none → active(store:N)` after installing a missing harness. Then `active(X) → active(store:N), previous X` on update, and `→ back` on rollback or "Use previous version". At start, `active(store:v) → active(image:w), previous store:v` when the image copy is newer (w > v, w not skipped).

### Data Contract Validation

| UC ID | Flow Step (Refusals Included) | Reads | Writes | Served By The Contract? |
| --- | --- | --- | --- | --- |
| UC-001 | First start, new image | image copies on the start `PATH`, no state | state `active(image)` ×5, shims | Yes |
| UC-001 | First start, older image (no dsh) | same | dsh store install → `active(store)` | Yes |
| UC-001 | Install fails (network) | — | no state change; shim stays "not installed"; row shows the failed install | Yes (`operation INSTALL failed`) |
| UC-002 | As UC-001 as `vncuser` | store under `/home/autobyteus/data` | same | Yes (F-15, RT-01 as uid 1000) |
| UC-003 | Temporary computer | image copies | shims to image copies; no installs | Yes (C-8) |
| UC-004 | Update to N | newest (C-5), state, agents running | staging → version folder → `install.json` → shim → state | Yes |
| UC-004 | Agents running | count | nothing | Yes (existing refusal) |
| UC-004 | N fails the pre-switch check | `<entry> --version` | folder removed; `skipped(N, failedCheck)` | Yes |
| UC-004 | N fails through the shim | status read | shim and state back to previous; `skipped(N, failedCheck)` | Yes |
| UC-005 | Manual Update | same as UC-004 | same | Yes |
| UC-006 | Use previous | state `previous` | swap active and previous; `skipped(left, wentBack)` | Yes |
| UC-006 | No previous | state | refusal | Yes (C-7) |
| UC-007 | Switch off | setting | nothing installed or updated | Yes (C-8) |
| UC-009 | Image upgrade, newer image copy | state, image version | active → image, previous → old store | Yes |
| UC-009 | Image upgrade, older image copy | same | unchanged (no downgrade) | Yes |
| UC-010 | New node / existing node | `docker volume inspect` | mount or not | Yes (C-9 n/a) |
| UC-011 | Upgrade, update, status | published `launcher-revision.json` | one line | Yes (C-9) |

- Checks run against real dependencies: RT-01…RT-04 in throwaway containers (`evidence/`). The store layout, both runner kinds, the private Node and the agy installer `--dir` were all exercised as uid 1000.
- Contract changes the validation caused: native runner for Claude and Grok (RT-02); self-update switches in the shim (RT-04).

## Persisted Data / State Transition Decision (Mandatory When Persisted Data May Be Affected)

- Stored subject: the store (programs, ≈2.1 GB for five copies, up to ≈4 GB with previous copies kept) and `state.json` (well under 1 KB). The `AUTO_UPDATE_AGENT_RUNTIMES` setting key is unchanged.
- Code-model change: new data. No existing stored data changes shape.
- Normal reader and writer: `AgentRuntimeNodeInstalls` only.
- Required semantics: the invariants above. A missing or unreadable `state.json` reads as "no state": active becomes the image copies, and any store versions not referenced are pruned.
- Constraints: no credentials in the store. Harness logins stay in the user's home folders, which the store never reads or writes. Re-downloading is acceptable (requirements: Data Continuity).
- Decision: `Discard or Rebuild`
- Rationale: the authoritative sources are the image and the vendors. A lost store is rebuilt by installing again. The only loss is a skipped-version note.
- Supports: REQ-007 (survives in the data folder), AC-008.

## Data-Flow Spine Inventory

| Spine ID | Scope | Use Case(s) | Attached At | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary End-to-End | UC-001, UC-002, UC-003 | - | Server start | Shims ready, `PATH` bound, before any harness can start | `AgentRuntimeNodeInstalls` (via `prepareAgentRuntimeNodeInstalls`) | Everything AutoByteus starts finds the node's copies |
| DS-002 | Bounded Local | UC-001, UC-009, UC-007 | DS-001 at `AgentRuntimeNodeInstalls` | After start, in the background | State reconciled with the image; missing harnesses installed; pruned | `AgentRuntimeNodeInstalls` | Image upgrades, old images without dsh |
| DS-003 | Primary End-to-End | UC-004, UC-005, UC-002, UC-013 | - | Update (page, notification or automatic pass) | Row `updated` or `failed` | `AgentRuntimeStatusService` | The one update path, now with two installers |
| DS-004 | Primary End-to-End | UC-006 | - | "Use previous version" | Previous copy active | `AgentRuntimeStatusService` → `AgentRuntimeNodeInstalls` | Recovery a check cannot catch |
| DS-005 | Return-Event | UC-004, UC-007 | DS-003 at `UpdatePass` | Background pass | Notification record (auto updated, waiting, failed) | `UpdatePass` | Existing; now runs on image nodes |
| DS-006 | Primary End-to-End | UC-010 | - | `new-container` | Container args | launcher `container-config` | FU-004 |
| DS-007 | Primary End-to-End | UC-011 | - | `upgrade`, `update`, `status` | One printed line or nothing | launcher `core` | FU-009 |

**Area:**

- Server:
  - `src/runtime-management/agent-runtimes/` (status service, strategy interface, types, process operation, new port and `UserInstalls`).
  - New `src/runtime-management/agent-runtime-installs/`.
  - `src/compositions/agent-runtime-status-composition.ts`, `update-notifications-composition.ts`, `build-studio-server.ts`.
  - `src/update-notifications/services/update-automation-settings-service.ts`, `src/update-notifications/domain/settings.ts`.
  - `src/api/graphql/types/agent-runtimes.ts`, `update-notifications.ts`.
  - `src/config/desktop-embedded-node.ts`.
  - `src/computers/computer-container-spec.ts`.
- Web: `components/settings/agent-runtimes/*`, `utils/ownNodeWindow.ts`, the Update checks card, `graphql/*`, `types/*`, localization.
- Image: `docker/Dockerfile.monorepo`, the docker README, `scripts/tests/server_docker_cli_smoke.py`.
- Launcher: `scripts/public/docker/**`, `scripts/tests/test_public_docker_launcher_*`.

## Primary Execution Spine(s)

- **DS-001:** `buildStudioServer → prepareAgentRuntimeNodeInstalls(policy, dataDir) → AgentRuntimeNodeInstalls.open() [sync: read state, find image copies on the start PATH, write the five shims] → process.env.PATH = <store>/bin + start PATH → (later compositions) → strategies resolve commands → shims`
- **DS-003:**
  - Shared start: `Agent Runtimes page / UpdatePass → AgentRuntimeStatusService.startUpdate | runUpdate → refusals (not installed, busy, agents running) → installer.startUpdate(strategy, executable, newest)`. Then one of two branches:
  - User installs: `→ UserInstalls → RuntimeProcessOperation(vendor argv) → status service reads the version → updated | failed`
  - Node installs: `→ AgentRuntimeNodeInstalls.startUpdate → [ensure private Node] → RuntimePackageInstall (npm --prefix staging | agy install.sh --dir staging) → rename to <command>/<N> → <entry> --version == N → write install.json → switch (shim, state: previous = old active) → operation finished → status service reads the version through the shim → == N: updated, prune | else: installer.revertFailedSwitch(N) → failed`
- **DS-004:** `page → GraphQL useAgentRuntimePreviousVersion → AgentRuntimeStatusService.startUsePrevious → refusals (busy, agents running, no previous) → AgentRuntimeNodeInstalls.usePrevious(command) → swap active and previous, skipped = left (wentBack), shim, state → status service re-checks the row`
- **DS-006:** `new-container → container-config: volume <node>-workspace exists? → mount and config-hash line | neither`
- **DS-007:** `upgrade | update | status → launcher_revision_notice (3 s fetch of <source base>/launcher-revision.json) → revision > own → one line with the reinstall command | nothing`

## Return Or Event Spine(s) (If Applicable)

- DS-005 (existing), at `UpdatePass`: `UpdatePass.update → runtimes.runUpdate → result → toReport (AUTO_UPDATED | AUTO_FAILED with reason | AUTO_WAITING) → UpdateNotificationService.reconcile → change hub → web`. A rolled-back update returns `failed` with the reason `"<N> did not start; <previous> is in use again."`.

## Bounded Local / Internal Spines (If Applicable)

- **DS-002, attached at DS-001 at `AgentRuntimeNodeInstalls`**, after start, in the background, one command at a time:
  - Chain: `read image copy version (--version) → no state: active = image if present → active store:v and image w > v and w not skipped: switch to image (previous = store:v) → active store folder incomplete: switch to previous or image → no copy and installs allowed: install newest (DS-003's node branch without the post-read; the status service is told) → prune → remove .staging`.
  - Each command's steps run in that command's queue, the same queue as updates (C-5 per-command serialization).
  - Why it matters: it carries UC-009's no-downgrade rule, and existing nodes get dsh without a new image.

## Spine Narratives (Mandatory)

| Spine ID | Short Narrative | Main Domain Subject Nodes | Governing Owner | Key Off-Spine Concerns |
| --- | --- | --- | --- | --- |
| DS-001 | At the very start of the server on an image node, the store writes a shim for each of the five commands from its state (or to the image copies), then puts its `bin` first on the server's `PATH`. Every harness AutoByteus starts afterwards, and every shell an agent opens, runs the active copy. No version is read here; it is file work only, so the start is not delayed | policy, store, shims | `AgentRuntimeNodeInstalls` | atomic file writes, finding commands on a `PATH` |
| DS-002 | In the background, the node compares each active copy with the image's copy (a newer image wins, an older one never does), installs any harness that has no copy when installs are allowed, and removes leftovers | state, image copy, store copy | `AgentRuntimeNodeInstalls` | private Node, package install, prune |
| DS-003 | An update starts where it does today and is refused for the same reasons. On a node with node installs, the newest version is installed into its own folder beside the active one, checked by running it, and switched to at once. The status service then reads the version through the shim, as AutoByteus will run it; if that fails, the previous copy is switched back and the version is skipped | row, store version, shim | `AgentRuntimeStatusService` | process output for the progress line, notification records |
| DS-004 | The owner goes back: the store swaps active and previous and skips the version he left until a newer one appears | row, state | `AgentRuntimeStatusService` | — |
| DS-006 | A new Docker node gets no `<node>-workspace`; a node whose volume exists keeps it, with the same config hash | volume, config text | launcher | — |
| DS-007 | The launcher reads one small published file and prints one line if it is older | revision | launcher | — |

## Spine Actors / Main-Line Nodes

`AgentRuntimeNodePolicy` (functions), `AgentRuntimeNodeInstalls`, `AgentRuntimeStatusService`, `AgentRuntimeInstaller` (`UserInstalls` / `AgentRuntimeNodeInstalls`), `RuntimePackageInstall`, `UpdatePass`; launcher `container-config` and `core`.

## Ownership Map

```text
AgentRuntimeNodePolicy (src/runtime-management/agent-runtime-installs/agent-runtime-node-policy.ts; planned)
- Decides: install mode (node iff /opt/autobyteus/system-level exists); whether this node checks runtimes (desktop's own node, or node installs and not a temporary computer); whether installs and automatic updates default on (node installs and not temporary)
- Holds or writes: nothing (reads the marker file and two environment settings once)
- Creates / Starts / Publishes: none
- Used by: DS-001 (whether to prepare), update-notifications composition (DS-005 gate), settings default (UC-007), GraphQL install mode
- Does not own: the embedded-node fact (src/config/desktop-embedded-node.ts, kept), the setting values (UpdateAutomationSettingsService)

AgentRuntimeNodeInstalls (src/runtime-management/agent-runtime-installs/agent-runtime-node-installs.ts; planned; implements AgentRuntimeInstaller)
- Decides: active, previous and skipped per command; newest acceptable version (source newest unless skipped); when a newer image copy takes over; what to prune
- Holds or writes: <store>/ (C-1…C-4), via its file helpers; one queue per command
- Creates: version folders, shims, state.json
- Starts: package installs (RuntimePackageInstall), the private Node install, `--version` checks
- Publishes to: the status service through `onCopiesChanged` (a background install or switch changes a row)
- Used by: DS-001, DS-002, DS-003 node branch, DS-004
- Does not own: refusals and row state (status service), automatic-update scheduling (UpdatePass), the setting (UpdateAutomationSettingsService), command names (strategies and resolvers)

UserInstalls (src/runtime-management/agent-runtimes/user-installs.ts; planned; implements AgentRuntimeInstaller)
- Decides: nothing new; today's behavior moved out of the status service: the newest version from strategy.readLatestVersion, the update as RuntimeProcessOperation(strategy.updateArgv(executable))
- Used by: DS-003 user branch (UC-013, Mac/Linux desktop)
- Does not own: refusals, row state

AgentRuntimeStatusService (src/runtime-management/agent-runtimes/agent-runtime-status-service.ts; existing, modified)
- Now: owns rows, refusals, the vendor update process (beginUpdate:303-336), latest-version reads (check:262-285 via strategy.readLatestVersion)
- After: same rows and refusals; the update and the newest version go through its injected installer; adds startUsePrevious; rows carry previousVersion, skippedVersion and the INSTALL / USE_PREVIOUS operations; after a node update it reads the version through the shim and asks the installer to revert on mismatch
- Does not own: where copies live or how they are installed (installer)

UpdateAutomationSettingsService (existing, modified)
- Now: isAutomatic absent → off; settings expose desktopEmbeddedNode
- After: absent → AgentRuntimeNodePolicy.installsByDefault() for AGENT_RUNTIME; exposes checksAgentRuntimes from the policy

update-notifications-composition (existing, modified)
- Now: runtimes only when isDesktopEmbeddedNode()
- After: runtimes when checksAgentRuntimes()

agent-runtime-status-composition (existing, modified)
- After: builds the installer (UserInstalls or the prepared AgentRuntimeNodeInstalls) and passes it to the status service; binds installs' automatic flag to the setting

RuntimePackageInstall (src/runtime-management/agent-runtime-installs/runtime-package-install.ts; planned)
- Decides: the exact install command per source kind (npm --prefix with the private Node's npm; agy install.sh --dir), its environment (npm cache in the store, GROK_HOME in staging)
- Starts: one RuntimeProcessOperation (reused) per install
- Does not own: folder naming, switching (store owner)

Web presentation (agentRuntimesPresentation.ts, ownNodeWindow.ts; existing, modified)
- After: canUpdateHere(access, installMode) = own or NODE; offersUsePrevious(row); showsAgentRuntimeUpdates(window, settings, installMode) = checksAgentRuntimes and (own window or NODE)

Computers environment (computer-container-spec.ts environmentOf; existing, modified)
- After: adds AUTOBYTEUS_TEMPORARY_COMPUTER=1 for a run's (temporary) computer node only

Launcher container-config (bash and PowerShell; existing, modified): workspace mount only when the volume exists
Launcher core (bash and PowerShell; existing, modified): launcher revision notice
```

## Thin Entry Facades / Public Wrappers (If Applicable)

| Facade / Entry Wrapper | Governing Owner Behind It | Why It Exists | Must Not Secretly Own |
| --- | --- | --- | --- |
| `prepareAgentRuntimeNodeInstalls()` | `AgentRuntimeNodeInstalls` | The one call at the top of `buildStudioServer`: policy check, open, bind `PATH`; returns the installs or null | Any install decision |
| GraphQL `useAgentRuntimePreviousVersion` | `AgentRuntimeStatusService.startUsePrevious` | API | Refusals |

## Off-Spine Concerns Around The Spine

| Off-Spine Concern | Related Spine ID(s) | Serves Which Owner | Responsibility | Why It Exists | Risk If Misplaced On Main Line |
| --- | --- | --- | --- | --- | --- |
| Atomic file write (temp + rename) | DS-001…DS-004 | `AgentRuntimeNodeInstalls` | state and shim writes | A crash never leaves half a shim | A broken shim stops every agent of that harness |
| Command lookup on a given `PATH` | DS-001, DS-002 | same | Find image copies on the start `PATH` (excluding the store's `bin`) | Image copy paths | Finding a shim as an image copy loops |
| Private Node install | DS-002, DS-003 | same | Download, SHA-256 check against the pin, extract into `node/<v>` | JS harnesses and npm | — |
| Newest-version fetch | DS-003 | same | Registry `latest` and agy manifest via `fetchRuntimeSource` | No process for a read | — |
| Progress line | DS-003 | status service | `RuntimeProcessOperation.latestLine()` of the install process | Page shows the step | — |

## Existing Capability / Subsystem Reuse Check

| Need / Item | Search Terms | Places Searched | Existing Holder(s) Found (`path:line`) | Decision | If New, Why Existing Holders Are Not Right |
| --- | --- | --- | --- | --- | --- |
| Run an install process with progress, time-out, cancel | process, spawn, operation | `runtime-management/agent-runtimes` | `runtime-process-operation.ts:24-88` | Reuse | — |
| Fetch a version source over HTTPS | fetch, source | same | `runtime-source-fetch.ts` | Reuse | — |
| Version compare | compare, semver | same | `runtime-version.ts` (`compareRuntimeVersions`, `extractRuntimeVersion`, `readRuntimeVersion`) | Reuse | — |
| agy manifest URL | manifest | `antigravity-agent-runtime-strategy.ts:15-24` | `antigravityManifestUrl` | Reuse | — |
| dsh package name | npm package | `deepseek-harness-identity.ts` | `DEEPSEEK_HARNESS_NPM_PACKAGE` | Reuse | — |
| Node-kind facts | embedded, image, system level | `src/config`, `docker/starter` | `desktop-embedded-node.ts`; starter's `system-facts.mjs` (starter-side, not in the server) | Extend: the policy reads the same marker path | The starter is outside the server package's source tree |
| Installing programs into a node's folder | install, extension | `extensions` | Extension Manager | Not reused | Signed AutoByteus extensions with their own contract; harnesses come from vendors |
| Atomic JSON write | writeFile rename, atomic | `src/**` | (implementation searches; reuse a helper if one exists) | Reuse if found | — |
| Settings default | isAutomatic | `update-automation-settings-service.ts` | same | Extend | — |

## Main Domain Subject Naming Check

| Node / Subject | Current / Proposed Name | Name Is Natural And Self-Descriptive? | Same Meaning Everywhere? | Naming Drift Risk | Corrective Action |
| --- | --- | --- | --- | --- | --- |
| The capability | "node installs" / `agent-runtime-installs` | Yes | Yes (code says agent runtime; user text says harness where the page already does) | Medium (harness vs agent runtime) | Docs define both words once |
| Opposite | "user installs" / `UserInstalls` | Yes | Yes | Low | — |
| Port | `AgentRuntimeInstaller` | Yes | Yes | Low | — |
| Setting field | `checksAgentRuntimes` (replaces `desktopEmbeddedNode`) | Yes | Yes | Low; the old name would lie | Replace, do not alias |

## Ownership Overlap Check (Mandatory)

### Pass 1

| Pass | Item | Owners | Verdict | Owner Chosen | What Changes |
| --- | --- | --- | --- | --- | --- |
| 1 | "Does this node check and update runtimes?" | `update-notifications-composition.ts:36`, `update-automation-settings-service.ts` (`desktopEmbeddedNode`), web `ownNodeWindow.ts` | One owner | `AgentRuntimeNodePolicy` | The composition and settings ask the policy; the web reads `checksAgentRuntimes` |
| 1 | Newest version of a harness | strategies' `readLatestVersion`; node installs' registry fetch | Separate owners | Node installs needs the version it can install (npm `latest`), which can differ from the GitHub tag or Claude channel; the installer port chooses one per mode | — |
| 1 | "Update refused while agents run" | status service | One owner | status service | The installer never checks agents |
| 1 | Skipped version | state (store); update source | One owner | `AgentRuntimeNodeInstalls`; the status service filters `latestVersion` through `installer.newestAcceptable` | — |
| 1 | Where a harness is found | resolvers (F-18); the store's shims | One owner each | Resolvers decide the command name; the store decides what the name runs | No resolver changes |

### Pass 2

| Pass | Item | Owners | Verdict | Owner Chosen | What Changes |
| --- | --- | --- | --- | --- | --- |
| 2 | Install in progress (row busy) | status service row `operation`; store per-command queue | Separate owners | The row shows and refuses; the queue serializes background work (DS-002) that has no row operation. The store tells the status service when a background install starts and ends (`onCopiesChanged`), and the row shows `INSTALL running` | — |

Nothing new in pass 2.

## Ownership Boundaries

- The status service is the only entry for update, use-previous and row state. Nothing calls `AgentRuntimeNodeInstalls.startUpdate` or `usePrevious` directly, except DS-002's own installs of missing harnesses.
- `AgentRuntimeNodeInstalls` is the only writer of `<store>/`. Nobody else reads `state.json`; the web gets the facts through GraphQL.
- The policy is the only reader of the image marker and `AUTOBYTEUS_TEMPORARY_COMPUTER`.

## Boundary Encapsulation Map

| Authoritative Boundary | Internal Owned Mechanism(s) It Encapsulates | Upstream Callers That Must Use The Boundary | Forbidden Bypass Shape | If Boundary API Is Too Thin, Fix By |
| --- | --- | --- | --- | --- |
| `AgentRuntimeStatusService` | the installer, refusals, rows | GraphQL, UpdatePass, available-runtimes (reads only) | GraphQL or UpdatePass calling the installer | Add a status-service method |
| `AgentRuntimeNodeInstalls` | state file, shims, folders, package installs, private Node | status service (port), `prepareAgentRuntimeNodeInstalls` | Reading or writing `<store>` elsewhere; strategies pointing at store paths | Add a port method |
| `AgentRuntimeNodePolicy` | marker file, env | compositions, settings service, GraphQL | `existsSync('/opt/autobyteus/system-level')` elsewhere | — |

## Dependency Rules

| From (Owner: Path Or Module) | To (Owner: Path Or Module) | Used By | Allowed / Forbidden |
| --- | --- | --- | --- |
| `agent-runtimes/agent-runtime-status-service.ts` | `agent-runtimes/agent-runtime-installer.ts` (port, types only) | DS-003, DS-004 | Allowed |
| `agent-runtimes/user-installs.ts` | `agent-runtime-strategy.ts`, `runtime-process-operation.ts` | DS-003 user | Allowed |
| `agent-runtime-installs/*` | `agent-runtimes/agent-runtime-installer.ts`, `runtime-process-operation.ts`, `runtime-version.ts`, `runtime-source-fetch.ts`, `agent-runtime-types.ts`, `antigravity-agent-runtime-strategy.ts` (`antigravityManifestUrl`), `deepseek-harness-identity.ts` | DS-001…DS-004 | Allowed |
| `agent-runtimes/*` | `agent-runtime-installs/*` | — | Forbidden (back edge; the status service knows only the port) |
| `compositions/agent-runtime-status-composition.ts` | both installers, policy, settings service | wiring | Allowed |
| `compositions/build-studio-server.ts` | `prepareAgentRuntimeNodeInstalls` | DS-001 | Allowed |
| `update-notifications/services/update-automation-settings-service.ts` | `agent-runtime-installs/agent-runtime-node-policy.ts` | UC-007 default, `checksAgentRuntimes` | Allowed |
| `agent-runtime-installs/*` | `update-notifications/*` | — | Forbidden (the automatic flag arrives as a function from the composition) |
| strategies / resolvers | `agent-runtime-installs/*` | — | Forbidden (they keep resolving by command name) |
| web components | GraphQL only | — | Allowed |

Contracts shared at runtime: the shim path and `PATH` order, owned by `AgentRuntimeNodeInstalls` and read by every command resolver through `PATH`.

Collaborators and process-wide bindings (Principle 13):

- The installer is passed to the status service's constructor from the composition.
- `AgentRuntimeNodeInstalls` receives `isAutomatic: () => boolean` and `onCopiesChanged` from the composition. `onCopiesChanged` is set after the status service exists: a background install that finishes before then only writes files, and the first check reads them, so nothing is lost and nothing fails silently.
- `process.env.PATH` is changed once, by `prepareAgentRuntimeNodeInstalls`, as the first step of `buildStudioServer`. Nothing has started a harness before it. It is set and never undone, so it hides no loop.
- The policy caches its facts once per process, like `isDesktopEmbeddedNode`.

## Interface Boundary Mapping

| Interface / API / Query / Command / Method | Subject Owned | Responsibility | Accepted Identity Shape(s) | Notes |
| --- | --- | --- | --- | --- |
| `AgentRuntimeInstaller.mode` | node or user installs | `"user" \| "node"` | — | |
| `readNewestVersion(strategy, executable)` | newest installable version | User: `strategy.readLatestVersion`. Node: registry or manifest, minus skipped (returns the installed version when only a skipped one is newer) | runtime kind via strategy | Second implementation is real (different source) |
| `startUpdate(strategy, executable, toVersion)` | one install | Returns `{ operation: RuntimeProcessOperation-like, command label }` | runtime kind | |
| `revertFailedSwitch(kind, version)` | node only | Switch back to previous, skip version | runtime kind + version | User: not called |
| `usePrevious(kind)` | node only | Swap, skip left | runtime kind | User: throws NO_PREVIOUS |
| `copiesOf(kind)` | node only | `{ previousVersion, skipped }` for the row | runtime kind | User: nulls |
| `installMissing(kind)` | node only | Start an install for a kind without copy when allowed, or null | runtime kind | Called by DS-002 and `checkInBackground` of a not-installed row |
| `AgentRuntimeStatusService.startUsePrevious(kind)` | row | refusals + installer | runtime kind | New |
| GraphQL C-7 | — | — | `runtimeKind: String!` | Same identity as existing mutations |

The port adds a real second implementation: a different source, folder, check and rollback. It is not forwarding.

## Interface Boundary Check

| Interface | Responsibility Is Singular? | Identity Shape Is Explicit? | Ambiguous Selector Risk | Corrective Action |
| --- | --- | --- | --- | --- |
| `AgentRuntimeInstaller` | Yes (installing and choosing copies) | Yes (runtime kind) | Low | — |
| `useAgentRuntimePreviousVersion` | Yes | Yes | Low | — |
| `agentRuntimeInstallMode` | Yes | N/A (node fact) | Low | — |

## Subsystem / Capability-Area Allocation

| Subsystem / Capability Area | Owns Which Concerns | Related Spine ID(s) | Governing Owner(s) Served | Decision | Notes |
| --- | --- | --- | --- | --- | --- |
| `runtime-management/agent-runtimes` | rows, refusals, port, user installs | DS-003, DS-004 | status service | Extend | |
| `runtime-management/agent-runtime-installs` | node installs, policy | DS-001, DS-002 | `AgentRuntimeNodeInstalls` | Create New | A distinct capability with its own persisted data |
| `update-notifications` | gate, default | DS-005 | UpdatePass, settings | Extend | |
| `computers` | temporary flag | UC-003 | environmentOf | Extend | |
| Docker image | image copies | UC-001…UC-003 | Dockerfile | Extend (after the marker) | |
| Launcher | FU-004, FU-009, FU-006 test | DS-006, DS-007 | container-config, core | Extend | |
| Web settings | page, card | UC-005…UC-007 | presentation | Extend | |

## Draft File Responsibility Mapping

See the final mapping. The draft split `agent-runtime-node-installs.ts` into store and decision files. The final keeps the decisions in one owner and moves the file mechanics into helpers.

## Reusable Owned Structures Check

| Repeated Structure / Logic | Candidate Shared File | Owning Subsystem | Why Shared | Redundant Attributes Removed? | Overlapping Representations Removed? | Must Not Become |
| --- | --- | --- | --- | --- | --- | --- |
| Copy reference `{ source, version }` | `node-installs-state.ts` (type + codec) | agent-runtime-installs | state, decisions, port answers | Yes | Yes (one shape for active and previous) | A path holder: paths derive from the layout |
| Command catalog | `agent-runtime-install-catalog.ts` | agent-runtime-installs | install, shim, newest source | Yes | Yes | A second command resolver |

## Shared Structure Tightness Check

| Shared Structure / Type / Schema | One Clear Meaning Per Field? | Redundant Attributes Removed? | Parallel / Overlapping Representation Risk | Corrective Action |
| --- | --- | --- | --- | --- |
| `state.json` | Yes | Yes (no paths, no timestamps) | Low | — |
| `install.json` | Yes | Yes | Low | — |
| GraphQL row additions | Yes | Yes | Low | — |

## Final File Responsibility Mapping

| File | Owning Subsystem / Capability Area | Owner / Boundary | Concrete Concern | Why This Is One File | Reuses Shared Structure? |
| --- | --- | --- | --- | --- | --- |
| `agent-runtime-installs/agent-runtime-node-policy.ts` | installs | policy | install mode, checks, defaults | One fact set | — |
| `agent-runtime-installs/agent-runtime-node-installs.ts` | installs | `AgentRuntimeNodeInstalls` | decisions, queues, port implementation, reconcile | One owner of the store's decisions | state, catalog |
| `agent-runtime-installs/prepare-agent-runtime-node-installs.ts` | installs | facade | open + bind `PATH` | Start-time entry | — |
| `agent-runtime-installs/node-installs-state.ts` | installs | helper | state types, codec, atomic write | The persisted shape | — |
| `agent-runtime-installs/node-installs-layout.ts` | installs | helper | paths of C-1, `install.json`, staging, prune listing | The layout | — |
| `agent-runtime-installs/runtime-shim.ts` | installs | helper | shim text, atomic write, `PATH` lookup excluding the store | The shim | catalog |
| `agent-runtime-installs/agent-runtime-install-catalog.ts` | installs | data | per-command source, runner, switch | One table | — |
| `agent-runtime-installs/private-node.ts` | installs | helper | pin, download, verify, extract | One concern | — |
| `agent-runtime-installs/runtime-package-install.ts` | installs | helper | install commands per source kind | One concern | `RuntimeProcessOperation` |
| `agent-runtimes/agent-runtime-installer.ts` | agent-runtimes | port | interface + result types | Port | — |
| `agent-runtimes/user-installs.ts` | agent-runtimes | `UserInstalls` | vendor commands | Moved logic | strategy |

## Applied Patterns (If Any)

- Port with two implementations (`AgentRuntimeInstaller`).
- Atomic switch by rename (shim, state).
- Versioned folders with a current pointer (the shim) and one kept previous, as the starter does for server packages (`docker/README.md:557-569`). That is a precedent only; no code is shared.

## Target Subsystem / Folder / File Mapping

| Path | Kind | Change | Owner / Boundary | Responsibility | Why It Belongs Here | Must Not Contain | Replaced By |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `autobyteus-server-ts/src/runtime-management/agent-runtime-installs/` | Folder | Add | node installs | files above | New capability | Strategies, row state | |
| `…/agent-runtimes/agent-runtime-installer.ts` | File | Add | port | | Beside its user | Node-install details | |
| `…/agent-runtimes/user-installs.ts` | File | Add | `UserInstalls` | vendor update + newest | Today's logic, moved | Refusals | |
| `…/agent-runtimes/agent-runtime-status-service.ts` | File | Modify | status service | installer instead of argv; `startUsePrevious`; row additions; post-switch check | | Store paths | |
| `…/agent-runtimes/agent-runtime-types.ts` | File | Modify | types | operations `install`, `usePrevious`; row `previousVersion`, `skippedVersion` | | | |
| `…/agent-runtimes/agent-runtime-strategy.ts` | File | Keep | | `updateArgv`, `readLatestVersion` stay (user installs use them) | | | |
| `…/agent-runtimes/strategies/*.ts` | File | Keep | | unchanged | | | |
| `…/agent-runtimes/runtime-process-operation.ts`, `runtime-version.ts`, `runtime-source-fetch.ts` | File | Keep | | reused | | | |
| `src/compositions/agent-runtime-status-composition.ts` | File | Modify | wiring | choose installer | | | |
| `src/compositions/build-studio-server.ts` | File | Modify | wiring | `prepareAgentRuntimeNodeInstalls` first; pass installs to the composition | | | |
| `src/compositions/update-notifications-composition.ts` | File | Modify | gate | policy `checksAgentRuntimes()` | | | `isDesktopEmbeddedNode()` gate |
| `src/update-notifications/services/update-automation-settings-service.ts` | File | Modify | settings | default from policy; `checksAgentRuntimes` | | | `desktopEmbeddedNode` field |
| `src/update-notifications/domain/settings.ts` | File | Modify | docs comment | "absent = the node's default" | | | |
| `src/update-notifications/services/update-pass.ts` | File | Keep | | unchanged (a rollback is a `failed` result) | | | |
| `src/update-notifications/services/runtime-update-source.ts` | File | Keep | | unchanged | | | |
| `src/api/graphql/types/agent-runtimes.ts` | File | Modify | API | C-7 | | | |
| `src/api/graphql/types/update-notifications.ts` | File | Modify | API | `checksAgentRuntimes` | | | `desktopEmbeddedNode` |
| `src/config/desktop-embedded-node.ts` | File | Keep | | still the embedded fact (policy reads it) | | | |
| `src/computers/computer-container-spec.ts` | File | Modify | environment | temporary flag | | | |
| `autobyteus-server-ts/docker/Dockerfile.monorepo` | File | Modify | image | after the marker: private Node 24.24.0 (pinned SHA-256) and dsh into `/opt/autobyteus/agent-runtimes/`, `/usr/local/bin/dsh` wrapper, `/etc/profile.d/autobyteus-agent-runtimes.sh` (puts `/home/autobyteus/data/agent-runtimes/bin` first for login shells); `--version` checked at build | Image content the server does not need (T-1) | Anything before the marker | |
| `autobyteus-server-ts/docker/system-level.json` | File | Keep | | level 3 unchanged | | | |
| `autobyteus-server-ts/docker/wsl/Dockerfile.wsl` | File | Keep | | inherits | | | |
| `autobyteus-server-ts/docker/README.md` | File | Modify | docs | five harnesses, the store, disk | | | "ZCode and DSH are not included" |
| `scripts/tests/server_docker_cli_smoke.py` | File | Modify | test | five commands | | | four |
| `autobyteus-server-ts/docs/modules/agent_runtimes.md`, `update_notifications.md`, `deepseek_harness_runtime.md`, `computers.md` | File | Modify | docs | node installs; gates; dsh in images; the temporary flag | | | |
| `autobyteus-web/components/settings/agent-runtimes/agentRuntimesPresentation.ts` | File | Modify | rules | `canUpdateHere`, `offersUsePrevious`, texts | | | |
| `autobyteus-web/components/settings/agent-runtimes/*.vue` (manager and row) | File | Modify | UI | "Use previous version", install and skipped texts | | | |
| `autobyteus-web/utils/ownNodeWindow.ts` | File | Modify | rule | `showsAgentRuntimeUpdates` with install mode | | | |
| `autobyteus-web/graphql/*`, `types/*`, `generated/graphql.ts` | File | Modify | API | C-7 | | | |
| `autobyteus-web/localization/messages/{en,zh-CN}/agentRuntimesSettings.ts` (+ Update checks texts) | File | Modify | texts | | | | |
| `scripts/public/docker/autobyteus-docker.d/bash/container-config.sh`, `powershell/ContainerConfig.ps1` | File | Modify | launcher | FU-004 | | | |
| `scripts/public/docker/autobyteus-docker.sh`, `autobyteus-docker.ps1`, `…/bash/core.sh` (or `commands.sh`), `…/powershell/Core.ps1` | File | Modify | launcher | revision constant, notice | | | |
| `scripts/public/docker/launcher-revision.json` | File | Add | launcher | C-9 | | | |
| `scripts/tests/test_public_docker_launcher_revision.py` | File | Add | test | constant = file, hash current, notice | | | |
| `scripts/tests/test_public_docker_launcher_ports_pwsh.py` (or a case in the existing suite) | File | Add | test | runs the port selection under pwsh; skips without pwsh | | | |
| `scripts/tests/test_public_docker_launcher_*.py` | File | Modify | tests | FU-004 cases (fake docker) | | | |

## Folder Boundary Check

| Path / Folder | Intended Structural Depth | Ownership Boundary Is Clear? | Mixed-Layer Or Over-Split Risk | Justification |
| --- | --- | --- | --- | --- |
| `agent-runtime-installs/` | Main-Line Domain-Control + its persistence helpers | Yes | Low | Small capability; helpers are private to it |
| `agent-runtimes/` | Main-Line Domain-Control | Yes | Low | Gains only the port and `UserInstalls` |

## Derived Layering (If Useful)

`GraphQL / UpdatePass → AgentRuntimeStatusService → AgentRuntimeInstaller (UserInstalls | AgentRuntimeNodeInstalls) → process / files`

## Legacy Removal Policy (Mandatory)

- Obsolete paths in scope: the desktop-only runtime gate in the composition; the `desktopEmbeddedNode` settings field and its web use; the web comment "a Docker node's runtimes live in its image"; the docker README's "DSH not included".
- Compatibility wrappers or dual paths kept: `None`. User installs are not legacy; they are the supported Mac/Linux path (UC-013).

## Removal / Decommission Plan (Mandatory)

| Item To Remove / Decommission | Why It Becomes Unnecessary | Replaced By Which Owner / File / Structure | Notes |
| --- | --- | --- | --- |
| `const runtimes = isDesktopEmbeddedNode() ? …` | Policy decides | `checksAgentRuntimes()` | |
| GraphQL `desktopEmbeddedNode` and `UpdateAutomationSettings.desktopEmbeddedNode` | Name no longer true | `checksAgentRuntimes` | Web and generated types updated in the same change |
| Vendor argv building inside `beginUpdate` | Moved | `UserInstalls` | |
| `canUpdateHere = access === 'own'` | Node installs update from any window | `canUpdateHere(access, installMode)` | |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate Compatibility Mechanism | Why It Was Considered | Rejection Decision | Clean-Cut Replacement / Removal Plan |
| --- | --- | --- | --- |
| Keep `desktopEmbeddedNode` beside `checksAgentRuntimes` | Old web builds | Rejected | Web and server ship together; a remote node and the desktop each serve their own web |
| Raise the system level and move all five harnesses into the store's image copy | Cleaner image | Rejected for this ticket (T-1, FU-001) | — |
| Let the vendor's own updater keep updating image copies on root Docker nodes | Today's accidental behavior | Rejected | Switches in the shim; the node updates |

## Concrete Examples / Shape Guidance (Mandatory When Needed)

| Topic | Good Example | Bad / Avoided Shape | Why The Example Matters |
| --- | --- | --- | --- |
| Finding the active copy | Every resolver keeps `codex` / `which claude`; the shim decides | Strategies reading `state.json` or store paths | One owner of where copies live |
| Update on two modes | `installer.startUpdate(…)` | `if (nodeInstalls) … else …` inside the status service | Second variant as a second owner |
| Old-image node | Server update → DS-002 installs dsh into the store | Requiring a new image or a system-level raise | Windows cannot get a new image |
| No downgrade | image 2.1.340 vs store 2.1.346 → store stays | Image always wins after upgrade | REQ-007 |

## Change / Refactor Sequence

1. Port and `UserInstalls`; move the vendor logic; the status service uses the port. Existing tests stay green.
2. Policy; gate and settings default; GraphQL `checksAgentRuntimes`; web rule.
3. Node installs: catalog, layout, state, shim, private Node, package install, `AgentRuntimeNodeInstalls`, prepare; wire into `buildStudioServer` and the composition.
4. Status-service additions: use previous, rows, post-switch check and revert, install operation; GraphQL C-7; web page.
5. Computers' temporary flag.
6. Image: after-marker dsh, Node and `profile.d`; `check-system-level.mjs` must still print level 3 unchanged; five-command smoke.
7. Launcher: FU-004, FU-009, FU-006 test.
8. Docs.

## Key Tradeoffs

- **T-1, the image's system part stays untouched.**
  - Raising the level would refuse new server packages on every existing image. Windows nodes cannot get a newer image, so they would stop updating entirely (F-13).
  - So the new image content (dsh and its Node) goes after the end-of-system-part marker. That is honest only because the server never depends on it: on an image without it, node installs fetch dsh into the store. A validation case proves this on today's level-3 beta image.
  - Cost: the image keeps four harnesses on Node 22 in system folders. Long-lived nodes may also hold newer store copies (≈1.2 GB of image copies superseded).
  - FU-001 and FU-002 record the way out.
- **T-2, the store lives in the data folder, not the home folder.** The data folder persists on every long-lived image node and is AutoByteus's own (F-15). The home folder holds the vendors' logins, which the store must not touch.
- **T-3, the newest version comes from the install source.** It is npm `latest` or the agy manifest, not the GitHub tag or Claude channel the desktop uses, so the node never offers a version it cannot install.
- **T-4, the check is "starts and reports the version", twice.** Once directly before the switch and once through the shim after it. A deeper protocol check would need sign-in or keys. "Use previous version" covers the rest (REQ-006).
- **T-5, one previous copy per harness.** It bounds disk at about twice the store, and it is enough for "go back".
- **T-6, dsh follows npm `latest`** (DEC-009). Today that is 0.3.0-rc.1, the version the image bakes and the store installs. U-02 is validated with a real run.

## Risks

- **A vendor changes its installer or package layout.** The pre-switch check fails, and the previous copy stays. The catalog is one file to fix.
- **dsh 0.3.0-rc.1 breaks a real run (U-02).** It is found in validation with a test key, and the founder is asked before any key is used. If it fails, DEC-009 goes back to him.
- **agy's switch name (U-05).** Implementation confirms it. If wrong, agy could replace its own binary inside the version folder. The version read still reports the truth, and the shim remains the path.
- **A broken shim stops a harness.** Writes are atomic and every switch is checked through the shim.
- **Disk:** up to ≈4 GB in the data volume. Documented (QR-003).
- **A harness that spawns itself by name through `PATH`** finds the shim, which is the same copy.

## Design Walk (Mandatory)

| Walk (UC ID, or check) | Result | What Failed And What Changed |
| --- | --- | --- |
| UC-001 new image | Pass | |
| UC-001 old image (dsh via store) | Pass | |
| UC-001 install fails | Fixed | No row showed it: added the `INSTALL` operation (failed, with reason) and the retry in `checkInBackground` |
| UC-002 as `vncuser` | Pass | RT-01 as uid 1000 |
| UC-003 temporary | Fixed | Nothing told the node it was temporary: added C-8 for temporary only (a kept computer is not rebuilt) |
| UC-004 agents running | Pass | Existing refusal; the switch never deletes an active or previous folder |
| UC-004 bad version | Fixed | Claude caches its path: shims are always present, so the path never changes (F-18) |
| UC-005 from a remote window | Fixed | The web allowed `own` only: `canUpdateHere(access, installMode)` |
| UC-006 | Pass | |
| UC-007 | Fixed | The runtime switch showed only in the own window: rule uses install mode |
| UC-009 image older than store | Pass | No downgrade |
| UC-010 existing node | Fixed | Dropping the mount changed the config hash, which would recreate existing nodes: the mount and its hash line stay when the volume exists |
| UC-011 offline | Pass | |
| UC-012 | Pass | Skips without pwsh; validation runs it in the official PowerShell container |
| UC-013 Mac desktop | Pass | `UserInstalls`; no store, no `PATH` change; default off |
| Overlap check settled | Pass | |
| Every dependency used by a step | Pass | |
| Inventory covers the area; removals replaced | Pass | |

## Guidance For Implementation

- **Reproduction to start from:** `docker run --rm --entrypoint bash autobyteus/autobyteus-server:beta -lc 'command -v dsh || echo missing'` prints `missing` (investigation notes).
- **Probes** in `probes/` show working install commands for each source (npm `--prefix` with the private Node's npm; `install.sh --dir`; Node tarball and SHA-256).
- **Do not change** anything above the end-of-system-part marker. `node scripts/server-package/check-system-level.mjs` must still pass at level 3.
- **Confirm U-05** by running agy with `AGY_CLI_DISABLE_AUTO_UPDATE=1`.
- **Keys:** none are needed for any of this. A full dsh run is validation's, with a test key from the vault, isolated, and only after asking the founder.
- **Tests:**
  - Server: unit and e2e tests with fake sources and fake CLIs for every row of the Data Contract Validation (AC-004…AC-007).
  - A throwaway container of today's beta image running the new server package shows that node installs get dsh (T-1's proof).
  - A WSL-image container run as `vncuser` (AC-002).
  - Launcher tests with fake docker (AC-010, AC-011).
  - The pwsh test (AC-012).
