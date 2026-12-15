# Implementation Revision Record — autobyteus-843

The current code and `implementation-handoff.md` remain authoritative; this record locates the delta.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture Reviewer, `design-review-report.md`, ARCH-REV-002 (Pass, 10/10) | N/A | `Initial Baseline` | SR-001, SR-002, ARCH-REV-001, ARCH-REV-002 | Implemented and checked on macOS; code review Pass (CRR-001) |
| IR-002 | Architecture Reviewer, ARCH-REV-004 (Pass, 10/10), SR-004 | N/A | `Initial Baseline` (change 6) | SR-003, SR-004, ARCH-REV-003, ARCH-REV-004 | Implemented and checked on macOS; Fail (CRR-002, CR-2); reworked in IR-003 |
| IR-003 | Architecture Reviewer, ARCH-REV-005 (Pass, 9.95, SR-005); Code Reviewer CRR-002 CR-2 | CR-2 | `Design Impact` (resolved by SR-005; implemented here) | SR-005, ARCH-REV-005, CRR-002 | Code review Pass (CRR-003, 10/10); shipped in beta.2 |
| IR-004 | Ticket round 2: SR-006 / ARCH-REV-006 | P-9; no code finding | Initial baseline for change 7 | SR-006, ARCH-REV-006; CRR-003 passed change 6 | AC-9 implemented; independent source review next (Small / High) |

## Revision Entries

### IR-001 — The installer installs for the current user only, with a folder check and an all-users refusal

- Triggering role, report path, and round: Architecture Reviewer; `design-review-report.md` and `architecture-review-revision-record.md`, round 2 (ARCH-REV-002, Pass at `cf2681ac66`).
- Triggering finding IDs: N/A (the earlier AR-001 was resolved in SR-002 before this pass).
- Classification: `Initial Baseline`.
- Prior authoritative result: N/A.
- Current authoritative result: source at `9e0d97bc5e` on the rename `3da850f932`, not pushed. Task size Small, architectural risk High, both confirmed. Nothing has run on Windows.
- Related solution revision IDs: SR-001, SR-002.
- Related architecture-review revision IDs: ARCH-REV-001 (Fail, AR-001), ARCH-REV-002 (Pass).
- Related code-review revision IDs: N/A.
- Related API/E2E revision IDs: N/A.
- Related delivery revision IDs: N/A.
- Why this baseline or implementation revision is recorded: the first implementation of the approved design.
- Approved behavior or requirement IDs affected: REQ-1…REQ-7, AC-1…AC-7, DEC-2 (the release-notes line).
- Implementation delta:
  - `3da850f932`: `autobyteus-web/build/windows/uninstall.nsh` renamed to `installer.nsh` with no content change; the include path in `build.ts`, three references in `docs/electron_packaging.md` and the path in the 840 spec follow.
  - `9e0d97bc5e`: `installer.nsh` gains `customInstallMode` (current user forced, installer pass only), the all-users refusal in `customInit` after the 840 silencing, and `customPageAfterChangeDir` with the folder check as a plain `Page custom`; `build.ts` gets comments only; the 840 spec's exact-body assertion is rewritten; a new spec `windowsInstallerPerUser.spec.ts` (6 cases).
  - Ticket documents (docs commit): `implementation-handoff.md`, this record, `release-notes.md`, `follow-ups.md` (FU-843-02), `evidence/IMP-01…IMP-05`.
- Changed files or areas: `autobyteus-web/build/windows/installer.nsh`; `autobyteus-web/build/scripts/build.ts` (the `nsis` block, comments and the include path); `autobyteus-web/electron/updater/__tests__/windowsInstallerUpdate.spec.ts`; `autobyteus-web/scripts/__tests__/build-release/windowsInstallerPerUser.spec.ts`; `autobyteus-web/docs/electron_packaging.md` (path only).
- Local validation and result: IMP-01 compile of the real include passes and each of three misspelled copies fails at its own hook (the `customInstallMode` copy fails only after the uninstaller pass was built, so the guard works); IMP-02 mutations; IMP-03 `updates` Electron 282 passed, `updates` + `build-release` web 185 passed / 1 skipped, `others` 116 passed; IMP-04 gates (web typecheck at its baseline, guards, test catalog, module cycles, licensing, hygiene, `build.ts` outside `nsis` unchanged); IMP-05 NSIS source read for the go-back.
- Next recipient or routing: Code Reviewer (Small / High route).
- Remaining limitations or risks: the page, elevation and go-back behavior is unproven until the Windows runners run AC-1…AC-6; `/allusers` and `/currentuser` edge cases and the nested-parent limit are listed in the handoff.

### IR-002 — Phone Setup recognises Tailscale on Windows (change 6, UC-5, REQ-8, AC-8)

- Triggering role, report path, and round: Architecture Reviewer, `design-review-report.md` and `architecture-review-revision-record.md`, ARCH-REV-004 (Pass, 10/10, SR-004 at `2bc38ab5ac`); the scope came from SR-003 (the founder's DEC-5).
- Triggering finding IDs: N/A (new design scope; the earlier AR-002 and AR-003 were resolved in SR-004 before this pass).
- Classification: `Initial Baseline` of change 6 (a continuation of the same ticket after round 1).
- Prior authoritative result: IR-001, Code Review Pass (CRR-001, 10/10); unchanged by this round.
- Current authoritative result: source at `92f464617c` (one commit with tests, code and the two rule docs). Small / High, both confirmed. Ready for source review.
- Related solution revision IDs: SR-003, SR-004.
- Related architecture-review revision IDs: ARCH-REV-003 (Fail: AR-002, AR-003), ARCH-REV-004 (Pass).
- Related code-review revision IDs: CRR-001 (round 1; this round not reviewed yet).
- Related API/E2E revision IDs: N/A.
- Related delivery revision IDs: N/A.
- Why this baseline or implementation revision is recorded: the founder asked for the greyed Tailscale way on Windows to be fixed in this ticket and this beta (DEC-5).
- Approved behavior or requirement IDs affected: REQ-8, AC-8, UC-5, DEC-5 (the release-notes fixes line).
- Implementation delta: `network-interface-classifier.ts`: new `tailscaleRangeAddressesOf`; `listTailscaleRangeTunnelAddresses` renamed `listTailscaleRangeAddresses` and no longer limited to addresses without a hardware address; `classifyInterfaces` checks three marks (interface name, Tailscale IPv6 on the same interface, `.ts.net` reverse name) before the carrier-grade-NAT hardware-address rule. `node-network-service.ts`: its admission helper calls `tailscaleRangeAddressesOf`; its local Tailscale set and imports go. Tests: classifier +10 cases (17), service 1 updated and 1 added. Docs: server and web `remote_access.md`. Ticket: `release-notes.md` fixes line, `follow-ups.md` FU-843-04 (urgent, not 843's), evidence IMP-06…IMP-10.
- Changed files or areas: `autobyteus-server-ts/src/remote-access/services/{network-interface-classifier,node-network-service}.ts`; `autobyteus-server-ts/tests/unit/remote-access/{network-interface-classifier,node-network-service}.test.ts`; `autobyteus-server-ts/docs/features/remote_access.md`; `autobyteus-web/docs/remote_access.md`.
- Local validation and result: IMP-06 groups (with IMP-08 and IMP-09 explaining the three results that are not the change's: a load timeout that passes alone, 11 e2e files that need the built server and pass with it, and a harness red on the base), IMP-07 gates (both typechecks at baseline, no new module cycle, test catalog OK), IMP-10 mutations (M0 and nine one-rule variants, each fails the case that owns it).
- Next recipient or routing: Code Reviewer (Small / High route).
- Remaining limitations or risks: nothing shows a phone over a real tailnet; admission's Tailscale addresses now include the confirmed interface's IPv4 and IPv6 (intended, listed in the handoff); FU-843-04 is a red test on the base, not part of this change.

### IR-003 — Tailscale recognition narrowed to mirrored WSL and a `/32` lease (CRR-002 CR-2, SR-005)

- Triggering role, report path, and round: Code Reviewer, `code-review-report.md`, CRR-002 (round 2, `Fail` 9.7); the design answer is SR-005 (design-spec change 6), reviewed in ARCH-REV-005 (Pass, 9.95, SR-005 at `63c2e78c2d`).
- Triggering finding IDs: CR-2 (High, category 1: on a Wi-Fi or Ethernet interface the network supplies the `.ts.net` name and the Tailscale IPv6 mark, so it could make the node take it for Tailscale and skip "Allow phones on this network?"). Classification of the finding: `Design Impact`, resolved upstream; this round implements the decision.
- Prior authoritative result: IR-002 at `92f464617c`, `Fail` in CRR-002 (CR-2 only; the rest passed).
- Current authoritative result: source at `6e1d7cbafd` (code, tests, docs) and `dd4f5c9b70` (two test cases). Small / High, both confirmed. Ready for source review.
- Related solution revision IDs: SR-005 (also SR-003, SR-004). Architecture-review: ARCH-REV-005. Code-review: CRR-002. API/E2E, delivery: N/A.
- Why recorded: CR-2.
- Approved behavior or requirement IDs affected: REQ-8, AC-8, UC-5, DEC-5, DEC-6.
- Implementation delta: `network-interface-classifier.ts`: `MirroredWsl` type, private `isTailscaleCandidate(entry, wslNetworking)` (no hardware address, or mirrored and `cidr` ends in `/32`), used by `listTailscaleRangeAddresses(entries, wslNetworking)` (new argument) and `classifyInterfaces` (new `wslNetworking` input): any other hardware-address `100.64/10` address is excluded before any lookup or mark. `node-network-service.ts`: `NodeNetworkFactsSource.wslNetworking()`, exported `parseWslNetworking` (the one reader of `AUTOBYTEUS_WSL_NETWORKING`), `getNodeNetwork` and `readComputerInterfaces` use the fact. Tests: classifier 20 cases (the round 2 UC-5 cases updated for the mode and `/32`; added: no mode, `/24`, `/10`, `null` cidr, mirrored `/32` without a mark, a tunnel in both modes, another interface's IPv6); service 17 (the NAT and mirrored cases through the fact; added: no mode / `/24` / null cidr / NAT give no Tailscale address and no lookup; `parseWslNetworking`). Docs: server and web `remote_access.md`.
- Changed files or areas: `autobyteus-server-ts/src/remote-access/services/{network-interface-classifier,node-network-service}.ts`; `autobyteus-server-ts/tests/unit/remote-access/{network-interface-classifier,node-network-service}.test.ts`; `autobyteus-server-ts/docs/features/remote_access.md`; `autobyteus-web/docs/remote_access.md`.
- Local validation and result: IMP-11 groups (server unit 1015, e2e on the built server 88, `others` all pass but the base's red harness test, FU-843-04), IMP-12 gates (both typechecks at baseline, no new module cycle, test catalog OK), IMP-13 (the test-only commit), IMP-14 (round 2 classifier and twelve mutations, all caught).
- Next recipient or routing: Code Reviewer (Small / High route).
- Remaining limitations or risks: DEC-6 (a deliberate `/32` lease with faked marks on mirrored WSL, accepted by the Solution Designer); nothing shows a phone over a real tailnet.

### IR-004 — Use the mirrored PC's recognised Tailscale IP for Phone Setup

- Trigger: post-beta.2 investigation P-9 in `investigation-notes.md`, designer SR-006 (DEC-7/8), `design-review-report.md` ARCH-REV-006 pass (9.95). AR-005 was a document correction by the designer at `983d2d3585`. No open implementation finding. Classification: initial baseline of change 7.
- Prior: IR-003, CRR-003 pass for change 6; ticket round 1 shipped as beta.2. The node recognised Tailscale but the PC's failed self-check still kept the tab grey. New API/E2E and delivery revisions: N/A; AC-10 and AC-11 outstanding.
- Current: `0ffa2532f8` on ticket round 2 base `f16a53a1cc`; UC-5, REQ-9, AC-9, Small / High. In `autobyteus-web/utils/phoneAccess/phoneConnectionWays.ts` share the mirrored IP exception with Wi-Fi; probe and prefer a reached Serve name, else use the node's Tailscale IP. Remove the unread internal `tailscaleDetected` field. Update `docs/remote_access.md` and the phoneConnectionWays, phoneAccessStore and PhonesPanel specs in that package. No node, protocol or installer changes.
- Why: on Windows a check from the same PC does not reflect another device's ability to reach its mirrored node. The same firewall and DEC-6 limitations as in SR-006 apply. The actual PC, tailnet pairing, revocation and restoration (DEC-8) and released build still need downstream validation.
- Prior downstream references: API-REV-001 covered the installer and node, CRR-004 test-code review N/A; DR-001 recorded the post-release Design Impact leading to SR-006. No new API-REV or DR yet.
- Local validation: [IR-004 checks](implementation-handoff.md#ir004), IMP-15 five failures reproduced then 67 passing, IMP-16 611 web and 116 scripts tests passed, both typechecks at baseline and repository checks passed. IMP-17 isolated rendered panel: QR request used the IP then switched to a matching HTTPS name; Wi-Fi remained available without Tailscale. No real Windows or tailnet claim.
- Next: Code Reviewer, Small / High. AC-10 and AC-11 remain open.
