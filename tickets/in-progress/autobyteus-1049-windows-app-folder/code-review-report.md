# Code Review Report

autobyteus-1049: on Windows the program goes into its own `App` folder, and the person's data stays beside it.

**Result: Fail, for one small clean-up (CR-001).** Two texts that nothing uses anymore are still in the two text files
this ticket edits. The installer and the app code have no finding: every run I traced through electron-builder's
templates keeps the data out of the uninstaller's reach. No installer behaviour has been run on Windows yet.

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc: `requirements-doc.md` (SR-004)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md`
- Design Spec: `design-spec.md` (SR-004)
- Supplemental Task Artifacts: `evidence/control/` (reproduction), `follow-ups.md`
- Design Review Report: `design-review-report.md` (ARCH-REV-002, pass)
- Implementation Handoff and Revision Record: `implementation-handoff.md`, `implementation-revision-record.md` (IR-001)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-001`
- Current Review Round: 1. Prior round: none
- Review Scope: `Full Review`
- Trigger: `implementation_engineer`, IR-001, branch head `4a551eac19`
- Failure-origin and delivery fields: `N/A`

## Routing Classification Review

- Task size: `Medium`. Architectural risk: `High`
- Selected route: `Implementation Review`. Independent source review required: `Yes`
- Evidence: one installer script and small app source changes with existing owners; a mistake in the installer can lose data. Both values are right.

## Review Scope

- Reviewed: the whole diff `origin/personal...4a551eac19` outside `tickets/` (21 files), the ticket's documents, the evidence, and the installed electron-builder 25.1.8 templates the hooks depend on (`installer.nsi`, `installSection.nsh`, `multiUser.nsh`, `multiUserUi.nsh`, `assistedInstaller.nsh`, `uninstaller.nsh`, `common.nsh`, and those in `include/`), plus electron-updater's `NsisUpdater`
- Base: 0 commits behind `origin/personal` (fetched)
- Excluded: running anything on Windows (needs a pushed branch and a runner; the user's PC is off limits)
- Recorded checks IMP-01 to IMP-06 were read, not repeated; the code they exercise hasn't changed since
- Own checks:
  - a model of the folder rules of installer and app over 2222 chosen folders, 0 bad: a second run never nests, the app's data folder is always the installer's install folder, and data is never inside the program folder. It is a model in Python, not a run of the installer
  - the old program's file names against the Electron 38.8.2 win32 package and the folder listing of 1.5.21 on the runner: all named
  - a search for unused texts, exports and members in the touched files: CR-001
  - secret gate and a private-data scan of the ticket: clean

## Use Cases And Behavior Basis

- Approved basis: SR-004. "We don't move anything" (DEC-006); data beside the program (DEC-002)
- Production paths of the design verified against the code: `Yes`
- Behavior-basis status: `Confirmed`. No new behavior, no open ambiguity

| UC ID | Status | Current Implementation Path And Evidence |
| --- | --- | --- |
| UC-001 | Confirmed | Pages: `customInstallMode` reads the folder from the registry again, then `abtFolderCheck` (`installer.nsh:224-262`) sets `<install folder>\App` after the write test; a refused folder stays as chosen. Silent: `customInit:112-115` |
| UC-002, UC-011 | Confirmed | `composeWindowsServices.ts` passes the program's folder to `windowsDistribution`; `preselect` order: chosen or resumed, unfinished download, install drive, first that fits (`windowsSetup.ts`) |
| UC-003 | Confirmed | `customInit:105-111` sets `…\App`; section `-abtOldCopy` removes the entry; the template finds no `UninstallString` and returns without an error; files, registry and shortcuts are written; `customInstall` deletes the old files by name |
| UC-004 | Confirmed | Same section; the folder page drops a final `\App`, so a second run gives the same folder |
| UC-005 | Confirmed | From the app: the run without rights returns from the section and only starts the elevated run, which handles HKLM, then HKCU, and writes HKLM `InstallLocation`, which `setInstallModePerAllUsers` reads next. By hand: message, quit |
| UC-006, UC-007 | Confirmed | The template removes `$INSTDIR`; `customUnInstall:267-314` accepts any `…\Linux`, names the data folder, uses only `RMDir` without `/r`, leaves the working folder and then removes `App` and an empty parent |
| UC-008 | Confirmed | No old layout: section and `customInstall` do nothing |
| UC-009 | Confirmed | `wslHost.ts:77-92` |
| UC-010 | Confirmed | `pick` and `record` read the registered folder. A failure to read reaches the person through the catch in `sharedFoldersStore.startPick`. Removing a folder and starting don't depend on it |
| UC-012 | Confirmed | The entry goes first, the old files last. `…\App` without `UninstallString` still counts as old, and the template writes `InstallLocation` before `UninstallString` |
| UC-013 | Confirmed | `installFolder` is `null` for e2e |

### The engineer's three points

1. `$hasPerMachineInstallation == "1"` is right. With both copies registered, `initMultiUser` picks the current-user mode; the template switches to all users only inside section "install". `$installMode` would be wrong in the entry section.
2. One remembered folder per hive is right, and so are the two registry writes: each belongs to a hive that had the old layout. An HKCU copy that isn't old goes on through the template's own uninstaller, as before.
3. `registryAddInstallInfo` writes `UninstallString` and `QuietUninstallString` in every install, to the hive of the mode, and the entry section has worked on that hive.

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related IDs | Kind | Actor / Initiator | Goal Or Event | Entry | Shape | Path | Outcome | Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-003, UC-005, UC-012 | `System` | App's updater | Update an old copy | `--updated /S --force-run` | `Normal` | DS-003 | Data untouched, program in `App` | IN-1 to IN-3; requirements | `Supported Normal Scenario` | `Use` |
| S-2 | UC-001, UC-004 | `User` | Person | Install or reinstall by hand | Installer pages | `Normal` | DS-001, DS-003 | Program in `App` | Requirements | `Supported Normal Scenario` | `Use` |
| S-3 | UC-006, UC-007 | `User` | Person | Uninstall | Windows' app list | `Normal` | DS-005 | Data kept or removed | Requirements | `Supported Normal Scenario` | `Use` |
| S-4 | UC-002, UC-010, UC-011 | `User` | Person | First setup; share a folder | The app | `Normal` | DS-002, DS-006 | Data beside the program, never shared | Requirements | `Supported Normal Scenario` | `Use` |
| S-5 | Design principle 17; the design's removal plan | `Contract` | The change itself | Dead code goes from the files a change touches | The diff | `Normal` | Text files | No unused texts left | `design-principles.md` | `Supported Normal Scenario` | `Use` |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation | Scenario | Reality Check | Path / Consequence | Evidence | Disposition | Scope | Reason / Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-1 | Two texts in the edited text files are unused | S-5 | Structural; no journey needed | The next reader takes them for live | See CR-001 | `Promote` | `This ticket` | CR-001 |
| C-2 | An older release put into the folder that now holds the data, then a newer one by hand: that old uninstaller deletes the data when the folder isn't `X:\AutoByteus` | S-2 | First setup with this version, uninstall with Keep, install a release from before this ticket into the same folder (that app then refuses the data's place), then a new one by hand. Going back to an older release isn't a supported way | Data loss | `installer.nsh:55-68` tests only `X:\AutoByteus`, as approved | `Reject` | - | No supported journey. Named under Residual Risks |
| C-3 | In the elevated all-users run nothing closes a running app: the template skips its check there, and the old uninstaller, which closed it, no longer runs | S-1 | The app stops its server first, starts the installer and quits at once. Windows' permission question and the unpacking come after | At worst an old file stays | `appUpdateInstallAttempt.ts:44-49`; `installSection.nsh` | `Reject` | - | The app is gone by then; a file that stays is accepted |
| C-4 | "Nothing was changed" is untrue when HKLM's entry was removed and HKCU's can't be | S-1 | Needs both copies, and a registry value of one's own that can't be deleted | A wrong sentence; the data is safe | `installer.nsh:140,160-165` | `Reject` | - | No one gets there |
| C-5 | With an all-users copy and a per-user copy, the per-user shortcuts keep pointing to the deleted program | UC-005 | Needs two copies, possible only before 843 | A dead icon beside a working one | `installer.nsh:165-169` | `Reject` | - | REQ-013 covers UC-003 and UC-004; the design's step 4 asks for no more |
| C-6 | A folder name with `$$` is shown wrong (FU-1049-02) | S-4 | Practically no one names a folder so | A wrong character on the screen | `localizationRuntime.ts` | `Reject` | - | The engineer's follow-up is the right place: a shared helper this ticket doesn't edit |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | `Pass` | Use case table; templates traced for each run | None |
| Behavior-defining supplements | 1 | `N/A` | None exist | None |
| Data contract | 2 | `Pass` | `WindowsDrive.folder` and `distribution().folder` have one writer each; `info()` still sends only `drive` and `diskBytes` | None |
| Persisted-data decision | 2 | `Pass` | No migration; the registration decides (`wslHost.ts:76-92`) | None |
| Reusable structures | 2 | `Pass` | One macro tells the old layout | None |
| Tightness | 2 | `Pass` | No optional or overlapping field added | None |
| Spines preserved | 3 | `Pass` | DS-001 to DS-006 in the design's order | None |
| Off-spine concerns | 3 | `Pass` | Old files are deleted after the install | None |
| Design health assessment | 4 | `Pass` | `Missing Invariant`; now kept by position | None |
| Ownership | 4 | `Pass` | The fixed folder is gone from `distribution()`, `refusal()` and the uninstaller | None |
| Capability reuse | 4 | `Pass` | `within`, `overlaps`, the template's elevation | None |
| Repeated coordination | 4 | `Pass` | "Is this copy old" is asked by one macro | None |
| Duplication | 4 | `Pass — deviation recorded, reason holds` | `App` and `Linux` in NSIS and TypeScript (design, "Deliberate deviations"); a test feeds the installer's words to the app's code | None |
| Empty indirection | 4 | `Pass` | None added | None |
| Authoritative Boundary Rule | 4 | `Pass` | Sharing asks `WslHost` only | None |
| Dependency graph | 5 | `Pass` | No new import between source files (all changed import lines read: only `node:path`); IMP-05 "new reciprocal folder pairs: 0" | None |
| Visible dependencies | 5 | `Pass` | The composition passes the program's folder in; `windowsDistribution` doesn't read `process.execPath` | None |
| Interfaces | 6 | `Pass` | `programFolder` and `dataFolder` are required; `null` has one documented meaning | None |
| Separation of concerns | 7 | `Pass` | One concern per file, as before | None |
| File placement | 7 | `Pass` | No new source file | None |
| Layout | 7 | `Pass` | Unchanged | None |
| Naming | 8 | `Pass` | Install, program and data folder are used as the design defines them | None |
| Patch-on-patch | 9 | `Pass` | None | None |
| Tests clear and aligned | 11 | `Pass` | AC numbers in the specs match; IMP-06 breaks the rules one by one | None |
| Fixtures | 11 | `Pass` | Existing fixtures extended | None |
| No stale tests | 11 | `Pass` | Assertions of the old folder rule are replaced | None |
| Plan: groups | 11 | `Pass` | Tests changed outside the picked groups: `None` | None |
| Plan: placement and names | 11 | `Pass` | `windowsDistribution.spec.ts` in `desktop-shell`, `windowsInstallerAppFolder.spec.ts` in `build-release` | None |
| Plan: catalog | 11 | `Pass` | No entry needed; `check:test-catalog` OK (IMP-05) | None |
| Plan: Group Evaluation | 11 | `Pass` | `desktop-shell` 68 files, `build-release` 88; both answers borne out | None |
| API/E2E readiness | 11 | `Pass` | Runner scenarios named; the installer compiles | None |

## Source File Size And Structure Audit

| Source File | Before | After | `>500` | `>220` Delta | SoC / Placement | Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `build/windows/installer.nsh` | 116 | 292 | `Pass` | 221 changed, one over. One subject (our installer hooks); 22 lines are a file list | `Pass` | None | None |
| `build/scripts/build.ts` | 453 | 454 | `Pass` | 3 | `Pass` | None | None |
| `components/windowsSetup/WindowsFirstStartView.vue` | 160 | 162 | `Pass` | 6 | `Pass` | None | None |
| `electron/application/composeWindowsServices.ts` | 22 | 23 | `Pass` | 3 | `Pass` | None | None |
| `electron/launch-profile/windowsDistribution.ts` | 32 | 38 | `Pass` | 14 | `Pass` | None | None |
| `electron/server/windowsServerManager.ts` | 244 | 244 | `Pass` | 2 | `Pass` | None | None |
| `electron/windows/windowsSetup.ts` | 204 | 208 | `Pass` | 22 | `Pass` | None | None |
| `electron/windows/windowsSharedFolders.ts` | 145 | 151 | `Pass` | 21 | `Pass` | None | None |
| `electron/windows/wslHost.ts` | 85 | 83 | `Pass` | 12 | `Pass` | None | None |
| `localization/messages/en/windowsSetup.ts` | 117 | 116 | `Pass` | 5 | `Pass` | `Local Fix` | CR-001 |
| `localization/messages/zh-CN/windowsSetup.ts` | 116 | 115 | `Pass` | 5 | `Pass` | `Local Fix` | CR-001 |
| `shared/windows.ts` | 48 | 49 | `Pass` | 3 | `Pass` | None | None |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms | `Pass` | The entry section and the deletion of old files are the approved one-time path for copies of 1.5.22 and earlier (REQ-004) |
| No old behavior kept | `Pass` | None found |
| Dead code removed in the touched files | `Fail` | CR-001 |

## Dead / Obsolete / Legacy Items Requiring Removal

| Item / Path | Type | Evidence | Why | Required Action |
| --- | --- | --- | --- | --- |
| `settings.agentRuntimes.signIn.waitingYourAutoByteus` and `settings.agentRuntimes.signIn.openScreen` in `autobyteus-web/localization/messages/en/windowsSetup.ts` and `zh-CN/windowsSetup.ts` | `DeadCode` | CR-001 | Principle 17 | Delete the four lines |

## Docs-Impact Verdict

- Docs impact: `Yes`, done in `autobyteus-web/docs/electron_packaging.md`. It matches the code and holds REQ-012's advice. A search of the tracked documents found no other place with the old folder. The release text is delivery's

## Additional Material Premise Validation

- MP-001: `Confirmed`. MP-002: `Confirmed`. New: `None`

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 10 | - |
| 2 | `Data Contract And Data-Model Tightness` | 10 | - |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | - |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | - |
| 5 | `Dependency Graph And Direction` | 10 | - |
| 6 | `API / Interface / Query / Command Clarity` | 10 | - |
| 7 | `Separation Of Concerns And File Placement` | 10 | - |
| 8 | `Naming Quality And Local Readability` | 10 | - |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | - |
| 10 | `Cleanup Completeness` | 8 | CR-001 |
| 11 | `Tests And API/E2E Readiness` | 10 | - |

Overall: 9.8.

## Findings

### CR-001 — Two unused texts stay in the text files this ticket edits

- Severity and category: `Medium`, category 10 (dead code left in the touched files)
- Protects: design principle 17; the design's removal plan ("Dead code in the touched files"); the handoff's "Dead code in the touched files and modules removed: `Yes`". Candidate C-1, `This ticket`
- Problem: `settings.agentRuntimes.signIn.waitingYourAutoByteus` and `settings.agentRuntimes.signIn.openScreen` are defined in `autobyteus-web/localization/messages/en/windowsSetup.ts:92-93` and `zh-CN/windowsSetup.ts:91-92`. Nothing reads them: `git grep` finds only these four lines, no code builds a key under `settings.agentRuntimes.signIn.`, and commit `e1411a36ce` (2026-12-21) removed the lines that used them. They were dead before this ticket, but the ticket removes `waitsForSpace` from the same files for the same reason
- Required action: delete the four lines, run the message catalog tests and the localization guards, and correct the handoff's line. Nothing else needs a change
- Classification and owner: `Local Fix`, implementation

## Follow-ups

- None added. FU-1049-01 and FU-1049-02 stand as recorded.

## Classification

- `Local Fix`, owned by implementation

## Recommended Recipient

- `/implementation_engineer`

## Residual Risks

- The installer and uninstaller have never run on Windows. AC-001 to AC-006, AC-009 to AC-011 and AC-014 to AC-018, and one real import per kind of path (AC-007, U-1), are the real proof. They need a pushed throwaway branch and a runner.
- Going back to a release from before this ticket, in the folder that now holds the data, can still lose it (C-2). For the release text's author: "don't install an older version over it" would be a fair addition.
- The note the requirements promise in 843's record isn't on this branch. It belongs to the Solution Designer and doesn't affect the code.

## Latest Authoritative Result

- Review Decision: `Fail`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 9.8; category 10: 8 (CR-001)
- Failure Origin: `N/A`
- Recommended Recipient: `/implementation_engineer`
- Notes: the fix touches texts only, so the next round is a delta review of those files
