# Design Spec: autobyteus-808, Shared folders and computers you manage

## Solution And Approval Basis

- Current solution revision ID: `SR-027` (SR-018 passed ARCH-REV-002; SR-019 a size deviation; SR-020 UIS-006's owner, CRR-001 CR-5; SR-023 AC wording; SR-024 the failed Update's steps, CRR-005 CR-7; SR-025 update-failure recovery: the stamp's `"replacing"` marker and atomic writes, core's publish restore and leftover warning, Install clears `updateFailure` (Linux review AR27-005/006 of the shared contract; persisted-data contract change, so it goes to architecture review); SR-027 the Computer Engine role moves to extension contract version 4, because the host's side of contract 3 shipped in v1.5.16-beta.6 (DR-003, DEC-045))
- Approved requirements baseline: `SR-016` (requirements-doc.md and shared-folders-flow.md, approved 2026-12-12 by the Solution Designer under the founder's delegation, after validating the final mock), with the clarifications SR-017 adds (DEC-032…DEC-037, UC-023, UC-024; evidence and solution details within the approved direction, listed in the revision record).
- Behavior-defining supplements: `shared-folders-flow.md` (SR-016); the Product Team's mock, `autobyteus-web-design` branch `design/shared-folders-808` at `0ef290c6` (frozen). The Product Team closed its ticket on 2026-12-12: merged into the design repo's `personal` (`cf2251e8`; `0ef290c6` is its ancestor); nothing in the UI reference changed after `0ef290c6`. Its UI/UX spec and screenshots are at `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/shared-folders-808/`. Mock limits stated by the Product Team: OS windows are drawn stand-ins; the Computers tab's run computers come from fixtures; Books' window is a browser tab; the Nodes row shows "Starting…" without download progress (the progress is on the card); sizes, times and versions are illustrative.
- User approval of the design: **required by the Task** ("the founder approved requirements, design and mock"). Under the founder's standing rule of 2026-12-08 (global memory `founder-rule-architecture-pass-is-design-approval.md`: "if architecture reviewer approves, then it's approval"), the architecture reviewer's Pass is that approval. **State: Approved**: ARCH-REV-002 passed SR-018 (`507a322ab2`, 10/10) on 2026-12-12; under the founder's rule this is his design approval. The founder is told the data contract and the outcome in plain words.
- Design status: `Approved` (ARCH-REV-002 Pass of SR-018; ARCH-REV-003 Pass of SR-025, `dd98ab1d03`, 10/10, 2026-12-12, implementation notes 6–7; ARCH-REV-004 Pass of SR-027, `efa4fc5d82`, 10/10, implementation note 8).
- Canonical investigation notes: `tickets/in-progress/autobyteus-808-share-any-folder/investigation-notes.md` (architecture rows A-01…A-16 added with this spec).
- Authorities read (2026-12-12): `.claude/skills/solution-designer/references/design-principles.md` (in full); the project's `DESIGN.md` (worktree root, in full); `references/design-examples.md` Example 12 and Case Studies 1–12; `templates/design-spec-template.md`; `autobyteus-server-ts/docs/design/node_access_model.md` §1–3; `autobyteus-server-ts/docs/design/data_migration_guideline.md` §2; `GLOSSARY.md` "Computers"; `autobyteus-server-ts/docs/modules/extensions.md` (lifecycle, Computer Engine) and `computers.md` (outline).
- Project design-principle conflicts or discrepancies: none found. DESIGN.md rule 9's second exception (the extension contract) covers C-2. Corrected at SR-027 (DR-003): contract version 3's host side **has shipped** (v1.5.16-beta.6, beta.7 and beta.8 support `[1, 2, 3]` and send `{path, writable}`), although no Computer Engine package was ever published (none in the catalog of `autobyteus-extensions` main, no `computer-engine-*` tag). My SR-017 premise "contract v3 is unreleased" was checked against the engine package only, not against the released apps. So C-2's change is a new `contractVersion` 4, as the exception requires for a change an older AutoByteus cannot handle; it is not changed in place.

## Current-State Read

Today (`a8d348cd22`), a computer is an agent's temporary container in the Computer Engine's virtual machine (VM). Everything about it is owned by one class, `ComputerManager` (`src/computers/computer-manager.ts`), the only reader and writer of `<appData>/computers/computers.json` (`computer-records-store.ts:63`):

- **Folders.** An agent passes `sharedFolders: [{path, name}]` (`computer-tool-contract.ts:41-46`). `resolveSharedFolders` (`computer-inputs.ts:27-45`) checks each by path (`resolveGivenFolder`, `computer-folders.ts:32-61`) and requires it inside a root the VM mounts (`SHARED_FOLDER_ROOTS`, darwin `/Users`, `/Volumes`, `/private`, `computer-folders.ts:70-72`). The VM's folders are `engineHostFolders` = the roots read-only + the computers folder writable (`computer-folders.ts:91-95`), at the same paths inside the VM (C-2 without `mountPoint`). Container binds use host paths (`computer-manager.ts:362-367`).
- **Lifetime.** Every computer belongs to the run that created it (`requireOwned`, `computer-manager.ts:490-502`); it is removed by `destroy_computer`, after 30 minutes idle (`removeIdle`, `:278-294`), when its application asks (752), when the engine's provider stops (`engineStopping`, `:302-313`), and at the node's start (`sweepAtStart`, `:327-341`, which also removes every peer marked `computer`). Each engine start removes every container of this node (`removeLeftovers`, `computer-engine.ts:104-113`). The engine stops when the last record goes (`computer-manager.ts:475`). At most 4 computers (`COMPUTER_LIMITS.maxComputers`, `computer-settings.ts:7-12`).
- **The record** (`computer-records-store.ts:13-27`) has `createdByRunId` and states `starting | ready | removing`, no name, no folders.
- **With AutoByteus.** The creation reads a setup code from the computer's node over `docker exec` and exchanges it for an owner credential kept in memory for creation only (`computer-pairing.ts:57-91`), then pairs (`:114-133`). Its volumes are anonymous and go with it (`computer-manager.ts:368`, `computer-docker.ts:108-114`).
- **The app.** The Computers tab lists the viewed run's computers through `GET /rest/computers?runId` (`api/rest/computers.ts:9-19`, `ComputersPanel.vue`, `useRunComputers`). Settings → Extensions shows the engine's card (`ExtensionsManager.vue`); a core panel can sit inside a card (`VoiceMicrophonePanel`, `ExtensionsManager.vue:44`). A controlled node is a desktop node entry plus an owner credential kept by Electron (`nodeConnectService.ts`, `nodeCredentialStore.ts`); a node is added under control by its access code (`useAddWithAccessCode.ts`), and opened in its own window (`nodeListStore.openNode`, `openNodeWindow`).
- **The engine package** (`autobyteus-extensions@ac4ed3d`, `computer-engine/server/index.mjs`): `start {hostFolders}` rewrites the VM's `lima.yaml` from stopped with `location` + `writable` (`:166-193`, `:485-507`). `install` deletes and recreates the VM whenever any pin differs (`isSetUp` compares all four pins, `:262-268`; `setUp` calls `deleteVm`, `:405-437`). Its status text says "starts when an agent creates a computer" (`:69`); its page never reports its height (flow §7).

Constraints the target respects: Lima mounts are fixed while the VM runs (both OS; investigation notes); an option change on a kept mount point applies one start late (Mac P-1b, Linux P-2c); the VM can write the whole computers folder, so nothing the node trusts may live there (A-03); the node's stop is a forced VM stop within 5 s (DEC-023); DESIGN.md rule 7 (bad data contained), rule 9 (C-2 is the extension contract; its host side shipped with contract 3, so C-2's change is contract version 4, SR-027), rule 13 (contract first).

## Task Size And Architectural Risk (Mandatory)

- Task size: `Large`.
- Size rationale: three repositories (`autobyteus-workspace-superrepo`: server and web; `autobyteus-extensions`: the engine package; `autobyteus-skills`: the agents' `autobyteus-computers` skill). About 20 core files changed or added in `src/computers`, the agent tools, REST routes, route permissions and the extension manager; a new stored list; a reshaped stored record; a changed package contract; about 15 web files (two stores, the Shared folders and Computers panels, the Computers tab, the stopped tile, the card's confirms, the Electron picker, en/zh-CN texts); docs (computers.md, extensions.md, node_access_model.md, GLOSSARY.md, the skill).
- Architectural risk: `High`.
- Risk rationale: a security boundary changes (what the VM and each computer can read; refusals under every name of a folder, REQ-002); persistence (a new list, records moved out of the VM's reach and reshaped, a package stamp reshaped); a lifecycle state machine grows (kept computers survive engine and node restarts, which today's sweeps assume never happens); a node-access change (new owner routes, the app keeping a computer's owner credential); a package contract (C-2 `mountPoint`, in-place update) shared with the Linux build (autobyteus-27); concurrency of start/stop/delete with the serialized record tail.
- Escalation trigger: any of these in implementation or validation is a Design Impact back to the Solution Designer: Lima refusing `/host/r/…` or `/host/w/…` mount points; a kept computer's state lost through a path this design says keeps it; the in-place update needing to recreate the VM; the computer's node refusing its own access code exchange at `127.0.0.1:<port>`.

## Architecture Investigation Evidence

The raw log is the investigation notes, rows A-01…A-16. The decisions they support:

| Source | Reference | Observation | Design decision supported | Remaining uncertainty |
| --- | --- | --- | --- | --- |
| Code | A-01 `computer-folders.ts:32-95` | Refusals by path only; roots per OS; `engineHostFolders` | `computer-folder-refusals.ts` (identity-based); the list replaces the roots | — |
| Probe (read-only) | A-02 `probes/design/identity-check.mjs` | `/System/Volumes/Data~/.ssh` and `~/.ssh`: same (dev, ino), different `realpath` | REQ-002 compares (dev, ino) of the folder and every ancestor | Linux bind mounts: same mechanism, proved in AC-002 on Linux |
| Code | A-03 `computer-records-store.ts:63`; `computer-folders.ts:84-88` | `computers.json` is inside the folder the VM writes | Both lists move to `<appData>/computer-lists/` | — |
| Code | A-04 `computer-manager.ts:327-341`, `:475`; `computer-engine.ts:104-113` | Sweeps remove every computer and container; engine stops on last record | Kept computers spared by explicit rules; engine stops when none runs | — |
| Code | A-05 `computer-pairing.ts:57-91` | Setup code read over `docker exec`; owner credential in memory | `readSetupCode` reused for the access code (DS-012) | — |
| Code | A-06 `autobyteus-web/composables/useAddWithAccessCode.ts`; `utils/accessCode.ts`; `electron/nodeAccess/*` | Add-by-code makes a desktop entry and stores the owner credential | "Controlled" = the existing desktop path, fed a code from the host | — |
| Code | A-07 `autobyteus-web/electron/server/backendPortAvailability.ts` | The embedded node's port is fixed (a conflict is an error) | A kept computer's link to its host survives restarts | — |
| Code | A-08 `remote-collaboration/settings/peer-directory.ts:153` | `changeAddress(nodeId, address)` exists | A rebuilt computer with a new node port updates its peer row | — |
| Code | A-09 `extensions/services/extension-manager.ts:68, 143-171, 520-533`; `extension-stopping-listeners.ts:7-8` | The stopping notice carries `{id, provides}`; `onRemoved` fires only after a Remove succeeded | Every stop stops kept computers; `onRemoved` forgets them (SR-018; SR-017's `reason` withdrawn) | — |
| Code | A-10 extensions `computer-engine/server/index.mjs:262-268, 405-459` | Any pin change recreates the VM | In-place update (DEC-022) in `install` | Image-pin change path: package test only (no release changes the image yet) |
| Evidence | A-11 `evidence/mac-p2/walk.log` | Kept home volume, `docker start`, rebuild, forced stop, in-place update all measured | The kept-computer mechanics | — |
| Code | A-12 `run-history/services/agent-run-history-catalog-service.ts:118`; `agent-run-history-index-record-types.ts` | `getCatalogRow(runId)` → `agentName`, `summary` | The list's agent label comes from the run catalog | A team member's run has no row of its own: label `null` |
| Code | A-13 `application-computers/studio-application-computer-service.ts:28-32`; `application-platform/runtime/build-application-platform-runtime.ts:110` | Application ownership of a run = the application run lookup | `isApplicationRun` from the same lookup, built before the computers | — (checked: `ApplicationRunLookupStore` needs only `ApplicationGlobalPlatformStateStore(appConfig)`, which opens the database per call and prepares its schema lazily, `application-global-platform-state-store.ts:44-55`; building it earlier is safe) |
| Code | A-14 `api/security/node-route-permissions.ts:78-97` | Only `/rest/computers` (exact) is an owner action | New routes need owner rows (NA-2) | — |
| Code | A-15 `autobyteus-application-sdk-contracts/src/application-computers.ts:22`; `application-computer-event-relay.ts:13` | Six removal reasons reach applications | No new reason reaches applications; Restart now reports `computer_engine_stopped` | — |
| Code | A-16 `credential-proxy/provider-relays/provider-relay-settings.ts`; `computer-manager.ts:370-378` | A computer's node gets the host's relay offer in its environment, fixed before its start | Part of a kept computer's applied spec: a change rebuilds it (DEC-032) | — |

## Intended Change

1. A **Shared folders list** the node keeps outside the VM's reach: `~/AutoByteus-Shared` (always shared, created when missing) and up to 10 added folders, each with one access. The VM gets exactly these folders (and the computers folder) at each engine start, each at a mount point core names (`vmPathOf`: access in the path). Agents choose only from the list.
2. **Kept computers**: the user's named computers (Plain or With AutoByteus) whose records, homes and node data survive stops, engine restarts, node restarts, folder changes, release changes and engine updates. Temporary computers keep today's behavior.
3. A node-wide **computers list** and actions over owner-only REST; the Computers tab shows the user's kept computers and the conversation's agents' computers.
4. A computer the user makes With AutoByteus is **paired and controlled**: the host gives the app an access code for it, and the app adds it through its existing add-by-code path.
5. The engine package: C-2 `mountPoint`, an **in-place update**, the status text, the page's `{resize}`.
6. The agent tools: `create_computer` folders by list name, `list_computers` (new), `run_in_computer` by `computerName`.

## Change Scope (Mandatory)

- In scope: UC-001…UC-007, UC-010…UC-018, UC-020…UC-022; UC-008, UC-009, UC-023, UC-024 passing through. Areas: `autobyteus-server-ts/src/computers/`, `src/agent-tools/computers/`, `src/api/rest/` (computers, shared folders), `src/api/security/node-route-permissions.ts`, `src/extensions/services/` (the stopping reason; SR-025: `updateFailure`, Install clears it), `src/extensions/packages/extension-package-installer.ts` (SR-025: publish restore, leftover warning), `src/extensions/domain/extension-description.ts` (SR-027: contract version 4), `src/compositions/computer-composition.ts` and the composition root's construction order, `src/application-computers/studio-application-computer-service.ts` (owner union); `autobyteus-web` stores, settings panels, the Computers tab, the extension card's confirms, the Electron picker, texts; `autobyteus-extensions/computer-engine/` and the packer's role check (SR-027); `autobyteus-skills/autobyteus-computers/SKILL.md`; docs.
- Derived consumers of changed structures (Principle 14):
  - `ComputerRecord` → `ComputerSummary` (`summaryOf`), the application service's `ownerOf`/`list` (reads the owner union; user-owned computers belong to no application), the lifecycle relay (unchanged filter), `desktopTarget` (unchanged: `ready` only), the idle sweep (kept → stop), the start sweep (kept spared), `notePeerActivity` (unchanged lookup by `node.nodeId`).
  - `HostFolder` (+`mountPoint`) → `ComputerEngineRole.start` (unchanged pass-through), the package's `hostFoldersOf`/`vmYaml`, and the Linux build's `mountPointOf` (autobyteus-27, informed directly).
  - The computers list payload → the engine page's Computers panel, the Computers tab, the Nodes page's Open for a kept computer's node, the Remove and Update confirms, the Restart now confirm.
  - The Shared folders payload → the Shared folders panel and the New/Edit computer folder pickers.
  - The engine stamp `engine.json` → the package's `isSetUp`, `status`, `start` (`vmYaml` image), `install`.
  - Refusal codes → the tool error results, the skill text, the UI messages (by code).
- Deliberately left alone: hot-adding folders to a running VM (FU-808-01); an in-app "allow this folder" prompt (FU-808-02); system updates inside the engine (FU-808-03); the Linux engine build (autobyteus-27; it takes C-2 as written here); Windows (autobyteus-792: the first start and "Your AutoByteus" were designed in the mock but are not built here); applications' computers (752: unchanged, listed without actions); agent packages (`docker cp`, unchanged); the first-pull wait of an agent's `create_computer` (autobyteus-802; this ticket's pull with progress is reused by it, not changed for it).
- Follow-ups: FU-808-01, FU-808-02, FU-808-03 (from requirements); none new from design.

## Terminology

No new project glossary is needed; `GLOSSARY.md` is the authority and gains these words in this change (Principle 9):

- **AutoByteus-Shared**: the folder `~/AutoByteus-Shared`, always shared, made by core when missing. Code: `sharedRoot`. Never "master folder" or "input folder".
- **Shared folders list** (UI "Shared folders"): AutoByteus-Shared plus the folders the user added. Code: `SharedFolders`; an entry is an **added folder** (`AddedFolder`). A folder inside AutoByteus-Shared is never an entry.
- **Access**: `"Read"` / `"Read, write"` in the UI; `writable: boolean` in code, stored data and C-2 (one meaning: the VM and the container may write).
- **Kept computer**: a computer the user made; code `owner.kind === "user"`. **Temporary computer**: an agent's; `owner.kind === "run"`. UI: the kept one shows its name; the temporary one a "Temporary" tag. "Keep" is not a verb in the product (DEC-026).
- **Kind**: `plain` / `autobyteus` in code (unchanged, `computer-lifecycle.ts:5-6`); "Plain" / "With AutoByteus" in the UI (DEC-030).
- **Applied** (folders, spec): what the running VM or a computer's current container was made with. **Waiting**: an added folder whose entry differs from what the running VM applied.
- **Controlled** (a kept computer With AutoByteus): this app holds its owner credential; **paired**: node-to-node trust (DEC-031). Existing words (GLOSSARY "Nodes").

## Use Cases And Production Paths (Mandatory)

| UC | Status | Current path (evidence) | Target path | Spines |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | tool → `resolveSharedFolders` by path within roots (`computer-inputs.ts:27-45`) → binds host path | tool → `SharedFolders.resolveForComputer` (list name or path inside an entry; refusals; pending) → binds `vmPathOf` | DS-001 |
| UC-002 | New | — | the user puts things in `~/AutoByteus-Shared` in Finder/Files; the agent names it (DS-001) | DS-001, DS-018 |
| UC-003 | New | — | UI picker → `POST /rest/shared-folders/added` → `SharedFolders.add` | DS-003 |
| UC-004 | New | — | UI Open/Copy path (Electron) and `DELETE /rest/shared-folders/added/:name` | DS-004 |
| UC-005 | New | — | as UC-001 with `{name}` | DS-001 |
| UC-006 | Changed | `engineHostFolders` roots + computers folder (`computer-folders.ts:91`) | `SharedFolders.hostFolders()` re-checked at each engine start, with `mountPoint` | DS-002 |
| UC-007 | Changed | `resolveGivenFolder` by path | `computer-folder-refusals.ts`: identity, never-list, credential names, at add, at each engine start and at each computer's (re)build | DS-001, DS-002, DS-003 |
| UC-008 | Passing through | virtiofs/9p live (P-1, P-2c) | unchanged; binds from the VM path | DS-001 |
| UC-009 | Passing through | each container its own binds (770 AC-003) | unchanged | DS-001, DS-008 |
| UC-010 | Changed | C-2 `{path, writable}` | C-2 `{path, writable, mountPoint}`; package `mountPointOf` | DS-002 |
| UC-011 | New | — | `PUT /rest/shared-folders/autobyteus-shared` / `PATCH …/added/:name` | DS-004 |
| UC-012 | New | — | waiting = entry ≠ engine's applied; Restart now = `POST /rest/computer-engine/restart`; Later = the engine stops when no computer runs | DS-004, DS-005 |
| UC-013 | New | — | `COMPUTER_SHARED_FOLDER_NOT_LISTED` with the place to add it; skill text | DS-001 |
| UC-014 | New | — | `SharedFolders.ensureSharedRoot` at the list's read and at each engine start | DS-018, DS-002 |
| UC-015 | New | `listForRun` only | `GET /rest/computers` (every computer, with owner label, folders, state, progress) | DS-006, DS-017 |
| UC-016 | New | — | `POST /rest/computers` → `createKept` → start (DS-008) | DS-007 |
| UC-017 | New | every sweep removes | kept: stop at idle/engine stop/node start; `stopped` record; start again by `docker start` or rebuild | DS-008, DS-009, DS-014, DS-015, DS-016 |
| UC-018 | New | `requireOwned` | `list_computers`; `run_in_computer {computerName}`; `isApplicationRun` refuses applications' agents | DS-013 |
| UC-020 | New | — | `PATCH /rest/computers/:id`; applied at its next start (rebuild) | DS-010 |
| UC-021 | New | — | `DELETE /rest/computers/:id` | DS-011 |
| UC-022 | New | node image = this release (`computer-images.ts:30-35`) | rebuild with the new image and the same named volumes | DS-008, DS-012 |
| UC-023 | Passing through (new ID) | 752: an application's runs create computers; `ready`/`removed` events; its page lists and shows them | unchanged; owner union `run`; never kept; listed on the engine page without actions | DS-001, DS-006 |
| UC-024 | Passing through (new ID) | a computer's screen in the Computers tab (`/ws/computer-desktop`, `desktopTarget`) | unchanged for running computers; a stopped kept computer shows the stopped tile | DS-017 |

UC-019 is withdrawn (DEC-026). UC-023 and UC-024 are added to the requirements as preserved behavior with this spec.

## Relevant Supplemental Task Artifacts

| Artifact | Purpose | IDs | Relationship | Status |
| --- | --- | --- | --- | --- |
| `shared-folders-flow.md` | the approved flow | all | the behavior each spine serves | Approved SR-016 |
| mock `0ef290c6` (frozen UI reference; an ancestor of the design repo's `personal`, final revision `cf2251e8`) | screens, texts (en/zh-CN, 160 keys each, plus `nodesPage.ts`), states | UC-002…UC-022 | the web files port its components and texts; its mock stores are replaced by real ones | Approved; design ticket closed and merged 2026-12-12 |
| `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/shared-folders-808/ui-ux-spec.md` | journeys UXJ-001…010, surfaces UIS-001…007, transitions TR-001…011, REQ/AC/DEC → screens | UC-002…UC-022 | the screen authority for the web build. Every surface UIS-001…UIS-007 has an owner in the file mapping (UIS-006, the empty Agents view in a computer's own window: `NodeAgentsEmpty.vue` in the Agents page, SR-020, DEC-039; UIS-007 is Windows, autobyteus-792). This design adds only texts in existing places (DEC-033, DEC-034, DEC-037, DEC-038: the access menu and the Remove dialog name the kept computers a change resets), listed under Guidance | Approved |
| `…/tickets/done/shared-folders-808/visual-references/` (VIS-001…VIS-064) | final screenshots, 1440 and 390 px, en and zh-CN, Mac and Windows | UC-003…UC-022 | the implementation and validation compare against them | Approved |
| `…/tickets/done/shared-folders-808/design-review-notes.md`, `ui-reference-runbook.md` (start page `/review-808`) | the review history; how to run the reference | — | context | — |
| `evidence/mac-p2/*`, `evidence/mac-p1/*` | measured mechanics | REQ-003, REQ-010, REQ-016, REQ-020, REQ-024, REQ-026 | contract checks (below) | evidence |
| `evidence/linux-p2b/*` | Linux facts, C-2 agreement | REQ-012 | C-2 shape | evidence |
| `probes/design/identity-check.mjs` | (dev, ino) on the Mac's second names | REQ-002 | refusal design | evidence (run 2026-12-12) |

## Task Design Health Assessment (Mandatory)

- Change posture: `Larger Requirement` (feature with security and persistence).
- Current design issue found: `Yes`.
- Structural triggers that fire, with the response:
  - **Data contract, Persisted-data transition** (Principles 3, 4): fire. Contract first, below; transitions decided per store.
  - **Several kinds or forms** (1): two owner kinds (run, user), two computer kinds (plain, autobyteus), two folder entry forms (`{name}`, `{path, name}`), three ways a computer stops (idle, user, engine). Each traced in the walk.
  - **Ownership overlap** (10): the refusal rule existed in the server and again in the mock (`refusalOf`, `writableAllowed`); "which folders the VM sees" moves from `engineHostFolders` to `SharedFolders`; agents' labels. Settled in the overlap check.
  - **Behavior by absence** (8): "the engine stops when the last record goes" decided stopping by absence of records; replaced by an explicit rule (no computer `starting | ready | stopping`). "A computer the start sweep does not know is removed" stays explicit (`keep` list passed in).
  - **Hidden dependency** (13): the computer tools reach the manager through `getProcessComputerManager` (existing binding; the new `list_computers` uses it the same way: the three conditions hold, as recorded in 739: bound before the server serves, a missing one throws). `isApplicationRun` must be passed in, not looked up.
  - **Ambiguous boundary** (12): `run_in_computer` would take "an ID or a name" in one field; split into `computerId` | `computerName` (exactly one). `{name}` in `sharedFolders` matches several subjects (an added folder, AutoByteus-Shared, a folder directly in AutoByteus-Shared): one explicit resolution order with an explicit ambiguity refusal (DEC-035).
  - **Responsibility overload** (15): `computer-manager.ts` (528 lines) would roughly double. Its pure parts move out (`computer-container-spec.ts`, `computer-views.ts`); the lifecycle stays in one owner because it is one serialized sequence over one store.
  - **Legacy cleanup** (16): `SHARED_FOLDER_ROOTS`, `withinSharedRoots`, `engineHostFolders`, `listForRun`, `useRunComputers`, the `?runId` route form, `resolveSharedFolders` are removed with their replacements.
- Deliberate deviations: one (SR-019, raised by implementation on 2026-12-12). `autobyteus-extensions/computer-engine/server/index.mjs` may exceed the implementation guardrail of 500 effective lines per source file, up to 580; SR-025 raises the bound to 600 for the stamp's marker and atomic write (C-D, AR27-005), a few lines in the existing sections. Why: extension contract §4 requires one self-contained server module (`scripts/lib/extension-package.mjs` packs only `server/index.mjs`). Core's `ServerPartHost.load` imports it as `index.mjs?load=N` so each Update gets fresh module state, and a sibling module would come from Node's module cache, so an Update would keep its old code. Splitting would mean changing the extension contract, the packer, the installer and core's loader in two repositories, only to reduce line count. The file holds one owner, the engine part's lifecycle. It is kept in labelled sections (pins and layout, set-up, in-place update, start and stop, status) with no section depending on a later one. Whether multi-file server parts should be allowed before contract v3 is released is FU-808-04. DESIGN.md is not changed: project rule files change only with the founder's yes.
- Root cause classification: `Boundary Or Ownership Issue` (the VM-writable folder holds the node's records; the user's decision about folders has no owner) and `Missing Invariant` (no computer survives a restart, assumed by three sweeps).
- Refactor needed now: `Yes`: records move out of the VM's reach; the folder owner is created; the sweeps take an explicit keep list.
- Evidence: A-01, A-03, A-04.
- Design response: as below.
- Intentional deferrals: none beyond the follow-ups.

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

- Contract location: this section; after implementation, `docs/modules/computers.md` (records, API, tools) and `extensions.md` (C-2, the stamp) carry it.
- Shown to the user: in the Solution Designer's message to the founder that hands this design to review (2026-12-12). No contract decision needs him (no migration of released data, no deletion of user data).

### C-A. The Shared folders list (stored)

`<appData>/computer-lists/shared-folders.json`, written only by `SharedFoldersStore` for `SharedFolders`.

| Field | Meaning | Written by | Read by |
| --- | --- | --- | --- |
| `sharedRoot.writable` | AutoByteus-Shared's access (`false` = "Read", the default) | `SharedFolders.setSharedRootAccess` (UI) | `resolveForComputer` (the bind's read-only flag), `view` |
| `added[].name` | the entry's name: 1–40 characters, letters of any language, digits, spaces, `-` (DEC-007); unique by `nameInComputer` | `SharedFolders.add` | `view`, `resolveForComputer`, kept records (`owner.folders`) |
| `added[].path` | the folder's real path when added (checked) | `add` | `hostFolders`, `resolveForComputer`, `view` (Open, Copy path) |
| `added[].writable` | its access | `add` (`false`), `setAccess` | `hostFolders`, `resolveForComputer`, `view` |

Not stored (derived at read, one owner each): `missing` (`stat` fails or refused now; `SharedFolders.view`), `waiting` (`SharedFolders.view` against `ComputerEngine.applied()`), `canBeWritable` (`computer-folder-refusals.ts`), the path of AutoByteus-Shared (`sharedRootPath(home)`).

Invariants: at most 10 `added`; no entry inside or containing AutoByteus-Shared, another entry, or a refused place (DEC-033); `writable: true` only where `canBeWritable` (REQ-014). A missing file is the default list (`sharedRoot.writable: false`, no added folder). An unreadable file: logged, the default list in memory, the file kept and not rewritten until the user changes the list (DESIGN rule 7, as `state.json` does).

```json
{ "sharedRoot": { "writable": false },
  "added": [
    { "name": "Tax 2025", "path": "/Users/u/Documents/Tax 2025", "writable": false },
    { "name": "Scans", "path": "/Volumes/Archive/Scans", "writable": true } ] }
```

### C-B. A computer's record (stored)

`<appData>/computer-lists/computers.json` (`{ "computers": [...] }`), moved from `<appData>/computers/` (A-03). Written only by `ComputerManager` (through `ComputerRecordsStore`).

| Field | Meaning | Written by | Read by |
| --- | --- | --- | --- |
| `computerId` | `cmp_<10 hex>` | create | everything |
| `owner` | `{kind:"run", runId}` (temporary) or `{kind:"user", name, folders: string[]}` (kept; `folders` = added-folder names and `"AutoByteus-Shared"`, the folders it should get) | create; `editKept` (name, folders) | `requireUsable`, list view, `ownerOf` (applications), `startKept` (desired spec) |
| `image` | the image its current container was made from | create; rebuild | rebuild decision (vs `images.<kind>()`), list view `newRelease` |
| `workspaceFolder` | host path of its workspace | create | spec (bind), start-failed cleanup |
| `screenPort` | loopback port its screen is published on | create; rebuild when taken | `desktopTarget`, spec |
| `node` | `null` (plain) or `{port, nodeId, runMemoryFolder}` | create; pairing; rebuild when the port was taken | spec, pairing, `notePeerActivity`, access code, list view `nodeId` |
| `applied` | the spec its current container was made with, beyond `image`/ports: `{folders: [{name, vmPath, writable}], environment}`; `null` when no container is known to match (before its first container, and from the step before a rebuild removes the old container until the step before `docker run` of the new one, so a start cut short at any point rebuilds next time) | the start sequence's steps (DS-008) | kept start's rebuild decision; list view (`appliedFolders`) |
| `createdAt`, `lastUsedAt` | as today | create; use | idle sweep, list order |
| `state` | `starting \| ready \| stopping \| stopped \| removing`; `stopping` and `stopped` only for kept | lifecycle steps (state machine below) | every step; engine stop rule |

`applied.environment` holds only the names and values the node already puts in a computer's environment today (the Chromium switch, the relay offer, the node settings; never a key, token or credential, data-contract §3.2 of 739).

Identities and relationships: `computerId` identifies a record, its container (`autobyteus-<computerId>`), its named volumes (`autobyteus-<computerId>-<part>`), its workspace folder and, for a computer With AutoByteus, its peer (by `node.nodeId`; the peer's name is `computerId` for a temporary one and the kept name for a kept one). `owner.runId` refers to a run (not stored on the run's side). `owner.folders` refers to Shared folders entries by name; an entry removed from the list is dropped from every kept record's `folders` in the manager's next step (`SharedFolders` notifies its `onRemoved` listeners; the composition connects `ComputerManager.forgetFolder`). Between the two steps a kept record may name an entry the list no longer has: `resolveKept` leaves an unknown name out (as a missing folder, with the note), so that moment changes nothing a start does. A kept name is unique among kept records.

Kept state machine (bounded local spine DS-L1, governing owner `ComputerManager`):

```text
(create) → stopped → starting → ready → stopping → stopped
                       │                     ↑
                       └── start failed ─────┘   (kept: back to stopped, the reason shown; the record stays)
any of stopped | starting | ready | stopping → removing → (record gone)   (Delete)
any kept record → (record gone)                                           (the engine removed: DS-016b)
starting | ready | stopping → stopped                                     (Stop, Restart now, engine stop, node start)
```

Temporary records keep today's machine (`starting → ready → removing`). Every transition is a compare-and-set in the serialized tail, as today (AR-001 of 752).

**Start generation (kept computers; ARCH-REV-001 AR-001).** A kept record can return to `starting`, so the state alone cannot tell one start from the next. `ComputerManager` keeps in memory, per kept computer, a start generation (a number) and the promise of the sequence that holds it (`keptStarts: Map<computerId, {generation, settled}>`; in memory only: at a node start every kept record becomes `stopped`, DS-014).
- `stopped → starting` begins a new generation in the same step.
- Every later step of that start sequence is a compare-and-set on `state === "starting"` **and** its own generation. Stop, Restart now, the engine stopping (DS-016), the start sweep and Delete end the generation in the step that changes the record.
- A sequence checks its generation before each Docker call for its computer and again after it. When it finds its generation ended, it writes no record, makes no further Docker call except one: if it had created or started the container, it stops it (`whenRunning(docker.stop)`). It then settles and answers `COMPUTER_START_INTERRUPTED` ("The Computer Engine stopped while Research was starting: start it again.").
- A new start (or Delete) of the same computer waits until the previous sequence has settled before its first Docker call, so two sequences never act on one container.
- Temporary records never return to `starting`; their state-only check stays as today.

Examples:

```json
{ "computers": [
  { "computerId": "cmp_4e1a7c9b20", "owner": { "kind": "user", "name": "Research", "folders": ["AutoByteus-Shared", "Scans"] },
    "image": "autobyteus/chrome-vnc@sha256:665ba1…", "workspaceFolder": "/Users/u/.autobyteus/server-data/computers/cmp_4e1a7c9b20/workspace",
    "screenPort": 51234, "node": null,
    "applied": { "folders": [ { "name": "autobyteus-shared", "vmPath": "/host/w/Users/u/AutoByteus-Shared", "writable": false },
                              { "name": "scans", "vmPath": "/host/w/Volumes/Archive/Scans", "writable": true } ],
                 "environment": { "CHROMIUM_NO_SANDBOX": "1" } },
    "createdAt": "2026-12-12T09:00:00.000Z", "lastUsedAt": "2026-12-12T10:00:00.000Z", "state": "stopped" },
  { "computerId": "cmp_9d2b6f0e13", "owner": { "kind": "user", "name": "Books", "folders": ["Tax 2025"] },
    "image": "autobyteus/autobyteus-server:1.6.0", "workspaceFolder": "…/cmp_9d2b6f0e13/workspace", "screenPort": 51240,
    "node": { "port": 51241, "nodeId": "srv_…", "runMemoryFolder": "…/cmp_9d2b6f0e13/run-memory" },
    "applied": { "folders": [ { "name": "tax-2025", "vmPath": "/host/r/Users/u/Documents/Tax 2025", "writable": false } ],
                 "environment": { "CHROMIUM_NO_SANDBOX": "1", "AUTOBYTEUS_PROVIDER_RELAY_PEER": "srv_host…", "AUTOBYTEUS_PROVIDER_RELAYS": "anthropic,openai",
                                  "AUTOBYTEUS_TEMP_WORKSPACE_DIR": "/home/autobyteus/workspace", "AUTOBYTEUS_SERVER_HOST": "http://127.0.0.1:51241" } },
    "createdAt": "…", "lastUsedAt": "…", "state": "ready" },
  { "computerId": "cmp_7f3a91c2d4", "owner": { "kind": "run", "runId": "run-research-001" },
    "image": "autobyteus/chrome-vnc@sha256:665ba1…", "workspaceFolder": "…", "screenPort": 51250, "node": null,
    "applied": { "folders": [ { "name": "invoices", "vmPath": "/host/w/Users/u/AutoByteus-Shared/Invoices", "writable": false } ],
                 "environment": { "CHROMIUM_NO_SANDBOX": "1" } },
    "createdAt": "…", "lastUsedAt": "…", "state": "ready" } ] }
```

(The temporary computer's `applied.folders` is read by the list view, which shows its folders; its `environment` is written for the same shape and read by no decision. A temporary computer is never rebuilt.)

### C-C. Where the VM sees a folder (`vmPathOf`), and C-2

`vmPathOf(path, writable) = (writable ? "/host/w" : "/host/r") + path`, one function in `computer-folders.ts`. AutoByteus-Shared and the computers folder are always shared writable with the VM (`/host/w…`): "Read" inside AutoByteus-Shared is the container's read-only bind (REQ-003). A container's bind source is `vmPathOf(entry) + (the path below the entry)`. An access change gives the folder a new mount point, so it applies at the next start, never one start late (P-1b, P-2c).

C-2 (`start`'s input; the package boundary; **extension contract version 4**, SR-027, DEC-045):

```json
{ "hostFolders": [
  { "path": "/Users/u/AutoByteus-Shared", "writable": true, "mountPoint": "/host/w/Users/u/AutoByteus-Shared" },
  { "path": "/Users/u/Documents/Tax 2025", "writable": false, "mountPoint": "/host/r/Users/u/Documents/Tax 2025" },
  { "path": "/Users/u/.autobyteus/server-data/computers", "writable": true, "mountPoint": "/host/w/Users/u/.autobyteus/server-data/computers" } ] }
```

| Field | Meaning | Written by | Read by |
| --- | --- | --- | --- |
| `path` | the host folder (real path, checked at this start) | `SharedFolders.hostFolders` | package `vmYaml` (`location`) |
| `writable` | whether the VM may write it (host-enforced) | same | package `vmYaml` (`writable`) |
| `mountPoint` | its place in the VM (`vmPathOf`) | same | package `mountPointOf` (checks: absolute, under `/host/r/` or `/host/w/`, normalized, no `..`; else the start refuses), `vmYaml` (`mountPoint`) |

The answer (`{dockerCommand, dockerHost, dockerConfig}`) is unchanged.

The version boundary (SR-027, DR-003, DEC-045). Released apps v1.5.16-beta.6…beta.8 support contract versions `[1, 2, 3]`, take `provides: "computer-engine"` from version 3, and send `start` the 770 folders as `{path, writable}`, the broad roots, with no `mountPoint`. With this package at version 3, such an app finds the engine available, installs it, and every start is refused ("start refuses the mount point undefined"; `evidence/delivery/published-host.log`). An app-first release does not help, because installed apps read the same signed catalog. So:
- **Contract version 4** = version 3 plus, for the `computer-engine` role: `start`'s `hostFolders` are the folders the node lists (AutoByteus-Shared, the Shared folders list, the computers folder; never the broad roots), each with `mountPoint`. A released app (≤ 3) shows the engine as "Needs a newer AutoByteus" (`newerAutoByteus`) before Install; nothing is installed.
- Core: `SUPPORTED_CONTRACT_VERSIONS = [1, 2, 3, 4]`; `ROLE_CONTRACT_VERSION["computer-engine"] = 4`. A version-3 description that names `computer-engine` provides no role, as a version-2 one does today. None was ever published; this only affects developer and test packages of 770.
- The package: `extension.json` `contractVersion: 4`. The packer (`scripts/lib/extension-package.mjs`) accepts `provides: "computer-engine"` only from version 4. The catalog entry, when the engine is published (not in this ticket: no release), carries 4.
- The engine does not guess a `mountPoint` for a folder without one. Deriving it from `path` would accept the released apps' broad roots (`/Users`, `/Volumes`, `/private`…), which AC-004/AC-005 forbid. A start without `mountPoint` stays refused (unchanged).
- The Linux build (autobyteus-27) declares the same version 4 for the same C-2. It is told at 808's merge, with the final hashes (the founder's timing).
- Not affected: the stamp and the engine's data. The engine package was never published, so C-D and the persisted-data decisions below keep their "unreleased package" basis. Core's records, as released, keep theirs (`computer-records-store.ts`).

### C-D. The engine package's stamp (stored, package-internal)

`ctx.dir/engine.json`: `{ "pins": { "lima": <sha256>, "cli": <sha256>, "engine": <sha256> }, "image": { "file": <name>, "sha256": <sha256> } }`.

| Field | Meaning | Written by | Read by |
| --- | --- | --- | --- |
| `pins.lima`, `pins.cli`, `pins.engine` | the versions now set up, or `"replacing"` for a program an update has begun to replace (SR-025, AR27-005) | `install` (setUp or in-place update), last; the in-place update also before its first replacement | `isSetUp` (equal to this package's pins), `install` (what to update) |
| `image.file`, `image.sha256` | the Ubuntu image this machine was made from (DEC-022: kept; a new image applies only to a new install) | `setUp` only | `vmYaml` (the machine's `images`), `install` (keeps that file in `downloads/`) |

The stamp's rule (SR-025, AR27-005): **it never certifies a program that may already have been replaced.**
- Before the in-place update replaces anything (the first `lima.new`/`docker.new` rename, or the VM's start for a new engine), it rewrites the stamp with each program it is about to replace set to `"replacing"`, the others and `image` unchanged. `"replacing"` is a string, so the stamp stays valid (`readStamp`), and it equals no package's pin. Every version of the package, the old one restored after a failure and the new one, then reads "not set up": `status` gives `{ready:false, message: TEXT.notSetUp}` ("Not set up: update it again in Settings → Extensions.") and `start` refuses with the same text. The VM, its disk, the image and the kept computers are untouched.
- The next `install` (Update again, or Install after a lost package) finds a valid stamp, keeps the machine and runs `updateInPlace` for the `"replacing"` programs and any other changed one. It redoes each step, a failed guest step included, and writes the full stamp last.
- Every stamp write is atomic: write `engine.json.tmp`, then rename it over `engine.json`. A write cut short leaves the earlier stamp, never a torn file. So a kept machine is never taken for a fresh one; a torn file would make `install` run `clearUnfinished` and set the machine up again, deleting it.
- A failure before the marker (a download, a checksum) changes nothing: the installed version keeps working as before.

### C-E. The node's API for the app (crosses the node boundary; owner only)

All routes are owner actions (NA-7): `/rest/computers` and `/rest/computers/*`, `/rest/shared-folders` and `/rest/shared-folders/*`, `/rest/computer-engine/*` get rows in `isOwnerAction` (A-14). Refusals answer `{ code, message }` with HTTP 409 (state) or 400 (input); the codes are C-G's.

- `GET /rest/shared-folders` →

```json
{ "sharedRoot": { "path": "/Users/u/AutoByteus-Shared", "writable": false, "canBeWritable": true },
  "added": [
    { "name": "Tax 2025", "path": "/Users/u/Documents/Tax 2025", "writable": false, "canBeWritable": true, "missing": false, "waiting": "add" },
    { "name": "Photos 2019", "path": "/Volumes/Archive/Photos 2019", "writable": false, "canBeWritable": true, "missing": true, "waiting": null } ],
  "maxAdded": 10 }
```

  `waiting`: `"add"` (not in the running VM), `"access"` (in it with the other access), or `null` (engine stopped, or applied as listed). Reading makes AutoByteus-Shared when missing.
- `POST /rest/shared-folders/added` `{ path, name? }` → the entry, or `SHARED_FOLDER_REFUSED` with `reason` (`home | containsHome | credentials | library | appData | system | insideShared | insideAdded | containsAdded | notAFolder`) and `SHARED_FOLDER_NAME_TAKEN` (with a suggested name) / `SHARED_FOLDER_LIMIT` (10).
- `PATCH /rest/shared-folders/added/:name` `{ writable }` → the entry; `SHARED_FOLDER_NOT_WRITABLE_HERE` when `canBeWritable` is false.
- `DELETE /rest/shared-folders/added/:name` → 204 (the folder and its files stay; kept computers forget it).
- `PUT /rest/shared-folders/autobyteus-shared` `{ writable }` → the root entry.
- `GET /rest/computers` →

```json
{ "computers": [
  { "computerId": "cmp_4e1a7c9b20", "kind": "plain", "state": "stopped",
    "owner": { "kind": "user", "name": "Research" },
    "folders": ["AutoByteus-Shared", "Scans"], "appliedFolders": ["AutoByteus-Shared", "Scans"],
    "nodeId": null, "nodeAddress": null, "newRelease": null, "progress": null, "note": null },
  { "computerId": "cmp_9d2b6f0e13", "kind": "autobyteus", "state": "stopped",
    "owner": { "kind": "user", "name": "Books" }, "folders": ["Tax 2025"], "appliedFolders": ["Tax 2025"],
    "nodeId": "srv_…", "nodeAddress": "127.0.0.1:51241", "newRelease": "1.6.1", "progress": null, "note": null },
  { "computerId": "cmp_7f3a91c2d4", "kind": "plain", "state": "ready",
    "owner": { "kind": "run", "runId": "run-research-001", "agentName": "Research Assistant", "conversation": "Compare current navigation states", "application": null },
    "folders": ["invoices"], "appliedFolders": ["invoices"],
    "nodeId": null, "nodeAddress": null, "newRelease": null, "progress": null, "note": null } ],
  "limits": { "running": 4, "kept": 4 },
  "firstDownload": { "plain": false, "autobyteus": true } }
```

  `state`: the record's, with `starting` shown during a pull too; `progress`: `{ what: "desktop" | "autobyteus" | "release", version: string | null, doneBytes, totalBytes }` while its image downloads, else `null`; `note`: `null` or `{ code: "createdStopped" | "foldersLeftOut", names?: string[] }` from its last start (a kept computer started without a missing or waiting folder; one created while 4 run). `owner.application` is `{applicationId, name}` for an application's computer (UC-023: listed without actions). `firstDownload.<kind>`: no record of that kind has the current image of the kind (derived from records; a removed temporary computer's pull is not remembered, so the note may show once more than needed: accepted, it is a hint).
- `POST /rest/computers` `{ name, kind, folders: string[] }` → the computer (`state: starting`, or `stopped` with `note: createdStopped`); refusals `COMPUTER_NAME_INVALID`, `COMPUTER_NAME_TAKEN`, `COMPUTER_KEPT_LIMIT_REACHED`, `COMPUTER_SHARED_FOLDER_NOT_LISTED`, `COMPUTER_ENGINE_UNAVAILABLE`, `COMPUTER_IMAGE_UNKNOWN`.
- `POST /rest/computers/:id/start` | `/stop` | `/restart` (kept); `POST /rest/computers/:id/close` (a temporary computer of a user's run: removed with `closed_by_user`; an application's computer: `COMPUTER_NOT_YOURS`).
- `PATCH /rest/computers/:id` `{ name?, folders? }` (kept) → the computer; a running one keeps running and shows `folders ≠ appliedFolders` until its next start.
- `DELETE /rest/computers/:id` (kept) → 204.
- `POST /rest/computers/:id/access-code` (kept With AutoByteus, running) → `{ accessCode }` (`abps_…`, the existing format: `{nodeId, address: "127.0.0.1:<node.port>", setupCode, expiresAt}`); `COMPUTER_NOT_READY` when not running.
- `POST /rest/computer-engine/restart` → 204 after the engine stopped (temporary computers removed, kept computers stopped).

The `?runId` form of `GET /rest/computers` is removed (clean cut): the Computers tab filters the one list.

### C-F. The agent tools (crosses the tool boundary)

- `create_computer.sharedFolders`: items `{ name }` or `{ path, name }`.
  - `{ name }` resolves, in this order, by `nameInComputer`: an added folder's name; `autobyteus-shared` (the whole folder); a folder directly inside AutoByteus-Shared (looked up on the disk now). Two matches (an added "Invoices" and `~/AutoByteus-Shared/Invoices`) refuse with `COMPUTER_SHARED_FOLDER_AMBIGUOUS`, naming both and asking for `{path, name}` (DEC-035).
  - `{ path, name }`: `path` must resolve inside an added folder or AutoByteus-Shared; `name` is its name in the computer.
  - Each gets the access of the entry it is in. Result items: `{ name, pathInComputer, access: "read" | "read, write" }`.
- `list_computers` (new, no arguments) → `{ computers: [{ computerId, name: string | null, kind, state: "starting" | "running" | "stopped", temporary: boolean, folders: string[] }] }`: the caller's own temporary computers, and the user's kept computers unless the caller is an application's run.
- `run_in_computer`: `computerId` **or** `computerName` (exactly one; both or neither: `COMPUTER_ARGUMENT_INVALID`). A stopped kept computer is started first.
- `destroy_computer`: `computerId` of the caller's own temporary computer; a kept computer refuses `COMPUTER_NOT_YOURS` ("… is the user's computer: only the user deletes it").

### C-G. Refusal codes

Added to `ComputerRefusalCode`: `COMPUTER_SHARED_FOLDER_NOT_LISTED`, `COMPUTER_SHARED_FOLDER_PENDING`, `COMPUTER_SHARED_FOLDER_AMBIGUOUS`, `COMPUTER_NAME_INVALID`, `COMPUTER_NAME_TAKEN`, `COMPUTER_KEPT_LIMIT_REACHED`, `COMPUTER_START_INTERRUPTED` (AR-001). `COMPUTER_LIMIT_REACHED` now means "4 computers are running". The Shared folders routes' codes (`SHARED_FOLDER_*`) live in `shared-folders.ts`. Messages name the folder or computer and what the user or agent can do (REQ-015 texts: "ask the user to add it in Settings → Extensions → Computer Engine → Shared folders"; PENDING: "the user added it; it is usable after the Computer Engine restarts (Restart now in the Computer Engine's settings, or when the running computers close)").

### C-H. The extension notices the computers use (node-internal, unchanged)

- `onStopping({id, provides})` (unchanged): every engine stop (Off, Update, Remove, Install again) stops kept computers and removes temporary ones (DS-016).
- `onRemoved({id, description, wasOn})` (existing, `extension-manager.ts:68`, called only after a Remove succeeded, `:170`): when `description.provides === "computer-engine"`, the kept computers are forgotten (DS-016b).
- SR-017's `reason` field is withdrawn (ARCH-REV-001 AR-003): with Remove's forgetting moved to `onRemoved`, every stop does the same for computers, so no stop needs to know why. `ExtensionManager` is not changed.

### C-I. Docker objects (crosses the Docker boundary)

- Container labels (unchanged): `autobyteus.computer=<computerId>`, `autobyteus.computer.host=<hostNodeId>`.
- Kept computers' named volumes, each created with both labels (`--mount type=volume,src=…,dst=…,volume-label=…`): plain `autobyteus-<id>-home` → `/home/vncuser`; With AutoByteus also `-data` → `/home/autobyteus/data`, `-root` → `/root`, `-server-packages` → `/home/autobyteus/server-packages` (the shipped Docker node's set, A-11). Temporary computers keep anonymous volumes.
- Pull progress: the Engine API `POST /images/create?fromImage=…` streamed over the engine's socket (`dockerHost`), summing each layer's `progressDetail.current/total` (Docker's documented JSON message stream).

### C-J. A failed Update, and the steps the card shows (SR-024, CRR-005 CR-7, DEC-042)

`ExtensionItem` gains one field, set and cleared exactly where `ExtensionManager.updateFailures` is today (`extension-manager.ts:132, 164, 455`):

| Field | Meaning | Written by | Read by |
| --- | --- | --- | --- |
| `updateFailure` | `{ version, message }` of this extension's last failed Update (the version it tried; the package's or core's error text), or `null`. It is cleared when an Update or an Install starts (SR-025: an Install after a lost package must not keep an earlier Update's failure) or the extension is removed. | `ExtensionManager.update` (catch); cleared by `update`, `install` and `remove` | the web card (the steps notice); `message` keeps today's "Update to x failed: …" text for every extension |

```json
{ "id": "computer-engine", "state": "installed", "installedVersion": "1.0.0",
  "message": "Update to 1.0.1 failed: The virtual machine did not start: … timed out after 180000 ms",
  "updateFailure": { "version": "1.0.1", "message": "The virtual machine did not start: … timed out after 180000 ms" } }
```

Which failures get steps: **every failed Update of the Computer Engine** (`provides === "computer-engine"`). The in-place update keeps the VM, its disk and the kept computers. It marks the stamp before it replaces anything and writes the full stamp last (C-D, SR-025), so retrying redoes every step (DS-015); the steps guide that retry. Depending on where the update stopped, the installed version either still works (it stopped before any replacement) or reads "Not set up: update it again" until an Update succeeds. The steps are true in both cases and do not promise either one. There is no per-failure list. The extension contract is unchanged (C-2/C-D; SR-019's bound as raised by SR-025, FU-808-04); the package's error text stays the detail line.

Publishing the new package (core, every extension; SR-025, AR27-006). `ExtensionPackageInstaller.swapIn(staged, packageDir)` keeps its steps: remove a leftover `package.old`; rename `package` → `package.old`; rename `package.new` → `package`; remove `package.old`. Two outcomes change:
- **The publish is refused** (the second rename fails): it renames `package.old` back to `package`, then throws the publish error. The Update fails as any Update does (`updateFailure`, the installed version's part started again when it is on). The restored package then reads the stamp the new package left (C-D) and shows "Not set up: update it again" when that stamp names newer programs; Update is offered and converges. If the restore also fails, it throws an error naming both. The extension then has no `package/`, so its item is `notInstalled`. Install downloads the package again, and its `install(ctx)` finds the valid stamp, keeps the machine and converges (C-D). Install clears the stale `updateFailure` (above).
- **The publish has happened and only removing `package.old` fails**: the swap succeeded. `swapIn` returns `{ leftover: <error text> }` instead of throwing. The manager logs "update: <id> <version> installed; the earlier package's folder could not be deleted: …" and the Update counts as successful (no `updateFailure`). The next `swapIn` removes the leftover first; if that fails, nothing has changed yet and that Update fails plainly.
The same `swapIn` serves Install (`runInstall`); there it has no `package` to set aside, so only the leftover outcome applies.

Owner of the steps: the web (`EngineUpdateSteps.vue`, the mock's amber box, UXJ-008), localized in core's texts like the card's other engine texts. The steps are on the engine card in Settings → Extensions, under the message line, while `updateFailure` is set:
- title: "The update to {{version}} did not finish. Nothing was deleted: your computers and their files are kept." (SR-025: no longer claims the installed version works, since after a replacement it does not until Update succeeds; the `installed` prop is dropped)
- 1. "Press Update again."
- 2. "If it fails again, restart this computer, then press Update again."
- 3. "If it still fails, copy the line above when you ask for help."
- zh-CN: see Guidance.

### Data Contract Validation

| UC | Flow step (refusals included) | Reads | Writes | Served? |
| --- | --- | --- | --- | --- |
| UC-014 | first list read; engine start | `~` | `~/AutoByteus-Shared` (mkdir if missing) | Yes |
| UC-003 | add `/opt/data` | list, refusal rules, (dev, ino) of protected folders | `added[]` | Yes |
| UC-003 | add the 11th; add `~/.ssh`; add inside AutoByteus-Shared; add inside "Tax 2025" | list | — (refusal with reason) | Yes (DEC-033 added `insideAdded`, `containsAdded` after the walk found a folder could get two accesses) |
| UC-011 | AutoByteus-Shared → "Read, write" | list | `sharedRoot.writable` | Yes: the VM mount is always writable; the next container's bind follows |
| UC-011/012 | "Tax 2025" → "Read, write" while the engine runs | list, `engine.applied()` | `added[].writable` | Yes: view `waiting: "access"`; agents get PENDING for it until the engine restarts (the running VM has it read-only at `/host/r…`) |
| UC-006 | engine start | list; each folder's check | `engine.applied` (memory) | Yes: a folder failing its check now is left out and shown `missing` |
| UC-001 | `{name:"tax-2025"}` | list, `applied` | container binds; record `applied.folders` | Yes |
| UC-001 | `{path: "~/Documents/Taxes"}` not in the list | list | — (NOT_LISTED) | Yes |
| UC-001 | a listed folder replaced by a link to `~/.ssh` | the check at use | — (INVALID) | Yes |
| UC-016 | New computer "Research", plain, [AutoByteus-Shared, Scans] | list (names exist), kept count, running count | record `stopped` → `starting` | Yes |
| UC-016 | 4 running | running count | record `stopped`, `note: createdStopped` | Yes |
| UC-017 | engine stops / node starts with "Research" running | records | `state: stopped` | Yes |
| UC-017 | Start "Research" (nothing changed) | record (`image`, `applied`), desired spec | `docker start`; `state` | Yes |
| UC-020 | Edit: add "Tax 2025"; then Start | `owner.folders`, list, applied | `owner.folders`; at start a rebuild; `applied` | Yes |
| UC-022 | node release 1.6.0 → 1.6.1; Start "Books" | `image` vs `images.node()` | pull with `progress: release`; rebuild with the same volumes; `image` | Yes |
| UC-022/REQ-025 | Books's node port taken at start | `node.port` | new ports; `peers.changeAddress`; record; list `nodeAddress` (the app updates its entry, DS-012) | Yes |
| REQ-025 | the app controls "Books" | record `node` | access code; desktop entry + credential (desktop's store) | Yes |
| UC-018 | an agent: `list_computers`; `run_in_computer {computerName:"Research"}` | records, `isApplicationRun` | start if stopped; `lastUsedAt` | Yes |
| UC-018 | an application's agent names "Research" | `isApplicationRun` | — (`COMPUTER_NOT_YOURS`) | Yes |
| UC-021 | Delete "Books" | record | `removing`; engine start if needed; container, volumes, peer removed; record gone | Yes |
| REQ-026 | Update with new Lima and Docker pins | stamp | `lima/`, `docker/` swapped; Docker in the VM; stamp | Yes |
| REQ-020 | Remove the engine | records | at the stop: temporary removed, kept stopped; after the Remove succeeded (`onRemoved`): kept records and peers forgotten | Yes (SR-018: forgetting moved to `onRemoved`; a Remove whose stop fails keeps them, AR-003) |
| UC-021 | Delete with the engine Off | record | record and peer gone; container and volumes left to the next engine start's `removeLeftovers(keep)` | Yes (SR-018, AR-002) |
| UC-017 | Restart now while "Research" starts; then Start | record, generation | first sequence ends (`COMPUTER_START_INTERRUPTED`); the second waits for it, then starts | Yes (SR-018, AR-001) |
| DEC-032 | the host's relay offer changes; Start "Books" | `applied.environment` vs desired | rebuild | Yes |

Checks run against real data and dependencies:
- (dev, ino) identifies `~/.ssh` under `/System/Volumes/Data/…` while `realpath` does not (A-02, read-only, this Mac, 2026-12-12).
- The kept-computer mechanics against the real Lima/vz VM and the desktop image: Mac P-2 (A-11): named home volume filled from the image; `docker start` after a forced VM stop; rebuild with the volume kept; in-place Lima and Docker update with the VM, volumes and image kept.
- C-2 with `mountPoint` under `/host`: Mac P-1 (`/host<path>`, a space included) and Linux P-2d. The `/host/r` and `/host/w` prefixes are two more path levels under `/host`; Lima's only rule on a mount point is "absolute, not a system path" (validate.go:186). Proved in the final Mac run (AC-001, AC-004).
- The access code with `127.0.0.1:<port>`: the app's reader accepts it (`utils/accessCode.ts:26`); the host already exchanges a setup code at that address today (`computer-pairing.ts:67`). Proved in the final Mac run (AC-026).
- Persisted data was not read from the user's `~/.autobyteus` (TESTING.md); the transitions below rest on the code.

Contract changes the validation caused: DEC-033 (refusals `insideAdded`, `containsAdded`); C-H's `reason` (SR-017; withdrawn in SR-018 for `onRemoved`); `applied` `null` across a rebuild and `COMPUTER_START_INTERRUPTED` (SR-018); `applied.environment` (DEC-032); `{name}`'s resolution order and AMBIGUOUS (DEC-035); `firstDownload` derived from records rather than a stored image cache.

## Persisted Data / State Transition Decision (Mandatory When Persisted Data May Be Affected)

- **`<appData>/computers/computers.json`** (released since 739: temporary records only, every one removed at the node's start, `sweepAtStart`). Decision: **`Discard or Rebuild`**. The new store at `<appData>/computer-lists/computers.json` starts empty; the old file is neither read nor deleted (it is inside the computers folder, which keeps workspaces). What it described is gone by design at every start: the containers are leftovers the engine's first start removes by label (DS-002's `removeLeftovers(keep = [])`), the peers marked `computer` are removed by the start sweep (no kept record names them). No migration code.
- **`<appData>/computer-lists/shared-folders.json`**: new. `Not Affected` (nothing before it; the list starts with AutoByteus-Shared "Read" and no added folder, as REQ data continuity says).
- **`ctx.dir/engine.json`** (written only by the unreleased 770 package: developer and test installs). Decision: **`Discard or Rebuild`**: a stamp without `image` reads as not set up; Install then sets the machine up again (`setUp`), as for an install cut short. No released install has this file.
- **Docker volumes** of temporary computers (anonymous) and the VM's images: unchanged.
- Data-migration checklist (guideline §2): 1 no migration; 2 the app starts and works with any of these files unreadable (each store contains it: logged, defaults in memory, the file kept); 3 shapes inspected: the released record shape (`computer-records-store.ts:13-27`) and the unreleased stamp; 4 old records: discarded by design; 5 atomic writes (`writeJsonFile`) as today; 6–8 N/A; 9 server tests for the unreadable files; 10 no rejected mechanism used.

## Data-Flow Spine Inventory

| Spine | Scope | UC | Attached at | Start | End | Governing owner | Why it matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | UC-001, 005, 007, 008, 009, 013, 023 | - | `create_computer` | the computer ready with its folders | `ComputerManager` | the agent path through the list |
| DS-002 | Primary | UC-006, 007, 010, 014 | - | the first computer to start | the VM running with exactly the list | `ComputerEngine` | VM visibility (security) |
| DS-003 | Primary | UC-003, 007 | - | Add folder | entry listed or refused | `SharedFolders` | the only way in |
| DS-004 | Primary | UC-004, 011, 012 | - | access / remove | entry changed; waiting shown | `SharedFolders` | restart semantics |
| DS-005 | Primary | UC-012 | - | Restart now | engine stopped | `ComputerManager` | the user's yes closes computers |
| DS-006 | Primary | UC-015, 023 | - | the engine page opens | the list shown | `ComputerManager` (view) | every computer, one picture |
| DS-007 | Primary | UC-016 | - | New computer | the computer starting or stopped | `ComputerManager` | kept creation |
| DS-008 | Primary | UC-017, 020, 022 | - | Start (user, agent) | the computer ready | `ComputerManager` | start vs rebuild |
| DS-009 | Primary | UC-017 | - | Stop, idle, engine stop | `stopped` | `ComputerManager` | kept never removed by stops |
| DS-010 | Primary | UC-020 | - | Edit | record changed | `ComputerManager` | applied at next start |
| DS-011 | Primary | UC-021 | - | Delete | record and peer gone; container and volumes now or at the next engine start; workspace kept | `ComputerManager` | works with the engine Off |
| DS-012 | Primary | REQ-025, UC-022 | - | a kept With-AutoByteus computer is ready (created, or Open its AutoByteus) | the app controls it; its window opens | `managedComputersStore` (web) | paired + controlled |
| DS-013 | Primary | UC-018 | - | `list_computers` / `run_in_computer` | command result | `ComputerManager` | agents on kept computers |
| DS-014 | Primary | UC-017 | - | the node starts | temporary gone, kept stopped | `ComputerManager` | survives restarts |
| DS-015 | Primary | UC-017, REQ-026 | - | Update | new engine, VM kept | `ExtensionManager` → package `install` | in-place update |
| DS-016 | Primary | REQ-020 | - | any engine stop (Off, Update, Remove, Install again) | temporary removed, kept stopped | `ComputerManager` | kept survive every stop |
| DS-016b | Primary | REQ-020 | - | a Remove of the engine succeeded | kept records and peers forgotten | `ComputerManager` | forget only when the engine is gone |
| DS-017 | Primary | UC-015, 024 | - | Open; the Computers tab | the tile shown or stopped tile | `ComputersPanel` (web) | one list in the tab |
| DS-018 | Bounded local | UC-014 | DS-003 at `SharedFolders.view`; DS-002 at `SharedFolders.hostFolders` | — | `~/AutoByteus-Shared` exists | `SharedFolders` | made when missing |
| DS-L1 | Bounded local | UC-016, 017, 020, 021 | DS-005, DS-007…DS-011, DS-013, DS-014, DS-016, DS-016b at each `ComputerManager` step | event | next state | `ComputerManager` | kept state machine |
| DS-L2 | Bounded local | UC-017 | DS-009 at `ComputerManager.startIdleSweep` | timer | idle kept stopped, idle temporary removed | `ComputerManager` | idle |
| DS-L3 | Bounded local | UC-016, 022 | DS-008 at `ComputerManager.prepareImage` | pull | progress map | `ComputerDocker` (stream) / `ComputerManager` (map) | download progress |
| DS-R1 | Return/event | UC-023 | DS-001 at `ComputerManager.updateStarting`; DS-L1 at removal | `ready`/`removed` | the application relay | `ComputerManager` | applications unchanged |
| DS-R2 | Return/event | UC-003, 004, 011, 012, 015 | DS-003, DS-004, DS-006 at the REST route | answer | the panels (poll) | the routes | UI freshness |

**Area:** server `src/computers/*` (manager, engine, engine role, docker, pairing, readiness, records store, folders, folder refusals, shared folders, shared folders store, container spec, views, images, lifecycle, calls, refusal, settings, inputs), `src/agent-tools/computers/*`, `src/api/rest/computers.ts`, `src/api/rest/shared-folders.ts`, `src/api/rest/index.ts`, `src/api/security/node-route-permissions.ts`, `src/extensions/services/extension-manager.ts`, `extension-stopping-listeners.ts`, `src/compositions/computer-composition.ts`, `build-studio-server.ts`, `src/application-computers/studio-application-computer-service.ts`, `application-computer-event-relay.ts` (keep), `src/application-platform/runtime/build-application-platform-runtime.ts`, `src/node-access/domain/access-code.ts` (keep, reused), `src/remote-collaboration/settings/peer-directory.ts` (keep), `src/run-history/services/agent-run-history-catalog-service.ts` (keep, read); web `stores/sharedFoldersStore.ts`, `stores/managedComputersStore.ts`, `components/settings/sharedFolders/*`, `components/settings/ExtensionsManager.vue`, `components/settings/extensions/ExtensionCard.vue`, `components/workspace/tools/ComputersPanel.vue`, `StoppedComputerTile.vue`, `DesktopTile.vue` (keep), `composables/useRunComputers.ts`, `composables/useAddWithAccessCode.ts` (keep), `stores/nodeListStore.ts`, `components/settings/nodes/NodeRow.vue`, `electron/application/electronApplication.ts`, `electron/preload.ts` (keep), `localization/messages/{en,zh-CN}/sharedFolders.ts`, `localization/messages/{en,zh-CN}/workspace.ts`; package `computer-engine/server/index.mjs`, `ui/index.html`, `extension.json`; skill `autobyteus-computers/SKILL.md`.

## Primary Execution Spine(s)

- **DS-001** `create_computer` → tool manifest (`computer-tool-manifest.ts`) → `ComputerManager.create(caller, input)` → `SharedFolders.resolveForComputer(given, engine.applied())` (refusals NOT_LISTED / PENDING / INVALID / AMBIGUOUS; each folder re-checked) → serialized: running count, record `starting` → `ComputerEngine.ensureRunning(keep)` (DS-002) → `prepareImage` (DS-L3) → `ComputerDocker.startContainer(spec from computer-container-spec)` → pairing (With AutoByteus) → `ComputerReadiness.waitForBrowser` → record `ready` + `applied`, announced (DS-R1).
- **DS-002** `ComputerManager` step → `ComputerEngine.ensureRunning(keep)` → `SharedFolders.hostFolders()` (ensure AutoByteus-Shared; each added folder re-checked; missing or refused left out) → `ComputerEngineRole.start(hostFolders)` → package `start` (`hostFoldersOf` → `mountPointOf` → `vmYaml` → `limactl start`) → `ComputerDocker.connect` → `applied = hostFolders` → `removeLeftovers(keep)` (containers and labelled volumes not in `keep`).
- **DS-003** "Add folder" → Electron `show-folder-dialog` (`openDirectory`, `createDirectory`) → `sharedFoldersStore.add(path)` → `POST /rest/shared-folders/added` → `SharedFolders.add` → `computer-folder-refusals.checkShareable` → limit, name, nesting (DEC-033) → `SharedFoldersStore.write` → view (`waiting` from `engine.applied()`).
- **DS-004** access / Remove → `PATCH`/`DELETE /rest/shared-folders/added/:name` or `PUT …/autobyteus-shared` → `SharedFolders.setAccess` / `remove` (each mutation serialized in `SharedFolders`' own tail: the limit, unique names and nesting are read-modify-write rules over one file) → store → view; after a remove, `onRemoved(name)` → `ComputerManager.forgetFolder(name)` drops it from kept records in its next step. In the UI, the access menu and the Remove dialog name the kept computers whose `folders` include this entry, and say they get the change at their next start with programs reset (DEC-038).
- **DS-005** Restart now (the confirm lists the running computers from DS-006) → `POST /rest/computer-engine/restart` → `ComputerManager.restartEngine()` → one serialized step: temporary running → claim removal (`computer_engine_stopped`); kept `starting | ready` → `stopping`, their start generations ended; `engine.stop()` enqueued in the step and awaited outside it (the tail is not held for the VM's stop) → temporary claimed records removed (no Docker call: their containers went with the VM) → a step: kept `stopping` → `stopped` → 204.
- **DS-006** the panel → `managedComputersStore.refresh` → `GET /rest/computers` → `ComputerManager.list()` → records + `runLabelOf(runId)` (run catalog) + `applicationOf(runId)` + progress map + `images` → `computer-views.ts` projection.
- **DS-007** "New computer" → `POST /rest/computers` → `ComputerManager.createKept({name, kind, folders})` → serialized: name rules, kept count, folder names exist in the list → record `stopped` → if fewer than 4 running: `startKept` (DS-008), else `note: createdStopped` → for With AutoByteus: the first start pairs (DS-008) → the app runs DS-012.
- **DS-008** Start (UI `POST …/start`, `run_in_computer`, Open, `restart`) → `ComputerManager.startKept(id)` → serialized: `stopped → starting`, running count, a new start generation (C-B) → waits for this computer's previous sequence to settle → `engine.ensureRunning(keep)` → desired spec (`computer-container-spec.keptSpec(record, SharedFolders.resolveKept(owner.folders, applied), images, relayOffer)`) → decision: `docker start` if the container exists and desired = applied (image, folders, environment) and its ports are free; else rebuild: `prepareImage` (DS-L3) → step: `applied = null` → `docker rm -f` (named volumes stay) → step: `applied = desired` → `startContainer` (new ports only when the old are taken; With AutoByteus: `peers.changeAddress`) → first start With AutoByteus: pair → `waitForBrowser` → `ready`, `note`. Every step checks `starting` and the generation; Docker calls are checked before and after (C-B).
- **DS-009** Stop (UI, idle DS-L2) → `ComputerManager.stopKept(id, reason)` → `ready → stopping` → `ComputerDocker.stop(id)` (`docker stop -t 10`) → `stopped` → `stopEngineIfIdle()`.
- **DS-010** Edit → `PATCH /rest/computers/:id` → `ComputerManager.editKept` → serialized: name rules / folder names → record → (UI "Restart it now": `POST …/restart` = DS-009 then DS-008).
- **DS-011** Delete → `DELETE /rest/computers/:id` → `ComputerManager.deleteKept` → claim `removing` from any kept state (a start in flight: its generation ends; Delete waits for that sequence to settle) → if the engine runs: `whenRunning(docker rm -f + docker volume rm of its labelled volumes)`, "not found" accepted, a failure logged; if it does not run (stopped, Off, not installed): no engine start, the container and volumes are leftovers its next start removes (`removeLeftovers(keep)`, DS-002) → peer removed (a failure logged; the start sweep removes computer peers no kept record names) → record gone → `stopEngineIfIdle()` → 204 in every case; workspace folder kept → the app removes the desktop entry of its node (DS-012's `forgetNode`).
- **DS-012** (web) a kept With-AutoByteus computer is `ready` and the app has no entry for its `nodeId` → `managedComputersStore.ensureControlled(computer)` → `POST /rest/computers/:id/access-code` → `ComputerManager.accessCode(id)` → `ComputerPairing.readSetupCode` → `encodeAccessCode` → `useAddWithAccessCode().add(code, {name, expectNodeId})` (desktop entry + owner credential, existing) → "Open its AutoByteus" → `nodeListStore.openNode(nodeId)` → `openNodeWindow`. An entry whose `baseUrl` differs from `nodeAddress` → `nodeListStore.changeAddress`. Only in the window of this computer's own node (DEC-034).
- **DS-013** `list_computers` → `ComputerManager.listUsable(caller)`; `run_in_computer {computerName}` → `ComputerManager.runIn(caller, selector, argv)` → `requireUsable` (own temporary, or kept and `!isApplicationRun(runId)`) → stopped kept: DS-008 → exec → `lastUsedAt`.
- **DS-014** node start → `ComputerManager.start()` → `sweepAtStart`: `engine.stop()` → temporary records: removal (`node_restarted`) → kept `starting | ready | stopping` → `stopped`; kept `removing` → record dropped (its container and volumes are leftovers of the next engine start) → computer peers not named by a kept record removed → idle sweep starts.
- **DS-015** Update → `ExtensionManager.update` → `unload(id)` → `ComputerManager.engineStopping()` (DS-016) → part `stop` → new package `install(ctx)`: stamp → in-place (download changed pins; the stamp rewritten atomically with the programs about to be replaced as `"replacing"` (C-D, SR-025); `lima.new`/`docker.new` unpacked then renamed over; new engine: `limactl start` the kept VM, copy, `systemctl stop docker`, unpack into `/usr/local/bin`, `systemctl start docker`, wait for Docker, stop the VM) → full stamp last (atomic) → swap package (a refused publish restores `package.old` and fails the Update; a leftover `package.old` is only logged, C-J) → start part.
- **DS-016** Off / Update / Remove / Install again → `onStopping` → `ComputerManager.engineStopping()`: `engine.release()`; temporary: claim + remove (`computer_engine_stopped`, no Docker call: the engine is released); kept `starting | ready | stopping` → `stopped`, start generations ended. Same for every stop. A Remove whose part's stop fails (770 `EXTENSION_STOP_FAILED`) leaves the engine installed and the kept computers stopped, all kept.
- **DS-016b** Remove succeeded → `extensions.onRemoved({description})` with `provides === "computer-engine"` → `ComputerManager.engineRemoved()`: in one step every kept record forgotten, then their peers removed (the VM and its volumes went with `ctx.shortDir`; workspaces stay); the app's Remove confirm named them first. If the node stops between Remove's last write and this notice, the kept records stay listed, stopped: Start answers `COMPUTER_ENGINE_UNAVAILABLE` and Delete works (DS-011), so nothing is stuck.
- **DS-017** Open (engine page) → `router` to the conversation view (the agent's run, or the last conversation / New chat for a kept one, DEC-027) with `useComputerFocus` → `ComputersPanel` reads `managedComputersStore` filtered (kept + `owner.runId === activeRunId`) → `DesktopTile` (running) or `StoppedComputerTile` (Start → DS-008).

## Return Or Event Spine(s) (If Applicable)

- **DS-R1** (attached DS-001 at `ComputerManager.updateStarting`, and at every removal of a run-owned computer): `ready` / `removed(reason)` → `ApplicationComputerEventRelay` (unchanged filter: application-owned only). Kept computers never reach an application (owner `user`). `Restart now` reports `computer_engine_stopped` for an application's computer: its meaning widens to "the Computer Engine stopped (turned off, updated, removed or restarted)"; the SDK contract's six reasons are unchanged (A-15).
- **DS-R2** (attached at the REST routes): answers to the panels; the panels poll `GET /rest/computers` every 2 s while any computer is `starting`/`stopping` or has `progress`, and every 10 s while the engine page or the Computers tab is open; `GET /rest/shared-folders` after each change and when the page opens (Phase 1: simplest correct freshness; DESIGN "start simple").

## Bounded Local / Internal Spines (If Applicable)

- **DS-L1** kept state machine (above), attached at each `ComputerManager` step that changes a kept record. Why: three sweeps and two removers assumed no computer outlives a restart.
- **DS-L2** idle sweep, attached at DS-009: every minute, `ready` records idle for 30 min: temporary → removal (`idle`), kept → `stopKept(id, "idle")`.
- **DS-L3** image preparation, attached at DS-001/DS-008 `prepareImage`: `ComputerDocker.imagePresent(image)` → else `pullImage(image, onProgress)` (Engine API stream) → `progress` map entry per computer (`what`: plain → `desktop`; autobyteus with no record of the kind's image → `autobyteus`; a kept autobyteus whose `image` differs → `release` with the version) → cleared on success or failure.

## Spine Narratives (Mandatory)

| Spine | Narrative | Main nodes | Owner | Off-spine |
| --- | --- | --- | --- | --- |
| DS-001 | The agent names folders from the list; core checks each again, makes sure the engine runs with the list, and binds each folder at its place in the VM with its access | tool, manager, SharedFolders, engine, docker | `ComputerManager` | refusals, container spec, readiness, pairing |
| DS-002 | The first start in a stopped engine sends the list (re-checked now) with core's mount points; the package mounts them; core remembers what it applied and clears leftovers except kept computers | engine, SharedFolders, role, package | `ComputerEngine` | refusals |
| DS-003/004 | The user's choices are checked once by the server, stored outside the VM, and shown with "waiting" when the running VM differs | UI, routes, SharedFolders, store | `SharedFolders` | refusals, engine.applied |
| DS-005 | The user's yes stops the engine: agents' computers close, kept ones stop; the next start uses the list | routes, manager, engine | `ComputerManager` | — |
| DS-007/008 | A kept computer is a record first; each start compares what it should have with what its container has, and either starts it again (0.2 s) or rebuilds it with its volumes | routes, manager, engine, docker | `ComputerManager` | container spec, image prep, pairing |
| DS-012 | When a kept computer With AutoByteus runs and the app does not control it yet, the app asks its host for an access code and adds it as any node | web store, routes, manager, pairing, desktop node store | `managedComputersStore` | access code encoding |
| DS-014/016 | Restarts and engine stops stop kept computers and remove only temporary ones; only a Remove that succeeded forgets kept ones (DS-016b) | manager | `ComputerManager` | — |
| DS-015 | Update replaces only changed programs, inside and outside the VM; the stamp never certifies a program being replaced, and the full stamp is written last | extension manager, package | package `install` | — |

## Spine Actors / Main-Line Nodes

Agent tools · REST routes · `ComputerManager` · `SharedFolders` · `ComputerEngine` · `ComputerEngineRole` · the engine package · `ComputerDocker` · `ComputerPairing` · `managedComputersStore` / `sharedFoldersStore` (web) · Electron node store (existing).

## Ownership Map

```text
SharedFolders (src/computers/shared-folders.ts; planned)
- Decides: list membership (add, remove), entry names (DEC-007, DEC-014), the 10-entry limit, access changes and where
  "Read, write" is allowed (asks computer-folder-refusals), nesting refusals (DEC-033), `waiting` per entry, which folders
  the VM gets at a start (hostFolders), how an agent's or a kept computer's folder request resolves (resolveForComputer,
  resolveKept: NOT_LISTED, PENDING, AMBIGUOUS, INVALID).
- Holds or writes: shared-folders.json (through SharedFoldersStore); ~/AutoByteus-Shared (mkdir when missing).
- Creates: none (entry names come from the user).
- Starts: none.
- Publishes to: REST answers (through the routes); its `onRemoved(name)` listeners (contract owned by shared-folders.ts; the composition connects ComputerManager.forgetFolder).
- Serializes: its own mutations (add, setAccess, remove, setSharedRootAccess) in one tail.
- Used by: DS-001 (resolve), DS-002 (hostFolders), DS-003, DS-004, DS-008 (resolveKept), DS-018.
- Does not own: the refusal rules (computer-folder-refusals), the VM's applied set (ComputerEngine), kept records
  (ComputerManager), vmPathOf (computer-folders).

computer-folder-refusals.ts (planned; from computer-folders.ts resolveGivenFolder)
- Decides: whether a folder may be shared (REQ-002 by identity and name, REQ-004 never-list per OS) and with "Read, write"
  (REQ-014); the refusal reason.
- Holds or writes: none (stat/realpath reads only).
- Creates / Starts / Publishes to: none.
- Used by: SharedFolders (add, hostFolders, resolve), resolveAgentPackages (agent packages; unchanged use).
- Does not own: the list.

computer-folders.ts (existing, modified)
- Now: Decides: shared roots per OS, the VM's folders, name rule, refusals.
- After: Decides: vmPathOf, nameInComputer, the in-computer paths (constants), computersFolder, sharedRootPath. Nothing else.

ComputerManager (src/computers/computer-manager.ts; existing, modified)
- Decides: create and use rules (who may use which computer: own temporary; kept unless isApplicationRun), limits (4
  running, 4 kept), kept names unique, the kept state machine, start vs rebuild, when the engine stops (no record
  starting | ready | stopping), sweeps (start, idle), engineStopping, engineRemoved, the start generations, restartEngine, the list view's
  facts (via computer-views), the access code of a kept computer With AutoByteus.
- Holds or writes: computers.json (through ComputerRecordsStore); in memory: use throttles, the progress map, the idle timer, the kept start generations.
- Creates: computerId; named volume names (through the spec); peer names.
- Starts: the idle sweep timer; engine start/stop (enqueued in its serialized steps).
- Publishes to: lifecycle listeners (DS-R1); REST answers; tool results.
- Used by: DS-001, 005…011, 013, 014, 016.
- Does not own: folder rules (SharedFolders), the VM (ComputerEngine), Docker calls (ComputerDocker), the desktop's node
  entries (web), run labels (run catalog), application ownership (application run lookup).

computer-container-spec.ts (planned)
- Decides: a computer's container spec from its record and resolved folders: binds (workspace, run memory, folders at
  vmPath), named volumes per kind (kept) or anonymous (temporary), environment, ports; equality of desired and applied.
- Holds / Creates / Starts / Publishes to: none (pure).
- Used by: ComputerManager (DS-001, DS-008).

computer-views.ts (planned)
- Decides: the list items (C-E), `newRelease`, `firstDownload`, the tool's list (C-F) from records and labels.
- Pure. Used by: ComputerManager.list / listUsable.

ComputerEngine (existing, modified)
- Now: Decides: start/stop order; removes every container of this node at start.
- After: also Holds: `applied` (the hostFolders of the running VM; null when stopped). removeLeftovers(keep) removes
  containers and labelled volumes not in `keep`. Exposes `applied()` and `isRunning()`.

ComputerDocker (existing, modified): adds start, stop, imagePresent, pullImage (Engine API over the same socket),
removeVolumes(computerId), listHostVolumes(host), named volume mounts in startContainer. Still the only owner of Docker calls.

ComputerPairing (existing, modified): readSetupCode(computerId, deadline) extracted from connect; used by connect and by
ComputerManager.accessCode.

ComputerRecordsStore (existing, modified): new path and shape; unreadable entries left out and logged (rule 7).
SharedFoldersStore (planned): the list file; unreadable → defaults in memory, file kept.

ExtensionManager (existing, unchanged): its `onStopping` and `onRemoved` notices are used as they are.

Agent tools (existing, modified): `list_computers` added; contracts as C-F.

REST routes computers.ts (modified), shared-folders.ts (planned): thin boundaries; parse, call, map refusals to HTTP.

Web managedComputersStore (planned)
- Decides: polling cadence; which computers the Computers tab shows (kept + the active run's); ensureControlled /
  forgetNode for kept computers With AutoByteus (DS-012); nothing about state rules (server's).
- Holds: the last list; the selected computer for focus.
- Used by: the engine page's Computers panel, the Computers tab, the Nodes page's Open for a kept computer's node, the
  extension card's Remove/Update confirms.

Web sharedFoldersStore (planned): the list view; add/access/remove calls; Open/Copy path through Electron; no rule of its own
(refusal texts by code).

Engine package (modified): install (in-place update), mountPointOf, status text, page resize and text.
```

## Thin Entry Facades / Public Wrappers (If Applicable)

| Facade | Governing owner | Why | Must not own |
| --- | --- | --- | --- |
| `api/rest/computers.ts`, `api/rest/shared-folders.ts` | `ComputerManager`, `SharedFolders` | the transport boundary (Fastify) | rules, refusal decisions |
| `computer-tool-manifest.ts` | `ComputerManager` | one contract for native and MCP tools | rules |

## Off-Spine Concerns Around The Spine

| Concern | Spines | Serves | Responsibility | Why | Risk if on main line |
| --- | --- | --- | --- | --- | --- |
| folder refusals | DS-001…004, 008 | SharedFolders | REQ-002/004/014 | security rules in one place | duplicated checks drift |
| container spec | DS-001, 008 | ComputerManager | binds, volumes, env, equality | pure, testable | manager bloat |
| views | DS-006, 013 | ComputerManager | projections | one picture | two builders |
| image preparation | DS-001, 008 | ComputerManager | pull with progress | progress for UI | — |
| run labels | DS-006 | ComputerManager | agent name, conversation | run catalog owns them | label recomputed in UI |
| access code encoding | DS-012 | ComputerManager | `abps_` | existing owner | second encoder |

## Existing Capability / Subsystem Reuse Check

| Need | Search terms | Places | Found | Decision |
| --- | --- | --- | --- | --- |
| folder refusal | `resolveGivenFolder`, `PROTECTED_HOME_ENTRIES`, `refus`, `.ssh` | server, web | `computer-folders.ts:32`; mock `refusalOf` (design repo only) | Extend (server); the mock's is not ported |
| access code | `abps_`, `accessCode`, `setupCode` | server, web | `node-access/domain/access-code.ts`; `utils/accessCode.ts`; `useAddWithAccessCode` | Reuse |
| add a node under control | `addRemoteNode`, `connect(` | web | `useAddWithAccessCode.ts` | Reuse |
| open a node's window | `openNodeWindow` | web | `nodeListStore.openNode` | Reuse |
| change a node entry's address | `changeAddress` | web, server | `nodeListStore.changeAddress`; `PeerDirectory.changeAddress` | Reuse |
| run label | `agentName`, `summary`, `getCatalogRow` | server | run catalog `:118` | Reuse |
| application ownership | `getLookupByRunId`, `ownerOf` | server | application run lookup | Reuse (constructed earlier) |
| folder picker / open | `showOpenDialog`, `openPath` | electron | `electronApplication.ts:334, 366` | Extend (`createDirectory`) |
| JSON store | `readJsonFile`, `writeJsonFile` | server | `persistence/file/store-utils.js` | Reuse |
| extension stop notice; engine removed | `onStopping`, `onRemoved`, `removedListeners` | server | `extension-stopping-listeners.ts`; `extension-manager.ts:68, 170` | Reuse (both unchanged) |
| download progress | `progress`, `pull` | server | `ctx.progress` (extensions install only) | Create (Docker pull is the computers' Docker) |

## Main Domain Subject Naming Check

| Subject | Name | Natural | Same everywhere | Drift risk | Action |
| --- | --- | --- | --- | --- | --- |
| AutoByteus-Shared | `sharedRoot` (code), "AutoByteus-Shared" (UI, `{name: "autobyteus-shared"}`) | Yes | Yes | Low | GLOSSARY |
| added folder | `added[]`, `AddedFolder` | Yes | Yes | Low | — |
| access | `writable` | Yes | Yes (C-A, C-B, C-2) | Low | the mock's `access: 'read' \| 'change'` is not ported |
| kept / temporary | `owner.kind: "user" \| "run"` | Yes | Yes | Medium: "kept" vs "user" | GLOSSARY maps "kept computer" = owner user |
| applied | `applied`, `appliedFolders`, `engine.applied()` | Yes | Yes | Low | — |
| waiting | `waiting` | Yes | Yes (UI "Waiting for the Computer Engine to restart") | Low | — |

## Ownership Overlap Check (Mandatory)

Pass 1:

| Item | Owners | Verdict | Owner / reason | What changes |
| --- | --- | --- | --- | --- |
| folder refusal rule | server `resolveGivenFolder` (`computer-folders.ts:32`); mock `refusalOf`, `writableAllowed` | One owner | server `computer-folder-refusals.ts`; the UI shows `reason` / `canBeWritable` from the answer | the mock's functions are not ported |
| the VM's folders | `engineHostFolders` (`computer-folders.ts:91`); planned `SharedFolders.hostFolders` | One owner | `SharedFolders` | `engineHostFolders`, roots removed |
| "is the folder waiting" | planned UI compare; `SharedFolders.view` | One owner | `SharedFolders.view` (reads `engine.applied()`) | UI shows `waiting` |
| agent/conversation label | web run history; server run catalog | One owner | server run catalog via the list | UI shows `owner.agentName`, `conversation` |
| "is a kept computer's folder set pending" | UI compare `folders` vs `appliedFolders`; manager | One owner | manager computes both in the view; UI compares the two lists it receives (a display of two facts, not a rule) | — |
| when the engine stops | `removeClaimed` (`:475`), sweeps | One owner | `ComputerManager.stopEngineIfIdle()` called in every step that ends a running state | `:475` replaced |
| leftovers at engine start | `removeLeftovers` (engine), start sweep (manager) | Separate owners | the engine owns the mechanism at the only moment no container is current (`computer-engine.ts:13-18`); the manager owns which are kept (`keep`) and passes it; a rule change ("keep a temporary computer through a restart") would touch only the manager's `keep` | `ensureRunning(keep)` |
| desktop node entry of a kept computer | web node registry (existing); planned server-side credential store | One owner | the desktop's existing store (A-06); the server never stores the computer's owner credential | — |
| image of a kind | `computer-images.ts`; "newRelease" | One owner | `computer-images.ts`; the view compares | — |

Pass 2: re-checked the one "separate owners" verdict (leftovers): the cited lines show different subjects (containers present in the VM vs records); requirement changes touch one side. Holds. Re-ran the collect over the planned web stores: `managedComputersStore` decides only polling and DS-012; `sharedFoldersStore` decides nothing. Nothing new.

Pass 3: nothing new.

## Ownership Boundaries

`ComputerManager` is the authoritative boundary for computers: routes and tools call only it; it encapsulates the records store, the engine queue, Docker, pairing, the container spec and views. `SharedFolders` is the authoritative boundary for the list: routes call it; `ComputerManager` and `ComputerEngine` call it (resolve, hostFolders); it encapsulates its store and the refusal rules. The engine package is reached only through `ComputerEngineRole`. The desktop's node registry is reached only through the existing web stores.

## Boundary Encapsulation Map

| Boundary | Encapsulates | Callers | Forbidden bypass | Fix if too thin |
| --- | --- | --- | --- | --- |
| `ComputerManager` | records store, engine, docker, pairing, spec, views | routes, tools, application service, composition | a route or tool calling `ComputerDocker`, `ComputerRecordsStore` or `ComputerEngine` | add a manager method |
| `SharedFolders` | its store, refusals | routes, manager, engine (hostFolders function) | a route reading `shared-folders.json` or calling refusals directly | add a method |
| `ComputerEngineRole` | the extension manager's actions | `ComputerEngine` | anything else calling `callAction(…"start")` | — |

## Dependency Rules

| From | To | Used by | Rule |
| --- | --- | --- | --- |
| `api/rest/computers.ts` | `computers/computer-manager.ts` | DS-005…011, DS-012 | Allowed |
| `api/rest/shared-folders.ts` | `computers/shared-folders.ts` | DS-003, DS-004 | Allowed |
| `agent-tools/computers/*` | `computers/computer-process-binding.ts`, `computer-refusal.ts` | DS-001, DS-013 | Allowed (existing binding) |
| `computers/computer-manager.ts` | `shared-folders.ts` (type `Pick<SharedFolders, "resolveForComputer" \| "resolveKept">`), `computer-engine.ts`, `computer-docker.ts`, `computer-pairing.ts`, `computer-records-store.ts`, `computer-container-spec.ts`, `computer-views.ts`, `computer-images.ts` (types), `node-access/domain/access-code.ts`, `remote-collaboration/settings/peer-directory.ts` (type) | DS-001…016 | Allowed |
| `computers/shared-folders.ts` | `shared-folders-store.ts`, `computer-folder-refusals.ts`, `computer-folders.ts` | DS-002…004 | Allowed |
| `computers/shared-folders.ts` | `computer-engine.ts` (type `Pick<ComputerEngine, "applied">`) | view waiting | Allowed: passed in by the composition (see below) |
| `computers/shared-folders.ts` | `computer-manager.ts` | — | Forbidden: a removal reaches the manager through `SharedFolders.onRemoved` (its own listener contract); the composition connects `forgetFolder` |
| `computers/computer-engine.ts` | `shared-folders.ts` | — | Forbidden: the engine gets `hostFolders: () => Promise<HostFolder[]>` (a function from the composition), as today (`computer-engine.ts:35`) |
| `computers/*` | `agent-execution/*`, `application-*`, `run-history/*` | — | Forbidden (existing rule, `computer-manager.ts:99`): they arrive as functions (`isRunActive`, `isApplicationRun`, `runLabelOf`, `applicationOf`) |
| `compositions/computer-composition.ts` | all of the above; `run-history` catalog; application run lookup | wiring | Allowed |
| web `managedComputersStore` | `useAddWithAccessCode`, `nodeListStore`, `nodeStore` | DS-012 | Allowed |
| web components | stores only | — | components never call REST directly |

Contracts shared by pattern: `ComputerLifecycleEvent` (owner `computer-lifecycle.ts`; importer the relay, DS-R1); `StoppingExtension` and `RemovedExtension` (owners `extension-stopping-listeners.ts`, `extension-manager.ts`; importer the computers composition, DS-016, DS-016b); `SharedFolderRemovedListener` (owner `shared-folders.ts`; importer the computers composition, DS-004); `HostFolder` (owner `computer-folders.ts`; importers engine, role, SharedFolders, DS-002).

Collaborators: every owner gets them through its constructor from `computer-composition.ts`. The two-way need between `SharedFolders` (remove → `forgetFolder`; view → `engine.applied`) and `ComputerManager` (resolve) is only construction order: the composition builds `ComputerEngine` with a `hostFolders` function, then `SharedFolders({store, engine})`, then `ComputerManager({sharedFolders, engine, …})`, then connects `sharedFolders.onRemoved(manager.forgetFolder)` as a notification listener (Principle 13 "where it bends": the emitter behaves the same without a listener; the wiring is visible in the composition). Process-wide lookups: the existing `getProcessComputerManager` (unchanged reasons). `isApplicationRun`: the studio composition constructs `ApplicationGlobalPlatformStateStore` and `ApplicationRunLookupStore` once, before `composeComputers`, and passes the lookup to both the computers (`isApplicationRun: (runId) => lookup.getLookupByRunId(runId) !== null`) and `buildApplicationPlatformRuntime` (a new optional input, `src/compositions/studio-application-services.ts:39`; the standalone host, `start-standalone-application-host.ts:286`, keeps building its own). The lookup is a stateless reader (A-13); no lookup after construction. The lookup covers team members' runs too (the store records every run of a binding).

## Interface Boundary Mapping

| Interface | Subject | Responsibility | Identity shape | Notes |
| --- | --- | --- | --- | --- |
| `ComputerManager.create(caller, input)` | temporary computer | agent creation | `caller.runId` | unchanged name |
| `createKept({name, kind, folders})` / `startKept(id)` / `stopKept(id, reason)` / `restartKept(id)` / `editKept(id, change)` / `deleteKept(id)` / `engineRemoved()` | kept computer | user actions | `computerId` | refuse a temporary id (`COMPUTER_NOT_FOUND`) |
| `closeTemporary(id)` | temporary computer | user Close | `computerId` | refuses kept and applications' |
| `runIn(caller, {computerId} \| {computerName}, argv, timeout)` | any usable | agent command | explicit union | — |
| `list()` / `listUsable(caller)` | views | UI / tool | — | two subjects (all for the owner, usable for a run) |
| `accessCode(id)` | kept With AutoByteus | control | `computerId` | — |
| `restartEngine()` | the engine | Restart now | — | — |
| `SharedFolders.add/setAccess/remove/setSharedRootAccess/view` | the list | user | entry `name` / root | root has its own method (subject split) |
| `SharedFolders.resolveForComputer(given, applied)` / `resolveKept(names, applied)` | folder requests | agent / kept | `{name}` \| `{path, name}`; list names | — |
| `SharedFolders.hostFolders()` | the VM's folders | engine start | — | — |

## Interface Boundary Check

| Interface | Singular | Explicit identity | Ambiguity risk | Action |
| --- | --- | --- | --- | --- |
| `runIn` selector | Yes | Yes (union) | Low | split field |
| `{name}` in `sharedFolders` | Yes | Yes (resolution order + AMBIGUOUS) | Medium → Low | DEC-035 |
| `DELETE /rest/computers/:id` | Yes (kept only) | Yes | Low | temporary uses `/close` |
| `/rest/shared-folders/added/:name` vs `/autobyteus-shared` | Yes | Yes | Low | split routes |

## Subsystem / Capability-Area Allocation

| Area | Owns | Spines | Decision |
| --- | --- | --- | --- |
| `src/computers` | everything about computers and the list | all server spines | Extend |
| `src/agent-tools/computers` | tool contracts | DS-001, DS-013 | Extend |
| `src/api/rest` | transport | DS-R2 | Extend |
| `src/extensions` | lifecycle notices (used as they are) | DS-015, DS-016, DS-016b | Reuse |
| web `stores`, `components/settings/sharedFolders`, `components/workspace/tools` | UI | DS-003…017 | Extend / Create |
| extensions repo `computer-engine` | the package | DS-002, DS-015 | Extend |
| skills repo `autobyteus-computers` | agent instructions | DS-001, DS-013 | Extend |

## Draft File Responsibility Mapping

Same as the final mapping below (no shared structure needed extracting beyond `computer-container-spec.ts` and `computer-views.ts`).

## Reusable Owned Structures Check

| Repeated structure | Shared file | Owner | Why | Redundant removed | Overlap removed | Must not become |
| --- | --- | --- | --- | --- | --- | --- |
| a computer's folder item `{name, vmPath, writable}` | `computer-folders.ts` (`AppliedFolder` type) | computers | record `applied.folders`, spec binds, views | Yes | Yes | a bag with optional host paths |
| refusal reasons | `computer-folder-refusals.ts` (`FolderRefusal`) | computers | routes, tools, UI texts by code | Yes | Yes | — |

## Shared Structure Tightness Check

| Structure | One meaning per field | Redundant removed | Overlap risk | Action |
| --- | --- | --- | --- | --- |
| `ComputerRecord` | Yes | `createdByRunId` → `owner` | Low | `image`/ports top-level only (not in `applied`) |
| `SharedFolder` view vs stored | Yes | derived fields not stored | Low | — |
| `ComputerSummary` (lifecycle) | Yes | `createdByRunId` → `owner` | Low | application service reads `owner` |

## Final File Responsibility Mapping

See the change inventory; each file owns one concern named there.

## Applied Patterns (If Any)

State machine (DS-L1) inside `ComputerManager`; serialized tail (existing); notification listener (`onRemoved`); repository (the two stores).

## Target Subsystem / Folder / File Mapping

Server (`autobyteus-server-ts/`):

| Path | Change | Owner | Responsibility | Replaced by |
| --- | --- | --- | --- | --- |
| `src/computers/computer-folders.ts` | Modify | computers | in-computer paths, `vmPathOf`, `nameInComputer`, `computersFolder`, `sharedRootPath`, `HostFolder` (+`mountPoint`), `AppliedFolder` | roots, `withinSharedRoots`, `engineHostFolders`, `resolveGivenFolder` → removed/moved |
| `src/computers/computer-folder-refusals.ts` | Add | computers | REQ-002/004/014 by identity and name; `checkShareable`, `canBeWritable` | (from `resolveGivenFolder`) |
| `src/computers/shared-folders.ts` | Add | `SharedFolders` | the list's rules, view, resolve, hostFolders, AutoByteus-Shared | `engineHostFolders`, `resolveSharedFolders` |
| `src/computers/shared-folders-store.ts` | Add | store | `<appData>/computer-lists/shared-folders.json` | — |
| `src/computers/computer-inputs.ts` | Modify | computers | `resolveAgentPackages` only (uses `checkShareable`) | `resolveSharedFolders` → `SharedFolders.resolveForComputer` |
| `src/computers/computer-records-store.ts` | Modify | store | new path, record shape | — |
| `src/computers/computer-manager.ts` | Modify | `ComputerManager` | lifecycle of both kinds, sweeps, limits, restart, access code, list | `listForRun` removed |
| `src/computers/computer-container-spec.ts` | Add | computers | container spec and equality | inline spec in `startComputer` |
| `src/computers/computer-views.ts` | Add | computers | list and tool projections | `summaryOf` (moved), `listForRun` |
| `src/computers/computer-engine.ts` | Modify | `ComputerEngine` | `applied`, `ensureRunning(keep)`, leftovers with volumes | — |
| `src/computers/computer-engine-role.ts` | Keep | role | passes `hostFolders` (now with `mountPoint`) | — |
| `src/computers/computer-docker.ts` | Modify | `ComputerDocker` | + start, stop, volumes, imagePresent, pullImage | — |
| `src/computers/computer-pairing.ts` | Modify | `ComputerPairing` | `readSetupCode` extracted | — |
| `src/computers/computer-lifecycle.ts` | Modify | contracts | `ComputerSummary.owner`; reasons + `closed_by_user`, `deleted_by_user`, `stopped` reasons are not removals | — |
| `src/computers/computer-calls.ts` | Modify | contracts | `CreateComputerInput.sharedFolders` union; `CreatedComputer.sharedFolders[].access`; `RunComputer` removed | — |
| `src/computers/computer-refusal.ts` | Modify | contracts | new codes (C-G, `COMPUTER_START_INTERRUPTED` included) | — |
| `src/computers/computer-settings.ts` | Modify | settings | `maxRunning: 4`, `maxKept: 4` | `maxComputers` |
| `src/computers/computer-images.ts`, `computer-readiness.ts`, `computer-process-binding.ts` | Keep | — | — | — |
| `src/agent-tools/computers/computer-tool-contract.ts` | Modify | tools | C-F schemas, parsers, descriptions | — |
| `src/agent-tools/computers/computer-tool-manifest.ts`, `computer-native-tools.ts` | Modify | tools | + `list_computers` | — |
| `src/agent-tools/mcp/providers/computer-tools-mcp-adapter-provider.ts` | Keep | — | iterates the manifests | — |
| `src/api/rest/computers.ts` | Modify | route | C-E computers and `/computer-engine/restart` | `?runId` |
| `src/api/rest/shared-folders.ts` | Add | route | C-E shared folders | — |
| `src/api/rest/index.ts` | Modify | wiring | registers both | — |
| `src/api/security/node-route-permissions.ts` | Modify | gate | owner rows (prefixes) | exact `/rest/computers` row |
| `src/extensions/domain/extension-description.ts` | Modify (SR-027) | extensions | `SUPPORTED_CONTRACT_VERSIONS = [1, 2, 3, 4]`, `ROLE_CONTRACT_VERSION["computer-engine"] = 4`, the doc comment for version 4 (C-2's boundary) | — |
| `src/extensions/services/extension-manager.ts` | Modify (SR-024, SR-025) | extensions | `updateFailures` holds `{version, message}`; the item's `updateFailure` (C-J); `message` text unchanged; `onStopping`, `onRemoved` unchanged; SR-025: `install` clears `updateFailures` with `installFailures`; `runUpdate`/`runInstall` log `swapIn`'s `leftover` as a warning line, not a failure (C-J) | — |
| `src/extensions/packages/extension-package-installer.ts` | Modify (SR-025) | extensions | `swapIn` restores `package.old` when the publish rename fails and throws (naming both errors if the restore fails too); returns `{ leftover: string \| null }` when only removing `package.old` fails (C-J) | — |
| `src/extensions/domain/extension-item.ts`, `src/api/graphql/types/extensions.ts` | Modify (SR-024) | extensions | `updateFailure` field and its GraphQL type | — |
| `src/extensions/services/extension-stopping-listeners.ts` | Keep | extensions | — | — |
| `src/compositions/computer-composition.ts`, `build-studio-server.ts`, `src/compositions/studio-application-services.ts`, `src/application-platform/runtime/build-application-platform-runtime.ts` | Modify | composition | construction order; run lookup built once and passed in | — |
| `src/application-computers/studio-application-computer-service.ts` | Modify | applications | `ownerOf` reads `owner.kind === "run"` | — |
| `docs/modules/computers.md`, `docs/modules/extensions.md`, `docs/design/node_access_model.md`, `GLOSSARY.md` | Modify | docs | contracts, routes (scenario rows for the new owner routes), words | — |
| tests: `tests/unit/computers/*`, `tests/e2e/computers/*`, route permission tests | Modify/Add | tests | per AC | — |

Web (`autobyteus-web/`):

| Path | Change | Responsibility | Replaced by |
| --- | --- | --- | --- |
| `stores/sharedFoldersStore.ts` | Add | the list (C-E) | mock store |
| `stores/managedComputersStore.ts` | Add | the computers list, polling, actions, DS-012 | `useRunComputers` |
| `composables/useRunComputers.ts` | Remove | — | `managedComputersStore` |
| `components/settings/sharedFolders/*` | Add | panels from the mock (Shared folders, Computers, New/Edit, confirms) | — |
| `components/settings/ExtensionsManager.vue` | Modify | the panels in the engine's card (`#after-page`), embedded window only (DEC-034); in the engine card's `notice` slot, `EngineUpdateSteps` when `item.provides === 'computer-engine' && item.updateFailure` (SR-024) | — |
| `components/settings/extensions/ExtensionCard.vue` | Modify | Update / Remove confirms for the engine (mock texts); the `notice` slot under the message line (mock) | — |
| `components/settings/sharedFolders/EngineUpdateSteps.vue` | Add | C-J (SR-024): the failed Update's steps for the Computer Engine, ported from the mock's `EngineUpdateSteps.vue` at `0ef290c6` with core's localized texts in place of its illustrative English; prop `version` (SR-025 dropped `installed`: the texts no longer name the installed version) | — |
| `components/workspace/tools/ComputersPanel.vue` | Modify | one list (kept + this run's), stopped tile | — |
| `components/workspace/tools/StoppedComputerTile.vue` | Add | from the mock | — |
| `components/agents/NodeAgentsEmpty.vue` | Add | UIS-006 (SR-020, DEC-039): ported from the mock's `components/settings/sharedFolders/ComputerAgentsEmpty.vue` at `0ef290c6` (same markup and the mock's keys `computers.using.emptyTitle`, `emptyLine`, `newAgent`); props `name`, emits `create` | — |
| `components/agents/AgentList.vue` | Modify | its empty branch: no agents at all (no search text) in a window that is not this computer's own (`!useWindowNodeContextStore().isEmbeddedWindow`) → `NodeAgentsEmpty` with `name` = the window's node entry name (`nodeStore` entry whose `id` is the window's `entryId`), `create` → `navigate {view: 'create'}`; otherwise today's empty state | — |
| `components/settings/nodes/NodeRow.vue`, `stores/nodeListStore.ts` | Modify | a kept computer's node: Stopped label; Open starts it first | — |
| `electron/application/electronApplication.ts` | Modify | `createDirectory` in the folder dialog | — |
| `localization/messages/{en,zh-CN}/sharedFolders.ts` | Add | the mock's 160 texts (+ the DEC-033/034/037/038 texts, below) | — |
| `localization/messages/{en,zh-CN}/workspace.ts` | Modify | Computers tab texts | — |
| tests | Add/Modify | stores, panels | — |

Engine package (`autobyteus-extensions/computer-engine/`):

| Path | Change | Responsibility |
| --- | --- | --- |
| `server/index.mjs` | Modify | `hostFoldersOf` (+`mountPoint` check), `mountPointOf`, `vmYaml` (`mountPoint`, the stamp's image), stamp C-D, `install` in-place update, `TEXT.stopped` "Stopped: starts when a computer starts"; SR-025: `writeStamp` atomic (temp file + rename) and the `"replacing"` marker before the in-place update's first replacement (C-D). Size: up to 600 effective lines, by the deviation above (SR-019, raised SR-025). |
| `ui/index.html` | Modify | `{resize}` postMessage; "How it works" text (flow §7) |
| `extension.json` | Modify | catalog description (flow §7); `contractVersion: 4` (SR-027) |
| `scripts/lib/extension-package.mjs` (repo root) | Modify (SR-027) | `provides: "computer-engine"` needs `contractVersion >= 4` |
| package tests | Modify/Add | update from older pins (scripted limactl/docker), stamp shapes, mountPoint refusals; SR-027: the description is version 4 and the packer refuses `computer-engine` at 3 |

Skill (`autobyteus-skills/autobyteus-computers/SKILL.md`): Modify: the list, `{name}`, ask the user (NOT_LISTED / PENDING texts), `list_computers`, `computerName`, never delete a user's computer.

## Folder Boundary Check

| Folder | Depth | Clear | Risk | Note |
| --- | --- | --- | --- | --- |
| `src/computers` | Mixed justified | Yes | Medium | flat as today (17 files → 22); a subfolder split is not needed for readability |
| `components/settings/sharedFolders` | UI feature | Yes | Low | from the mock |

## Derived Layering (If Useful)

Transport (routes, tools) → owners (`ComputerManager`, `SharedFolders`) → mechanisms (engine, docker, pairing, stores, refusals, spec, views) → the package.

## Legacy Removal Policy (Mandatory)

- Obsolete paths: `SHARED_FOLDER_ROOTS`, `sharedFolderRoots`, `withinSharedRoots`, `engineHostFolders`, `resolveSharedFolders`, `resolveGivenFolder` (renamed and extended), `listForRun`, `RunComputer`, `GET /rest/computers?runId`, `useRunComputers`, `COMPUTER_LIMITS.maxComputers`, `createdByRunId`, the record at `<appData>/computers/computers.json`, the package's all-pins `isSetUp` and VM-recreating update.
- Compatibility wrappers kept: `None`.

## Removal / Decommission Plan (Mandatory)

| Item | Why | Replaced by | Notes |
| --- | --- | --- | --- |
| roots and `withinSharedRoots` | the list replaces the roots | `SharedFolders` | tests rewritten |
| `engineHostFolders` | same | `SharedFolders.hostFolders` | — |
| `resolveSharedFolders` | same | `resolveForComputer` | — |
| `listForRun`, `RunComputer`, `?runId` | one list | `list()`, `GET /rest/computers` | the e2e test of the route changes |
| `useRunComputers` | one store | `managedComputersStore` | — |
| `maxComputers` | two limits | `maxRunning`, `maxKept` | — |
| `createdByRunId` | owner union | `owner` | application service updated |
| `computer-manager.ts:475` engine stop on last record | explicit rule | `stopEngineIfIdle` | — |
| `removeLeftovers` removing everything | kept containers | `removeLeftovers(keep)` | — |
| package `setUp` on any pin change | DEC-022 | in-place update | `setUp` only for a new machine |

Dead code in touched files: none found beyond the above (checked by reading each touched file; the implementation confirms with the project's unused-export check).

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Why considered | Decision | Replacement |
| --- | --- | --- | --- |
| reading the old `computers.json` | released file | Rejected | discard (its contents are removed at every start by design) |
| accepting `{path}` outside the list "for now" | agents' existing prompts | Rejected | NOT_LISTED with the instruction (FR-4) |
| keeping `?runId` beside the full list | the tab used it | Rejected | one list |
| reading the old stamp shape | dev installs | Rejected | set up again |
| `computerId` accepting names | fewer fields | Rejected | `computerName` |

## Concrete Examples / Shape Guidance (Mandatory When Needed)

| Topic | Good | Bad / avoided | Why |
| --- | --- | --- | --- |
| kept start | `startKept`: desired spec vs `applied` → `docker start` or rebuild, in the manager's sequence | the engine starting kept containers after its start (a second owner of a kept computer's start) | one sequence, one owner (Case 4) |
| engine stop | `stopEngineIfIdle()` explicit: no record `starting \| ready \| stopping` | "the last record went" | behavior by absence (Case 6) |
| refusal in UI | `reason: "credentials"` → text by code | the UI re-deciding with its own `refusalOf` | one picture, one builder (Case 11) |
| `{name}` | order + AMBIGUOUS | first match wins silently | ambiguous selector |

## Change / Refactor Sequence

1. Server contracts: `computer-folders.ts` (vmPathOf, types), `computer-folder-refusals.ts`, refusal codes, settings.
2. `SharedFolders` + store + routes + permissions; `ComputerEngine` (`applied`, `hostFolders` from `SharedFolders`, `keep`).
3. Package: C-2 `mountPoint`, stamp, in-place update, texts, resize (extensions repo branch `codex/autobyteus-808-share-any-folder`).
4. Records store (new path, shape); `ComputerManager` owner union; container spec; views; temporary path through the list (DS-001); tools (C-F) and skill.
5. Kept lifecycle (DS-007…011, 014, 016), Docker additions, pull with progress, access code; start generations; `onRemoved` for the engine; composition order (run lookup).
6. Web: stores, panels, Computers tab, Nodes page, card confirms, Electron picker, texts.
7. Docs and GLOSSARY.
8. Validation per TESTING.md; the final Mac run with the founder's word (release gate).

## Key Tradeoffs

- Polling over a push stream for the panels: simplest correct freshness for a page the user opens; a stream can replace it if real use shows a need.
- `applied` stored in the record instead of `docker inspect` at each start: the start decision works with the record alone and needs no parsing of Docker's output; the record is written only by the manager after each creation.
- One `ComputerManager` for both kinds: one serialized sequence and one store; the pure parts moved out to keep the file readable.
- Relay-offer change rebuilds a kept With-AutoByteus computer (DEC-032): its node then has the host's current keys; it costs the system layer, which its release changes reset anyway.

## Risks

- Volumes of a computer deleted while the engine is stopped stay in the VM's disk until the engine's next start (bounded: removed then; the VM's disk is deleted by Remove).

- Lima rejects `/host/r`/`/host/w` (low; checked by the final Mac run and the Linux PTM).
- The Engine API pull stream through the engine's socket from the node process (low; documented API; package tests use a scripted socket).
- The in-place update's new-image path is untested in practice until a release changes the image (by design it does not touch the image).

## Design Walk (Mandatory)

| Walk | Result | What failed and what changed |
| --- | --- | --- |
| UC-001 `{name}` listed | Pass | — |
| UC-001 `{path}` outside the list | Pass | — |
| UC-001 a folder listed after the engine started | Fixed | resolution needed the engine's applied set → `PENDING`; `resolveForComputer(given, applied)` |
| UC-002/014 a folder made in AutoByteus-Shared, agent names it | Fixed | `{name}` could match an added folder too → resolution order + AMBIGUOUS (DEC-035) |
| UC-003 adding a folder inside an added one | Fixed | it would get a second access → refusals `insideAdded`/`containsAdded` (DEC-033) |
| UC-004 Remove an added folder used by a kept computer | Fixed | dangling name in `owner.folders` → `onRemoved` → `forgetFolder` |
| UC-006 a listed folder replaced by a link to `~/.ssh` before the engine start | Pass | `hostFolders` re-checks each; left out, shown missing |
| UC-007 `/System/Volumes/Data/…/.ssh` | Pass | identity check (A-02) and `/System` on the never-list |
| UC-010 Linux `mountPointOf` | Pass | C-2 sent to the Linux designer |
| UC-011 AutoByteus-Shared access while computers run | Pass | VM mount always writable; bind follows the entry |
| UC-012 Later | Pass | engine stops when none runs; next start applies the list |
| UC-012 Restart now with a kept computer running | Pass | kept → stopped, not removed |
| UC-013 | Pass | NOT_LISTED text + skill |
| UC-015 list with an application's computer | Fixed | Close would remove an application's computer with a reason the SDK does not know → listed without actions (DEC-037) |
| UC-016 4 running | Pass | created stopped, note |
| UC-016 With AutoByteus, controlled | Pass | DS-012 after its first `ready` |
| UC-017 node quits while "Research" runs | Pass | start sweep → stopped; `docker start` 0.2 s (P-2) |
| UC-017 idle | Pass | DS-L2 stops kept |
| UC-018 application agent | Fixed | `isApplicationRun` was a lookup after construction → run lookup built earlier and passed in |
| UC-018 stopped kept, 4 running | Pass | `COMPUTER_LIMIT_REACHED` with "ask the user to stop one" |
| UC-020 Edit while running | Pass | view shows `folders ≠ appliedFolders`; Restart it now = stop + start |
| UC-021 Delete while the engine is stopped | Fixed (revised SR-018) | volumes need Docker → SR-017 started the engine; SR-018 leaves them to the next engine start's `removeLeftovers(keep)` |
| UC-022 new release, port taken | Pass | rebuild with new ports; `peers.changeAddress`; the app's entry follows `nodeAddress` |
| REQ-020 Remove | Fixed (SR-018) | SR-017 forgot kept computers at the stop notice, before Remove's outcome; a failed stop lost them (AR-003) → forget on `onRemoved` only; every stop just stops them |
| REQ-020 Remove whose part's stop fails | Pass (SR-018) | the engine stays; kept records stopped, volumes kept; next engine start keeps them (`keep` = kept records) |
| UC-017/UC-012 Restart now while "Research" starts (pulling); then Start | Fixed (SR-018) | the old sequence's state-only check passed against the new start (AR-001) → start generation; the old sequence stops what it started and answers INTERRUPTED; the new one waits for it |
| UC-017 node crash during a rebuild | Pass (SR-018) | `applied` is `null` between removing the old container and `docker run`; the next start rebuilds |
| UC-021 Delete with the engine Off, or not installed | Fixed (SR-018) | SR-017 started the engine to delete (AR-002) → record and peer go now; container and volumes at the next engine start |
| UC-021 Delete while it starts | Pass (SR-018) | generation ended; Delete waits for the sequence to settle, then removes |
| UC-011/UC-004 access change or Remove from list of a folder kept computers use | Fixed (SR-018) | REQ-020's notice existed only in Edit (AR-005) → the access menu and Remove dialog name those computers and say what resets (DEC-038) |
| REQ-026 Update fails midway | Pass (revised SR-025) | `lima.new`/`docker.new` renamed only after unpacking; the stamp marked `"replacing"` before the first replacement and the full stamp written last (C-D); before the marker the old version keeps running, after it every version reads "Not set up: update it again" and `start` refuses, and no program pair is ever certified that was not set up together (AR27-005); the card shows "Update to x failed: …" and, from `updateFailure`, the retry steps (C-J). SR-017 named "the steps text" without an owner (CRR-005 CR-7) |
| REQ-026 the VM does not boot during the update (API/E2E SKL-11) | Pass (revised SR-025) | VM, image and kept computers intact; the stamp already marks the engine `"replacing"` (the guest may have been touched), so the installed version reads "Not set up: update it again" instead of certifying an engine it cannot vouch for; steps shown; Update again redoes every step |
| REQ-026 status and start between a mid-update failure and the retry (AR27-005, SR-025) | Pass | the restored old part reads the marked stamp: `status` not ready with "Not set up: update it again in Settings → Extensions.", `start` refused with the same text; a computer start gets the engine's not-ready refusal; nothing deleted |
| REQ-026 the retry after a failed guest step (AR27-005, SR-025) | Pass | Update again: the new package's `install` finds a valid stamp with `engine: "replacing"`, keeps the machine, boots it, re-runs stop/unpack/start Docker (idempotent: the same binaries unpacked over), stops it, writes the full stamp; ready |
| REQ-026 the stamp write itself is cut short (SR-025) | Pass | atomic rename: `engine.json` is the earlier stamp or the new one, never torn; `install` never runs `clearUnfinished` on a kept machine |
| REQ-026 the publish is refused (AR27-006, SR-025) | Pass | `package.old` renamed back; Update fails with `updateFailure`; the old package reads the new stamp → "Not set up: update it again", Update offered; the retry's `install` finds nothing to change, publishes; ready |
| REQ-026 the publish and its restore both fail (AR27-006, SR-025) | Pass | no `package/`: item `notInstalled` with Install; Install clears `updateFailure`, downloads, `install(ctx)` keeps the machine (valid stamp) and converges; the computers' records and volumes untouched |
| REQ-026 only removing `package.old` fails (AR27-006, SR-025) | Pass | the Update succeeded: logged warning, no `updateFailure`, part started; the next swap removes the leftover first |
| UC-023 application computers | Pass | owner `run`; relay unchanged |
| UC-024 stopped kept in the tab | Pass | stopped tile; `desktopTarget` null |
| Released app v1.5.16-beta.6…8 meets this engine in the catalog (DR-003, SR-027) | Fixed (SR-027) | SR-017 assumed contract 3 unreleased; the released apps would install it and fail every start. Now: `contractVersion` 4 is outside their `[1, 2, 3]` → `newerAutoByteus`, "Needs a newer AutoByteus", no Install |
| This app meets this engine (SR-027) | Pass | 4 supported; `computer-engine` from 4 → the role; `start` gets the listed folders with `mountPoint` (AC-004/005) |
| This app meets a 770 version-3 engine package (developer/test only) | Pass | available, but provides no role (below 4), so no computer starts on it; none was published |
| DEC-032 relay offer changed | Pass | `applied.environment` differs → rebuild |
| Overlap check settled | Pass | three passes |
| Dependencies used by a spine | Pass | each row cites its spine |
| Change inventory covers the area | Pass | — |
| Claims cite code | Pass | Current-State Read and evidence rows |

## Guidance For Implementation

- Contract version 4 (SR-027, DEC-045). Change the engine's version and the role's minimum together, in core, the package, the packer, and every test fixture that describes the engine as version 3. Fixtures that use a version-3 description to test the role go to 4. The server fixtures are `tests/unit/extensions/extension-availability.test.ts`, `extension-manager.test.ts`, `tests/unit/runtime-handover-notices/runtime-handover-notice-builder.test.ts` and `tests/e2e/computers/helpers/test-engine.ts`; the package's are `tests/computer-engine.test.mjs`. Update the docs: `docs/modules/extensions.md` (the version list and the Computer Engine paragraph) and `docs/modules/computers.md`. Proof:
  - durable tests: core (a version-4 engine is available and provides the role; a version-3 description naming `computer-engine` provides none; version 5 is `newerAutoByteus`) and the package (description version 4; the packer refuses `computer-engine` at 3);
  - released apps: the delivery check `evidence/delivery/check-published-host.mjs` run again on v1.5.16-beta.6, beta.7 and beta.8 against the version-4 manifest must give `unavailableReason: "newerAutoByteus"` before Install on each, kept in the ticket's evidence;
  - this app with this engine: the real-VM start shows only the intended mounts (AC-004/AC-005), on the final pair.
- Reproduction to start from: none (feature). Start from the contract tests: `computer-folder-refusals` (identity cases on real temporary folders, AC-002), `SharedFolders` (add, limits, nesting, waiting, resolve, unreadable file), records store (unreadable entries), container spec equality, kept state machine transitions, the package's in-place update with scripted `limactl`/`docker`.
- Keep `ComputerManager`'s serialized-step discipline for every new transition; announce nothing for kept computers beyond today's events.
- UIS-006 (SR-020, DEC-039): the Agents page owns its empty state. With no agents at all and no search, in any window other than this computer's own, it shows the mock's centered empty state ("Books has no agents yet" / "It is a separate AutoByteus with its own agents. Make its first one here." / New agent), named after that window's node. A kept computer's window (Open its AutoByteus, or the Nodes page's Open) is the case the mock draws (VIS-049, VIS-052). The window does not need to know the node is a computer: the line is true of every other node, so one rule serves all. This computer's own window keeps today's empty state.
- C-J texts (SR-024), keys in `localization/messages/{en,zh-CN}/sharedFolders.ts`:
  - `computerEngine.updateFailed.title` (revised SR-025): en "The update to {{version}} did not finish. Nothing was deleted: your computers and their files are kept." / zh-CN "更新到 {{version}} 没有完成。没有删除任何内容：你的电脑及其文件都还在。"
  - `computerEngine.updateFailed.again`: en "Press Update again." / zh-CN "再次点击“更新”。"
  - `computerEngine.updateFailed.restart`: en "If it fails again, restart this computer, then press Update again." / zh-CN "如果再次失败，请重启这台电脑，然后再点击“更新”。"
  - `computerEngine.updateFailed.help` (replaces `…keep`, SR-025): en "If it still fails, copy the line above when you ask for help." / zh-CN "如果仍然失败，寻求帮助时请复制上面那一行。"
- Texts: port the mock's `localization/messages/{en,zh-CN}/sharedFolders.ts` at `0ef290c6`; the additions (DEC-033 refusal texts, DEC-034 remote-window note, DEC-037 application row, DEC-038 below) in both languages, same key structure.
- DEC-038 (ARCH-REV-001 AR-005), shown only when at least one kept computer's `folders` includes the entry (the web joins `managedComputersStore`'s kept computers with the entry's name: a display of two facts the server gives, no rule of its own). The mock's Edit text `computers.form.keeps` sets the wording:
  - in the access menu (AutoByteus-Shared and each added folder), under the two choices: `sharedFolders.access.kept`: en "{{names}} get the change at their next start. Their files, logins and browser settings stay; programs installed into their systems are reset." / zh-CN "{{names}} 会在下次启动时使用新的访问权限。其中的文件、登录和浏览器设置都会保留；装进其系统的程序会被重置。"
  - in the Remove dialog, after `removeDialog.running`: `sharedFolders.removeDialog.kept`: en "{{names}} use it and lose it at their next start. Their files, logins and browser settings stay; programs installed into their systems are reset." / zh-CN "{{names}} 正在使用它，下次启动时将不再有它。其中的文件、登录和浏览器设置都会保留；装进其系统的程序会被重置。"
  - `{{names}}`: the kept computers' names joined as the mock joins names elsewhere (`restartBar.removed`).
- Never test against the user's running AutoByteus or `~/.autobyteus` (TESTING.md); the final Mac run happens with the founder's word.
