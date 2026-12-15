# Implementation handoff — autobyteus-843 round 1 (Windows installs for the current user only)

**Implemented and checked on macOS; ready for source review (Small / High).** Source at `9e0d97bc5e` on the rename commit `3da850f932`, branch `codex/autobyteus-843-windows-per-user-install`, base `940936fd26`, not pushed. **Nothing has run on Windows**: how the installer behaves (pages, elevation, the go-back, leftovers) is open until the isolated Windows runners run AC-1…AC-6. The founder's PC is untouched.

## Upstream Artifact Package

All in `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-843-windows-per-user-install/tickets/in-progress/autobyteus-843-windows-per-user-install`.

- Upstream review applicability and handoff-rule result: independent architecture review selected (Small / High). ARCH-REV-001 Fail (AR-001), resolved in SR-002; ARCH-REV-002 Pass, 10/10, at `cf2681ac66`; the reviewer routed implementation.
- Requirements doc: `requirements-doc.md` (UC-1…4, REQ-1…7, AC-1…7, DEC-1…4; Approved).
- Investigation notes: `investigation-notes.md` (P-1…P-6).
- Solution revision record: `solution-revision-record.md` (SR-001, SR-002).
- Design spec: `design-spec.md` ("Changes", "Walk", "Tests").
- Supplemental task artifacts: `evidence/P-2-folder-acl.txt`, `handoff-design.md`.
- Design review report: `design-review-report.md`. Architecture review revision record: `architecture-review-revision-record.md`.
- Triggering rework report: N/A.

## Current Implementation Summary

One NSIS include, renamed `build/windows/uninstall.nsh` → `build/windows/installer.nsh` (pure rename, `3da850f932`, with the doc and spec references), now holds the installer's hooks:

- **`customInstallMode`** (REQ-1): inside `!ifndef BUILD_UNINSTALLER`, `StrCpy $isForceCurrentInstall "1"`. The install-mode page picks the current user and skips itself; the uninstaller keeps the template's choice.
- **`customInit`** (REQ-4, REQ-5): the 840 `isUpdated` → `SetSilent silent` stays first; then, when `$hasPerMachineInstallation == "1"` and not `isUpdated` and not `UAC_IsInnerInstance`: a MessageBox then `Quit`, or, when silent, `SetErrorLevel 2` then `Quit`.
- **`customPageAfterChangeDir`** (REQ-2): a plain `Page custom abtFolderCheck` (creator only). It probes a local copy of `$INSTDIR` joined as `instFilesPre` joins it, with `.autobyteus-write-check`, removes what the probe made, and on refusal shows the message, `SendMessage $HWNDPARENT 0x408 -1 0`, `Abort` (last). On success it only `Abort`s. Skipped when `isUpdated`.
- `build.ts`: comments and the `include` path only (REQ-7).
- `release-notes.md` in the ticket folder: the DEC-2 line, verbatim, under `## What you need to do`.
- Implementation cycle: `Initial`. Implementation revision record: [implementation-revision-record.md](implementation-revision-record.md). Current ID: `IR-001`.
- Related: SR-001, SR-002; ARCH-REV-001, ARCH-REV-002; CRR, API-REV, DR: N/A. Triggering findings: N/A.

## Routing Classification (Mandatory)

- Task size: **Small**. Architecture risk: **High**.
- Design classification section / evidence reference: design-spec.md header; ARCH-REV-002.
- Classification confirmed or changed: **Confirmed**. One include and comments in `build.ts`; no app, server or data change. High because every Windows install now goes through hooks whose page and elevation order matter.
- Selected route: **Code Review** (rule: architectural risk High).
- Lightweight implementation self-review: Not Applicable (the route is Code Review).
- New design impact or escalation trigger: **None.** Notes where I chose within the design are under "Important Assumptions".

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-1, REQ-1, AC-1 | Fresh install: no install-mode page, HKCU only, no elevation | `customInstallMode` → `$isForceCurrentInstall` → the template's page PRE sets per-user and aborts | Compiled into the installer (IMP-01), structure read (IMP-02). **Not run on Windows.** |
| REQ-2, AC-2 | The folder stays choosable; an unwritable one is refused in plain words and the folder page returns, nothing left | `abtFolderCheck` in `customPageAfterChangeDir` | Compiled; go-back read in the NSIS source (IMP-05). **Not run on Windows.** |
| UC-2, REQ-3, AC-3 | A per-user update is silent, in place, no prompt | 840's `customInit` silencing and `quitAndInstall(true, true)`, unchanged; per-user registration needs no elevation | Unchanged code; **runner** |
| UC-3, REQ-4, AC-4 | An all-users copy's update goes on as today | `customInit` skips the refusal on `isUpdated` and on `UAC_IsInnerInstance` | Conditions tested (IMP-02). **Runner** (stable v1.5.17 installer, "for all users") |
| REQ-5, AC-5 | A hand-run installer over an all-users copy quits before any change, with the text; a silent run exits 2 | `customInit` refusal | Conditions and text tested; compiled. **Runner** |
| UC-4, REQ-6, AC-6 | Uninstall unchanged | `customUnInstall` untouched; `customInstallMode` is not built into the uninstaller pass | Control: the failure comes after the uninstaller pass finished (IMP-01). **Runner** |
| REQ-7, AC-7 | macOS and Linux build config unchanged | `build.ts` | Outside the `nsis` block byte-identical; inside, only the include path (IMP-04) |
| DEC-2 line | Beta release-notes line | `release-notes.md` | Written; delivery uses it (RELEASE.md "Beta notes with a user action") |

- Changes stayed within the requirements doc's Scope Guardrail: **Yes**.

## Key Files Or Areas

`autobyteus-web/build/windows/installer.nsh`; `autobyteus-web/build/scripts/build.ts` (nsis block); `autobyteus-web/scripts/__tests__/build-release/windowsInstallerPerUser.spec.ts` (new); `autobyteus-web/electron/updater/__tests__/windowsInstallerUpdate.spec.ts` (updated); `autobyteus-web/docs/electron_packaging.md` (the path only); `release-notes.md`, `follow-ups.md`.

## Important Assumptions

Where I chose inside the design:

- **The message says `Settings > Apps`, not `Settings → Apps`.** NSIS may read a script without a byte order mark as ANSI, so the include stays ASCII (a test holds that). Same words otherwise.
- **`${If} ${Silent}` instead of `IfSilent` with labels.** Same effect, no label to name.
- **The page's variables** (`abtTarget`, `abtExisted`, `abtFound`) are declared inside the macro, so they exist only in the installer pass: declared at the top of the include they would be unused in the uninstaller pass and NSIS would warn (warnings are errors here).
- **The probe also writes one byte** (`FileWrite`) before it deletes the file, and any error in create, open, write or delete is a refusal.
- **The rename was committed alone** (`3da850f932`, similarity 100%, no content change), so the file's history follows it; the hooks come in `9e0d97bc5e`.

Limits of the design that I found, none changes the design:

- **A nested missing path:** `CreateDirectory` also creates missing parents. The probe removes only the target folder, so an empty parent it made (for example `D:\New` for `D:\New\AutoByteus`) stays. The install would have created it anyway.
- **Two undocumented command-line flags.** The template's `initMultiUser` lets `/allusers` set `$hasPerMachineInstallation` to 1 and `/currentuser` set it to 0 for the run. So `/allusers` is refused with the all-users text although no copy exists, and `/currentuser` over an all-users copy skips the refusal (two copies). `/allusers` also outranks `customInstallMode` in the page. Nobody passes these by default; the Settings uninstall uses `/allusers` on the uninstaller, which has no `customInit`.
- **A silent run takes the registry's mode.** With both a per-user and an all-users copy present, an update takes per-user (the template's default), as for every silent electron-builder update.
- **The refusal is decided at `.onInit`,** before any page, as designed.

## Known Risks

- **The go-back (AC-2) is the one thing no macOS check shows.** NSIS 3.04's source says it works for a `Page custom` creator: the nested message returns at once but leaves `m_delta` at -1, and the creator's `Abort` then moves back one page (IMP-05). It rests on `Abort` being the last statement. The Windows runner proves it.
- Elevation of an all-users update (AC-4) and the uninstall of that copy (AC-6) are the template's own paths, read in the design and by the reviewer, not run here.

## Task Design Health Assessment Implementation Check

- Reviewed change posture / root-cause classification / refactor decision: as design-spec.md (no refactor; the include already existed).
- Implementation matched the reviewed assessment: **Yes**. Challenged as `Design Impact`: No.
- Notes: nonempty lines of `installer.nsh` 46 → 116 (hooks added, `customUnInstall` unchanged); `build.ts` 450 → 453 (comments, one path); the new spec 84 lines.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: **None**. The all-users update path is not a shim: it is the template's own behavior, kept (DEC-3).
- Legacy old-behavior retained in scope: **No**.
- Dead code in the touched files and modules removed (Core Principle 17): **Yes**. The 840 spec's exact three-line assertion is replaced.
- Dead code found elsewhere, added to `follow-ups.md`: **FU-843-02** (`autobyteus-web/dist-scripts/build.js`, a stale tracked compiled copy).
- Shared structures remain tight: **Yes**.
- Canonical shared design guidance was reapplied during implementation: **Yes**.
- Deviations from a design principle decided during implementation: **None.**
- Changed source files within size guardrails: **Yes** (no source file over 500 lines touched; no changed-line delta over 220 in one source file).

## Persisted Data Transition Check

- Approved decision: **Not Affected.** The installer registers and writes files only; Keep stays the default at uninstall, so agents, chats and settings in `%APPDATA%` and the WSL distribution are untouched.
- Implementation follows the approved decision without a migration: **Yes**.

## Environment Or Dependency Notes

- A fresh worktree: `pnpm install --frozen-lockfile --offline` (from the local store, nothing downloaded), `pnpm -C autobyteus-web prepare:shared-types`, `pnpm -C autobyteus-web exec nuxt prepare`. They left untracked `autobyteus-application-backend-sdk/dist/` and `autobyteus-application-sdk-contracts/dist/`: never `git add` them.
- macOS 26.5.2 arm64, Node 22.23.1, electron-builder 25.1.8, NSIS 3.0.4.1 (electron-builder's cache, copied to a scratch folder). `env -i` with scratch HOME and TMPDIR; load 40–85.
- Uncommitted files of other roles in this worktree (`architecture-review-revision-record.md`, `design-review-report.md`, `handoff-design.md`) are not mine and were not committed by me.

## Test Impact Plan

Written before the first code change (see the version of this file at `cf2681ac66` plus the file as first written); it did not grow.

| Group | Reason | Cross-cutting kind |
| --- | --- | --- |
| `build-release` | The NSIS include and `build.ts`'s `nsis` options are packaging inputs; the new installer spec belongs in `autobyteus-web/scripts/__tests__/build-release/` | — |
| `updates` | 840's `windowsInstallerUpdate.spec.ts` asserted the exact `customInit` body and read the include's path; both change | 3: a behavior replaced (`customInit` gains the refusal) |
| `others` | Every ticket | — |

Unaffected areas:

- No app, server, data or phone code changes (only `build/windows/*.nsh`, `build.ts` comments, one doc path, ticket documents): `desktop-shell`, `computers`, `server-lifecycle`, `migrations`, every server and runtime group.
- macOS and Linux packaging is not touched (REQ-7, checked by the build config diff): the rest of `build-release` (node-test, scripts, Python, server units, WSL image tests) reads nothing this change touched.

Search:

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| `uninstall.nsh` (renamed) | `grep -rIl "uninstall\.nsh" . --exclude-dir=node_modules` | `windowsInstallerUpdate.spec.ts`; `build.ts`; `docs/electron_packaging.md` (3 places); closed tickets' records |
| `customInit` body | `grep -rIn "customInit" autobyteus-web scripts` | the same spec |
| `nsis` block of `build.ts` | `grep -rIln "nsis\|NSIS" autobyteus-web scripts .github` (tests only) | `wslLayerBundle.spec.ts` slices `build.ts` from `'  win: {'` to `'  nsis: {'` (that line is unchanged) |
| install-mode page, `/allusers`, `perMachine`, `consent.exe` | `grep -rIln` over `autobyteus-web scripts .github` | no test of installer pages; the Windows runner cases are API/E2E's |
| `dist-scripts/build.js` | `git ls-files` | stale compiled copy, no reader (FU-843-02) |

Coverage decisions:

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `electron/updater/__tests__/windowsInstallerUpdate.spec.ts` | `updates` | Needs Update (done) | REQ-3, REQ-4; 840 AC-11 | The silencing is "first, once, guarded by `isUpdated`"; the path follows the rename |
| `scripts/__tests__/build-release/windowsInstallerPerUser.spec.ts` (6 cases) | `build-release` | Add (done) | REQ-1, 2, 4, 5, 6; AC-1, 2, 5 (structure), AC-7 | Each hook's lines, order and guards; the include stays ASCII; `build.ts` keeps its options |
| `wslLayerBundle.spec.ts` | `build-release` | Still Valid | — | Reads `build.ts` up to `nsis: {` |
| other `updates` and `build-release` tests | | Still Valid | — | No name they use changes |

- Selected to run: IMP-01…IMP-04 below.

## Checks Run

Evidence files are in `evidence/`; each starts with its check ID and a header of command, commit, environment and date.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `nsis-compile.sh`: electron-builder 25.1.8 compiles the installer around a dummy app with the real include and the real `nsis` options read from `build.ts`, then three copies with one misspelled flag each | `9e0d97bc5e`, no uncommitted source | macOS 26.5.2 arm64, Node 22.23.1 | `installer.nsh`, `build.ts` `nsis` block | REQ-1, 2, 4, 5, 6 | Pass | [log](evidence/IMP-01-installer-compile.log) · [script](evidence/IMP-01-installer-compile.sh) | "real exit 0" (warnings are errors); `ctl-init`: "Error in macro customInit"; `ctl-mode`: "Error in macro customInstallMode", with "ctl-mode: uninstaller pass compiled and signed (skipped)" (the guard); `ctl-page`: "resolving create-page function" |
| IMP-02 | `mutate.py`: both specs against the include as before this ticket (from the ticket base) and six one-rule mutations; the real file is restored and compared | `9e0d97bc5e` | as above | the two installer specs | REQ-1, 2, 4, 5, 6 | Pass | [log](evidence/IMP-02-spec-mutations.log) · [script](evidence/IMP-02-spec-mutations.py) | V0 "4 failed \| 2 passed (6)"; each of V1…V6 fails exactly the case that owns the rule; "restored identical: True" |
| IMP-03 | `groups.sh`: `updates` Electron, `updates` + `build-release` web, `others` tree tests | `9e0d97bc5e` | as above | the catalog groups picked | REQ-3, 4, 7 | Pass | [log](evidence/IMP-03-groups.log) | Electron "282 passed (282)"; web "185 passed \| 1 skipped (186)"; tree "# pass 116" |
| IMP-04 | `gates.sh`: web typecheck, web and localization guards, literals, test catalog, module cycles (`--ticket`), licensing, hygiene, build.ts outside `nsis` | `9e0d97bc5e` | as above | the repository's gates | REQ-7 / AC-7 | Pass | [log](evidence/IMP-04-gates.log) | typecheck "production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)"; both guards "Passed"; "3619 test files in 65 groups ... OK"; "no new reciprocal folder pair"; "outside the nsis block identical: true" |
| IMP-05 | Read NSIS 3.04 `Ui.c` and `script.cpp` for the go-back (not run) | — | — | the page navigation the creator relies on | AC-2 | Read | [note](evidence/IMP-05-nsis-go-back-source-read.md) | "returns at l.546", "goto nextPage" with `m_delta` -1 |

- Base merged this round: **No.**
- **Not run, and why:** anything on Windows or a Windows runner (AC-1…AC-6: left to API/E2E); the Windows build (`build-windows`), which compiles the same include with the real installer icon; the server typecheck (no server file touched); the rest of `build-release` (nothing it reads changed).

## Frontend Rendered-Result Check

Not Applicable: no app screen changes. The installer's pages are Windows', checked on the runner (AC-1, AC-2).

## Downstream Coverage Hints / Suggested Scenarios

The design's Tests section lists the runner cases. What to watch for:

- **AC-1:** the pages seen are welcome → folder → install → finish; no install-mode page; HKCU `Uninstall` entry only; no `consent.exe`.
- **AC-2:** `C:\Program Files\AutoByteus` shows "AutoByteus can't install in this folder without administrator rights…" and the folder page returns (check the page, and that Back and Next still work); no `.autobyteus-write-check`, no `AutoByteus` folder, no HKCU key, no files. Also a folder that does not exist yet, and a path two levels below an existing one (an empty parent may remain).
- **AC-4:** use the released stable v1.5.17 installer, "for all users", then update through the app: one prompt, new version in HKLM and on disk, the app reopens, data kept.
- **AC-5:** the new installer by hand over that copy: the text, then quit, with HKLM and files unchanged. A silent run (`/S`) exits 2. After uninstall with Keep, the new installer goes in per-user and opens with the data. Optional: `/allusers` and `/currentuser` behave as listed under "Important Assumptions".
- **AC-6:** the per-user uninstall asks for no elevation; the all-users copy from AC-4, once updated, uninstalls from Settings → Apps with a prompt.
- The founder's PC: nothing installed or changed there without his word (his copy is all-users; switching it is his choice, DEC-3).

## API / E2E / Executable Coverage Investigation And Execution Still Required

Yes: AC-1…AC-6 on the isolated Windows runners. After the merge, the release's own `build-windows` job compiles the include once more with the real icon.

---

# Round 2 (IR-002): change 6, Tailscale recognition (UC-5, REQ-8, AC-8) — IN PROGRESS

Routed by the Architecture Reviewer after ARCH-REV-004 (Pass, 10/10, SR-004 at `2bc38ab5ac`). Small / High as designed. The installer part above is unchanged and passed code review (CRR-001).

## Test Impact Plan, change 6 (written before the code)

| Group | Reason | Cross-cutting kind |
| --- | --- | --- |
| `remote-access` | The classifier, `node-network-service.ts` and the doc are this feature's; `tests/unit/remote-access/network-interface-classifier.test.ts`, `node-network-service.test.ts`, `vpn-facts.test.ts`, and the e2e routes in `tests/e2e/remote-access/` | 3: a behavior replaced (a `100.64/10` address with a hardware address is no longer excluded when it has a Tailscale mark) |
| `node-access` | `tailscaleInterfaceAddresses` feeds admission's facts (`tailscaleAddresses`); `tests/unit/node-access/network-admission.test.ts` and the e2e model read them | — |
| `remote-collaboration` | `tests/unit/private-network/provider-switch.test.ts` builds a `NodeNetworkService` (search hit) | — |
| `others` | Every ticket | — |

Unaffected: the web phone groups and `desktop-shell` (the node's report keeps its shape; the desktop is not changed); the installer groups of round 1 (`build-release`, `updates`) read nothing change 6 touches.

Search (names removed or renamed, changed owners):

| Name Or Owner | Tests Found |
| --- | --- |
| `listTailscaleRangeTunnelAddresses` (renamed `listTailscaleRangeAddresses`) | `network-interface-classifier.test.ts` (import, one case); `node-network-service.ts` (its one caller) |
| `tailscaleInterfaceAddresses`, `tailscaleNetworks` (local set goes) | `node-network-service.test.ts` "M-6: admission facts…" (IPv4 and IPv6 of the Tailscale interface) |
| "excluded: `100.64/10` with a hardware address" (the old rule) | classifier test "an unconfirmed 100.64/10 tunnel address … carrier-grade NAT"; `docs/features/remote_access.md` rules 1 and 2 |
| `reverseLookup` call list | `node-network-service.test.ts` "looks up reverse names only for 100.64/10 tunnel addresses" |

Coverage decisions:

| Test Path Or Case | Group | Decision | AC | Reason |
| --- | --- | --- | --- | --- |
| classifier: carrier-grade NAT case | `remote-access` | Still Valid (no marks → excluded) | AC-8 | stays; the rename follows |
| classifier: founder's mirrored shape, `.ts.net` only, IPv6 only, interface name, CGNAT without a mark, NetBird-like `wt0`, first-confirmed-wins, `%zone`, helper | `remote-access` | Add | AC-8 | the new rules |
| classifier: lookup list for `100.64/10` with and without a hardware address | `remote-access` | Add | AC-8 | one lookup each |
| service: lookup list; the helper through admission facts | `remote-access` | Needs Update + Add | AC-8 | the old title says "tunnel addresses" only |
| `network-admission.test.ts`, `provider-switch.test.ts`, `vpn-facts.test.ts`, e2e | `node-access`, `remote-collaboration`, `remote-access` | Still Valid | — | no name they use changes |
