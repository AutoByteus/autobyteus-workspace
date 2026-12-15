# Architecture Review Revision Record — autobyteus-843

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1: Architecture Design Complete (Small / High) | SR-001 | N/A | Fail (Design Impact) | 9.8; category 11 = 8 | AR-001 |
| ARCH-REV-002 | Round 2: SR-002 re-review | SR-002 | Fail | Pass | 10; all 10 | AR-001 (resolved) |
| ARCH-REV-003 | Round 3: SR-003 delta (UC-5) | SR-003 | Pass | Fail (Design Impact) | 9.75; category 5 = 8 | AR-002, AR-003 |
| ARCH-REV-004 | Round 4: SR-004 re-review | SR-004 | Fail | Pass | 10; all 10 | AR-002, AR-003 (resolved) |
| ARCH-REV-005 | Round 5: SR-005 re-review of change 6 (CRR-002 CR-2) | SR-005 | Pass | Pass | 9.95; category 1 = 9.5 | AR-004 (Low) |
| ARCH-REV-006 | Round 6: SR-006 (ticket round 2), change 7 | SR-006 | Pass | Pass | 9.95; category 1 = 9.5 | AR-005 (Low) |

## Revision Entries

### ARCH-REV-001 — Windows installs for the current user only

- Canonical design review report: `tickets/in-progress/autobyteus-843-windows-per-user-install/design-review-report.md`
- Review round and trigger: round 1. SR-001 @ `2e25c20b04`, `handoff-design.md`.
- Triggering role, report path, and finding IDs: `/solution_designer`; N/A.
- Relevant solution revision IDs: SR-001
- Prior authoritative decision: N/A
- Current authoritative decision: Fail (Design Impact)
- Baseline: the three parts and the page order match app-builder-lib 25.1.8's templates. The hook name satisfies the template's lowercase guard (makensis 3.0.4.1). Two second runs of the hooks are not walked or decided: `customInit` in the elevated inner instance of an all-users update, and `customInstallMode` in the uninstaller's mode page (AR-001).

#### Prior Finding Resolution

None.

- New or remaining finding IDs: AR-001 (Medium).
- Material classification changes: none.
- Score change: baseline 9.8. Category 11 = 8 (AR-001).
- Recommended recipient: `/solution_designer`.
- Remaining risks or uncertainty: the go-back pattern from a PRE function is proven only by AC-2 on the runner.

### ARCH-REV-002 — SR-002: the elevated inner run and the uninstaller

- Canonical design review report: `tickets/in-progress/autobyteus-843-windows-per-user-install/design-review-report.md` (section "Round 2")
- Review round and trigger: round 2. SR-002 @ `cf2681ac66`, answering ARCH-REV-001.
- Triggering role, report path, and finding IDs: `/solution_designer`; AR-001.
- Relevant solution revision IDs: SR-002
- Prior authoritative decision: Fail (ARCH-REV-001, 9.8)
- Current authoritative decision: Pass
- What changed: the refusal skips the elevated inner run (`UAC_IsInnerInstance`); the force is built into the installer only (`!ifndef BUILD_UNINSTALLER`); both are walked and tested (AC-4 from v1.5.17, AC-6 from Settings → Apps); the five implementation notes are in the design.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open (Medium) | Resolved | SR-002, P-6 | design-spec Changes 1–2, Walk, Tests; templates `installer.nsi`, `assistedInstaller.nsh`, `multiUserUi.nsh`, `UAC.nsh` |

- New or remaining finding IDs: none.
- Material classification changes: none (Small / High).
- Score change: 9.8 → 10. Category 11: 8 → 10.
- Recommended recipient: `/implementation_engineer`; then the informational notice to the Solution Designer.
- Remaining risks or uncertainty: the go-back pattern from a PRE function is proven only by AC-2 on the runner.

### ARCH-REV-003 — SR-003: Tailscale recognition in mirrored WSL (UC-5)

- Canonical design review report: `tickets/in-progress/autobyteus-843-windows-per-user-install/design-review-report.md` (section "Round 3")
- Review round and trigger: round 3. SR-003 @ `78705b61b8` (DEC-5 adds UC-5, REQ-8, AC-8; design change 6).
- Triggering role, report path, and finding IDs: `/solution_designer`; N/A.
- Relevant solution revision IDs: SR-003
- Prior authoritative decision: Pass (ARCH-REV-002, 10)
- Current authoritative decision: Fail (Design Impact), on change 6 only
- What changed: the recognition rule passes (carrier-grade NAT and NetBird keep today's behavior). The new IPv6 range constant and helper duplicate `TAILSCALE_NETWORKS` and `tailscaleInterfaceAddresses` (AR-002). The design's header is stale (AR-003). FU-843-03 records the older IPv4 duplicate.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Resolved | Resolved (unchanged) | SR-002 | changes 1–3 unchanged in SR-003 |

- New or remaining finding IDs: AR-002 (Medium), AR-003 (Low).
- Material classification changes: none (Small / High).
- Score change: 10 → 9.75. Category 5 = 8 (AR-002); category 1 = 9.5 (AR-003).
- Recommended recipient: `/solution_designer`.
- Remaining risks or uncertainty: phone reachability over Tailscale through the Windows/Hyper-V firewall is untested (no tailnet on the runners).

### ARCH-REV-004 — SR-004: one owner of Tailscale's ranges

- Canonical design review report: `tickets/in-progress/autobyteus-843-windows-per-user-install/design-review-report.md` (section "Round 4")
- Review round and trigger: round 4. SR-004 @ `2bc38ab5ac`, answering ARCH-REV-003.
- Triggering role, report path, and finding IDs: `/solution_designer`; AR-002, AR-003.
- Relevant solution revision IDs: SR-004
- Prior authoritative decision: Fail (ARCH-REV-003, 9.75)
- Current authoritative decision: Pass
- What changed: change 6 reuses `TAILSCALE_NETWORKS` through one exported per-interface check (`tailscaleRangeAddressesOf`), which `node-network-service.ts` also calls; `ip-address-ranges.ts` is unchanged; the header names the server change.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-002 | Open (Medium) | Resolved | SR-004 | design-spec change 6; `ip-network.ts` l.28-32; `node-network-service.ts` l.83-93 |
| AR-003 | Open (Low) | Resolved | SR-004 | design-spec l.1-5 |

- New or remaining finding IDs: none.
- Material classification changes: none (Small / High).
- Score change: 9.75 → 10. Category 5: 8 → 10; category 1: 9.5 → 10.
- Recommended recipient: `/implementation_engineer`; then the informational notice to the Solution Designer.
- Remaining risks or uncertainty: phone reachability over Tailscale through the Windows/Hyper-V firewall is untested (no tailnet on the runners); FU-843-03.

### ARCH-REV-005 — SR-005: Tailscale on a hardware-address interface only in mirrored WSL and only `/32`

- Canonical design review report: `tickets/in-progress/autobyteus-843-windows-per-user-install/design-review-report.md` (section "Round 5")
- Review round and trigger: round 5. SR-005 @ `63c2e78c2d`, answering code review CRR-002 CR-2 (High, Design Impact: a network can supply both marks on a hardware-address interface and pass admission).
- Triggering role, report path, and finding IDs: `/solution_designer`; `code-review-report.md` CRR-002 CR-2.
- Relevant solution revision IDs: SR-005
- Prior authoritative decision: Pass (ARCH-REV-004, 10). That pass missed CR-2: it did not check who supplies each mark.
- Current authoritative decision: Pass
- What changed: a hardware-address `100.64/10` address is a candidate only in mirrored WSL (one reader of `AUTOBYTEUS_WSL_NETWORKING`, used by Phone Setup and admission) and only as `/32`; every other one is excluded with no lookup, as before 843. DEC-6 accepts the remaining crafted-lease case on Windows. AC-8 adds the hostile shapes and the empty admission facts. P-8 added.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-2 (code review) | Open (High) | Resolved in design | SR-005, DEC-6, P-8 | design-spec change 6; `node-network-service.ts` l.53-60, l.132, `readAdmissionFacts`; `autobyteus-wsl-start` l.200-203, 221 (mode from `wslinfo`, not network-controlled) |

- New or remaining finding IDs: AR-004 (Low, category 1: the Basis line misses DEC-6 and P-8).
- Material classification changes: none (Small / High).
- Score change: 10 → 9.95. Category 1: 10 → 9.5 (AR-004).
- Recommended recipient: `/implementation_engineer`; then the informational notice to the Solution Designer.
- Remaining risks or uncertainty: DEC-6's crafted `/32` lease on Windows (recommendation: tell the founder now); phone reachability over Tailscale is untested; FU-843-03.

### ARCH-REV-006 — SR-006: the Tailscale way's readiness on the PC's mirrored node

- Canonical design review report: `tickets/in-progress/autobyteus-843-windows-per-user-install/design-review-report.md` (section "Round 6")
- Review round and trigger: round 6. SR-006 @ `68cd4edf62` (ticket round 2): on v1.5.18-beta.2 the Tailscale way stays grey on the founder's PC (P-9).
- Triggering role, report path, and finding IDs: `/solution_designer`; N/A.
- Relevant solution revision IDs: SR-006
- Prior authoritative decision: Pass (ARCH-REV-005, 9.95)
- Current authoritative decision: Pass
- What changed: design change 7 in `phoneConnectionWays.ts`. With `mirroredEmbedded`, the http Tailscale candidate is not probed. Readiness is the reached `https://` name, otherwise the node-reported http address. One exception rule is shared with `local_network`. REQ-9, AC-9…11, DEC-7, DEC-8 and P-9 are added, and AC-10 tests end to end on the founder's PC.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-004 | Open (Low) | Resolved | SR-005 follow-up | design-spec l.4 lists DEC-6 and P-8 |

- New or remaining finding IDs: AR-005 (Low, category 1: stale title, Basis, Classification evidence, change-6 "no desktop change", the round-1 UC-5 walk line and the scope guardrail).
- Material classification changes: none (Small / High kept on the package basis).
- Score change: 9.95 → 9.95. Category 1 = 9.5 (AR-005 replaces AR-004).
- Recommended recipient: `/implementation_engineer`; then the informational notice to the Solution Designer.
- Remaining risks or uncertainty: the `https://` probe from Windows is untested (safe fallback); DEC-6 is now also visible in Phone Setup on Windows; FU-843-03.
