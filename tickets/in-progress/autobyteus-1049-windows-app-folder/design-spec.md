# Design Spec

## Solution And Approval Basis

- Current solution revision ID: SR-002
- Approved requirements: SR-001, approved by the Solution Designer within the direction; the user was shown the folder structure on 2026-12-31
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
- Architectural risk: `High`. It changes what an installer deletes and moves on people's PCs, where the user's data is created, and an all-users update with elevation. A mistake can lose data and can only be shown on Windows.
- Escalation trigger: a need to move or open the data, or to change electron-builder's templates.

## Architecture Investigation Evidence

| Evidence | Decision Supported | Remaining Uncertainty |
| --- | --- | --- |
| IT-2: no `UninstallString`, no old uninstaller | Remove the entry before section "install" | none |
| IT-4: a section in `customHeader` runs first | Place of the protection | none |
| IT-5: the elevated run reads HKLM `InstallLocation` again | Writing `InstallLocation` steers it to `App` | none |
| IT-3, IT-8: shortcuts are created anew when the new `$appExe` doesn't exist yet | Shortcuts follow the program without extra work | The pin (U-2) |
| IN-3 to IN-5: Windows holds the disk about 90 s | Rename only the program's entries, never the folder or the disk | none |
| Released layouts: data only ever at `X:\AutoByteus` | One test decides which copies are in danger | none |

## Intended Change

The program gets its own folder `App`. Program and data then can't share a folder, so electron-builder's own uninstaller is safe as it is, in this and every later version. Copies already in `X:\AutoByteus` are moved into `App` once, by the new installer, instead of letting the old uninstaller run.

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
| Old layout | A program folder that is exactly `X:\AutoByteus` (any letter, any case) |

These are used in the packaging doc. None is a product word, so `GLOSSARY.md` doesn't change.

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Path | Target Path | Spine IDs |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | Pages -> `$INSTDIR` as chosen | Pages -> folder check sets `<install folder>\App` | DS-001 |
| UC-002, UC-011 | Changed, passing | `check` -> `X:\AutoByteus`, D: before C: | `check` -> install folder's drive first -> `Linux` beside `App` | DS-002 |
| UC-003, UC-004 | Changed | Old uninstaller deletes the folder | Protection section moves the old program out -> files into `App` | DS-003 |
| UC-005 | Changed | App: same loss. By hand: "uninstall first" | App: DS-003 in the elevated run. By hand: offer -> the same update | DS-003, DS-004 |
| UC-006, UC-007 | Changed | `RMDir /r` of the shared folder -> question | `RMDir /r` of `App` -> question for any data folder | DS-005 |
| UC-008 | Passing | Template's own path | Unchanged; the protection finds no old layout | DS-003 |
| UC-009 | Passing | `distribution()` | Same, any folder ending in `\Linux` | DS-002 |
| UC-010 | Changed | Fixed pattern | `refusal` with the data folder | DS-006 |
| UC-012 | Changed | Error; retry deletes | Put back, or finish on the next run | DS-003 |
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
| `Software\<app id>` in HKCU or HKLM (existing) | Installer, uninstaller, next installer | `InstallLocation` | The program folder. For new installs it ends in `\App` | Template; protection section for an old copy | Template, `customInit`, protection section |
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
| UC-012 | Run again after an interruption | `InstallLocation`, `UninstallString` | - | Yes, see the table under DS-003 |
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
| DS-003 | Primary | UC-003, UC-004, UC-005, UC-008, UC-012 | - | Update or installer over an old copy | New program in `App`, data untouched | `installer.nsh`, protection section | The error itself |
| DS-004 | Bounded Local | UC-005, UC-012 | DS-003 at `customInit` | All-users copy, by hand | The same installer started as an update | `installer.nsh` | Replaces harmful advice |
| DS-005 | Primary | UC-006, UC-007 | - | Uninstall in Windows | Data kept or removed | `installer.nsh`, `customUnInstall` | - |
| DS-006 | Primary | UC-010 | - | Pick a folder | Shared or refused | `WindowsSharedFolders` | The fixed pattern no longer fits |

**Area:** `installer.nsh`; `windowsDistribution.ts`, `composeWindowsServices.ts`, `windowsSetup.ts`, `wslHost.ts`, `windowsSharedFolders.ts`, `windowsServerManager.ts` (`info`), `shared/windows.ts`, `WindowsFirstStartView.vue`, the texts.

### DS-001: a new install

`Installer -> .onInit (customInit) -> folder page -> abtFolderCheck -> section "install" -> InstallLocation`

`$INSTDIR` is set in two hooks:

| Run | Hook | `$INSTDIR` |
| --- | --- | --- |
| By hand | `customInit` | When it ends in `\App` and the rest contains `AutoByteus`: drop `\App`, so the page shows the install folder |
| By hand | `abtFolderCheck`, after the write test passed | `$abtTarget\App` (`$abtTarget` is today's tested folder: the choice plus `\AutoByteus` when missing). A refused folder leaves `$INSTDIR` as chosen |
| Silent, not an update | `customInit` | Drop `\App` as above, add `\AutoByteus` when missing, add `\App` |
| Update, per user | `customInit` | Old layout: add `\App`. Otherwise unchanged |
| Update, all users | - | The template reads it from HKLM after elevation (IT-5); the protection section has written it |

- `customPageAfterChangeDir` keeps its test and clean-up. Only the assignment and the message change: `… for example D:\Program Files or D:\Apps.`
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

`App's updater or person -> new installer -> .onInit -> (all users: elevated run) -> protection section -> template's old-version step (finds nothing to run) -> files into App -> registry, shortcuts, pin -> app starts`

The **protection section** is hidden, defined in `customHeader` for the installer only, and runs before section "install" (IT-4).

1. **Who acts:** an all-users copy (`$hasPerMachineInstallation == "1"`) in a run without administrator rights does nothing here; its elevated run does everything. An all-users run handles HKLM, then HKCU. Every other run handles HKCU.
2. **Which copies:** read `InstallLocation` of the hive. Only the old layout is handled; compare without its letter against `:\AutoByteus`, ignoring case and a final `\`. When no hive has it, the section ends, and the template does everything as today.
3. **App closed:** the template's `CHECK_APP_RUNNING`, once, before anything changes. The template skips it in the elevated run, so it is needed here.
4. For each such copy, in this order:

| Step | Action | If the PC goes off right after it |
| --- | --- | --- |
| a | Remove a leftover `autobyteus-old-program` folder | Old copy as it was; run again |
| b | Rename every entry of the folder into `autobyteus-old-program`, except `Linux`, `downloads`, `App` and that folder itself | Entry and `InstallLocation` still name the old layout: the next run starts at step a |
| c | Delete `UninstallString` from both uninstall keys and check that it is gone | Same: old layout, the next run starts at step a |
| d | Remove `autobyteus-old-program` with its content, up to 5 tries, one second apart. A file that stays locked is left behind and stops nothing | Same: old layout, the next run starts at step a |
| e | Set `InstallLocation` to `<old>\App`. For a HKCU copy in an all-users run, delete that copy's keys and its two shortcuts instead, as the old uninstaller does | The next run installs into `App` |

- **Busy:** a rename in step b, or the check in c, is tried 5 times, one second apart. Then everything is renamed back, `UninstallString` is written back if step c had removed one of the two, a message says so, and the installer quits with code 2. Nothing has changed.
- Text: `AutoByteus can't be updated now, because Windows is still using some of its files.` / `Nothing was changed. Restart your PC, then run this installer again.`
- `Linux` and `downloads` are only ever compared by name. The section never opens, renames or removes them, or the folder that holds them.
- Rename one entry, then start the search again, so that a changing folder can't make it miss one.
- **After it:** the template finds no `UninstallString`, runs no old uninstaller, and installs into `App`. `$appExe` doesn't exist yet, so the shortcuts are made anew. `customInstall` rewrites `$QUICKLAUNCH\User Pinned\TaskBar\AutoByteus.lnk` to `$appExe` with the app's ID when that file exists, for the current user.

```text
D:\AutoByteus\                                D:\AutoByteus\
  AutoByteus.exe  -> autobyteus-old-program     App\AutoByteus.exe   (new)
  resources\      -> autobyteus-old-program
  Linux\ext4.vhdx    not touched                Linux\ext4.vhdx      (same file)
  downloads\…        not touched                downloads\…
```

### DS-004: an all-users copy, installer run by hand

In `customInit`, where today's refusal is. A silent run without `--updated` still quits with code 2.

- `InstallLocation` in HKLM exists and is the old layout, or its uninstall entry has no `UninstallString` (an interrupted update): show the offer.
  - OK starts `"$EXEPATH" --updated --force-run --after-pid=<own process ID>` and quits. That is the silent all-users update the template already has: Windows asks for permission, DS-003 runs, the app opens.
  - Cancel quits. Nothing has changed.
- Otherwise: today's message. Its advice is safe there, because the data is elsewhere.
- `preInit` (installer only): with `--after-pid`, wait up to 30 seconds for that process to end. The template allows one installer at a time and would otherwise stop the second one (IT-6). A process that is already gone ends the wait.
- Text: `AutoByteus is installed for all users on this PC, in the same folder as your agents, chats and settings.` / `Choose OK to update it now. Your agents, chats and settings stay. Windows asks for permission.` / `Don't uninstall it first: that would also delete them.`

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
- `pick` and `record` read `distribution()?.folder`. When reading fails, they fail; they never go on without it.
- `read()`, used at every start, passes `null`: a start doesn't depend on it, and nothing can get into the list without the check.

## Ownership Map

```text
installer.nsh (build/windows; existing, modified)
- Decides: Now: silent updates, current user only, folder test, uninstall question. After: also the program folder's place, and what of an old copy is removed
- Holds or writes: Now: nothing in the registry. After: InstallLocation and UninstallString of an old copy
- Creates: After: autobyteus-old-program, for the length of one run
- Starts: After: itself as an update (DS-004)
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
| Pin repair | DS-003 | `customInstall` | Rewrites one shortcut file | None for data |
| Waiting for the first installer | DS-004 | `preInit` | Up to 30 s | The update wouldn't start |

## Existing Capability / Subsystem Reuse Check

| Need | Search | Found | Decision |
| --- | --- | --- | --- |
| Folder rule | `directory(`, `AutoByteus\\`, `distribution()` in `autobyteus-web` | `windowsDistribution.ts:16` | Extend |
| Path comparison | `within`, `same` | `windowsPaths.ts:6-8` | Reuse |
| Closing the app | `CHECK_APP_RUNNING` | Template | Reuse |
| Elevation | `UAC_RunElevated` | Template's silent all-users update | Reuse |
| Moving files with a way back | `un.atomicRMDir`, `un.restoreFiles` | Uninstaller only; moves files one by one and enters every folder, `Linux` too | New function in `installer.nsh` |

## Ownership Overlap Check (Mandatory)

| Pass | Item | Owners | Verdict | Owner Chosen, Or Reason | What Changes |
| --- | --- | --- | --- | --- | --- |
| 1 | Data folder before setup | `windowsDistribution.ts:16`; `wslHost.ts:89` | One owner | `windowsDistribution` | `distribution()` no longer compares with it |
| 1 | Data folder after setup | `wslHost.ts:76`; `windowsSharedFolders.ts:16`; `installer.nsh:107` | One fact: Windows' registration. Readers: `WslHost` for the app; the uninstaller reads it itself, because no app code runs there | `WslHost` in the app | The pattern in `refusal()` goes |
| 1 | The name `App` | `installer.nsh`, `windowsDistribution.ts` | One contract, two languages | Written by the installer, recognised by the app | A unit test compares them |
| 1 | "This copy is in danger" | `customInit`, protection section | One rule | One macro, used in both | - |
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

- Compatibility paths kept: the protection section acts on copies of earlier versions. It isn't a second runtime path: it brings an old copy to the current layout once and is the only place that knows the old one. It can't be removed while copies of 1.5.22 or earlier exist.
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
| Moving the data out | Same separation | Rejected | The data never moves |
| Refusing `X:\AutoByteus` | Smallest | Rejected | It is what people choose, and old copies would still need protection |

## Change / Refactor Sequence

1. App: folder rule, `distribution()`, sharing, setup, texts, unit tests.
2. Installer: folder in the hooks, protection section, all-users offer, uninstaller, installer spec.
3. Docs and the text for the release notes.

The app part must not be released without the installer part.

## Key Tradeoffs

- A default install now keeps about 10 GB on C: when 10 GB stay free there. The user decided this; the screen names the folder and offers another drive.
- Only copies in `X:\AutoByteus` move on an update. Others stay where pins and people expect them. An installer run by hand uses `App` always.

## Risks

| Risk | Answer |
| --- | --- |
| A bug in the protection section loses data | It never touches the data by name; walk of each step above; AC-001 to AC-005, AC-014, AC-015 on Windows |
| A later electron-builder changes the order (IT-2 to IT-5) | The installer spec reads the installed template and fails when section "install" comes first or the empty-entry return is gone |
| Import into a path with Chinese characters fails (U-1) | Tested early. If it fails, `directory()` uses `X:\AutoByteus` for such a path; that is a Design Impact, back to me |

## Design Walk (Mandatory)

| Walk | Result | What Failed And What Changed |
| --- | --- | --- |
| UC-001, UC-004 by hand | Fixed | A reinstall would have shown and used `App\App`: `customInit` drops `\App` for the page |
| UC-002, UC-011 | Pass | A program outside `App` keeps today's order and folder |
| UC-003 per user, unattended | Pass | `customInit` sets `App`; the section clears the old place; the start-menu link opens the new program |
| UC-005 from the app | Fixed | The outer run must do nothing, or it would remove the program without rights to finish |
| UC-005 by hand | Pass | Cancel and refused permission change nothing |
| Both a per-user and an all-users copy | Fixed | The template would run the HKCU copy's old uninstaller too: the section handles both hives |
| UC-006, UC-007 | Fixed | The working directory keeps `App` from being removed: leave it first |
| UC-008 | Pass | No old layout, nothing runs |
| UC-010 | Pass | `D:\Apps` around the data is refused |
| UC-012 busy | Pass | Put back in the same folder, same disk, no copy |
| UC-012 interrupted after each step | Fixed | `InstallLocation` now changes last: until then the next run still recognises the old layout and cleans up, so nothing of the old program is left behind for good. `UninstallString` goes before that, so an old uninstaller can't run again. All users: a missing entry leads to the offer, not to "uninstall it first" |
| UC-013 | Pass | `installFolder` is `null` |
| Dependencies, inventory | Pass | - |

## Guidance For Implementation

- Reproduction to start from: `evidence/control/control.ps1` with `control.yml`. With this change's installer the data must survive. The checks of the acceptance criteria on Windows runners are API/E2E's.
- 843's branch `codex/autobyteus-843-windows-leftovers` (commit 2a8aa1c0d7) has the sharing change with tests; take what fits.
- Compile the real installer and uninstaller before handing on; electron-builder can do that on macOS. A script that doesn't compile is found nowhere else before the runner.
- Compare with the literal `AutoByteus`, the app's folder name, for the old layout; `${APP_FILENAME}` is for the program's subfolder as today.
- Installer spec, what it should hold: the section exists for the installer only and stands before "install"; the four names it leaves alone; the order of steps b, c, e; no `/r` on anything but `autobyteus-old-program`; `App` and `Linux` equal the app's words; ASCII.
- `CHECK_APP_RUNNING` uses fixed labels: once per section or function.
- Text for the release notes (for the delivery engineer): "Windows: if AutoByteus is installed in a folder such as `D:\AutoByteus`, update to this version before you uninstall. In earlier versions, uninstalling or updating could delete your agents, chats and settings from that folder. From this version on, the app is in its own `App` folder and your data stays."
