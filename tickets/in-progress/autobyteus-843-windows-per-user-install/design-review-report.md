# Design Review Report — autobyteus-843 round 1: Windows installs for the current user only

Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-843-windows-per-user-install`, branch `codex/autobyteus-843-windows-per-user-install` @ `2e25c20b04` (SR-001), base `origin/personal` `940936fd26`. Templates read: app-builder-lib 25.1.8 (`templates/nsis/`), the version in `pnpm-lock.yaml`.

**Latest: round 1, ARCH-REV-001, `Fail` (Design Impact; 9.8), AR-001 (Medium).**

## Review Round Meta

- Upstream: `requirements-doc.md` (UC-1…4, REQ-1…7, AC-1…7, DEC-1…4; Approved), `investigation-notes.md` (P-1…P-5), `solution-revision-record.md` (SR-001), `design-spec.md`, `handoff-design.md`, `evidence/P-2-folder-acl.txt`.
- Current Architecture Review Revision ID: ARCH-REV-001. Round 1. Prior: N/A.
- Current-state evidence:
  - `autobyteus-web/build/windows/uninstall.nsh` (today's `customInit` and `customUnInstall`);
  - `autobyteus-web/build/scripts/build.ts` l.267-279 (`nsis` options);
  - app-builder-lib 25.1.8:
    - `installer.nsi` (`.onInit`: single-instance check unless inner, `initMultiUser`, then `customInit`; the uninstaller build writes itself and quits before `customInit`; the install section elevates a silent per-machine update with `UAC_RunElevated`);
    - `assistedInstaller.nsh` (`PAGE_INSTALL_MODE` in **both** the installer and the uninstaller; `MUI_PAGE_DIRECTORY`, then `!define MUI_PAGE_CUSTOMFUNCTION_PRE instFilesPre`, then `customPageAfterChangeDir`, then `MUI_PAGE_INSTFILES`; `initMultiUser`);
    - `multiUserUi.nsh` l.33-80 (`FUNCTION_INSTALL_MODE_PAGE_FUNCTION` for both `""` and `un.`: an inner admin instance is per-machine; then `customInstallMode`; `isForceMachineInstall` **or `/allusers`** is checked before `isForceCurrentInstall`);
    - `include/installer.nsh` l.111-123 (`UninstallString` is `"<uninstaller>" /allusers` for an all-users copy);
    - `uninstaller.nsh` `un.onInit` (`initMultiUser`, `customUnInit`);
    - `out/targets/nsis/nsisScriptGenerator.js` (`isForAllUsers` = the `allusers` flag).
  - Macro-name casing: the template guards with `!ifmacrodef customInstallmode` (lowercase m) and inserts `customInstallMode`. I preprocessed a probe script with electron-builder's cached makensis 3.0.4.1 (`-PPO`, nothing installed): a macro defined as `customInstallMode` satisfies the lowercase guard. The hook runs.

## Routing Classification Review

Small / High: confirmed. It changes how every Windows copy installs and how updates elevate. Independent review required: Yes.

## Use Cases And Behavior Basis

Basis status: `Confirmed`. Every finding traces to REQ-4, REQ-6, AC-4 and AC-6.

| UC | Status | Spines | Review Status |
| --- | --- | --- | --- |
| UC-1 fresh install | Changed | Pass (`customInstallMode` forces per-user; the mode page skips itself) | Confirmed |
| UC-2 per-user update | Passing through | Pass | Confirmed |
| UC-3 all-users copy, update | Passing through | **Fail: the walk stops at "elevates as today"; the elevated inner instance runs `.onInit` and `customInit` again (AR-001)** | Needs Correction |
| UC-3 all-users copy, run by hand | Changed | Pass (refused in `customInit` before any page) | Confirmed |
| UC-4 uninstall | Passing through ("unchanged") | **Fail: `customInstallMode` also runs in the uninstaller's mode page, which the design does not trace (AR-001)** | Needs Correction |
| REQ-7 macOS/Linux | Passing through | Pass | Confirmed |

## Data Contract / Persisted Data

No stored or exchanged shape changes: N/A. The HKCU and HKLM install keys keep their current meaning, and user data and the WSL distribution are untouched.

## Spine, Boundary, Ownership, Dependency, Interface, Structure, File Verdicts

- **Spines:** the installer's page sequence and `.onInit` order are drawn and match the templates, except for the two second runs in AR-001.
- **Ownership:** one include (`uninstall.nsh`, possibly renamed `installer.nsh`) owns every installer hook. The install mode has one owner (`customInstallMode`), the refusal one (`customInit`), and the folder rule one (the check page). Pass.
- **Dependencies and interfaces:** only the electron-builder hooks; no code edges. Pass.
- **Files:** one NSIS include plus comments in `build.ts`. The rename is optional and harmless. Pass.
- **Removal and legacy:** no dual path. All-users copies keep updating by DEC-3 (approved), not as a compatibility path. Pass.

## Design Walk Verdict

`Fail` (AR-001). The walks with the templates:

- **UC-1:** `.onInit` → `initMultiUser` (no copy: per-user) → `customInit` (nothing) → mode page PRE: `isForceCurrentInstall` → per-user, `Abort` → folder page → check page → `instFilesPre` adds `\AutoByteus` → install under HKCU. No elevation. Pass.
- **UC-2:** `--updated` → `customInit` makes it silent → pages, PREs included, do not run → HKCU → install. Pass.
- **UC-3 by hand:** `initMultiUser` sets `$hasPerMachineInstallation = 1` → `customInit` refuses before any page. `/allusers` on the command line also sets it. Pass.
- **UC-3 update:** the outer run (`--updated`, silent) reaches the install section → `UAC_RunElevated` → **an inner elevated copy of the installer runs `.onInit` again**: `initMultiUser`, then `customInit`.
  - The new refusal stays out of the inner run only if `--updated` reaches it. That depends on the UAC plugin's argument forwarding, which nothing in the package states or tests.
  - If `--updated` does not reach it, the inner run is silent but not updated: it quits through the new `IfSilent` branch, and the all-users update fails after the user approved the prompt (REQ-4).
- **UC-4:** the uninstaller is built from the same include. `PAGE_INSTALL_MODE` is in the uninstaller too, so the `un.` mode-page PRE inserts `customInstallMode`.
  - From Settings → Apps the `UninstallString` carries `/allusers` for an all-users copy, and that check comes first, so it still elevates.
  - When the uninstaller runs without arguments (`Uninstall AutoByteus.exe` from the install folder), it now chooses per-user for an all-users copy instead of elevating.
  - The design says "Uninstall is unchanged" (REQ-6) without tracing this.
- **The folder check (REQ-2):**
  - `customPageAfterChangeDir` is inserted after `!define MUI_PAGE_CUSTOMFUNCTION_PRE instFilesPre`. A plain `Page custom` leaves that define for `MUI_PAGE_INSTFILES`, so `instFilesPre` still runs, and the check must apply the same `${StrContains}` rule to a local copy.
  - Going back from a PRE with `SendMessage $HWNDPARENT 0x408 -1 0` then `Abort` is the NSIS community's `RelGotoPage` pattern ([NSIS wiki](https://nsis.sourceforge.io/Go_to_a_NSIS_page); [forum](https://nsis-dev.github.io/NSIS-Forums/html/t-278719.html), used from a pre function of an invisible custom page).
  - AC-2 must show that `MUI_PAGE_INSTFILES` did not start.
  - Accepted, with implementation notes 1–3.

## Material Premise Validation

None needed. AR-001 rests on the templates' own call order, not an assumed scenario. Running the uninstaller directly is a shipped executable in the install folder; the design's own claim "Uninstall is unchanged" is what the finding checks.

## Review Decision

`Fail` (Design Impact, AR-001).

## Findings

### AR-001 — Medium — category 11 (Design Walk): two hooks run a second time, and the design does not decide either

- Type: Design Impact. Scope: Within Approved Scope. Changes approved behavior: No.
- Protects: UC-3 update, REQ-4 / AC-4 (all-users updates keep working); UC-4, REQ-6 / AC-6 (uninstall unchanged).
- Problems:
  1. **The elevated inner instance.** An all-users update re-runs `.onInit` in an elevated inner copy (`installer.nsi` install section → `UAC_RunElevated`), and `customInit` runs there again. The refusal's `${IfNot} ${isUpdated}` keeps the inner run going only if `--updated` is forwarded to it. If not, the inner run quits silently after the user approved Windows' prompt, and the update fails.
  2. **The uninstaller's mode page.** `customInstallMode` is inserted into the uninstaller as well (`multiUserUi.nsh` `FUNCTION_INSTALL_MODE_PAGE_FUNCTION … un.`). For an all-users copy that has already updated to this build (REQ-4 keeps them updating), the uninstaller run without `/allusers` now treats the copy as per-user instead of elevating. The design states the uninstaller is unchanged.
- Required update (small; the Solution Designer decides):
  - Refuse only in the outer, non-updated run: `${If} $hasPerMachineInstallation == "1"`, `${AndIfNot} ${isUpdated}`, `${AndIfNot} ${UAC_IsInnerInstance}`.
  - Decide the uninstaller's mode explicitly. Recommended: keep it as today by wrapping the macro's body in `!ifndef BUILD_UNINSTALLER`, so REQ-6's "unchanged" is literally true. Otherwise state and walk the new behavior.
  - Add both to the Walk. In Tests, AC-4 checks that the inner run installs (HKLM, new version), and AC-6 adds an uninstall from Settings → Apps of an all-users copy that has updated to the new build (elevates, removes the HKLM entry, Keep works).
- Proportionate: two conditions and two walk lines, on the exact `.onInit` order the Solution Designer asked me to check.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | N/A | — (no shape changes) |
| 3 | Data-Flow Spines | 10 | — (AR-001 is scored once, in its walk) |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 8 | AR-001 (Medium) |

Overall: 9.8 / 10 (10 applicable categories). Category 11 is below 9.5.

## Classification

`Design Impact` (AR-001).

## Recommended Recipient

Solution Designer.

## Residual Risks

- The go-back pattern relies on NSIS page navigation from a PRE function. It is a known community pattern, not documented API. AC-2 on the runner is its proof.
- If a probe folder's parents did not exist, `CreateDirectory` creates them too. On success the install needs them anyway. On a refusal nothing is created, because creation fails at the first folder the user cannot write.

## Latest Authoritative Result

- Review Decision: `Fail` (ARCH-REV-001, SR-001 at `2e25c20b04`), `Design Impact`.
- Material-Premise Gate: `Pass`.
- Score: overall 9.8 / 10. Category 11 = 8 (AR-001); category 2 N/A; every other category 10.
- Implementation notes (not findings), for after the fix:
  1. **The check page:** write it as a plain `Page custom abtFolderCheck` inside `customPageAfterChangeDir`, not with an MUI page macro, so the pending `MUI_PAGE_CUSTOMFUNCTION_PRE instFilesPre` stays with `MUI_PAGE_INSTFILES`. Compute the target in a local variable with the same `${StrContains} … "${APP_FILENAME}" $INSTDIR` rule, and never change `$INSTDIR` there.
  2. **Going back:** `SendMessage $HWNDPARENT 0x408 -1 0`, then `Abort`, and nothing after. On success, only `Abort`.
  3. **AC-2:** after the refusal, check that the folder page is shown, and that no HKCU key, no program file, no `.autobyteus-write-check` and no probe folder exists.
  4. **A silent run without `--updated`** over an all-users copy: quit with a non-zero error level (`SetErrorLevel`), so an admin script sees the refusal.
  5. **The macro name:** keep `customInstallMode`. It satisfies the template's lowercase guard (checked with makensis 3.0.4.1) and is the name electron-builder v27 expects.
