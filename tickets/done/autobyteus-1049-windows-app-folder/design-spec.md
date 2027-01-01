# Design Spec

## Solution And Approval Basis

- Current solution revision ID: SR-004
- Approved requirements: SR-004; the user's decisions are from SR-003, in his own words on 2026-12-31 (requirements, DEC-006)
- Behavior-defining supplements: none
- User approval of the design: `Not required`
- Design status: `Ready`
- Investigation notes: [investigation-notes.md](investigation-notes.md) (IN-, IT- and U- IDs below)
- Authorities read, 2026-12-31: `references/design-principles.md`; the repository's `DESIGN.md`; the Windows section of `autobyteus-web/docs/electron_packaging.md`
- Conflicts or discrepancies: none

## Current-State Read

The app decides where the data goes: `windowsDistribution().directory(letter)` = `X:\AutoByteus`. The installer decides where the program goes, and knows nothing of that rule. Nothing keeps the two apart. When they meet, electron-builder's uninstaller deletes the whole folder, on every update too (IT-1, IT-2; reproduced, IN-1 to IN-3). The rest of the Windows app assumes the fixed folder in three more places: `distribution()`, `refusal()` and the uninstaller's question.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Medium`. One installer script, seven app files, texts, docs and tests, all with existing owners.
- Architectural risk: `High`. It decides whether an old uninstaller runs over the user's data, changes where that data is created, and covers an all-users update with elevation. A mistake can lose data and can only be shown on Windows.
- Escalation trigger: a need to move or open the data, or to change electron-builder's templates.

## Architecture Investigation Evidence

| Evidence | Decision Supported | Remaining Uncertainty |
| --- | --- | --- |
| IT-2: no `UninstallString`, no old uninstaller | Remove the entry before section "install" | none |
| IT-4: a section in `customHeader` runs first | Place of the entry section | none |
| IT-5: the elevated run reads HKLM `InstallLocation` again | Writing `InstallLocation` steers it to `App` | none |
| IT-3, IT-8: shortcuts are kept only when `KeepShortcuts` is set and the new `$appExe` exists | Deleting `KeepShortcuts` makes them anew in every run until an update has finished | none |
| IN-3 to IN-5: Windows holds the disk about 90 s | Nothing touches the disk or its folder | none |
| Released layouts: data only ever at `X:\AutoByteus` | One test decides which copies are in danger | none |

## Intended Change

The program gets its own folder `App`. Program and data then can't share a folder, so electron-builder's own uninstaller is safe as it is, in this and every later version. For a copy already in `X:\AutoByteus`, the new installer acts as if it were installed for the first time: it takes away the old copy's uninstall entry, so that the old uninstaller can't run, and installs into `App`. Nothing is moved. The data is found through Windows' registration, as at every start.

## Change Scope (Mandatory)

- In scope: UC-001 to UC-007, UC-010, UC-012; the installer script, the Windows data folder rule and its readers, setup's drive preference, texts, docs.
- Derived consumers: `WindowsDrive` gains `folder`, read by `WindowsFirstStartView.vue` only. `distribution()` gains `folder`, read by sharing only; `WindowsServerManager.info` keeps sending `drive` and `diskBytes`.
- Deliberately left alone: electron-builder's templates; `customInstallMode`; `WslArchive` and the download; the import; `windows-shared-folders.json`; the "GB on D:" text in Computers; copies outside `X:\AutoByteus` on an update.
- Follow-ups: FU-1049-01 in [follow-ups.md](follow-ups.md).

## Terminology

| Word | Meaning |
| --- | --- |
| Install folder | The folder the person chose, ending in or containing `AutoByteus`, e.g. `D:\AutoByteus` |
| Program folder | `<install folder>\App`: the installer's `$INSTDIR`, and `InstallLocation` in the registry |
| Data folder | The folder that holds `Linux` and `downloads`: the install folder, or `X:\AutoByteus` |
| Old layout | `InstallLocation` is exactly `X:\AutoByteus` (any letter, any case); or exactly `X:\AutoByteus\App` with no `UninstallString` in either uninstall key, which is an update that was interrupted. The old folder is `X:\AutoByteus` in both cases |

These are used in the packaging doc. None is a product word, so `GLOSSARY.md` doesn't change.

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Path | Target Path | Spine IDs |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | Pages -> `$INSTDIR` as chosen | Pages -> folder check sets `<install folder>\App` | DS-001 |
| UC-002, UC-011 | Changed, passing | `check` -> `X:\AutoByteus`, D: before C: | `check` -> install folder's drive first -> `Linux` beside `App` | DS-002 |
| UC-003, UC-004 | Changed | Old uninstaller deletes the folder | Old uninstaller doesn't run -> new install into `App` -> old program files deleted by name | DS-003 |
| UC-005 | Changed | App: same loss. By hand: "uninstall first" | App: DS-003 in the elevated run. By hand: "update from the app" | DS-003, DS-004 |
| UC-006, UC-007 | Changed | `RMDir /r` of the shared folder -> question | `RMDir /r` of `App` -> question for any data folder | DS-005 |
| UC-008 | Passing | Template's own path | Unchanged; the section finds no old layout | DS-003 |
| UC-009 | Passing | `distribution()` | Same, any folder ending in `\Linux` | DS-002 |
| UC-010 | Changed | Fixed pattern | `refusal` with the data folder | DS-006 |
| UC-012 | Changed | Error; retry deletes | Runs again without any risk for the data | DS-003 |
| UC-013 | Passing | `<root>\<name>` | Unchanged | DS-002 |

## Relevant Supplemental Task Artifacts

`evidence/control/`: the reproduction on Windows (script, workflow, logs).

## Task Design Health Assessment (Mandatory)

- Change posture: `Bug Fix` with an approved behavior change
- Current design issue found: `Yes`
- Root cause classification: `Missing Invariant`. Two owners each choose a folder, and nothing guarantees that the folders differ.
- Structural triggers:
  - Several kinds or forms: per-user and all-users copies; update, by hand, silent. Each is traced below.
  - Data contract: `WindowsDrive.folder`, `distribution().folder`.
  - Persisted-data transition: the place of the program; the data stays.
  - Ownership overlap: the fixed folder rule is repeated in `distribution()`, `refusal()` and the uninstaller; two of them go, see the overlap check.
- Deliberate deviations: the words `App` and `Linux` appear in both the installer script and the app. NSIS can't import TypeScript; a unit test reads both and compares them.
- Refactor needed now: `No` beyond this. The owners are right; the invariant was missing.
- Deferrals and residual risk: a person who runs an old uninstaller by hand (REQ-012).

## Data Contract

| Record / Message | Boundary | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- |
| `Software\<app id>` in HKCU or HKLM (existing) | Installer, uninstaller, next installer | `InstallLocation` | The program folder. For new installs it ends in `\App` | Template; the section of DS-003 for an old all-users copy | Template, `customInit`, the section of DS-003 |
| `WindowsDrive` | Main process to window | `folder` (new) | The data folder on that drive, e.g. `D:\AutoByteus` | `WindowsSetup` from `target.directory(letter)` | `WindowsFirstStartView.vue` |
| `WslHost.distribution()` | Inside the main process | `folder` (new) | The folder above the registered `…\Linux` | `WslHost` | `WindowsSharedFolders` |

Examples:

```text
InstallLocation = D:\AutoByteus\App
WindowsDrive    = { letter: 'D', folder: 'D:\\Apps\\AutoByteus', freeBytes: …, fits: true }
                  { letter: 'E', folder: 'E:\\AutoByteus', freeBytes: …, fits: false, reason: 'NOT_ENOUGH_SPACE' }
distribution()  = { drive: 'D', folder: 'D:\\Apps\\AutoByteus', diskBytes: 5368709120 }
```

### Data Contract Validation

| UC ID | Step | Reads | Writes | Served? |
| --- | --- | --- | --- | --- |
| UC-001 | Install | chosen folder | `InstallLocation` = `…\App` | Yes |
| UC-002 | Setup | program's path | `WindowsDrive.folder` | Yes |
| UC-003, UC-005 | Update | `InstallLocation` of each hive | `…\App` | Yes |
| UC-012 | Run again after an interruption | `InstallLocation` | - | Yes, see DS-003 |
| UC-010 | Pick a folder | `distribution().folder` | - | Yes |

Checks against real data: the published installers write and read `InstallLocation` as described (IN-1; `evidence/control`).

## Persisted Data / State Transition Decision

- Subject: the WSL disk and its registration; the program folder's registry entry.
- Decision: `Directly Usable — No Migration` for the data. It stays where it is, and `distribution()` reads its place from Windows' registration. The program folder is replaced at each update anyway; for an old layout it is replaced one level deeper.
- Rationale: moving several GB would add the very risk this ticket removes.

## Data-Flow Spine Inventory

| Spine ID | Scope | Use Case(s) | Attached At | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | UC-001, UC-004 | - | Installer started by hand or silent | Program in `App` | `installer.nsh` | Creates the invariant |
| DS-002 | Primary | UC-002, UC-009, UC-011, UC-013 | - | App starts | Data folder set up or found | `WindowsSetup`; folder rule: `windowsDistribution` | Data beside the program |
| DS-003 | Primary | UC-003, UC-004, UC-005, UC-008, UC-012 | - | Update or installer over an old copy | New program in `App`, data untouched | `installer.nsh` | The error itself |
| DS-004 | Bounded Local | UC-005 | DS-003 at `customInit` | All-users copy, by hand | A message that doesn't lead to data loss | `installer.nsh` | Replaces harmful advice |
| DS-005 | Primary | UC-006, UC-007 | - | Uninstall in Windows | Data kept or removed | `installer.nsh`, `customUnInstall` | - |
| DS-006 | Primary | UC-010 | - | Pick a folder | Shared or refused | `WindowsSharedFolders` | The fixed pattern no longer fits |

**Area:** `installer.nsh`; `windowsDistribution.ts`, `composeWindowsServices.ts`, `windowsSetup.ts`, `wslHost.ts`, `windowsSharedFolders.ts`, `windowsServerManager.ts` (`info`), `shared/windows.ts`, `WindowsFirstStartView.vue`, the texts.

### DS-001: a new install

`Installer -> .onInit (customInit) -> install-mode page (skips itself, reads the folder from the registry again) -> folder page -> abtFolderCheck -> section "install" -> InstallLocation`

`$INSTDIR` is set in two hooks. "Drop `\App`" is one macro: a final `\App` goes when the rest contains `AutoByteus`.

| Run | Hook | `$INSTDIR` |
| --- | --- | --- |
| By hand | `abtFolderCheck`, after the write test passed | `$abtTarget\App`. `$abtTarget` is the choice, `\App` dropped, plus `\AutoByteus` when missing. A refused folder leaves `$INSTDIR` as chosen |
| Silent, not an update | `customInit` | Drop `\App`, add `\AutoByteus` when missing, add `\App` |
| Update, per user | `customInit` | Old layout: `<old folder>\App`, also when the registry already names `App`. Otherwise unchanged |
| Update, all users | - | The template reads it from HKLM after elevation (IT-5); the section of DS-003 has written it |

- `customPageAfterChangeDir` keeps its test and clean-up. Only the assignment and the message change: `… for example D:\Program Files or D:\Apps.`
- For a copy that is already in `App`, the page shows `…\App`, the folder Windows has registered. The result is the same folder again, never `App\App`. `customInstallMode` stays as it is.
- `instFilesPre` finds `AutoByteus` in the path and changes nothing.

### DS-002: where the data goes

`App start -> composeWindowsServices -> WindowsSetup.check -> WslHost.distribution -> (none) target.directory + installDrive -> screen -> download -> import into <data folder>\Linux`

- `windowsDistribution(profile, programFolder)`:
  - `installFolder`: the parent of `programFolder` when that ends in `\App` (any case) on a drive path with a parent folder; otherwise `null`. Always `null` for the e2e profile.
  - `directory(letter)`: the install folder when it is on that drive; otherwise `X:\AutoByteus`. e2e as today.
  - `installDrive`: the install folder's letter or `null`.
- `composeWindowsServices` passes `path.dirname(process.execPath)`.
- `WindowsSetup.preselect`: chosen or resumed; the drive holding an unfinished download; `installDrive`; the first that fits. Each only when it fits. The list's order stays.
- `WindowsDrive.folder` = `directory(letter)`. The "about 10 GB" line and each row of the drive choice show it.
- `distribution()` accepts a base path that ends in `\Linux` and has a parent folder, removes `\\?\`, and returns `{ drive, folder, diskBytes }`. Anything else is an error, as today.

### DS-003: an update, or an installer run over an old copy

`App's updater or person -> new installer -> .onInit -> (all users: elevated run) -> entry section -> section "install": no old uninstaller to run, files into App, registry, shortcuts -> customInstall: old program files deleted -> app starts`

The **entry section** is hidden, defined in `customHeader` for the installer only, and runs before section "install" (IT-4).

1. An all-users copy (`$hasPerMachineInstallation == "1"`) in a run without administrator rights does nothing here; its elevated run does everything. An all-users run handles HKLM, then HKCU, because the template would run both old uninstallers. Every other run handles HKCU.
2. Unless the hive has the old layout (Terminology), do nothing: the template goes on as today. One macro makes this test, for `customInit` too. It ignores case and a final `\`.
3. Old layout: delete `UninstallString` and `QuietUninstallString` from both uninstall keys, and `KeepShortcuts` from the app's own key. When an `UninstallString` is still there, show a message and quit with code 2: the old uninstaller must not run. Remember the old folder.
4. All users only: write `<old folder>\App` as HKLM `InstallLocation`, because the template reads the folder from there (IT-5). In that run, delete the HKCU copy's `InstallLocation`.

The template then finds no `UninstallString`, runs no uninstaller (IT-2) and installs into `App` like a first install. Without `KeepShortcuts` it makes the start-menu and desktop shortcuts anew, also when an interrupted run has already left `App\AutoByteus.exe`. It writes both values back after the files.

**Old program files:** at the end, `customInstall` deletes them from the remembered folder, by name and without checking the result: `AutoByteus.exe`, `Uninstall AutoByteus.exe`, `uninstallerIcon.ico`, the runtime's other files by their exact names, as in the packaged app folder, and the folders `resources` and `locales`. What stays is only wasted space. Nothing else is deleted, so `Linux`, `downloads` and a person's own files are never named.

```text
D:\AutoByteus\
  AutoByteus.exe, resources\, …   deleted at the end
  App\AutoByteus.exe              new
  Linux\ext4.vhdx                 not touched
```

**If it stops halfway:** the old program is still complete until the new one is installed, and still opens. The data isn't involved. The next run still recognises the old layout, also when all users' `InstallLocation` already names `App`, and finishes: new program, new shortcuts, old files deleted. For an all-users copy that next run is the old app's update; an installer run by hand shows the text of DS-004.

Message for step 3: `AutoByteus can't be updated in this folder. Nothing was changed. Restart your PC, then run this installer again.`

### DS-004: an all-users copy, installer run by hand

In `customInit`, where today's refusal is. When HKLM or HKCU has the old layout, only the text differs, because today's advice could delete the data. HKCU counts too: Windows then lists two entries named AutoByteus, and removing the wrong one deletes it.

`AutoByteus is already installed for all users on this PC.` / `Don't uninstall it: that could delete your agents, chats and settings. Open AutoByteus and install the update from there.`

Every other all-users copy keeps today's message, which is safe there. A silent run without `--updated` still quits with code 2.

### DS-005: the uninstaller

`Windows Apps -> uninstaller -> template removes $INSTDIR (App) -> customUnInstall -> kept or removed`

- The template's removal stays. `$INSTDIR` is `…\App`, or a folder that never holds data.
- `customUnInstall`, unless it is part of an update:
  - Accept a `BasePath` that ends in `\Linux`; the data folder is the part before it. The question names it. No stays the default; a silent run keeps.
  - Yes: unregister, delete `windows-shared-folders.json`, then `RMDir` without `/r` for `Linux`, `downloads` and the data folder.
  - At the end, for Keep, Remove and silent: leave the working directory (`SetOutPath $TEMP`), then `RMDir` without `/r` for `$INSTDIR` and, when it ends in `\App`, its parent. An install folder with data isn't empty and stays.

### DS-006: sharing

`Shared folders -> WindowsIpc -> WindowsSharedFolders.pick / record -> WslHost.distribution -> refusal -> result`

- `refusal(value, folders, places, dataFolder)` returns `OURS` when the picked folder is the data folder, inside it, or contains it. The fixed pattern goes.
- `pick` and `record` read `distribution()?.folder`. When reading fails, they fail; they never go on without it. `record` reads it only when a folder is added: taking a folder away must always work.
- `read()`, used at every start, passes `null`: a start doesn't depend on it, and nothing can get into the list without the check.

## Ownership Map

```text
installer.nsh (build/windows; existing, modified)
- Decides: Now: silent updates, current user only, folder test, uninstall question. After: also the program folder's place, and that an old uninstaller doesn't run over data
- Holds or writes: Now: nothing in the registry. After: InstallLocation and UninstallString of an old copy
- Creates: none
- Starts: none
- Publishes to: messages to the person; exit code 2
- Used by: DS-001, DS-003, DS-004, DS-005
- Does not own: where data goes (windowsDistribution); files, shortcuts and registry of the new program (template)

windowsDistribution (launch-profile/windowsDistribution.ts; existing, modified)
- Decides: the distribution's name; Now: data folder per drive. After: the same, with the install folder first
- Holds or writes, Creates, Starts, Publishes to: none
- Used by: DS-002, through WslHost.target
- Does not own: which drive is taken (WindowsSetup); where registered data is (WslHost)

WslHost (windows/wslHost.ts; existing, modified)
- Decides: which registered base path counts as ours: ends in \Linux
- Holds or writes: none. Starts: Windows and WSL commands
- Used by: DS-002, DS-006, WindowsServerManager
- Does not own: policy

WindowsSetup (windows/windowsSetup.ts; existing, modified)
- Decides: order of setup, enough space, the proposed drive
- Holds or writes: setup state; the RunOnce entry; the Linux folder
- Publishes to: the window, WindowsSetupState
- Does not own: the folder on a drive (windowsDistribution)

WindowsSharedFolders (windows/windowsSharedFolders.ts; existing, modified)
- Decides: which folder may be shared
- Holds or writes: windows-shared-folders.json
- Does not own: where the data is (WslHost)
```

## Off-Spine Concerns Around The Spine

| Concern | Spine | Serves | Responsibility | Risk If Misplaced |
| --- | --- | --- | --- | --- |
| Old program files | DS-003 | `customInstall` | Deletes them by name after the install | Before the install, an interruption would leave no app |

## Existing Capability / Subsystem Reuse Check

| Need | Search | Found | Decision |
| --- | --- | --- | --- |
| Folder rule | `directory(`, `AutoByteus\\`, `distribution()` in `autobyteus-web` | `windowsDistribution.ts:16` | Extend |
| Path comparison | `within`, `same` | `windowsPaths.ts:6-8` | Reuse |
| Elevation | `UAC_RunElevated` | Template's silent all-users update | Reuse |

## Ownership Overlap Check (Mandatory)

| Pass | Item | Owners | Verdict | Owner Chosen, Or Reason | What Changes |
| --- | --- | --- | --- | --- | --- |
| 1 | Data folder before setup | `windowsDistribution.ts:16`; `wslHost.ts:89` | One owner | `windowsDistribution` | `distribution()` no longer compares with it |
| 1 | Data folder after setup | `wslHost.ts:76`; `windowsSharedFolders.ts:16`; `installer.nsh:107` | One fact: Windows' registration. Readers: `WslHost` for the app; the uninstaller reads it itself, because no app code runs there | `WslHost` in the app | The pattern in `refusal()` goes |
| 1 | The name `App` | `installer.nsh`, `windowsDistribution.ts` | One contract, two languages | Written by the installer, recognised by the app | A unit test compares them |
| 1 | "This copy is in danger" | `customInit`, entry section | One rule | One macro, used in both | - |
| 1 | Writable folder | `installer.nsh:48` program; `windowsSetup.ts:213` data | Separate owners | Different folders and moments; "ask before a read-only data folder" would touch only the second | - |
| 2 | Proposed drive | `windowsDistribution.installDrive`; `WindowsSetup.preselect` | Separate | The first is a fact (which drive has the program), the second the choice. "Prefer the biggest drive" would touch only `preselect` | - |

Pass 2 found nothing else.

## Dependency Rules

| From | To | Used By | Verdict |
| --- | --- | --- | --- |
| `composeWindowsServices.ts` | `windowsDistribution.ts` | DS-002 | Allowed (exists) |
| `windowsSetup.ts`, `windowsSharedFolders.ts` | `wslHost.ts` (type) | DS-002, DS-006 | Allowed (exists) |
| `windowsSharedFolders.ts` | `windowsPaths.ts` | DS-006 | Allowed (exists) |
| `windowsDistribution.ts` | `process.execPath` | - | Forbidden: the composition passes it |
| `wslHost.ts` | `windowsDistribution.directory` in `distribution()` | - | Forbidden: the registration decides |

No new import between files. Collaborators come through constructors; no lookups.

## Interface Boundary Mapping

| Interface | Subject | Identity Shape | Notes |
| --- | --- | --- | --- |
| `windowsDistribution(profile, programFolder)` | Name and data folder of the app's Linux | launch profile, absolute path | `programFolder` is required |
| `target.directory(letter)` | Data folder on a drive | `A` to `Z` | As today |
| `target.installDrive` | Drive of the install folder | letter or `null` | New |
| `distribution()` | Registered data | none | Gains `folder` |
| `refusal(value, folders, places, dataFolder)` | A picked folder | absolute path; `null` when unknown at start | Gains `dataFolder`, required |

All singular and explicit; no corrective action.

## Target Subsystem / Folder / File Mapping

Under `autobyteus-web/`. One file, one existing concern each; no new files.

| Path | Change | Responsibility | Removed Or Moved |
| --- | --- | --- | --- |
| `build/windows/installer.nsh` | Modify | DS-001, DS-003 to DS-005. ASCII; new code guarded for the installer or the uninstaller, because unused functions are errors (`-WX`) | Fixed `$R3\AutoByteus\Linux`; the example `D:\AutoByteus` |
| `build/scripts/build.ts` | Modify | Comment on the include | - |
| `electron/launch-profile/windowsDistribution.ts` | Modify | `programFolder`, `installDrive` | - |
| `electron/application/composeWindowsServices.ts` | Modify | Passes the program folder; `host` already goes to sharing | - |
| `electron/windows/windowsSetup.ts` | Modify | `preselect`, `folder` per drive | - |
| `electron/windows/wslHost.ts` | Modify | `distribution()` | Comparison with `directory()` |
| `electron/windows/windowsSharedFolders.ts` | Modify | `refusal`, `pick`, `record` | Fixed pattern, replaced by `dataFolder` |
| `electron/server/windowsServerManager.ts` | Modify | `info()` sends only `drive` and `diskBytes` | Spread of `distribution()` |
| `shared/windows.ts` | Modify | `WindowsDrive.folder` | - |
| `components/windowsSetup/WindowsFirstStartView.vue` | Modify | Shows the folder | - |
| `localization/messages/en/windowsSetup.ts`, `zh-CN/windowsSetup.ts` | Modify | `windowsFirstStart.size`, `sizeLocked` take `{{folder}}` | `{{drive}}` in these two |
| `docs/electron_packaging.md` | Modify | Layout, first start, installing, updating an old copy, uninstall, sharing | "on the drive chosen (`<drive>:\AutoByteus\Linux`)", example `D:\Program Files` stays |
| `scripts/__tests__/build-release/windowsInstallerPerUser.spec.ts`, `electron/updater/__tests__/windowsInstallerUpdate.spec.ts` when its assertions meet the changed hooks, `windowsSetup.spec.ts`, `windowsStorage.spec.ts`, `wslHost.spec.ts`, `WindowsSetup.spec.ts` | Modify | See Guidance | Assertions of the old rules |
| `electron/windows/windowsIpc.ts`, `wslArchive.ts`, `windowsPaths.ts`, `stores/windowsSetupStore.ts`, `electron/preload.ts` | Keep | - | - |

Texts:

| Key | English | Chinese |
| --- | --- | --- |
| `windowsFirstStart.size` | `Needs about {{gb}} GB of free space. Goes to {{folder}}.` | `需要约 {{gb}} GB 可用空间，将放在 {{folder}}。` |
| `windowsFirstStart.sizeLocked` | `Setting up in {{folder}} (about {{gb}} GB).` | `正在设置到 {{folder}}（约 {{gb}} GB）。` |

In the drive choice, the folder is a second small line under the letter, in the style of the line that gives the reason today; no new text.

## Legacy Removal Policy (Mandatory)

- Compatibility paths kept: the entry section and the deletion of old program files act on copies of earlier versions, once per copy. They are the only places that know the old layout, and can't be removed while copies of 1.5.22 or earlier exist.
- `directory()` returning `X:\AutoByteus` isn't legacy. It is the place on another drive than the program's, and for a program that hasn't moved.

## Removal / Decommission Plan (Mandatory)

| Item | Why | Replaced By |
| --- | --- | --- |
| Pattern `^[a-z]:\\autobyteus` in `refusal()` | Data may be elsewhere | `dataFolder` |
| Expected path in `distribution()` | Same | Any parent of `\Linux` |
| `$R3\AutoByteus\Linux` in the uninstaller | Same | Parent of `BasePath` |

Dead code in the touched files: the text `windowsFirstStart.waitsForSpace` in both languages. A search in `autobyteus-web` finds only its two definitions. Remove it.

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Why Considered | Decision | Instead |
| --- | --- | --- | --- |
| Leave the program beside the data and make every later uninstaller spare it (843) | Pins and paths stay | Rejected | `App`: no later version can get it wrong |
| Moving the old program aside, with a way back (SR-002), or moving the data | A complete clean-up | Rejected by the user: "We don't move anything" | Install as for a new user; delete the old program files afterwards |
| Refusing `X:\AutoByteus` | Smallest | Rejected | It is what people choose, and old copies would still need protection |

## Change / Refactor Sequence

1. App: folder rule, `distribution()`, sharing, setup, texts, unit tests.
2. Installer: folder in the hooks, entry section, deletion of old files, all-users text, uninstaller, installer spec.
3. Docs and the text for the release notes.

The app part must not be released without the installer part.

## Key Tradeoffs

- A default install now keeps about 10 GB on C: when 10 GB stay free there. The user decided this; the screen names the folder and offers another drive.
- Only copies in `X:\AutoByteus` change their folder on an update. An installer run by hand uses `App` always.
- A taskbar pin of such a copy opens nothing after the update; the person pins the app again. Few people use the Windows app today, and the user asked for the simplest way.
- A few old files can stay behind. Accepted for the same reason.

## Risks

| Risk | Answer |
| --- | --- |
| An old uninstaller runs after all | Step 3 checks the entry and stops the installer; AC-001 to AC-005 on Windows |
| A later electron-builder changes the order (IT-2 to IT-5) | The installer spec reads the installed template and fails when section "install" comes first or the empty-entry return is gone |
| Import into a path with Chinese characters fails (U-1) | Tested early. If it fails, `directory()` uses `X:\AutoByteus` for such a path; that is a Design Impact, back to me |

## Design Walk (Mandatory)

| Walk | Result | What Failed And What Changed |
| --- | --- | --- |
| UC-001, UC-004 by hand | Fixed (F-001) | A reinstall over a copy in `App` would have used `App\App`: the install-mode page reads the registry after `customInit`. `abtFolderCheck` drops `\App`, after the last place where the template sets the folder |
| UC-002, UC-011 | Pass | A program outside `App` keeps today's order and folder |
| UC-003 per user, unattended | Pass | `customInit` sets `App`; the entry section keeps the old uninstaller from running; the start-menu link opens the new program |
| UC-005 from the app | Pass | Only the elevated run acts |
| UC-005 by hand | Pass | A message only |
| Both a per-user and an all-users copy | Fixed | The template would run the HKCU copy's old uninstaller too: the section handles both hives |
| UC-006, UC-007 | Fixed | The working directory keeps `App` from being removed: leave it first |
| UC-008 | Pass | No old layout, nothing runs |
| UC-010 | Pass | `D:\Apps` around the data is refused |
| UC-012, a program file is busy | Pass | The new program goes into another folder, so a busy old file can't stop it; that file stays |
| UC-012 interrupted before, during and after the copy; per user, all users; second run as update and by hand | Fixed (F-002) | `App\AutoByteus.exe` could exist, so old shortcuts were kept; and all users' `InstallLocation` no longer looked like the old layout. `KeepShortcuts` is deleted, and the test knows the unfinished state |
| UC-013 | Pass | `installFolder` is `null` |
| Dependencies, inventory | Pass | - |

## Guidance For Implementation

- Reproduction to start from: `evidence/control/control.ps1` with `control.yml`. With this change's installer the data must survive. The checks of the acceptance criteria on Windows runners are API/E2E's.
- 843's branch `codex/autobyteus-843-windows-leftovers` (commit 2a8aa1c0d7) has the sharing change with tests; take what fits. Its installer protection isn't used.
- Compile the real installer and uninstaller before handing on; electron-builder can do that on macOS. A script that doesn't compile is found nowhere else before the runner.
- After an unfinished first setup, the one-time restart entry names the old program (`windowsSetup.ts:147`). If an update comes in between, the app has to be opened by hand once. Accepted.
- Compare with the literal `AutoByteus`, the app's folder name, for the old layout; `${APP_FILENAME}` is for the program's subfolder as today.
- Installer spec, what it should hold: the section exists for the installer only and stands before "install"; `UninstallString` is deleted and checked there; `/r` only on `resources` and `locales`; no line that deletes, renames or removes names `Linux` or `downloads`, except the uninstaller's `RMDir` without `/r`; `App` and `Linux` equal the app's words; ASCII.
- Text for the release notes (for the delivery engineer): "Windows: if AutoByteus is installed in a folder such as `D:\AutoByteus`, update to this version before you uninstall. In earlier versions, uninstalling or updating could delete your agents, chats and settings from that folder. From this version on, the app is in its own `App` folder and your data stays."
