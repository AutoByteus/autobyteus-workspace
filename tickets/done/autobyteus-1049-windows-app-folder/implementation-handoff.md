# Implementation Handoff

autobyteus-1049: on Windows the program goes into its own `App` folder, and the person's data stays beside it.

**Read this first: no installer behaviour has been run on Windows.** The installer and uninstaller compile, and
their source is checked against electron-builder's templates. What they do on a PC is unproven.

Branch `codex/autobyteus-1049-windows-app-folder`, base and target `origin/personal`, not pushed. Code commits:
`be58de5db5` (app), `9530cb48ce` (installer), `5fdaf4445b` (folder wrapping), `c354bc124d` (docs), `1abceaca61`
(unused texts, CR-001).

## Upstream Artifact Package

All in `tickets/in-progress/autobyteus-1049-windows-app-folder/`.

- Upstream review applicability and handoff-rule result: independent architecture review selected (Medium / High);
  passed in round 2 (ARCH-REV-002, SR-004).
- Requirements doc: `requirements-doc.md`
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md`
- Design spec: `design-spec.md`
- Supplemental task artifacts: `evidence/control/` (the design's reproduction), `follow-ups.md`
- Design review report: `design-review-report.md`
- Architecture review revision record: `architecture-review-revision-record.md`
- Triggering rework report: `N/A`

## Current Implementation Summary

- **Installer** (`build/windows/installer.nsh`): the program goes into `<install folder>\App`. A copy from before in
  `X:\AutoByteus` loses its uninstall entry before anything is installed, so its uninstaller never runs; its old
  program files are deleted by name after the new ones are in place. Nothing is moved. The all-users message and the
  uninstaller follow.
- **App**: on the program's drive the data folder is the install folder, else `X:\AutoByteus`. The registered folder
  may be any `…\Linux`. Sharing refuses the data folder. The first-start screen names it.
- **Texts and docs**: two size lines in both languages, three unused keys removed, `docs/electron_packaging.md`.

- Implementation cycle: `Rework` (see `IR-002` in the revision record)
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-002`
- Related solution revision IDs: `SR-004`
- Related architecture-review revision IDs: `ARCH-REV-001`, `ARCH-REV-002`
- Related code-review revision IDs: `CRR-001`
- Related API/E2E and delivery revision IDs: `N/A`
- Triggering finding IDs: `CR-001`. In `IR-001`, the architecture review's Low finding F-003 (SR-003 named as
  baseline) was corrected in `requirements-doc.md` and `design-spec.md`.

## Routing Classification (Mandatory)

- Task size: `Medium`
- Architecture risk: `High`
- Design classification section: `design-spec.md`, "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale: one installer script and eight app source files with existing owners (Medium; the design counted seven). The installer
  decides whether an old uninstaller runs over the person's data, acts with elevation for all users, and can only be
  shown on Windows (High).
- Selected route: `Code Review`
- Lightweight implementation self-review completed for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`. The data is neither moved nor opened; electron-builder's
  templates are unchanged.

## Reviewed Behavior Implementation Trace

"Not run" means: not run on Windows.

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | New install goes into `App` | `installer.nsh`: `abtInstallFolder` from `customInit` (silent) and `abtFolderCheck` (pages); a refused folder stays as chosen | Compiled; not run |
| UC-002 | Data goes beside the program; the screen says where | `composeWindowsServices` → `windowsDistribution(profile, program folder)` → `WindowsSetup` → `WindowsFirstStartView.vue` | IMP-01, IMP-02, IMP-04 |
| UC-003 | App update of a copy in `X:\AutoByteus` keeps the data | `customInit` sets `X:\AutoByteus\App` → section `-abtOldCopy` → template's section "install" (finds no uninstaller) → `customInstall` deletes old files | Compiled; not run |
| UC-004 | Same, run by hand | Folder page → `App`; same section | Compiled; not run |
| UC-005 | All-users copy | Elevated run: section handles HKLM then HKCU and writes HKLM `InstallLocation` `…\App`. By hand: `customInit` says to update from the app and quits (silent: code 2) | Compiled; not run |
| UC-006 | Uninstall with Keep, and silent | Template removes `$INSTDIR` (`App`); `customUnInstall` removes `App` and an empty parent | Compiled; not run |
| UC-007 | Uninstall with removal | `customUnInstall` accepts any `…\Linux`, names the data folder, removes only empty folders | Compiled; not run |
| UC-008 | A copy elsewhere updates in place | No old layout, so the section does nothing | Compiled; not run |
| UC-009 | Data already set up | `WslHost.distribution()` accepts `<folder>\Linux` | IMP-01 |
| UC-010 | The data folder can't be shared | `WindowsSharedFolders.pick` / `record` → `distribution().folder` → `refusal` | IMP-01 |
| UC-011 | Resume keeps drive and folder | `preselect`: chosen, unfinished download, install drive, first that fits | IMP-01 |
| UC-012 | Busy file or interruption | New program goes to another folder; entry removed first; old files deleted last; `…\App` without `UninstallString` still counts as old | Compiled; not run |
| UC-013 | Test profile unchanged | `installFolder` is `null` for e2e | IMP-01 |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

### Where I read the design

- "All-users run" is tested as `$hasPerMachineInstallation == "1"`, not `$installMode`: with both registrations the
  template is still in current-user mode until inside section "install".
- The old folder is remembered per hive (two variables), so both copies' old files are deleted.
- HKLM `InstallLocation` is written only when HKLM has the old layout; the HKCU one is deleted only when HKCU has it.
- The trailing-backslash trim also applies to the folder page's choice.

## Key Files Or Areas

Under `autobyteus-web/`:

- `build/windows/installer.nsh` (start here), `build/scripts/build.ts` (comment only)
- `electron/launch-profile/windowsDistribution.ts`, `electron/application/composeWindowsServices.ts`
- `electron/windows/{wslHost,windowsSharedFolders,windowsSetup}.ts`, `electron/server/windowsServerManager.ts`
- `shared/windows.ts`, `components/windowsSetup/WindowsFirstStartView.vue`,
  `localization/messages/{en,zh-CN}/windowsSetup.ts`
- `docs/electron_packaging.md`
- New tests: `electron/launch-profile/__tests__/windowsDistribution.spec.ts`,
  `scripts/__tests__/build-release/windowsInstallerAppFolder.spec.ts`

## Important Assumptions

- electron-builder 25.1.8's template order: the `customHeader` section runs before "install", an empty
  `UninstallString` runs no uninstaller, the all-users run rereads HKLM `InstallLocation`, and `customInstall` runs
  after the files. The new spec reads the installed templates and fails when these change.
- The old program's files are those in the official Electron 38.1.2, 42.4.1 and 42.11.16 win32-x64 packages, as
  electron-builder renames them. The earliest desktop tags declare Electron `^38.1.2`.

## Known Risks

- The installer is unproven on Windows. A mistake there can lose data.
- U-1: importing WSL into a path with Chinese characters is untested. If it fails, that is a Design Impact.
- If removing the HKCU entry fails after HKLM's succeeded, "Nothing was changed" is not true of the registry
  (all-users run with a second copy; the design's step order).
- Accepted by the design: a taskbar pin of a moved copy opens nothing; after an interrupted first setup the one-time
  restart entry names the old program; a few old files can stay.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Bug Fix` with an approved behavior change
- Reviewed root-cause classification: `Missing Invariant`
- Reviewed refactor decision: `No Refactor Needed`
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`
- Evidence / notes: `App` and `Linux` appear in both the installer and the app, as the design allows; the new spec
  feeds the installer's words to the app's code and compares.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None` in app code. The installer's handling of old copies (one
  section, old-file deletion) is the design's stated one-time path, needed while copies of 1.5.22 or earlier exist.
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed: `Yes` (unused `win32` import; unused keys
  `windowsFirstStart.waitsForSpace`, `settings.agentRuntimes.signIn.waitingYourAutoByteus` and
  `settings.agentRuntimes.signIn.openScreen`; the uninstaller's fixed path). At `IR-001` this line was wrong: the two
  `signIn` texts, unread since `e1411a36ce`, were still there (CR-001), because I looked only at what my change made
  unused. Now every key of both message files has a reader (IMP-07) and each installer macro a caller (IMP-05).
- Dead code found elsewhere, added to `follow-ups.md`: `None`
- Shared structures remain tight: `Yes`
- Shared design guidance reapplied: `Yes`
- Deviations from a design principle: `None`
- Size guardrails: `Yes`. No changed source file is over 500 non-empty lines (`build.ts` 454, one comment line
  longer; `installer.nsh` 292). `installer.nsh` changes 221 lines, one over the 220 signal. Assessed, not split: 22 of
  them are one macro's file list and many are comments, `build.ts` names one include, and the design maps one file.
- Notes: `N/A`

## Persisted Data Transition Check

- Approved decision: `Directly Usable — No Migration`
- Design-spec decision reference: "Persisted Data / State Transition Decision"
- Implementation follows it without a migration or version-specific runtime fallback: `Yes`
- Direct-use evidence: `distribution()` reads the registered folder (IMP-01). With real data: not run.
- Deviation: `None`

## Environment Or Dependency Notes

- Worktree set up with `pnpm install --frozen-lockfile --offline`, `prepare:shared-types`, `nuxt prepare`. The
  untracked `autobyteus-application-*/dist/` folders come from that and are not committed.
- This Mac has no Windows, Wine or VM (Docker is not running), so the compiled installer was not executed.

## Test Impact Plan

Written before the first code change (base `f942368f1d`).

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `desktop-shell` | Folder rule, registration reading, first-start setup and screen, sharing rule, node info | 3: the fixed-folder refusal and the "outside its setup folder" error are replaced |
| `build-release` | The installer include and its static checks; a comment in `build.ts` | — |
| `updates` | The hooks an app update runs; `windowsInstallerUpdate.spec.ts` reads the include | — |
| `web-shell` | Two first-start texts change and three unused keys go, in both languages | — |
| `computers` | It owns the Shared folders page; which folders are refused changes. Its web tests only (see below) | 3 |
| `others` | Every ticket | — |

Unaffected areas:

- Server, runtimes, collaboration, apps, phone, mobile apps and `autobyteus-ts`: no server or package source changes;
  this is the Windows installer and the Windows desktop shell. That includes the server tests of `computers`.
- Kind 6 ("where data is stored") adds no group: what moves is the Windows folder of the WSL disk file, which no server
  read path opens by its Windows path.
- `extensions`: not picked; its one search hit is decided below.

Search, over `*.spec.ts`, `*.test.ts`, `*.mjs`, `*.ps1` and workflow files:

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| `windowsDistribution` (new required program folder), `WslHost` | `git grep -nE 'windowsDistribution\|WslHost\|wslHost'` | `windowsSetup.spec`, `wslHost.spec`; `windowsPortHolder.spec` (a process name only) |
| `distribution()` / `diskBytes` (gains `folder`; node info must not) | `git grep -nE 'distribution\(\|diskBytes'` | `wslHost.spec`, `windowsSetup.spec`, `WindowsServerManagerShutdown.spec`, `ExtensionsManager.spec`; one server test with an unrelated `diskBytes` variable |
| `refusal`, `WindowsSharedFolders`, `OURS` | `git grep -nE 'WindowsSharedFolders\|windowsSharedFolders\|windowsShare'` | `windowsStorage.spec`, `windowsSharedFoldersStore.spec`, `WindowsSetup.spec` (mocks the store) |
| `composeWindowsServices` | `git grep -n composeWindowsServices` | `windowsIpc.spec` |
| `WindowsDrive`, `windowsFirstStart.size`/`sizeLocked`/`waitsForSpace` | `git grep -nE 'WindowsDrive\|windowsFirstStart\|waitsForSpace'` | `WindowsSetup.spec` (drive data; no assertion on the changed texts) |
| `installer.nsh` | `git grep -n 'installer\.nsh'` | `windowsInstallerPerUser.spec`, `windowsInstallerUpdate.spec` |
| `X:\AutoByteus`, `AutoByteus\Linux` (old folder shape) | `git grep -nE ':\\AutoByteus\|AutoByteus\\Linux'` | the specs above |

Coverage decisions:

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `electron/launch-profile/__tests__/windowsDistribution.spec.ts` | `desktop-shell` | `Add` | REQ-002, UC-013 | The folder rule had no test of its own: install folder, other drive, not `App`, e2e |
| `electron/windows/__tests__/desktop-shell/windowsSetup.spec.ts` | `desktop-shell` | `Needs Update` | REQ-002, REQ-003, REQ-010 | New argument; the install drive is proposed; each drive carries its folder |
| `…/desktop-shell/wslHost.spec.ts` | `desktop-shell` | `Needs Update` | REQ-007 | `distribution()` returns `folder`; a `Linux` in another folder is accepted, other shapes refused |
| `…/desktop-shell/windowsStorage.spec.ts` | `desktop-shell` | `Needs Update` | REQ-008, AC-012 | `refusal` takes the data folder; reading it can fail |
| `components/windowsSetup/__tests__/desktop-shell/WindowsSetup.spec.ts` | `desktop-shell` | `Needs Update` | REQ-010, AC-013 | The screen names the folder, per drive too, in both languages |
| `electron/server/__tests__/WindowsServerManagerShutdown.spec.ts` | `desktop-shell` | `Needs Update` | design "Derived consumers" | `info()` must not send `folder` |
| `electron/application/__tests__/desktop-shell/windowsIpc.spec.ts` | `desktop-shell` | `Still Valid` | — | Builds the services; asks for a pick only from a foreign window, refused before any lookup |
| `electron/windows/__tests__/desktop-shell/windowsPortHolder.spec.ts` | `desktop-shell` | `Still Valid` | — | `WslHost.exe` is a process name |
| `scripts/__tests__/build-release/windowsInstallerPerUser.spec.ts` | `build-release` | `Needs Update` | REQ-001, REQ-006 | `customInit` gains a second text; the folder page now sets `$INSTDIR` |
| `scripts/__tests__/build-release/windowsInstallerAppFolder.spec.ts` | `build-release` | `Add` | REQ-001, REQ-004 to REQ-007, REQ-009, REQ-011, REQ-013 | Program in `App` and data never touched: a subject of its own, not "per user" |
| `electron/updater/__tests__/windowsInstallerUpdate.spec.ts` | `updates` | `Still Valid` | — | The first lines of `customInit` and the single `SetSilent` stay |
| `stores/__tests__/computers/windowsSharedFoldersStore.spec.ts` | `computers` | `Still Valid` | — | Codes and store unchanged; the path is sample data |
| `components/settings/sharedFolders/` tests | `computers` | `Still Valid` | — | The page is unchanged |
| `components/settings/__tests__/extensions/ExtensionsManager.spec.ts` | `extensions` | `Still Valid` | — | Node info keeps its shape |
| `localization/messages/__tests__/` | `web-shell` | `Still Valid` | — | Catalog-wide checks; no key they name changes |

- Selected to run: IMP-01 (all Electron main tests), IMP-02 (web tests of the picked groups).
- `IR-002` (two keys removed): `git grep -e waitingYourAutoByteus -e signIn.openScreen` finds no test or source
  naming them. No group added and no test added, changed or moved; IMP-02 reruns with the catalog tests.

### Group Evaluation

| Group | Test Files Before → After | Answer | Reason |
| --- | --- | --- | --- |
| `desktop-shell` | 67 → 68 | Still one feature | The added file tests the launch profile's data folder rule, which the group's definition names; the others only change |
| `build-release` | 87 → 88 | Still one feature | The added file checks the Windows installer include, as `windowsInstallerPerUser.spec` in the same group does |

## Checks Run

Evidence files are in `evidence/`, committed with this handoff.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `pnpm -C autobyteus-web test:electron --run --maxWorkers=2` | `5324621805` | macOS 26.7.5 arm64, Node 22.23.1 | `autobyteus-web/electron/**` | REQ-002, REQ-003, REQ-008, REQ-010; UC-009 to UC-013 | Pass | `IMP-01-electron-tests.log` | `Tests  772 passed (772)` |
| IMP-02 | `test:nuxt` on the 122 web test files of the picked groups | `1abceaca61` | same | `components/windowsSetup`, `localization`, `build/` (through the installer specs) | REQ-001, REQ-004 to REQ-007, REQ-009 to REQ-011; AC-013 | Pass | `IMP-02-web-tests.log` | `Tests  888 passed \| 2 skipped (890)` |
| IMP-03 | Real installer and uninstaller compiled around a dummy app, then one broken copy per hook | `9530cb48ce` (`build/` unchanged since) | same, electron-builder 25.1.8, Electron 42.11.16 | `build/windows/installer.nsh`, `build.ts` `nsis` options | design Guidance (compile) | Pass | `IMP-03-installer-compile.sh`, `.log` | `real exit 0`; six `ctl-… exit 1`; `customHeader` at line 120 before `Section "install"` at 168 |
| IMP-04 | First-start screen rendered with its real components and messages | `1abceaca61` (same screenshots, byte for byte) | headless Chrome 159 | `WindowsSetup.vue`, `WindowsFirstStartView.vue`, `windowsSetup` texts | REQ-010, AC-013 | Pass | `IMP-04-first-start-view.mjs`, `.log`, six `IMP-04-*.png` | `PASS [` with six states; `errors: []` |
| IMP-05 | Typecheck, test catalog, module cycles, licensing, artifact hygiene, secrets, three web guards, unused symbols | `5324621805` | macOS 26.7.5 arm64, Node 22.23.1 | whole change | — | Pass | `IMP-05-static-checks.log` | `[typecheck] PASS` (84 test-file errors = baseline); `no new reciprocal folder pair`; `secret gate: PASS` |
| IMP-06 | Break what the new tests guard, one rule at a time | app: `be58de5db5`; installer: `9530cb48ce` | same as IMP-01 | the new and changed specs | REQ-002, REQ-003, REQ-005, REQ-008, REQ-011 | Pass | `IMP-06-test-controls.log` | each break fails a test; the first `app-word` line shows the gap that was then fixed |
| IMP-07 | Readers of every key of both `windowsSetup` message files; localization and web guards; typecheck | `1abceaca61` | same as IMP-01 | `localization/messages/{en,zh-CN}/windowsSetup.ts` | CR-001 | Pass | `IMP-07-unused-texts.log` | before: `2 with no reader`; after: `0 with no reader`; three guards `Passed`; `[typecheck] PASS` |

- Rerun after CR-001: IMP-02, IMP-04, IMP-07. The others stand: no Electron file imports the web messages (IMP-01,
  IMP-06), `build/` is unchanged (IMP-03), and IMP-05's other checks don't read what two removed lines change.
- Base merged this round: `No` (0 commits behind the local `origin/personal`; not fetched).
- Not run, and why:
  - **Any installer or uninstaller behaviour on Windows.** This includes the design's reproduction
    (`evidence/control/`), which the design asks to start from: I ran it neither before nor after. The failure before
    rests on the designer's runs on 1.5.21 and 1.5.22. Running it needs a Windows runner, so a pushed throwaway
    branch, and I don't push without the user's word. The user's own PC is off limits.
  - AC-001 to AC-006, AC-009 to AC-011 and AC-014 to AC-018 (API/E2E, Windows runners).
  - A real WSL import into the chosen folder (AC-007, U-1).
  - A full `build:electron:windows`. Server tests (no server code changed). Web tests outside the picked groups.
    Browser probes (none reaches the changed code).

## Frontend Rendered-Result Check

- Affected surfaces / journeys: the Windows first-start screen: size line, the line while downloading, drive choice.
- References: requirements "UI, Interaction, And Experience Requirements" (texts only, no Product design); design
  "Texts".
- Existing design system reviewed: the screen's own classes; the folder line in the drive list has the style of the
  reason line.
- Rendered surface: `TESTING.md` names no preview for this Windows-only screen, so the real components and messages
  with a stubbed desktop bridge in headless Chrome (ticket 840's harness, adapted).
- Inspected: English and Chinese; 1024×640 and 440×720; a long path without spaces, one with spaces, one in Chinese;
  a disabled drive with its reason; the locked line; Change by keyboard, arrow keys between drives.
- Found and corrected: the drive list split words in the middle (`break-all`). It now uses `break-words`, which
  needed `min-w-0` on the fieldset, or the list scrolled sideways at 440 px (`5fdaf4445b`).
- Limits: not seen in the packaged Windows app or with Windows fonts; no screen reader.

## Downstream Coverage Hints / Suggested Scenarios

- Start with the design's reproduction against this installer (AC-001, AC-002). For the `--updated /S` cases an
  installer compiled around a dummy app on the runner, as IMP-03 does, is enough and much quicker than a full build.
  `pnpm release:test --ref <branch>` builds the real one and publishes nothing (`RELEASE.md`).
- Try U-1 early: a first setup into a folder with a space and Chinese characters (AC-007). A failure changes design.
- After an update, check that `UninstallString` and `QuietUninstallString` exist again and the listed uninstaller
  works: the section deletes them and relies on the template to write them back. Without them a person can't
  uninstall.
- Run the installer by hand twice over an old copy and confirm there is no `App\App` (AC-004): people reinstall.
- All-users copies (AC-009, AC-010): the installer offered "all users" until 1.5.17.
- End the installer once `App\AutoByteus.exe` exists, then update again (AC-015): a PC can go off during an update.
- Release text for delivery (REQ-012, AC-019), from the design: "Windows: if AutoByteus is installed in a folder such
  as `D:\AutoByteus`, update to this version before you uninstall. In earlier versions, uninstalling or updating could
  delete your agents, chats and settings from that folder. From this version on, the app is in its own `App` folder and
  your data stays." It asks the user to act, so it belongs under `## What you need to do` in `release-notes.md`
  (`RELEASE.md`). The packaging doc carries the advice and layout. No release without the user's word.

## API / E2E / Executable Coverage Investigation And Execution Still Required

- Windows runner checks: AC-001 to AC-006, AC-009 to AC-011, AC-014 to AC-018, and one real import per kind of path
  (AC-007).
- AC-009's refused-permission step needs an account without administrator rights; where that can't be done, the
  requirements ask for an evidence decision.
