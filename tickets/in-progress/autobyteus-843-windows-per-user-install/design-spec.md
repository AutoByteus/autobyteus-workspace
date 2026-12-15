# Design spec — autobyteus-843 round 1: Windows installs for the current user only

- Basis: requirements-doc.md (REQ-1…7, AC-1…7, DEC-1…4; Approved); investigation P-1…P-5. Authorities read: design-principles.md, DESIGN.md, RELEASE.md.
- Classification: **task_size Small, architectural_risk High.** Evidence: one NSIS include and one build setting; no app, server or data change. High because it changes how every Windows copy is installed (deployment behaviour), uses installer hooks whose page and elevation order matter, and a mistake there blocks installs. Escalation trigger: a need to move all-users installs automatically (DEC-3 says no), to change the uninstaller, or to change the installer type.

## Current path

Assisted NSIS installer (P-1): welcome → install mode ("for all users" elevates; "only for me" does not) → folder → install → finish. An update runs it with `--updated` (silent through `customInit`, 840-F4); a per-machine copy elevates itself (P-3), hence the prompt at each update (P-10, P-11).

## Changes (all in `autobyteus-web/build/windows/uninstall.nsh`, the include the build already uses; consider renaming it `installer.nsh` with the `include` line, since it is no longer only the uninstaller's; the implementer's call)

1. **`customInstallMode`** (REQ-1): `StrCpy $isForceCurrentInstall "1"`. The install-mode page sets per-user and skips itself (P-3). Comment: 843, DEC-1.
2. **`customInit`** (REQ-4, REQ-5), after the existing `isUpdated` → `SetSilent silent`:
   - `${If} $hasPerMachineInstallation == "1"` and `${IfNot} ${isUpdated}`: a MessageBox (`MB_OK|MB_ICONINFORMATION`), then `Quit`, before any page or change. Text: "AutoByteus is installed for all users on this PC. To install it just for you, first uninstall it in Settings → Apps (choose Keep: your agents, chats and settings stay), then run this installer again." Silent runs (`/S` without `--updated`) quit the same way without the box (`IfSilent`).
   - With `isUpdated`, nothing new: the update stays all-users and elevates as today (DEC-3).
3. **The folder check** (REQ-2): `customPageAfterChangeDir` adds a page with only a PRE function (never shown):
   - The target is `$INSTDIR` as the installer will use it (with the `AutoByteus` subfolder that `instFilesPre` adds when missing; do the same join here).
   - Probe: remember whether the target exists; `CreateDirectory`; write and delete `.autobyteus-write-check` in it; on any error, or when the folder cannot be created: remove only what the probe created (`RMDir` without `/r`, the probe's own folder only if it did not exist before and is empty), show "AutoByteus can't install in this folder without administrator rights. Choose a folder you can change, for example D:\Program Files or D:\AutoByteus." and go back to the folder page (`SendMessage $HWNDPARENT 0x408 -1 0`, then `Abort`). On success: remove the probe file, and the probe-made folder too (the install recreates it), then `Abort` (skip the page).
   - Skipped when `isUpdated` (the folder page is skipped then too).
4. **`build.ts`:** comments only: `perMachine: false` now means "always current user" (with `customInstallMode`); the other NSIS options stay (`oneClick: false`, `allowToChangeInstallationDirectory: true`). macOS and Linux unchanged (REQ-7).
5. **Release notes** for the beta: the line in requirements-doc.md (DEC-2), under the beta's user-action section (RELEASE.md "Beta notes with a user action").

Not changed: the app and updater (840's `quitAndInstall(true, true)` stays), `customUnInstall`, the WSL layer.

## Walk

- Fresh install (UC-1): `.onInit` → `initMultiUser` (no copy) → `customInit` (nothing) → mode page PRE forces per-user → folder page → check page → install per-user; no elevation anywhere.
- Per-user update (UC-2): `--updated` → silent; `initMultiUser` finds HKCU → per-user; pages skipped; install; `--force-run` reopens.
- All-users copy, update (UC-3): `--updated` → silent; `initMultiUser` finds HKLM → per-machine; `customInit` leaves it; the install section elevates (prompt) as today.
- All-users copy, installer run by hand (UC-3): `customInit` refuses before any page; nothing changed. After uninstall (Keep), HKLM is gone → fresh-install path; data in `%APPDATA%` and the WSL distribution (HKCU) are untouched by Keep (792 step 8).
- Uninstall (UC-4): unchanged uninstaller; per-user → no elevation.

## Tests (API/E2E on the isolated Windows runners, as in 840)

- AC-1: fresh interactive install driven on the runner (pages listed; no install-mode page), HKCU entry only, no consent.exe/elevation (process watch).
- AC-2: folder `D:\Program Files\AutoByteus` (or a runner drive's user-writable equivalent) installs; `C:\Program Files\AutoByteus` shows the refusal and returns to the folder page; no `.autobyteus-write-check` or probe folder left.
- AC-3: per-user install of build N updated to build N+1 through the app's update path: no elevation, app reopens.
- AC-4: all-users install of the previous release (v1.5.17's installer with "for all users") updated to the new build: stays HKLM, data kept.
- AC-5: interactive run of the new installer over that all-users copy: the text, quit, HKLM and files unchanged; then uninstall (Keep) and install: per-user, opens with the data.
- AC-6: per-user uninstall with no elevation; Keep/Remove tests from 792/840 unchanged.
- AC-7: a diff of the build config for mac and linux.
- The founder's PC: nothing installed or changed there without his word (his copy is all-users; switching it is his choice, DEC-3).

## Change scope

Modifies `autobyteus-web/build/windows/uninstall.nsh` (or renamed), `autobyteus-web/build/scripts/build.ts` (comments, and the `include` path if renamed), any build-config test, and the beta's release notes. Leaves alone: the app, the updater, the uninstaller's Keep/Remove, the other 843 rows. Follow-ups: none new.
