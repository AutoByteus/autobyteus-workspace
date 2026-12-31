# Implementation Handoff

autobyteus-1049: on Windows the program goes into its own `App` folder, and the person's data stays beside it.

## Upstream Artifact Package

All in `tickets/in-progress/autobyteus-1049-windows-app-folder/`.

- Upstream review applicability and handoff-rule result: independent architecture review selected (Medium / High);
  passed in round 2 (ARCH-REV-002, SR-004).
- Requirements doc: `requirements-doc.md`
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md`
- Design spec: `design-spec.md`
- Supplemental task artifacts: `evidence/` (the design's reproduction), `follow-ups.md`
- Design review report: `design-review-report.md`
- Architecture review revision record: `architecture-review-revision-record.md`
- Triggering rework report: `N/A`

## Routing Classification (Mandatory)

- Task size: `Medium`
- Architecture risk: `High`
- Design classification section: `design-spec.md`, "Task Size And Architectural Risk"
- Classification confirmed or changed: to be confirmed after implementation

## Test Impact Plan

Written before the first code change (base `f942368f1d`).

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `desktop-shell` | Folder rule, registration reading, first-start setup and screen, sharing rule, node info | 3: the fixed-folder refusal and the "outside its setup folder" error are replaced |
| `build-release` | The installer include and its static checks; a comment in `build.ts` | — |
| `updates` | The hooks an app update runs; `windowsInstallerUpdate.spec.ts` reads the include | — |
| `web-shell` | Two first-start texts change and one unused key goes, in both languages | — |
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
| `electron/launch-profile/__tests__/windowsDistribution.spec.ts` | `desktop-shell` | `Add` | REQ-002, UC-013 | The folder rule has no test of its own: install folder, other drive, not `App`, e2e |
| `electron/windows/__tests__/desktop-shell/windowsSetup.spec.ts` | `desktop-shell` | `Needs Update` | REQ-002, REQ-003, REQ-010 | New argument; the install drive is proposed; each drive carries its folder |
| `…/desktop-shell/wslHost.spec.ts` | `desktop-shell` | `Needs Update` | REQ-007 | `distribution()` returns `folder`; a `Linux` in another folder is now accepted, other shapes still refused |
| `…/desktop-shell/windowsStorage.spec.ts` | `desktop-shell` | `Needs Update` | REQ-008, AC-012 | `refusal` takes the data folder; reading it can fail |
| `components/windowsSetup/__tests__/desktop-shell/WindowsSetup.spec.ts` | `desktop-shell` | `Needs Update` | REQ-010, AC-013 | The screen names the folder, per drive too, in both languages |
| `electron/server/__tests__/WindowsServerManagerShutdown.spec.ts` | `desktop-shell` | `Needs Update` | design "Derived consumers" | `info()` must not send `folder` |
| `electron/application/__tests__/desktop-shell/windowsIpc.spec.ts` | `desktop-shell` | `Still Valid` | — | Builds the services; asks for a pick only from a foreign window, refused before any lookup |
| `electron/windows/__tests__/desktop-shell/windowsPortHolder.spec.ts` | `desktop-shell` | `Still Valid` | — | `WslHost.exe` is a process name |
| `scripts/__tests__/build-release/windowsInstallerPerUser.spec.ts` | `build-release` | `Needs Update` | REQ-001, REQ-006 | `customInit` gains a second text; the folder page now sets `$INSTDIR` |
| `scripts/__tests__/build-release/windowsInstallerAppFolder.spec.ts` | `build-release` | `Add` | REQ-001, REQ-004, REQ-005, REQ-011, REQ-012 | Program in `App` and data never touched: a subject of its own, not "per user" |
| `electron/updater/__tests__/windowsInstallerUpdate.spec.ts` | `updates` | `Still Valid` | — | The first lines of `customInit` and the single `SetSilent` stay |
| `stores/__tests__/computers/windowsSharedFoldersStore.spec.ts` | `computers` | `Still Valid` | — | Codes and store unchanged; the path is sample data |
| `components/settings/sharedFolders/` tests | `computers` | `Still Valid` | — | The page is unchanged |
| `components/settings/__tests__/extensions/ExtensionsManager.spec.ts` | `extensions` | `Still Valid` | — | Node info keeps its shape |
| `localization/messages/__tests__/` | `web-shell` | `Still Valid` | — | Catalog-wide checks; no key they name changes |

- Selected to run: see Checks Run.

### Group Evaluation

To be filled when the tests are in place.
