# Design Review Report — autobyteus-770 Computers without Docker (T-1, macOS)

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (Approved for macOS, SR-004 baseline + DEC-011)
- Upstream Investigation Notes: `investigation-notes.md` (P-1, P-1b, P-3)
- Upstream Solution Revision Record: `solution-revision-record.md` (SR-001…SR-005)
- Reviewed Design Spec: `design-spec.md` (SR-005, branch `codex/autobyteus-770-computers-without-docker` @ `57546c22ee`)
- Supplemental Task Artifacts Reviewed: `follow-ups.md`; `evidence/P-3/walk.log`; `probes/p3/engine-part.mjs`; `handoff-architecture-review-SR-005.md`
- Relevant Solution Revision IDs: SR-005 (design), SR-004 (requirements baseline)
- Architecture Review Revision Record: `architecture-review-revision-record.md` (same folder)
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1
- Trigger: Solution Designer handoff, Architecture Design Complete for T-1 (2026-12-11)
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: ARCH-REV-001
- Current-State Evidence Basis: worktree base `526161cb80`. `origin/personal` is 81 commits ahead, but nothing under `autobyteus-server-ts/src/{computers,extensions,compositions,application-computers,app-data-migrations}` changed, so the cited lines are current. Code opened at every cited line: `computer-manager.ts`, `computer-docker.ts`, `computer-folders.ts`, `computer-inputs.ts`, `computer-pairing.ts`, `computer-composition.ts`, `build-studio-server.ts`, `extensions-composition.ts`, `extension-manager.ts`, `extension-description.ts`, `extension-item.ts`, `server-part-host.ts`, `signed-list.ts`, `private-network-role.ts`, `application-computer-event-relay.ts`, `computer-lifecycle.ts`, the sandboxes-to-computers migration, the computer-desk app, the web consumers of `provides`, and `autobyteus-extensions` (`627cf13`).

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Classification rationale reviewed: a new provider role in a frozen contract (DESIGN.md rule 9, second exception), two queues whose order matters, removal of the only engine path, a migration that acts on external state, and two second repositories.
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed` (approved intent, current code and scope are clear; the open items below are design gaps, not basis gaps)
- Approved requirements / intended behavior understood: Yes. Computers run only on the Computer Engine extension's Lima VM (DEC-009). The refusal code is renamed `COMPUTER_ENGINE_UNAVAILABLE` (DEC-010). Old Docker Desktop computers are cleaned up once at the update (REQ-012). The install card is out of scope (DEC-011).
- Relevant existing behavior and evidence confirmed: platform gate `computer-platform.ts:13-31`; the one serialized tail `computer-manager.ts:533`; the start sweep `:335-354`; Docker via the host's default CLI `computer-docker.ts:120`; extension Off/unload/stopAll at `extension-manager.ts:173-175, 498-504, 266-275`; the duplicated availability rule at `:315-317` and `:390-398`.
- Scope guardrail confirmed: In Scope T-1 = UC-001…UC-008, UC-010, UC-012 on Apple silicon. UC-011 (Linux) is staged to T-2 after P-2, as the design records. Out of scope: the install card (FU-770-04), the loopback limit (FU-770-01), Windows, paired-node computers.
- Every prospective blocking `Design Impact` finding is traceable to an approved requirement, AC or UC: Yes
- Remaining material ambiguity: none in the requirements
- Use cases missing from the design: none. The interrupted-Install outcome of UC-001/REQ-004 and the failed Update of UC-007 are named by the requirements but not carried by any spine (AR-002).
- Statements about existing code, opened at their lines: all hold (listed above). One design-walk statement is inaccurate (AR-005).

| UC ID | UC Status | Design Alignment | Trigger / Current-State Evidence | Spines / Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 Install | New | Pass | Pass | Fail: an Install stopped by the node's stop, and its re-Install, are not designed | Needs Correction | AR-002 |
| UC-002 create on the engine | New | Pass | Pass | Pass (DS-002) | Confirmed | — |
| UC-003 no engine | Changed | Pass | Pass | Fail: no rule when the catalog has no entry for the role | Needs Correction | AR-001 |
| UC-004/005 Docker Desktop present | Removed | Pass | Pass | Pass: `ComputerDocker` has no default endpoint | Confirmed | — |
| UC-006 removal, stop, node start | Changed | Pass | Pass | Pass (DS-003, DS-006) | Confirmed | AR-005 (wording) |
| UC-007 Off / Update / Remove | New | Pass | Pass | Fail: an Update that fails after its install changed the VM is not designed | Needs Correction | AR-002 |
| UC-008 not offered here | New | Pass | Pass | Fail: depends on a catalog entry in memory | Needs Correction | AR-001 |
| UC-009 application computers | Passing through | Pass | Pass | Pass: new reason relayed; computer-desk shows any string (`index.ts:50`, `app.ts:145`) | Confirmed | — |
| UC-010 host reach, folders | Changed | Pass | Pass | Pass (P-1b, P-3) | Confirmed | — |
| UC-011 Linux | New | Staged to T-2 | Pending P-2 | Shaped only | Confirmed as staged | — |
| UC-012 upgrade cleanup | New | Pass | Pass | Pass (DS-005 + DS-006) | Confirmed | AR-007 (path) |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status/Approval | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `investigation-notes.md` | Pass | Pass | Pass | Fail: the External Contracts table still says "rootless Docker inside (additional)", and the requirements' External Contracts row says "rootless limits". P-3 finding 1 chose rootful Docker in the VM. | Pass | AR-008 |
| `follow-ups.md` | Pass | Pass | Pass | Pass | Pass | — |
| P-3 evidence and probes | Pass | Pass | Pass | Pass | Pass (disposable) | — |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment is present | Pass | design-spec Task Design Health | — |
| Root-cause classification is explicit | Pass | feature on sound owners; one duplication removed | — |
| Refactor decision is explicit | Pass | availability rule moved to one domain function first | — |
| Refactor decision is supported | Fail | the rule has a third copy, `updateOf` (`extension-manager.ts:348-351`), which the design does not name | AR-004 |

## Data Contract Verdict

| Record / Message | Meaning, writer, reader | Identities / lifecycle | Flows walked with examples | Checked against real dependencies | Layers follow without mappings | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| C-1 `extension.json` (role `computer-engine`, contract v3) | Pass | Pass | Pass | Pass (P-3) | Pass | Pass |
| C-2 role actions `start`/`stop`/`status` | Pass | Pass: call order; `stop` during `start` | Pass | Pass (P-3 17/18; the 18th explained) | Pass | Pass |
| C-3 refusal codes and reason `computer_engine_stopped` | Pass | Pass | Fail: the "no item" case is mapped to "install it" on every host (AR-001); the "updating" message is unreachable from `unavailable()` (AR-006) | Pass | Pass | Fail (AR-001) |
| C-4 one-time cleanup | Pass | Pass | Pass | Unit fixtures planned | Pass | Pass |

## Persisted-Data Transition Verdict

| Area / Stored Subject | Approved Decision | Evidence Sufficient | Proportionate | Migration Safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `computers.json`, `computer` peers | Not Affected (removed by the start sweep, as at every start) | Pass | Pass | N/A | Pass | DS-006 skips containers (engine stopped) and still removes the records and peers |
| Docker Desktop containers (external) | One sealed migration, never retried | Pass | Pass | Pass: bounded 20 s / 60 s; `SUCCEEDED` / `SUCCEEDED_WITH_WARNINGS`; frozen readers; the sandboxes-to-computers precedent | Pass | folder name and prerequisite: AR-007 |
| `<id>/data` (VM, images, Lima home) | existing extension storage | Pass | Pass | Fail: leftovers from an interrupted Install, and a failed Update, are not designed | see AR-002 | — |

## Spine Inventory Verdict

| Spine ID | Scope | Readable | Narrative | Facade vs owner | Naming | One owner per node, call order | Off-spine off main line | Secondary attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 Install | UC-001 | Pass | Fail: the node's stop during `part.install` is not on any spine | Pass | Pass | Pass | Pass | N/A | Fail (AR-002) |
| DS-002 Create | UC-002/003/008/010 | Pass | Pass | Pass | Pass | Pass | Pass | Pass (engine queue at `ComputerEngine.ensureRunning`) | Pass |
| DS-003 Remove/stop | UC-006 | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-004 Provider stopped | UC-007 | Pass | Pass | Pass | Pass | Pass: `onStopped` is a notification wired in the composition | Pass | Pass | Pass |
| DS-005 Upgrade cleanup | UC-012 | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |
| DS-006 Node start | UC-006, UC-012 | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Public entry clear | Internals internal | Bypass controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `ComputerManager` → `ComputerEngine` | Pass | Pass: `ComputerEngineRole` is reached only through the engine (`availability` forwards) | Pass | Pass | Forwarding `availability` keeps one boundary for the manager; not an empty layer |
| `ComputerEngine` → `ComputerDocker` | Pass | Pass: the manager loses `remove` and `listHostComputers` | Pass | Pass | — |
| `ExtensionManager` | Pass | Pass: the role uses `enabledProvider`/`callAction`/`list` only | Pass | Pass | — |

## Existing Capability / Subsystem Reuse Verdict

| Need / Concern | Checked | Decision sound | New piece justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Provider lookup and strict reading | Pass | Pass: mirrors `PrivateNetworkRole` | Pass | Pass | — |
| Engine state and its queue | Pass | Pass: today implicit in "the host's default Docker" | Pass | Pass | — |
| Stop notice | Pass | Pass: generic listener beside the existing `onRemoved` (`:73`) | Pass | Pass | — |
| Availability rule | Pass | Fail: the third copy in `updateOf` is not reused | — | Fail | AR-004 |

## Ownership Overlap Verdict

| Item | Owners (`path:line`) | Design's Verdict | Holds Against The Code? | Problem It Causes |
| --- | --- | --- | --- | --- |
| Availability rule (contract version, platform, container) | `itemOf` `extension-manager.ts:315-317`; `verifiedEntry` `:390-398`; `updateOf` `:348-351` | one owner `extension-availability.ts`, "both `itemOf` and `verifiedEntry` call it" | Fail | `updateOf` computes the same "usable on this node" answer from the same entry and platform (`!entry.platforms.includes(platform)` → `none`; unsupported contract → `needsNewerAutoByteus`). As designed, one rule stays in two places. (AR-004) |
| Engine running / endpoint | `ComputerEngine` (new); `ComputerDocker` endpoint | one owner; Docker only holds what it is given | Pass | — |
| Leftover container removal by label | `sweepAtStart` `computer-manager.ts:342-347` → `ComputerEngine.ensureRunning` | moved to one place | Pass | — |
| Refusal codes | `computer-refusal.ts` | one list | Pass | — |
| Role value `computer-engine` | `ExtensionRole` union (`extension-description.ts:24`) | typed contract | Pass: the composition, the role class and the availability rule compare it as the typed `ExtensionRole` | — |

## Dependency Graph Verdict

Module graph of the current code: `madge@8 --extensions ts --ts-config tsconfig.json --json src` on `autobyteus-server-ts` at `57546c22ee` (2,767 files), collapsed to top folders with `modgraph.py`. `extensions/` imports only `distribution/`. `extension-manager.ts` reaches 13 files, none in `computers/`. `extensions` is outside the base's one strongly connected set (78 modules, which includes `computers`). `computers` imports neither `extensions` nor anything outside its six modules (agent-collaboration, credential-proxy, desktop-streams, logging, persistence, remote-collaboration). The new module edge `computers → extensions` therefore closes no cycle. `tests/architecture/application-computers-dependency-rules.test.ts` forbids only `computers → application-*` and `computers → agent-execution`.

The planned graph is explicit: `Fail` (AR-003). The Dependency Rules give four prose rules. "`computers/**` may import `extensions/` types (the role class)" names neither files nor value vs type, and `ComputerEngineRole` needs `ExtensionError` as a value (`instanceof`, codes). The edges of the new files are not listed:

- `computer-manager.ts → computer-engine.ts`
- `computer-engine.ts → computer-engine-role.ts`, `computer-docker.ts`, `computer-folders.ts`, `computer-refusal.ts`
- `computer-engine-role.ts → extensions/services/extension-manager.ts` (type), `extensions/domain/extension-error.ts` (value), `extension-item.ts` (type), `extension-description.ts` (`ExtensionRole`), `computer-refusal.ts`, `computer-folders.ts` (`HostFolder`)
- `computer-composition.ts → computer-engine.ts`, `computer-engine-role.ts`, `extensions/services/extension-manager.ts` (type)
- `extension-manager.ts → extensions/domain/extension-availability.ts → extension-description.ts`, `extension-item.ts`
- removed: `computer-composition.ts → computer-platform.ts`, `computer-manager.ts → computer-platform.ts`

The forbidden shortcuts are also missing, for example `computer-manager.ts → computer-engine-role.ts` or `→ extensions/**`.

| Common Dependency Break | Added/Extended? | Evidence | Ownership Cause / Move | Verdict |
| --- | --- | --- | --- | --- |
| Cycle between modules | No | `extensions` reaches only `distribution` | — | Pass |
| Back edge against a spine | No | `onStopped` is a notification; `extensions` never imports `computers` | — | Pass |
| Core depending on a feature | No | the extensions framework stays generic (`{ id, provides }`) | — | Pass |
| Boundary bypass | No | the manager reaches the role only through the engine | — | Pass |
| Hidden dependency | No | the engine, role and extensions are passed in from `composeComputers`. The composition move (`composeNodeExtensions` l.338 → before l.273) is synchronous and reads only launch values (`extensions-composition.ts:58-62`). `stopAll` (l.148) still runs before `computers.release()` (l.153), so the subscription is gone only after the parts stopped. | — | Pass |
| Unused or missing edge | Cannot be checked | the planned graph is not listed | — | Fail (AR-003) |

Each import claim in the design checked: "`extensions/**` never imports `computers/**`": `Pass` (madge).

## Interface Boundary Verdict

| Interface | Subject clear | Singular | Identity explicit | Generic risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| Role actions `start {hostFolders}` → `{dockerCommand, dockerHost, dockerConfig}`, `stop` | Pass | Pass | Pass | Low | Pass |
| `ComputerEngineRole.unavailable()` | Pass | Pass | Pass | Low | Fail: the item states it maps are not all reachable here, and the "no item" case is undecided (AR-001, AR-006) |
| `ComputerEngine` (`availability`, `ensureRunning`, `whenRunning`, `stop`, `forget`) | Pass | Pass | Pass | Low | Pass |
| `ExtensionManager.onStopped({ id, provides })` | Pass | Pass | Pass | Low | Pass |
| `computer-folders.ts` roots, `computersFolder`, `engineHostFolders` | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `Pass`. `ComputerEngineRole` translates and validates strictly. `ComputerEngine.availability` is one forwarding method that keeps the manager on one boundary, not a new port.

## Subsystem / Capability-Area Allocation Verdict

| Subsystem | Allocation clear | Decision sound | Supports spine owners | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `computers/` (engine, role, folders) | Pass | Pass | Pass | Pass | — |
| `extensions/` (`onStopped`, availability, v3) | Pass | Pass | Pass | Pass | The role-derived container rule is a recorded choice; its reason ("one fact twice") holds |
| `autobyteus-extensions/computer-engine/` | Pass | Pass | Fail: its install/update lifecycle across `ctx.dir` is undesigned for the node's stop and for a failed Update | Fail | AR-002 |
| `app-data-migrations/` | Pass | Pass | Pass | Pass | AR-007 (folder name) |

## Reusable Owned Structures Verdict

| Structure | Evaluated | Shared file sound | Ownership clear | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Availability rule → `extension-availability.ts` | Pass | Pass | Fail: a third caller is not named | Fail | AR-004 (counted in category 5) |
| `HostFolder` in `computer-folders.ts` | Pass | Pass | Pass | Pass | — |

## Shared Structure Tightness Verdict

| Structure | One meaning per field | No redundant fields | Overlap controlled | Core vs variant | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `ComputerEngineEndpoint` | Pass | Pass | Pass | N/A | Pass | — |
| `ExtensionDescription` (no new field) | Pass | Pass | Pass | N/A | Pass | `needsHost` rightly dropped |

Derived consumers of a changed structure: `Pass`. The `ExtensionRole` union is read by `ExtensionsManager.vue:99-100` (splits private network from the other cards, so computer-engine falls among the other cards), `ExtensionCard.vue:182` (private network only), `server-part-host.ts:131-134` and `private-network-role.ts:173` (private network only). `ComputerRemovalReason` is read by the relay `REPORTED_REASONS`, the SDK union and computer-desk (shown as a string). All are listed in the design or unaffected.

Vocabulary (Principle 9): `Pass`. "Computer Engine" is the extension; "engine" is the running VM and Docker inside it (GLOSSARY update planned).

## File Responsibility Mapping Verdict

| File | Singular | Matches owner | Re-tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `computer-engine.ts`, `computer-engine-role.ts` | Pass | Pass | N/A | Pass | — |
| `computer-manager.ts` (418 → ~440 effective) | Pass | Pass | N/A | Pass | — |
| `extension-manager.ts` | Pass | Pass | N/A | Pass | — |

## Subsystem / Folder / File Placement Verdict

| Path | Placement clear | Folder matches | Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `src/app-data-migrations/migrations/20261211_remove_docker_desktop_computers/` | Fail | Pass | Low | Fail | Precedent: folders are named by slug, with the dated ID inside the class (`migrations/sandboxes-to-computers/`, `SANDBOXES_TO_COMPUTERS_MIGRATION_ID = "20261207_sandboxes_to_computers"`). The prerequisite migration ID is not named. (AR-007) |
| `src/extensions/domain/extension-availability.ts` | Pass | Pass | Low | Pass | — |

## Removal / Decommission Completeness Verdict

| Item | Named | Replacement clear | Scope explicit | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `computer-platform.ts`, `ComputerDocker.info()` | Pass | Pass | Pass | Pass | `info()` has one caller (`computer-platform.ts:21`) |
| `COMPUTER_DOCKER_UNAVAILABLE` | Pass | Pass | Pass | Pass | Also the live test `plain-computer-live.e2e.test.ts:35,92` (it imports `checkComputerPlatform`), listed under live tests |
| Labelled-container pass of the sweep | Pass | Pass | Pass | Pass | unit test l.409-416 |
| Duplicate availability checks | Fail: `updateOf` not named | Pass | Fail | Fail | AR-004 (category 5) |

## Legacy / Backward-Compatibility Verdict

| Area | Legacy retention? | Clean cut explicit | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Docker Desktop path | No | Pass | Pass | Only the sealed migration calls Docker Desktop, once |
| Contract v3 | No | Pass | Pass | Older apps show "Needs a newer AutoByteus" (rule 9 exception) |

## Change / Refactor Safety Verdict

| Area | Sequence realistic | Temporary seams explicit | Cleanup explicit | Verdict |
| --- | --- | --- | --- | --- |
| T-1 steps 1–12 | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed | Present | Bad shape explained | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Role actions | Yes | Pass (JSON) | Pass (rejected alternatives) | Pass | — |
| Two queues | Yes | Pass (design walk) | N/A | Pass | — |

## Design Walk Verdict

`Fail`. My own walks through the code:

- **Two creates while the engine is stopped**: the records are written in the tail. The first `ensureRunning` starts the engine; the second finds it connected. Holds.
- **Create while the last computer is removed**: the removal's final step enqueues `stop`, and the create's record step enqueues `ensureRunning` after it. Holds, because both are enqueued only inside `serialized` steps (`:533`) and the engine queue is FIFO.
- **Engine start fails**: `start_failed` cleanup; `whenRunning` is skipped; the record is deleted; `stop` is enqueued. Holds.
- **Off during `role.start`**: `setEnabled` holds `busy` (`:159-176`), so a new `callAction` gets `EXTENSION_BUSY`. An action already in flight is ordered with the lifecycle `stop` by the provider's own queue. `forget` is enqueued after the `ensureRunning`. Holds.
- **No deadlock**: no engine-queue item waits on the manager's tail, and the manager only enqueues.
- **Update**: `unload` (`:498-504`), then `onStopped`, then the computers are removed, then the new `install(ctx)` runs on the same `ctx.dir` and recreates the VM when the pins changed. A **failed** Update after that install deleted the old VM keeps the old `package/` ("the installed version stays", `:439-442`) with no VM behind it. **Not designed** (AR-002).
- **Install interrupted by the node's stop**: `stageAndPrepare` loads the staged part outside `this.loaded` (`:451-460`). `stopAll` stops only `this.loaded` (`:266-275`), so nothing stops the VM that `install` started (`probes/p3/engine-part.mjs:143` `limactl start`). The next Install meets an existing instance in `ctx.dir`. **Not designed** (AR-002).
- **Refusal on Linux, Windows, an Intel Mac or a Docker node with no catalog entry in memory** (`SignedList` holds nothing until the first verified fetch, `signed-list.ts:35-36, 47-48`; `itemOf` returns `null` without an entry, `:313-314`): `COMPUTER_ENGINE_UNAVAILABLE` "install it". **Wrong refusal** (AR-001).
- **Removal of a `starting` record while its engine start is in flight**: `whenRunning` waits for the engine start. The computer's container is created after that wait, by `startComputer`, outside both queues. A `docker rm` that ran first leaves the later container until the next engine start (the 752 race, unchanged). The design walk says otherwise (AR-005).

## Material Premise Validation

### MP-1: the node stops while Install (or an Update's install) runs the VM

- Related requirement: REQ-004 "an interrupted Install leaves nothing behind"; REQ-005; REQ-008 (Update keeps working)
- Use cases: UC-001, UC-007
- Initiating basis kind: `User` (and `Contract`: REQ-004 names the interrupted Install)
- Trigger: the owner quits AutoByteus, or the node restarts, while the card shows Install progress. Install is a supported action with progress (DS-001). Quitting is always available. P-3 measured Install at 149 s plus about 90 s of download.
- Forward path: `ExtensionManager.install` → `runInstall` → `stageAndPrepare` → `host.load(staged)` → `part.install(ctx)` → `limactl start` (the VM runs while Docker is put in) → node stop → `closeProcessResources` → `extensions.stopAll()` stops `this.loaded` only.
- State and consequence: Lima's host agent is its own process, so the VM keeps running with its memory after the node exits. `ctx.dir` keeps up to about 4 GiB. No `package/` exists, so the card shows Not installed with no Remove. The next Install's `limactl start --name ce` meets the existing instance.
- Reachability: `Reachable`
- Review consequence: AR-002

### MP-2: an Update fails after the new version's install deleted the old VM

- Related requirement: REQ-008, UC-007 ("Update: … engine replaced, next creation works"); the existing contract "update failed: the installed version stays" (`extension-manager.ts:440-441`)
- Initiating basis kind: `User`
- Trigger: the owner clicks Update. The download or VM creation fails, for example on the network (the same failure outcome UC-001 names).
- Forward path: `runUpdate` → `unload` → `stageAndPrepare` → new `install(ctx)`: "an Update whose pins changed deletes the VM and recreates it" (design, production package) → failure → staged package discarded, old `package/` stays → On → the next `create_computer` → `role.start` on the old part → no VM.
- Reachability: `Reachable`
- Review consequence: AR-002

### MP-3: no catalog entry in memory when an agent creates a computer on a host where the engine is not offered

- Related requirement: REQ-007, REQ-009, UC-003, UC-008, AC-006, AC-008
- Initiating basis kind: `System`
- Trigger: `create_computer` on a Docker node, Linux, Windows or an Intel Mac. Either before the first catalog fetch completes (`server-runtime.ts:262` starts it in the background after listen), or while the catalog is `unreachable`/`unverified`, a status the product names.
- Forward path: `ComputerManager.create` → `engine.availability` → `ComputerEngineRole.unavailable` → `enabledProvider` (none) → `list({ refreshCatalog: false })` → no item (`:313-314`) → C-3 "not installed / no item" → `COMPUTER_ENGINE_UNAVAILABLE`.
- Consequence: the agent is told to install an extension that cannot be installed there, instead of `COMPUTER_PLATFORM_NOT_SUPPORTED` with the reason (REQ-007). FU-770-04's card keys on the code, so it would offer Install there.
- Reachability: `Reachable`
- Review consequence: AR-001

## Unresolved Approved-Behavior Or Current-State Gaps

None in the requirements. See the findings.

## Review Decision

`Fail`. Classification: `Design Impact`.

## Findings

### AR-001: the refusal on hosts where the engine is not offered depends on a catalog entry in memory (Medium, category 11)

- Type: Design Impact. Scope: Within Approved Scope. Changes approved behavior: No.
- Protects: REQ-007, REQ-009, UC-003, UC-008, AC-006, AC-008
- Problem: the design moves the platform gate entirely into the extension item ("No core platform gate remains"). Without a catalog entry there is no item (`extension-manager.ts:313-314`; `signed-list.ts:35-36`). The C-3 "no item" text then tells agents on a Docker node, Linux, Windows or an Intel Mac to install the Computer Engine, with `COMPUTER_ENGINE_UNAVAILABLE`. Today those hosts get `COMPUTER_PLATFORM_NOT_SUPPORTED` deterministically. The container fact is known locally (`runsInContainer`) but is routed through the missing item too.
- Evidence: MP-3.
- Required update: decide the "no item" case in `ComputerEngineRole.unavailable()`. For example: ask with `refreshCatalog: true` when no item exists (bounded 10 s, as Install's `verifiedEntry` already does), and state the refusal when the catalog still cannot be read. Also state whether the container reason is decided without the catalog. Walk it for a Mac, a Docker node and Linux, online and offline.
- Proportionate: one rule and one walk row; no new owner.
- Recipient: Solution Designer

### AR-002: the Computer Engine package's install/update lifecycle in `ctx.dir` is undesigned for the node's stop and for a failed Update (Medium, category 11)

- Type: Design Impact. Scope: Within Approved Scope. Changes approved behavior: No.
- Protects: REQ-004 ("an interrupted Install leaves nothing behind"), REQ-005, REQ-008, UC-001, UC-007
- Problem:
  - **Interrupted Install.** A VM that `install` started keeps running after the node stops. Nothing in the framework stops a staged part (`stopAll` covers `this.loaded` only), and its leftovers make the next Install fail on the existing instance.
  - **Failed Update.** An Update whose install deleted the old VM and then failed leaves the kept old version with no VM.
  - The design covers only "install … leaves nothing on failure" for a failure inside `install`.
- Evidence: MP-1, MP-2; `extension-manager.ts:266-275, 439-460`; `probes/p3/engine-part.mjs:123-163`.
- Required update: name who cleans what and when, and walk both cases. Two of the possible answers:
  - for MP-1: the package's `install` first stops and deletes whatever its earlier run left in its own Lima home; and either the node's stop reaches a part that is installing, or the design records how long an orphan VM may run;
  - for MP-2: verify every new pin before the old VM is touched, and make the old version's `start` say why (or recreate) when its VM is gone.
  The choice is the Solution Designer's. If any case is accepted as a residual risk against REQ-004, that is the founder's call (Requirement Gap).
- Proportionate: package-level rules and one optional framework hook; no new core owner.
- Recipient: Solution Designer

### AR-003: the planned dependency graph is not explicit (Medium, category 6)

- Type: Design Impact. Scope: Within Approved Scope. Changes approved behavior: No.
- Protects: REQ-006 (one engine path, `ComputerDocker` reached only through the engine), UC-002, UC-007
- Problem: "Dependency Rules" gives four prose rules. The edges of the new and changed files are not listed with their spine steps. "May import `extensions/` types" does not match the value import of `ExtensionError` the role needs. The forbidden shortcuts are not named (for example `computer-manager.ts → computer-engine-role.ts`, `computer-manager.ts → extensions/**`). Code review cannot check the real graph against the plan.
- Evidence: the Dependency Graph Verdict above. My graph shows no cycle: `extensions` imports only `distribution`.
- Required update: list the edges (the list in the Dependency Graph Verdict can be taken over), each with its spine step and type/value, plus the forbidden edges.
- Proportionate: a table in the design; no structural change.
- Recipient: Solution Designer

### AR-004: the availability rule keeps a third copy in `updateOf` (Medium, category 5)

- Type: Design Impact. Scope: Within Approved Scope. Changes approved behavior: No.
- Protects: UC-008, REQ-009 (one availability rule)
- Problem: `updateOf` (`extension-manager.ts:348-351`) decides "is the catalog's version usable on this node" from the same entry and platform: platforms → `none`, contract version → `needsNewerAutoByteus`. The design's overlap verdict says only `itemOf` and `verifiedEntry` call the new rule, so one rule stays in two places in the file the design touches.
- Required update: route `updateOf` through `extension-availability.ts`, or record why its result differs, with the line.
- Recipient: Solution Designer

### AR-005: the design walk's "removal of a starting record" row is inaccurate (Low, category 11)

- The row says `whenRunning` "removes the container if it was created". The container is created after the engine start, by `startComputer`, outside both queues. `whenRunning` waits only for the engine start, so a `docker rm` that runs first leaves the later container in a running engine until the next engine start. This is the 752 race, unchanged; when no record is left, the engine `stop` now ends it sooner. Correct the row. A follow-up is optional (see Residual Risks).

### AR-006: C-3's "installing or updating" message is not reachable from `unavailable()` during an Update (Low, category 7)

- During an Update the provider stays `enabled: true` with a readable `package/`, so `enabledProvider` returns it and `unavailable()` returns `null`. The refusal then comes from `start`'s `EXTENSION_BUSY` → `COMPUTER_ENGINE_UNAVAILABLE` mapping. Say which message that mapping uses, and correct the C-3 row.

### AR-007: the migration's folder path and prerequisite (Low, category 9)

- Name the folder by slug, following the precedent (for example `migrations/remove-docker-desktop-computers/`, ID `20261211_remove_docker_desktop_computers` in the class). Name its `prerequisiteMigrationIds` (presumably `20261207_sandboxes_to_computers`).

### AR-008: stale "rootless" wording in the supplements (Low, category 1)

- The investigation notes' External Contracts table and the requirements' External Contracts row still describe rootless Docker. P-3 finding 1 chose rootful Docker in the VM. Align the wording; isolation is not weaker, since Docker Desktop's VM is rootful too.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 9.5 | AR-008 |
| 2 | Data Contract And Persisted Data | 10 | — (AR-001's refusal rule is counted in category 11) |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 8 | AR-004 |
| 6 | Dependency Graph | 8 | AR-003 |
| 7 | Interface Boundaries | 9.5 | AR-006 |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 9.5 | AR-007 |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 8 | AR-001, AR-002, AR-005 |

Overall: 9.3 / 10 (average of 11 categories). Below 9.5: category 5 (AR-004), category 6 (AR-003), category 11 (AR-001, AR-002).

## Classification

`Design Impact`

## Recommended Recipient

Solution Designer

## Residual Risks

- **U-5, folders on other volumes.** `/Volumes` is shared read-only, but P-3 did not show that a folder on an external drive mounted under `/Volumes` (another file system) is visible in the VM. API/E2E should share one such folder once. If it is not visible, the shared-folder root check would admit a folder the computer cannot see.
- **The 752 starting-removal race** (AR-005) leaves a container until the next engine start. It is pre-existing; a follow-up is optional.
- **`engineStopped` is called with `void`** from the `onStopped` listener. Like `sweepAtStart`, it must log and never reject, or the process sees an unhandled rejection. Implementation note.
- **`ensureRunning`'s leftover listing.** The pass "moves" from `sweepAtStart`, which catches and logs. Keep that: a failed listing does not fail the create.
- **Engine `stop` failure** (EXTENSION_BUSY during Update/Remove, or ACTION_FAILED) leaves the VM running until the next stop or lifecycle stop. It is logged and acceptable.
- **T-2 (Linux)** needs P-2 and a narrow revision. Until then, Linux refuses as today.
- **`AUTOBYTEUS_COMPUTER_ENGINE_DOWNLOADS`** follows the package precedent (`AUTOBYTEUS_VOICE_INPUT_MANIFEST_URL`, `AUTOBYTEUS_TAILSCALE_PROGRAM_URL`); not a finding.

## Latest Authoritative Result

- Review Decision: `Fail`
- Material-Premise Gate: `Pass`. MP-1, MP-2 and MP-3 are reachable and drive AR-002 and AR-001. No in-scope machinery rests on an unsupported premise; DS-006's stop at node start rests on the established start-sweep contract for crash leftovers.
- Score: overall 9.3/10; category 5 = 8 (AR-004), category 6 = 8 (AR-003), category 11 = 8 (AR-001, AR-002, AR-005), categories 1, 7, 9 = 9.5 (AR-008, AR-006, AR-007)
- Notes: the core architecture is sound and verified against the code. The verified parts: the two queues and their order, `onStopped` as a generic notification, the composition move, contract v3 with the role-derived container rule, the clean removal of the Docker Desktop path, and the isolation (rootful Docker in the VM; shares limited to the roots read-only and the computers folder read-write; P-3). The findings are bounded additions.
