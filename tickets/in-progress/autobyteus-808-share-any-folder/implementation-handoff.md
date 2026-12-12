# Implementation Handoff: autobyteus-808, Shared folders and computers you manage

Ticket folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-share-any-folder/tickets/in-progress/autobyteus-808-share-any-folder/`
(below: `<ticket>`).

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: Large / High → independent architecture review selected;
  ARCH-REV-002 Pass (`/architecture_reviewer`). SR-019 (option A) from `/solution_designer` during implementation.
- Requirements doc: `<ticket>/requirements-doc.md`
- Investigation notes: `<ticket>/investigation-notes.md`
- Solution revision record: `<ticket>/solution-revision-record.md` (SR-001…SR-019)
- Design spec: `<ticket>/design-spec.md`
- Supplemental task artifacts: `<ticket>/shared-folders-flow.md` (SR-016); the Product Team's UI/UX spec and mock
  (`autobyteus-web-design`, `tickets/done/shared-folders-808/ui-ux-spec.md`, branch `design/shared-folders-808` at
  `0ef290c6`); `<ticket>/product-design-brief.md`; `<ticket>/linux-handoff-note.md`.
- Design review report: `<ticket>/design-review-report.md`
- Architecture review revision record: `<ticket>/architecture-review-revision-record.md` (ARCH-REV-001, ARCH-REV-002)
- Triggering rework report: N/A (initial round).

## Current Implementation Summary

- Implementation cycle: `Initial`
- Implementation revision record: `<ticket>/implementation-revision-record.md`
- Current implementation revision ID: `IR-001`
- Related solution revision IDs: SR-001…SR-019
- Related architecture-review revision IDs: ARCH-REV-001, ARCH-REV-002
- Related code-review revision IDs: N/A
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Triggering finding IDs: N/A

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
the image file for the stamp. **`index.mjs` is 570 effective lines, over the 500 guardrail under SR-019 (bound 580);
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
- Open point, UIS-006 (the computer window's empty Agents view): not built; the file mapping names no file for it, and
  the computer's window shows its AutoByteus's existing Agents page. For the Solution Designer to decide.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Larger Requirement`
- Reviewed root-cause classification: `Boundary Or Ownership Issue` and `Missing Invariant`
- Reviewed refactor decision: `Refactor Needed Now`
- Implementation matched the reviewed assessment: `Yes` — records moved out of the VM's reach
  (`computer-lists/`), `SharedFolders` is the folders' one owner, the sweeps take an explicit keep list, the manager's
  pure parts moved out (`computer-container-spec.ts`, `computer-views.ts`) and its work split by owner kind
  (`computer-temporary.ts`, `computer-kept.ts`) behind the one queue.
- If challenged, routed as `Design Impact`: `N/A`
- Evidence / notes: `computer-manager.ts` is 429 effective lines (494 before).

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`. Removed: `SHARED_FOLDER_ROOTS`, `withinSharedRoots`,
  `engineHostFolders`, `resolveSharedFolders`, `resolveGivenFolder` (now `checkShareable`), `listForRun`, the
  `?runId` route form, `COMPUTER_LIMITS.maxComputers`, `createdByRunId`, web `useRunComputers`, `fetchRunComputers`,
  `RunComputer`, the `ComputersPanel.starting` text; the package's all-pins `isSetUp` and VM-recreating update. The old
  names remain only in sealed migrations and their tests, and in the records reader's test that an old-shape record is
  dropped.
- Dead code in the touched files and modules removed: `Yes`
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight: `Yes` (owner union; `ComputerListItem` vs `UsableComputer` vs `ComputerSummary`, one
  per consumer)
- Canonical shared design guidance was reapplied: `Yes`
- Deviations from a design principle decided during implementation: SR-019 (decided by the Solution Designer):
  `computer-engine/server/index.mjs` 570 effective lines, bound 580; splitting is FU-808-04.
- Changed source implementation files stayed within size guardrails: `Yes`, except the SR-019 file. Largest others:
  `electronApplication.ts` 497 (484 before, +13 for `open-folder`), `computer-manager.ts` 429, `NodeRow.vue` 428,
  `build-studio-server.ts` 427, `computer-kept.ts` 378.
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

- `autobyteus-workspace-superrepo`: the commit that carries this handoff, on `ee0cab68fd` (the base `507a322ab2` plus
  the Solution Designer's SR-019 docs).
- `autobyteus-extensions`: `a0eb4a5` on `ac4ed3d`.
- `autobyteus-skills`: `c30007e` on `9473526`.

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

Each log's header gives its load at the start (36 to 88). The founder said not to wait for the load; checks ran one
heavy run at a time with capped workers. The changes after a check that the later rows cover: the src fixes
(IMP-04, IMP-05), the web spec and `ComputersPanel.vue` edits (IMP-14, IMP-19, IMP-20).

- Base merged this round: `No`
- Not run, and why: the live suites under `autobyteus-server-ts/tests/e2e/computers/` and
  `tests/e2e/applications/application-computers-live.e2e.test.ts` (they need a real Computer Engine; updated to the
  one list and typechecked in IMP-04); the web probe `autobyteus-web/tests/e2e/computers-panel-probe.mjs` (updated to
  the one list and the stopped tile, `node --check` only); the final Mac run (the founder's word). These belong to
  API/E2E. The skills repo's change is the `SKILL.md` text only; no check exists for it.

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

- The live suites under `autobyteus-server-ts/tests/e2e/computers/` against an isolated node and the real Computer
  Engine, and the final Mac run (the release gate: AC-001, AC-004, AC-026), only with the founder's word.
- The Linux build's C-2 `mountPoint` (autobyteus-27, `linux-handoff-note.md`).
