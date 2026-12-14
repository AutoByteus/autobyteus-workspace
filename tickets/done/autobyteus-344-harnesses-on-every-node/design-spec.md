# Design Spec

## Solution And Approval Basis

- Current solution revision ID: `SR-004` (SR-003 after ARCH-REV-001, plus the SR-004 correction of agy's switch value to `true`)
- Approved requirements baseline: `requirements-doc.md` at SR-001, approved by `User` (the founder, in the Solution Designer conversation, 2026-12-14: DEC-002, DEC-004), with the SR-002 wording alignment of UC-007, DEC-005 and QR-003 to DEC-002 (no change of intent). SR-003 changes no requirement.
- Behavior-defining supplements: None
- User approval of the design: `Obtained` for the direction at SR-002. The founder, in the Solution Designer conversation, 2026-12-14, after the plain-words summary and a clarification (Windows is the app's own WSL node, not a computer; the Mac/Linux desktop keeps user installs with automatic updates off by default): "That's great … sent for architecture review kick off it". SR-003 corrects how it is built and keeps every behavior he was shown, so no renewed approval is needed.
- Design status: `Ready`
- Canonical investigation notes: `tickets/in-progress/autobyteus-344-harnesses-on-every-node/investigation-notes.md`
- Authorities read (design reading gate, 2026-12-14): `references/design-principles.md` (in full); superrepo `DESIGN.md` (in full: rules 1–13, rule 9's exceptions, rule 12, rule 13); `autobyteus-server-ts/docs/design/data_migration_guideline.md` (Read tolerantly, Write exactly, No schema version fields, lines 95-110); `GLOSSARY.md` (Agent Runtimes, lines 749-790); `templates/design-spec-template.md`; `references/handoff.md`; `references/design-examples.md` (headings only, no example applied)
- Conflicts or discrepancies: none between the project and the general principles. One project-rule tension, decided in Key Tradeoffs T-1: the image's system level (F-13).
- Words: following `GLOSSARY.md` ("always say 'agent runtime'", no short forms), this design, the code, the UI and the docs say **agent runtime**. "Harness" appears only in the founder's quoted words and in the name DeepSeek Harness (AR-008).

## Current-State Read

- **Where agent runtimes come from.** The image's system part installs Codex, Claude Code and Grok Build with the base image's Node 22 into `/usr/lib/node_modules`, and Antigravity (`agy`) into `/usr/local/bin` (`Dockerfile.monorepo:76-118`, F-01). DeepSeek Harness (`dsh`) is missing. It needs Node ≥ 24.22.3 (F-02).
- **How AutoByteus finds them.** Codex, Grok, agy and dsh by command name through `PATH` at each start. Claude through `which claude`, cached for the process's life (F-18). Users can override each command with an environment setting (`CODEX_APP_SERVER_COMMAND`, `DEEPSEEK_HARNESS_COMMAND`, …).
- **How they are updated.** `AgentRuntimeStatusService.beginUpdate` (`agent-runtime-status-service.ts:328-359`) is the one update path, and `check` (`:273-305`) reads the newest version (F-16). The update checks the refusals (not installed, busy, agents running), runs the vendor's own command (`codex update`, `claude update`, `agy update`, `grok update`, `npm install -g @deepseek-ai/dsh@latest`), then reads the version again. It succeeds only when the command exits 0 and the version is newer (`:341-358`). Nothing keeps a previous version.
- **Who updates.** Runtimes take part in update notifications only on the desktop's own node (`update-notifications-composition.ts:36`). Automatic updates are off unless the user turns them on (`update-automation-settings-service.ts:74-81`). The web offers Update only in the desktop's own window (`agentRuntimesPresentation.ts:10`, F-17).
- **How notification records follow the facts.** `reconcileRecords` (`update-notification-records.ts:30-73`):
  - A newer latest replaces a record.
  - A waiting record whose installed version moved becomes handled.
  - A waiting record whose source now reports latest = installed = its `fromRevision` is deleted (`:64-71`).
  - The pass retries a failed automatic update after the interval (`update-pass.ts:100-117`). Refusals other than "agents running" map to `skipped`, which records nothing (`:158-162`).
- **Constraints the target must respect:**
  - The image is set up once on Windows. A Windows node, and a Docker node updated in place, changes only its server package later (F-12, F-13). Image changes never reach them, and on Windows the server runs as `vncuser`, who cannot write the image's folders (F-12).
  - Raising the image's system level makes every new server package refuse older images. Windows has no way to get a newer image (F-13).
  - `/home/autobyteus/data` persists and is writable by the server's user on every long-lived node that runs the image. On a temporary computer it is removed with the computer (F-15).
  - Every image that runs a server package has `/opt/autobyteus/system-level` (F-14).
  - Atomic small-file writes have an owner: `persistence/file/atomic-json-sync.ts:6` (temp file, fsync, rename).
- **No current design problem in the area.** The status service already owns refusals and the update result. What is missing is a second way to install: by the node itself.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Large`
- Size rationale:
  - A new server capability (the node's own agent runtime installs: store, state file, installer, shims), a change to the one update path, and a new GraphQL action.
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
  - An agent runtime cannot run from a versioned folder or through a shim.
  - dsh 0.3.0-rc.1 fails a real AutoByteus run (U-02). That changes DEC-009 (follow npm `latest`) and needs the founder.

## Architecture Investigation Evidence

| Source / Command / Probe | Exact Path / Reference | Observation | Design Decision Supported | Remaining Uncertainty |
| --- | --- | --- | --- | --- |
| Code | F-13: `check-system-level.mjs`, `starter/system-facts.mjs:18`, `windowsServerManager.ts:134-168` | A system-part change raises the level; older images refuse new packages; Windows cannot get a newer image | The image's system part stays byte-identical; the new image content goes after the end-of-system-part marker, and the server never depends on it (T-1) | None |
| Code | F-14: `Dockerfile.monorepo:118-151` | `/opt/autobyteus/system-level` is in every server-package image, the WSL image included | It marks a node that runs the image | None |
| Code | F-15: `computer-container-spec.ts`, `container-config.sh:61-91`, `Dockerfile.wsl:10` | `/home/autobyteus/data` persists and is writable on Docker, kept computers and Windows | The store lives at `<data>/agent-runtimes` | None |
| Code | F-16: `agent-runtime-status-service.ts:273-305,328-359`, strategies, update pass | One update path; dsh is already a row of the update source (U-03) | The new install route plugs into that path through one port | None |
| Code | F-17: composition gate, settings default, GraphQL, web gates | Desktop-only gates in four places | One policy owner replaces them | None |
| Code | F-18: command resolvers | Four resolve through `PATH` each start; Claude caches the found path | Shims at a fixed path, first on `PATH`, always present for all five | None |
| Code | F-21: `update-notification-records.ts:30-98`, `update-pass.ts:104-162` | How records follow latest and installed, and how refusals map | The skipped-version rule (AR-001) | None |
| Code | F-21: `persistence/file/atomic-json-sync.ts` | Owner of atomic small-file writes | State and shim writes extend it (AR-009) | None |
| Probe | F-19, RT-01…RT-03: `probes/managed-store-probe.sh`, `evidence/managed-store-probe-run1.log` | All five install as uid 1000 into versioned folders in ≈134 s, ≈2.1 GB. Native bins run directly, JS bins with the private Node. dsh answers ACP `initialize` on Node 24.24.0 | Store layout, shim kinds, private Node pin | A full dsh agent run (U-02): validation |
| Probe | F-20, RT-04: `probes/selfupdate.sh`, `evidence/self-update-switches.txt` | Claude `DISABLE_AUTOUPDATER`; Grok `GROK_DISABLE_AUTOUPDATER`; agy `AGY_CLI_DISABLE_AUTO_UPDATE`; Codex notice only; dsh none | Shims set each switch | U-05: confirm agy's name by running it |
| Code | F-09, F-10, F-11 | FU-006 fixed but untested under pwsh. FU-004 mount in both launchers, part of the config hash and the `storage` text. FU-009: the launcher has no revision | Launcher changes below | None |

## Intended Change

Every long-lived node that runs the AutoByteus image installs, updates and, when needed, rolls back its own copies of the five agent runtimes. They go into a store in its data folder, which the server finds first on its `PATH`. The image adds dsh (with its own Node 24) after the system part, so a new node, temporary computers included, has all five without downloading anything. Existing Windows and Docker nodes get dsh and updates from a server update alone. The Mac and Linux desktop and standalone servers stay as they are. Plus the three launcher follow-ups.

## Change Scope (Mandatory)

- **In scope:** UC-001…UC-007 and UC-009…UC-012, with UC-008 and UC-013 preserved.
  - Server: a new `agent-runtime-installs` capability; a port in the update path; the runtime-checks policy; settings defaults; GraphQL; an atomic text write in `persistence/file`.
  - Web: Agent Runtimes page, Update checks card, presentation rules, localization.
  - Image: dsh and its Node after the system part, and a `profile.d` line.
  - Computers: the temporary flag in the environment.
  - Launcher: FU-004, FU-006 test, FU-009.
  - Docs and `GLOSSARY.md`.
- **Derived consumers (Principle 14):**
  - GraphQL `UpdateAutomationSettings.desktopEmbeddedNode` is replaced by `checksAgentRuntimes`. Its web reader `showsAgentRuntimeUpdates`, the generated types and the five web spec files that use it change with it.
  - The `AgentRuntime` GraphQL row gains `previousVersion` and `skippedVersion`. Its web reader is the row component. `offersUpdate` stops offering a skipped version.
  - The runtime update source (`runtime-update-source.ts`) reads `listUpdateStates()`. Its `latestVersion` follows the skipped-version rule (C-10). The source and the record reconciliation are unchanged; the walk in DS-005 shows the result.
  - The launcher's config hash text and `storage` text change only for new nodes (FU-004).
- **Deliberately left alone:**
  - The image's system part, including today's four agent runtime installs (T-1).
  - The starter and server-package contracts C1–C4.
  - Sign-in of every agent runtime (UC-008).
  - The Mac/Linux desktop's own node and standalone servers (UC-013: same vendor commands, same default).
  - Model Routing and the available-runtimes report (they find agent runtimes through the same commands).
  - `UpdatePass` and `reconcileRecords` (their existing rules carry the new outcomes, DS-005).
  - The Extension Manager (only a precedent).
- **Follow-ups:**
  - FU-001: Windows has no path to a newer image, so a system-level raise would stop its server updates.
  - FU-002: the four agent runtimes stay in the image's system part until FU-001 is settled.
  - FU-003: the kept cycle `agent-runtime-strategy.ts` ↔ `agent-runtime-sign-in-reader.ts`, added by the architecture reviewer.
  - See `follow-ups.md`.

## Terminology

New terms, also added to `GLOSSARY.md` → Agent Runtimes:

- **Node installs.** The agent runtime copies a node installs, updates and rolls back itself, in its store. Only nodes that run the AutoByteus image have them. The opposite is **user installs**: the user installs, and updates run the vendor's own command (today's behavior).
- **Agent runtime store.** `<data>/agent-runtimes/` on a node with node installs (the store, in this design).
- **Image copy.** An agent runtime the image already holds, found on the server's `PATH` as it was before the store was put first: today's four in the system part, and dsh after it.
- **Store copy.** A version the node installed into the store.
- **Active copy.** The copy an agent runtime's shim runs. **Previous copy**: the one active before the last switch. Both are kept.
- **Agent runtime shim.** `<store>/bin/<command>`, a small script that runs the active copy. Always present for all five commands on a node with node installs.
- **Skipped version.** A version that is not installed again until a newer one appears, because it failed its check or the owner went back from it.
- **Private Node.** The Node build the store runs its JS agent runtimes with and installs npm packages with. Its version and checksums are pinned in the server package.

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Production Path / Lifecycle (Evidence) | Target Production Path / Lifecycle | Spine IDs |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | Image holds four; dsh not installed (F-01) | New image: five image copies (dsh after the system part); the store is prepared at start with shims to them. On an older image, the first background check finds dsh not installed and the node installs it into the store; the row shows `INSTALL` running, then the version or the failure with its reason, retried at the next check | DS-001, DS-002, DS-008, DS-009 |
| UC-002 | Changed | WSL from the release image; vendor update fails as `vncuser` (F-12) | Same as UC-001; store in `/home/autobyteus/data`, writable by `vncuser` | DS-001, DS-002, DS-003, DS-009 |
| UC-003 | Changed | Computer from the release image; four agent runtimes | New image's five image copies; no checks, installs or updates on a temporary computer (`AUTOBYTEUS_TEMPORARY_COMPUTER=1`). A kept computer behaves like a Docker node | DS-001 |
| UC-004 | Changed | Desktop node only; automatic off by default; no recovery (F-04, F-17) | The update pass runs on image nodes, automatic on by default. Node update: install the newest into the store, check, switch, check through the shim; on failure roll back and skip, settling `failed` with the reason, which stays on the notification | DS-003, DS-005 |
| UC-005 | Changed | Update in the desktop's own window only | The same path as UC-004, from any window bound to a node with node installs; the desktop's own node as today | DS-003 |
| UC-006 | New | No current behavior | "Use previous version" on the row: the shim switches back; the left version is skipped | DS-004 |
| UC-007 | Changed | Per-kind switch, off by default, desktop only | Same switch (`AUTO_UPDATE_AGENT_RUNTIMES`), on by default on image nodes, shown in any window of such a node. Off: no installs, no automatic updates; manual Update still works | DS-005, DS-009 |
| UC-008 | Passing through | Vendor logins in the user's home | Unchanged; every copy reads the same home folders (ASM-001) | — |
| UC-009 | Changed | Image upgrade replaces agent runtimes; in-place update keeps old ones | The store survives every upgrade (data folder). At start, image references are refreshed to the image's versions; a newer image copy wins over an older store copy; an older one never replaces a newer one. A server update with a new private Node pin moves the store's JS copies to it | DS-002, DS-008 |
| UC-010 | Changed | `<node>-workspace` mounted on every node (F-10) | Mounted and listed only when the volume already exists | DS-006 |
| UC-011 | New | No current behavior | Upgrade, update and status print one line when the published launcher revision is newer | DS-007 |
| UC-012 | Passing through | Fixed (F-09); no pwsh run | A test runs the port selection under pwsh | — |
| UC-013 | Passing through | User installs, vendor commands | Unchanged: user installs, no store, no `PATH` change | DS-003 (user branch) |

## Relevant Supplemental Task Artifacts

| Artifact Path | Purpose | Related IDs | Relationship To This Design | Status |
| --- | --- | --- | --- | --- |
| `probes/managed-store-probe.sh`, `evidence/managed-store-probe-run1.log` | Store feasibility as a normal user | REQ-001, REQ-003, QR-003 | Validates the store layout, shims and private Node | Evidence |
| `probes/selfupdate.sh`, `evidence/self-update-switches.txt` | Vendor self-updaters | REQ-009 | Shim switches | Evidence |
| `design-review-report.md` (ARCH-REV-001) | Findings AR-001…AR-010 | REQ-004…REQ-007 | Each finding is answered in this revision (Design Walk; SR-003) | Review |

## Task Design Health Assessment (Mandatory)

- Change posture: `Larger Requirement`
- Current design issue found: `No`. The status service is the healthy single owner of the update path; the missing piece is a second way to install.
- Structural triggers:
  - **A second variant of one decision** (how an agent runtime is installed and updated).
    - Response: one port, `AgentRuntimeInstaller`, with two owners: `UserInstalls`, holding today's vendor command and its success rule moved out of the status service, and `AgentRuntimeNodeInstalls`.
    - Each settles its operation with a verified outcome, and the status service applies one rule to both (AR-002). It is not an `if` in the status service.
  - **Node-kind policy scattered in four places** (F-17). Response: one owner, `agent-runtime-node-policy.ts`; the four readers ask it.
  - **New persisted data** (store, state file). Response: Data Contract below. It is rebuilt from the image and the vendors, so no migration. The format follows the Data Migration Guideline (AR-004).
  - **A process-wide mutation** (`PATH`). Response: one binding at the composition root before anything starts (Principle 13, see Dependency Rules).
- Deliberate deviations: None.
- Root cause classification: `No Design Issue Found` (new capability)
- Refactor needed now: `No`. The vendor-command logic moves into `UserInstalls` as part of the port, which this feature needs anyway.
- Evidence: `agent-runtime-status-service.ts:273-305,328-359`, `update-notifications-composition.ts:36`, `update-automation-settings-service.ts:74-81`, `agentRuntimesPresentation.ts:10`, `ownNodeWindow.ts`.
- Design response: as above.
- Refactor rationale: N/A
- Intentional deferrals: FU-002 (the four agent runtimes stay in the system part), at the cost of ≈1.2 GB of image copies that a store copy can supersede on long-lived nodes.

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

- Contract location: this section. On implementation, `docs/modules/agent_runtimes.md` gets a "Node installs" section, the owner's document.
- Shown to the user: in the design summary to the founder, 2026-12-14; approved with the design. SR-003 changes no behavior he was shown.

### C-1 The store layout (`<data>/agent-runtimes/`, `<data>` = `AUTOBYTEUS_DATA_DIR`, `/home/autobyteus/data` in every image)

```text
agent-runtimes/
  state.json                         C-2
  bin/codex  bin/claude  bin/agy  bin/grok  bin/dsh    C-4 shims (always all five)
  node/24.24.0/bin/node …            the private Node of the current pin (C-6)
  codex/0.178.0/node_modules/…       a store copy: npm install --prefix <staging> @openai/codex@0.178.0
  claude/2.1.346/…  grok/1.0.112/…  dsh/0.3.0-rc.1/…
  agy/1.5.31/agy                     install.sh --dir <staging>
  .staging/<command>-<random>/       one install in progress; removed at start and after each install
```

- A store copy is `<command>/<version>/`. It exists only once it is complete: a copy is installed into `.staging/`, checked there (pre-switch check), and then renamed to its version folder. No per-copy record file. The version is the folder's name, and the entry and runner come from the catalog C-5 (AR-005).
- Folder names are the commands (`codex`, `claude`, `agy`, `grok`, `dsh`); the catalog maps each to its `AgentRuntimeKind`.

### C-2 `state.json`

| Record / Message | Stored Where | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- |
| NodeInstallsState | `<store>/state.json`, written with `writeAtomicJsonSync` | `runtimes.<command>.active` | `{ "source": "image" \| "store", "version": "x.y.z[-pre]" }`; absent when no copy exists | `AgentRuntimeNodeInstalls` | same |
|  |  | `runtimes.<command>.previous` | Same shape; absent when there is none | same | same; the row through `copiesOf` |
|  |  | `runtimes.<command>.skipped` | `{ "version", "reason": "failedCheck" \| "wentBack" }`; absent when none | same | same; the row and the status service's skipped rule through `copiesOf` |

- **No schema version field** (Data Migration Guideline, AR-004).
- **Reader, tolerant:**
  - It reads only `runtimes.<command>` for the five known commands, and in each only `active`, `previous` and `skipped`.
  - Each must have its known fields with valid values (`source` in the enum, `version` a version string, `reason` in the enum). An invalid one reads as absent.
  - Unknown fields and commands are ignored and never written back.
  - A missing or unreadable file reads as empty state.
- **Writer, exact:** it writes `{ "runtimes": { <command>: { active?, previous?, skipped? } } }` and nothing else. Tests assert the key set.

Example after an update, a failed one and a manual return:

```json
{
  "runtimes": {
    "codex":  { "active": { "source": "store", "version": "0.178.0" }, "previous": { "source": "image", "version": "0.177.4" } },
    "claude": { "active": { "source": "image", "version": "2.1.346" }, "skipped": { "version": "2.1.350", "reason": "failedCheck" } },
    "dsh":    { "active": { "source": "store", "version": "0.2.2-rc.4" }, "previous": { "source": "store", "version": "0.3.0-rc.1" },
                "skipped": { "version": "0.3.0-rc.1", "reason": "wentBack" } }
  }
}
```

### C-3 (removed at SR-003)

`install.json` is gone. Its `version` repeated the folder name, its `runner` repeated the catalog, and its `nodeVersion` is replaced by the private Node rule in C-6 (AR-005).

### C-4 Agent runtime shim (`<store>/bin/<command>`, mode 0755, written with `writeAtomicTextSync`)

```sh
#!/bin/sh
# AutoByteus node installs: codex 0.178.0 (store). Rewritten by the node; do not edit.
exec '/home/autobyteus/data/agent-runtimes/node/24.24.0/bin/node' '/home/autobyteus/data/agent-runtimes/codex/0.178.0/node_modules/@openai/codex/bin/codex.js' "$@"
```

- **Image copy:** `exec '/usr/bin/claude' "$@"`, the absolute path found on the start `PATH`.
- **Self-update switches** (from the catalog) are exported before `exec`: Claude `DISABLE_AUTOUPDATER=1`, Grok `GROK_DISABLE_AUTOUPDATER=1`, agy `AGY_CLI_DISABLE_AUTO_UPDATE=true` (the value Google documents: https://antigravity.google/docs/cli/troubleshooting, "Opt-out/Disable auto-updates"; U-05 resolved at SR-004).
- **No copy:** the shim prints `<command> is not installed on this node yet.` to stderr and exits 127. So the path is stable, and a version read reads "not installed".
- **Node runner:** a `node`-runner shim always names the private Node chosen by C-6's rule at the time the shim is written.

### C-5 The catalog (code, `agent-runtime-install-catalog.ts`)

The one owner of each command's install facts:

- Its `AgentRuntimeKind`.
- Its source and newest-version source:
  - `npm` package `@openai/codex`, `@anthropic-ai/claude-code`, `@xai-official/grok`, `@deepseek-ai/dsh`, with the newest from `https://registry.npmjs.org/<package>/latest`.
  - The `agy` installer `https://antigravity.google/cli/install.sh`, with the newest from the agy manifest.
- Its **entry**, relative to the version folder:
  - `node_modules/@openai/codex/bin/codex.js`
  - `node_modules/@anthropic-ai/claude-code/bin/claude.exe`
  - `node_modules/@xai-official/grok/bin/grok-native`
  - `node_modules/@deepseek-ai/dsh/lib/bin.js`
  - `agy`
- Its **runner**: `node` for codex and dsh; `native` for claude, grok and agy.
- Its self-update switch.

### C-6 The private Node (code pin and lifecycle)

- **Pin:** `{ version: "24.24.0", sha256: { "linux-x64": "…", "linux-arm64": "…" } }`, from nodejs.org's `SHASUMS256.txt` at implementation time. The tarball comes from `https://nodejs.org/dist/v<version>/`. The pin must satisfy the Node engine range of every npm entry in the catalog (dsh: `^24.22.3 || >=26.13.1`); a unit test holds the pin against the ranges written in the catalog.
- **Lifecycle (AR-005):**
  - **Install:** the store installs the pinned Node only when it needs one: before installing an npm copy, and in DS-002 when a node-runner copy is active or previous. It downloads, checks the SHA-256 against the pin, and extracts into `.staging/` before renaming to `node/<version>/`.
  - **Which Node a shim uses:** the pinned version when `node/<pin>/` exists, otherwise the newest installed `node/<v>/`. That is the case when the new pin could not be downloaded yet (offline).
  - **A pin change** (a server update in place, or on Windows) happens in DS-002 at the next start. It installs the new pin, rewrites the shims of node-runner copies to it, and then removes every other `node/<v>/`.
    - When the download fails, the old Node stays and shims keep using it. DS-002 retries at the next start, and every npm install tries first.
    - A process already running on the old Node keeps its loaded executable (Linux keeps an unlinked file for its open users). New starts use the new shim.
  - **Removal:** a `node/<v>/` other than the pin is removed only once the pin is installed and no shim names it. With no node-runner copy at all, the store keeps no Node.

### C-7 GraphQL

- `AgentRuntime` gains:
  - `previousVersion: String`
  - `skippedVersion: AgentRuntimeSkippedVersion { version: String!, reason: FAILED_CHECK | WENT_BACK }`
  - Both are null on user installs.
- `AgentRuntimeOperationKind` gains `INSTALL` and `USE_PREVIOUS`, with the existing `state`, `fromVersion`, `toVersion` and `error` fields.
- New query `agentRuntimeInstallMode: AgentRuntimeInstallMode!` (`USER` | `NODE`).
- New mutation `useAgentRuntimePreviousVersion(runtimeKind: String!): Boolean`. Refusals: `AGENT_RUNTIME_AGENTS_RUNNING`, `AGENT_RUNTIME_BUSY`, and the new `AGENT_RUNTIME_NO_PREVIOUS_VERSION`.
- New update refusal `AGENT_RUNTIME_VERSION_SKIPPED`: "Version N was skipped on this node: it did not start." or "…: you went back from it."
- `UpdateAutomationSettings.desktopEmbeddedNode` is replaced by `checksAgentRuntimes: Boolean!`.

### C-8 Environment and settings

- `AUTOBYTEUS_TEMPORARY_COMPUTER=1` is set by the host for a temporary computer's node only, so a kept computer's environment is unchanged and it is not rebuilt.
- `AUTO_UPDATE_AGENT_RUNTIMES`: absent means on where the node has node installs and is not a temporary computer, off elsewhere, as today.

### C-9 `scripts/public/docker/launcher-revision.json`

`{ "revision": 1, "filesSha256": "<sha256 of the launcher entry scripts and modules>" }`. Both entry scripts carry `AUTOBYTEUS_DOCKER_LAUNCHER_REVISION=1`.

### C-10 The installer port (code, `agent-runtimes/agent-runtime-installer.ts`; AR-002, AR-003)

```ts
type RuntimeInstallOutcome =
  | Readonly<{ result: "installed"; version: string }>   // the version now active, read as AutoByteus runs it
  | Readonly<{ result: "failed"; error: string }>;       // rollback and skip already done; text shown on the row and recorded by DS-005

type RuntimeInstallOperation = Readonly<{
  command: string;                    // label: "codex update" (user) or "install codex 0.178.0" (node)
  latestLine(): string | null;        // progress line of the running process
  cancel(): void;
  finished: Promise<RuntimeInstallOutcome>;   // never rejects
}>;

type RuntimeCopies = Readonly<{ previousVersion: string | null; skipped: Readonly<{ version: string; reason: "failedCheck" | "wentBack" }> | null }>;

interface AgentRuntimeInstaller {
  readonly mode: "user" | "node";
  readNewestVersion(strategy, executable): Promise<string>;                  // throws when unreadable
  startUpdate(strategy, executable, fromVersion: string, toVersion: string): RuntimeInstallOperation;
  startInstall(strategy): RuntimeInstallOperation | null;                    // null: user installs, or installs not allowed now
  startUsePrevious(strategy): RuntimeInstallOperation;                       // only called when copiesOf(kind).previousVersion != null
  copiesOf(kind): RuntimeCopies | null;                                      // null on user installs
  setCopiesChangedListener(listener: ((kind) => void) | null): void;         // user installs: never calls it
}
```

- **`UserInstalls.startUpdate`** runs the vendor command (`strategy.updateArgv`). It settles `installed(v)` when the command exits 0 and `strategy.readVersion(executable)` is newer than `fromVersion`. Otherwise it settles `failed(vendor output or "… exited with code N.")`. That is today's rule (`:341-358`), moved.
- **`AgentRuntimeNodeInstalls.startUpdate`** runs in the command's queue:
  1. Ensures the Node for a node runner.
  2. Installs `toVersion` into staging.
  3. Pre-switch check: runs the staging entry with `--version` and expects `toVersion`. On failure: removes the staging folder, sets `skipped(toVersion, failedCheck)`, and settles `failed("<N> did not start on this node; <M> stays in use.")`.
  4. Renames the staging folder to the version folder.
  5. Switches the shim and state (`previous` = the old active).
  6. Post-switch check: `strategy.readVersion(<shim>)` must equal `toVersion`. Otherwise it switches back, removes the folder, sets `skipped(toVersion, failedCheck)`, and settles `failed("<N> did not start on this node; <M> is in use again.")`.
  7. Prunes, and settles `installed(toVersion)`.
  - A download or package failure removes staging, sets no skip (it may be passing) and settles `failed(<installer output>)`.
- **`startInstall`** runs the same steps without a previous copy. It returns null when the policy forbids installs (temporary computer) or `isAutomatic()` is off.
- **`startUsePrevious`** swaps active and previous, sets `skipped(left version, wentBack)`, rewrites the shim, re-reads the version through it, and settles `installed(previous version)`.
- **The copies-changed event:** payload = the `AgentRuntimeKind` whose active copy changed outside a row operation (DS-002). Typed as above; owned by `AgentRuntimeNodeInstalls`.

### C-11 The skipped-version rule (status service; AR-001)

- The row's `latestVersion` is the installer's newest, unfiltered. `skippedVersion` comes from `copiesOf`.
- **Updates:** both paths (page, notification, automatic) are refused with `AGENT_RUNTIME_VERSION_SKIPPED` when newest = skipped version (`RuntimeUpdateRefusal.reason = "VERSION_SKIPPED"`). The pass maps it to `skipped`, as every refusal other than "agents running", and records nothing.
- **`listUpdateStates().latestVersion`:**
  - `skipped.reason = wentBack` and newest = skipped: the installed version. No update is offered for a version the owner left.
  - `failedCheck`: the newest, so the notification record that carries the failure stays until a newer version replaces it.
- **Web:** `offersUpdate` is false when `latestVersion = skippedVersion.version`. The row says "Version N skipped: it did not start on this node." or "…: you went back from it."
- A skip ends when a newer version than the skipped one is installed (the installer clears `skipped`), or when a newer one appears and replaces it as the newest.

### Identities, invariants and lifecycle

- **Identity:** a store copy is identified by (command, version), its folder. `active` and `previous` refer to a store copy that exists, or to the image copy at the image's current version (refreshed in DS-002, AR-006).
- **Invariants:**
  - Every shim's target equals the `state.json` `active` of its command.
  - Store folders other than `active` and `previous` (and `.staging` during an install) are removed by pruning.
  - A skipped version is never installed, by either path, until it stops being the newest.
  - **What holds about running agents (AR-007):**
    - Update, install and use-previous are refused at their start while that runtime's agents run (status service).
    - The switch itself does not wait. An agent that starts during an install keeps running on the copy that becomes `previous`, which is kept. The next switch for that runtime is refused while that agent runs, so its copy is not pruned.
    - DS-002's start-time switch makes the copy that was active `previous`. Agents of this process can only have started on that copy.
- **Lifecycle per command:**
  - `none → active(image)` at the first start on an image that has it, or `none → active(store:N)` after an install.
  - On update: `active(X) → active(store:N)` with previous X. On a failed check it goes back to X with N skipped. "Use previous version" swaps them, with the left version skipped.
  - At start, DS-002:
    - Refreshes image references to the image's version.
    - Drops `previous` when it names the same version as `active`.
    - Switches `active(store:v) → active(image:w)`, previous store:v, when w > v and w is not skipped.

### Data Contract Validation

| UC ID | Flow Step (Refusals Included) | Reads | Writes | Served By The Contract? |
| --- | --- | --- | --- | --- |
| UC-001 | First start, new image | image copies on the start `PATH`, no state | state `active(image)` ×5, shims | Yes |
| UC-001 | Older image: first check finds dsh missing | shim exit 127 | DS-009: Node, staging, `dsh/<N>`, shim, state `active(store:N)`; row `INSTALL` running → re-check | Yes |
| UC-001 | That install fails (network) | — | staging removed; row `INSTALL failed` with the reason; retried at the next due check | Yes (C-10) |
| UC-002 | As UC-001 as `vncuser` | store under `/home/autobyteus/data` | same | Yes (F-15, RT-01 as uid 1000) |
| UC-003 | Temporary computer | image copies | shims to image copies; `startInstall` null; no checks | Yes (C-8) |
| UC-004 | Update to N | newest (C-5), state, agents running | staging → check → version folder → shim → state | Yes |
| UC-004 | Agents running | count | nothing | Yes (existing refusal) |
| UC-004 | N fails the pre-switch check | staging `--version` | staging removed; `skipped(N, failedCheck)`; outcome `failed` | Yes |
| UC-004 | N fails through the shim | shim `--version` | shim and state back; folder removed; `skipped(N, failedCheck)`; outcome `failed` | Yes |
| UC-004 | Next pass after the failure | newest N = skipped | refusal `VERSION_SKIPPED` → `skipped`, nothing recorded; record keeps `AUTO_FAILED` | Yes (C-11) |
| UC-005 | Manual Update | same as UC-004 | same | Yes |
| UC-006 | Use previous | state `previous` | swap; `skipped(left, wentBack)`; shim | Yes |
| UC-006 | No previous | `copiesOf` | refusal | Yes (C-7) |
| UC-006 after UC-009 | Image upgraded under a store active; `previous = image:old` | image version | `previous` refreshed to `image:new`, or dropped when it equals `active` | Yes (AR-006) |
| UC-007 | Switch off | setting | `startInstall` null; no automatic updates | Yes (C-8) |
| UC-009 | Image upgrade, newer image copy | state, image version | active → image, previous → old store | Yes |
| UC-009 | Image upgrade, older image copy | same | refreshed image reference only (no downgrade) | Yes |
| UC-009 | Server update with a new Node pin | state, catalog runners, `node/` | Node `<pin>` installed, node-runner shims rewritten, old `node/<v>` removed; offline → unchanged, retried | Yes (C-6) |
| UC-010 | New node / existing node | `docker volume inspect` | mount and storage line or neither | Yes |
| UC-011 | Upgrade, update, status | published `launcher-revision.json` | one line | Yes (C-9) |

- Checks run against real dependencies: RT-01…RT-04 in throwaway containers (`evidence/`). The store layout, both runner kinds, the private Node and the agy installer `--dir` were all exercised as uid 1000.
- Contract changes the validation caused:
  - SR-002: the native runner for Claude and Grok (RT-02); self-update switches in the shim (RT-04).
  - SR-003, from the review's walks: no schema version; no per-copy record file; the private Node lifecycle; image references refreshed; the skipped-version rule; the port's settle type.

## Persisted Data / State Transition Decision (Mandatory When Persisted Data May Be Affected)

- Stored subject: the store (programs, ≈2.1 GB for five copies, up to ≈4 GB with previous copies kept, plus one Node of ≈180 MB) and `state.json` (well under 1 KB). The `AUTO_UPDATE_AGENT_RUNTIMES` setting key is unchanged.
- Code-model change: new data. No existing stored data changes shape.
- Normal reader and writer: `AgentRuntimeNodeInstalls` only (tolerant reader, exact writer, C-2).
- Required semantics: the invariants above. A missing or unreadable `state.json` reads as empty state: active becomes the image copies, and any store copies not referenced are pruned.
- Constraints: no credentials in the store. Agent runtime logins stay in the user's home folders, which the store never reads or writes. Re-downloading is acceptable (requirements: Data Continuity).
- Decision: `Discard or Rebuild`
- Rationale: the authoritative sources are the image and the vendors. A lost store is rebuilt by installing again. The only loss is a skipped-version note.
- Supports: REQ-007 (survives in the data folder), AC-008.

## Data-Flow Spine Inventory

| Spine ID | Scope | Use Case(s) | Attached At | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary End-to-End | UC-001, UC-002, UC-003 | - | Server start | Shims ready, `PATH` bound, before any agent runtime can start | `AgentRuntimeNodeInstalls` (via `prepareAgentRuntimeNodeInstalls`) | Everything AutoByteus starts finds the node's copies |
| DS-002 | Bounded Local | UC-009 | DS-001 at `AgentRuntimeNodeInstalls` | After start, in the background | State reconciled with the image and the Node pin; pruned | `AgentRuntimeNodeInstalls` | Image upgrades, pin changes |
| DS-003 | Primary End-to-End | UC-004, UC-005, UC-002, UC-013 | - | Update (page, notification or automatic pass) | Row `updated` or `failed`, from the installer's verified outcome | `AgentRuntimeStatusService` | The one update path, now with two installers |
| DS-004 | Primary End-to-End | UC-006 | - | "Use previous version" | Previous copy active | `AgentRuntimeStatusService` | Recovery a check cannot catch |
| DS-005 | Return-Event | UC-004, UC-007 | DS-003 at `UpdatePass` | Background pass | Notification record (auto updated, waiting, failed), kept after a skip | `UpdatePass` | Existing; now runs on image nodes |
| DS-006 | Primary End-to-End | UC-010 | - | `new-container` | Container args and storage text | launcher `container-config` | FU-004 |
| DS-007 | Primary End-to-End | UC-011 | - | `upgrade`, `update`, `status` | One printed line or nothing | launcher `core` | FU-009 |
| DS-008 | Return-Event | UC-009, UC-001 | DS-002 at `AgentRuntimeNodeInstalls` (each switch DS-002 makes) | Copies changed outside a row operation | The row re-checked | `AgentRuntimeNodeInstalls` publishes; `AgentRuntimeStatusService` handles | The page shows what now runs (AR-003) |
| DS-009 | Primary End-to-End | UC-001, UC-002, UC-007 | - | A check (`checkInBackground` from the pass, or `checkAll` from the page) finds a runtime not installed | Row `INSTALL` succeeded (re-checked) or failed with the reason | `AgentRuntimeStatusService` | The one path that installs a missing agent runtime and shows it on the row (AR-003) |

**Area:**

- Server:
  - `src/runtime-management/agent-runtimes/` (status service, strategy interface, types, process operation, new port and `UserInstalls`).
  - New `src/runtime-management/agent-runtime-installs/`.
  - `src/persistence/file/` (atomic writes).
  - `src/compositions/agent-runtime-status-composition.ts`, `update-notifications-composition.ts`, `build-studio-server.ts`.
  - `src/update-notifications/services/update-automation-settings-service.ts`, `update-pass.ts` (kept), `update-notification-records.ts` (kept), `src/update-notifications/domain/settings.ts`.
  - `src/api/graphql/types/agent-runtimes.ts`, `update-notifications.ts`.
  - `src/config/desktop-embedded-node.ts`.
  - `src/computers/computer-container-spec.ts`.
- Web: `components/settings/agent-runtimes/*`, `utils/ownNodeWindow.ts`, the Update checks card, `graphql/*`, `types/*`, localization.
- Image: `docker/Dockerfile.monorepo`, the docker README, `scripts/tests/server_docker_cli_smoke.py`.
- Launcher: `scripts/public/docker/**`, `scripts/tests/test_public_docker_launcher_*`.
- `GLOSSARY.md`.

## Primary Execution Spine(s)

- **DS-001:** `buildStudioServer → prepareAgentRuntimeNodeInstalls(policy, dataDir) → AgentRuntimeNodeInstalls.open() [sync: read state, find image copies on the start PATH, write the five shims] → process.env.PATH = <store>/bin + start PATH → (later compositions) → strategies resolve commands → shims`
- **DS-003:**
  - Shared start: `Agent Runtimes page / UpdatePass → AgentRuntimeStatusService.startUpdate | runUpdate → refusals (not installed, busy, agents running, VERSION_SKIPPED) → installer.startUpdate(strategy, executable, from, newest) → row operation UPDATE running (progress from latestLine)`.
  - User installs: `UserInstalls → RuntimeProcessOperation(vendor argv) → readVersion → outcome`.
  - Node installs: `AgentRuntimeNodeInstalls → [command queue] → ensure Node → RuntimePackageInstall into staging → staging check → rename → switch → shim check → prune | revert + skip → outcome`.
  - Shared end: `finished → status service: installed(v) → row succeeded (from → v), result updated | failed(e) → row failed (e), result failed → re-check the row`.
- **DS-004:** `page → GraphQL useAgentRuntimePreviousVersion → AgentRuntimeStatusService.startUsePrevious → refusals (busy, agents running, no previous) → installer.startUsePrevious → [command queue] swap, skip left, shim, read through shim → outcome → row USE_PREVIOUS succeeded → re-check`
- **DS-006:** `new-container → container-config: volume <node>-workspace exists? → mount, config-hash line and storage line | none of them`
- **DS-007:** `upgrade | update | status → launcher_revision_notice (3 s fetch of <source base>/launcher-revision.json) → revision > own → one line with the reinstall command | nothing`
- **DS-009:** `UpdatePass.checkDueSources → checkInBackground(kind) | page → checkAll() → read installed through the shim → not installed → installer.startInstall(strategy) → null: row stays not installed | operation → row INSTALL running (not awaited by the pass) → finished → installed(v): re-check | failed(e): row INSTALL failed(e) → retried at the next due check`

## Return Or Event Spine(s) (If Applicable)

- **DS-005 (existing), at `UpdatePass`:** `UpdatePass.update → runtimes.runUpdate → result → toReport (AUTO_UPDATED | AUTO_FAILED with reason | AUTO_WAITING) → UpdateNotificationService.recordOutcome → reconcile → change hub → web`.
  - **After a rollback (AR-001):**
    - The failed outcome carries "<N> did not start on this node; <M> is in use again." It is recorded as `AUTO_FAILED` on the record waiting for N.
    - At the next check, the source still reports latest N (C-11, `failedCheck`). `reconcileRecords` keeps the waiting record unchanged (`update-notification-records.ts:52-59`: same latest), so the failure stays.
    - At the next pass, the candidate is retried after the interval (`update-pass.ts:100-117`). `runUpdate` is refused `VERSION_SKIPPED`, `toReport` gets `skipped` and records nothing, so the record keeps `AUTO_FAILED`.
    - When N' > N appears, the record is replaced by "N' available" (`:52-59`), and the pass installs N'.
  - **After "Use previous version"** (`wentBack`): the source reports latest = installed (C-11). The record that was handled for N stays handled (`:62`), so no "N available" notice comes back for the version the owner left.
- **DS-008, at DS-002's switch in `AgentRuntimeNodeInstalls`:** `DS-002 switches a command's active copy → listener(kind) → AgentRuntimeStatusService.checkInBackground(kind) → row re-read through the shim`.
  - The listener is set by the status composition right after the status service is built.
  - An event before then is dropped without harm: rows start `notChecked`, and their first check reads the shim as it is.
  - Row operations (DS-003, DS-004, DS-009) never publish it; their own outcome drives the row.

## Bounded Local / Internal Spines (If Applicable)

- **DS-002, attached at DS-001 at `AgentRuntimeNodeInstalls`.** It runs after start, in the background, one command at a time, each in that command's queue (the same queue as DS-003, DS-004 and DS-009):
  1. Read the image copy's version (`--version`).
  2. Refresh every image reference in `active` and `previous` to that version. A reference to a vanished image copy is dropped; a dropped `active` falls to `previous`, else none.
  3. Drop `previous` when it equals `active`.
  4. Active `store:v`, image `w > v`, `w` not skipped: switch to the image, with previous `store:v`.
  5. Active store folder missing: switch to previous or the image.
  6. Node pin (C-6).
  7. Prune; remove `.staging`.
  8. For each switch, publish DS-008.
  - It installs no agent runtime; missing ones are DS-009's.
  - Why it matters: it carries UC-009's no-downgrade rule, AR-006's fresh references and the pin change.

## Spine Narratives (Mandatory)

| Spine ID | Short Narrative | Main Domain Subject Nodes | Governing Owner | Key Off-Spine Concerns |
| --- | --- | --- | --- | --- |
| DS-001 | At the very start of the server on an image node, the store writes a shim for each of the five commands from its state (or to the image copies), then puts its `bin` first on the server's `PATH`. Every agent runtime AutoByteus starts afterwards, and every shell an agent opens, runs the active copy. No version is read here; it is file work only, so the start is not delayed | policy, store, shims | `AgentRuntimeNodeInstalls` | atomic writes, finding commands on a `PATH` |
| DS-002 | In the background, the node brings its state up to date with the image (fresh image versions, a newer image wins, an older one never does) and with the server's Node pin, removes leftovers, and tells the status service which rows changed | state, image copy, store copy, private Node | `AgentRuntimeNodeInstalls` | private Node, prune |
| DS-003 | An update starts where it does today and is refused for the same reasons, plus a skipped version. The installer does the whole update and settles with a verified outcome. On a node with node installs, the newest version is installed beside the active one, checked, switched to, and checked again through the shim, as AutoByteus will run it; on failure the previous copy is switched back and the version skipped, before it settles. The status service applies one rule to the outcome for both kinds of installs | row, store copy, shim | `AgentRuntimeStatusService` | progress line, notification records |
| DS-004 | The owner goes back: the store swaps active and previous and skips the version he left until a newer one appears | row, state | `AgentRuntimeStatusService` | — |
| DS-005 | The pass records each automatic outcome on its notification; a rolled-back version keeps its failure there until a newer version replaces it | record | `UpdatePass` | — |
| DS-006 | A new Docker node gets no `<node>-workspace`; a node whose volume exists keeps it, with the same config hash and storage text | volume, config text | launcher | — |
| DS-007 | The launcher reads one small published file and prints one line if it is older | revision | launcher | — |
| DS-008 | A switch made at start is told to the status service, which re-reads that row | kind | `AgentRuntimeNodeInstalls` → status service | — |
| DS-009 | A check that finds an agent runtime missing asks the installer to install it, when installs are allowed; the row shows the install and its outcome, and a failure is retried at the next check | row, store copy | `AgentRuntimeStatusService` | — |

## Spine Actors / Main-Line Nodes

`AgentRuntimeNodePolicy` (functions), `AgentRuntimeNodeInstalls`, `AgentRuntimeStatusService`, `AgentRuntimeInstaller` (`UserInstalls` / `AgentRuntimeNodeInstalls`), `RuntimePackageInstall`, `UpdatePass`; launcher `container-config` and `core`.

## Ownership Map

```text
AgentRuntimeNodePolicy (src/runtime-management/agent-runtime-installs/agent-runtime-node-policy.ts; planned)
- Decides: install mode (node iff /opt/autobyteus/system-level exists); whether this node checks runtimes (desktop's own node, or node installs and not a temporary computer); whether installs and automatic updates default on (node installs and not temporary)
- Holds or writes: nothing (reads the marker file and two environment settings once)
- Used by: DS-001 (whether to prepare), update-notifications composition (DS-005 gate), settings default (UC-007), GraphQL install mode, AgentRuntimeNodeInstalls.startInstall (temporary)
- Does not own: the embedded-node fact (src/config/desktop-embedded-node.ts, kept), the setting values (UpdateAutomationSettingsService)

AgentRuntimeNodeInstalls (src/runtime-management/agent-runtime-installs/agent-runtime-node-installs.ts; planned; implements AgentRuntimeInstaller)
- Decides: active, previous and skipped per command; the whole node update, install and use-previous including their checks, rollback and skip (C-10); fresh image references, image-over-store at start, the private Node in use, what to prune (DS-002)
- Holds or writes: <store>/ (C-1, C-2, C-4, C-6), through its helpers and persistence/file; one queue per command
- Creates: version folders, shims, state.json, node/<v>
- Starts: package installs (RuntimePackageInstall), the private Node install, `--version` checks
- Publishes to: the copies-changed listener (DS-008), only for DS-002's switches
- Used by: DS-001, DS-002, DS-003 node branch, DS-004, DS-009
- Does not own: refusals and row state (status service), automatic-update scheduling (UpdatePass), the setting (UpdateAutomationSettingsService), command names (strategies and resolvers), the atomic write mechanism (persistence/file)

UserInstalls (src/runtime-management/agent-runtimes/user-installs.ts; planned; implements AgentRuntimeInstaller)
- Decides: today's behavior moved out of the status service: the newest version from strategy.readLatestVersion; the update as RuntimeProcessOperation(strategy.updateArgv(executable)) and its success rule (exit 0 and newer)
- Used by: DS-003 user branch (UC-013, Mac/Linux desktop)
- Does not own: refusals, row state

AgentRuntimeStatusService (src/runtime-management/agent-runtimes/agent-runtime-status-service.ts; existing, modified)
- Now: owns rows, refusals, the vendor update process and its success rule (beginUpdate :328-359), newest-version reads (check :273-305 via strategy.readLatestVersion)
- After: same rows and refusals, plus VERSION_SKIPPED (C-11); the newest version and every install operation through its injected installer; one rule for an operation's outcome in both modes; adds startUsePrevious and DS-009's install of a missing runtime; rows carry previousVersion, skippedVersion and the INSTALL / USE_PREVIOUS operations; handles DS-008 by re-checking the row
- Does not own: where copies live, how they are installed or verified (installer)

UpdateAutomationSettingsService (existing, modified)
- Now: isAutomatic absent → off (:74-81); settings expose desktopEmbeddedNode
- After: absent → AgentRuntimeNodePolicy.installsByDefault() for AGENT_RUNTIME; exposes checksAgentRuntimes from the policy

update-notifications-composition (existing, modified)
- Now: runtimes only when isDesktopEmbeddedNode()
- After: runtimes when checksAgentRuntimes()

UpdatePass, reconcileRecords (existing, kept): unchanged; DS-005's walk shows the new outcomes fit their rules

agent-runtime-status-composition (existing, modified)
- After: builds the installer (UserInstalls, or the AgentRuntimeNodeInstalls prepared in DS-001), passes it to the status service, binds isAutomatic to the setting, and sets the copies-changed listener to the status service right after building it

RuntimePackageInstall (src/runtime-management/agent-runtime-installs/runtime-package-install.ts; planned)
- Decides: the exact install command per source kind (npm --prefix with the private Node's npm; agy install.sh --dir), its environment (npm cache in the store, GROK_HOME in staging)
- Starts: one RuntimeProcessOperation (reused) per install
- Does not own: folder naming, checks, switching (AgentRuntimeNodeInstalls)

Atomic file writes (src/persistence/file/; existing, extended)
- Now: writeAtomicJsonSync (atomic-json-sync.ts:6)
- After: writeAtomicTextSync(destination, text, mode) in atomic-text-sync.ts owns temp file, fsync and rename; writeAtomicJsonSync serializes and calls it. State and shim writes use them; no other copy of the mechanism (AR-009)

Web presentation (agentRuntimesPresentation.ts, ownNodeWindow.ts; existing, modified)
- After: canUpdateHere(access, installMode) = own or NODE; offersUpdate not for a skipped version; offersUsePrevious(row); showsAgentRuntimeUpdates(window, settings, installMode) = checksAgentRuntimes and (own window or NODE)

Computers environment (computer-container-spec.ts environmentOf; existing, modified)
- After: adds AUTOBYTEUS_TEMPORARY_COMPUTER=1 for a run's (temporary) computer node only

Launcher container-config (bash and PowerShell; existing, modified): workspace mount, its config-hash line and its storage line only when the volume exists
Launcher core (bash and PowerShell; existing, modified): launcher revision notice
```

## Thin Entry Facades / Public Wrappers (If Applicable)

| Facade / Entry Wrapper | Governing Owner Behind It | Why It Exists | Must Not Secretly Own |
| --- | --- | --- | --- |
| `prepareAgentRuntimeNodeInstalls()` | `AgentRuntimeNodeInstalls` | The one call at the top of `buildStudioServer`: policy check, open, bind `PATH`, start DS-002; returns the installs or null | Any install decision |
| GraphQL `useAgentRuntimePreviousVersion` | `AgentRuntimeStatusService.startUsePrevious` | API | Refusals |

## Off-Spine Concerns Around The Spine

| Off-Spine Concern | Related Spine ID(s) | Serves Which Owner | Responsibility | Why It Exists | Risk If Misplaced On Main Line |
| --- | --- | --- | --- | --- | --- |
| Atomic file write (temp, fsync, rename; text with a mode) | DS-001…DS-004, DS-009 | `AgentRuntimeNodeInstalls` | state and shim writes, through `persistence/file` | A crash never leaves half a shim | A broken shim stops every agent of that runtime |
| Command lookup on a given `PATH` | DS-001, DS-002 | same | Find image copies on the start `PATH` (excluding the store's `bin`) | Image copy paths | Finding a shim as an image copy loops |
| Private Node install | DS-002, DS-003, DS-009 | same | Download, SHA-256 check against the pin, extract | JS runtimes and npm | — |
| Newest-version fetch | DS-003 | same | Registry `latest` and agy manifest via `fetchRuntimeSource` | No process for a read | — |
| Progress line | DS-003, DS-009 | status service | `RuntimeInstallOperation.latestLine()` | Page shows the step | — |

## Existing Capability / Subsystem Reuse Check

| Need / Item | Search Terms | Places Searched | Existing Holder(s) Found (`path:line`) | Decision | If New, Why Existing Holders Are Not Right |
| --- | --- | --- | --- | --- | --- |
| Run an install process with progress, time-out, cancel | process, spawn, operation | `runtime-management/agent-runtimes` | `runtime-process-operation.ts:24-88` | Reuse | — |
| Fetch a version source over HTTPS | fetch, source | same | `runtime-source-fetch.ts` | Reuse | — |
| Version compare and read | compare, semver | same | `runtime-version.ts` (`compareRuntimeVersions`, `extractRuntimeVersion`, `readRuntimeVersion`) | Reuse | — |
| agy manifest URL | manifest | `antigravity-agent-runtime-strategy.ts:15-24` | `antigravityManifestUrl` | Reuse (a lighter import is a review suggestion, kept as a residual note) | — |
| dsh package name | npm package | `deepseek-harness-identity.ts` | `DEEPSEEK_HARNESS_NPM_PACKAGE` | Reuse | — |
| Node-kind facts | embedded, image, system level, container | `src/config`, `docker/starter`, `server-addressing` | `desktop-embedded-node.ts`; starter's `system-facts.mjs` (outside the server's source tree); `runs-in-container.ts` (`/.dockerenv`, absent on WSL, a different fact) | Extend: the policy reads the image marker | — |
| Installing programs into a node's folder | install, extension | `extensions` | Extension Manager | Not reused | Signed AutoByteus extensions with their own contract; agent runtimes come from vendors |
| Atomic write | writeFile rename, atomic | `src/**` | `persistence/file/atomic-json-sync.ts:6` | Extend (`writeAtomicTextSync` with a mode; the JSON write uses it) | — |
| Settings default | isAutomatic | `update-automation-settings-service.ts:74-81` | same | Extend | — |
| Record behavior after a skip | reconcile, outcome | `update-notification-records.ts`, `update-pass.ts` | same | Reuse unchanged (DS-005 walk) | — |

## Main Domain Subject Naming Check

| Node / Subject | Current / Proposed Name | Name Is Natural And Self-Descriptive? | Same Meaning Everywhere? | Naming Drift Risk | Corrective Action |
| --- | --- | --- | --- | --- | --- |
| The capability | "node installs" / `agent-runtime-installs` | Yes | Yes: "agent runtime" everywhere, per `GLOSSARY.md:750-756`; "harness" only in the founder's quoted words and the name DeepSeek Harness | Low | New terms go into `GLOSSARY.md` (AR-008) |
| Opposite | "user installs" / `UserInstalls` | Yes | Yes | Low | Glossary |
| Port | `AgentRuntimeInstaller` | Yes | Yes | Low | — |
| Store, image/store/active/previous copy, agent runtime shim, skipped version, private Node | as in Terminology | Yes | Yes | Low | Glossary entries |
| Setting field | `checksAgentRuntimes` (replaces `desktopEmbeddedNode`) | Yes | Yes | Low; the old name would lie | Replace, do not alias |

## Ownership Overlap Check (Mandatory)

### Pass 1

| Pass | Item | Owners | Verdict | Owner Chosen | What Changes |
| --- | --- | --- | --- | --- | --- |
| 1 | "Does this node check and update runtimes?" | `update-notifications-composition.ts:36`, `update-automation-settings-service.ts` (`desktopEmbeddedNode`), web `ownNodeWindow.ts` | One owner | `AgentRuntimeNodePolicy` | The composition and settings ask the policy; the web reads `checksAgentRuntimes` |
| 1 | Newest version of an agent runtime | strategies' `readLatestVersion`; node installs' registry fetch | Separate owners | Node installs needs the version it can install (npm `latest`), which can differ from the GitHub tag or Claude channel; the installer port chooses one per mode | — |
| 1 | "Refused while agents run" | status service `:333` | One owner | status service | The installer never checks agents |
| 1 | Skipped version | state (store); update source | One owner of the fact | `AgentRuntimeNodeInstalls`; its meaning for updates and notifications is one rule in the status service (C-11) | — |
| 1 | Where an agent runtime is found | resolvers (F-18); the store's shims | One owner each | Resolvers decide the command name; the store decides what the name runs | No resolver changes |

### Pass 2

| Pass | Item | Owners | Verdict | Owner Chosen | What Changes |
| --- | --- | --- | --- | --- | --- |
| 2 | Install in progress (row busy) | status service row `operation`; store per-command queue | Separate owners | The row shows and refuses; the queue serializes the store's work. Every row-visible install goes through the status service (DS-009); DS-002 installs nothing | `installMissing` from DS-002 removed (AR-003) |

### Pass 3 (after ARCH-REV-001)

| Pass | Item | Owners | Verdict | Owner Chosen | What Changes |
| --- | --- | --- | --- | --- | --- |
| 3 | Update verification (REQ-005: check and rollback) | installer (pre-check, switch, skip); status service (post-switch read, revert decision) | One owner per mode | The installer settles a verified outcome; the status service applies one rule | `revertFailedSwitch` removed; vendor success rule moved into `UserInstalls` (AR-002) |
| 3 | Atomic write | `node-installs-state.ts`, `runtime-shim.ts`; `persistence/file/atomic-json-sync.ts:6` | One owner | `persistence/file` | Extended with a text write (AR-009) |
| 3 | Runner and entry per command | catalog C-5; `install.json` C-3 | One owner | Catalog | `install.json` removed (AR-005) |
| 3 | Version of a store copy | folder name; `install.json` | One owner | Folder name | as above |
| 3 | Vocabulary agent runtime / harness | `GLOSSARY.md:750-756`; design text | One word | "agent runtime" | Design and docs follow the glossary (AR-008) |

Pass 3 found nothing further when repeated.

## Ownership Boundaries

- The status service is the only entry for update, install, use-previous and row state. Nothing else calls the installer's `startUpdate`, `startInstall` or `startUsePrevious`.
- `AgentRuntimeNodeInstalls` is the only writer of `<store>/`. Nobody else reads `state.json`; the web gets the facts through GraphQL.
- The policy is the only reader of the image marker and `AUTOBYTEUS_TEMPORARY_COMPUTER`.
- `persistence/file` is the only owner of the atomic write mechanism.

## Boundary Encapsulation Map

| Authoritative Boundary | Internal Owned Mechanism(s) It Encapsulates | Upstream Callers That Must Use The Boundary | Forbidden Bypass Shape | If Boundary API Is Too Thin, Fix By |
| --- | --- | --- | --- | --- |
| `AgentRuntimeStatusService` | the installer, refusals, rows, the skipped rule | GraphQL, UpdatePass, available-runtimes (reads only) | GraphQL or UpdatePass calling the installer | Add a status-service method |
| `AgentRuntimeNodeInstalls` | state file, shims, folders, package installs, private Node, checks and rollback | status service (port), `prepareAgentRuntimeNodeInstalls` | Reading or writing `<store>` elsewhere; strategies pointing at store paths | Add a port method |
| `AgentRuntimeNodePolicy` | marker file, env | compositions, settings service, GraphQL, `AgentRuntimeNodeInstalls` | `existsSync('/opt/autobyteus/system-level')` elsewhere | — |
| `persistence/file` | temp, fsync, rename | state and shim writes | `fs.renameSync` copies in the new files | Extend the helper |

## Dependency Rules

| From (Owner: Path Or Module) | To (Owner: Path Or Module) | Used By | Allowed / Forbidden |
| --- | --- | --- | --- |
| `agent-runtimes/agent-runtime-status-service.ts` | `agent-runtimes/agent-runtime-installer.ts` (port, types only) | DS-003, DS-004, DS-008, DS-009 | Allowed |
| `agent-runtimes/user-installs.ts` | `agent-runtime-strategy.ts`, `runtime-process-operation.ts`, `runtime-version.ts` | DS-003 user | Allowed |
| `agent-runtime-installs/*` | `agent-runtimes/agent-runtime-installer.ts`, `agent-runtime-strategy.ts` (types), `runtime-process-operation.ts`, `runtime-version.ts`, `runtime-source-fetch.ts`, `agent-runtime-types.ts`, `antigravity-agent-runtime-strategy.ts` (`antigravityManifestUrl`), `deepseek-harness-identity.ts`, `persistence/file/*` | DS-001…DS-004, DS-009 | Allowed |
| `agent-runtimes/*` | `agent-runtime-installs/*` | — | Forbidden (back edge; the status service knows only the port) |
| `persistence/file/*` | anything in `runtime-management` | — | Forbidden |
| `compositions/agent-runtime-status-composition.ts` | both installers, policy, settings service | wiring | Allowed |
| `compositions/build-studio-server.ts` | `prepareAgentRuntimeNodeInstalls` | DS-001 | Allowed |
| `update-notifications/services/update-automation-settings-service.ts` | `agent-runtime-installs/agent-runtime-node-policy.ts` | UC-007 default, `checksAgentRuntimes` | Allowed |
| `agent-runtime-installs/*` | `update-notifications/*` | — | Forbidden (the automatic flag arrives as a function from the composition) |
| strategies / resolvers | `agent-runtime-installs/*` | — | Forbidden (they keep resolving by command name) |
| web components | GraphQL only | — | Allowed |

Contracts shared at runtime:

| Contract | Owner: Path | Files That Import It | Spine And Step |
| --- | --- | --- | --- |
| Shim path and `PATH` order | `AgentRuntimeNodeInstalls`: `agent-runtime-installs/agent-runtime-node-installs.ts` | none (every command resolver reaches it through `PATH`) | DS-001 |
| Copies-changed listener `(kind: AgentRuntimeKind) => void` | port: `agent-runtimes/agent-runtime-installer.ts` | `agent-runtime-node-installs.ts` (calls), `agent-runtime-status-composition.ts` (sets it to the status service) | DS-008 |
| `RuntimeInstallOperation` / `RuntimeInstallOutcome` | port: `agent-runtimes/agent-runtime-installer.ts` | both installers, status service | DS-003, DS-004, DS-009 |

Collaborators and process-wide bindings (Principle 13):

- The installer is passed to the status service's constructor from the composition.
- `AgentRuntimeNodeInstalls` receives `isAutomatic: () => boolean` from the composition and the policy as a function.
- The copies-changed listener is connected after construction, by the composition, right after the status service exists. Nothing is lost before then (DS-008), and a missing listener only means no early re-read, never a wrong row.
- `process.env.PATH` is changed once, by `prepareAgentRuntimeNodeInstalls`, as the first step of `buildStudioServer`. Before it, only the database, vault and migrations run (`server-runtime.ts:150-213`, confirmed in review). It is set and never undone, so it hides no loop.
- The policy caches its facts once per process, like `isDesktopEmbeddedNode`.

## Interface Boundary Mapping

| Interface / API / Query / Command / Method | Subject Owned | Responsibility | Accepted Identity Shape(s) | Notes |
| --- | --- | --- | --- | --- |
| `AgentRuntimeInstaller` (C-10) | installs of one node | newest version, update, install, use previous, copies, copies-changed | runtime kind (via strategy) | Two real implementations: different source, folder, check and rollback |
| `RuntimeInstallOperation.finished → RuntimeInstallOutcome` | one operation | the verified outcome; never rejects | — | One rule in the status service for both modes |
| `AgentRuntimeStatusService.startUsePrevious(kind)` | row | refusals + installer | runtime kind | New |
| GraphQL C-7 | — | — | `runtimeKind: String!` | Same identity as existing mutations |
| `writeAtomicTextSync(destination, text, mode)` | one file | atomic write | absolute path | Extends the existing owner |

## Interface Boundary Check

| Interface | Responsibility Is Singular? | Identity Shape Is Explicit? | Ambiguous Selector Risk | Corrective Action |
| --- | --- | --- | --- | --- |
| `AgentRuntimeInstaller` | Yes (installing and choosing copies) | Yes (runtime kind) | Low | — |
| `useAgentRuntimePreviousVersion` | Yes | Yes | Low | — |
| `agentRuntimeInstallMode` | Yes | N/A (node fact) | Low | — |
| `writeAtomicTextSync` | Yes | Yes | Low | — |

## Subsystem / Capability-Area Allocation

| Subsystem / Capability Area | Owns Which Concerns | Related Spine ID(s) | Governing Owner(s) Served | Decision | Notes |
| --- | --- | --- | --- | --- | --- |
| `runtime-management/agent-runtimes` | rows, refusals, port, user installs | DS-003, DS-004, DS-008, DS-009 | status service | Extend | |
| `runtime-management/agent-runtime-installs` | node installs, policy | DS-001, DS-002 | `AgentRuntimeNodeInstalls` | Create New | A distinct capability with its own persisted data |
| `persistence/file` | atomic writes | DS-001…DS-004 | store | Extend | |
| `update-notifications` | gate, default | DS-005 | UpdatePass, settings | Extend | |
| `computers` | temporary flag | UC-003 | environmentOf | Extend | |
| Docker image | image copies | UC-001…UC-003 | Dockerfile | Extend (after the marker) | |
| Launcher | FU-004, FU-009, FU-006 test | DS-006, DS-007 | container-config, core | Extend | |
| Web settings | page, card | UC-005…UC-007 | presentation | Extend | |

## Draft File Responsibility Mapping

See the final mapping. The draft split `agent-runtime-node-installs.ts` into store and decision files. The final keeps the decisions, checks and rollback in one owner and moves the layout, state codec and shim text into helpers. Atomic writes go to `persistence/file`.

## Reusable Owned Structures Check

| Repeated Structure / Logic | Candidate Shared File | Owning Subsystem | Why Shared | Redundant Attributes Removed? | Overlapping Representations Removed? | Must Not Become |
| --- | --- | --- | --- | --- | --- | --- |
| Copy reference `{ source, version }` | `node-installs-state.ts` (type + codec) | agent-runtime-installs | state, decisions, port answers | Yes | Yes (one shape for active and previous) | A path holder: paths derive from the layout |
| Command catalog | `agent-runtime-install-catalog.ts` | agent-runtime-installs | install, shim, newest source, entry, runner | Yes | Yes (`install.json` removed) | A second command resolver |
| Install operation and outcome | `agent-runtime-installer.ts` | agent-runtimes | both installers and the status service | Yes | Yes | A second result type beside `RuntimeUpdateResult` for the same meaning: `RuntimeUpdateResult` stays the status service's answer to its callers, built from the outcome |

## Shared Structure Tightness Check

| Shared Structure / Type / Schema | One Clear Meaning Per Field? | Redundant Attributes Removed? | Parallel / Overlapping Representation Risk | Corrective Action |
| --- | --- | --- | --- | --- |
| `state.json` | Yes | Yes (no schema version, no paths, no timestamps) | Low | — |
| Catalog entry | Yes | Yes | Low | — |
| `RuntimeInstallOutcome` | Yes | Yes | Low | — |
| GraphQL row additions | Yes | Yes | Low | — |

## Final File Responsibility Mapping

| File | Owning Subsystem / Capability Area | Owner / Boundary | Concrete Concern | Why This Is One File | Reuses Shared Structure? |
| --- | --- | --- | --- | --- | --- |
| `agent-runtime-installs/agent-runtime-node-policy.ts` | installs | policy | install mode, checks, defaults | One fact set | — |
| `agent-runtime-installs/agent-runtime-node-installs.ts` | installs | `AgentRuntimeNodeInstalls` | decisions, queues, port implementation, checks and rollback, DS-002 | One owner of the store's decisions | state, catalog, layout, shim |
| `agent-runtime-installs/prepare-agent-runtime-node-installs.ts` | installs | facade | open, bind `PATH`, start DS-002 | Start-time entry | — |
| `agent-runtime-installs/node-installs-state.ts` | installs | helper | state types, tolerant reader, exact writer (through `writeAtomicJsonSync`) | The persisted shape | `persistence/file` |
| `agent-runtime-installs/node-installs-layout.ts` | installs | helper | paths of C-1, staging, prune listing | The layout | catalog |
| `agent-runtime-installs/runtime-shim.ts` | installs | helper | shim text, `PATH` lookup excluding the store; writes through `writeAtomicTextSync` | The shim | catalog, `persistence/file` |
| `agent-runtime-installs/agent-runtime-install-catalog.ts` | installs | data | per-command source, entry, runner, switch, engine range | One table | — |
| `agent-runtime-installs/private-node.ts` | installs | helper | pin, download, verify, extract, which Node a shim uses | One concern | — |
| `agent-runtime-installs/runtime-package-install.ts` | installs | helper | install commands per source kind | One concern | `RuntimeProcessOperation` |
| `agent-runtimes/agent-runtime-installer.ts` | agent-runtimes | port | interface, operation, outcome, copies types | Port | — |
| `agent-runtimes/user-installs.ts` | agent-runtimes | `UserInstalls` | vendor commands and their success rule | Moved logic | strategy |
| `persistence/file/atomic-text-sync.ts` | persistence | atomic writes | `writeAtomicTextSync` | The mechanism | — |

## Applied Patterns (If Any)

- Port with two implementations (`AgentRuntimeInstaller`), each settling a verified outcome.
- Atomic switch by rename (shim, state).
- Versioned folders with a current pointer (the shim) and one kept previous. The starter does the same for server packages (`docker/README.md:557-569`); that is a precedent only, and no code is shared.

## Target Subsystem / Folder / File Mapping

| Path | Kind | Change | Owner / Boundary | Responsibility | Why It Belongs Here | Must Not Contain | Replaced By |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `autobyteus-server-ts/src/runtime-management/agent-runtime-installs/` | Folder | Add | node installs | files above | New capability | Strategies, row state, atomic-write copies | |
| `…/agent-runtimes/agent-runtime-installer.ts` | File | Add | port | C-10 | Beside its user | Node-install details | |
| `…/agent-runtimes/user-installs.ts` | File | Add | `UserInstalls` | vendor update, success rule, newest | Today's logic, moved | Refusals | |
| `…/agent-runtimes/agent-runtime-status-service.ts` | File | Modify | status service | installer instead of argv; one outcome rule; `VERSION_SKIPPED` and C-11; `startUsePrevious`; DS-009 install; DS-008 handler; row additions | | Store paths, mode branches | Vendor success rule (moved) |
| `…/agent-runtimes/agent-runtime-types.ts` | File | Modify | types | operations `install`, `usePrevious`; row `previousVersion`, `skippedVersion`; refusal `VERSION_SKIPPED` | | | |
| `…/agent-runtimes/agent-runtime-strategy.ts` | File | Keep | | `updateArgv`, `readLatestVersion` stay (user installs use them) | | | |
| `…/agent-runtimes/strategies/*.ts` | File | Keep | | unchanged | | | |
| `…/agent-runtimes/runtime-process-operation.ts`, `runtime-version.ts`, `runtime-source-fetch.ts` | File | Keep | | reused | | | |
| `src/persistence/file/atomic-text-sync.ts` | File | Add | atomic writes | `writeAtomicTextSync(destination, text, mode)` | The existing owner's folder | | |
| `src/persistence/file/atomic-json-sync.ts` | File | Modify | atomic writes | serializes and calls `writeAtomicTextSync` (mode 0600 as today) | | Its own temp/rename copy | |
| `src/compositions/agent-runtime-status-composition.ts` | File | Modify | wiring | choose installer, bind `isAutomatic`, set the copies-changed listener | | | |
| `src/compositions/build-studio-server.ts` | File | Modify | wiring | `prepareAgentRuntimeNodeInstalls` first; pass installs to the composition | | | |
| `src/compositions/update-notifications-composition.ts` | File | Modify | gate | policy `checksAgentRuntimes()` | | | `isDesktopEmbeddedNode()` gate |
| `src/update-notifications/services/update-automation-settings-service.ts` | File | Modify | settings | default from policy; `checksAgentRuntimes` | | | `desktopEmbeddedNode` field |
| `src/update-notifications/domain/settings.ts` | File | Modify | docs comment | "absent = the node's default" | | | |
| `src/update-notifications/services/update-pass.ts`, `update-notification-records.ts`, `runtime-update-source.ts` | File | Keep | | unchanged (DS-005 walk) | | | |
| `src/api/graphql/types/agent-runtimes.ts` | File | Modify | API | C-7 | | | |
| `src/api/graphql/types/update-notifications.ts` | File | Modify | API | `checksAgentRuntimes` | | | `desktopEmbeddedNode` |
| `src/config/desktop-embedded-node.ts` | File | Keep | | still the embedded fact (policy reads it) | | | |
| `src/computers/computer-container-spec.ts` | File | Modify | environment | temporary flag | | | |
| `autobyteus-server-ts/docker/Dockerfile.monorepo` | File | Modify | image | After the marker: private Node 24.24.0 (pinned SHA-256) and dsh into `/opt/autobyteus/agent-runtimes/`, a `/usr/local/bin/dsh` wrapper, and `/etc/profile.d/autobyteus-agent-runtimes.sh`, which puts `/home/autobyteus/data/agent-runtimes/bin` first for login shells. `--version` is checked at build | Image content the server does not need (T-1) | Anything before the marker | |
| `autobyteus-server-ts/docker/system-level.json` | File | Keep | | level 3 unchanged | | | |
| `autobyteus-server-ts/docker/wsl/Dockerfile.wsl` | File | Keep | | inherits | | | |
| `autobyteus-server-ts/docker/README.md` | File | Modify | docs | five agent runtimes, the store, disk | | | "ZCode and DSH are not included" |
| `scripts/tests/server_docker_cli_smoke.py` | File | Modify | test | five commands | | | four |
| `autobyteus-server-ts/docs/modules/agent_runtimes.md`, `update_notifications.md`, `deepseek_harness_runtime.md`, `computers.md` | File | Modify | docs | node installs (the contract above); gates; dsh in images; the temporary flag | | | |
| `GLOSSARY.md` (Agent Runtimes) | File | Modify | words | the Terminology entries | Project glossary | "harness" as a short form | |
| `autobyteus-web/components/settings/agent-runtimes/agentRuntimesPresentation.ts` | File | Modify | rules | `canUpdateHere`, `offersUpdate` (skipped), `offersUsePrevious`, texts | | | |
| `autobyteus-web/components/settings/agent-runtimes/*.vue` (manager and row) | File | Modify | UI | "Use previous version", install and skipped texts | | | |
| `autobyteus-web/utils/ownNodeWindow.ts` | File | Modify | rule | `showsAgentRuntimeUpdates` with install mode | | | |
| `autobyteus-web/graphql/*`, `types/*`, `generated/graphql.ts`, the five spec files using `desktopEmbeddedNode` | File | Modify | API | C-7 | | | |
| `autobyteus-web/localization/messages/{en,zh-CN}/agentRuntimesSettings.ts` (+ Update checks texts) | File | Modify | texts | "agent runtime" wording | | | |
| `scripts/public/docker/autobyteus-docker.d/bash/container-config.sh`, `powershell/ContainerConfig.ps1` | File | Modify | launcher | FU-004: mount, config-hash line and storage line only when the volume exists | | | |
| `scripts/public/docker/autobyteus-docker.sh`, `autobyteus-docker.ps1`, `…/bash/core.sh` (or `commands.sh`), `…/powershell/Core.ps1` | File | Modify | launcher | revision constant, notice | | | |
| `scripts/public/docker/launcher-revision.json` | File | Add | launcher | C-9 | | | |
| `scripts/tests/test_public_docker_launcher_revision.py` | File | Add | test | constant = file, hash current, notice | | | |
| `scripts/tests/test_public_docker_launcher_ports_pwsh.py` (or a case in the existing suite) | File | Add | test | runs the port selection under pwsh; skips without pwsh | | | |
| `scripts/tests/test_public_docker_launcher_*.py` | File | Modify | tests | FU-004 cases (fake docker) | | | |

## Folder Boundary Check

| Path / Folder | Intended Structural Depth | Ownership Boundary Is Clear? | Mixed-Layer Or Over-Split Risk | Justification |
| --- | --- | --- | --- | --- |
| `agent-runtime-installs/` | Main-Line Domain-Control + its private helpers | Yes | Low | Small capability; helpers are private to it; atomic writes are not in it |
| `agent-runtimes/` | Main-Line Domain-Control | Yes | Low | Gains only the port and `UserInstalls` |
| `persistence/file/` | Persistence-Provider | Yes | Low | Gains one sibling |

## Derived Layering (If Useful)

`GraphQL / UpdatePass → AgentRuntimeStatusService → AgentRuntimeInstaller (UserInstalls | AgentRuntimeNodeInstalls) → process / files (persistence/file)`

## Legacy Removal Policy (Mandatory)

- Obsolete paths in scope:
  - the desktop-only runtime gate in the composition
  - the `desktopEmbeddedNode` settings field and its web use
  - the web comment "a Docker node's runtimes live in its image"
  - the docker README's "DSH not included"
  - the vendor success rule inside the status service (moved, not duplicated)
- Compatibility wrappers or dual paths kept: `None`. User installs are not legacy; they are the supported Mac/Linux path (UC-013).

## Removal / Decommission Plan (Mandatory)

| Item To Remove / Decommission | Why It Becomes Unnecessary | Replaced By Which Owner / File / Structure | Notes |
| --- | --- | --- | --- |
| `const runtimes = isDesktopEmbeddedNode() ? …` | Policy decides | `checksAgentRuntimes()` | |
| GraphQL `desktopEmbeddedNode` and `UpdateAutomationSettings.desktopEmbeddedNode` | Name no longer true | `checksAgentRuntimes` | Web, generated types and specs updated in the same change |
| Vendor argv building and success rule inside `beginUpdate` (`:336-358`) | Moved | `UserInstalls` | |
| `canUpdateHere = access === 'own'` | Node installs update from any window | `canUpdateHere(access, installMode)` | |
| The temp/fsync/rename body of `writeAtomicJsonSync` | One mechanism | `writeAtomicTextSync` | Behavior unchanged |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate Compatibility Mechanism | Why It Was Considered | Rejection Decision | Clean-Cut Replacement / Removal Plan |
| --- | --- | --- | --- |
| Keep `desktopEmbeddedNode` beside `checksAgentRuntimes` | Old web builds | Rejected | Web and server ship together; a remote node and the desktop each serve their own web |
| Raise the system level and move all five agent runtimes into the image's after-marker copies | Cleaner image | Rejected for this ticket (T-1, FU-001, FU-002) | — |
| Let the vendor's own updater keep updating image copies on root Docker nodes | Today's accidental behavior | Rejected | Switches in the shim; the node updates |
| A `schemaVersion` in `state.json` | Future changes | Rejected (Data Migration Guideline) | Shape recognized by structure |

## Concrete Examples / Shape Guidance (Mandatory When Needed)

| Topic | Good Example | Bad / Avoided Shape | Why The Example Matters |
| --- | --- | --- | --- |
| Finding the active copy | Every resolver keeps `codex` / `which claude`; the shim decides | Strategies reading `state.json` or store paths | One owner of where copies live |
| Update on two modes | `const outcome = await installer.startUpdate(…).finished; row ← outcome` | `if (nodeInstalls) { read; if (v !== N) installer.revert(N) }` in the status service | Verification has one owner per mode |
| Old-image node | Server update → first check → DS-009 installs dsh into the store, shown on the row | Requiring a new image or a system-level raise | Windows cannot get a new image |
| No downgrade | image 2.1.340 vs store 2.1.346 → store stays; `previous = image` refreshed to 2.1.340 | Image always wins after upgrade; a stale `previous = image:2.1.330` | REQ-007, REQ-006 |
| Failure stays visible | record "N available, automatic update failed: N did not start…" until N' appears | latest filtered to installed → record deleted | AC-005 |

## Change / Refactor Sequence

1. `persistence/file`: `writeAtomicTextSync`; the JSON write uses it.
2. Port, `RuntimeInstallOperation` and outcome, and `UserInstalls`. Move the vendor logic and its success rule; the status service uses the port and the one outcome rule. Existing tests stay green.
3. Policy; gate and settings default; GraphQL `checksAgentRuntimes`; web rule.
4. Node installs:
   - The catalog, layout, state, shim, private Node, package install, `AgentRuntimeNodeInstalls` (update, install, use previous, DS-002) and prepare.
   - Wire them into `buildStudioServer` and the composition, with the copies-changed listener.
5. Status-service additions: C-11, use previous, DS-009, rows, the DS-008 handler; GraphQL C-7; the web page.
6. Computers' temporary flag.
7. Image: after-marker dsh, Node and `profile.d`. `check-system-level.mjs` must still print level 3 unchanged. Five-command smoke.
8. Launcher: FU-004, FU-009, FU-006 test.
9. Docs and `GLOSSARY.md`.

## Key Tradeoffs

- **T-1, the image's system part stays untouched.**
  - Raising the level would refuse new server packages on every existing image. Windows nodes cannot get a newer image, so they would stop updating entirely (F-13).
  - So the new image content (dsh and its Node) goes after the end-of-system-part marker. That is honest only because the server never depends on it: on an image without it, DS-009 installs dsh into the store. A validation case proves this on today's level-3 beta image. The review confirmed that the hash covers only the part up to the marker.
  - Cost: the image keeps four agent runtimes on Node 22 in system folders. Long-lived nodes may also hold newer store copies (≈1.2 GB of image copies superseded).
  - FU-001 and FU-002 record the way out.
- **T-2, the store lives in the data folder, not the home folder.** The data folder persists on every long-lived image node and is AutoByteus's own (F-15). The home folder holds the vendors' logins, which the store must not touch.
- **T-3, the newest version comes from the install source.** It is npm `latest` or the agy manifest, not the GitHub tag or Claude channel the desktop uses, so the node never offers a version it cannot install.
- **T-4, the check is "starts and reports the version", twice, inside the installer.** Once in staging before the switch and once through the shim after it. A deeper protocol check would need sign-in or keys. "Use previous version" covers the rest (REQ-006).
- **T-5, one previous copy per agent runtime.** It bounds disk at about twice the store, and it is enough for "go back".
- **T-6, dsh follows npm `latest`** (DEC-009). Today that is 0.3.0-rc.1, the version the image bakes and the store installs. U-02 is validated with a real run.
- **T-7, a failed check skips its version for both paths** (C-11). A manual Update of the same version would fail the same check. A transient download failure sets no skip, so it is retried.
- **T-8, one private Node at a time.** JS copies move to a new pin at the next start, instead of each copy keeping the Node it was installed with. That bounds disk and keeps one Node to patch. It relies on the pin satisfying every catalog engine range, which a unit test holds.

## Risks

- **A vendor changes its installer or package layout.** The pre-switch check fails, and the previous copy stays. The catalog is one file to fix.
- **dsh 0.3.0-rc.1 breaks a real run (U-02).** It is found in validation with a test key, and the founder is asked before any key is used. If it fails, DEC-009 goes back to him.
- **agy's switch name (U-05).** Implementation confirms it. If wrong, agy could replace its own binary inside the version folder. The version read still reports the truth, and the shim remains the path.
- **A broken shim stops an agent runtime.** Writes are atomic and every switch is checked through the shim.
- **A newer dsh needs a Node newer than the pin.** Its pre-switch check may still pass while sessions fail. It is caught by "Use previous version" and by the engine-range test when the catalog's range is updated.
- **Disk:** up to ≈4 GB in the data volume. Documented (QR-003).
- **An agent runtime that spawns itself by name through `PATH`** finds the shim, which is the same copy.

## Design Walk (Mandatory)

| Walk (UC ID, or check) | Result | What Failed And What Changed |
| --- | --- | --- |
| UC-001 new image | Pass | |
| UC-001 old image (dsh via store) | Fixed (SR-003) | Installs moved out of DS-002 into DS-009, the one row-visible path; the row shows `INSTALL` running, then the version (AR-003) |
| UC-001 install fails | Fixed (SR-002, SR-003) | Row `INSTALL failed` with the reason, from the operation's outcome; retried at the next due check; no event before the listener is needed (AR-003) |
| UC-002 as `vncuser` | Pass | RT-01 as uid 1000 |
| UC-003 temporary | Fixed (SR-002) | Added C-8 for temporary only (a kept computer is not rebuilt) |
| UC-004 agents running | Pass | Refused at start; the kept previous copy covers an agent that starts during the install (AR-007 wording) |
| UC-004 bad version, row | Fixed (SR-003) | Verification and rollback inside the installer; one outcome rule (AR-002) |
| UC-004 bad version, notification | Fixed (SR-003) | `failedCheck` keeps latest N; `VERSION_SKIPPED` records nothing; `AUTO_FAILED` stays until N' (AR-001, DS-005 walk) |
| UC-004 Claude's cached path | Pass | Shims are always present, so the path never changes (F-18) |
| UC-005 from a remote window | Fixed (SR-002) | `canUpdateHere(access, installMode)` |
| UC-006 | Pass | `wentBack`: no "N available" notice comes back |
| UC-006 after UC-009 | Fixed (SR-003) | Image references refreshed or dropped in DS-002 (AR-006) |
| UC-007 | Fixed (SR-002) | Rule uses install mode; `startInstall` null when off |
| UC-009 image older than store | Pass | No downgrade |
| UC-009 in-place update with a new Node pin | Fixed (SR-003) | C-6 lifecycle (AR-005) |
| UC-010 existing node | Fixed (SR-002, SR-003) | Mount, hash line and storage line stay when the volume exists |
| UC-011 offline | Pass | |
| UC-012 | Pass | Skips without pwsh; validation runs it in the official PowerShell container |
| UC-013 Mac desktop | Pass | `UserInstalls`, the same success rule as today; no store, no `PATH` change; default off |
| `state.json` format | Fixed (SR-003) | No schema version; tolerant reader, exact writer (AR-004) |
| Overlap check settled | Pass | Pass 3 |
| Every dependency used by a step | Pass | `persistence/file` added |
| Inventory covers the area; removals replaced | Pass | `GLOSSARY.md`, `atomic-text-sync.ts` added |
| Citations | Fixed (SR-003) | `:328-359`, `:273-305` (AR-010) |

## Guidance For Implementation

- **Reproduction to start from:** `docker run --rm --entrypoint bash autobyteus/autobyteus-server:beta -lc 'command -v dsh || echo missing'` prints `missing` (investigation notes).
- **Probes** in `probes/` show working install commands for each source (npm `--prefix` with the private Node's npm; `install.sh --dir`; Node tarball and SHA-256). The probe's `install.json` and shim-writing code are illustrations; the contract above replaces them.
- **Do not change** anything above the end-of-system-part marker. `node scripts/server-package/check-system-level.mjs` must still pass at level 3.
- **U-05 is resolved by Google's own documentation** (https://antigravity.google/docs/cli/troubleshooting): `export AGY_CLI_DISABLE_AUTO_UPDATE=true` turns off agy's background self-updater, which otherwise updates its install directory, checks every 15 minutes and keeps a lock in `~/.gemini/antigravity-cli/updater/update.lock`. Use the value `true`, not `1` (no other value is documented). Claude Code documents `DISABLE_AUTOUPDATER=1`; Grok's `GROK_DISABLE_AUTOUPDATER` value is not documented, so implementation confirms what it accepts.
- **Keys:** none are needed for any of this. A full dsh run is validation's, with a test key from the vault, isolated, and only after asking the founder.
- **Tests:**
  - Server: unit and e2e tests with fake sources and fake CLIs for every row of the Data Contract Validation (AC-004…AC-007). They must include the notification state at and after the next check following a rollback (AR-001), the pin change and the image-reference refresh.
  - A throwaway container of today's beta image running the new server package shows that node installs get dsh (T-1's proof).
  - A WSL-image container run as `vncuser` (AC-002).
  - Launcher tests with fake docker (AC-010, AC-011).
  - The pwsh test (AC-012).
