# Design Review Report — autobyteus-843 round 1: Windows installs for the current user only

Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-843-windows-per-user-install`, branch `codex/autobyteus-843-windows-per-user-install` @ `68cd4edf62` (SR-006, round 2 of the ticket, base `origin/personal` `f16a53a1cc`; round 5 was at `63c2e78c2d`, SR-005; round 4 was at `2bc38ab5ac`, SR-004; round 3 was at `78705b61b8`, SR-003; round 2 was at `cf2681ac66`, SR-002; round 1 at `2e25c20b04`, SR-001), base `origin/personal` `940936fd26`. Templates read: app-builder-lib 25.1.8 (`templates/nsis/`), the version in `pnpm-lock.yaml`.

**Latest: round 6, ARCH-REV-006, `Pass` (9.95).** See "Round 6" below and "Latest Authoritative Result" at the end.

## Round 6: SR-006, Change 7: Tailscale Way Readiness On The PC's Mirrored Node (ARCH-REV-006)

- Trigger: SR-006 @ `68cd4edf62` (ticket round 2). On v1.5.18-beta.2 the Tailscale way stays grey on the founder's PC (P-9). New: REQ-9, AC-9…11, DEC-7, DEC-8, P-9, design change 7, design cases 55 and 56. Changes 1–6 and their passes (ARCH-REV-002, ARCH-REV-005) are unchanged; round 1 shipped.
- Evidence checked (at `68cd4edf62`):
  - `autobyteus-web/utils/phoneAccess/phoneConnectionWays.ts`:
    - l.176: `mirroredEmbedded` is set only for `embedded` with `wslNetworking === 'mirrored'`;
    - l.185-187: `addressesToProbe` skips only `local_network` for it;
    - l.190-207: `readinessFromChecks` exempts only `local_network`;
    - l.142-151: the Tailscale candidates are the `https://` name, then `http://<address>:<port>`, and exist only when the node reports `tailscale`;
    - l.225: `httpAcknowledgedFor('tailscale')` is true.
  - `autobyteus-web/stores/phoneAccessStore.ts`:
    - l.229-240: `checkAddresses` is the only caller of both functions, and passes `ways`;
    - l.146-149: `tailscaleHttpsReady` and `offersTailscaleServeCommand` (follows readiness);
    - l.267: the selected way;
    - `checkAgain` re-reads and re-checks through the same path.
  - `components/settings/phone/PhoneWayTab.vue` l.103-150: a grey dot and a disabled code button when not ready; the Advanced section shows only when `offersTailscaleServeCommand`.
  - `utils/phoneAccess/tailscaleServeCommand.ts` l.72-91: on Windows the command is `tailscale serve --bg <nodePort>`. That forwards to Windows' loopback, which reaches the mirrored node (P-9: `127.0.0.1` answers).
  - P-9: from Windows only loopback answers; from a tailnet device, the Tailscale address answers with the same node ID.

| Check | Verdict |
| --- | --- |
| Cause (P-9) | Confirmed from the code. In mirrored mode the Tailscale `http://` candidate is probed from Windows, which reaches its own mirrored node only on loopback. So `reached` never holds it, and readiness is false whatever the node recognised. The `local_network` exemption beside it exists for the same reason. |
| UC-5 / REQ-9 walk | Pass. Facts carry `tailscale` → candidates are the `https://` name and `http://100.94.167.5:29695` → only the name is probed → it does not answer → Tailscale is ready with the `http://` address → recommended (above Same Wi-Fi) → a code with the address and the HTTP acknowledgement → a tailnet device opens it → admission admits its `100.64/10` client (change 6's facts) → pairing. |
| Trust of the unprobed readiness | Pass. The address and the `tailscale` fact both come from the window's own embedded node about its own computer. That is the same basis Same Wi-Fi already uses there. A self-probe gives no extra proof in mirrored mode, because it can never succeed. |
| DEC-6 consequence | Noted. Before change 7, the failing self-probe happened to keep a crafted mirrored `/32` network (DEC-6) out of Phone Setup on Windows. Now such a network would be offered as the Tailscale way. DEC-6's text already covers this ("would be taken for Tailscale"), and the founder has been told. See Residual Risks. |
| The other ways on the mirrored node | Not affected. The VPN way gets no candidates there: every mirrored adapter shows a Hyper-V hardware address (P-7), and the VPN rule requires none. A company address is reached through its configured name, not through this PC's own address. No supported case meets the self-probe condition, so the exception rightly stays with `local_network` and `tailscale`. |
| Non-mirrored kinds | Pass. NAT mode, Docker on the PC (`local_container`), remote nodes and macOS/Linux embedded nodes have no `mirroredEmbedded`, so every candidate is probed as before. AC-9 tests that. |
| Ownership | Pass. `phoneConnectionWays.ts` stays the one owner of composition and readiness. One shared exception rule for both exempt ways stops them drifting apart. The store, the component and the Serve command are unchanged. |
| Dependencies / interfaces | Pass. No new import. Signatures are unchanged; `readinessFromChecks`'s optional `ways` is already passed by its one production caller. |
| Data contract | N/A. No stored or exchanged shape changes (`ComposedWays` is internal and keeps its fields). |
| Newly reachable UI | Accepted. With Tailscale ready, the Advanced Serve section now appears on Windows. On a mirrored node, `readTailscaleServe` runs inside the node's Linux, where no `tailscale` program exists, so it answers `unreadable`. The section then shows port 443 with the "check the port is free" caution. That is the existing caution for an unreadable Serve status, now shown on Windows. The design's "nothing else changes" holds. |
| Tests | Pass. AC-9 has unit, store and component tests for the walk's shapes and for every non-mirrored kind. AC-10 is end to end on the founder's PC under DEC-8: the real app's screenshot, then a tailnet device pairing over the Tailscale address only and making an authenticated request, then everything undone. AC-11 runs after beta.3. That answers DEC-7 and case 56's "prove the outcome the user sees". |
| Document consistency | **Low (AR-005).** The round-1 text that change 7 overturns is still in the documents. |

## Round 5: SR-005 Re-review of Change 6 After CRR-002 CR-2 (ARCH-REV-005)

- Trigger: SR-005 @ `63c2e78c2d`. Code review (CRR-002) failed the change-6 code on CR-2 (High, Design Impact). The design, not the code, is reviewed here; the implementation at `92f464617c` predates SR-005. The installer part (changes 1–5) keeps ARCH-REV-002's Pass.
- Note on round 4: ARCH-REV-004 passed change 6 without asking who supplies each mark. On a hardware-address interface the joined network supplies both the `.ts.net` reverse name and the `fd7a` IPv6, and CR-2 found that. This round checks every input of the rule by who controls it.
- Evidence checked (at `63c2e78c2d`):
  - `node-network-service.ts`: l.53-60 (system resolver for reverse names); l.132 (`process.env.AUTOBYTEUS_WSL_NETWORKING`, read only in `getNodeNetwork`); `readAdmissionFacts` → `readComputerInterfaces`, which today has no mode; the `NodeNetworkFactsSource` seam (l.43-51);
  - `autobyteus-server-ts/docker/wsl/layer/autobyteus-wsl-start` l.200-203, 210, 221: the mode comes from `wslinfo --networking-mode` in the root start script, which strips inherited variables before exporting its fixed set. A network cannot set it;
  - `tailscale-serve-status.ts` l.50-52 (REQ-007 of an earlier ticket: `serve status --json` is the only Tailscale command AutoByteus runs). A local `tailscale status` would be a mark no network controls, but it needs a new requirement, so it is not a design option here;
  - `network-admission.ts` l.104-106 and `node-route-permissions.ts` (CR-2's consequence, S-7); evidence `FU-843-01-tailscale-greyed.txt` (`eth2 100.94.167.5/32`).

| Input to the rule | Who controls it | Verdict |
| --- | --- | --- |
| Mirrored mode (`AUTOBYTEUS_WSL_NETWORKING`) | The computer: the root start script, from `wslinfo` | Trusted |
| `/32` on a hardware-address interface | The joined network (DHCP subnet mask) | Not trusted alone. Together with mirrored mode it limits the case to a deliberately crafted lease on Windows (DEC-6). |
| `tailscale*` interface name | The computer | Trusted (a hardware-address interface can no longer win by it outside mirrored `/32`) |
| `.ts.net` reverse name, `fd7a` IPv6 | The joined network, or the VPN operator for a tunnel | Outside mirrored `/32`, a hardware-address interface is never a candidate, so no lookup and no mark is read. On a tunnel (no hardware address), the VPN the user joined supplies them, the same trust as the `.ts.net` mark before 843. |

| Check | Verdict |
| --- | --- |
| CR-2 (S-7, REQ-8, admission contract) | Resolved in design. macOS, Linux, Docker and NAT-mode WSL return to the base rule: a hardware-address `100.64/10` address is excluded with no lookup. In mirrored mode a non-`/32` lease is excluded. Admission facts then carry no Tailscale addresses, and AC-8 tests that. |
| UC-5 (founder's shape) | Pass. Mirrored, `eth2`, `100.94.167.5/32`, hardware address → candidate → `.ts.net` or `fd7a` mark → Tailscale. Admission's `tailscaleAddresses` comes from the same interface through `tailscaleRangeAddressesOf`. |
| One reader of the mode | Pass. Today `getNodeNetwork` reads the variable and `readAdmissionFacts` does not. The design requires one reader used by both `getNodeNetwork` and `readComputerInterfaces`, so admission and Phone Setup cannot disagree. Its form is an implementation choice (note 1). |
| `cidr` null | Not `/32`, so excluded. Safe default. |
| NAT mode | `getNodeNetwork` returns early as today. Admission passes the mode as `null`, so the founder's shape is not Tailscale in NAT mode (`tailscale: null`, as stated). |
| Ownership and dependencies | Pass. No new owner and no new edge: `classifyInterfaces` and `listTailscaleRangeAddresses` take the mode as an input from the service, which owns the facts. |
| DEC-6 (residual risk) | Not a finding. The residual case is reachable (S-7's operator, with a crafted `/32` lease in `100.64/10` and a fake mark), but it is stated, narrow and tested at its edge. Closing it fully needs a local mark, which REQ-007 rules out. Whether accepting it needs the founder's word or a plain notice is the Solution Designer's call (see Residual Risks). |
| Design header | **Low (AR-004).** The Basis line still lists DEC-1…5 and P-1…P-7; DEC-6 and P-8 are missing. |

## Round 4: SR-004 Resolution Review (ARCH-REV-004)

- Trigger: SR-004 @ `2bc38ab5ac` (design only; requirements unchanged).

| ID | Resolution in SR-004 | Verified against | Status |
| --- | --- | --- | --- |
| AR-002 | The classifier exports `tailscaleRangeAddressesOf(entries, interfaceName)`, which strips `%zone` and checks `createIpNetworkSet(TAILSCALE_NETWORKS)`. `node-network-service.ts` `tailscaleInterfaceAddresses` calls it, and its local set is removed. The IPv6 mark is "that list contains an IPv6 address". `ip-address-ranges.ts` is unchanged. | `node-access/domain/ip-network.ts` l.28-32 (the one owner of the ranges; a leaf importing only `node:net`); `node-network-service.ts` l.83-93 (today's local set and helper, now replaced). One per-interface check and one range owner; the new edge closes no cycle. | Resolved |
| AR-003 | The title, the Basis (REQ-1…8, AC-1…8, DEC-1…5, P-1…P-7) and the Classification evidence name the server change; the escalation trigger is widened. | design-spec l.1-5 | Resolved |

- No new finding. FU-843-03 stays recorded in `follow-ups.md`.

## Round 3: SR-003 Delta Review, UC-5 (ARCH-REV-003)

- Trigger: SR-003 @ `78705b61b8`. DEC-5 adds UC-5, REQ-8 and AC-8 (Tailscale recognition in mirrored WSL) as design change 6. The installer part (changes 1–5) is unchanged, and so is ARCH-REV-002's Pass for it. The installer code (`9e0d97bc5e`, `3da850f932`) is code review's to judge, not this round's.
- Evidence checked:
  - `autobyteus-server-ts/src/remote-access/services/network-interface-classifier.ts` (`classifyInterfaces`: a `100.64/10` address with a hardware address is skipped before any confirmation; `listTailscaleRangeTunnelAddresses`: tunnels only);
  - `node-network-service.ts` l.83-93 (`tailscaleNetworks = createIpNetworkSet(TAILSCALE_NETWORKS)`; `tailscaleInterfaceAddresses`: every address of the Tailscale interface in Tailscale's ranges, IPv6 included), l.219-227 (one reverse lookup per listed address);
  - `src/node-access/domain/ip-network.ts` l.28-32 (`TAILSCALE_NETWORKS` = `100.64.0.0/10` and **`fd7a:115c:a1e0::/48`**; a leaf module that imports only `node:net`);
  - `node-access/services/network-admission.ts` l.2, 21 (also reads `TAILSCALE_NETWORKS`);
  - `ip-address-ranges.ts` (IPv4 ranges; "the one owner of these range facts");
  - evidence `FU-843-01-tailscale-greyed.txt`, P-7.

| Check | Verdict |
| --- | --- |
| UC-5 basis (DEC-5, REQ-8, AC-8) | Confirmed: the cause is read from the code and measured on the founder's PC (P-7). |
| The rule | Pass. Tailscale is confirmed by its own marks (a `tailscale*` name, its IPv6 range on the same interface, a `.ts.net` reverse name); without a mark, the address is handled as today. |
| Carrier-grade NAT | Pass. A hardware address with no mark is still excluded. The one extra reverse lookup per such address runs in parallel with the default-route read, with the existing 1 s limit. |
| NetBird and other `100.64/10` VPNs | Pass. A tunnel with no mark (`wt0`) still goes to the local network. A Windows VPN adapter in mirrored mode (hardware address, no mark) is still excluded. |
| Reachability over Tailscale | Not provable without a tailnet (AC-8 says so). The desktop's existing status check of the way shows an unreachable address as for any way. Accepted. |
| Ownership of Tailscale's IPv6 range | **Fail (AR-002).** The design adds `fd7a:115c:a1e0::/48` to `ip-address-ranges.ts` and a new helper, `hasTailscaleIpv6(entries, interfaceName)`. The range is already owned by `TAILSCALE_NETWORKS`, and "the Tailscale interface's addresses in Tailscale's ranges" is already computed by `tailscaleInterfaceAddresses`. |
| Dependencies | Pass once AR-002 is fixed: `network-interface-classifier.ts` → `node-access/domain/ip-network.ts` follows the edge `node-network-service.ts` already has. `ip-network.ts` imports only `node:net`, and `node-access` imports nothing from `remote-access`, so there is no cycle. |
| Classification text | **Low (AR-003).** Still "no app, server or data change", and the Basis line still lists REQ-1…7, AC-1…7, DEC-1…4, P-1…P-5. Small / High itself still holds. |

## Round 2: SR-002 Resolution Review (ARCH-REV-002)

- Trigger: SR-002 @ `cf2681ac66` (design and investigation only; requirements and approval unchanged).

| ID | Resolution in SR-002 | Verified against | Status |
| --- | --- | --- | --- |
| AR-001 (1) the elevated inner run | The refusal adds `${AndIfNot} ${UAC_IsInnerInstance}`. A walk row covers the inner run's `.onInit`. AC-4 starts from stable v1.5.17 and checks that the inner run installs (HKLM, new version, app reopens). | `installer.nsi` `.onInit` order; `assistedInstaller.nsh` `initMultiUser` (an inner run without admin quits 0x666666, otherwise continues); `UAC.nsh` `UAC_IsInnerInstance`. The refusal no longer depends on argument forwarding. | Resolved |
| AR-001 (2) the uninstaller | The body of `customInstallMode` is wrapped in `!ifndef BUILD_UNINSTALLER`, so the uninstaller keeps the template's own choice. A walk row covers all three uninstall cases. AC-6 uninstalls the updated all-users copy from Settings → Apps. | `multiUserUi.nsh` `un.` mode page (no force, so per-user for an HKCU copy; elevation for `/allusers` or an HKLM-only copy); `BUILD_UNINSTALLER` is the templates' own define for the uninstaller compile. REQ-6's "unchanged" now holds. | Resolved |
| Implementation notes 1–5 | Adopted in the design: a plain `Page custom`, a local target with `$INSTDIR` untouched, nothing after the go-back `Abort`, AC-2's leftovers check, `SetErrorLevel 2` for a refused silent run, and the kept name. | design-spec Changes 1–3, Tests | Taken |

- No new finding.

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

Round 6 (ARCH-REV-006): `Pass`, with one Low (AR-005).

Round 5 (ARCH-REV-005): `Pass`, with one Low (AR-004).

Round 4 (ARCH-REV-004): `Pass`.

Round 3 (ARCH-REV-003): `Fail` (Design Impact, AR-002), for change 6 only.

Round 2 (ARCH-REV-002): `Pass`.

Round 1 (ARCH-REV-001): `Fail` (Design Impact, AR-001).

## Findings

Round 6 (ARCH-REV-006):

### AR-005 — Low — category 1 (Behavior Basis): text that change 7 overturns is still in the design and requirements

- Type: writing, cross-artifact consistency. Protects: REQ-9 and the scope guardrail that later roles judge scope by.
- design-spec:
  - l.1, the title, says "round 1".
  - l.4, the Basis line, lists REQ-1…8, AC-1…8, DEC-1…6 and P-1…P-8, without REQ-9, AC-9…11, DEC-7, DEC-8 or P-9.
  - l.5, the Classification evidence, says "no data, API or desktop change". Its escalation trigger names "what the desktop offers", which change 7 now changes by design.
  - l.34, in change 6, says "No change to the desktop".
  - l.53, the round-1 UC-5 walk, still ends "the desktop then checks `http://100.94.167.5:<port>/…` as for any way". That is the step change 7 removes.
- requirements-doc l.27: the scope guardrail lists "the Tailscale recognition of UC-5 (DEC-5)" but not REQ-9's desktop readiness (DEC-7).
- Fix in writing: update the title, the Basis and the Classification evidence (Small / High is kept); mark l.34 and l.53 as superseded by change 7; add REQ-9 / DEC-7 to the scope guardrail. No design change.

Round 5 (ARCH-REV-005):

### AR-004 — Low — category 1 (Behavior Basis): the design's Basis line misses DEC-6 and P-8

- design-spec l.4 still reads "REQ-1…8, AC-1…8, DEC-1…5 … investigation P-1…P-7". SR-005 added DEC-6 (requirements doc) and P-8 (investigation notes), which change 6 now rests on.
- Fix in writing: list DEC-6 and P-8. Nothing else changes.

Round 4 (ARCH-REV-004): none open. AR-002 and AR-003 are resolved (round-4 table).

Round 3 (ARCH-REV-003):

### AR-002 — Medium — category 5 (Ownership And Reuse): a second owner of Tailscale's IPv6 range and of "the Tailscale interface's addresses"

- Type: Design Impact. Scope: Within Approved Scope. Changes approved behavior: No.
- Protects: UC-5, REQ-8 / AC-8.
- Problem:
  - `src/node-access/domain/ip-network.ts` `TAILSCALE_NETWORKS` already holds `fd7a:115c:a1e0::/48`. Network admission and `node-network-service.ts` both read it there.
  - `node-network-service.ts` `tailscaleInterfaceAddresses` already finds, for an interface, its addresses in Tailscale's ranges.
  - Change 6 adds the same range to `ip-address-ranges.ts` and a new helper `hasTailscaleIpv6` that does the same per-interface search. If Tailscale's range ever changes, admission and recognition would then disagree.
- Required update:
  - Read the range from `TAILSCALE_NETWORKS` (`createIpNetworkSet(TAILSCALE_NETWORKS).contains(address, "ipv6")`, with the `%zone` stripped, as l.90 does), not from a new constant.
  - Keep one way to say "this interface carries a Tailscale address": either `hasTailscaleIpv6` in the classifier reuses that set, and `tailscaleInterfaceAddresses` uses the same check, or the classifier gets that helper. Name which one.
  - The edge `remote-access/services/network-interface-classifier.ts` → `node-access/domain/ip-network.ts` is allowed: it already exists from `node-network-service.ts`, and `ip-network.ts` is a leaf.
- Kept, not added: the IPv4 `100.64/10` range already has two owners (`isIpv4TailscaleRange` and `TAILSCALE_NETWORKS`). Recorded as FU-843-03.

### AR-003 — Low — category 1 (Behavior Basis): the design's header still describes the installer-only change

- The Classification evidence says "no app, server or data change", and the Basis line lists REQ-1…7, AC-1…7, DEC-1…4 and P-1…P-5.
- Fix in writing: name the server classifier change and REQ-8, AC-8, DEC-5 and P-7. Small / High stays.

Round 2 (ARCH-REV-002): none open. AR-001 is resolved (round-2 table).

Round 1 (ARCH-REV-001):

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

Round 6 (ARCH-REV-006), change 7 scored; changes 1–6 are carried from ARCH-REV-002 and ARCH-REV-005:

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 9.5 | AR-005 (Low) |
| 2 | Data Contract And Persisted Data | N/A | — (no stored or exchanged shape changes) |
| 3 | Data-Flow Spines | 10 | — (facts → composition → probes → readiness → recommendation → code → tailnet device → admission → pairing) |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — (one exception rule in the existing owner) |
| 6 | Dependency Graph | 10 | — (no new import) |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 10 | — (UC-5 round 2 with and without Serve answering; Tailscale off; NAT; Docker on the PC; remote; macOS/Linux) |

Overall: 9.95 / 10. No category is below 9.5.

Round 5 (ARCH-REV-005), change 6 rescored; the installer categories are carried from ARCH-REV-002:

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 9.5 | AR-004 (Low) |
| 2 | Data Contract And Persisted Data | N/A | — (`ClassifiedInterfaces`, `NodeNetwork` and `NetworkAdmissionFacts` keep their shapes) |
| 3 | Data-Flow Spines | 10 | — (interfaces → mode → lookups → `classifyInterfaces` → Phone Setup / admission) |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — (one reader of the mode; `TAILSCALE_NETWORKS` stays the one range owner) |
| 6 | Dependency Graph | 10 | — (no new edge) |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 10 | — (UC-5; hostile Wi-Fi on macOS/Linux; mirrored non-`/32`; NAT mode; carrier-grade NAT; NetBird) |

Overall: 9.95 / 10. No category is below 9.5.

Round 4 (ARCH-REV-004): every applicable category is 10 (category 2 N/A). Category 5: 8 → 10 (AR-002); category 1: 9.5 → 10 (AR-003). Overall: 10 / 10.

Round 3 (ARCH-REV-003), change 6 rescored; the other categories are carried from ARCH-REV-002:

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 9.5 | AR-003 (Low) |
| 2 | Data Contract And Persisted Data | N/A | — (`NodeNetwork.tailscale`'s shape is unchanged) |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 8 | AR-002 (Medium) |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 10 | — (UC-5, carrier-grade NAT and NetBird walked) |

Overall: 9.75 / 10. Category 5 is below 9.5.

Round 2 (ARCH-REV-002): every applicable category is 10 (category 2 N/A). Category 11: 8 → 10 (AR-001 resolved). Overall: 10 / 10.

Round 1 (ARCH-REV-001):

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

Round 6: none (`Pass`; AR-005 Low). Small / High is kept: change 7 alone would be Small / Low, but the package's High basis (the installer) stays.

Round 5: none (`Pass`; AR-004 Low).

Round 4: none (`Pass`).

Round 3: `Design Impact` (AR-002; AR-003 Low).

Round 2: none (`Pass`).

Round 1: `Design Impact` (AR-001).

## Recommended Recipient

Round 6: `/implementation_engineer` (Pass), then the informational notice to the Solution Designer.

Round 5: `/implementation_engineer` (Pass), then the informational notice to the Solution Designer.

Round 4: `/implementation_engineer` (Pass), then the informational notice to the Solution Designer.

Round 3: Solution Designer.

Round 2: `/implementation_engineer` (Pass), then the informational notice to the Solution Designer.

Round 1: Solution Designer.

## Residual Risks

- **Change 7, the `https://` probe from Windows.** The walk says that once Serve is set up on Windows, the name answers from the PC itself. P-9 did not test that (there is no Serve on his PC). If Windows cannot reach its own Serve name, the way stays ready over `http://`, and the Advanced section keeps showing the command after the user has run it. This harms nothing, but would look puzzling. Recommendation (not a condition): AC-10 records what the Advanced section shows on his PC. Do not set up or reset Serve there: `serve reset` would remove his own mappings.
- **Change 7 and DEC-6.** On Windows, a crafted mirrored `/32` network (DEC-6) is now also offered in Phone Setup as the Tailscale way. Before, the failing self-probe hid it there. This is within DEC-6 as told to the founder.
- **DEC-6 (change 6).** On Windows with mirrored WSL, a network that deliberately leases a single `100.64/10` address and fakes a `.ts.net` reverse name or a `fd7a` IPv6 is still taken for Tailscale. Its devices then pass admission without "Allow phones on this network?", and Phone Setup labels that network as encrypted Tailscale. The Solution Designer accepted this as low risk and will tell the founder. CR-2's option (c) asked for the founder's word to accept a risk. The Solution Designer chose (a)+(b) instead and accepts only what is left; deciding whether that needs the founder's word is its call, not this review's. Recommendation (not a condition): send the founder that plain line now rather than with the beta, so a request for something stricter comes before the code review rather than after the release.
- Phone reachability over Tailscale through the Windows/Hyper-V firewall is untested (no tailnet on the runners).
- The go-back pattern relies on NSIS page navigation from a PRE function. It is a known community pattern, not documented API. AC-2 on the runner is its proof.
- If a probe folder's parents did not exist, `CreateDirectory` creates them too. On success the install needs them anyway. On a refusal nothing is created, because creation fails at the first folder the user cannot write.

## Latest Authoritative Result

- Review Decision: `Pass` (ARCH-REV-006, SR-006 at `68cd4edf62`), with one Low (AR-005). Change 7 passes. Changes 1–6 keep their passes (ARCH-REV-002, ARCH-REV-005).
- Material-Premise Gate: `Pass`. The cause is measured (P-9) and read from the code. The one unverified step, the `https://` probe answering from Windows, has a safe fallback (Residual Risks).
- Score: overall 9.95 / 10. Category 1 = 9.5 (AR-005); category 2 N/A; every other category 10.
- Follow-up recorded: FU-843-03 (unchanged).
- Implementation notes for change 7 (not findings):
  1. **One rule:** a single helper (for example `selfProbeImpossible(way, ways)`: `ways.mirroredEmbedded && (way === 'local_network' || way === 'tailscale')`). `addressesToProbe` uses it to drop the self-address candidates. For `tailscale`, drop only `http://` candidates and keep `ways.tailscaleHttpsUrl`. `readinessFromChecks` uses it to choose the readiness source.
  2. **Tailscale readiness when exempt:** the first reached candidate, which can only be the `https://` name. Otherwise the `http://` candidate is the one that is not `ways.tailscaleHttpsUrl`; do not rely on its position. No candidate means not ready. `local_network` keeps "follows the node's admission".
  3. **Comments:** update `ComposedWays.mirroredEmbedded`'s comment ("Only the PC's own app cannot probe its mirrored Wi-Fi address") and the one above `readinessFromChecks`, so they name both ways.
  4. **Tests (AC-9):** the walk's shapes. With mirrored embedded and Tailscale facts, the probe list holds the `https://` name and no `http://100.…`. Readiness is http when the name is unreached and https when it is reached. Without Tailscale: not ready, and Same Wi-Fi unchanged. NAT, `local_container`, remote and macOS/Linux embedded: the probe list and readiness are as before. The store's `load()` selects `tailscale`, and the code request carries the Tailscale address. In `PhoneWayTab`: a green status, the code button enabled, and the Advanced section shown.
  5. **AC-10 (DEC-8):** record what the Advanced section shows. Use only the Tailscale address from the Mac. Revoke the test device and restore his copy afterwards. Do not touch his Serve configuration.
- Fix AR-005 (Low) in passing; it is the Solution Designer's text, in the design spec and the requirements doc.

## Round 5 Result (ARCH-REV-005, superseded)

- Review Decision: `Pass` (ARCH-REV-005, SR-005 at `63c2e78c2d`), with one Low (AR-004). Change 6 as narrowed for CRR-002 CR-2 passes; changes 1–5 (installer) keep ARCH-REV-002's Pass.
- Material-Premise Gate: `Pass`. S-7 (an untrusted network's operator) is a supported trigger; every input of the rule was checked by who controls it.
- Score: overall 9.95 / 10. Category 1 = 9.5 (AR-004); category 2 N/A; every other category 10.
- Follow-up recorded: FU-843-03 (unchanged).
- Implementation notes for change 6 (not findings):
  1. **The one reader of the mode:** add `wslNetworking(): "mirrored" | "nat" | null` to `NodeNetworkFactsSource` (the system source reads `AUTOBYTEUS_WSL_NETWORKING`, any other value → `null`). `getNodeNetwork` uses it instead of `process.env`, and `readComputerInterfaces` reads it and passes `"mirrored" | null` to `listTailscaleRangeAddresses` and `classifyInterfaces`. Tests then replace it like the other facts, and no code reads the variable directly.
  2. **One candidate rule:** `listTailscaleRangeAddresses` and `classifyInterfaces` must use the same predicate (no hardware address, or mirrored and `cidr` ends in `/32`), for example one private `isTailscaleCandidate(entry, wslNetworking)` in the classifier. If the two drift, a looked-up address could be ignored or an unlooked-up one confirmed by the IPv6 mark alone.
  3. **Tests (AC-8):** the founder's shape in mirrored mode → Tailscale, and admission facts carry `100.94.167.5` and its `fd7a` address; the same shape with mode `null` (macOS/Linux) and with `nat` → not Tailscale and no reverse lookup; mirrored with a `/24` lease plus `.ts.net` and `fd7a` → excluded; `cidr: null` → excluded; a tunnel with marks → Tailscale as before.
  4. **Docs:** rules 1 and 2 in the classifier's comment and `docs/features/remote_access.md` name the mirrored `/32` condition.
- Fix AR-004 (Low) in passing: the design's Basis line lists DEC-6 and P-8.

## Round 4 Result (ARCH-REV-004, superseded)

- Review Decision: `Pass` (ARCH-REV-004, SR-004 at `2bc38ab5ac`). Changes 1–5 (installer) passed in ARCH-REV-002; change 6 (Tailscale recognition) passes here. No finding is open.
- Material-Premise Gate: `Pass`.
- Score: overall 10 / 10; every applicable category 10; category 2 N/A.
- Follow-up recorded: FU-843-03 (the IPv4 Tailscale range's two owners, kept by this change).
- Implementation notes for change 6 (not findings):
  1. **`classifyInterfaces` order for a `100.64/10` address:** first the marks (`tailscale*` name, `tailscaleRangeAddressesOf(entries, entry.interfaceName)` containing an IPv6 address, a `.ts.net` reverse name); only then hardware address → excluded, otherwise local network. Keep `tailscale ??=`, so the first confirmed address wins as today.
  2. **`listTailscaleRangeTunnelAddresses`:** rename it to fit its new meaning (every considered `100.64/10` address), for example `listTailscaleRangeAddresses`, and update its one caller. Name a function for what it returns (Principle 9).
  3. **Tests (AC-8):** the founder's mirrored shape; `.ts.net` only; IPv6 only; carrier-grade NAT (hardware address, no mark, ISP reverse name) → excluded; a NetBird-like `wt0` tunnel → local network; and `node-network-service.test.ts` for the lookup list and for `tailscaleInterfaceAddresses` through the shared helper.

## Round 3 Result (ARCH-REV-003, superseded)

- Review Decision: `Fail` (ARCH-REV-003, SR-003 at `78705b61b8`), `Design Impact`, on change 6 only. The installer part (changes 1–5) keeps ARCH-REV-002's Pass.
- Material-Premise Gate: `Pass`.
- Score: overall 9.75 / 10. Category 5 = 8 (AR-002); category 1 = 9.5 (AR-003); category 2 N/A; every other category 10.
- Follow-up recorded: FU-843-03 (two owners of Tailscale's IPv4 range, kept by this change).

## Round 2 Result (ARCH-REV-002, superseded)

- Review Decision: `Pass` (ARCH-REV-002, SR-002 at `cf2681ac66`). AR-001 is resolved. No finding is open.
- Material-Premise Gate: `Pass`.
- Score: overall 10 / 10; every applicable category 10; category 2 N/A.
- Implementation notes (not findings):
  1. **Order in `customInit`:** keep the existing `isUpdated` → `SetSilent silent` first, then the refusal with its three conditions. Use `IfSilent` to choose between the MessageBox and the silent `SetErrorLevel 2`, then `Quit`.
  2. **`customInstallMode`:** inside the `!ifndef BUILD_UNINSTALLER` body, only `StrCpy $isForceCurrentInstall "1"`. Do not touch `$isForceMachineInstall`.
  3. **The check page:**
     - a plain `Page custom abtFolderCheck` in `customPageAfterChangeDir`;
     - the target is a local copy, joined with `${StrContains}` and `${APP_FILENAME}` as `instFilesPre` does;
     - `ClearErrors` before the probe; on refusal, `SendMessage $HWNDPARENT 0x408 -1 0` then `Abort`, with nothing after; on success, only `Abort`.
  4. **API/E2E:** AC-1 lists the pages seen; AC-2 checks that nothing is left behind and no install started; AC-4 checks the elevated inner run from v1.5.17; AC-6 uninstalls that copy from Settings → Apps. All run on the isolated Windows runners, nothing on the founder's PC.

## Round 1 Result (ARCH-REV-001, superseded)

- Review Decision: `Fail` (ARCH-REV-001, SR-001 at `2e25c20b04`), `Design Impact`.
- Material-Premise Gate: `Pass`.
- Score: overall 9.8 / 10. Category 11 = 8 (AR-001); category 2 N/A; every other category 10.
- Implementation notes (not findings), for after the fix:
  1. **The check page:** write it as a plain `Page custom abtFolderCheck` inside `customPageAfterChangeDir`, not with an MUI page macro, so the pending `MUI_PAGE_CUSTOMFUNCTION_PRE instFilesPre` stays with `MUI_PAGE_INSTFILES`. Compute the target in a local variable with the same `${StrContains} … "${APP_FILENAME}" $INSTDIR` rule, and never change `$INSTDIR` there.
  2. **Going back:** `SendMessage $HWNDPARENT 0x408 -1 0`, then `Abort`, and nothing after. On success, only `Abort`.
  3. **AC-2:** after the refusal, check that the folder page is shown, and that no HKCU key, no program file, no `.autobyteus-write-check` and no probe folder exists.
  4. **A silent run without `--updated`** over an all-users copy: quit with a non-zero error level (`SetErrorLevel`), so an admin script sees the refusal.
  5. **The macro name:** keep `customInstallMode`. It satisfies the template's lowercase guard (checked with makensis 3.0.4.1) and is the name electron-builder v27 expects.
