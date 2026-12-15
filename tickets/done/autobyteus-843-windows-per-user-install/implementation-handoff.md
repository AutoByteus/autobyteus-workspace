# Implementation handoff — autobyteus-843

**Current: [IR-004, ticket round 2](#ir004).** Changes 1–6 shipped in beta.2; IR-001…003 and their validation limits below describe ticket round 1 at the time, not the current handoff. CRR-003 passed IR-003 (10/10; CR-2 resolved).

**Round 1 (below) passed code review (CRR-001). Round 2 (change 6, IR-002) starts at "# Round 2" further down; CRR-002 failed it on CR-2 and Round 3 (IR-003) is the current state of change 6.**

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

# Round 2 (IR-002): change 6, Tailscale recognition (UC-5, REQ-8, AC-8)

**Superseded by Round 3 for change 6 (CRR-002 `Fail` on CR-2).** Implemented and checked on macOS at the time. Source at `92f464617c` (tests, code and the two rule docs in one commit), on top of round 1 (`3da850f932`, `9e0d97bc5e`; CRR-001 Pass), branch `codex/autobyteus-843-windows-per-user-install`, base `940936fd26`, not pushed. **Not shown here:** a phone reaching the node over a real tailnet (AC-8 says so too: no tailnet on a runner); what the Windows app's Phone Setup then offers is for the founder's PC after the beta, with his word.

## Upstream Artifact Package

Same ticket folder as round 1. New since round 1: SR-003 (UC-5, REQ-8, DEC-5), SR-004 (ARCH-REV-003 Fail, AR-002 one owner of Tailscale's ranges and of the per-interface check, AR-003 the header; resolved), ARCH-REV-004 Pass 10/10 at `2bc38ab5ac`; `evidence/FU-843-01-tailscale-greyed.txt` (the founder's PC, read-only); investigation P-7. Design: `design-spec.md` change 6.

## Current Implementation Summary

Phone Setup's Tailscale way was greyed on Windows: the node's classifier excluded a `100.64/10` address that has a hardware address as carrier-grade NAT before it looked for any Tailscale mark, and Windows' mirrored WSL shows Tailscale's adapter (`eth2`) with a hardware address. Now (`autobyteus-server-ts/src/remote-access/services/`):

- `network-interface-classifier.ts`: new export `tailscaleRangeAddressesOf(entries, interfaceName)` (that interface's addresses, `%zone` removed, inside `createIpNetworkSet(TAILSCALE_NETWORKS)` from `node-access/domain/ip-network.ts`, the one owner of Tailscale's ranges). `listTailscaleRangeTunnelAddresses` is renamed `listTailscaleRangeAddresses` and returns every considered `100.64/10` address, with or without a hardware address (each gets its one 1 s reverse lookup). In `classifyInterfaces` a `100.64/10` address is Tailscale on any one mark: its interface name starts with `tailscale`, its interface has a Tailscale IPv6 address (`tailscaleRangeAddressesOf` returns an IPv6 one), or its reverse name ends in `.ts.net`. The marks are checked first, then the old rules: with a hardware address and no mark, excluded; without one, the local network. `tailscale ??=` still keeps the first confirmed address.
- `node-network-service.ts`: `tailscaleInterfaceAddresses` calls the helper; its local `tailscaleNetworks` set and the two imports are gone; the one caller uses the new name. `ip-address-ranges.ts` is unchanged.
- Docs: `autobyteus-server-ts/docs/features/remote_access.md` (the lookup sentence, rules 1, 2 and 4) and `autobyteus-web/docs/remote_access.md` (the Tailscale row states the same marks).
- `release-notes.md`: the second line (DEC-5) under `## Fixes`.
- Implementation cycle: `Local Fix`-free continuation of the same ticket, ID `IR-002`. Related: SR-003, SR-004; ARCH-REV-003, ARCH-REV-004; CRR-001 (round 1, unchanged). Triggering findings: none (new design scope).

## Routing Classification (Mandatory)

- Task size **Small**, architectural risk **High**: confirmed, as design-spec.md and ARCH-REV-004. Change 6 is one server module and one small reuse, no API, data or desktop change. The effect that keeps it High: the marks decide which local addresses admission treats as this computer's Tailscale addresses (below).
- Selected route: **Code Review** (rule: architectural risk High). Lightweight self-review: Not Applicable.
- New design impact or escalation trigger: **None.**

## Reviewed Behavior Implementation Trace

| UC / REQ / AC | Approved Change / Preserved Outcome | Implemented Path / Key Files | Result |
| --- | --- | --- | --- |
| UC-5, REQ-8, AC-8: the founder's mirrored shape (`eth2`, hardware address, `100.94.167.5`, `fd7a:115c:a1e0::8829:a706`, a `.ts.net` reverse name) | Tailscale, with its DNS name; `192.168.x` stays the local network | `classifyInterfaces` marks first | Unit test; mutations M0, M4 (IMP-10) |
| `.ts.net` name only; IPv6 only; `tailscale*` name only | Each alone confirms it, with a hardware address | the three marks | Unit tests; M1, M2, M3 |
| Carrier-grade NAT (hardware address, no mark, even with another interface's Tailscale IPv6) | Excluded, as today | `else if (!hasHardwareAddress)` after the marks; the IPv6 mark is per interface | Unit test; M5, M8 |
| NetBird-like `wt0` tunnel (no hardware address, no mark) | Local network, as today | same | Unit test |
| macOS / Linux shapes | Unchanged | | Existing tests pass unchanged (macOS: renamed function only) |
| Lookup list | One reverse lookup per considered `100.64/10` address, hardware address or not; nothing else | `listTailscaleRangeAddresses` | Unit tests (classifier, service); M6 |
| Admission facts | The interface's Tailscale IPv4 and IPv6 addresses, `%zone` removed, through the one helper | `tailscaleInterfaceAddresses` → `tailscaleRangeAddressesOf` | Service test (mirrored shape with `%eth2`); helper test; M7, M9 |
| Not changed (design) | the desktop, the Tailscale Serve command, IPv6 offering (IPv4 only), NAT-mode WSL (`tailscale: null`) | | no diff there |

- Within the requirements doc's Scope Guardrail: **Yes** (DEC-5).

## Key Files Or Areas

`autobyteus-server-ts/src/remote-access/services/network-interface-classifier.ts`, `node-network-service.ts`; tests `tests/unit/remote-access/network-interface-classifier.test.ts` (+10 cases, 17 in all), `node-network-service.test.ts` (1 updated, 1 added); `autobyteus-server-ts/docs/features/remote_access.md`; `autobyteus-web/docs/remote_access.md`; `release-notes.md`, `follow-ups.md` (FU-843-04).

## Important Assumptions

Where I chose inside the design:

- The IPv6 mark is `isIP(address) === 6` over `tailscaleRangeAddressesOf(...)` (the design: "contains an IPv6 address").
- The helper takes only entries with family `IPv4` or `IPv6`. The old inline code treated every non-`IPv6` family as IPv4; `flattenNetworkInterfaces` only ever gives those two for real interfaces.
- Interface-name mark: still case-insensitive `tailscale*`, as before.
- The helper's caller `tailscaleInterfaceAddresses` returns `[]` when the Tailscale address has no entry (the old code filtered on `undefined` and also got `[]`).

## Known Risks

- **Admission.** `network-admission.ts` lets in a client in Tailscale's ranges that arrived at one of the node's own `tailscaleAddresses`. Those addresses are now the confirmed Tailscale interface's IPv4 and IPv6 ranges, so on mirrored WSL they include `eth2`'s: that is the intended effect of DEC-5. A false positive needs a non-Tailscale interface with a `tailscale*` name, a `fd7a:115c:a1e0::/48` address, or a `.ts.net` reverse name for its `100.64/10` address. Carrier-grade NAT users get no new admission: they have none of these marks and stay excluded (AC-8 case, M5).
- One extra reverse lookup (1 s limit, in parallel) per carrier-grade-NAT address, at each network read.
- Not shown without a tailnet: a phone reaching the node over Tailscale through the Windows/Hyper-V firewall (design AC-8 note).

## Task Design Health Assessment Implementation Check

- As the design: no refactor beyond the one owner (`tailscaleRangeAddressesOf` replaces the service's local copy). Challenged as `Design Impact`: No. FU-843-03 (the IPv4 range's second owner, `isIpv4TailscaleRange`) stays out of scope.
- Sizes: `network-interface-classifier.ts` 161 → 178 lines, `node-network-service.ts` 239 → 233; both under 500, no changed-line delta over 220 in one source file (the test file grew by about 110 lines; tests are outside the limit).

## Legacy / Compatibility Removal Check

- Compatibility mechanisms introduced: **None.** The old name `listTailscaleRangeTunnelAddresses` is renamed, not kept; the service's local `tailscaleNetworks` set is removed (Core Principle 17).
- Dead code elsewhere, in `follow-ups.md`: FU-843-02 (round 1), FU-843-03 (the second owner of the IPv4 range, from ARCH-REV-003), **FU-843-04 (urgent)**: the `native-input-history` harness test is red on the base (IMP-08).

## Persisted Data Transition Check

**Not Affected.** The node reads interfaces and one reverse name per address; nothing is stored.

## Environment Or Dependency Notes

macOS 26.5.2 arm64, Node 22.23.1, one heavy run at a time under `env -i` with scratch HOME and TMPDIR; load averages 50 to 106 (the machine was busy). The e2e suites that need a built server ran after `pnpm -C autobyteus-server-ts build` (output is git-ignored). The mutation run used a scratch copy of the committed files, not the shared worktree (the API/E2E engineer works there).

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

## Checks Run (round 2)

Evidence in `evidence/`, each starting with its check ID, command, commit, environment and date; scripts beside them.

| Check ID | Command Or Steps | Commit | Code It Exercises | Behavior / Criteria IDs | Result | Evidence | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-06 | `groups.sh`: server unit, server e2e, the one server integration pair, `others` (scripts-node, autobyteus-ts, web-nuxt, the two harnesses) | `92f464617c` | the picked groups | AC-8, REQ-8; preserved Phone Setup and admission behavior | Pass with three results that are not the change's (IMP-08, IMP-09) | [log](evidence/IMP-06-groups.log) · [script](evidence/IMP-06-groups.sh) | server-unit "1008 passed", 1 timeout; scripts-node "# pass 116"; autobyteus-ts 4 passed; web-nuxt 18 passed; conversation-order 85 passed |
| IMP-07 | `gates.sh`: server typecheck, web typecheck, test catalog, module cycles `--ticket`, licensing, hygiene | `92f464617c` | the repository's gates | the new import edge closes no cycle | Pass | [log](evidence/IMP-07-gates.log) · [script](evidence/IMP-07-gates.sh) | server "production errors: 0; test-file errors: 848 in 275 files (baseline 848 in 275 files)"; web "(baseline 85 in 35 files)"; "no new reciprocal folder pair"; "3619 test files in 65 groups ... OK" |
| IMP-08 | `rerun.sh`: the timed-out test alone; every server-e2e file with per-file result; the harness alone | `92f464617c` | the three IMP-06 results | — | tracked-imports passes alone; the 11 e2e failures are `TEST_SERVER_BUILD_REQUIRED` or a missing `dist` file; the harness fails on a deleted import that the base has too (FU-843-04) | [log](evidence/IMP-08-harness-and-e2e-environment.log) · [script](evidence/IMP-08-rerun.sh) | "2 passed" for tracked-imports; "TEST_SERVER_BUILD_REQUIRED"; "Failed to resolve import ... agentRunCollaborationChildHydration" |
| IMP-09 | `e2e-built.sh`: `pnpm -C autobyteus-server-ts build`, then the 11 files | `92f464617c` | real-server suites (private-network two servers, pairing by request, secret vault, credential proxy) with the changed network service | REQ-8 (no regression) | Pass | [log](evidence/IMP-09-e2e-built.log) · [script](evidence/IMP-09-e2e-built.sh) | "11 passed \| 1 skipped (12)"; "42 passed \| 2 skipped" |
| IMP-10 | `mutate.py` on a scratch copy: the classifier test against the classifier as before this change and nine one-rule mutations | `92f464617c` | the classifier test file (17 cases) | AC-8 | Pass | [log](evidence/IMP-10-classifier-mutations.log) · [script](evidence/IMP-10-classifier-mutations.py) | M0 "9 failed"; M1…M9 each fail the case that owns the rule; "restored identical: True" |

- Not run, and why: a real tailnet or a phone over Tailscale (no key, no tailnet on a runner; the founder's PC needs his word); the Windows app on mirrored WSL (API/E2E's runner or the PC); the `others` web-probe `native-video-node.mjs` (a browser probe that reads nothing of this change); the web layers of `remote-access`, `node-access` and `remote-collaboration` (no web code changed beyond one doc line; no web test imports the classifier); `server-integration` credential-proxy files (read nothing of change 6).
- Base merged this round: No.

## Frontend Rendered-Result Check

Not Applicable: no screen changes. The desktop gets the same report from the node and offers the Tailscale way when it reaches the address.

## Downstream Coverage Hints / Suggested Scenarios

- The unit shapes of AC-8 are in `network-interface-classifier.test.ts`; nothing about them needs a runner.
- The one thing worth a look on a mirrored-WSL Windows runner (or the founder's PC, with his word, after the beta): the node's `GET /rest/remote-access/network` shows `tailscale: { address: <100.x>, dnsName: ... }` and `wslNetworking: "mirrored"`, and Phone Setup offers the Tailscale way. A phone through Tailscale needs a real tailnet.
- FU-843-04 is not 843's: a red harness test on the base (urgent row; told to the Solution Designer).

## API / E2E / Executable Coverage Investigation And Execution Still Required

For change 6: none that a runner without a tailnet can add beyond the observation above. Round 1's AC-1…AC-6 on the isolated Windows runners are unchanged and still open.

---

# Round 3 (IR-003): change 6 narrowed by SR-005 (CRR-002 CR-2)

**Implemented and checked on macOS; ready for source review (Small / High).** Source at `6e1d7cbafd` plus the test-only `dd4f5c9b70`, on top of round 2 (`92f464617c`, which CRR-002 failed on CR-2) and round 1 (CRR-001 Pass), branch `codex/autobyteus-843-windows-per-user-install`, base `940936fd26`, not pushed. Rounds 1 and 2 above stay as the record; this round supersedes round 2's classification rule and its checks IMP-06 to IMP-10 for change 6. **Not shown:** a phone over a real tailnet, and the Windows app on mirrored WSL (the founder's PC after the beta, with his word).

Routed by the Architecture Reviewer after ARCH-REV-005 (Pass, 9.95, SR-005 at `63c2e78c2d`; its one Low, AR-004 the design spec's Basis line, the Solution Designer fixed in `c513fa731f`).

## Current Implementation Summary

Round 2 took the marks (`.ts.net` name, Tailscale IPv6) on any interface with a hardware address. A Wi-Fi or Ethernet network supplies both itself (its resolver, its router advertisement), so it could make the node take that network for Tailscale and skip "Allow phones on this network?" (CR-2). Now (`autobyteus-server-ts/src/remote-access/services/`):

- `network-interface-classifier.ts`: one private predicate `isTailscaleCandidate(entry, wslNetworking)`: no hardware address, or (mirrored WSL and the entry's `cidr` ends in `/32`; a `null` cidr is not `/32`). `listTailscaleRangeAddresses(entries, wslNetworking)` and `classifyInterfaces({ entries, reverseNames, wslNetworking, defaultRouteInterfaceName })` both use it, so an address that is not looked up can never be confirmed by the IPv6 mark alone. Any other `100.64/10` address with a hardware address is excluded as before 843: no reverse lookup, no mark read. The three marks, the first-confirmed rule and the rest are unchanged. New exported type `MirroredWsl = "mirrored" | null`.
- `node-network-service.ts`: `NodeNetworkFactsSource` gains `wslNetworking()`; the system source is `parseWslNetworking(process.env.AUTOBYTEUS_WSL_NETWORKING)` (exported; `mirrored` or `nat`, anything else `null`). `getNodeNetwork` uses the fact instead of `process.env`; `readComputerInterfaces` passes `"mirrored" | null` to both functions. The report, admission and Phone Setup now read one mode.
- Docs: server `docs/features/remote_access.md` (the lookup sentence, rules 1, 2 and 4) and web `docs/remote_access.md` (the Tailscale row) name the mirrored `/32` condition. `release-notes.md` is unchanged.
- Implementation cycle `IR-003`; related SR-005, ARCH-REV-005, CRR-002 (CR-2). The design spec is the Solution Designer's: its Basis line was theirs to edit.

## Routing Classification (Mandatory)

Small / High, confirmed (ARCH-REV-005). Route: **Code Review**. No new design impact: I followed SR-005. Notes where I chose within it are below.

## Reviewed Behavior Implementation Trace (round 3)

| Case | Result | Test | Mutation (IMP-14) |
| --- | --- | --- | --- |
| The founder's shape in mirrored WSL (`eth2`, hardware address, `100.94.167.5/32`, `fd7a:` address, `.ts.net` name) | Tailscale with its DNS name; admission gets `100.94.167.5` and its `fd7a` address | classifier + service | M0, M1, M2, M5 |
| `.ts.net` alone; IPv6 alone; `tailscale*` name alone (mirrored `/32`) | Each confirms it | classifier | M8, M9, M10 |
| The same shape with no mode (macOS, Linux, Docker), or `nat` | Excluded; no reverse lookup; no Tailscale address in admission facts | classifier + service (`null`, `nat`) | M1, M4, M5 |
| Mirrored with a `/24` or `/10` lease, or `cidr: null`, with a `.ts.net` name and an `fd7a` address | Excluded; no lookup | classifier + service | M2, M3 |
| Mirrored `/32` with a hardware address and no mark | Excluded (carrier-grade NAT), still looked up | classifier | M6 |
| A tunnel (no hardware address) with a mark | Tailscale in every mode, as before | classifier | M7 |
| A tunnel without a mark of its own, another interface has Tailscale's IPv6 | Local network; the IPv6 mark is per interface | classifier | M11 |
| Carrier-grade NAT (hardware address, no mark) in any mode; NetBird-like `wt0` | Excluded; local network | classifier | M5, M6 |
| `AUTOBYTEUS_WSL_NETWORKING` | `mirrored`, `nat`, else `null` (one reader) | `parseWslNetworking` test; the e2e `phone-access-running-routes` WSL-mode cases through the system source | — |

## Important Assumptions

Where I chose inside SR-005:
- The classifier takes `"mirrored" | null` and the service maps `nat` to `null` for it (as the review note said); the NAT branch of `getNodeNetwork` still returns `tailscale: null` before reading interfaces. Admission (`readAdmissionFacts`) does read interfaces in NAT mode; with the mode `null` it gets no hardware-address candidate (a service test holds it).
- `readComputerInterfaces` reads the fact itself; `getNodeNetwork` reads it once before. Both read the same variable through the one fact; an environment change between the two reads is not a case.
- `cidr.endsWith("/32")`: `os.networkInterfaces()` gives `address/prefix`; a missing `cidr` or any other prefix is excluded.
- The export of `parseWslNetworking` is for its test; the facts source is the only caller in `src`.

## Known Risks

- **DEC-6 (accepted by the Solution Designer):** on Windows with mirrored WSL, a network that deliberately gives the PC a single `100.64/10` address (`/32`) and also fakes a `.ts.net` name or a Tailscale IPv6 would still be taken for Tailscale. Ordinary Wi-Fi, hotels and carrier-grade NAT give subnets.
- Admission, the extra lookup and the "not shown" items of round 2 stand.

## Task Design Health, Legacy, Persisted Data

As round 2: no refactor; no compatibility mechanism; nothing stored (`Not Affected`). Sizes: `network-interface-classifier.ts` 178 → 196 lines, `node-network-service.ts` 233 → 242; both under 500; no changed-line delta over 220 in one source file. FU-843-03 (the IPv4 range's second owner) and FU-843-04 (the red harness test on the base, urgent, with the Solution Designer) stand.

## Environment Or Dependency Notes

As round 2 (one heavy run at a time under `env -i`, scratch HOME and TMPDIR; load 11 to 59 this time). The server was built once for the e2e layer. The mutation run used a scratch copy.

## Test Impact Plan, round 3 (written before the code)

Groups: the same as round 2: `remote-access` (unit and e2e), `node-access`, `remote-collaboration`, `others`. Reason: the classifier, the service and its facts source are `remote-access`'s; admission reads the facts; the private-network composition builds a `NodeNetworkService`. Cross-cutting kind 1 (a required input of a server owner that tests construct directly): `NodeNetworkFactsSource` gains `wslNetworking()`; `classifyInterfaces` and `listTailscaleRangeAddresses` gain the mode.

Search (names changed, owners changed):

| Name Or Owner | Tests Found |
| --- | --- |
| `NodeNetworkFactsSource` (new required fact), `networkInterfaces:` / `tailscaleServeStatus:` fakes | `tests/unit/remote-access/node-network-service.test.ts` (the one fake); `server-address-candidate-service.test.ts` only mocks `os.networkInterfaces` (a different owner) |
| `AUTOBYTEUS_WSL_NETWORKING` (read in `getNodeNetwork` through `process.env`, moves to the fact) | `node-network-service.test.ts` (3 `vi.stubEnv` cases: NAT, mirrored gateway, my round 2 mirrored shape); `tests/e2e/remote-access/phone-access-running-routes.e2e.test.ts` (2 cases through the system source, which still reads the variable); the starter and WSL start tests read the variable in their own code (`docker/starter`, `docker/wsl`), not this service |
| `classifyInterfaces({ entries, reverseNames, defaultRouteInterfaceName })` and `listTailscaleRangeAddresses(entries)` (both gain the mode) | `network-interface-classifier.test.ts` (every call); the service's one caller |

Coverage decisions:

| Test Path Or Case | Group | Decision | AC | Reason |
| --- | --- | --- | --- | --- |
| classifier: the founder's mirrored shape, `.ts.net` only, IPv6 only, `tailscale*` name only, first-confirmed, `%zone`, lookup list | `remote-access` | Needs Update | AC-8 | the hardware-address cases need mirrored mode and a `/32` lease |
| classifier: the same shape with no mode (macOS/Linux/Docker) and a `/24` lease and a `null` cidr in mirrored mode → excluded, no lookup | `remote-access` | Add | AC-8, CR-2 | a network that supplies the marks |
| classifier: a tunnel (no hardware address) with marks is Tailscale in either mode | `remote-access` | Add | AC-8 | unchanged behavior |
| classifier: carrier-grade NAT, NetBird-like, macOS, Linux shapes | `remote-access` | Still Valid (the mode argument added to the calls) | — | |
| service: NAT, mirrored gateway, mirrored shape | `remote-access` | Needs Update (mode from the facts) | AC-8 | `getNodeNetwork` no longer reads `process.env` |
| service: the same shape in NAT and in no mode → no reverse lookup, no Tailscale addresses in admission facts | `remote-access` | Add | AC-8, CR-2 | admission and Phone Setup agree |
| service: lookup list | `remote-access` | Needs Update | AC-8 | the hardware address `/32` is looked up only in mirrored mode |
| `parseWslNetworking`: `mirrored`, `nat`, anything else → `null` | `remote-access` | Add | CR-2 | the one reader of the variable |
| e2e `phone-access-running-routes` (WSL mode cases) | `remote-access` | Still Valid | — | through the system source |
| `network-admission.test.ts`, `provider-switch.test.ts`, `vpn-facts.test.ts` | `node-access`, `remote-collaboration`, `remote-access` | Still Valid | — | no name they use changes |

## Checks Run (round 3)

| Check ID | Command Or Steps | Commit | Code It Exercises | Result | Evidence | Look For |
| --- | --- | --- | --- | --- | --- | --- |
| IMP-11 | `groups.sh`: server unit, server build, server e2e, the private-network and `others` integration files, `others` (scripts-node, autobyteus-ts, web-nuxt, both harnesses) | `6e1d7cbafd` | the picked groups: `remote-access`, `node-access`, `remote-collaboration`, `others` | Pass; the one red is FU-843-04 (the base's) | [log](evidence/IMP-11-groups.log) · [script](evidence/IMP-11-groups.sh) | server-unit "1015 passed"; server-e2e "88 passed \| 88 skipped" (8 files skipped by their own gates); scripts-node "# pass 116"; web-nuxt 18; conversation-order 85; harness "Failed to resolve import" |
| IMP-12 | `gates.sh`: both typechecks, test catalog, module cycles `--ticket`, licensing, hygiene | `6e1d7cbafd` | the repository's gates | Pass | [log](evidence/IMP-12-gates.log) · [script](evidence/IMP-12-gates.sh) | "848 in 275 files (baseline 848 in 275 files)"; web "(baseline 85 in 35 files)"; "no new reciprocal folder pair" |
| IMP-13 | the two test files, the server typecheck and the test catalog again after the test-only commit | `dd4f5c9b70` | the classifier and service tests | Pass | [log](evidence/IMP-13-recheck.log) · [script](evidence/IMP-13-recheck.sh) | "37 passed (37)"; "848 ... baseline 848"; "3619 test files ... OK" |
| IMP-14 | `mutate.py` on a scratch copy: the 20-case classifier test against the round 2 classifier and twelve one-rule mutations | `dd4f5c9b70` | the classifier test file | Pass | [log](evidence/IMP-14-classifier-mutations.log) · [script](evidence/IMP-14-classifier-mutations.py) | M0 "3 failed"; M1…M12 each fail the cases that own the rule; "restored identical: True" |

Reused from round 2 (unchanged code reached by neither round 3 change): the installer checks IMP-01 to IMP-05 (round 1). IMP-06 to IMP-10 are round 2's and are replaced for change 6 by IMP-11 to IMP-14. The `others` browser probe was not run (reads nothing of the change). The web layers of the three feature groups were not run (no web code changed beyond one doc line; no web test imports the classifier).

## Frontend Rendered-Result Check

Not Applicable.

## Downstream Coverage Hints / Suggested Scenarios

- The mirrored `/32` case and each hostile-network case are unit tests (classifier and service); nothing about them needs a runner.
- On a mirrored-WSL Windows runner or the founder's PC (his word, after the beta): the node's `GET /rest/remote-access/network` shows `tailscale` with the `100.x` address and Phone Setup offers the Tailscale way; on the same PC's ordinary Wi-Fi (not `/32`) nothing changes. A phone through Tailscale needs a real tailnet.

## API / E2E / Executable Coverage Investigation And Execution Still Required

None for change 6 beyond the observation above. Round 1's installer cases (AC-1…AC-6) are unchanged and with the API/E2E engineer.

---

<a id="ir004"></a>

# Round 4 (IR-004) — ticket round 2, change 7: mirrored Windows Phone Setup (SR-006)

## Test Impact Plan (before code)

Base `f16a53a1cc` includes changes 1–6 shipped in beta.2. CRR-003 passed IR-003; P-9 found a later desktop check that still left Tailscale grey. Approved UC-5 / REQ-9, DEC-7/8; ARCH-REV-006 pass (9.95, SR-006 at `68cd4edf62`, AR-005 text corrected by designer in `983d2d3585`). Small / High retained. AC-9 here; AC-10 on the PC with API/E2E, AC-11 after release with Delivery.

Catalog search: `pnpm -s test-catalog:files phone remote-access others`; searched web source/tests including probes for phoneConnectionWays, mirroredEmbedded, addressesToProbe, readinessFromChecks, phoneAccessStore, PhoneWayTab, wslNetworking and phone status/tab IDs. No caller-facing signature or owner removed; unused field cleanup below. Cross-feature rule 3 (replaced behavior) reaches the desktop phone tests only.

| Group / cases | Decision and reason |
| --- | --- |
| phone: utils/phoneAccess/__tests__/phoneConnectionWays.spec.ts | Add AC-9 composition → probes and readiness for mirrored with and without Tailscale/DNS, Serve, Same Wi-Fi and unaffected node kinds; still valid: priority, acknowledgement, Wi-Fi refusal and composition. |
| phone: stores/__tests__/phone/phoneAccessStore.spec.ts | Add AC-9: actual load, failed/wrong Serve identity vs matching name, recommendation, code POST and acknowledgement, recheck; still valid: 792 NAT, both Wi-Fi answers, remote and Docker tests. |
| remote-access: components/settings/phone/__tests__/PhonesPanel.spec.ts | Add AC-9 real PhoneWayTab in panel (green status, enabled QR, no main retry, Advanced caution). Still valid: existing disabled, QR, keyboard, Serve and remote cases. |
| others (always), adjacent web specs | Run all three groups' web-nuxt layers, scripts-node, web guards, both typechecks, catalog, licensing, hygiene, cycles. Still valid: unchanged infrastructure and non-renderer checks. Browser self-check of panel with synthetic facts; real Windows pairing is not a local check. |
| Unaffected | Phone mobile bundle, server admission/API, Electron shell, WSL start, installer, other groups and shared harnesses: no changes to those callers or contracts; mobile consumes the same QR payload. NodeAccessNotice only imports portOfBaseUrl; NodeManager, ExtensionsManager and WindowsSetup don't decide these ways. No fresh-build trigger: existing specs and same-package imports only. |

Removal check before cleanup: full tracked search outside tickets for `tailscaleDetected` finds only the ComposedWays member and its constructor expression in phoneConnectionWays.ts; no tests, dynamic reader or public contract. Remove both per principle 17. Advanced already reads readiness via the store. No callers to migrate.

## Current implementation and behavior trace

- Branch `codex/autobyteus-843-windows-per-user-install`, source `0ffa2532f8` on `983d2d3585`. **Small / High**, confirmed against design-spec change 7 and ARCH-REV-006. One local desktop fix; installer deployment risk remains in the ticket classification. Independent code review next. No new design impact.
- Cause (investigation P-9, design case 56): Windows times out checking its own Tailscale IP under mirrored WSL even when another device reaches it. The node recognises Tailscale already. The missing rule was at the desktop check, not in admission. No new service, state or data transition. Source file `autobyteus-web/utils/phoneAccess/phoneConnectionWays.ts`: 215 → 225 nonblank lines, +23/−12, no new imports. Removed the unconsumed `tailscaleDetected` field above. No compatibility branch.
- UC-5 / REQ-9: `composeConnectionWays` sets `mirroredEmbedded` only for this PC's own embedded mirrored node. One private `skipsIpProbe` covers Same Wi-Fi and Tailscale for both probe selection and readiness. `addressesToProbe` keeps the Serve name when present; company and VPN continue through the usual probes. `phoneAccessStore.checkAddresses` still requires a matching node ID for a probe to count. `readinessFromChecks` prefers a reached Serve URL, otherwise finds the reported Tailscale IP by excluding the Serve name (not by position). Without facts, no Tailscale address. Wi-Fi still follows admission. No store or component production changes.
- The existing priority selects Tailscale before allowed Wi-Fi. `load` sets the tab; `PhonesPanel` renders `PhoneWayTab`; `showCode` → `createCode` POSTs the chosen address and HTTP acknowledgement. Advanced uses the existing port choice and checks again; a name that answers for another node cannot replace the IP. Unreadable Serve status gives port 443 with the caution. No Serve command is run.
- Other kinds (Docker on this PC, remote including remote mirrored, native embedded) still require a matching identity. NAT continues to show setup rather than codes. No new endpoints, trust gate, credential, QR format or storage changes. Updated `autobyteus-web/docs/remote_access.md` including the Windows exception. Delivery owns reconciling beta.2's known-issue release note when AC-10 passes.
- Limits: readiness does not guarantee a connection through a particular firewall; a network deliberately supplying a mirrored /32 lease with spoofed marks remains DEC-6's accepted risk. No change to change 6's classifier or server admission. A real Windows Serve response is unproved; HTTP remains available if it fails.

## Checks Run (IR-004)

2026-12-15, macOS 26.5.2 arm64, Node 22.23.1, clean environment, scratch HOME and TMPDIR. No provider keys. Commands and selected files are in the linked receipts. Checks were sequential, not a packaged Windows or API/E2E run.

| ID / check | Commit and code covered | Result and evidence |
| --- | --- | --- |
| IMP-15 · `pnpm -C autobyteus-web test:nuxt <three affected specs> --run --maxWorkers=2` | `983d2d3585` plus regression tests → working fix → `0ffa2532f8` in IMP-16. AC-9 helper, store, panel. | [Red/green](evidence/IMP-15-readiness.log): 5 failed, 62 passed before; 67 passed after. The initial missing shared package was resolved by `pnpm -C autobyteus-web prepare:shared-types` before the red/green comparison. |
| IMP-16 · catalog-selected `test:nuxt --run --maxWorkers=2` and `node --test` | `0ffa2532f8`, web-nuxt and scripts-node for phone, remote-access, others | [Gates](evidence/IMP-16-gates.log): 611 passed in 75 web files **including** the 67; scripts 116 passed, 0 failed. |
| IMP-16 · web `guard:web-boundary`, `guard:localization-boundary`, `audit:localization-literals`, repo `check:test-catalog`, `check:module-cycles --ticket`, licensing, hygiene | `0ffa2532f8`, repository checks; cycles vs `f16a53a1cc` | [Gates](evidence/IMP-16-gates.log): all exit 0. 3626 test files in 65 groups. “result: no new reciprocal folder pair (exit 0)”, “review: no finding”. |
| IMP-16 · `pnpm -C <package> typecheck` | `0ffa2532f8`, autobyteus-web and autobyteus-server-ts | [Gates](evidence/IMP-16-gates.log): both PASS, 0 production errors; existing test baselines unchanged (85 in 35 files web, 848 in 275 files server). |
| IMP-17 · [isolated Chrome preview](evidence/IMP-17-fixture.md) | `0ffa2532f8`, real PhonesPanel, PhoneWayTab, Pinia store, QR service; Vite, Tailwind, Windows user agent, synthetic node context, API and probes | [Interaction log](evidence/IMP-17-panel.log): “Browser errors: 0”. [Ready](evidence/IMP-17-ready.png) green Tailscale, enabled Show QR code and Advanced warning. [Absent](evidence/IMP-17-off.png) Same Wi-Fi recommended, Tailscale inspected with disabled code button. |

### Rendered result

At 980 × 860, Tailscale was selected and marked Recommended even with allowed Wi-Fi. Expanded Advanced: the embedded default HTTPS port is 443 (store assertion); the displayed command uses that default implicitly, **tailscale serve --bg 29695**, where 29695 is the node port. Unreadable status displayed “Check that this port is free first” with the status command. Opened the QR, confirmed a rendered image and the synthetic request with the Tailscale IP and HTTP acknowledgement, closed it, simulated the name reaching the correct node, clicked Check again in Advanced and opened the QR again: request switched to HTTPS. Only Serve was probed. At 700 × 820 without Tailscale, Wi-Fi was selected; choosing Tailscale showed Not set up yet, retry, instructions and no Advanced. The tabs wrapped cleanly; text, controls and status labels remained aligned and readable. No visual corrections needed. Browser and preview server closed.

### Scope left for the next stages

- Independent code review of IR-004 next, **Small / High**. Earlier installer and node classification cases remain as in IR-003 / CRR-003 and API-REV-001. CRR-004 test review N/A. DR-001's post-release Design Impact prompted P-9 and change 7; earlier evidence does **not** prove this desktop behavior.
- No new run of the unchanged installer, classifier/server suites, mobile bundle, unrelated harnesses or live services. No base merge during this round. A simulated response is not evidence that Windows itself can reach Serve.
- **AC-10 (API/E2E, DEC-8):** test build on the founder's PC, screenshot ready Tailscale, record Advanced including any port caution, verify the code carries `100.94.167.5`, pair this Mac using the Tailscale address only, make an authenticated phone request and check Same Wi-Fi separately. Protect his data, revoke the test device, remove test changes and restore his copy. Do not configure or reset Serve. Test data only; no secrets or pairing codes in evidence.
- **AC-11 (Delivery):** verify Tailscale available on his updated copy after beta.3. Neither the PC nor the released product was changed by this implementation round.
