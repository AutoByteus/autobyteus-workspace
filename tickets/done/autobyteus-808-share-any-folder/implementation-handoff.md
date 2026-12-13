# Implementation Handoff: autobyteus-808, Shared folders and computers you manage

Ticket folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-share-any-folder/tickets/in-progress/autobyteus-808-share-any-folder/`
(below: `<ticket>`).

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: Large / High → independent architecture review selected;
  ARCH-REV-002 Pass (`/architecture_reviewer`). SR-019 (option A) from `/solution_designer` during implementation.
  SR-025 passed ARCH-REV-003 (`dd98ab1d03`, recorded `9b4e045e34`), the founder's design approval under his rule.
  SR-027 (DR-003, DEC-045) passed ARCH-REV-004 (`efa4fc5d82`, recorded `5d159078a5`), likewise the design approval.
- Requirements doc: `<ticket>/requirements-doc.md`
- Investigation notes: `<ticket>/investigation-notes.md`
- Solution revision record: `<ticket>/solution-revision-record.md` (SR-001…SR-027)
- Design spec: `<ticket>/design-spec.md`
- Supplemental task artifacts: `<ticket>/shared-folders-flow.md` (SR-016); the Product Team's UI/UX spec and mock
  (`autobyteus-web-design`, `tickets/done/shared-folders-808/ui-ux-spec.md`, branch `design/shared-folders-808` at
  `0ef290c6`); `<ticket>/product-design-brief.md`; `<ticket>/linux-handoff-note.md`.
- Design review report: `<ticket>/design-review-report.md`
- Architecture review revision record: `<ticket>/architecture-review-revision-record.md` (ARCH-REV-001…ARCH-REV-004)
- Triggering rework report: round 8, SR-027 / DEC-045 from DR-003 (the released apps v1.5.16-beta.6…8 would install a
  contract-3 engine and fail every start; `release-deployment-report.md` DR-003, `evidence/delivery/published-host.log`),
  ARCH-REV-004 Pass with implementation note 8 (`design-review-report.md`); with it CR-8, CR-9 and CR-10, which the code
  reviewer let go with the next change. Round 7, DR-002 Local Fix from `/delivery_engineer` (the beta.8 base refresh;
  `release-deployment-report.md` DR-002). Round 6: DR-001 Local Fix from `/delivery_engineer` (base integration: merge
  `origin/personal` into the ticket; `release-deployment-report.md`, `delivery-revision-record.md`). Round 5: SR-025 / DEC-043 (the Linux team's review AR27-005, AR27-006; ARCH-REV-003 Pass, its
  implementation notes 6 and 7 in `design-review-report.md` Round 3). Round 4: SR-024 / DEC-042 (design commits `ec65a9b62c`, `3a6ac7441b`), from CRR-005 CR-7 (Design
  Impact; failure-origin review of API/E2E F-808-2, at `a17ddc74bc` on `codex/autobyteus-808-api-e2e`). Earlier: CRR-003
  CR-6 (round 3), CRR-001 CR-1…CR-5 (round 2).

## Current Implementation Summary

- Implementation cycle: `Design revision` (round 8, after SR-027, with CR-8/9/10); `Local Fix` (round 7, the beta.8 merge after DR-002; round 6, the base merge after DR-001); `Design revision` (round 5, after SR-025; round 4 after SR-024; round 3 after CRR-003; round 2 after CRR-001)
- Implementation revision record: `<ticket>/implementation-revision-record.md`
- Current implementation revision ID: `IR-008` (IR-001 the baseline, IR-002 CRR-001's fixes, IR-003 CR-6, IR-004 SR-024,
  IR-005 SR-025, IR-006 the 441b6f8666 merge, IR-007 the beta.8 merge)
- Related solution revision IDs: SR-001…SR-027 (SR-027 / DEC-045: the Computer Engine role at contract version 4; SR-020 / DEC-039: UIS-006's owner; SR-024 / DEC-042: the failed
  Update's steps; SR-025 / DEC-043: update-failure recovery)
- Related architecture-review revision IDs: ARCH-REV-001, ARCH-REV-002, ARCH-REV-003, ARCH-REV-004
- Related code-review revision IDs: CRR-001, CRR-002 (Pass), CRR-003, CRR-004 (Pass), CRR-005, CRR-006 (Pass on
  IR-004 at `1509763a63`; CR-7 resolved), CRR-007 (Pass on IR-005 at `aaec5ea6ea`, a full re-audit of the update
  path; recorded `5168fb45c4`), CRR-009 (Pass on IR-006, the base merge at `3d8ddd65d6`/`fe1f4774cd`; recorded
  `ce0090cf94`), CRR-011 (Pass on IR-007, the beta.8 merge at `38db0eeebc`/`536b2d48e1`, no new finding; recorded
  `0dda869e97`), CRR-012 (Pass, test code after the beta.8 merge), CRR-013 (Pass on IR-008, 10/10, recorded
  `e69fa6cbb3`). CR-8, CR-9 and CR-10 resolved in round 8; CR-11 (Low, open): see Known Risks
- Related API/E2E revision IDs: API-REV-001 (Fail, F-808-1); F-808-2 (the failed Update without steps); API-REV-003…005 (Pass)
- Related delivery revision IDs: DR-001 (closed by IR-006), DR-002 (closed by IR-007), DR-003 (the released apps and
  contract 3; routed to the Solution Designer, SR-027)
- Triggering finding IDs: DR-003 through SR-027, CR-8, CR-9, CR-10 (this round); DR-002 (round 7); DR-001 (round 6); AR27-005, AR27-006 (round 5, through SR-025); CR-7 (round 4); CR-6 (round 3); CR-1…CR-5 (round 2)

Three repositories, one branch each (`codex/autobyteus-808-share-any-folder`):

- `autobyteus-workspace-superrepo` (this worktree, base `507a322ab2`): server and web.
- `autobyteus-extensions` (`/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-extensions`): the
  `computer-engine` package (C-2 `mountPoint`, C-D stamp, DS-015 in-place update).
- `autobyteus-skills` (`/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-skills`): the agents'
  `autobyteus-computers` skill.

Server: `SharedFolders` (`src/computers/shared-folders.ts`) owns the Shared folders list (C-A) and every folder
decision: the app's view with `missing` and `waiting`, add / access / remove, the agent's `{name}` and `{path, name}`
resolution (DEC-035 order, AMBIGUOUS, NOT_LISTED, PENDING), the kept computers' folders, and the engine's
`hostFolders` with `mountPoint = vmPathOf` (C-C). Refusals by folder identity (dev, inode) are in
`computer-folder-refusals.ts`. Records (C-B) moved to `computer-lists/computers.json` with the owner union and
`applied`. `ComputerManager` keeps the one serialized queue; the work is split into `TemporaryComputers`
(`computer-temporary.ts`), `KeptComputers` (`computer-kept.ts`: start generation, rebuild with named volumes, pulls
with progress, edit, delete, access code), `ComputerRecordSteps`, `computer-container-spec.ts` and
`computer-views.ts`. Owner routes (C-E) in `src/api/rest/computers.ts` and `shared-folders.ts`, owner-only rows in
`node-route-permissions.ts`. Tools (C-F): `list_computers`, `run_in_computer` by `computerId` | `computerName`,
`destroy_computer` refusing kept computers. The engine's stop rule is explicit (no computer `starting | ready |
stopping`); engine stops stop kept computers; `onRemoved` forgets them (DS-016b).

Web: `utils/computersClient.ts` (the only file that knows the C-E routes), `stores/sharedFoldersStore.ts`,
`stores/managedComputersStore.ts`, `composables/useControlledComputerNodes.ts` (DS-012: access code → the desktop
app's nodes; follows a changed address), the panels in `components/settings/sharedFolders/` above the installed
engine's page, the engine card's Update and Remove questions, the Computers tab on the one list (kept computers in the
desktop app, the stopped tile with Start), `NodeRow.vue` (a controlled computer's state and Open), the Electron
`open-folder` IPC and the picker's New Folder, en and zh-CN texts.

Extensions: `computer-engine/server/index.mjs` reads C-2 `mountPoint` (`mountPointOf`), writes the C-D stamp,
updates Lima, the CLI and Docker Engine in place (the machine, its disk, the volumes and its image kept), and keeps
the image file for the stamp. Round 8 (SR-027): the package declares extension contract version 4; core reads
`provides: "computer-engine"` only from version 4, and the packer refuses the role below 4. **`index.mjs` is 570 effective lines, over the 500 guardrail under SR-019 (bound 580);
code review checks it against 580.** Its labelled sections, in order: 1 pins and layout, 2 set-up, 3 in-place update,
4 start and stop, 5 status.

## Routing Classification (Mandatory)

- Task size: `Large`
- Architecture risk: `High`
- Design classification section / evidence reference: `design-spec.md` "Task Size And Architectural Risk".
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale for confirmation or change: the implementation touched what the design named (security
  boundary of folders, two stores, the lifecycle state machine, owner routes, the package contract) and nothing more.
- Selected route: `Code Review`
- Lightweight implementation self-review completed for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None` found in this round. The four escalation triggers (Lima and
  `/host/r|w` mount points, kept state lost, in-place update recreating the VM, the access-code exchange at
  `127.0.0.1:<port>`) are proved only by the live Mac run, which waits for the founder's word.

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001, UC-005 | An agent's folders only from the list, by name or path inside an entry | `create_computer` → `TemporaryComputers.create` → `SharedFolders.resolveForComputer` → `containerSpecOf` binds `vmPathOf(entry)+below` with the entry's access | Unit: shared-folders, computer-manager, container-spec |
| UC-002, UC-014 | AutoByteus-Shared always shared, made when missing | `SharedFolders.view` and `hostFolders` → `ensureSharedRoot` | Unit: shared-folders |
| UC-003 | Add folder (picker) with refusals and names | Web `startPick` → Electron `show-folder-dialog` (createDirectory) → `POST /rest/shared-folders/added` → `SharedFolders.add` | Unit: shared-folders, route, store; rendered (see below) |
| UC-004 | Open, Copy path, Remove | Electron `open-folder`; `DELETE …/added/:name` → `remove` → `onRemoved` → `ComputerManager.forgetFolder` | Unit: shared-folders, computer-kept, preload, store |
| UC-006, UC-010 | The engine's machine gets the list with mount points | `ComputerEngine.ensureRunning` → `SharedFolders.hostFolders` → role `start { hostFolders }` → package `mountPointOf` + `vmYaml` | Unit: engine, role; package tests (IMP-01) |
| DS-002, C-2 (CR-6) | The machine shares exactly the folders of its start; a failed start leaves no machine running | core `ensureRunning`: a rejected `role.start` → `stopProvider`; package `start`: a running machine whose `lima.yaml` `mounts` differ → `stopVm` → new `lima.yaml` → boot | Unit: engine (IMP-31); package `CRR-003 CR-6` (IMP-30) |
| UC-007 | Refusals under every name of a folder | `computer-folder-refusals.ts` `checkShareable` (identity chain), at add, at each engine start and each build | Unit: folder-refusals |
| UC-008, UC-009 | Passing through | unchanged binds, from the VM path | — |
| UC-011, UC-012 | Access; waiting; Restart now / Later | `PATCH …/added/:name`, `PUT …/autobyteus-shared`; `view.waiting` vs `engine.applied()`; `POST /rest/computer-engine/restart` → `ComputerManager.restartEngine` | Unit: shared-folders, manager, routes; store specs |
| UC-013 | NOT_LISTED with where to add it; skill text | `SharedFolders.resolveForComputer`; `autobyteus-computers/SKILL.md` | Unit: shared-folders, tool contract |
| UC-015 | The one list for the app | `GET /rest/computers` → `ComputerManager.list` → `computersViewOf` | Unit: manager, views; web ComputersPanel, store |
| UC-016 | New computer | `POST /rest/computers` → `ComputerManager.createKept` → `KeptComputers.create` (`stopped`, then start unless 4 run: `createdStopped`) | Unit: computer-kept |
| UC-017 | Kept across stops; start by `docker start` or rebuild | `KeptComputers.start` (generation, `matchesDesired`, rebuild with `keptVolumesOf`), `stop`, idle sweep, `engineStopping`, `sweepAtStart` | Unit: computer-kept, manager |
| UC-018 | Agents use kept computers by name; applications' agents refused | `list_computers` → `ComputerManager.listUsable`; `run_in_computer { computerName }` → `ComputerManager.runIn` (starts a stopped one; `isApplicationRun` refuses) | Unit: manager, tool contract |
| UC-020 | Edit | `PATCH /rest/computers/:id` → `KeptComputers.edit` (peer rename; folders at next start) | Unit: computer-kept; store |
| UC-021 | Delete | `DELETE /rest/computers/:id` → `KeptComputers.delete` (engine off: record and peer now, leftovers at the next engine start) | Unit: computer-kept |
| UC-022 | New release rebuild; port taken | `KeptComputers.start` → pull with `progress: release` → rebuild; new ports → `peers.changeAddress`; web `follow` updates the node entry | Unit: computer-kept |
| UC-023 | Application computers unchanged, listed without actions | owner `run` + `application`; `studio-application-computer-service.ownerOf` reads `owner.runId`; kept → none | Unit: application-computers; web row |
| UC-024 | Screens unchanged; stopped kept tile | `ComputersPanel.vue` + `StoppedComputerTile.vue` | Web ComputersPanel spec |
| UC-021 (DS-011), DS-016b | Delete, and the engine's Remove once it succeeded, take the computer's node out of the desktop's list (CR-2) | `managedComputersStore.confirmDelete` / `confirmRemoveEngine` → `useControlledComputerNodes.forget` → `nodeStore.removeRemoteNode`; `ExtensionDialogs.vue` routes the engine's Remove | Store, composable, dialog specs; rendered R6e |
| UC-016, UC-001 (C-E) | An unknown image refuses `COMPUTER_IMAGE_UNKNOWN`; another pull failure states the daemon's reason once (CR-1) | `ComputerDocker.pullImage` (a refused pull's `message`) → `ComputerImagePulls.prepare` | `computer-docker-pull.test.ts` (scripted socket) |
| REQ-026, AC-027, UXJ-008 (SR-024, DEC-042, C-J; CR-7) | Every failed Update of the Computer Engine shows the retry steps under the card's error line; `message` keeps "Update to x failed: …" for every extension | server `ExtensionManager` `runUpdate` catch → `updateFailures.set(id, {version, message})` (cleared at the Update's start and on Remove, as before) → item `updateFailure` → GraphQL `ExtensionUpdateFailureGql` → web fragment `updateFailure { version message }` → `ExtensionsManager.vue` → `ExtensionCard` `notice` slot → `EngineUpdateSteps.vue` (`provides === 'computer-engine'` and `updateFailure`) | `extension-manager.test` (set, cleared by the next Update and by Remove, `message` unchanged); `ExtensionsManager.spec` (shown with both versions, hidden for null and for another extension); `engineUpdateStepsCatalog.spec` (zh-CN keys and placeholders); rendered R11, R11z |
| REQ-026, C-D, DS-015 (SR-025, AR27-005) | The stamp never certifies a program that may already have been replaced; a stamp write is atomic; the next install converges without deleting the machine | package `updateInPlace`: after the downloads, before the first `placeProgram` or (engine only) the `instanceYaml` rewrite and VM start, `writeStamp` with each changed program `"replacing"`, the others and `image` kept; full stamp last. `writeStamp`: `engine.json.tmp` renamed over `engine.json` | package tests (IMP-40): Docker step fails (all three marked; every version not set up; `start` refused; retry converges, no delete); cut short between a program's two renames (Lima and CLI marked; retry converges); engine only, the VM does not boot (the stamp at boot already marked; retry boots and finishes); the stamp replaced by rename, a torn `.tmp` ignored. All four fail on `d2bf61e` |
| REQ-026, C-J (SR-025, AR27-006) | A refused publish puts the earlier package back and fails the Update; publish and restore both refused: one error naming both, no `package/`, Install offered; a `package.old` that cannot be deleted after the publish is only a warning; Install clears `updateFailure` | core `ExtensionPackageInstaller.swapIn` → `PackageSwap {leftover}`; `withLeftover` formats the log line; `ExtensionManager.prepareAndPublish` (was `stageAndPrepare` + the callers' `swapIn`) → `runUpdate`/`runInstall` log `withLeftover(…)`; `install` deletes `updateFailures` | `extension-parts.test` (the three outcomes, the next swap deleting the leftover); `extension-manager.test` (refused publish: failure on the item, 1.0.0 started again; leftover: Update succeeded, warning logged; double failure: `notInstalled` with no failure, Install clears it). The seven fail on the old code; the Install clear alone was proved by removing it |
| REQ-026, UXJ-008 (SR-025) | The steps no longer promise the installed version works | `EngineUpdateSteps.vue` prop `version` only; keys `updateFailed.title` (revised), `again`, `restart`, `help` (replaces `keep`), en and zh-CN | `ExtensionsManager.spec`, `engineUpdateStepsCatalog.spec` (no placeholder but `version`; `keep` gone); rendered R11, R11z (IMP-46) |
| UIS-006 → VIS-049, VIS-052 (SR-020, DEC-039) | Another node's window with no agents names the node and offers New agent; this computer's window and a search with no matches unchanged | `AgentList.vue` empty branch → `NodeAgentsEmpty.vue` (`nodeStore.getEntryById(windowNode.entryId)`), `create` → `navigate {view: 'create'}` | `AgentList.spec`; rendered R10 |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

See the revision record IR-001 and `git status` of each repository. Docs: `autobyteus-server-ts/docs/modules/computers.md`
(Shared folders, Kept computers, The app's routes), `extensions.md` (C-2, the stamp, the in-place update),
`docs/design/node_access_model.md` (NA-7, NAS-68/69, NAS-77/78), `GLOSSARY.md`, `autobyteus-web/docs/settings.md`,
`terminal.md`, `workspace_layout.md`.

## Important Assumptions

- The web's minutes left for a download are estimated in the window from the bytes it sees (the node sends bytes
  only); until a rate is seen, the flow's measured 1.2 GB / 2 min is assumed.
- "Later" and the folders removed while computers run are window state (the node keeps no such flag); another window
  or a reload asks again.
- The update question gives no "changes" line: the web does not know the versions of the update (the mock's line was
  illustrative).

## Known Risks

- Everything that needs the real VM is unproved here: Lima with `/host/r/…` and `/host/w/…` mount points, kept
  computers through VM stops and in-place updates, the access-code exchange at `127.0.0.1:<port>`, pull progress
  over the engine's socket. These are the escalation triggers; the final Mac run waits for the founder's word.
- The live E2E suites (`tests/e2e/computers/*`, `application-computers-live`) and the web probe were updated to the one
  list (`GET /rest/computers` without `?runId`) for the typecheck only; not run.
- Found and fixed in this round: the temporary computer's create step returned the engine's start promise bare as the
  serialized step's value, so the record queue waited on the engine's start; Restart now or the engine stopping
  during a start waited behind it (the unit test "stopping during the engine's start" timed out). The promise is now
  wrapped (`{ engineReady }`), as `computer-kept.ts` already did. The screen port is now taken before the node port.
- Round 2 (CRR-001): CR-1 was a regression of the base's `COMPUTER_IMAGE_UNKNOWN` (the pull through the Engine API
  dropped the daemon's `{"message"}` body); fixed and now covered by a scripted-socket test that fails on the old code.
  The pull against a real daemon stays with API/E2E. UIS-006 is built (SR-020).
- Round 3 (CRR-003 CR-6, from API/E2E's real-VM run): a start that failed after the machine booted (Docker did not
  answer) left it running while core counted the engine stopped, and the next start answered success with the old
  folders (`applied` wrong). Core now stops the provider after a failed start; the package restarts a running machine
  whose folders differ. Proved with scripted `limactl` and role; the real VM is API/E2E's SKL-R and SKL-08/09. The
  first Docker timeout of SKL-r3 is not attributed and nothing was changed for it.
- Round 4 (SR-024, CR-7): the steps show for every failed Update of the Computer Engine, as DEC-042 decides; the
  VM-boot cause behind F-808-2 stays Unclear (CRR-005 R-7) and nothing was changed for it. `updateFailure` lives in
  memory like `updateFailures` before it: a server restart forgets the failure and its steps (as it forgot the
  message). `extension-manager.ts` is now exactly 500 effective lines (497 before): the next addition there needs a
  split.
- Round 5 (SR-025): `extension-manager.ts` stays at 500 effective lines: `stageAndPrepare` became `prepareAndPublish`,
  which ends with the publish, so `runUpdate` and `runInstall` each lost their own `swapIn` line, and the two lines this
  round adds (Install's clear, the publish's return) fit. The leftover's log text lives with the installer
  (`withLeftover`), the publish's owner. The extensions README still described 770's rule (an Update deletes and
  recreates the machine); corrected in this round with the marker.
- After a double publish failure the in-memory `updateFailures` entry stays until the Install clears it; the item
  shows none meanwhile (`notInstalled`, design note 7). CRR-007 CR-9, resolved in round 8: the failed Update's log
  line is now "update to x failed: <error>" without "; the installed version stays" (`extension-manager.ts:458`); the
  error already says what happened (after a double failure: "…the earlier package could not be put back either: …").
  The double-failure test asserts the clause is gone.
- CRR-009 CR-10, resolved in round 8: `computerTitle.ts` moved to `autobyteus-web/utils/computerTitle.ts` (beside
  `computersClient.ts`, whose `NodeComputer` it reads), its five imports updated. The ticket-mode module-cycles check
  (IMP-81) no longer reports the `components/workspace → components/settings` edge.
- CRR-006 CR-8, resolved in round 8: `ExtensionItemGql`'s doc comment is back above its class in
  `src/api/graphql/types/extensions.ts`, `ExtensionUpdateFailureGql` with its own comment above it.
- Round 8 (SR-027): a developer's or test's contract-3 engine package now provides no role and the Computers page
  says the engine is not set up; none was ever published (design C-2). The live E2E suites were moved to version 4
  (`test-engine.ts`) and their "needs a newer AutoByteus" case to 5, for the typecheck only; not run.
- CRR-013 CR-11 (Low, open): three headers still say the contract has "versions 1 to 3":
  `autobyteus-server-ts/docs/modules/extensions.md:13` (its `:33` says "1 to 4"), the extensions `README.md:5`, and
  `scripts/lib/extension-package.mjs:1`. They are corrected with the next change, as the reviewer allows.
- `origin/personal` moved to `7f37c1d1c5` (autobyteus-778 docs, after beta.8) since the round-7 merge, so the strict
  module-cycles check refuses to compare (IMP-80, exit 2: base not contained). The ticket-mode check (IMP-81) is this
  round's evidence; integrating the new base is the delivery engineer's step.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Larger Requirement`
- Reviewed root-cause classification: `Boundary Or Ownership Issue` and `Missing Invariant`
- Reviewed refactor decision: `Refactor Needed Now`
- Implementation matched the reviewed assessment: `Yes` — records moved out of the VM's reach
  (`computer-lists/`), `SharedFolders` is the folders' one owner, the sweeps take an explicit keep list, the manager's
  pure parts moved out (`computer-container-spec.ts`, `computer-views.ts`) and its work split by owner kind
  (`computer-temporary.ts`, `computer-kept.ts`) behind the one queue.
- If challenged, routed as `Design Impact`: `N/A`
- Evidence / notes: `computer-manager.ts` is 432 effective lines (494 before; +3 for CR-4's comment).

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`. Removed: `SHARED_FOLDER_ROOTS`, `withinSharedRoots`,
  `engineHostFolders`, `resolveSharedFolders`, `resolveGivenFolder` (now `checkShareable`), `listForRun`, the
  `?runId` route form, `COMPUTER_LIMITS.maxComputers`, `createdByRunId`, web `useRunComputers`, `fetchRunComputers`,
  `RunComputer`, the `ComputersPanel.starting` text; the package's all-pins `isSetUp` and VM-recreating update. The old
  names remain only in sealed migrations and their tests, and in the records reader's test that an old-shape record is
  dropped.
- Dead code in the touched files and modules removed: `Yes` (round 2: `ComputerStopReason`, CR-3)
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight: `Yes` (owner union; `ComputerListItem` vs `UsableComputer` vs `ComputerSummary`, one
  per consumer)
- Canonical shared design guidance was reapplied: `Yes`
- Deviations from a design principle decided during implementation: SR-019 (decided by the Solution Designer):
  `computer-engine/server/index.mjs` 570 effective lines, bound 580; splitting is FU-808-04.
- Changed source implementation files stayed within size guardrails: `Yes`, except the SR-019 file. Largest others:
  `electronApplication.ts` 497 (484 before, +13 for `open-folder`), `computer-manager.ts` 432, `NodeRow.vue` 428,
  `build-studio-server.ts` 427, `computer-kept.ts` 378. Round 2: `computer-docker.ts` 270, `AgentList.vue` 269,
  `managedComputersStore.ts` 253, `extensionsStore.ts` 204, `ExtensionDialogs.vue` 104, `useControlledComputerNodes.ts` 65,
  `NodeAgentsEmpty.vue` 26. Round 3: `computer-engine.ts` 146; the package's `index.mjs` 580 effective
  lines, at SR-019's bound of 580 (+10 for CR-6). Round 4: `extension-manager.ts` 500 (497 before, at the guardrail),
  `ExtensionCard.vue` 229, `api/graphql/types/extensions.ts` 129, `ExtensionsManager.vue` 124,
  `extension-item.ts` 56, `types/extensions.ts` 47, `EngineUpdateSteps.vue` 19. Round 5: the package's `index.mjs` 589
  (bound 600, SR-025); `extension-manager.ts` 500; `extension-package-installer.ts` 88; `ExtensionsManager.vue` 123;
  `EngineUpdateSteps.vue` 21. Round 8: `extension-manager.ts` 500 (unchanged);
  `extension-description.ts` 120; the package's `index.mjs` 589 (a comment line only); `utils/computerTitle.ts` 12 (moved).
- Round 4: `components/settings/extensions/ExtensionCard.vue` gained the `notice` slot (one line, under its message
  line), as the design's file mapping names it (`design-spec.md` ExtensionCard row, "the `notice` slot under the message
  line"); the round's first handoff called this a deviation by mistake (CRR-006). The zh-CN key check is in
  `localization/messages/__tests__/engineUpdateStepsCatalog.spec.ts`: the localization guard forbids a component spec
  to import the message files.
- Notes: the `dist/` folders of `autobyteus-application-sdk-contracts` and `autobyteus-application-backend-sdk` are
  untracked build output and are not committed.

## Persisted Data Transition Check

- Approved decision: `Discard or Rebuild` (old `computers/computers.json`; the unreleased 770 stamp); `Not Affected`
  (the new `shared-folders.json`).
- Design-spec decision reference: "Persisted Data / State Transition Decision".
- Implementation follows the approved decision: `Yes`. The new store reads only `computer-lists/computers.json`; the old
  file is neither read nor deleted. A stamp without `image` reads as not set up (package test 10).
- Deviation: `None`

## Environment Or Dependency Notes

- macOS 26.5.2 arm64, node 22.23.1, pnpm 10.28.1. Checks ran with `AUTOBYTEUS_*` unset where a node or server could
  start; no real key was read; nothing was installed.
- The founder's running AutoByteus, Docker Desktop and their VMs were not touched. Checks ran one at a time, each after
  reading the load. The load was 36 to 88 (fseventsd, mediaanalysisd, Docker Desktop); on the founder's word the
  checks ran anyway, one heavy run at a time with capped workers.

## Checks Run

Evidence: `<ticket>/evidence/implementation/`. Each file starts with its command, commit, environment and date. The
commit tested is the working tree over each repository's base, committed unchanged as these commits:

- `autobyteus-workspace-superrepo`: round 1 `32984bde4e` on `ee0cab68fd` (the base `507a322ab2` plus the Solution
  Designer's SR-019 docs); round 2 (IMP-21…IMP-29) the commit that carries this revision, on `55f2f2ef1e` (CRR-001 and
  SR-020 docs).
- `autobyteus-extensions`: `a0eb4a5` on `ac4ed3d`; round 3 `d2bf61e` (CR-6).
- `autobyteus-skills`: `c30007e` on `9473526`.
- Round 4 (IMP-33…IMP-39): `autobyteus-workspace-superrepo` the commit that carries IR-004, on `3a6ac7441b`. The
  extensions and skills repositories are unchanged this round.
- Round 5 (IMP-40…IMP-46): `autobyteus-workspace-superrepo` the commit that carries IR-005, on `9b4e045e34`;
  `autobyteus-extensions` `7990933` (IMP-40 ran on its working tree, committed unchanged). Skills unchanged.
- Round 8 (IMP-70…IMP-81): `autobyteus-workspace-superrepo` `b107081ab4` on `5d159078a5` (IMP-72…IMP-79 ran on its
  working tree, committed unchanged; IMP-80/81 on the commit); `autobyteus-extensions` `eeb89b5` (IMP-71 on its working
  tree, committed unchanged; IMP-70 on the commit). Skills unchanged. Table in "Round 8" below.

| ID | Check | Code exercised | Result | Evidence |
| --- | --- | --- | --- | --- |
| IMP-01 | Extensions `npm test` (`node --test`) | `computer-engine` package: C-2 `mountPoint`, C-D stamp, DS-015 in-place update (22 of 59) | Pass, 59/59 | `IMP-01-extensions-node-test.log` |
| IMP-02, IMP-04 | Server `pnpm typecheck` | `autobyteus-server-ts` src and tests (unit, integration, e2e) | IMP-02 Pass; IMP-04 Pass after the src fixes below | `IMP-02-…`, `IMP-04-server-typecheck.log` |
| IMP-03 | Server unit suite, `--maxWorkers=4` | all server unit tests | Fail, 5: two port-order assertions, a timeout and an unhandled rejection (all fixed; one was a real bug, see Known Risks), plus two guard tests for untracked new files and NAS-77/78 naming (fixed) | `IMP-03-server-unit-suite.log` |
| IMP-05 | Server unit suite, `--maxWorkers=4` | all server unit tests | **Pass**: 1239 files, 10623 tests (5 files / 9 tests skipped, as on the base) | `IMP-05-server-unit-suite.log` |
| IMP-06, IMP-07 | Server integration: prepare | built modules the integration suite needs | IMP-06 stopped on the missing prepare; IMP-07 prepare Pass | `IMP-06-…`, `IMP-07-integration-prepare.log` |
| IMP-08 | Server integration suite | all server integration tests | 599 passed, 72 skipped, 1 failed: `file-system-watcher.integration.test.ts`, **Inconclusive** (macOS dropped file events under load, fseventsd at 81% CPU; FU-500-06; the watcher is not touched by this ticket) | `IMP-08-server-integration-suite.log` |
| IMP-09 | That watcher file alone | `file-system-watcher.integration.test.ts` | Pass, 14/14 | `IMP-09-watcher-integration-rerun.log` |
| IMP-10, IMP-11, IMP-20 | Web `pnpm typecheck` | Nuxt app, Electron main, build scripts, cross-package tests | IMP-10 Fail (one TS2698 in a new spec, fixed); IMP-11 Pass; **IMP-20 Pass** after this round's last web edits: production 0 errors, test files 85 in 35 = baseline | `IMP-20-web-typecheck.log` |
| IMP-12 | Web guards | `guard:web-boundary`, `guard:localization-boundary`, `audit:localization-literals` | Pass | `IMP-12-web-guards.log` |
| IMP-13 | Web focused specs, `--maxWorkers=2` | 21 spec files around the changed web code (listed in the log header) | Fail, 8: `ExtensionsManager.spec` had no router for the new `?extension=` (6); `ComputersPanel.spec` order and a second window's cached desktop answer (2) | `IMP-13-web-focused-specs.log` |
| IMP-14 | Same 21 files | as IMP-13 | **Pass**, 236/236 | `IMP-14-web-focused-specs.log` |
| IMP-15 | Electron specs, `--maxWorkers=2` | `preload.spec`, `electron/application/__tests__/*`, `electron/shell/__tests__/*` | Pass, 8 files, 64 tests | `IMP-15-electron-specs.log` |
| IMP-16 | `tsc -p electron/tsconfig.typecheck.json` | Electron main with its tests | 26 errors, all in 7 untouched test files under `electron/server/`; they are the Electron share of the web typecheck's baseline (IMP-20) | `IMP-16-electron-typecheck.log` |
| IMP-17 | `tsc -p electron/tsconfig.json --noEmit` (the build's config) | Electron main: `electronApplication.ts`, `preload.ts`, `types.d.ts` | Pass | `IMP-17-electron-build-typecheck.log` |
| IMP-18 | Rendered self-check (first run) | see Frontend below | R1–R8 Pass; R9 Fail on fixture noise only (no URL recorded yet) | `IMP-18-render/` |
| IMP-19 | Rendered self-check | see Frontend below | **Pass**, R1–R9; script `IMP-19-render/render.mjs`, cases and asked routes in `evidence.json` | `IMP-19-render/` |
| IMP-21 | Server computers units, `--maxWorkers=4` (round 2) | `tests/unit/computers/` with the new `computer-docker-pull.test.ts` (CR-1) | Pass, 12 files, 136 tests; the new file run alone on `32984bde4e`'s `computer-docker.ts` fails 4 of 5 (shown in the round, not kept as a log) | `IMP-21-server-pull-and-computers-units.log` |
| IMP-23 | Server `pnpm typecheck` (round 2) | src and tests after CR-1, CR-3, CR-4 | Pass | `IMP-23-server-typecheck.log` |
| IMP-24 | Server units and architecture guards (round 2) | `tests/unit/computers/`, `application-computers/`, `agent-tools/computers/`, `tests/architecture/` | **Pass**, 32 files, 248 tests | `IMP-24-server-computers-units-and-architecture.log` |
| IMP-22 | Web specs of round 2 (first run) | AgentList, the composable, the two stores, ExtensionsManager, ExtensionCard | Pass, 55 (before the dialog spec and the `getEntryById` change) | `IMP-22-web-crr001-specs.log` |
| IMP-25 | Web `pnpm typecheck` (round 2) | as IMP-20 | **Pass**: production 0, test files 85 in 35 = baseline | `IMP-25-web-typecheck.log` |
| IMP-26 | Web guards (round 2) | as IMP-12, with the new keys | Pass | `IMP-26-web-guards.log` |
| IMP-27 | Web focused specs (round 2) | IMP-14's 21 files + `AgentList.spec`, `useControlledComputerNodes.spec`, `extensionsStore.spec`, `ExtensionDialogs.spec` | **Pass**, 25 files, 264 tests | `IMP-27-web-focused-specs.log` |
| IMP-28 | Rendered self-check (round 2, first run) | as IMP-29 | Error: a script bug (the init script did not take the window's entry) | `IMP-28-render/` |
| IMP-30 | Extensions `npm test` (round 3) | the package with CR-6's restart on other folders | **Pass**, 60/60; the new test fails on `a0eb4a5`'s `index.mjs` | `IMP-30-extensions-node-test.log` |
| IMP-31 | Server units and guards (round 3) | `tests/unit/computers/`, `application-computers/`, `agent-tools/`, `extensions/`, `tests/architecture/` | **Pass**, 76 files, 718 tests; the two changed engine tests fail on `e49777df4c`'s `computer-engine.ts` | `IMP-31-server-computers-units-and-architecture.log` |
| IMP-32 | Server `pnpm typecheck` (round 3) | src and tests | Pass | `IMP-32-server-typecheck.log` |
| IMP-29 | Rendered self-check (round 2) | R1–R9 again, R6e (CR-2), R10 (UIS-006) | **Pass**, R1–R10 and R6e; script `IMP-29-render/render.mjs` | `IMP-29-render/` |
| IMP-33 | Web `pnpm codegen:local` (round 4) | builds the server, prints its schema, regenerates `generated/graphql.ts`; the diff adds only `ExtensionUpdateFailureGql` and `updateFailure` | Pass | `IMP-33-web-codegen-local.log` |
| IMP-34 | Server `pnpm typecheck` (round 4) | src and tests | Pass (production 0; test files 869 in 283 = baseline) | `IMP-34-server-typecheck.log` |
| IMP-35 | Server units and guards (round 4), `--maxWorkers=4` | `tests/unit/computers/`, `application-computers/`, `agent-tools/`, `extensions/`, `api/`, `tests/architecture/` | **Pass**, 140 files, 1062 tests | `IMP-35-server-extensions-computers-units-and-architecture.log` |
| IMP-36 | Web `pnpm typecheck` (round 4, after the spec move) | as IMP-25 | **Pass**: production 0, test files 85 in 35 = baseline | `IMP-36-web-typecheck.log` |
| IMP-37 | Web guards (round 4) | as IMP-26, with the new keys and component | **Pass**. Its first run failed `guard:localization-boundary` (the zh-CN check imported the message files from `ExtensionsManager.spec`); the check moved to `localization/messages/__tests__/`, the failed log was replaced by the rerun | `IMP-37-web-guards.log` |
| IMP-38 | Web focused specs (round 4), `--maxWorkers=2` | ExtensionsManager, ExtensionCard, ExtensionDialogs, extensionsStore, all `localization/messages/__tests__` and `localization/runtime/__tests__`, the literal audit, settings page, the two computer stores, ComputersPanel | **Pass**, 25 files, 136 tests | `IMP-38-web-focused-specs.log` |
| IMP-40 | Extensions `npm test` (round 5) | the package with the marker and the atomic stamp | **Pass**, 63/63; the four new or changed update tests fail on `d2bf61e`'s `index.mjs` (59/63, shown in the round, not kept as a log) | `IMP-40-extensions-node-test.log` |
| IMP-41 | Server `pnpm typecheck` (round 5) | src and tests | Pass (production 0; test files 869 in 283 = baseline) | `IMP-41-server-typecheck.log` |
| IMP-42 | Server units and guards (round 5), `--maxWorkers=4` | as IMP-35 | **Pass**, 140 files, 1068 tests | `IMP-42-server-extensions-computers-units-and-architecture.log` |
| IMP-43 | Web `pnpm typecheck` (round 5) | as IMP-36 | **Pass**: production 0, test files 85 in 35 = baseline | `IMP-43-web-typecheck.log` |
| IMP-44 | Web guards (round 5) | as IMP-37 | Pass | `IMP-44-web-guards.log` |
| IMP-45 | Web focused specs (round 5) | as IMP-38 | **Pass**, 25 files, 136 tests | `IMP-45-web-focused-specs.log` |
| IMP-46 | Rendered self-check (round 5) | R1–R10; R11, R11z with the revised steps (only the version tried; no installed version) | **Pass**, R1–R11z | `IMP-46-render/` |
| IMP-39 | Rendered self-check (round 4) | R1–R10 again; R11: the failed Update (en); R11z: its steps in zh-CN in a 760 px window | **Pass**, R1–R11z; script `IMP-39-render/render.mjs` | `IMP-39-render/` |

Each log's header gives its load at the start (36 to 88). The founder said not to wait for the load; checks ran one
heavy run at a time with capped workers. The changes after a check that the later rows cover: the src fixes
(IMP-04, IMP-05), the web spec and `ComputersPanel.vue` edits (IMP-14, IMP-19, IMP-20). Round 2 reran only what its
changes reach (`reusing-test-results.md`): the server's computers module, its guards and typecheck; the web's
typecheck, guards, focused specs and the rendered check. IMP-05 and IMP-08 stand for the rest of the server: round 2
changed `computer-docker.ts`'s pull, a type nobody used and a comment. Electron (IMP-15, IMP-17) and the extensions
(IMP-01) are unchanged. Round 4 reran what SR-024 reaches: the server's extensions module (and the units around the
engine role, the API types and the guards), its typecheck; the web codegen, typecheck, guards, the specs around the
extensions card and the localization catalogs, and the rendered check. The package, Electron and skills are unchanged.
Round 5 reran what SR-025 reaches: the package's tests; the server's extensions module with the same units around it,
its typecheck; the web's typecheck, guards, the same focused specs and the rendered check. No GraphQL field changed, so
no codegen. Electron and skills unchanged. The load was 31 to 143 this round (the architecture reviewer's message
restates "none above load 20"; the founder's earlier word to not wait for the load was followed, one heavy run at a time).

- Base merged this round: `Yes` (round 6). See "Base merge (round 6, DR-001)" below.
- Not run, and why: the live suites under `autobyteus-server-ts/tests/e2e/computers/` and
  `tests/e2e/applications/application-computers-live.e2e.test.ts` (they need a real Computer Engine; updated to the
  one list and typechecked in IMP-04); the web probe `autobyteus-web/tests/e2e/computers-panel-probe.mjs` (updated to
  the one list and the stopped tile, `node --check` only); the final Mac run (the founder's word). These belong to
  API/E2E. The skills repo's change is the `SKILL.md` text only; no check exists for it.

## Base merge (round 6, DR-001)

- Merge: `origin/personal` fetched again; still `441b6f8666` (beta.7; nothing new since the delivery engineer's fetch).
  `git merge --no-ff origin/personal` into the ticket at `fc62797871` (the delivery engineer's local merge of the
  API/E2E tip `43e9ecb7e7`), committed `3d8ddd65d6`. Incoming set outside `tickets/`: 296 files
  (`git diff --name-only fc62797871 3d8ddd65d6 -- ':!tickets'`), as the plan predicted. The delivery engineer's two
  untracked records and the five untracked `dist/` folders were left as they were. Extensions `7990933` and skills
  `c30007e` already contain their bases; not merged, unchanged.
- Resolutions (the three conflicts):
  - `S/src/application-platform/runtime/build-application-platform-runtime.ts`: both fields of
    `ApplicationPlatformBuildInput`, 808's optional `runLookupStore` and 810's `workerStderrEcho`. The fallback
    (`input.runLookupStore ?? new ApplicationRunLookupStore(…)`) and the worker wiring are each side's, unchanged.
  - `S/src/compositions/studio-application-services.ts`: Studio passes both, `runLookupStore: input.runLookupStore`
    (the lookup its computers use, DS-013) and `workerStderrEcho: null`. The standalone host (automatic) passes
    `process.stderr` and no lookup, so it builds its own.
  - `W/tests/e2e/mobile-turn-failure-cases.mjs`: the base's whole file (`aeb6f88677`), checked equal to
    `origin/personal`. Both sides fixed the same MSP-83-5 race. The base holds each phone's outgoing `CONTINUE_TURN`
    for that turn (`release()` throws unless exactly one per phone), releases in the case's order (both orders), never
    holds a server frame, and checks both `CONTINUE_TURN_RESULT` frames (one `accepted`, one `already_continued`) and
    that neither card keeps its buttons. The ticket's `5e9b989630` held the same frames a second way, with a
    `routeWebSocket` interceptor outside the conflict markers. It is dropped, so one mechanism remains. Its only extra,
    the `release` field in the outcomes, is not needed. FU-808-06 (the displayed text) is separate.
- Automatic merges read: `S/src/api/rest/index.ts` (shared-folder and computer routes kept; the incoming
  `agentConversations` dependency added); `run-binding-deletion-computers.integration.test.ts` (the incoming
  `ApplicationBindingOperationQueue` added to the host; the ticket's ownership and deletion cases unchanged);
  `node-route-permissions.test.ts` (the incoming phone rows are only the application page's agent-conversation routes;
  the computer and shared-folder rows stay owner-only); `GLOSSARY.md` (789's Conversation, Reopen, Idle shutdown and
  810's application declarations; no clash with 808's terms). The migration `20261211_remove_docker_desktop_computers`
  was already on the ticket; the base adds only its entry to `released-migration-order.json`.
- Checks on `3d8ddd65d6` (evidence IMP-47…IMP-59; load 21 to 89, one heavy run at a time on the founder's earlier word;
  DEC-040's load bound of 20 was not met):

| ID | Check | Result |
| --- | --- | --- |
| IMP-47 | Server `pnpm typecheck` | Pass (production 0; test files 860 in 278 = the incoming baseline) |
| IMP-48 | Web `pnpm typecheck` | Pass (85 in 35 = baseline) |
| IMP-49 | `pnpm -C autobyteus-web codegen:check` | Pass: `generated/graphql.ts` is current |
| IMP-50 | `check_licensing.py`, `check_repository_artifact_hygiene.py` | Pass |
| IMP-51 | `pnpm check:contract-dist` | Pass (3 packages); the tree unchanged after it |
| IMP-52 | `pnpm check:module-cycles` (strict) | **Pass**, exit 0. Mode integrated (strict); target and base `origin/personal` `441b6f8666`; HEAD `3d8ddd65d6`; no new reciprocal folder pair, none removed. Four review findings, dispositions below |
| IMP-53 | Server units by impact, `--maxWorkers=4`: `tests/unit/` computers, application-computers, agent-tools, extensions, api, node-access, application-platform, application-orchestration, application-backend, application-agent-tools, compositions, standalone-application-host, app-data-migrations, the startup gate test; `tests/app-data-migrations/remove-docker-desktop-computers/`; `tests/release/`; `tests/architecture/` | **Pass**, 217 files, 1598 tests; 1 file skipped: `tests/release/record-released-migration-order.test.ts`, which runs only in a release (`RECORD_RELEASED_MIGRATION_ORDER=1`), not a pass. The order test `app-data-migration-registry-order.test.ts` ran and passed |
| IMP-54 | `pnpm test:integration:prepare` | **Fail at "application devkit"**: the server build and the frontend SDK built. The incoming devkit imports `tar` (`autobyteus-application-devkit/package.json` `"tar": "^7.5.22"`, new in the lockfile) and this worktree's `node_modules` lack it (`TS2307: Cannot find module 'tar'`). Installing it is `pnpm install`, which this round may not do (no installs). So the devkit and Brief Studio's importable package were not rebuilt |
| IMP-55 | Integrations by impact: `tests/integration/application-computers/`, `application-orchestration/`, `application-backend/` | 14 files pass (45 tests), among them `run-binding-deletion-computers`, `application-run-binding-deletion`, `application-run-single-stop`, `application-worker-stack-report` (810's echo through the merged composition), `application-configuration-worker`, `application-agent-communication-ws`. **5 files (16 tests) Blocked by IMP-54**: each reads the stale packed `applications/brief-studio/dist/importable-package` ("Unsupported ui.frontendSdkContractVersion '6'": the incoming server needs 7) or its absence (`brief-package-team-prompt`, `brief-studio-agent-tool-mcp`, `brief-studio-imported-package`, `standalone-application-server` (1 of 2), `standalone-package-portable-defaults`). Not passes, not product failures |
| IMP-56 | Web guards | Pass |
| IMP-57 | Web specs: the ticket's 13 changed spec files, all `localization/messages/__tests__`, the literal audit, settings page, `components/settings/nodes/`, `components/mobile/` (the incoming mobile settings rows and Configure) | **Pass**, 62 files, 522 tests. Two names in the command (`tests/e2e/__tests__/mobileTurnFailureCases.spec.ts`, `mobileProbeCaseIds.spec.ts`) exist nowhere and ran nothing; the case-ID spec is IMP-59 |
| IMP-58 | Electron `preload.spec` | Pass, 6 tests |
| IMP-59 | `tests/e2e/__tests__/mobile-shell-case-ids.spec.ts`; `node --check` of the resolved probe | Pass, 4 tests; the probe parses |

- Module-cycles review findings (IMP-52), each a value edge 808 added inside a folder group that was already cyclic
  (membership unchanged, no new reciprocal pair):
  - `compositions → application-storage/stores` and `compositions → application-orchestration/stores`
    (`build-studio-server.ts:37-38`): the composition root builds the one run lookup (and its state store) that Studio
    passes to both its computers and the application platform (DS-013). The composition root is where such shared
    objects are built. Accepted.
  - `computers → node-access` (`computer-kept.ts:5` → `node-access/domain/access-code.ts`): the kept computer's access
    code reuses node-access's encoding, as the design names it ("keep, reused"). Accepted.
  - `components/workspace → components/settings` (`ComputersPanel.vue:90` → `settings/sharedFolders/computerTitle.ts`):
    the Computers tab names a computer as the settings panels do, with one helper. CRR-009 made it CR-10 (Low): this
    ticket added the edge, so the helper moves to a neutral folder in this ticket's next change (not a follow-up).
- Reused, not rerun: the engine package (IMP-40, unchanged), skills (unchanged), the rendered check (IMP-46: no
  incoming change touches the Extensions page, its panels or the Computers tab; the incoming web changes are the
  phone's settings rows, Configure and the model config section).
- Still required (API/E2E, on the integrated commit):
  - rebuild the server and the mobile bundle and run MSP-83-1…6 (the resolved probe file; both orders of -5) in a
    fresh output folder;
  - CFA-01…11 on the isolated test engine: the fixture `tests/fixtures/application-computers/build-package.mjs` moved
    to frontend contract 7, and ownership meets worker composition there;
  - AC-023 and SKL-09 (kept-computer access and application exclusion) against the merged lookup;
  - the five Brief Studio and standalone integrations blocked in IMP-55, once the devkit can be built (its dependencies
    installed with the founder's or the delivery owner's word), then `test:integration:prepare`;
  - the built application and standalone configuration E2Es through the changed paths.

## Base merge (round 7, DR-002)

- Merge: `origin/personal` fetched again: `5e81330a61` (beta.8, 74 commits after `441b6f8666`; nothing newer). `git merge
  --no-ff origin/personal` into the delivery engineer's local `c69052d922` (the API-REV-004 / CRR-010 receipts merged;
  identical to `3d8ddd65d6` outside `tickets/`), committed `38db0eeebc`. Incoming outside `tickets/`: 145 paths
  (`git diff --name-only c69052d922 38db0eeebc -- ':!tickets'`), as the plan said. The delivery engineer's two untracked
  records and the five untracked `dist/` folders untouched. Extensions `7990933`, skills `c30007e` unchanged.
- Resolution (two hunks, `autobyteus-web/localization/messages/{en,zh-CN}/workspace.ts`): in each locale 808's removal
  of `workspace.components.workspace.tools.ComputersPanel.starting` is kept, and 778's
  `workspace.components.conversation.DelegatedLaunchList.team` (en "Team launches · {count}", zh-CN "团队启动配置 ·
  {count} 人") is added; neither side taken whole. Each file differs from `origin/personal` by the removed key only.
  Checked: the removed key occurs nowhere in the web source; the new key once per locale, the same `{count}`
  placeholder, read by `DelegatedLaunchList.vue:11` with `{ count }`; the runtime fills both `{x}` and `{{x}}`
  (`localizationRuntime.ts:56-57`).
- Automatic merges read: `GLOSSARY.md` adds 778's "Delegation launches" section; `autobyteus-web/docs/settings.md` adds
  "Chosen by" to the delegated copy's notes. Neither changes a line of 808's.
- Intersection read: the incoming `utils/computerToolResult.ts` now reads results through the new shared
  `utils/toolResultRecord.ts` (the same three shapes: object, MCP `structuredContent`/`content` text, JSON text) and still
  takes `computerId`, which 808's `create_computer` still returns; `ComputersPanel.vue` uses its `changesRunComputers`
  unchanged.
- Checks on `38db0eeebc` (evidence IMP-60…IMP-69; load 19 to 43; DEC-044: no wait for the load, one heavy run at a
  time):

| ID | Check | Result |
| --- | --- | --- |
| IMP-60 | Server `pnpm typecheck` | Pass (production 0; test files 848 in 275 = the incoming baseline) |
| IMP-61 | Web `pnpm typecheck` | Pass (85 in 35 = baseline) |
| IMP-62 | `codegen:check` | Pass: current |
| IMP-63 | `check:contract-dist` | Pass (3 packages, the collaboration and team declarations included) |
| IMP-64 | Licensing and repository hygiene | Pass |
| IMP-65 | `check:module-cycles` (strict) | **Pass**, exit 0. Integrated (strict); target and base `origin/personal` `5e81330a61`; HEAD `38db0eeebc`; no new reciprocal pair, none removed. The same four review findings as IMP-52, as CRR-009 dispositioned them: the two composition edges planned (R-11, R-12), `computers → node-access` accepted, `components/workspace → components/settings` is CR-10 (open, Low) |
| IMP-66 | Web guards: web boundary, localization boundary, literal audit | Pass |
| IMP-67 | Web specs: the ticket's 13 changed specs; the incoming `ToolCallIndicator.spec` (the delegation card and its launch list), `RunMemberRowModelRouting.spec`, `computerToolResult.spec`, `toolCardPresentation.spec`; `mobile-shell-case-ids.spec`; the literal audit; settings page; all of `localization/` (catalog and runtime specs) | **Pass**, 35 files, 215 tests (each named file checked to exist first) |
| IMP-68 | Electron `preload.spec` | Pass, 6 |
| IMP-69 | Server units by impact, `--maxWorkers=4`: `tests/unit/` computers, application-computers, agent-tools (808's computer tools; 778's task-delegation, MCP, runtimes), extensions, api, node-access, remote-collaboration (808's kept computers' peers; the incoming inbound), agent-collaboration, agent-team-execution, standalone-agent-run-root, standalone-application-host, available-agent-runtimes; `tests/architecture/`; `tests/integration/agent-tools/` | **Pass**, 321 files, 2409 tests, none skipped |

- Reused, not rerun: DR-001's merged results outside these paths (IMP-47…IMP-59 and API-REV-004's receipts: the
  application platform, configuration and worker composition, the phone race (MSP-83 is base-only now), CFA, SKL-09); the
  engine package (IMP-40); the rendered check (IMP-46: no incoming change touches the Extensions page or its panels; the
  Computers tab's code is unchanged, its tool-result reader refactored as above). No new lockfile entry, so no install
  question this round.
- Still required (API/E2E, on the test engine only): PANEL CP-02 (a `create_computer` card opens the right tile) against
  the refactored result reader and indicator; an assessment of the remote delegation intersections CMP-03/06 and DSK-06
  against the changed delegation and receiver paths (778's explicit launch choice; 808's paths make none), reusing
  unchanged behavior where it can show it, and coordinating CMP with the founder's final gate (DEC-040), not repeating it.

## Round 8 (SR-027, ARCH-REV-004; CR-8, CR-9, CR-10)

Commits: `autobyteus-workspace-superrepo` `b107081ab4` (code, tests, docs) on `5d159078a5`;
`autobyteus-extensions` `eeb89b5` on `7990933`; skills unchanged (`c30007e`).

What changed, by place (design-spec C-2 "The version boundary", file mapping rows SR-027, implementation note 8):
- Core `src/extensions/domain/extension-description.ts`: `SUPPORTED_CONTRACT_VERSIONS = [1, 2, 3, 4]`,
  `ROLE_CONTRACT_VERSION["computer-engine"] = 4`; the doc comments say what version 3 shipped (the broad roots, no
  `mountPoint`) and what version 4 adds. No `mountPoint` fallback; the package still refuses a start without one.
- Package `computer-engine/extension.json`: `contractVersion: 4`. Packer `scripts/lib/extension-package.mjs` l.29:
  `>= 4`, in the same commit. Header comments of `index.mjs` and the package test say version 4; the extensions README
  (the table, the Computer Engine paragraph, the packer sentence and the release order) says version 4.
- Fixtures, found by searching `computer-engine` with `contractVersion` across core, the package and the packer's
  tests (note 8): `extension-availability.test.ts` (the engine entry 3 → 4; "newer" 4 → 5);
  `extension-manager.test.ts` (engines at 3 → 4 at five places; "future" versions 4 → 5 at two);
  `tests/e2e/computers/helpers/test-engine.ts` 3 → 4; `computer-engine-live.e2e.test.ts` "needs a newer AutoByteus"
  4 → 5; the package's `tests/computer-engine.test.mjs`. `runtime-handover-notice-builder.test.ts`, which the design
  lists, has no extension description (its "contract 3.6" is the hand-over notice's contract); nothing to change. The
  web's `contractVersion` uses are the application contract and are unchanged.
- New durable tests. Core, `extension-availability.test.ts` "the Computer Engine's contract version": a version-4
  engine read through `readExtensionCatalogEntry` provides the role and is available; versions 3 and 2 provide none;
  version 5 is `newerAutoByteus`. `extension-manager.test.ts`: the role test now offers engines at 4, 3 ("shipped") and
  2; only 4 provides the role. Package: the description is version 4; the packer refuses `computer-engine` at 3 and 2.
- Docs: `docs/modules/extensions.md` (version 3 as shipped, the new **Version 4** paragraph, "versions 1 to 4", the
  `provides` row, the Computer Engine section) and `docs/modules/computers.md` (contract version 4).
- CR-8, CR-9, CR-10 as in Known Risks.

Checks (evidence IMP-70…IMP-81; load 6 to 10):

| ID | Check | Result |
| --- | --- | --- |
| IMP-70 | The released apps against the version-4 manifest: `IMP-70-check-published-host.mjs`, the delivery's `evidence/delivery/check-published-host.mjs` with the same inputs (each tag's own `extension-description.ts`, `extension-availability.ts`, `release-version.ts`, read by `git show`) and without the start probe (with no Install there is no start). The delivery engineer's file is untouched: its probe throws once the reason is not `null` | **Pass** on package `eeb89b5`: v1.5.16-beta.6 (`1ae91b85c9`), beta.7 (`441b6f8666`), beta.8 (`5e81330a61`) each support `[1,2,3]` and give `unavailableReason: newerAutoByteus` |
| IMP-71 | Package `npm test` | Pass, 63/63 |
| — | Negative control (not kept as a file): the packer at `>= 3` fails the description test ("Missing expected exception"); core at `[1, 2, 3]` / role 3 fails 10 tests, the four new ones among them. Both files restored and diffed | As expected |
| IMP-72 | Server `pnpm typecheck` | Pass (production 0; test files 848 in 275 = baseline) |
| IMP-73 | Server units `tests/unit/extensions/`, `computers/`, `application-computers/`, `api/`, `tests/architecture/`, `--maxWorkers=4` | Pass, 100 files, 657 tests |
| IMP-74 | Web `pnpm typecheck` | Pass (85 in 35 = baseline) |
| IMP-75 | Web guards: web boundary, localization boundary, literal audit | Pass |
| IMP-76 | Web specs reaching the moved helper: `ComputersPanel.spec`, the three `components/layout` specs that mount the tab, `components/settings/sharedFolders/__tests__/`, `components/settings/__tests__/`, `pages/__tests__/settings.spec`, `computersClient.spec` | Pass, 38 files, 289 tests |
| IMP-77 | `check:module-cycles` before the commit | Cannot compare (exit 2): it reads committed trees only. Kept as a record |
| IMP-78 | `codegen:check` (the GraphQL type file's comment move) | Pass: current |
| IMP-79 | Licensing and repository hygiene (the file move) | Pass |
| IMP-80 | `check:module-cycles` (strict) on `b107081ab4` | Cannot compare (exit 2): `origin/personal` is now `7f37c1d1c5`, not contained in HEAD (see Known Risks) |
| IMP-81 | `check:module-cycles --ticket` on `b107081ab4`, base the merge-base `5e81330a61` | **Pass**, exit 0; no new reciprocal pair. Three findings, all as CRR-009 dispositioned them: the two composition edges (R-11, R-12), `computers → node-access` accepted. The web finding (`components/workspace → components/settings`, CR-10) is gone |

- Reused, not rerun: everything outside extensions, computers, the GraphQL type and the moved helper (IMP-60…IMP-69 on
  `38db0eeebc`; API-REV-005's receipts). Render (IMP-46) reused: CR-10 moves an import only and SR-027 changes no
  text or layout; the Extensions page shows a version-4 engine as before.
- Still required (API/E2E): the real-VM start on the final pair (the version-4 package with this app), showing only the
  intended mounts (AC-004/AC-005); this app installs and starts the version-4 engine on the test engine.

## Frontend Rendered-Result Check

- Surface: Nuxt dev (`pnpm exec nuxt dev`, the TESTING.md web surface) in headless Chrome, against a fixture node (an
  http stub on `127.0.0.1` that answers `GetExtensions` with the Computer Engine installed, on and with an update, and
  the C-E routes with state). The desktop app's `electronAPI` is a stand-in: the folder picker returns queued paths,
  `openFolder` records its folder. The founder's running AutoByteus was not used.
- States exercised (IMP-19, screenshots in `IMP-19-render/`): the two panels as listed (AutoByteus-Shared, an added
  folder, a missing one; running first, temporary tagged, an application's computer without actions); Add folder with
  a taken name (the draft with the node's suggestion, the taken line, then added and waiting, the restart bar); a
  refused folder (`~/.ssh`, its reason); Read, write while computers run, Restart now (the question names the agents'
  computers, the restarting state, then nothing waits and the temporary computers are gone); New computer (a taken
  name marked, the first download stated, the row's download with GB and minutes left); Start and Stop in place, Edit
  renames, Delete asks; the engine's Update question and the Remove question naming the kept computers; zh-CN in a
  760 px window. No app errors in the browser (R9); the fixture's own noise is listed apart in `evidence.json`.
- Round 2 (IMP-29, screenshots in `IMP-29-render/`): R1–R9 again; R6e: Delete of Books (With AutoByteus) sends one
  removal of its desktop entry to the desktop's list and leaves this computer's entry (CR-2); R10: the Agents page of
  Books' window with no agents shows "Books has no agents yet", the line and New agent as the mock draws it (VIS-049,
  VIS-052), and New agent opens the create view. The create view's own data (MCP servers, tools, skills) is not in the
  fixture, so `R10b` shows Nuxt's error page for `GetMcpServers`: the create view was mounted; its content is not this
  ticket's and was not rendered here.
- Round 5 (IMP-46, `R11a`, `R11b`): the title now says "Nothing was deleted: your computers and their files are kept.",
  step 3 "If it still fails, copy the line above when you ask for help."; no installed version anywhere in the box (en,
  and zh-CN at 760 px). Inspected by eye; nothing needed polish.
- Round 4 (IMP-39, screenshots `R11a-update-failed-steps-en.png`, `R11b-update-failed-steps-zh-narrow.png`): the
  fixture node answers the engine with `updateFailure {1.0.1, model download failed}`; the card shows its message line
  "Update to 1.0.1 failed: model download failed", then the amber box (`role="alert"`) with the title naming 1.0.1 and
  1.0.0 and the three numbered steps, the last naming 1.0.0; in zh-CN at 760 px the box is in Chinese, both versions
  shown, inside the window, the steps wrapping cleanly. Update to 1.0.1 stays on the card for the retry. Inspected by
  eye; nothing needed polish.
- Corrected during the loop: the Computers tab's order inside a rank now keeps the node's order (no title tiebreak),
  so a new computer comes last and none moves.
- Not exercised here: the computer's own window (Open → the embedded window and its AutoByteus) and the access code,
  which need a real computer node; the Computers tab's desktop tiles (covered by `ComputersPanel.spec`); the app-update
  toasts in the shots come from the stand-in `electronAPI` (no app-update service), not from this ticket.

## Downstream Coverage Hints / Suggested Scenarios

- Agents: `create_computer` with `{name}` for an added folder, `autobyteus-shared`, a folder directly in
  AutoByteus-Shared, and two matches (AMBIGUOUS); a path outside the list (NOT_LISTED); a folder added while the
  engine runs (PENDING), then after Restart now.
- Kept computers on the real engine: New (plain and With AutoByteus), Stop, Start (`docker start`), Edit folders then
  Start (rebuild, the home volume kept), Restart now during a start (`COMPUTER_START_INTERRUPTED`, then a clean start),
  Delete with the engine off then the next engine start (leftovers removed), the engine's Update with new pins (VM
  kept), Remove (kept records and peers forgotten).
- With AutoByteus: Open its AutoByteus (access code at `127.0.0.1:<port>`, its window), its port taken at a start (the
  node entry follows the new address).
- Access: "Read" inside AutoByteus-Shared is read-only in the container; "Read, write" on an added folder writes as
  the user; a folder replaced by a link to `~/.ssh` is refused at use.

## API / E2E / Executable Coverage Investigation And Execution Still Required

- SR-027: the final pair (this app and the version-4 package) on the real VM: the engine is offered and installs,
  and a start shows only the intended mounts (AC-004/AC-005). The released apps' side is IMP-70 (no Install offered).
- SR-025 (with SR-024): on a real engine, a failed in-place Update after its marker leaves the engine "Not set up:
  update it again" (status and start), the VM and kept computers intact, and Update again converges; a failure before
  the marker (a download) leaves it working. A refused publish (hard to provoke for real; unit-proved) and a leftover
  `package.old` are core's.
- SR-024 first: on a real engine, a failed in-place Update (F-808-2's SKL-11) shows its error line and the steps;
  pressing Update again clears them while it runs; a successful retry leaves no steps; Remove clears them.

- The live suites under `autobyteus-server-ts/tests/e2e/computers/` against an isolated node and the real Computer
  Engine, and the final Mac run (the release gate: AC-001, AC-004, AC-026), only with the founder's word.
- The Linux build's C-2 `mountPoint` (autobyteus-27, `linux-handoff-note.md`).
