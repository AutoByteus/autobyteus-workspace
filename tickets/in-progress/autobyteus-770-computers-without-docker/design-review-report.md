# Design Review Report — autobyteus-770 Computers without Docker (T-1, macOS)

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (Approved for macOS, SR-004 baseline + DEC-011)
- Upstream Investigation Notes: `investigation-notes.md` (P-1, P-1b, P-3)
- Upstream Solution Revision Record: `solution-revision-record.md` (SR-001…SR-007)
- Reviewed Design Spec: `design-spec.md` (SR-007, branch `codex/autobyteus-770-computers-without-docker` @ `2f756f87de`)
- Supplemental Task Artifacts Reviewed: `follow-ups.md`; `evidence/P-3/walk.log`; `probes/p3/engine-part.mjs`; `handoff-architecture-review-SR-005.md`
- Relevant Solution Revision IDs: SR-007 (the engine's short folder, from CRR-001 F-1), SR-006, SR-005, SR-004 (requirements baseline)
- Architecture Review Revision Record: `architecture-review-revision-record.md` (same folder)
- Current Architecture Review Revision ID: `ARCH-REV-003`
- Current Review Round: 3
- Trigger: SR-007, a narrow design revision from implementation's Design Impact on code review CRR-001 F-1 (Lima's 104-byte socket limit); also reviewed `code-review-report.md` (CRR-001) and `implementation-handoff.md`
- Prior Review Round Reviewed: ARCH-REV-002 (Pass, 10)
- Latest Authoritative Round: ARCH-REV-003 (only the SR-007 delta is re-reviewed; every other verdict is carried from ARCH-REV-002, which the implementation's code review confirmed use case by use case)
- Current-State Evidence Basis: worktree base `526161cb80`. `origin/personal` is 81 commits ahead, but nothing under `autobyteus-server-ts/src/{computers,extensions,compositions,application-computers,app-data-migrations}` changed, so the cited lines are current. Code opened at every cited line: `computer-manager.ts`, `computer-docker.ts`, `computer-folders.ts`, `computer-inputs.ts`, `computer-pairing.ts`, `computer-composition.ts`, `build-studio-server.ts`, `extensions-composition.ts`, `extension-manager.ts`, `extension-description.ts`, `extension-item.ts`, `server-part-host.ts`, `signed-list.ts`, `private-network-role.ts`, `application-computer-event-relay.ts`, `computer-lifecycle.ts`, the sandboxes-to-computers migration, the computer-desk app, the web consumers of `provides`, and `autobyteus-extensions` (`627cf13`). Round 2 also opened `extension-state-store.ts` (folder layout), the existing extensions' `stop` (`voice-input`, `private-network-tailscale`, `private-network-own-vpn`: each tolerates a stop without a start), and `tests/architecture/app-data-migration-boundaries.test.ts`.

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Classification rationale reviewed: a new provider role in a frozen contract (DESIGN.md rule 9, second exception), two queues whose order matters, removal of the only engine path, a migration that acts on external state, and two second repositories.
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none

## SR-007 Delta Review (ARCH-REV-003)

The change: the role `computer-engine` gets a second folder, `ctx.shortDir` = `<app data>/vm/<first 6 hex of SHA-256(id)>`.
- The package keeps Lima's home there (instance `c`); everything else stays in `ctx.dir`.
- Owners: `ExtensionStateStore.shortDir(id)` gives the path; `ServerPartHost` passes it by role, like `ctx.privateNetwork`; `ExtensionManager` deletes it on Remove and in the unfinished-install sweep.
- The folder is kept on Update.

| Check | Result | Evidence |
| --- | --- | --- |
| Behavior basis | Pass | CRR-001 F-1 (`code-review-report.md` C-1): Lima refuses a `hostSocket` of 104 bytes or more (`pkg/limayaml/validate.go`); with the old layout the path is 86 + n bytes. REQ-001 (every Apple-silicon Mac) needs the fix. No intended behavior changes. |
| Data contract (C-2 context field) | Pass | One field with one meaning (a short folder for length-limited paths), one writer (core gives the path; the part creates the folder) and one reader (the Computer Engine package). Contract v3 is unreleased, so the field belongs to v3 under rule 9's extension exception; no migration (the folder is new). |
| Budget | Pass | `/Users/<n>/.autobyteus/server-data` is 31 + n bytes. Adding `/vm/xxxxxx` (10) and `/c/ssh.sock.<16>` (28) gives 69 + n, so 69 + n ≤ 103 → n ≤ 34. In general the app data folder's real path must be at most 65 bytes. A longer one is refused at Install before any download, and by `start`. |
| Ownership | Pass | The store already owns every extension path (`extension-state-store.ts:18-27`). The host already gives role-specific context (`server-part-host.ts:131-134`). The manager already deletes extension folders on Remove and in the sweep. No second owner. |
| Separation between providers | Pass | The ID's hash keeps two providers' folders apart (collision 1 in 16.7 M). Deleting the folder for an extension that never used it is a no-op. |
| Collisions in the app data root | Pass | No code in `src` lists the app data folder's root (searched `readdir` over app data paths, and `"vm"`). The only listings are inside `<extensions>/` (`extension-state-store.ts:33, 44`). |
| Dependency graph | Pass | No new module edge: store → `node:path`/`crypto`; manager → store, host (existing). |
| Rejected options | Pass, reasons hold | A folder in the user's home would put a test node's VM into the real AutoByteus folder (TESTING.md). Moving every extension's storage is a larger change. Symbolic links don't help, because Lima resolves them. |
| Design walk | Pass | New rows: Remove deletes both folders; a long path is refused at Install; two providers stay separate. The sweep deletes `shortDir` with the unfinished install's folder. Update keeps it, and the package's install order (stamp) replaces the instance inside it. |
| C-1 card text (CRR-001 F-2) | Pass | States the download, the disk use (about 4 GB, up to 100 GB), and that Remove frees it, in both languages: REQ-004. |

Implementation notes for SR-007 (not findings):
4. Delete `shortDir` before `<extensions>/<id>/`, in Remove and in the sweep. The sweep finds leftovers by `<id>/`; with that order, a Remove cut off between the two deletions leaves an extension that can be removed again, never an untracked VM disk under `<app data>/vm/`.
5. API/E2E test nodes need an app data folder whose real path is at most 65 bytes. The macOS `TMPDIR` (`/private/var/folders/xx/…/T/`, about 49 bytes) leaves about 16. P-1b used `/private/tmp/ab770t`.

Residual: a custom app data folder longer than 65 bytes, or an account name over 34 characters, cannot run the engine; the refusal names the folder and its length. The desktop app's data folder is fixed, so this reaches only unusual setups.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: Yes. Computers run only on the Computer Engine extension's Lima VM (DEC-009). The refusal code is renamed `COMPUTER_ENGINE_UNAVAILABLE` (DEC-010). Old Docker Desktop computers are cleaned up once at the update (REQ-012). The install card is out of scope (DEC-011). SR-006 changes no intended behavior.
- Relevant existing behavior and evidence confirmed: platform gate `computer-platform.ts:13-31`; the one serialized tail `computer-manager.ts:533`; the start sweep `:335-354`; Docker via the host's default CLI `computer-docker.ts:120`; extension Off/unload/stopAll at `extension-manager.ts:173-175, 498-504, 266-275`; the availability rule at `:315-317`, `:348-351`, `:390-398`; the staged part at `:451-460`; the catalog's in-memory copy at `signed-list.ts:35-36`.
- Scope guardrail confirmed: In Scope T-1 = UC-001…UC-008, UC-010, UC-012 on Apple silicon. UC-011 (Linux) is staged to T-2 after P-2. Out of scope: the install card (FU-770-04), the loopback limit (FU-770-01), Windows, paired-node computers.
- Every prospective blocking `Design Impact` finding is traceable: N/A (no open finding)
- Remaining material ambiguity: none
- Use cases missing from the design: none. Since SR-006, the interrupted Install (REQ-004) and the failed Update (UC-007) are carried by DS-001.
- Statements about existing code, opened at their lines: all hold. The SR-006 claims also hold: `runInstall` writes the `state.json` entry only after the swap (`:411-414`), `stopAll` covers `this.loaded` only (`:268`), and the store layout puts `package/`, `package.new/`, `data/` and `extension.log` under `<extensions>/<id>/` (`extension-state-store.ts:20-27`).

| UC ID | UC Status | Design Alignment | Trigger / Current-State Evidence | Spines / Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 Install | New | Pass | Pass | Pass: DS-001 with `installingParts`, the start sweep, and the package's order and stamp | Confirmed | — |
| UC-002 create on the engine | New | Pass | Pass | Pass (DS-002) | Confirmed | — |
| UC-003 no engine | Changed | Pass | Pass | Pass: the C-3 refusal rule, steps 1–5 | Confirmed | — |
| UC-004/005 Docker Desktop present | Removed | Pass | Pass | Pass: `ComputerDocker` has no default endpoint | Confirmed | — |
| UC-006 removal, stop, node start | Changed | Pass | Pass | Pass (DS-003, DS-006) | Confirmed | — |
| UC-007 Off / Update / Remove | New | Pass | Pass | Pass: DS-004; failed Update in DS-001 (stamp, "Not set up") | Confirmed | — |
| UC-008 not offered here | New | Pass | Pass | Pass: container decided locally; catalog fetched once when no item; `verified` vs not | Confirmed | — |
| UC-009 application computers | Passing through | Pass | Pass | Pass | Confirmed | — |
| UC-010 host reach, folders | Changed | Pass | Pass | Pass (P-1b, P-3) | Confirmed | — |
| UC-011 Linux | New | Staged to T-2 | Pending P-2 | Shaped only | Confirmed as staged | — |
| UC-012 upgrade cleanup | New | Pass | Pass | Pass (DS-005 + DS-006) | Confirmed | — |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status/Approval | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `investigation-notes.md` | Pass | Pass | Pass | Pass: the External Contracts row now says P-1 used rootless and the design uses rootful (P-3 finding 1). The remaining "rootless" rows are P-1's measured facts. | Pass | — |
| `requirements-doc.md` | Pass | Pass | Pass | Pass: the External Contracts row says rootful inside the VM | Pass | — |
| `follow-ups.md` | Pass | Pass | Pass | Pass | Pass | — |
| P-3 evidence and probes | Pass | Pass | Pass | Pass | Pass (disposable) | — |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment is present | Pass | design-spec Task Design Health | — |
| Root-cause classification is explicit | Pass | feature on sound owners; one duplication removed | — |
| Refactor decision is explicit | Pass | availability rule moved to one domain function first | — |
| Refactor decision is supported | Pass | all three copies (`itemOf`, `verifiedEntry`, `updateOf`) call `extension-availability.ts`; the newer-version comparison stays in `updateOf` | — |

## Data Contract Verdict

| Record / Message | Meaning, writer, reader | Identities / lifecycle | Flows walked with examples | Checked against real dependencies | Layers follow without mappings | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| C-1 `extension.json` (role `computer-engine`, contract v3) | Pass | Pass | Pass | Pass (P-3) | Pass | Pass |
| C-2 role actions `start`/`stop`/`status` | Pass | Pass: call order; `stop` during `start` | Pass | Pass (P-3 17/18; the 18th explained) | Pass | Pass |
| C-3 refusal codes, refusal rule, reason `computer_engine_stopped` | Pass | Pass | Pass: each item state, `start`'s ExtensionError codes and the no-item cases have one row; walk rows cover a Mac, a Docker node and Linux/Windows/Intel Mac, online and offline | Pass | Pass | Pass |
| C-4 one-time cleanup | Pass | Pass | Pass | Unit fixtures planned | Pass | Pass |
| The package's stamp `engine.json` `{ pins }` (package-private) | Pass: written last in `install` step 3; read by `install` steps 1/3 and by `status`/`start` | Pass | Pass (five walk rows) | Scripted `limactl` tests planned | Pass | Pass |

## Persisted-Data Transition Verdict

| Area / Stored Subject | Approved Decision | Evidence Sufficient | Proportionate | Migration Safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `computers.json`, `computer` peers | Not Affected (removed by the start sweep, as at every start) | Pass | Pass | N/A | Pass | — |
| Docker Desktop containers (external) | One sealed migration, never retried | Pass | Pass | Pass: bounded 20 s / 60 s; `SUCCEEDED` / `SUCCEEDED_WITH_WARNINGS`; frozen readers; prerequisite `20261207_sandboxes_to_computers` | Pass | — |
| `<extensions>/<id>/` leftovers of an unfinished Install/Update | Discard: swept at the next start when it has no `state.json` entry and no `package/`, after the staged part's `stop(ctx)`; a stale `package.new/` likewise; nothing when `state.json` is unreadable | Pass | Pass | N/A | Pass | — |

## Spine Inventory Verdict

| Spine ID | Scope | Readable | Narrative | Facade vs owner | Naming | One owner per node, call order | Off-spine off main line | Secondary attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 Install/Update | UC-001, UC-007 | Pass | Pass | Pass | Pass | Pass: the framework stops and sweeps; the package clears its own run and holds its stamp | Pass | Pass (the start sweep at `startEnabled`) | Pass |
| DS-002 Create | UC-002/003/008/010 | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-003 Remove/stop | UC-006 | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-004 Provider stopped | UC-007 | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-005 Upgrade cleanup | UC-012 | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |
| DS-006 Node start | UC-006, UC-012 | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Public entry clear | Internals internal | Bypass controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `ComputerManager` → `ComputerEngine` | Pass | Pass | Pass: forbidden edges name `computer-manager.ts → computer-engine-role.ts` and `→ extensions/**` | Pass | — |
| `ComputerEngine` → `ComputerDocker` | Pass | Pass | Pass | Pass | — |
| `ExtensionManager` (adds `roleUnavailableHere`) | Pass | Pass: the role reads the rule's local part through the manager, not `extension-availability.ts` directly | Pass | Pass | — |

## Existing Capability / Subsystem Reuse Verdict

| Need / Concern | Checked | Decision sound | New piece justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Provider lookup and strict reading | Pass | Pass: mirrors `PrivateNetworkRole` | Pass | Pass | — |
| Engine state and its queue | Pass | Pass | Pass | Pass | — |
| Stop notice | Pass | Pass: beside the existing `onRemoved` | Pass | Pass | — |
| Availability rule | Pass | Pass: one function, three callers | Pass | Pass | — |
| Stopping and sweeping unfinished installs | Pass | Pass: the Extension Manager already owns every part's lifecycle and the folders (sole writer of `state.json`) | Pass | Pass | Generic for any extension; the existing parts' `stop` tolerates a stop without a start |

## Ownership Overlap Verdict

| Item | Owners (`path:line`) | Design's Verdict | Holds Against The Code? | Problem It Causes |
| --- | --- | --- | --- | --- |
| Availability rule | `itemOf` `:315-317`, `verifiedEntry` `:390-398`, `updateOf` `:348-351` → `extension-availability.ts` | one owner, three callers; local part exposed as `roleUnavailableHere` | Pass | — |
| Engine running / endpoint | `ComputerEngine`; `ComputerDocker` endpoint | one owner | Pass | — |
| Leftover container removal by label | `sweepAtStart` `:342-347` → `ComputerEngine.ensureRunning` | moved | Pass | — |
| Leftovers of an unfinished Install | Extension Manager (folder, part stop) and package (its own instance and files, via its stamp) | separate owners: the manager owns `<id>/` and parts; the package owns what is inside `ctx.dir` | Pass: the manager decides from `state.json` + `package/` (`:411-414`), and the package from its own stamp. A change to the package's layout touches only the package. | — |
| Refusal codes | `computer-refusal.ts` | one list | Pass | — |

## Dependency Graph Verdict

Module graph of the current code: carried from ARCH-REV-001, because the base is unchanged (madge@8 on `autobyteus-server-ts` at `57546c22ee`, collapsed to top folders). `extensions/` imports only `distribution/`, and `extensions` is outside the base's one strongly connected set. The new module edge `computers → extensions` closes no cycle.

The planned graph is explicit: `Pass`. The design's Dependency Rules list the edges with T/V and spine steps, the removed edges, and the forbidden shortcuts. The listed edges add no cycle:
- `extension-availability.ts → extension-description.ts, extension-item.ts`: neither imports back;
- `computer-engine-role.ts → extensions/{services,domain}`: `extensions` does not reach `computers`.

The migration's line ("the migration framework's types and its own files only") is read together with the rule beside it: `app-data-migration-boundaries.test.ts` allows `domain/**`, `frozen/**` and its own folder. So the existing shared frozen node-identity reader is allowed; see the implementation notes.

| Common Dependency Break | Added/Extended? | Evidence | Ownership Cause / Move | Verdict |
| --- | --- | --- | --- | --- |
| Cycle between modules | No | above | — | Pass |
| Back edge against a spine | No | `onStopped` is a notification | — | Pass |
| Core depending on a feature | No | the extensions framework stays generic | — | Pass |
| Boundary bypass | No | forbidden edges listed | — | Pass |
| Hidden dependency | No | everything is passed in from `composeComputers`; the composition move is synchronous | — | Pass |
| Unused or missing edge | No | each edge names its spine step | — | Pass |

Each import claim in the design checked: `Pass`.

## Interface Boundary Verdict

| Interface | Subject clear | Singular | Identity explicit | Generic risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| Role actions `start {hostFolders}` → endpoint, `stop`, `status` | Pass | Pass | Pass | Low | Pass |
| `ComputerEngineRole.unavailable()` (ordered rule) | Pass | Pass | Pass | Low | Pass |
| `ComputerEngine` | Pass | Pass | Pass | Low | Pass |
| `ExtensionManager.onStopped`, `roleUnavailableHere(role)` | Pass | Pass | Pass | Low | Pass |
| `unavailableReason(entry, host)`, `roleUnavailableReason(role, host)` | Pass | Pass | Pass | Low | Pass |
| `computer-folders.ts` additions | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `Pass`. `roleUnavailableHere` gives the role the rule's local part without handing it the host facts; `ComputerEngine.availability` keeps the manager on one boundary.

## Subsystem / Capability-Area Allocation Verdict

| Subsystem | Allocation clear | Decision sound | Supports spine owners | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `computers/` | Pass | Pass | Pass | Pass | — |
| `extensions/` | Pass | Pass | Pass | Pass | — |
| `autobyteus-extensions/computer-engine/` | Pass | Pass | Pass: install order (clear, download/verify, replace only on changed pins, stamp last) | Pass | — |
| `app-data-migrations/` | Pass | Pass | Pass | Pass | — |

## Reusable Owned Structures Verdict

| Structure | Evaluated | Shared file sound | Ownership clear | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Availability rule → `extension-availability.ts` | Pass | Pass | Pass | Pass | — |
| `HostFolder` in `computer-folders.ts` | Pass | Pass | Pass | Pass | — |

## Shared Structure Tightness Verdict

| Structure | One meaning per field | No redundant fields | Overlap controlled | Core vs variant | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `ComputerEngineEndpoint` | Pass | Pass | Pass | N/A | Pass | — |
| `ExtensionDescription` (no new field) | Pass | Pass | Pass | N/A | Pass | — |

Derived consumers of a changed structure: `Pass` (as in ARCH-REV-001: the web's `provides` readers, the relay, the SDK union, computer-desk).

Vocabulary (Principle 9): `Pass`.

## File Responsibility Mapping Verdict

| File | Singular | Matches owner | Re-tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `computer-engine.ts`, `computer-engine-role.ts` | Pass | Pass | N/A | Pass | — |
| `computer-manager.ts` (~440 effective) | Pass | Pass | N/A | Pass | — |
| `extension-manager.ts` (~455 effective) | Pass | Pass: the part lifecycle at start and stop is this owner's | N/A | Pass | — |

## Subsystem / Folder / File Placement Verdict

| Path | Placement clear | Folder matches | Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `src/app-data-migrations/migrations/remove-docker-desktop-computers/` | Pass | Pass | Low | Pass | ID in the class; prerequisite named; appended last |
| `src/extensions/domain/extension-availability.ts` | Pass | Pass | Low | Pass | — |

## Removal / Decommission Completeness Verdict

| Item | Named | Replacement clear | Scope explicit | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `computer-platform.ts`, `ComputerDocker.info()` | Pass | Pass | Pass | Pass | — |
| `COMPUTER_DOCKER_UNAVAILABLE` | Pass | Pass | Pass | Pass | — |
| Labelled-container pass of the sweep | Pass | Pass | Pass | Pass | — |
| Duplicate availability checks (three) | Pass | Pass | Pass | Pass | — |

## Legacy / Backward-Compatibility Verdict

| Area | Legacy retention? | Clean cut explicit | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Docker Desktop path | No | Pass | Pass | — |
| Contract v3 | No | Pass | Pass | — |

## Change / Refactor Safety Verdict

| Area | Sequence realistic | Temporary seams explicit | Cleanup explicit | Verdict |
| --- | --- | --- | --- | --- |
| T-1 steps 1–12 | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed | Present | Bad shape explained | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Role actions | Yes | Pass | Pass | Pass | — |
| Refusal rule | Yes | Pass (ordered steps + walk rows) | N/A | Pass | — |
| Install order and stamp | Yes | Pass | N/A | Pass | — |

## Design Walk Verdict

`Pass`. My walks through the code:

- **Two queues** (carried from ARCH-REV-001): `ensureRunning` and `stop` are enqueued only inside `serialized` steps, and no engine-queue item waits on the manager's tail, so the order holds and nothing can deadlock.
- **Refusal rule**:
  - Docker node: step 1 (`runsInContainer` is a launch fact, `extensions-composition.ts:59`) gives `container`, online and offline.
  - Mac, catalog in memory: `notInstalled`, "install it".
  - Mac or Linux, no item: one `fetch()` (bounded 10 s, `SIGNED_LIST_FETCH_TIMEOUT_MS`). If it verifies, the item answers (a Mac gets "install it"; Linux gets `platform`); if not verified, "cannot be read now". `SignedList` keeps the last verified entries when a later fetch fails (`signed-list.ts:4, 13`), so an earlier copy still answers.
  - Update running: the provider is still on, so step 2 passes; then `start` gets `EXTENSION_BUSY` and the "being updated" text.
- **Quit during Install**: `stopAll` stops the staged part (5 s), and its `stop(ctx)` stops the instance. Next start: the folder has no entry and no `package/`, so it is swept.
- **Crash during Install**: the next start's sweep loads `package.new/` (SHA-verified at stage, before `install` ran), then calls `stop(ctx)` and deletes the folder.
- **Update fails while downloading**: step (2) fails; the old VM and stamp are untouched; the existing "Update to v failed" message shows.
- **Update fails after the VM was replaced**: no stamp of the old pins, so `status` is not ready and `start` throws "Not set up". `create_computer` gets `COMPUTER_START_FAILED` with that text, and Update is still offered.
- **The existing extensions** (Voice Input, Tailscale, Your VPN) now get `stop(ctx)` on a staged part. Their `stop` only clears in-memory state or stops a child process (`voice-input/server/index.mjs:255`, `private-network-tailscale/server/index.mjs:347`, `private-network-own-vpn/server/index.mjs:116`), so it is harmless.

## Material Premise Validation

MP-1, MP-2 and MP-3 (ARCH-REV-001) stay `Reachable`, and SR-006 now carries each through DS-001 or C-3. One new premise:

### MP-4: the owner clicks Install on a leftover folder while the start sweep is removing it

- Initiating basis kind: `User`
- Trigger: within the few seconds after the node listens (`startEnabled` is called with `void` in `server-runtime.ts:263`), the owner clicks Install on the extension whose previous Install was cut off.
- Assessment: two individually supported actions joined only by timing. No product goal makes them concurrent (Principle 2).
- Reachability: `Technically Possible but Unsupported/Contrived`
- Review consequence: not a finding. Implementation note 1 below names a cheap guard.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`.

## Findings

None open. ARCH-REV-001's AR-001…AR-008 are resolved (see `architecture-review-revision-record.md`, ARCH-REV-002).

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | 10 | — |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 10 | — |

Overall: 10 / 10.

## Classification

N/A (Pass)

## Recommended Recipient

Implementation Engineer (primary); Solution Designer (informational)

## Residual Risks

- **R-F (U-5):** a shared folder on an external volume under `/Volumes` is not yet shown visible in the VM. API/E2E checks it once; if it is not visible, the design comes back.
- **The 752 starting-removal race** is unchanged; a container left by it goes when the engine stops or at the next engine start.
- **An install that keeps running after `stopAll`:** the frozen server-part interface has no abort, so it could run one more step (for example `limactl start`) before the process exits. The next start's sweep stops and deletes it, as for a crash.
- **T-2 (Linux)** needs P-2 and a narrow revision.

## Implementation Notes (not findings)

1. Run the start sweep for each extension under its `busy` reservation, or skip a busy one, so an Install the owner starts right after the node listens is never deleted (MP-4). Only consider directories whose name passes `isExtensionId`.
2. The migration may import the shared frozen node-identity reader (`app-data-migrations/frozen/released-node-identity-file.ts`), as the sandboxes migration does; the boundary test allows `frozen/**`.
3. From ARCH-REV-001:
   - `engineStopped` logs and never rejects;
   - the leftover-container pass in `ensureRunning` logs and goes on;
   - a failed engine `stop` is logged.

## Latest Authoritative Result

- Review Decision: `Pass` (ARCH-REV-003, SR-007)
- Material-Premise Gate: `Pass`. MP-1…MP-3 are carried by the design; MP-4 is unsupported and drives no machinery.
- Score: overall 10/10; no category below 10 (SR-007 delta scored in its own section; other categories carried from ARCH-REV-002).
- Notes: ARCH-REV-002 resolved AR-001…AR-008. ARCH-REV-003 passes SR-007's `ctx.shortDir`, with implementation notes 4 and 5.
