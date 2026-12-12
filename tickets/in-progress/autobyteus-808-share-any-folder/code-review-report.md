# Code Review Report: autobyteus-808 — Shared folders and computers you manage

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (UC-001…UC-024, REQ-001…026, AC-001…027, DEC-001…038)
- Investigation Notes Reviewed As Context: `investigation-notes.md` (the parts the design cites)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (to SR-019)
- Design Spec Reviewed As Context: `design-spec.md` (SR-019)
- Supplemental Task Artifacts Reviewed As Context: the UI/UX spec `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/shared-folders-808/ui-ux-spec.md` (the screen authority, design-spec.md:128); `follow-ups.md`; the project's `DESIGN.md`
- Relevant Solution Revision IDs: SR-001…SR-019
- Design Review Report Reviewed As Context: `design-review-report.md` (ARCH-REV-002 Pass)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-001, ARCH-REV-002
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-001
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-001`
- Current Review Round: 1
- Review Scope: `Full Review`
- Review Scope Evidence (round >1): N/A
- Trigger: the implementation engineer's IR-001 handoff (initial baseline)
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Reviewed commits:
  - superrepo `32984bde4e` (code base `507a322ab2`; SR-019 docs in `ee0cab68fd`);
  - extensions `a0eb4a5` (base `ac4ed3d`);
  - skills `c30007e` (base `9473526`).
  All read with `git show <commit>:<path>`, not from the working tree.

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none; the size and risk hold (three repositories, a new state machine, persisted lists, a contract change in C-2).

## Review Scope

- Changed implementation and behavior reviewed:
  - the Shared folders list (C-A) and its refusals;
  - the kept-computer records and state machine (C-B);
  - temporary computers on the new resolver;
  - the engine (`ensureRunning(keep)`, leftovers, restart, stop and remove);
  - Docker (named volumes, the Engine API pull);
  - the pairing changes;
  - the REST routes (C-E) and route permissions;
  - the agent tools (C-F);
  - the composition;
  - the web stores, client, settings panels and Computers tab;
  - Electron `open-folder`;
  - the engine package (C-2 `mountPoint`, C-D stamp, DS-015 in-place update);
  - the agent skill;
  - the module docs.
- Files / areas reviewed:
  - server `src/computers/*`, `src/agent-tools/computers/*`, `src/api/rest/{computers,shared-folders,index}.ts`, `src/api/security/node-route-permissions.ts`, `src/compositions/{computer-composition,build-studio-server,studio-application-services}.ts`, `src/application-computers/*`, `src/application-platform/runtime/build-application-platform-runtime.ts`;
  - web `stores/{managedComputersStore,sharedFoldersStore}.ts`, `utils/computersClient.ts`, `composables/useControlledComputerNodes.ts`, `components/settings/sharedFolders/*`, `components/workspace/tools/{ComputersPanel,StoppedComputerTile,DesktopTile}.vue`, `components/settings/{ExtensionsManager.vue,extensions/*,nodes/NodeRow.vue}`, `electron/{application/electronApplication.ts,preload.ts,types.d.ts}`, `localization/messages/{en,zh-CN}/sharedFolders.ts`;
  - extensions `computer-engine/{server/index.mjs,ui/index.html,extension.json}`;
  - skills `autobyteus-computers/SKILL.md`;
  - docs `autobyteus-server-ts/docs/modules/computers.md`, `docs/design/node_access_model.md`, the web docs.
- Explicit exclusions:
  - live Computer Engine runs and the live e2e suites (API/E2E's stage);
  - the pixel review of the rendered screens (IMP-19 recorded).

## Use Cases And Behavior Basis

- Approved requirements basis understood: yes. The user lists folders and their access; computers see only listed folders. The user makes, starts, stops, edits and deletes kept computers. Agents use kept computers by name but cannot change or delete them. The engine updates in place.
- Design spec's use cases and production paths verified against the implementation: DS-001…DS-018, DS-L1–L3 and DS-R1–R2 traced in the code. The exceptions are below.
- Design review report and round confirmed: ARCH-REV-002 Pass.
- Behavior-basis status: `Confirmed`. The UC-016/UC-001 refusal (CR-1) and UC-021's last step (CR-2) are implementation defects against a confirmed basis.
- Changed or newly discovered behavior, if any: none.
- Remaining material ambiguity, if any: UIS-006 (CR-5). The approved UI spec has a surface that the design's file mapping gives to no file.

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Evidence (Only When Applicable) |
| --- | --- | --- | --- |
| UC-001…UC-005 (list, add, access, remove, the shared root) | Confirmed | `shared-folders.ts` view/add/setAccess/setSharedRootAccess/remove/onRemoved; refusals by folder identity in `computer-folder-refusals.ts`; `api/rest/shared-folders.ts` owner-only (`node-route-permissions.ts`) | — |
| UC-006…UC-010 (agent sharing by name or path; NOT_LISTED / PENDING / AMBIGUOUS) | Confirmed | `SharedFolders.resolveForComputer` → `computer-temporary.ts` create; the codes in `computer-refusal.ts`; the skill text matches C-F | — |
| UC-016, UC-001 (start; image download with progress) | Confirmed basis; defect CR-1 | `computer-image-pulls.ts` → `ComputerDocker.pullImage` | the `COMPUTER_IMAGE_UNKNOWN` refusal and the daemon's reason are lost on HTTP errors (CR-1) |
| UC-017…UC-020 (kept start/stop/restart/edit) | Confirmed | `computer-kept.ts` start generations, the sequence (`docker start` when it matches the desired container, else a rebuild), stop, edit with the peer renamed | — |
| UC-021 (Delete) | Confirmed basis; defect CR-2 | server `KeptComputers.delete` follows DS-011 | the app does not remove the node's desktop entry (CR-2) |
| UC-022 (Open its AutoByteus) | Confirmed; UI surface gap CR-5 | `useControlledComputerNodes.ensure` → access code → `useAddWithAccessCode` → `openNode` | UIS-006 is not built and has no owner in the design (CR-5) |
| UC-023, UC-024 (engine restart / remove; in-place update) | Confirmed | `ComputerManager.restartEngine`, `engineStopping`, `engineRemoved`; package `updateInPlace` (stamp C-D, programs only, image kept) | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related Use-Case / Contract IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Supported Entry Surface / Event | Scenario Shape | Forward Production Path / Lifecycle | Expected Outcome / Consequence | Independent Evidence | Scenario Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-016, UC-001; C-E; the skill's refusal table | User / System | the owner starting a kept computer; an agent's `create_computer` | Start a computer whose image is not yet on the engine (first use, a new release) | `POST /rest/computers`, `/start`; `create_computer` | Explicit Edge: the image tag does not exist (a development build without `AUTOBYTEUS_COMPUTER_NODE_IMAGE`; a release not yet published) or the registry cannot be reached (offline) | `ComputerImagePulls.prepare` → `ComputerDocker.pullImage` → `POST /images/create` | `COMPUTER_IMAGE_UNKNOWN` for an unknown image; otherwise `COMPUTER_START_FAILED` with the reason | design-spec.md:318 lists `COMPUTER_IMAGE_UNKNOWN` for `POST /rest/computers`; on the base, `computer-manager.ts:381-382` (`507a322ab2`) produced it from the CLI's stderr | Supported Explicit Edge Scenario | Use |
| S-2 | UC-021, DS-011, DS-012 | User | the owner | Delete a With-AutoByteus kept computer that was opened (so the app holds its node entry) | Settings → Extensions → Computer Engine → ⋯ Delete | Normal | `managedComputersStore.confirmDelete` → `DELETE /rest/computers/:id` → `KeptComputers.delete` → (app) forgetNode | the record, the peer and the desktop entry of its node are gone | design-spec.md:443 (DS-011's last step), :554 (store owns forgetNode) | Supported Normal Scenario | Use |
| S-3 | UC-022, REQ-025, DEC-031; UXJ-007, UIS-006 | User | the owner | Open its AutoByteus for the first time | ⋯ Open its AutoByteus | Normal | `ensureControlled` → `openNodeWindow` → the node's own Agents page | "Books has no agents yet" + New agent (ui-ux-spec.md:114, :128) | the approved UI spec, the screen authority (design-spec.md:128) | Supported Normal Scenario | Use |
| S-4 | DS-005, DS-016b | System | the owner's Remove of the engine | Kept records forgotten | `extensions.onRemoved` | Normal | `ComputerManager.engineRemoved` | records and peers gone | design-spec.md:449 | Supported Normal Scenario | Use (as with S-2, the desktop entries remain; recorded under CR-2) |
| S-5 | — | Contrived | — | a temporary id sent to `DELETE /rest/computers/:id` | no product surface sends it | — | — | — | — | Technically Possible but Unsupported/Contrived | Reject |
| S-6 | — | Contrived | — | a folder added during an engine start, racing the resolve | needs contradictory timing across two windows | — | — | — | — | Technically Possible but Unsupported/Contrived | Reject |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Independent Trigger | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope, if promoted | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CR-1 | `pullImage` turns a non-200 answer into `HTTP <code>` and reads only `event.error`, so the daemon's `{"message": …}` body is dropped | S-1 | the owner or an agent starts a computer whose image tag does not exist, or while offline | the daemon fails before streaming and answers 404/500 with `{"message"}` → `failure = "HTTP 404"` → the `UNKNOWN_IMAGE` regex in `computer-image-pulls.ts:6` never matches → `COMPUTER_START_FAILED` "…could not be downloaded: The image X could not be downloaded: HTTP 404" (the phrase doubled, the reason lost) | `computer-docker.ts:165-168, 187, 193-197`; `computer-image-pulls.ts:6, 37-38`; the docstring at `computer-docker.ts:152-153` promises the stream's error; `pullImage` itself has no test (only mocks, in `computer-manager-harness.ts:58`), although design-spec.md:867 plans "package tests use a scripted socket" | Promote | This ticket (a regression of the base's refusal) | Read the error body's `message` on a non-200 answer; add a unit test with a scripted socket for an HTTP error and a stream error |
| CR-2 | Delete (and engine Remove) never removes the node's desktop entry | S-2, S-4 | the owner deletes an opened With-AutoByteus computer | the record and the peer are removed on the server; the app keeps the controlled entry (`127.0.0.1:<port>` and its owner credential) in Settings → Nodes, now unreachable | `managedComputersStore.ts:211-215` (`confirmDelete` only calls `computersClient.remove`); `useControlledComputerNodes.ts` has only `ensure`/`follow`; design-spec.md:443, :554 | Promote | This ticket | Add the design's `forgetNode`: after a successful Delete, and for each kept computer the engine Remove forgets, remove the entry of its `nodeId` with the store's existing remove path |
| CR-3 | `ComputerStopReason` is exported and used nowhere | engineering contract (Principle 17) | — | dead type in a contract file | `computer-lifecycle.ts:27`; grep over `src`, web and tests: only its own line | Promote | This ticket (added by this change) | Delete it |
| CR-4 | The `ComputerManager` deps comment says `remove`, `stop` and `removeVolume` are called only through `engine.whenRunning`; the kept rebuild calls `docker.remove` directly | engineering contract (comments state the invariant) | — | a reader trusts a false invariant; the direct call is correct (it runs after `engineReady`, inside the start sequence) | `computer-manager.ts:69`; `computer-kept.ts:317` | Promote | This ticket | Correct the comment (e.g. "…outside a start sequence, only through `engine.whenRunning`") |
| CR-5 | UIS-006 (the computer window's empty Agents view) is not built, and the design's file mapping names no file for it | S-3 | the owner opens a new With-AutoByteus computer | the window shows the node's existing Agents page, not the approved empty state | ui-ux-spec.md:114 (UXJ-007), :128 (UIS-006); design-spec.md:128 ("this design adds only texts in existing places"); implementation-handoff.md:133-134 | Promote | This ticket (Design Impact) | The Solution Designer decides whether the existing page satisfies UIS-006 or names the owner and file to build it |
| R-1 | `DELETE /rest/computers/:id` answers 204 for a temporary id | S-5 | — | — | — | Reject | — | no product path |
| R-2 | the folder resolve and the engine start can race | S-6 | — | — | — | Reject | — | contrived timing |
| R-3 | `open-folder` could launch an `.app` bundle through `shell.openPath` | — | only the user's own listed paths reach it | — | `electronApplication.ts` `open-folder` | Reject | — | the user's own folder, opened by the user |
| R-4 | `ComputersManager.vue:86` waits for the run's context by polling (100 ms, up to 8 s) | DEC-027 Open | Open on an agent's computer | bounded; no event exists to await | `ComputersManager.vue:86` | Reject | — | works; a preference, not a problem |
| R-5 | the optional `runLookupStore` input and the `let sharedFolders` closure in the composition | design (A-13), Principle 13 | — | built once, before use; a missing one fails loudly | `build-studio-server.ts:285-310`; `computer-composition.ts` | Reject | — | design-approved; Principle 13's conditions hold |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Fail | CR-1 (the unknown-image refusal and the reason are lost); CR-2 (DS-011's last step is missing). The other spines trace: temporary limits count active records; kept name uniqueness is case-insensitive and agrees with `requireUsable`; `applications.ownerOf` excludes kept computers; restartEngine, engineStopping, sweepAtStart and engineRemoved follow DS-005/014/016/016b; the engine package's start validates every `mountPoint` (`index.mjs` `mountPointOf`) and the update keeps the machine and its image | CR-1, CR-2 |
| Implementation matches approved behavior-defining supplemental artifacts | 1 | Fail | UIS-006 is not built (CR-5); the rest of the UI spec's surfaces are present (IMP-19 R1–R9); DEC-038 and DEC-034 texts are present | CR-5 (Solution Designer) |
| Data contract followed | 2 | Pass | C-A list file, C-B records (`owner` union, `applied`), C-D stamp (`readStamp` checks the shape), C-2 `hostFolders` with `mountPoint`; the tool results follow C-F (`access: "read" \| "read, write"`, `computer-calls.ts:24`) | — |
| Approved persisted-data transition decision followed | 2 | Pass | tolerant readers (rule 7) in `shared-folders-store.ts` and `computer-records-store.ts`; an unreleased 770 stamp reads as not set up, as decided; no migration | — |
| Reusable owned structures | 2 | Pass | `computer-folders.ts` owns `vmPathOf` / `nameInComputer`; `computer-container-spec.ts` owns the spec for both kinds | — |
| Shared-structure tightness | 2 | Pass | one record type with an owner union; views derived in `computer-views.ts` | — |
| Data-flow spine preserved | 3 | Pass | Each DS step is in its designed owner: SharedFolders resolves; the manager and its kept/temporary parts own the state; the engine owns the VM; the package owns `start`. The missing web step is CR-2 (category 1). | — |
| Off-spine concern clarity | 3 | Pass | image pulls (`computer-image-pulls.ts`), progress and notes are off the main line | — |
| Task design health assessment | 4 | Pass | handoff: `Boundary Or Ownership Issue` + `Missing Invariant`, `Refactor Needed Now`; the split of `computer-manager.ts` into kept/temporary keeps one owner of the records | — |
| Ownership boundary preservation | 4 | Pass | records written only through `computer-record-steps.ts`; the list only by `SharedFolders`; refusals decided only in `computer-folder-refusals.ts` | — |
| Existing capability reuse | 4 | Pass | `formatAccessCode`, `useAddWithAccessCode`, `PeerDirectory`, `nodeListStore.changeAddress` reused | — |
| Repeated coordination ownership | 4 | Pass | one serialized step tail for every record change | — |
| No unjustified duplication | 4 | Pass | — | — |
| Empty indirection | 4 | Pass | — | — |
| Authoritative Boundary Rule | 4 | Pass | `ComputerManager` is the only caller of the kept/temporary parts; REST and tools call the manager and `SharedFolders` | — |
| Dependency graph check | 5 | Pass | madge 8.0.0 (`--extensions ts --ts-config tsconfig.json`), base `ee0cab68fd` vs head `32984bde4e`: 79 new edges, all within `computers/*` or planned (design-spec.md:642-661: `node-access/domain/access-code.ts`, `remote-collaboration/settings/peer-directory.ts`, `run-history/services/agent-run-history-catalog-service.ts` read by the composition, `application-run-lookup-store` in the composition). New top-level edges: `computers → node-access` and `compositions → application-storage`, both planned (design-spec.md:429, :53). File SCCs 22 → 22, unchanged; the top-level SCC is unchanged. The forbidden edges are absent (`computers/*` → `agent-execution`/`application-*`/`run-history`; `shared-folders.ts` → `computer-manager.ts`; `computer-engine.ts` → `shared-folders.ts`) | — |
| Visible dependencies | 5 | Pass | everything is passed in; the `let sharedFolders` closure is set before first use (R-5) | — |
| Interface / API boundary clarity | 6 | Pass | `run_in_computer` takes exactly one of `computerId` / `computerName`; owner-only routes; one subject per route | — |
| Separation of concerns / file responsibility | 7 | Pass | — | — |
| File placement | 7 | Pass | — | — |
| Flat-vs-over-split | 7 | Pass | — | — |
| Naming quality | 8 | Fail (Low) | CR-4 (a comment states a false invariant) | CR-4 |
| Patch-on-patch complexity | 9 | Pass | the `{ engineReady }` wrap is the design's shape, as `computer-kept.ts` already did, not a wrapper around a fix | — |
| Test scenarios clear | 11 | Pass | the unit suites cover the state machine, the resolver, the refusals and the routes; the missing `pullImage` test is part of CR-1's action | — |
| Test fixtures reusable | 11 | Pass | `computer-manager-harness.ts` shared | — |
| No stale tests | 11 | Pass | `?runId` / `listForRun` / `useRunComputers` are gone from source and tests (grep at `32984bde4e`) | — |
| API/E2E readiness | 11 | Pass | after CR-1/CR-2, ready; the live computers e2e suites and the probe were typechecked only (implementation-handoff.md:127-128) and are for API/E2E | — |

## Source File Size And Structure Audit (If Applicable)

How it was counted: effective lines are non-blank lines that are not comment-only (`//`, `/* … */`, `<!-- -->`), counted with a script on `git show <commit>:<path>`. The implementer's numbers count every non-blank line (comments included), so they are higher. Every changed source file was counted; the table lists the ones over 200, the new owners, and the package file.

| Source File | Before (base) | After | `>500` | `>220` Delta | SoC / Ownership | Placement | Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `autobyteus-extensions/computer-engine/server/index.mjs` | 424 | 476 (570 non-blank, comments included) | Pass — deviation recorded, reason holds (SR-019: ≤ 580; the contract allows one module; FU-808-04) | +52 | sectioned 1–5 | Pass | Pass | — |
| `autobyteus-web/electron/application/electronApplication.ts` | 464 | 475 | Pass | +11 | Pass | Pass | Pass | — |
| `autobyteus-server-ts/src/compositions/build-studio-server.ts` | 384 | 389 | Pass | +5 | Pass | Pass | Pass | — |
| `autobyteus-web/components/settings/nodes/NodeRow.vue` | 367 | 379 | Pass | +12 | Pass | Pass | Pass | — |
| `autobyteus-server-ts/src/computers/computer-manager.ts` | 406 | 367 | Pass | −39 (split) | Pass | Pass | Pass | — |
| `autobyteus-server-ts/src/computers/computer-kept.ts` | new | 341 | Pass | new | Pass | Pass | Pass | — |
| `autobyteus-server-ts/src/computers/shared-folders.ts` | new | 301 | Pass | new | Pass | Pass | Pass | — |
| `autobyteus-web/stores/managedComputersStore.ts` | new | 216 | Pass | new | Pass | Pass | Pass | — |
| `autobyteus-server-ts/src/computers/computer-docker.ts` | 118 | 209 | Pass | +91 | Pass | Pass | Pass | — |
| `autobyteus-server-ts/src/computers/computer-temporary.ts` | new | 186 | Pass | new | Pass | Pass | Pass | — |
| `autobyteus-web/components/workspace/tools/ComputersPanel.vue` | 118 | 150 | Pass | +32 | Pass | Pass | Pass | — |
| `autobyteus-server-ts/src/computers/computer-folder-refusals.ts` | new | 112 | Pass | new | Pass | Pass | Pass | — |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | `?runId` removed outright (clean cut, rule 9); the old stamp is not read as current |
| No legacy old-behavior retention in changed scope | Pass | `useRunComputers` deleted |
| Dead code removed in the touched files and modules | Fail | CR-3 |

## Dead / Obsolete / Legacy Items Requiring Removal (Mandatory If Any Exist)

| Item / Path | Type | Evidence | Why It Must Be Removed | Required Action |
| --- | --- | --- | --- | --- |
| `ComputerStopReason`, `autobyteus-server-ts/src/computers/computer-lifecycle.ts:27` | DeadCode | used nowhere (grep over the server source, the web and the tests at `32984bde4e`) | a contract type no one writes or reads suggests a stop-reason field that does not exist | delete it |

Every other new export is used, in its own file or elsewhere. The localization keys of `sharedFolders.ts` are used, the dynamic ones through template keys. en and zh-CN have the same 131 keys.

## Docs-Impact Verdict

- Docs impact: `Yes`, already done in this change: `computers.md`, `node_access_model.md` (NAS-77/78), the web docs, the skill, and the package texts.
- Why: new routes, tools, lists and the engine's update.
- Files or areas likely affected: after CR-2, `computers.md`'s Delete/Remove lines and `autobyteus-web/docs/settings.md` (Controlled nodes) should say that the entry is removed.

## Additional Material Premise Validation (When Required)

None. ARCH-REV-002's premises stand, and the scenarios above carry the review.

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 7 | CR-1 (High), CR-2 (High), CR-5 (Medium) |
| 2 | Data Contract And Data-Model Tightness | 10 | — |
| 3 | Data-Flow Spine Clarity And Preservation | 10 | — |
| 4 | Ownership Clarity And Boundary Encapsulation | 10 | — |
| 5 | Dependency Graph And Direction | 10 | — |
| 6 | API / Interface / Query / Command Clarity | 10 | — |
| 7 | Separation Of Concerns And File Placement | 10 | — |
| 8 | Naming Quality And Local Readability | 9.5 | CR-4 (Low) |
| 9 | No Backward-Compatibility / No Legacy Retention | 10 | — |
| 10 | Cleanup Completeness | 8 | CR-3 (Medium) |
| 11 | Tests And API/E2E Readiness | 10 | — |

Overall: 9.5/10 (the average). This does not pass: categories 1 and 10 are below 9.2.

## Findings

### CR-1 — High, category 1: an unknown image no longer refuses `COMPUTER_IMAGE_UNKNOWN`, and the daemon's reason is lost

- Protects: UC-016 and UC-001; C-E (`POST /rest/computers` refuses `COMPUTER_IMAGE_UNKNOWN`, design-spec.md:318); the skill's refusal table (`create_computer`). Gate: S-1, CR-1.
- Problem:
  - `ComputerDocker.pullImage` sets `failure = "HTTP <code>"` for a non-200 answer (`computer-docker.ts:187`). Its `message()` returns only `event.error` (`:168`), so the JSON body Docker sends when a pull fails before streaming (`{"message": "manifest for … not found: manifest unknown"}`, or the registry error when offline) is dropped (`:193-197`).
  - `computer-image-pulls.ts:6` then never matches `UNKNOWN_IMAGE`. The start refuses `COMPUTER_START_FAILED` with "The computer's image could not be downloaded: The image X could not be downloaded: HTTP 404" (`:38`): the words repeat and the reason is gone.
  - On the base, `docker run`'s stderr produced `COMPUTER_IMAGE_UNKNOWN` (`computer-manager.ts:381-382` at `507a322ab2`). This is a regression for temporary computers too.
  - The docstring (`computer-docker.ts:152-153`) promises the stream's error.
  - `pullImage` has no test of its own. The tests only mock it (`computer-manager-harness.ts:58`), although design-spec.md:867 plans a scripted socket.
- Required action:
  - on a non-200 answer, read the body and use its `message`;
  - keep `event.error` for errors inside the stream;
  - word the error once;
  - add a unit test over a scripted unix socket for both forms: an HTTP 404 with `{"message": "…manifest unknown"}` → `COMPUTER_IMAGE_UNKNOWN`, and an error inside the stream.

  This is proportionate: the change is in one method and the refusal is a listed contract.
- Classification: `Local Fix`, implementation.

### CR-2 — High, category 1: Delete does not remove the computer's node entry (DS-011's last step)

- Protects: UC-021 and DS-011 ("the app removes the desktop entry of its node (DS-012's `forgetNode`)", design-spec.md:443); the store's ownership (design-spec.md:554: "forgetNode for kept computers With AutoByteus"); DS-016b. Gate: S-2, S-4, CR-2.
- Problem:
  - `managedComputersStore.confirmDelete` only calls `computersClient.remove` (`managedComputersStore.ts:211-215`).
  - `useControlledComputerNodes` has `ensure` and `follow`, but no forget.
  - After the owner deletes a With-AutoByteus computer they had opened, Settings → Nodes keeps a controlled entry `127.0.0.1:<port>` with its owner credential, for a node that no longer exists.
  - The same happens for every With-AutoByteus kept computer when the engine is removed.
- Required action:
  - add the `forgetNode` step the design names: after a successful Delete of a computer with a `nodeId`, remove its desktop entry through the node list's existing remove path;
  - do the same for the kept computers that the engine's Remove forgets (DS-016b);
  - add a store spec for both.
- Classification: `Local Fix`, implementation.

### CR-3 — Medium, category 10: dead type `ComputerStopReason`

- Protects: Principle 17 (no dead code in touched files). Gate: CR-3.
- Problem: `computer-lifecycle.ts:27` exports `ComputerStopReason` (`"user" | "idle" | "engine_stopped" | "node_restarted"`). This change added it, and nothing uses it.
- Required action: delete it.
- Classification: `Local Fix`, implementation.

### CR-4 — Low, category 8: a comment states an invariant the code does not keep

- Protects: comments that state ownership rules (an engineering contract). Gate: CR-4.
- Problem: `computer-manager.ts:69` says "`remove`, `stop` and `removeVolume` are called only through `engine.whenRunning`". The kept rebuild calls `docker.remove` directly (`computer-kept.ts:317`). The call itself is correct: it runs inside the start sequence, after `engineReady`.
- Required action: make the comment say where direct calls are allowed.
- Classification: `Local Fix`, implementation.

### CR-5 — Medium, category 1: UIS-006 has no owner in the design and is not built

- Protects: UC-022, REQ-025 and DEC-031; the approved UI spec (UXJ-007 at ui-ux-spec.md:114; UIS-006 at :128: "Make its first agent", empty state centered). Gate: S-3, CR-5.
- Problem:
  - The design's file mapping names no file for UIS-006. design-spec.md:128 says the design "adds only texts in existing places".
  - The computer's window shows its node's existing Agents page, and the build has no text like "Books has no agents yet".
  - The implementer raised it as an open point (implementation-handoff.md:133-134).
- Required action (Solution Designer): decide one of:
  - the existing Agents page satisfies UIS-006: record it in the design and the UI spec's trace;
  - or name the owner and file for the empty state, which then returns here with the implementation.
- Classification: `Design Impact`, Solution Designer. It does not block CR-1 to CR-4.

## Follow-ups

- Follow-ups this review added: None. FU-808-04 (splitting `index.mjs`) already exists, and the SR-019 bound holds.

## Classification

- CR-1, CR-2, CR-3, CR-4: `Local Fix`, implementation.
- CR-5: `Design Impact`, Solution Designer.

## Recommended Recipient

- `/implementation_engineer`, for CR-1 to CR-4 (rule: "source review identifies an implementation-owned Local Fix").
- `/solution_designer`, for CR-5 (rule: "review identifies a Design Impact…").

Routing note: after the fixes, the change returns to implementation review (a targeted delta), then API/E2E.

## Residual Risks

- These were not run: the live engine, the live computers e2e suites and the computers-panel probe (typechecked only). They are API/E2E's: the pull path (CR-1) and the kept rebuild with named volumes need a live engine.
- IMP-08 has one Inconclusive integration file (`file-system-watcher`), which passed alone (IMP-09). It is unrelated to this change.

## Latest Authoritative Result

- Review Decision: `Fail`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 9.5/10. Category 1: 7 (CR-1, CR-2, CR-5). Category 8: 9.5 (CR-4). Category 10: 8 (CR-3).
- Failure Origin: N/A
- Recommended Recipient: `/implementation_engineer` (CR-1 to CR-4); `/solution_designer` (CR-5)
- Notes: The structure is sound: the dependency graph matches the plan, with no new cycles, and every file is within its limit. The failures are two behavior defects, one design gap and two cleanup items.
