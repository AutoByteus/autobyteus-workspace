# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (SR-003, `Approved`)
- Upstream Investigation Notes: `investigation-notes.md`
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md` (SR-003)
- Supplemental Task Artifacts Reviewed: `evidence/control/control.ps1`
- Relevant Solution Revision IDs: SR-001, SR-003. SR-002 was withdrawn before a result.
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1
- Trigger: the Solution Designer's request for SR-003
- Prior Review Round Reviewed: none
- Latest Authoritative Round: 1
- Current-State Evidence Basis: worktree at 17accb9b1b (base f942368f1d, no newer commit on `origin/personal`); the templates of `app-builder-lib` 25.1.8 in `templates/nsis` (short paths below are relative to it). Read, not run: nothing was built or run on Windows in this review.

## Result In Short

**Fail, two `High` findings.** Both are small, local corrections.

**The question you asked: can an old uninstaller still run over the data?** I found no way in the design. The template starts an old uninstaller in one place only (`uninstallOldVersion`), and returns when `UninstallString` is empty in both keys (`include/installUtil.nsh:142-157`). The entry section empties it in the right hive before that:

| Copy and run | Hives the template asks | Entry section | Old uninstaller |
| --- | --- | --- | --- |
| Per user; update, by hand, silent | HKCU | HKCU | Doesn't run |
| All users; update without administrator rights | none, it restarts itself elevated first | does nothing | Doesn't run |
| All users; the elevated run, or an updater that is already administrator | HKLM, then HKCU | HKLM, then HKCU | Doesn't run |
| All users; by hand | none, refused in `customInit` | not reached | Doesn't run |
| Run again after an interruption, any step | as above | the value is already gone | Doesn't run |
| The value can't be deleted | none | stops with code 2 | Doesn't run |

What fails is around it: where a reinstall by hand puts the program (F-001), and what a second run leaves after an interruption (F-002).

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Classification rationale reviewed: it decides whether an old uninstaller runs over the user's data
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: program in `App`, data beside it; an old copy in `X:\AutoByteus` is updated as for a new user; nothing is moved (DEC-006)
- Relevant existing behavior and evidence confirmed: `installer.nsh`, the touched app files and the templates opened at the cited lines; IN-1 to IN-5 agree with `evidence/control/`
- Scope guardrail confirmed: yes
- Approved change, preserved behavior, and outside scope understood: yes
- Every prospective blocking `Design Impact` finding is traceable: `Yes`
- Remaining material ambiguity: none
- Use cases missing from the design: none
- Statements about existing code the design relies on: IT-1 to IT-9 are true. Two conclusions drawn from them are not: "`customInit` drops `\App` for the page" (F-001) and "shortcuts are created anew … Remaining uncertainty: none" (F-002).

| UC ID | UC Status | Alignment | Trigger And Evidence | Spines / Path | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | Pass | Pass | Pass | Confirmed | None |
| UC-002, UC-011 | Changed / passing | Pass | Pass | Pass | Confirmed | None |
| UC-003 | Changed | Pass | Pass | Pass | Confirmed | None |
| UC-004 | Changed | Pass | Pass | Fail once the copy is in `App` | Needs Correction | F-001 |
| UC-005 | Changed | Pass | Pass | Pass uninterrupted | Confirmed | F-002 for the interrupted case |
| UC-006, UC-007 | Changed | Pass | Pass | Pass | Confirmed | None |
| UC-008, UC-009, UC-013 | Passing | Pass | Pass | Pass | Confirmed | None |
| UC-010 | Changed | Pass | Pass | Pass | Confirmed | None |
| UC-012 | Changed | Pass | Pass | Fail | Needs Correction | F-002 |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose | Linked | Complete | Consistent | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/control/` | Pass | Pass | Pass | Pass | Pass | None |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Present for the task posture | Pass | Bug Fix | None |
| Root cause explicit and evidence-backed | Pass | `Missing Invariant`; reproduced | None |
| Refactor decision explicit | Pass | "No beyond this" | None |
| Decision supported by the design | Pass | Owners exist | None |

## Data Contract Verdict

| Record / Message | Field meaning, writer, reader | Identity and lifecycle | Flows walked, with examples | Checked against real data | Followed without mappings | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `InstallLocation` | Pass | Pass | Pass | Pass | Pass | Pass |
| `WindowsDrive.folder` | Pass | Pass | Pass | N/A | Pass | Pass |
| `distribution().folder` | Pass | Pass | Pass | Pass | Pass | Pass |

## Persisted-Data Transition Verdict

| Stored Subject | Decision | Evidence | Proportionate | Migration Safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| WSL disk and registration | Directly usable | Pass | Pass | N/A | Pass | Not named by any step |

## Spine Inventory Verdict

| Spine ID | Scope | Readable | Narrative | Owner | Naming | One Owner Per Node, In Call Order | Off-Spine | Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | Pass | Pass | Pass | Pass | Fail: the install-mode page, which sets `$INSTDIR` again, is missing between `.onInit` and the folder page | Pass | N/A | Fail (F-001) |
| DS-002 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-003 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass (its second run: Design Walk) |
| DS-004 | Bounded Local | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-005 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-006 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Point | Internals Stay Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `WslHost.distribution()` | Pass | Pass | Pass | Pass | Sharing reads the folder there, not the registry |
| `windowsDistribution` | Pass | Pass | Pass | Pass | Path passed in by the composition |

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked | Decision Sound | New Piece Justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Folder rule, path comparison, elevation | Pass | Pass | N/A | Pass | Existing owners extended; `windowsPaths.within`, `same` reused |

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds? | Problem |
| --- | --- | --- | --- | --- |
| Data folder before setup | `windowsDistribution.ts:16`, `wslHost.ts:89` | One owner | Pass | - |
| Data folder after setup | `wslHost.ts:76`, `windowsSharedFolders.ts:16`, `installer.nsh:107` | One fact | Pass | - |
| The name `App` | installer, `windowsDistribution.ts` | One contract, tested | Pass | - |
| "In danger" test | `customInit`, entry section | One macro | Pass | - |
| Proposed drive | `installDrive`, `preselect` | Separate | Pass | "Prefer the biggest drive" changes only `preselect` |

## Dependency Graph Verdict

Module graph: TypeScript's own import scan (`preProcessFile`) over `electron/` and `shared/`, tests excluded, at 17accb9b1b. One existing cycle, `electron/browser/{browser-session-profile,browser-tab-types,browser-view-factory}.ts`, outside this area and untouched. The design adds no edge.

The planned graph is explicit: `Pass`

| Common Dependency Break | Added Or Extended? | Evidence | Cause And Move | Verdict |
| --- | --- | --- | --- | --- |
| Cycle | No | No new import | N/A | Pass |
| Edge back against a spine | No | - | N/A | Pass |
| Lower module depending on a feature | No | - | N/A | Pass |
| Boundary bypass | No | - | N/A | Pass |
| Hidden dependency | No | Program folder is a required argument | N/A | Pass |
| Unused or missing edge | No | `composeWindowsServices.ts` already gives `host` to sharing | N/A | Pass |

Claim "No new import between files", checked with the same scan: `Pass`

## Interface Boundary Verdict

| Interface | Subject | Singular | Identity | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `windowsDistribution(profile, programFolder)` | Pass | Pass | Pass | Low | Pass |
| `installDrive`, `directory(letter)` | Pass | Pass | Pass | Low | Pass |
| `distribution()` | Pass | Pass | Pass | Low | Pass |
| `refusal(…, dataFolder)` | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `N/A`, no wrapper added.

## Subsystem / Capability-Area Allocation Verdict

| Area | Ownership | Reuse Decision | Right Spine Owners | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Installer script; launch profile; `electron/windows` | Pass | Pass | Pass | Pass | - |

## Reusable Owned Structures Verdict

| Structure | Extraction Evaluated | Shared File | Ownership | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| "Drop `\App`", "old layout" | Pass | Pass | Pass | Pass | Macros in the one installer file |

## Shared Structure Tightness Verdict

| Structure | One Meaning | No Redundancy | Overlap Controlled | Variant Decision | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `WindowsDrive` | Pass | Pass | Pass | N/A | Pass | - |

Derived consumers listed with a decision for each: `Pass`. One meaning per domain word: `Pass`.

## File Responsibility Mapping And Placement Verdict

| File | Singular | Right Owner | Placement | Mixed-Layer Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| All files in the design's mapping | Pass | Pass | Pass | Low | Pass | No new file |

## Removal / Decommission Completeness Verdict

| Item | Named | Replacement | Scope | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Three fixed `X:\AutoByteus` patterns | Pass | Pass | Pass | Pass | - |
| `windowsFirstStart.waitsForSpace` | Pass | N/A | Pass | Pass | Only its two definitions exist |

## Legacy / Backward-Compatibility Verdict

| Area | Retention? | Clean-Cut | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Entry section and deletion of old files | Yes, approved (DEC-006) | Pass | Pass | Old copies exist on users' PCs |

## Change / Refactor Safety Verdict

| Area | Sequence | Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| App, installer, docs | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed? | Present | Bad Shape | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Folder layout, contract | Yes | Pass | Pass | Pass | - |

## Design Walk Verdict

`Fail`

| Walk | Result |
| --- | --- |
| New install; old copy by hand, silent, by update | Pass |
| Installer by hand over a copy already in `App` | Fail (F-001) |
| Update of an all-users copy; both kinds of copy | Pass |
| Interrupted before the new files are copied, then run again | Pass, per user |
| Interrupted while the new files are copied, then run again | Fail (F-002) |
| Busy old file; permission refused | Pass |
| Uninstall with Keep, Remove, silent | Pass |
| First setup on the program's drive, another drive, a resumed one | Pass |
| Sharing around, inside and beside the data folder | Pass |

## Material Premise Validation

### MP-001 — the installer is run by hand over a copy that is already in `App`

- Related requirement: REQ-001; the design's DS-001 row "By hand" and its walk "A reinstall would have shown and used `App\App`"
- Use cases: UC-004, UC-001
- Initiating basis: `User`. Running a newer installer by hand is "how people update when the app's own update is slow" (requirements, UC-004). After this change every copy that was updated or newly installed is in `App`.
- Forward path: installer -> `.onInit` -> `customInit` -> install-mode page -> folder page -> `abtFolderCheck` -> section "install"
- Precondition and consequence: `InstallLocation` = `D:\AutoByteus\App`; the program ends up in `D:\AutoByteus\App\App`
- Reachability: `Reachable`
- Response: F-001

### MP-002 — the installer ends while it copies the new files, and the update is run again

- Related requirement: REQ-011, REQ-013, AC-015
- Use cases: UC-012 with UC-003 and UC-005
- Initiating basis: `System`. Approved use case: "the PC goes off"; AC-015 names the moment, "while it installs the new files"
- Forward path: old app -> updater -> installer -> entry section -> files copied into `App` -> ended -> old app opened again -> updater -> installer with `--updated`
- Precondition and consequence: `App\AutoByteus.exe` is already there, `resources` isn't yet; the shortcuts are kept pointing to the old program
- Reachability: `Reachable`
- Response: F-002

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Fail`

## Findings

### F-001 — A reinstall by hand puts the program into `App\App`

- Type: `Design Impact`
- Severity and category: `High`, category 3 (Data-Flow Spines)
- Protects: REQ-001, UC-004; the design's data contract ("`InstallLocation`: the program folder")
- Scope status: `Within Approved Scope`. Changes approved behavior: `No`
- Premise: MP-001
- **Problem:** DS-001 lets `customInit` drop `\App` so that the page shows the install folder. The drop doesn't last. Between `customInit` and the folder page, the install-mode page reads the folder from the registry again.
- **Evidence:**
  1. `customInit` runs at the end of `.onInit` (`installer.nsi:70-74`).
  2. The install-mode page comes next (`assistedInstaller.nsh:18-26`). Our `customInstallMode` sets `$isForceCurrentInstall` to `"1"`, so the page runs `setInstallModePerUser` and skips itself (`multiUserUi.nsh:41-43,59-65`).
  3. That macro sets `$INSTDIR` to HKCU's `InstallLocation` (`multiUser.nsh:26-28`): `D:\AutoByteus\App`.
  4. The folder page shows `D:\AutoByteus\App`. `abtFolderCheck` finds `AutoByteus` in it and sets `$INSTDIR` = `D:\AutoByteus\App\App`.
- **Consequence:** every further installer run by hand goes one `App` deeper. The page shows the wrong folder. Program and data also stop being apart by position: a first setup after that puts the data into `D:\AutoByteus\App\Linux`, inside the folder that the installer treats as the program's when the person chooses `D:\AutoByteus`. Silent runs show no pages and aren't affected.
- **Required update:** drop `\App` after the last place where the template sets the folder, not in `customInit`:
  - For the page: in `customInstallMode`, installer only, do what the template's branch does (`$hasPerMachineInstallation` "0", `$hasPerUserInstallation` "1", `setInstallModePerUser`), drop `\App`, then `Abort`. The template inserts this macro after its own elevated branch, and the same macro is already inserted twice in `.onInit`, so both work there.
  - For the result: `abtFolderCheck` drops a final `\App` from `$abtTarget` before it adds `\App`, so a folder typed as `…\AutoByteus\App` is right too.
  - The silent row stays in `customInit`; its by-hand row goes. `customInstallMode` leaves the "deliberately left alone" list, and the current assertion on its body changes with it.
  - AC-018 or AC-006 gains one run through the pages over a copy that is in `App`.
- **Walked:** new install, old copy, copy in `App`, folder typed with `App`, a refused folder and back: each gives `<install folder>\App`.
- Why proportionate: two hooks that exist already, no new mechanism
- Recommended recipient: `/solution_designer`

### F-002 — After an interruption, running it again doesn't finish the update

- Type: `Design Impact`
- Severity and category: `High`, category 11 (Design Walk)
- Protects: REQ-011, REQ-013, AC-015, UC-012 (with UC-003 and UC-005)
- Scope status: `Within Approved Scope`. Changes approved behavior: `No`
- Premise: MP-002
- **Problem:** the design says "Running the update or the installer again finishes it", and that shortcuts are made anew because the new `$appExe` doesn't exist yet. After an interruption during the copy it does exist.
- **Evidence:**
  1. The new files are copied into `App` file by file (`include/extractAppPackage.nsh:108`), so `App\AutoByteus.exe` can be there before `resources` is.
  2. On the second update `$keepShortcuts` becomes `"true"`: it is an update, the old version wrote `KeepShortcuts` = `"true"`, and `$appExe` exists (`installSection.nsh:41-50`, `include/installer.nsh:105`).
  3. The shortcuts are then left as they are (`include/installer.nsh:173-192,202-212`). They point to `X:\AutoByteus\AutoByteus.exe`. The app is started through the start-menu shortcut (`installSection.nsh:71-75`, `common.nsh:131`).
- **Consequence:**

| Copy | After the second run |
| --- | --- |
| Per user | `InstallLocation` is still the old layout, so the old program is deleted. Start menu and desktop open nothing, and the app doesn't start after the update. |
| All users, updated from the app | Step 4 already wrote `X:\AutoByteus\App`, so the section finds no old layout and remembers no folder. The whole old program stays, and the shortcuts open **it**. It offers the same update again, and again. |
| All users, by hand | `customInit` finds no old layout either and shows today's message, "first uninstall it in Settings > Apps". That entry has no `UninstallString` any more, so it can't be uninstalled there. |

- **Required update:**
  1. Step 3 also deletes `KeepShortcuts` in the same hive. The template writes it again after the files, so every run until then makes the shortcuts anew.
  2. The one macro also recognises an unfinished update: `InstallLocation` is exactly `X:\AutoByteus\App` and `UninstallString` is missing in both keys. The old folder is then `X:\AutoByteus`. The section remembers it for the deletion, and `customInit` shows the DS-004 text.
  3. AC-015's check ends the installer when `App\AutoByteus.exe` exists and the copy isn't finished, runs it again with `--updated`, and reads the shortcut targets. Once per user, once for all users.
- **Walked:** ended before the copy, during it, and before the registry is written; per user and all users; the second run as an update and by hand. Each ends with the new program, shortcuts to it, and the old files deleted. By hand, an all-users copy gets "update from the app", and the old app still opens. What remains is the second or so between the template writing `KeepShortcuts` and making the shortcuts; that needs no machinery.
- Why proportionate: one more deleted value and one more condition in an existing macro
- Recommended recipient: `/solution_designer`

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 10 | - |
| 2 | `Data Contract And Persisted Data` | 10 | - |
| 3 | `Data-Flow Spines` | 7 | F-001 |
| 4 | `Boundary Encapsulation` | 10 | - |
| 5 | `Ownership Overlap And Reuse` | 10 | - |
| 6 | `Dependency Graph` | 10 | - |
| 7 | `Interface Boundaries` | 10 | - |
| 8 | `Shared Structures` | 10 | - |
| 9 | `Owner-To-File Mapping` | 10 | - |
| 10 | `Removal And Legacy` | 10 | - |
| 11 | `Design Walk` | 7 | F-002 |

Overall: 9.5. Lowest category: 7 (pass bar 9.5 in each).

## Classification

`Design Impact`

## Recommended Recipient

`/solution_designer`

## Residual Risks

None of these blocks. The first three are one-line improvements worth taking while the section is open; you decide.

1. **"Every other all-users copy keeps today's message, which is safe there" isn't always true.** With an all-users copy elsewhere and a per-user copy in `X:\AutoByteus`, Settings lists two entries named AutoByteus. Whoever follows the message and removes the per-user one deletes the data. AC-010 approves today's message there, and it needs two copies, so it isn't a finding. If the test in `customInit` looks at both hives, the case is gone.
2. **`QuietUninstallString` stays.** Neither Windows Settings nor the template uses it, but tools such as winget can. Deleting it together with `UninstallString` closes that way too.
3. **`*.bin`, `*.dat`, `*.dll`, `*.pak` and `LICENSE*` can match a person's own file in `X:\AutoByteus`**, although the design says such files "are never named". Exact file names keep that promise.
4. **An old version installed later.** After this change, data can also be in folders other than `X:\AutoByteus`. Uninstall with Keep, then install 1.5.22 into the same folder, and the next update runs its uninstaller over the data. It needs a deliberate step back to an old version. Testing for "doesn't end in `\App` and holds a `Linux` folder" instead of the fixed name would cover it.
5. **`record()` for a removal** shouldn't need `distribution()`: taking away access must work when that read fails. Read it only in the branch that adds a folder.
6. **The restart entry of an unfinished first setup** (`windowsSetup.ts:147`) holds the old program's path. If an update of an old copy comes before that restart, the app doesn't open by itself once afterwards.
7. **AC-009 on GitHub's runners** runs as administrator, so the installer doesn't restart itself elevated. That path needs a run from an account without administrator rights, or must be named as not covered.
