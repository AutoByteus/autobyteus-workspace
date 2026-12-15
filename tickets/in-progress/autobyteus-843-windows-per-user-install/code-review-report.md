# Code Review Report — autobyteus-843 (round 2: Tailscale recognition; round 1: the installer)

**Latest: round 2 (CRR-002), Implementation Review of change 6 (IR-002): `Fail`, 9.7.** The round 2 section below is authoritative for change 6. Round 1's sections after it still hold for the installer: `git diff 1fd774d875..4180ec274b` touches no file under `autobyteus-web/build`, `scripts` or `electron`.

## Round 2 — Implementation Review of change 6, Tailscale recognition (CRR-002)

### Review Round Meta

- Review Entry Point: `Implementation Review`. Current Code Review Revision ID: `CRR-002`. Current Review Round: 2.
- Context reviewed:
  - requirements-doc.md (UC-5, REQ-8, AC-8, DEC-5; SR-003);
  - design-spec.md change 6 (SR-004);
  - investigation-notes.md P-7 and `evidence/FU-843-01-tailscale-greyed.txt`;
  - design-review-report.md (ARCH-REV-003, ARCH-REV-004, working-tree copy);
  - implementation-handoff.md and implementation-revision-record.md (IR-002);
  - evidence IMP-06…IMP-10.
- Reviewed commits: `92f464617c` (code, tests, docs); `4180ec274b` (ticket documents). Prior round: CRR-001 at `1fd774d875`.
- Review Scope: `Full Re-Audit` of change 6. It changes data the node's security gate reads (`NetworkAdmissionFacts.tailscaleAddresses`) and spreads to files no prior round reviewed. All structural checks were rerun for change 6. The installer's results are carried from CRR-001, unchanged.
- Task size `Small`, architectural risk `High`: confirmed.

### Use Cases And Behavior Basis

| UC ID | Status | Implementation Path And Lifecycle Evidence |
| --- | --- | --- |
| UC-5 (REQ-8, AC-8) | Confirmed for the founder's shape | `readComputerInterfaces` (`node-network-service.ts:211-225`) looks up every considered `100.64/10` address (`network-interface-classifier.ts:101-104`). In `classifyInterfaces`, a `100.64/10` address is Tailscale on any one mark (`:130-138`): a `.ts.net` reverse name, a `tailscale*` name, or a Tailscale-range IPv6 on the same interface through `tailscaleRangeAddressesOf` (`:89-94`). The address then reaches Phone Setup (`getNodeNetwork` → `tailscale`) and admission (`readAdmissionFacts` → `tailscaleAddresses`, `:169-187`; `network-admission.ts:104-106`). An unconfirmed address with a hardware address is excluded; without one it goes to the local network (`:139-141`). The founder's `eth2` (hardware address, `100.94.167.5/32`, `fd7a:115c:a1e0::8829:a706`, `.ts.net` name) is classified as Tailscale (unit test "UC-5: the mirrored WSL shape…"). |
| REQ-8 "does not take another network … for Tailscale" | **Contradicted** for a network that supplies the marks itself (CR-2) | See C-2-1 |

### Supported Product Scenario And Reachability Gate

| Scenario ID | Related IDs | Kind | Initiator | Entry | Shape | Expected Outcome | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-6 | UC-5, REQ-8 | User | Windows user with Tailscale on, mirrored WSL | Nodes › Phone Setup | Normal | The Tailscale way is offered for `eth2` | Supported Normal | Use |
| S-7 | REQ-8; the network-admission contract (`network-admission.ts` NA-3/NA-4; web `docs/remote_access.md:89,94`: a local network is admitted only after the owner answers "Allow phones on this network?") | Contract | The operator of a Wi-Fi or LAN the node's computer joins (café, hotel, rogue access point) | DHCP / router advertisements / DNS of that network | Explicit Edge | That network is never taken for Tailscale, so it is admitted only after the owner allows it | Supported Explicit Edge: untrusted local networks are the case admission exists for, and their operator controls their addressing and DNS | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation | Scenario / Contract | Independent Trigger | Forward Path / Consequence | Evidence | Disposition | Scope | Reason |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-2-1 | On an interface **with a hardware address** (Wi-Fi, Ethernet), both new marks come from the network the interface is joined to. (1) The reverse name comes from that network's resolver. (2) A Tailscale-range IPv6 can be handed out by that network's router advertisement (any `/64` inside `fd7a:115c:a1e0::/48`). Only the interface-name mark stays local. | S-7 | A network hands out a `100.64/10` IPv4 and a `.ts.net` PTR, or an RA prefix inside `fd7a:115c:a1e0::/48`. It does not need to target AutoByteus beyond that. | The physical interface is classified as Tailscale (`network-interface-classifier.ts:131-138`). Its IPv4 and IPv6 become `tailscaleAddresses` (`node-network-service.ts:180`). `NetworkAdmission.matches` then admits any `100.64/10` or `fd7a:115c:a1e0::/48` client that reaches those addresses (`network-admission.ts:104-106`) without the owner's "Allow phones on this network?" decision. So other devices on that network reach the exempt routes (`node-route-permissions.ts:58-67,123-127`: pairing exchanges, `/rest/remote/pair`, `/rest/remote/info`, `/mobile`) and can present any credential they obtain. Phone Setup also offers that network as **Tailscale**, whose trust row says "None: Tailscale encrypts device to device" (web `docs/remote_access.md:87`). An owner pairing there sends the QR's credential over plain HTTP on that network. | Before this change such an interface was always excluded (base `classifyInterfaces`: `if (hasHardwareAddress(entry)) continue;`). The resolver is the system one (`node-network-service.ts:53-60`, `new dns.Resolver`). The unit test "carrier-grade NAT … stays excluded" covers only a network that supplies **no** mark. | Promote → CR-2 | This ticket | The change opens the hole; REQ-8 says no other network is taken for Tailscale. |
| C-2-2 | Every `100.64/10` address with a hardware address now gets one reverse lookup (1 s, parallel) | S-6 | — | At most one extra lookup per such address | Design change 6 accepts it | Reject | — | Approved and bounded |
| C-2-3 | `isIpv4TailscaleRange` (`ip-address-ranges.ts`) is a second owner of the IPv4 range | — | — | — | FU-843-03 (architecture review) | Reject (follow-up already recorded) | Follow-up | Older than this change; the change only keeps it |
| C-2-4 | `tailscaleRangeAddressesOf` now accepts only IPv4/IPv6 families, where the old local helper accepted any | S-6 | — | `flattenNetworkInterfaces` yields only "IPv4"/"IPv6" for real entries (`:173`) | — | Reject | — | No reachable difference |

### Structural / Design Checks (change 6)

| Check | Category | Result | Evidence |
| --- | --- | --- | --- |
| Runtime correctness | 1 | **Fail** | CR-2. The founder's shape works (S-6). |
| Data contract | 2 | Pass | `ClassifiedInterfaces` and `NetworkAdmissionFacts` keep their shapes. `dnsName` is still the `.ts.net` name or `null`. |
| Spines | 3 | Pass | interfaces → lookups → `classifyInterfaces` → Phone Setup / admission, unchanged |
| Ownership, duplication | 4 | Pass | One owner of "this interface's Tailscale-range addresses" (`tailscaleRangeAddressesOf`), from the one owner of the ranges (`TAILSCALE_NETWORKS`). The local copy in `node-network-service.ts` is gone (AR-002 resolved). |
| Dependency graph | 5 | Pass | New edge `remote-access/services/network-interface-classifier → node-access/domain/ip-network`. `ip-network.ts` imports only `node:net`. IMP-07 module cycles: no new pair. |
| Interface clarity | 6 | Pass | `tailscaleRangeAddressesOf(entries, interfaceName)` has one subject |
| SoC, placement | 7 | Pass | — |
| Naming | 8 | Pass | `listTailscaleRangeAddresses` follows its new meaning; every caller was renamed (`git grep`: 0 old names) |
| Legacy, cleanup | 9, 10 | Pass | — |
| Tests | 11 | Pass | 10 new classifier cases and 2 service cases name the AC-8 shapes. IMP-10: 9 one-rule mutations each fail their owning case. The hostile-network case is missing, but that follows from CR-2, not a test defect; its test comes with CR-2's fix. |
| Test Plan And Placement | 11 | Pass | Both test files are existing `server-unit` tests in `tests/unit/remote-access/`. Catalog OK (IMP-07). |

### Source File Size (change 6)

| Source File | Before | After | `>500` | `>220` Delta |
| --- | --- | --- | --- | --- |
| `remote-access/services/network-interface-classifier.ts` | 146 | 161 | Pass | No |
| `remote-access/services/node-network-service.ts` | 215 | 210 | Pass | No |

### Findings

#### CR-2 — `High`, category 1: on a Wi-Fi or Ethernet interface, the network itself can make the node take it for Tailscale and skip the owner's "Allow phones on this network?"

- **Protects:**
  - REQ-8: "does not take another network (carrier-grade NAT, another VPN in `100.64/10`) for Tailscale";
  - the network-admission contract: a local network is admitted only after the owner allows it.
- **Candidate:** C-2-1, scenario S-7.
- **Problem:** `network-interface-classifier.ts:131-141` now accepts a `.ts.net` reverse name or a Tailscale-range IPv6 as proof on an interface with a hardware address. For such an interface, both are under the control of the network it is joined to:
  - the PTR answer comes from that network's DNS (`node-network-service.ts:53-60`);
  - the IPv6 can come from its router advertisement.
- **Result:** on any network that hands out a `100.64/10` address, its operator can turn the computer's Wi-Fi or Ethernet into "Tailscale". That has two effects:
  1. **Admission.** Devices on that network in `100.64/10` or `fd7a:115c:a1e0::/48` are admitted without the owner's decision (`network-admission.ts:104-106`).
  2. **Phone Setup.** It offers that network as the Tailscale way with "None: Tailscale encrypts device to device", so a phone's pairing travels in plain HTTP over it.
- **What changed:** before this change, an interface with a hardware address was never Tailscale. The case affects macOS and Linux nodes as well as Windows, which contradicts AC-8's "macOS/Linux shapes unchanged" for this case.
- **Required action:** a design decision by the Solution Designer. Options, with evidence:
  - (a) Accept the marks on a hardware-address interface only where the founder's case lives: the node's Linux in mirrored mode. `AUTOBYTEUS_WSL_NETWORKING === "mirrored"` is already read at `node-network-service.ts:132`. Everywhere else, keep today's exclusion. macOS and Linux would then be truly unchanged, and the exposure on mirrored WSL would be limited to Windows' adapters.
  - (b) On a hardware-address interface, also require a single-address IPv4 (`/32`). Tailscale assigns `/32` (`eth2 100.94.167.5/32`, `evidence/FU-843-01-tailscale-greyed.txt:10`); a DHCP network practically never does. `cidr` is already in `InterfaceAddress`.
  - (c) Accept the risk explicitly, with the founder's word and a recorded reason.
  - (a) together with (b) is the narrowest. Whichever is chosen, a unit test of a network that supplies the marks on a hardware interface belongs with it.
- **Classification:** `Design Impact`, owner `/solution_designer`. The design (change 6) and ARCH-REV-004 did not weigh who supplies the marks on a hardware interface. The implementation follows the design exactly.

### Docs-Impact Verdict (change 6)

`Yes`, already done in this commit: server `docs/features/remote_access.md` rules 1, 2 and 4; web `docs/remote_access.md` way table. They follow CR-2's fix.

### Review Scorecard (round 2: change 6 re-audited; installer carried from CRR-001)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 7 | CR-2 |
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

Overall: **9.7 / 10**. Category 1 is below the bar (High).

### Latest Authoritative Result (round 2)

- Review Decision: **Fail**
- Classification: `Design Impact` (CR-2, High, category 1)
- Recommended Recipient: `/solution_designer`
- The installer (round 1, CRR-001 Pass) is unaffected and can proceed through API/E2E independently. Change 6 returns through design, implementation and this review.

---

## Round 1 — Windows installs for the current user only (CRR-001)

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
