# Code Review Report — autobyteus-843 round 1 (Windows installs for the current user only)

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (UC-1…UC-4, REQ-1…REQ-7, AC-1…AC-7, DEC-1…DEC-4), Approved
- Investigation Notes Reviewed As Context: `investigation-notes.md` P-1…P-6
- Solution Revision Record Reviewed As Context: SR-001, SR-002
- Design Spec Reviewed As Context: `design-spec.md` (SR-002)
- Supplemental Task Artifacts Reviewed As Context:
  - `evidence/IMP-05-nsis-go-back-source-read.md`
  - `release-notes.md`
  - `follow-ups.md` (the stale `dist-scripts/build.js` row, FU-843-02 in the working tree; FU-843-01 is now the Tailscale row taken into this ticket by SR-003, outside IR-001)
  - electron-builder 25.1.8's NSIS templates (`installer.nsi`, `assistedInstaller.nsh`, `multiUserUi.nsh`, `common.nsh`) and `nsisScriptGenerator.js`, read
- Design Review Report Reviewed As Context: `design-review-report.md` (ARCH-REV-002 Pass 10/10 at `cf2681ac66`)
- Architecture Review Revision Record Reviewed As Context: ARCH-REV-001, ARCH-REV-002
- Implementation Handoff Reviewed As Context: `implementation-handoff.md` (IR-001)
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-001
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-001`
- Current Review Round: 1
- Review Scope: `Full Review`
- Reviewed commits: `3da850f932` (pure rename), `9e0d97bc5e` (hooks, specs); `3bc6bfbf4c` (ticket documents); base `940936fd26`

## Routing Classification Review

- Task size `Small`, architectural risk `High`: confirmed. One NSIS include and `build.ts` comments. High because every Windows install goes through hooks whose page and elevation order matter.
- Selected route: `Implementation Review`. Independent source review required: `Yes`.

## Review Scope

- Reviewed:
  - `autobyteus-web/build/windows/installer.nsh` (renamed from `uninstall.nsh`, 100% similarity in `3da850f932`);
  - `build/scripts/build.ts` (nsis block);
  - `docs/electron_packaging.md` (paths);
  - `electron/updater/__tests__/windowsInstallerUpdate.spec.ts`;
  - `scripts/__tests__/build-release/windowsInstallerPerUser.spec.ts` (new).
- Exclusions: `customUnInstall` (moved, unchanged); uncommitted files of other roles in the worktree.

## Use Cases And Behavior Basis

Behavior-basis status: `Confirmed`. Each design walk was traced through the include and electron-builder 25.1.8's templates.

| UC ID | Status | Implementation Path And Lifecycle Evidence |
| --- | --- | --- |
| UC-1 (REQ-1, REQ-2) | Confirmed | **Install mode.** `.onInit`: `initMultiUser` (`assistedInstaller.nsh:84-154`) finds no copy and selects per-user (`:146-150`, since `perMachine: false`). `customInit` does nothing. The install-mode page PRE (`multiUserUi.nsh:39-43`) inserts `customInstallMode`, which sets `$isForceCurrentInstall "1"` (`installer.nsh:31-35`). That leads to `setInstallModePerUser` and `Abort` (`multiUserUi.nsh:59-65`): the page is skipped and nothing elevates. |
| | | **Folder check.** After the folder page, `Page custom abtFolderCheck` (`installer.nsh:41-88`) runs; `customPageAfterChangeDir` is inserted at `assistedInstaller.nsh:42-44`, before `MUI_PAGE_INSTFILES`. `MUI_PAGE_CUSTOMFUNCTION_PRE instFilesPre` (`:30`) stays pending for the instfiles page, because `Page custom` is not an MUI page macro. The check builds the target the way `instFilesPre` does (`installer.nsh:53-57` against `assistedInstaller.nsh:33-38`) and never changes `$INSTDIR` (a spec holds this). It probes inside `ClearErrors` (`:65-73`) and removes only what the probe made (`:74-76`, `:80-83`). On refusal it shows the message, then `SendMessage $HWNDPARENT 0x408 -1 0`, then `Abort` as the last statement (`:84-86`). IMP-05's reading of NSIS 3.04 `Ui.c` (l.513, 546, 611-612) explains why that lands on the folder page. On success it only `Abort`s. |
| UC-2 (REQ-3) | Confirmed | `--updated` makes the run silent (`installer.nsh:13-15`, first in `customInit`; a spec holds that it is the only `SetSilent`). `initMultiUser` finds HKCU and selects per-user. Pages and their callbacks do not run silently. The check page also `Abort`s on `isUpdated` (`:49-51`). The install section elevates only when `$hasPerMachineInstallation == "1"` (`installer.nsi:94`). |
| UC-3 (REQ-4, REQ-5) | Confirmed | **Update of an all-users copy.** `isUpdated` → no refusal (`installer.nsh:18`); it elevates as today (`installer.nsi:94-112`). The elevated inner run's `.onInit` passes `initMultiUser`'s inner/admin check (`assistedInstaller.nsh:88-93`). The refusal skips it through `${AndIfNot} ${UAC_IsInnerInstance}` (`installer.nsh:19`), whatever arguments reach it. The install-mode PRE selects per-machine for an inner admin run before `customInstallMode` is reached (`multiUserUi.nsh:32-37`). |
| | | **Installer run by hand over an all-users copy.** `$hasPerMachineInstallation` comes from HKLM `InstallLocation` (`assistedInstaller.nsh:112-115`). The run is refused in `customInit` before any page: a MessageBox, or `SetErrorLevel 2` when silent, then `Quit` (`installer.nsh:17-26`). |
| UC-4 (REQ-6) | Confirmed | `customInstallMode`'s body is inside `!ifndef BUILD_UNINSTALLER` (`installer.nsh:32-34`). The uninstall-mode page (`multiUserUi.nsh:25-26`, `un.` prefix) keeps the template's choice. `customUnInstall` is unchanged (`git diff -M` shows only the moved text). |
| REQ-7 | Confirmed | `build.ts`: the include path and comments only, inside `nsis: {}` (IMP-04: identical outside the block) |

## Supported Product Scenario And Reachability Gate

| Scenario ID | Related IDs | Kind | Initiator | Entry | Shape | Expected Outcome | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-1, REQ-1, REQ-2 | User | New Windows user | Installer run by hand | Normal | Per-user install, no mode page, folder choosable, unwritable folder refused and the folder page returns | Supported Normal | Use |
| S-2 | UC-2, REQ-3 | System | App update | `quitAndInstall(true,true)` → `--updated` | Normal | Silent, no prompt, reopened | Supported Normal | Use |
| S-3 | UC-3, REQ-4 | System | Update of an all-users copy | `--updated`, elevated inner run | Normal | Updates as all-users | Supported Normal | Use |
| S-4 | UC-3, REQ-5 | User | Owner of an all-users copy | New installer run by hand | Explicit Edge | Refused before any change, with the text; exit 2 when silent | Supported Explicit Edge | Use |
| S-5 | UC-4, REQ-6 | User | Any user | Uninstall | Normal | Unchanged | Supported Normal | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation | Scenario / Contract | Evidence | Disposition | Reason |
| --- | --- | --- | --- | --- | --- |
| C-1 | `/allusers` on the command line makes `initMultiUser` set `$hasPerMachineInstallation "1"` (`assistedInstaller.nsh:122-127`), so the run is refused with the all-users text even when no copy exists. `/currentuser` over an all-users copy skips the refusal. | S-4 | Template read; handoff "Limits" | Reject | Hand-typed, undocumented installer flags; no supported entry passes them. The Settings uninstall's `/allusers` goes to the uninstaller, which has no `customInit`. Refusing `/allusers` agrees with DEC-1. |
| C-2 | `CreateDirectory` also creates missing parents; the probe removes only the target folder | S-1 | `installer.nsh:66,74-76` | Reject | The install that follows creates the same parents. A refusal after a parent was created would need a writable parent above an unwritable child, which is contrived. |
| C-3 | A silent fresh install (`/S /D=…`) skips the page callbacks, so there is no folder check | S-1 | NSIS runs no page callbacks when silent | Reject | No supported entry: the app's only silent run is the update, which keeps its recorded folder. |
| C-4 | The install-mode macro is named `customInstallMode`, while the template tests `!ifmacrodef customInstallmode` (`multiUserUi.nsh:41`) | S-1 | IMP-01: a misspelled body inside `customInstallMode` fails the build after the uninstaller pass, so the macro is matched and inserted only in the installer pass | Reject (verified) | — |
| C-5 | The message says "Settings > Apps", where the design says "→" | S-4 | `installer.nsh:1-2,23`; the ASCII spec | Reject | A recorded choice; the reason holds (NSIS reads a script without a BOM as ANSI) |
| C-6 | The go-back depends on `Abort` being the creator's last statement | S-1, AC-2 | IMP-05 (NSIS 3.04 `Ui.c`, read); spec `check.slice(-2)` | Reject (verified as far as reading allows) | AC-2 on the runner is the proof; it is named for API/E2E |

## Structural / Design Checks

| Check | Category | Result | Evidence |
| --- | --- | --- | --- |
| Runtime correctness | 1 | Pass | UC table above |
| Matches supplemental artifacts | 1 | Pass | Message texts as DEC-2/design, except "→" (C-5); `release-notes.md` carries the DEC-2 line verbatim |
| Data contract / persisted data | 2 | Pass / N/A | Not Affected: registration and files only; Keep stays the default |
| Reusable and shared structures | 2 | Pass | — |
| Spine preserved | 3 | Pass | `.onInit` → mode page → folder page → check page → instfiles, as in the design walk |
| Off-spine concerns | 3 | Pass | — |
| Design health, ownership, reuse, duplication, indirection, Authoritative Boundary | 4 | Pass | Each hook does only its job. The decisions stay with the template: the mode with `initMultiUser` and the mode page, elevation with the install section. The check repeats `instFilesPre`'s join on a copy, which the design chose so that `$INSTDIR` is not changed before `instFilesPre` runs. |
| Dependency graph / visible dependencies | 5 | Pass | NSIS include only; no module edges. IMP-04 module-cycle check passes. |
| Interface clarity | 6 | Pass | Hook names are electron-builder's |
| SoC, placement, layout | 7 | Pass | The rename to `installer.nsh` reflects that the file now holds installer and uninstaller hooks (the design left it to the implementer) |
| Naming | 8 | Pass | `abt` prefix for the include's variables and labels, as in `customUnInstall` |
| Patch-on-patch | 9 | Pass | — |
| Tests clear and aligned | 11 | Pass | The specs read the include: (1) the force only outside the uninstaller; (2) the refusal's three guards and its two branches; (3) one `Page custom` and no MUI page macro; (4) `ClearErrors` before the probe; (5) go-back then `Abort` last; (6) removals guarded by `$abtExisted`; (7) no write to `$INSTDIR`; (8) the include path and the options the hooks rely on; (9) ASCII. IMP-02: each of six one-rule mutations fails its own case. Behavior is proven on the runners (AC-1…AC-6). |
| No stale tests | 11 | Pass | The 840 spec's exact body assertion became "first three lines, the only `SetSilent`" |
| Test Plan And Placement: outside the picked groups | 11 | None | Plan picks `build-release`, `updates`, `others`. `test-catalog:files`: `windowsInstallerPerUser.spec.ts` → `build-release`; `windowsInstallerUpdate.spec.ts` → `updates` |
| Test Plan And Placement: folder and name | 11 | Pass | New spec in `scripts/__tests__/build-release/` |
| Test Plan And Placement: catalog | 11 | Pass | `check:test-catalog` at `3bc6bfbf4c`: "3619 test files in 65 groups, 718 folder lines; OK" |
| API/E2E readiness | 11 | Pass | The handoff names AC-1…AC-6 for the isolated Windows runners and AC-7 as a diff |

## Source File Size And Structure Audit

| Source File | Before | After | `>500` | `>220` Delta | SoC | Placement | Classification |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `build/windows/installer.nsh` (was `uninstall.nsh`) | 46 | 116 | Pass | No | Pass | Pass | — |
| `build/scripts/build.ts` | 450 | 453 | Pass | No | Pass | Pass | — |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms | Pass | The all-users update path is the template's own behavior, kept by DEC-3; it is not a shim |
| No legacy retention | Pass | `git grep uninstall.nsh` outside `tickets/`: only the new spec's assertion that the old file is gone |
| Dead code removed | Pass | FU-843-02 (`dist-scripts/build.js`) is outside the change, recorded as a follow-up |

## Dead / Obsolete / Legacy Items Requiring Removal

None.

## Docs-Impact Verdict

- Docs impact: `Yes`.
- `autobyteus-web/docs/electron_packaging.md` changed only the include's path. It does not yet say that Windows always installs for the current user, describe the folder check, or describe the refusal over an all-users copy. Its "Installing an update" paragraph (all-users prompt) is still true for existing all-users copies.
- This is for delivery's docs sync, together with the beta's release-notes line (`release-notes.md`).

## Additional Material Premise Validation

None new. ARCH-REV-002's AR-001 (the elevated inner run; the uninstaller) is confirmed in the code: `installer.nsh:19` and `:32-34`.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 10 | — |
| 2 | Data Contract And Data-Model Tightness | 10 | — |
| 3 | Data-Flow Spine Clarity And Preservation | 10 | — |
| 4 | Ownership Clarity And Boundary Encapsulation | 10 | — |
| 5 | Dependency Graph And Direction | 10 | — |
| 6 | API / Interface / Query / Command Clarity | 10 | — |
| 7 | Separation Of Concerns And File Placement | 10 | — |
| 8 | Naming Quality And Local Readability | 10 | — |
| 9 | No Backward-Compatibility / No Legacy Retention | 10 | — |
| 10 | Cleanup Completeness | 10 | — |
| 11 | Tests And API/E2E Readiness | 10 | — |

Overall: **10 / 10**.

## Findings

None.

## Follow-ups

- Follow-ups this review added: None (FU-843-02, the stale `dist-scripts/build.js`, was recorded by the implementer).

## Classification

Pass.

## Recommended Recipient

`/api_e2e_engineer`; informational note to `/implementation_engineer`.

## Residual Risks

- Nothing has run on Windows. The installer's behavior is open until the isolated runners run AC-1…AC-6:
  - the pages;
  - no elevation on a fresh install;
  - the folder check's go-back (read in NSIS source only) and its leftovers;
  - the all-users update with its elevated inner run;
  - the refusal and its exit code 2;
  - both uninstalls.
- The founder's own PC holds an all-users copy. Switching it is his choice (DEC-3); nothing is to be changed there without his word.

## Latest Authoritative Result

- Review Decision: **Pass**
- Review Entry Point: Implementation Review, round 1, `Full Review`
- Supported Product Scenario Gate: Pass. Material-Premise Gate: Pass.
- Score: overall 10 / 10
- Recommended Recipient: `/api_e2e_engineer`
