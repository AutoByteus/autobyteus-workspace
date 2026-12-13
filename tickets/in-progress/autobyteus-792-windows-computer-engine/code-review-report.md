# Code Review Report — autobyteus-792 Part B (Windows: AutoByteus in its own WSL Linux)

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` Part B (UC-B1…UC-B12, REQ-B1…REQ-B14, AC-B1…AC-B15, Scope Guardrail, DEC-001…DEC-021)
- Investigation Notes Reviewed As Context: `investigation-notes.md` (W-*, P-* facts cited by the design; read where the design cites them)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (through SR-019)
- Design Spec Reviewed As Context: `design-spec.md` Part B, B.1–B.15
- Supplemental Task Artifacts Reviewed As Context: `implementation-coverage-investigation.md`, `evidence/IMP-60-final-cycles.log`, `follow-ups.md`
- Relevant Solution Revision IDs: SR-011…SR-019
- Design Review Report Reviewed As Context: `design-review-report.md` (ARCH-REV-006, Pass)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-001…ARCH-REV-006
- Implementation Handoff Reviewed As Context: `implementation-handoff.md` at `b84306d694`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-005
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-001`
- Current Review Round: 1
- Review Scope: `Full Review`
- Review Scope Evidence (round >1): N/A
- Trigger: IR-005, "ready for independent source review, Large / High confirmed"
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Reviewed commit: source through `58b215dd36` (branch `codex/autobyteus-792-windows-computer-engine`, HEAD `b84306d694`), against the integrated base `origin/personal` `0c5c22e231` (merge-base `0c5c22e231`). `git diff 0c5c22e231 58b215dd36 -- ':!tickets'`: 143 files, +4227/−1302. Read with `git show <commit>:<path>`.

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none. The design's B.3 classification holds: a new security boundary (REQ-B3), a new published release artifact, the desktop's node lifecycle on Windows, and changes across desktop, web, server, image, installer, release and devkit.

## Review Scope

- Changed implementation and behavior reviewed:
  - the Windows first start, DS-B1/DS-B8: `electron/windows/{windowsSetup,wslArchive,wslHost,windowsPaths}.ts`, `launch-profile/windowsDistribution.ts`, `application/startWindowsNode.ts`, `components/windowsSetup/*`, `stores/windowsSetupStore.ts`;
  - each opening, stop, restart and update, DS-B2/B4/B5/B9/B12: `server/{windowsServerManager,baseServerManager,nativeServerManager,serverStatusManager,serverManagerFactory}.ts`, `electronApplication.ts`, `serverStore.ts`, `ServerLoading.vue`;
  - the WSL layer: `docker/wsl/{autobyteus-wsl-start,wsl.conf,supervisord-wsl.conf,Dockerfile.wsl,check-archive.sh}`;
  - the starter's credential and release handoff (IR4-F1, IR4-F3): `docker/starter/{starter,node-starter,server-supervisor}.mjs`;
  - Windows shared folders, DS-B3 / C-W2 / C-W3: `windowsSharedFolders.ts`, `windowsIpc.ts`, `stores/{windowsSharedFoldersStore,sharedFoldersStore}.ts`, `utils/windowsOperation.ts`;
  - the window's same-computer features, UC-B10: `windowNodeContextStore.ts` and its consumers (file reads, previews, drops, folder pickers, Reset);
  - the screen and network, DS-B11/DS-B12: core `node-desktop-availability.ts`, `desktop-stream.ts`, `node-network-service.ts`; the web's `phoneConnectionWays.ts`, `phoneAccessStore.ts`, `privateNetworkNodesStore.ts`, `WslNetworkSetupCard.vue`, `ComputersPanel.vue`;
  - the archive, installer and release: `build-wsl-archive.sh`, `uninstall.nsh`, `build.ts`, `release-desktop.yml`, `prepare-server-dispatch.mjs`, the removed `prepare-server.mjs` and `npm-before`;
  - the devkit: `autobyteus-installation.ts`;
  - the documents: `DESIGN.md`, `RELEASE.md`.
- Files / areas reviewed: all of the above, plus the test files changed alongside them, proportionately.
- Explicit exclusions:
  - Part A/A2, already reviewed and merged;
  - the localization message bodies, reviewed only for the keys used;
  - the real-PC acceptance criteria (AC-B1…B15), which belong to API/E2E.

## Use Cases And Behavior Basis

- Approved requirements basis understood: Part B as approved at SR-005/SR-008/SR-010, with SR-011…SR-019 decisions (DEC-014…DEC-021).
- Design spec's use cases and production paths verified against the implementation: yes, DS-B1…DS-B12, traced in the code below.
- Design review report and round confirmed: ARCH-REV-006 Pass (SR-016).
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior, if any: none.
- Remaining material ambiguity, if any: none.

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Evidence |
| --- | --- | --- | --- |
| UC-B1, UC-B2, UC-B8 | Confirmed | The app's start runs `electronApplication.ts:455` → `startWindowsNode` → `WindowsSetup.ensureSetUp`. `check()` (`windowsSetup.ts:89-119`) runs the checks, then `describe`, `setupDrives` (the drive rule at l.25-31) and `wsl --status`. `proceed()` (l.151-191) runs the elevated `wsl --install` with RunOnce, the fetch and join, the C: guards (l.164, l.178), then the import. `act` (l.137-149) answers `restartNow` only while a restart is pending. The engine install (DS-B10) is `useFirstStartEngineInstall.ts` (once, through `takeFirstInstall`), called from `ExtensionsManager.vue`. | — |
| UC-B3 | Confirmed | `WindowsServerManager`: `prepareStart` (l.57-62) is the start rule; `launchServerProcess` (l.64-89) holds the process and writes the credential to stdin; `afterHealth` (l.91-122) runs DS-B4; `stopDistribution` (l.150-166) runs DS-B5 (`--stop`, exit 0 expected, else `--terminate`). Restart of a failed start: `windowsIpc.ts:106-109` → `startWindowsNode(…, retry)`. | — |
| UC-B4, UC-B5 | Confirmed, but REQ-B3 is broken by CR-1 | DS-B3's order is in `windowsSharedFoldersStore.ts:102-168`: Add mounts, then core, then the record; to read-only, the record narrows first; to read-write, the record widens last; Remove takes the record first, then core, then unmounts. The load check is `reconcile` (l.44-55). The desktop's single steps are in `windowsSharedFolders.ts`, with the picked/removed authorization at l.121-124. The start script's mounts are at `autobyteus-wsl-start:59-86, 127-133`. | CR-1: a program of the node's user can redirect root's AutoByteus-Shared mount |
| UC-B6 | Confirmed (passing through) | Core's computer path is unchanged. `check-archive.sh` asserts `runsInContainer()` false and that the engine is offered for `linux-x64` with contract version 4. | — |
| UC-B7 | Confirmed | `uninstall.nsh`: interactive only, not for an update; it matches `DistributionName` and `BasePath`, then runs `wsl --unregister`, removes only the empty folders, and deletes C-W2. | — |
| UC-B9 | Confirmed | The Mac and Linux managers extend `NativeServerManager` (the same code moved from the base). `extraResources` server is for mac and linux only (`build.ts`). The devkit is unchanged off win32. `ready` is now emitted after `afterHealth` (a no-op off Windows). | — |
| UC-B10 | Confirmed | Consumers switched to `sharesThisComputersFiles` (`fileExplorerContentActions.ts`, `useEventMonitorFilePreview.ts`, `useComposerFilePathDrop.ts`, `UserMessage.vue`, `ContextFilePathInputArea.vue`). `pickFolderPath` returns `{ refused: 'NOT_SHARED' }`. `show-folder-dialog` maps shared folders for the embedded window only (`windowsIpc.ts:51-68`). `reset-server-data` refuses `NOT_ON_WINDOWS`. | — |
| UC-B11 | Confirmed | `resolveNodeDesktop` returns `{ path }` when `AUTOBYTEUS_NODE_DESKTOP_SOCKET` is set; `DesktopStream` calls `net.connect(target)`. Xvnc runs with `-rfbport -1 -rfbunixpath` (Dockerfile.wsl, checked by `check-archive.sh`). The tile title is "Your AutoByteus" in the own window only (`ComputersPanel.vue`). | — |
| UC-B12 | Confirmed | `autobyteus-wsl-start:135-158` sets the mode from `wslinfo`. `node-network-service.ts` reports `nat` with no addresses. `phoneConnectionWays.ts` gives readiness and Allow for `mirroredEmbedded`. `restartWsl` runs stop → `--shutdown` → start (`windowsServerManager.ts:130-146`). `info()` compares `.wslconfig` with the VM's start. `this-computer:addresses` (`windowsIpc.ts:25-33`) is used by `phoneAccessStore`. | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related Use-Case / Contract IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Supported Entry Surface / Event | Scenario Shape | Forward Production Path / Lifecycle | Expected Outcome / Consequence | Independent Evidence | Scenario Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-B1…B3, UC-B5 | User | Windows user | Set up, open, restart, update Your AutoByteus | first-start screen, app open, Restart, app update | Normal | DS-B1 → DS-B2 → DS-B4 / DS-B5 | Your AutoByteus runs at the app's version | requirements UC-B1/B3/B5 | Supported Normal Scenario | Use |
| S-2 | REQ-B3, AC-B3, AR-019 | Contract | a program running as the node's user `vncuser` (an agent's command, or one it started) | The wall: the node's user cannot mount a drive or reach Windows outside the listed folders. The design treats such a program as able to plant links before a same-session restart (AR-019, B.13 "with a link planted … root writes no file through it") | a Restart of Your AutoByteus (row menu, "isn't responding", an update), during which the Linux keeps running (DS-B5, P-23) | Explicit Edge | DS-B5 stops the starter and supervisord only → DS-B2's root start script mounts the shares, then runs supervisord | Root acts only on what C-W2 and the fixed files say | REQ-B3, DEC-014, AR-019 | Supported Explicit Edge Scenario (security contract) | Use |
| S-3 | UC-B4/B5, DS-B3 | User | Windows user | Add, change or remove a shared folder | Shared folders list | Normal | `windowsSharedFoldersStore` → C-W5 → `WindowsSharedFolders` → `autobyteus-wsl-start --share/--unshare` | C-W2 never wider than core's list | DS-B3 | Supported Normal Scenario | Use |
| S-4 | REQ-B11, B.11 | Contract | a developer on Windows | Run the devkit | `autobyteus-app` CLI | Normal | `resolveAutoByteusInstallation` | The REQ-B11 refusal, or a built server folder | REQ-B11 | Supported Normal Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Independent Trigger | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-1 | Root mounts AutoByteus-Shared at a path whose parent the node's user controls, after checking it by path | S-2 | A Restart while a program of `vncuser` started earlier is still running | `share()` checks `realpath` (l.79), detaches (l.80), runs `install -d` (l.81), then mounts by path (l.82). `/home/vncuser` is the user's own home (l.7, l.147), so the program can swap the folder for a link in between. Root then mounts the user-writable Windows folder over a root path such as `/usr/local/bin`, and runs `/usr/local/bin/supervisord` as root at l.148 | `autobyteus-wsl-start:7, 75-86, 127-133, 147-148` | Promote | This ticket | → CR-1 |
| C-2 | The same race on `mount --bind "$packages" "$packages"` (l.125); `/home/autobyteus` is `vncuser`'s (`Dockerfile.wsl:11`) | S-2 | — | The bind runs only when `server-packages` is not yet a mountpoint, which is the first start after the Linux stopped. At that point no `vncuser` program is alive, and a static link fails the check at l.122 | `autobyteus-wsl-start:121-125` | Reject (Not Reachable) | — | — |
| C-3 | The devkit's Windows lookup is unreachable after the win32 refusal | S-4 | — | `resolveAutoByteusInstallation` throws at l.207 on win32 before `standardAutoByteusInstallLocations`. That function's win32 branch (l.171-175) is called only by its own test (`tests/autobyteus-installation.test.mjs:171-177`). `WINDOWS_EXECUTABLE_NAME` (l.25, l.116) serves only a Windows install folder, which win32 now refuses before `fromFolder`. The texts at l.8 and l.124 still offer "the Windows install folder" | `autobyteus-installation.ts:8, 25, 116, 124, 171-175, 207`; the package exports none of them (`src/index.ts`) | Promote | This ticket | → CR-2 |
| C-4 | `WindowsIpc` builds the Windows owners itself, and its imports go beyond B.10's planned graph | B.10 (AR-008), Principle 13 | — | The IPC module constructs `WslHost`, `WindowsSharedFolders` (from `app` paths and `process.env.LOCALAPPDATA!`), `WindowsSetup` and `WslArchive` (`windowsIpc.ts:76-84`). The composition passes this IPC object to the server manager as its `WindowsServices` (`electronApplication.ts:87, 95`). Unplanned edges: windowsIpc → wslHost, wslArchive, launch-profile/windowsDistribution (l.12-15). No test builds `WindowsIpc` or `registerFolderDialogs` (no spec references them) | `windowsIpc.ts:12-15, 76-84, 86-125`; `electronApplication.ts:87, 95`; design-spec B.10 (l.619, 625); IMP-60 l.50-54 | Promote | This ticket | → CR-3 |
| C-5 | `WindowsFolderRefusal.vue`, the folder picker's refusal line, lives in `components/windowsSetup/` | B.12 item 4, Principle 15 | — | Its five importers are pickers (applications, workspace root, chat, integrations, skills), not setup screens. That placement pulls them into the setup folder's group (IMP-60 l.42-45, 56-58) | the import lines listed in CR-4 | Promote | This ticket | → CR-4 |
| C-6 | `autobyteus-wsl-start --share …` is both the held start and the short mount; the script picks the mode from the value of the fourth argument | C-W5 / DS-B2 / DS-B3, Principle 12 | — | l.98-103 exit as a short call unless `$4` is the AutoByteus-Shared path. The held start is a start only because `shareArguments()` puts AutoByteus-Shared first (`windowsSharedFolders.ts:109-118`); neither file states this | `autobyteus-wsl-start:88-105`; `windowsSharedFolders.ts:109-118` | Promote | This ticket | → CR-5 |
| C-7 | A failed load check leaves `grants` empty for the window's life, and Remove then takes the core-only path (`windowsSharedFoldersStore.ts:57-61, 158`) | S-3 | It needs the panel's first load to happen while another WSL operation holds the `autobyteus-wsl` lock | The panel needs the node's extension list, which is not available during a restart. A Docker window's restart releases the lock as its IPC reply returns, before the main window remounts and reloads | `windowsOperation.ts`; `app.vue` (layout gating); `windowsSharedFoldersStore.ts:57-61` | Reject (contrived timing) | — | — |
| C-8 | `stop_desktop` and `stop_node` accept only pids ≥ 10 (`^[1-9][0-9]+$`) | S-1 | — | The starter and supervisord run under WSL's relay processes, with pids above 9. A skip would still end in `wsl --terminate` | `autobyteus-wsl-start:15, 28`; `windowsServerManager.ts:157-161` | Reject | — | — |
| C-9 | The desktop's `changing`/`busy()` guard and the renderer's `navigator.locks` guard look like one policy kept twice | S-3 | — | They guard different spans: one desktop step, and the renderer's whole multi-step change. Every restart comes from a renderer that holds the lock. There is no named problem | `windowsIpc.ts:86-94`; `windowsOperation.ts` | Reject | — | — |
| C-10 | `afterHealth`'s update poll has no deadline | S-1 | — | The starter's update has its own limits. Stop aborts the poll through the signal | `windowsServerManager.ts:111-120` | Reject (no evidence of a hang) | — | — |
| C-11 | The uninstaller compares `BasePath` without dropping a trailing `\` (the app drops it) | UC-B7 | — | The app imports with `<dir>` and no trailing separator (`windowsSetup.ts:180`, `wslHost.ts:81`). A mismatch would only keep the data (the safe direction). AC-B10's real-PC uninstall checks it | `uninstall.nsh`; `wslHost.ts:71` | Reject (covered by AC-B10) | — | — |
| C-12 | Mac/Linux base-manager change: `ready` after `afterHealth`; a non-zero exit during a requested stop no longer emits `error` | UC-B9 | — | The order is equivalent while `afterHealth` is a no-op. Not reporting an exit the desktop asked for is the intended stop. The manager suites pass (IMP-25/26/40) | `baseServerManager.ts` diff | Reject | — | — |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness of each use case's changed path | 1 | Fail | All UCs trace as designed (table above), except REQ-B3's wall at a same-session restart (CR-1) | CR-1 |
| Implementation matches approved behavior-defining supplemental artifacts | 1 | Pass | B.12 texts and screens; C-W5 messages; the setup failure codes | — |
| Data contract followed | 2 | Pass | C-W1 is parsed strictly (`wslArchive.ts:23-34`): version, format, part names, sizes, sum, per-part and joined SHA-256. C-W2 is `{ folders: [{ windowsPath, writable }] }`, validated on read, written by temp file and rename. C-W3 round-trips are checked (`windowsPaths.ts:24-30`). The C-W5 types are in `shared/windows.ts`. `NodeNetwork.wslNetworking` is added in core and the web | — |
| Persisted-data transition decision followed | 2 | Pass | C-W2 is new with no migration; native Windows data is untouched (`reset-server-data` refuses; `AppDataService` moved to `NativeServerManager`) | — |
| Reusable owned structures | 2 | Pass | The C-W5 types have one owner (`shared/windows.ts`), imported by preload, desktop and renderer | — |
| Shared-structure tightness | 2 | Pass | `WindowsSetupState` and `MountedFolder` carry only fields with readers | — |
| Data-flow spine preserved | 3 | Pass | DS-B1 ends at import, and the composition then starts the node (`startWindowsNode.ts`). DS-B2/B5 are in `WindowsServerManager`. DS-B3's order is in the renderer store. DS-B4 is in `afterHealth`. DS-B10 runs once from the card | — |
| Off-spine concern clarity | 3 | Pass | `WslHost` is mechanism only; the network mode is read inside the Linux | — |
| Task design health assessment | 4 | Pass | B.2/B.3 preserved | — |
| Ownership boundary preservation | 4 | Pass | C-W2 is written only by `WindowsSharedFolders` (`record`); the order is in `windowsSharedFoldersStore`; the window facts are in `windowNodeContextStore`; the node's version comes from the starter (`AUTOBYTEUS_RELEASE_VERSION` from the package it runs, `server-supervisor.mjs`) | — |
| Existing capability reuse | 4 | Pass | Core's shared-folders API, `nodeUpdateClient` (C1), the node-desktop rule and the Phone ways are extended, not copied | — |
| Repeated coordination ownership | 4 | Pass | C-9 rejected | — |
| No unjustified duplication | 4 | Pass | `node-starter.mjs` is the old `starter.mjs` moved, with one parameter added (diff checked) | — |
| Empty indirection | 4 | Pass | `startWindowsNode` sequences setup → start → state; it is not a forwarder | — |
| Authoritative Boundary Rule | 4 | Pass | No caller reaches both a boundary and its internal | — |
| Dependency graph check | 5 | Fail | IMP-60 (`pnpm check:module-cycles --ticket` and integrated): no new reciprocal pairs. Disposition of its review flags: the `components/windowsSetup` edges are CR-4. In the `electron/windows` group, `application → windows`, `server → windows` (type) and `windows → launch-profile / electron (logger, nodeRegistryTypes)` follow the B.10 directions and add no two-way ownership. The forbidden `electron/windows → electron/server` edge is absent. The edges windowsIpc → wslHost / wslArchive / windowsDistribution are not in B.10 (CR-3) | CR-3 |
| Visible dependencies | 5 | Fail | Folded into CR-3: the Windows owners are built inside `WindowsIpc`, not at the composition root | CR-3 |
| Interface / command boundary clarity | 6 | Fail | CR-5 | CR-5 |
| Separation of concerns and file responsibility | 7 | Pass | Each new file has one owner (B.9); no changed file over 500 | — |
| File placement | 7 | Fail (Low) | CR-4 | CR-4 |
| Flat-vs-over-split layout | 7 | Pass | `electron/windows/` as designed | — |
| Naming quality | 8 | Pass | "Your AutoByteus", `sharesThisComputersFiles`, `isWindowsOwnWindow` are used with one meaning | — |
| Patch-on-patch complexity | 9 | Pass | — | — |
| Test scenarios and assertions | 11 | Pass | Scripted `wsl.exe` and start-script tests; DS-B3 failure orders (`windowsSharedFoldersStore.spec.ts`); the starter credential and release tests. CR-1 and CR-3 each name the test they need | — |
| Fixtures and helpers | 11 | Pass | `windowsOperationFixture.ts` is shared | — |
| No stale tests | 11 | Pass | `npm-before.spec.ts` removed with its code | — |
| API/E2E readiness | 11 | Pass after CR-1 | The real-PC ACs depend on REQ-B3 holding | — |

## Source File Size And Structure Audit (If Applicable)

| Source File | Before | After | `>500` | `>220` Delta | SoC / Ownership | Placement | Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `electron/windows/windowsSetup.ts` | new | 176 | Pass | No | Pass | Pass | — | — |
| `electron/windows/windowsSharedFolders.ts` | new | 145 | Pass | No | Pass | Pass | — | — |
| `electron/windows/windowsIpc.ts` | new | 116 | Pass | No | see CR-3 | Pass | — | CR-3 |
| `electron/windows/{wslArchive,wslHost,windowsPaths}.ts` | new | 96 / 71 / 31 | Pass | No | Pass | Pass | — | — |
| `electron/server/windowsServerManager.ts` | 63 | 154 | Pass | No | Pass | Pass | — | — |
| `electron/server/{baseServerManager,nativeServerManager}.ts` | 458 / new | 418 / 65 | Pass | No | Pass | Pass | — | — |
| `electron/application/electronApplication.ts` | 497 | 495 | Pass | No | Pass | Pass | — | — |
| `stores/windowsSharedFoldersStore.ts`, `sharedFoldersStore.ts`, `phoneAccessStore.ts` | new / 154 / 485 | 154 / 180 / 491 | Pass | No | Pass | Pass | — | — |
| `components/windowsSetup/WindowsFirstStartView.vue` | new | 152 | Pass | No | Pass | Pass | — | — |
| `docker/wsl/autobyteus-wsl-start` | new | 149 | Pass | No | Pass | Pass | — | CR-1, CR-5 |
| `docker/starter/{node-starter,starter}.mjs` | new / 133 | 132 / 12 | Pass | No (a move) | Pass | Pass | — | — |
| `scripts/prepare-server.mjs` (removed) | 593 | — | — | removal | — | — | — | — |

No changed implementation source exceeds 500 non-empty lines (checked over all changed sources; the largest is `electronApplication.ts` at 495, already near it at 497).

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | The Windows native start, IPC stop, `taskkill`, `getServerRoot`, `prepare-server.mjs` and `npm-before` are removed |
| No legacy old-behavior retention in changed scope | Pass | — |
| Dead code removed in the touched files and modules | Fail | CR-2 (devkit) |

## Dead / Obsolete / Legacy Items Requiring Removal (Mandatory If Any Exist)

| Item / Path | Type | Evidence | Why It Must Be Removed | Required Action |
| --- | --- | --- | --- | --- |
| `autobyteus-application-devkit/src/engine/autobyteus-installation.ts:171-175` (the win32 branch of `standardAutoByteusInstallLocations`) and its test `tests/autobyteus-installation.test.mjs:171-177` | DeadCode / UnusedTest | `resolveAutoByteusInstallation` throws at l.207 on win32 before calling it; it is not exported from the package (`src/index.ts`) | Nothing in the product reaches it; only its test does | Remove it with its test |
| same file, l.25 and l.116 (`WINDOWS_EXECUTABLE_NAME` in `fromFolder`), and the texts at l.8 and l.124 that offer "the Windows install folder" | DormantPath / stale text | win32 is refused in `classifyLocation` before `fromFolder`; off win32 a Windows install folder is not a supported location | The path is unreachable, and the text names an installation the devkit now refuses | Remove the Windows executable from the loop and the Windows install folder from both texts |

## Docs-Impact Verdict

- Docs impact: `Yes`
- Why: a new Windows architecture (the app as the window to Your AutoByteus in WSL), a new release asset (C-W1), the node desktop on a Unix socket, `NodeNetwork.wslNetworking`, and the devkit's Windows refusal.
- Files or areas likely affected:
  - `RELEASE.md` and `DESIGN.md` rule 9 are already updated;
  - delivery's docs sync: the server docs for the node desktop and the remote-access network report, the desktop/Electron docs for the Windows start and stop, and the devkit's README for the Windows refusal.

## Additional Material Premise Validation (When Required)

### Upstream Design-Review Material-Premise Decisions

| Premise ID | Current Status | Changed Evidence / Reason |
| --- | --- | --- |
| AR-019 (a `vncuser` program can plant links that root's start-script actions must not follow) | Confirmed, and it applies to a path the design did not list | The design guarded `starter.pid` and the `/mnt/[a-z]` folders. The AutoByteus-Shared mount point sits in `vncuser`'s own home, so the same premise applies to it (CR-1) |

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 7 | CR-1 (High) |
| 2 | `Data Contract And Data-Model Tightness` | 10 | — |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | — |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | — |
| 5 | `Dependency Graph And Direction` | 8 | CR-3 (Medium) |
| 6 | `API / Interface / Query / Command Clarity` | 8 | CR-5 (Medium) |
| 7 | `Separation Of Concerns And File Placement` | 9.5 | CR-4 (Low) |
| 8 | `Naming Quality And Local Readability` | 10 | — |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | — |
| 10 | `Cleanup Completeness` | 8 | CR-2 (Medium) |
| 11 | `Tests And API/E2E Readiness` | 10 | — |

- Overall: **9.1 / 10**. Fail: categories 1, 5, 6 and 10 are below the 9.2 bar.

## Findings

### CR-1 — High — category 1 — a program of the node's user can redirect root's AutoByteus-Shared mount (REQ-B3, AC-B3; S-2, C-1)

**The problem.** At each start, the root start script mounts the user-writable Windows folder `%USERPROFILE%\AutoByteus-Shared` at `/home/vncuser/AutoByteus-Shared` by path:
- `autobyteus-wsl-start:7` sets the path;
- `share()` checks it at l.79 (`realpath -m`), detaches it at l.80, runs `install -d -o root -m 0755` at l.81 and mounts it at l.82 with `mount -t drvfs "$win" "$dest" -o rw,uid=1000,gid=1000`;
- the shares are mounted at l.127-133.

Its parent, `/home/vncuser`, is the node user's own home: the desktop and the node run with `HOME=/home/vncuser` (l.147). So a `vncuser` program can rename the mount point and put a link in its place after the check. `install -d` and `mount` both follow a link.

**The path.**
1. The program is still alive at a same-session restart. DS-B5 stops only the starter and supervisord, and the Linux keeps running through a Restart (P-23).
2. It swaps the mount point for a link to a root path, for example `/usr/local/bin`.
3. Root mounts the Windows AutoByteus-Shared folder there, writable by uid 1000.
4. At l.148 root runs `/usr/local/bin/supervisord`, a file the program put in the shared folder beforehand.

The program now runs as root, and root in this Linux can mount every Windows drive (W-05). That breaks the wall REQ-B3 and AC-B3 define.

The design's own premise covers this kind of attacker: AR-019 and B.13 have root write no file through a link a `vncuser` program planted before a same-session restart. The AutoByteus-Shared mount point is the one target of root's start actions whose parent `vncuser` can write. The `/mnt/[a-z]` folders are root's, 0755.

**Required action (Local Fix).**
- Root must mount AutoByteus-Shared onto a directory that a `vncuser` program cannot redirect between the check and the mount. One way is to make or open the mount point as root and verify that the opened directory is the expected path and root's, not a link. Then mount through that open descriptor (`/proc/self/fd/<n>`, with `mount --no-canonicalize` so the path is not resolved again).
- `install -d` must not follow a link either.
- Add a start-script test in which the AutoByteus-Shared path becomes a link at the moment of the mount (the scripted `mount` can swap it). The test shows that nothing is mounted through the link and that the start fails or reports the share failed.

**Why this is proportionate.** It is the ticket's central security boundary, and the fix stays inside the script.

**Not part of this finding.** The `server-packages` bind (l.125) is the same kind of action, but it runs only at the first start after the Linux stopped, when no `vncuser` program is alive (C-2, rejected).

### CR-2 — Medium — category 10 — devkit code that the win32 refusal made unreachable (REQ-B11, B.11; C-3)

**The problem.** In `autobyteus-application-devkit/src/engine/autobyteus-installation.ts`, `resolveAutoByteusInstallation` now throws the REQ-B11 refusal at l.207 on win32. It does so before `standardAutoByteusInstallLocations`, whose win32 branch (l.171-175) is now reached only by its own test (`tests/autobyteus-installation.test.mjs:171-177`). `classifyLocation` refuses an installed Windows app on win32 before `fromFolder`. So `WINDOWS_EXECUTABLE_NAME` (l.25, used at l.116) no longer serves a supported location. The texts at l.8 and l.124 still offer "the Windows install folder". The package's entry does not export these, so nothing outside the repository reaches them.

B.11 says "Nothing else becomes dead"; these did.

**Required action (Local Fix).**
- Remove the win32 branch and its test.
- Remove the Windows executable from `fromFolder`'s loop.
- Drop "the Windows install folder" from both texts.

**Why this is proportionate.** It is dead code in a touched file (Principle 17), a few lines.

### CR-3 — Medium — category 5 — `WindowsIpc` builds the Windows owners, off the planned graph (B.10 / AR-008, Principle 13; C-4)

**The problem.** B.10 plans the composition (`electronApplication`) → `windows/windowsSetup`, `windows/windowsSharedFolders`, `windows/windowsIpc`, and `windowsIpc` → `windowsSetup`, `windowsSharedFolders`, `windowsPaths`. The code moves that construction into the IPC module instead:
- `windowsIpc.ts:76-84` builds `WslHost`, `WindowsSharedFolders` (from `app.getPath` and `process.env.LOCALAPPDATA!`), `WindowsSetup` and `WslArchive(app.getVersion())`;
- `windowsIpc.ts:12-15` holds the unplanned edges windowsIpc → `wslHost`, `wslArchive`, `launch-profile/windowsDistribution`;
- the composition creates only `new WindowsIpc(...)` (`electronApplication.ts:87`) and hands that IPC object to the server manager as its `WindowsServices` (l.95).

IMP-60 shows these edges inside the enlarged `electron/windows` group (l.50-54). The handoff does not record a deviation.

**Consequences.**
- The composition root no longer shows which Windows owners exist, what they need, or their order.
- One class mixes IPC handler registration with construction and with the folder-change guard (`busy()`) that the server manager reads.
- Because `WindowsIpc` builds its own collaborators from Electron's `app`, no test can build it with fakes, and none does. Its handlers are untested: the `START_FAILED` Try again routing (l.106-109), the embedded-only guard (l.99), and the Windows `show-folder-dialog` / `open-folder` mapping in `registerFolderDialogs` (l.35-68).

**Required action (Local Fix).** Build `WslHost`, `WindowsSharedFolders`, `WindowsSetup` and `WslArchive` in the composition, as B.10 plans. Pass them to `WindowsIpc` and to the server manager's services. Add a small handler test for the three paths named above.

### CR-4 — Low — category 7 — the picker's refusal component sits in the setup folder (B.12 item 4; C-5)

**The problem.** `components/windowsSetup/WindowsFolderRefusal.vue` is the folder picker's "share it first" line (UC-B10). It is not a first-start screen. Its five importers are pickers:
- `ApplicationInstallDialog.vue:144`;
- `ApplicationWorkspaceRootSelector.vue:86`;
- `ChatWorkspaceMenu.vue:203`;
- `IntegrationImportDialog.vue:98`;
- `SkillSourcesModal.vue:93`.

Its path tells a reader it belongs to setup, and it pulls those features into the setup folder's group (IMP-60 l.42-45, 56-58).

**Required action.** Move it to a folder named for its concern, for example beside the other shared-folder components.

### CR-5 — Medium — category 6 — one entry form for two commands, chosen by an argument's value (C-W5 / DS-B2 / DS-B3; C-6)

**The problem.** `autobyteus-wsl-start --share <ro|rw> <win> <linux>` is the short root mount, and it is also the held start, which reads the launch credential, mounts every share, starts the desktop and becomes the node. The script tells them apart only by whether the fourth argument is the AutoByteus-Shared path (l.98-103; otherwise it mounts one folder and exits).

So the held start is a start only because `WindowsSharedFolders.shareArguments()` happens to put AutoByteus-Shared first (`windowsSharedFolders.ts:109-118`). Neither file states this contract. A reorder of the arguments, for example sorting them, would turn the held start into a short mount that exits 0. The node would then never start, and the window would show `START_FAILED`.

**Required action (Local Fix).** Give the start its own explicit first argument (for example `--start`, followed by the share list) and keep `--share` / `--unshare` / `--stop` as the short calls. Update the start-script tests.

## Follow-ups

- Follow-ups this review added: None. FU-792-07, the same-user `/proc/<pid>/environ` and control-socket residual, is unchanged.

## Classification

- `Local Fix` (implementation-owned) for CR-1…CR-5. Each is bounded to the files named. No requirement or design change is needed: CR-1 keeps the design's mount location and only changes how root mounts there.

## Recommended Recipient

- Implementation engineer (`/implementation_engineer`, the Local Fix rule). After the fixes, the work comes back for source review, then API/E2E.

## Residual Risks

- The real-PC checks (AC-B1…B15) are not yet run. AC-B3 should include a test-owned planted-link check after CR-1.
- UC-B6's computers need autobyteus-800's `linux-x64` engine. Until it is published, the card shows "not available" (DS-B10, step 3).

## Latest Authoritative Result

- Review Decision: **Fail**
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass` (AR-019 confirmed and applied to the AutoByteus-Shared mount point)
- Score: overall 9.1 / 10. Categories below 10:
  - category 1 = 7 (CR-1);
  - category 5 = 8 (CR-3);
  - category 6 = 8 (CR-5);
  - category 7 = 9.5 (CR-4);
  - category 10 = 8 (CR-2).
- Failure Origin: N/A
- Recommended Recipient: `/implementation_engineer`
- Notes:
  - Everything else traces as designed:
    - DS-B3's narrow-first / widen-last order with every undo;
    - the credential on stdin, never in WSLENV or another environment;
    - the starter's release version;
    - the `nat` / `mirrored` panels;
    - the Unix-socket screen;
    - the uninstaller's Keep / Remove;
    - Mac and Linux unchanged.
  - The rejected candidates C-2 and C-7…C-12 are recorded above with their reasons.
