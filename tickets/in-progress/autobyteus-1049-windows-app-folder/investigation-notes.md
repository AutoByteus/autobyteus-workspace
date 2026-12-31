# Investigation Notes

## Investigation Meta

- Package identifier: autobyteus-1049-windows-app-folder
- Workspace: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1049-windows-app-folder` (git worktree)
- Branch: `codex/autobyteus-1049-windows-app-folder`
- Base and finalization target: `origin/personal`, base revision f942368f1d
- Bootstrap result: done; the team that started this Task earlier the same day left nothing behind
- Current solution revision ID: SR-004
- Authorities read, 2026-12-31: `references/requirements-engineering.md`, `ticket-scope.md`, `reality-check.md`, `finding-the-cause.md`, `design-principles.md`, `handoff.md`
- Investigation status: complete for design

## Initial Request And Clarifications

- Original request: Task autobyteus-1049.
- The user, relayed: "yesss. we should solve this problem immeidaltey. what if the user select D:/AutoByteus right? its very common". Asked before: "can the user install AutoByteus to E:/AutoByteus?"
- The user, in this conversation: "by default, it should be downloaded … inside the folder where user installed it … because I installed the software into this folder and then it should be downloaded there. And when I uninstall, for example, maybe we don't just remove the downloads. Is that right?"
- The user on SR-002, 2026-12-31: "We don't move anything … Just consider the user as a completely new user. The reason is that we still don't have many users." Then: "it's like a very simple, let's say, in the next upgrade, for example, and then I would be fine."
- Constraints: no release without his word; his own Windows PC is off limits.

## Runtime Findings

Method: GitHub `windows-2025` runners; the published installers 1.5.21 and 1.5.22; a real small WSL 2 distribution registered as `AutoByteus` in `X:\AutoByteus\Linux`, with a marker file inside, plus a file in `X:\AutoByteus\downloads`. Script, workflow and logs: `evidence/control/`. The throwaway branch and its two runs are deleted.

| ID | Scenario | Observation | Established | Evidence |
| --- | --- | --- | --- | --- |
| IN-1 | Program and data in `D:\AutoByteus` or `C:\AutoByteus`, disk released, update 1.5.21 to 1.5.22 | Exit code 0 after 12 to 15 s; new version installed; `Linux\ext4.vhdx` and `downloads` **deleted**. WSL: "The system cannot find the path specified." No copy left in the temporary folder | Reproduced | `run-52908411803-*.log` |
| IN-2 | Same, disk released, uninstall with Keep (silent) | Data **deleted** | Reproduced | `run-52908411803-*.log` |
| IN-3 | Same, update right after the Linux stopped | "Failed to uninstall old application files. Please try running the installer again.: 2"; data intact; **running the installer again deleted it** | Reproduced | `run-52908411803-job-163799702930.log` |
| IN-4 | Same with the Linux running | The installer stayed open for 15 minutes with an error window; old version stays, data intact | Reproduced | `run-52906325607-*.log` |
| IN-5 | How long Windows holds the disk after the Linux stops | 83 to 93 s | Measured | `run-52908411803-*.log` |

So the loss needs the disk to be free: a PC that was just started, or a wait of about 90 s after quitting the app. The app installs an update on quit, so an unattended update hits IN-3 or IN-4 first, and the retry deletes.

- Temporary diagnostics: none left.
- Reproduction for implementation: `evidence/control/control.ps1` with `control.yml` (a workflow for a throwaway branch). With this change's installer instead of 1.5.22 the data must survive.

## Installer Facts (read; app-builder-lib 25.1.8, `templates/nsis`)

| ID | Fact | Source |
| --- | --- | --- |
| IT-1 | The uninstaller moves every file of `$INSTDIR` away on an update, then runs `RMDir /r $INSTDIR`. The question about the data comes after that | `uninstaller.nsh:144-170,238-240` |
| IT-2 | The new installer runs the **old** uninstaller, from the registry's `UninstallString`, with `_?=InstallLocation`. With no `UninstallString` it runs nothing and returns without an error | `include/installUtil.nsh:142-243` |
| IT-3 | Order in section "install": `$appExe` from `$INSTDIR`, app-running check (skipped in the elevated inner run), shortcuts flag (kept only when `$appExe` exists), old uninstaller for the shell context, then for HKCU when all users, then files and registry | `installSection.nsh:9-69` |
| IT-4 | `customHeader` is inserted before section "install", so a section defined there runs first | `installer.nsi:38-40,87` |
| IT-5 | A silent all-users update restarts itself elevated inside section "install"; the elevated run goes through `.onInit` again, then reads `$INSTDIR` from HKLM `InstallLocation` | `installer.nsi:92-113`, `multiUser.nsh:55-92` |
| IT-6 | `preInit` runs before the one-installer-at-a-time check. `.onInit` also runs while the uninstaller is built | `installer.nsi:42-81` |
| IT-7 | `instFilesPre` adds `\AutoByteus` only when the path doesn't contain it; silent runs skip all pages | `assistedInstaller.nsh:33-38` |
| IT-8 | `registryAddInstallInfo` writes `InstallLocation`, `UninstallString` and the rest from `$INSTDIR`. Shortcuts are created anew when the shortcuts flag is false. Installer warnings are errors (`-WX`) | `include/installer.nsh:101-180`, `NsisTarget.js:486` |
| IT-9 | `electron-updater` 6.8.9 starts the installer with `--updated`, `/S`, `--force-run`. It passes `/D=` only when `installDirectory` is set; our code never sets it | `NsisUpdater.js` `doInstall`; no match in `electron/` |
| IT-10 | The install-mode page runs after `customInit`. With our `customInstallMode` it calls `setInstallModePerUser`, which reads `$INSTDIR` from HKCU `InstallLocation` again, and skips itself | `multiUserUi.nsh:39-65`, `multiUser.nsh:21-28` |
| IT-11 | Shortcuts are kept when it is an update, `KeepShortcuts` is `"true"` and `$appExe` exists; files are copied one by one, so `$appExe` can exist after an interruption | `installSection.nsh:40-50`, `include/extractAppPackage.nsh` |

## App Facts (read)

| Subject | Fact | Source |
| --- | --- | --- |
| Data folder rule | One owner: `windowsDistribution().directory(letter)` = `X:\AutoByteus`; e2e: `<root>\<name>` on one drive | `electron/launch-profile/windowsDistribution.ts:8-23` |
| Released layouts | Production data has been at `X:\AutoByteus` in every version (the rule has two commits, both in 792) | `git log --follow` on that file |
| Reading the registration | `distribution()` throws when the base path isn't exactly `X:\AutoByteus\Linux` | `electron/windows/wslHost.ts:76-94` |
| Its callers | `WindowsSetup.check` (only whether it exists), `WindowsServerManager.info` (spreads `drive`, `diskBytes`) | `windowsSetup.ts:104`, `windowsServerManager.ts:70-79` |
| Drive order | Drives other than C: first, then by free space; preselected: chosen or resumed, unfinished download, first that fits | `windowsSetup.ts:26-32,135-141` |
| Sharing | `refusal()` knows only the pattern `^[a-z]:\\autobyteus(\\|$)` | `windowsSharedFolders.ts:16` |
| Uninstall question | Accepts only `X:\AutoByteus\Linux`, otherwise keeps silently | `build/windows/installer.nsh:107` |
| Program path stored elsewhere | Only the one-time restart entry of the first setup (`process.execPath`). No autostart, protocol or firewall entry | search for `execPath`, `setLoginItemSettings`, `setAsDefaultProtocolClient` in `electron/` |
| Repository scripts | No script or workflow installs with `/D=` or expects `AutoByteus.exe` in a folder of the installer; the devkit test only builds a sample folder | search in `*.yml, *.ps1, *.ts, *.mjs, *.js, *.py, *.md` |

## Earlier Work

autobyteus-843 found the overlap on 2026-12-18 by reading (its PL-1 to PL-7) and designed a protection (DS-005 to DS-007, reviewed 9.95). The user paused it on 2026-12-20. Its branch is `codex/autobyteus-843-windows-leftovers`. This ticket reuses its sharing rule. It doesn't use its installer protection: the user asked for a simpler way (requirements, DEC-006).

## Persisted Data And State Facts

- The WSL disk (`ext4.vhdx`, several GB per user) and its registration in `HKCU\Software\Microsoft\Windows\CurrentVersion\Lxss`.
- `InstallLocation` (`HKCU` or `HKLM`, `Software\<app id>`) and the uninstall entry.
- `%APPDATA%\AutoByteus\windows-shared-folders.json`: not changed.

## Unknowns And Risks

| ID | Type | Description | Resolution |
| --- | --- | --- | --- |
| U-1 | Unknown | WSL import into a folder with spaces and Chinese characters | API/E2E on a runner, early |
| R-1 | Risk | A person runs the uninstaller of 1.5.22 or earlier | Release text; release the fix soon |
| R-2 | Risk | Until a release carries this, updating from an older version to 1.5.22 still deletes data in this layout | The user decides on a release |

## Architecture Investigation Findings

The tables above serve both phases.
