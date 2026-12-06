# Architecture Review Revision Record — phone-setup-followups

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1 / initial review request from `/solution_designer` | SR-001, SR-002 | N/A | Fail (Design Impact) | AR-001, AR-002 |
| ARCH-REV-002 | Round 2 / SR-003 revision for ARCH-REV-001 | SR-001, SR-002, SR-003 | Fail | Pass | AR-001, AR-002 (resolved) |
| ARCH-REV-003 | Round 3 / SR-004 transport-check diagnostics (implementation `Unclear`) | SR-001…SR-004 | Pass | Pass | None |
| ARCH-REV-004 | Round 4 / SR-005 PFU-001 Allow on a network refusal (D-6) | SR-001…SR-005 | Pass | Pass | None |
| ARCH-REV-005 | Round 5 / SR-006 D-2 replaced by a hosted ATS-decision test | SR-001…SR-006 | Pass | Pass | None |

## Revision Entries

### ARCH-REV-001 — Initial review of the PFU-002…005 design

- Canonical design review report: `/Users/normy/autobyteus-org/autobyteus-task-worktrees/phone-setup-followups-20261205/tickets/in-progress/phone-setup-followups/design-review-report.md`
- Review round and trigger: round 1; `/solution_designer` request (SR-002), 2026-12-05
- Triggering role, report path, and finding IDs: Solution Designer, `handoff.md`; N/A
- Relevant solution revision IDs: SR-001, SR-002
- Prior authoritative decision: N/A
- Current authoritative decision: `Fail`, `Design Impact`
- Baseline established: the behavior basis is confirmed for BEH-001…005, and classification `Medium`/`High` is confirmed. ATS (DS-001), the Serve read (DS-003) and the overall store sequencing (DS-002, DS-004) pass. Two design-spec corrections are needed: the port rule for a `local_container` with no position port (MP-001, Reachable), and the missing name-rule rows, `D-n` references and a stale code comment.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: AR-001 (Medium, blocking), AR-002 (Low)
- Material classification changes: none
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: RSK-001…003, R-4; non-blocking recommendations in the report's Residual Risks (AC-003 host-side precheck, `203.0.113.10` escalation trigger, multi-mapping tie-break, AC-004 check location, smoke-skip wiring)

### ARCH-REV-002 — Re-review of the SR-003 revision

- Canonical design review report: `/Users/normy/autobyteus-org/autobyteus-task-worktrees/phone-setup-followups-20261205/tickets/in-progress/phone-setup-followups/design-review-report.md`
- Review round and trigger: round 2; `/solution_designer` SR-003 (revision for ARCH-REV-001), 2026-12-05
- Triggering role, report path, and finding IDs: Solution Designer, `handoff.md` section "SR-003"; AR-001, AR-002
- Relevant solution revision IDs: SR-001, SR-002, SR-003
- Prior authoritative decision: `Fail` (Design Impact)
- Current authoritative decision: `Pass`
- What changed in the review result: the behavior basis was reconfirmed against the SR-003 requirements clarification (REQ-005/006, DEC-010, AC-015, approved within the direction). The D-4 port-rule table and the D-5 name-rule table were verified against the code. The SR-003 Data Contract Validation rows, interfaces, removal plan, examples and change sequence were rechecked. All five round-1 recommendations were adopted. Two implementation notes were added: N-1 (`nodePort: number | null` vs. `portOfBaseUrl`, which never returns null) and N-2 (the port value when no Serve read happens). Neither is a finding.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open (Medium, blocking) | Resolved | SR-003; design D-4 (table), Interface Boundary Mapping, Data Contract Validation MP-001 rows, Examples "Port choice, no preferred port"; requirements DEC-010, AC-015 | The table covers each Serve state × preferred present/absent and is total. The types are `preferredPort: number \| null` → `{ port: number; portUnconfirmed }`. `composeConnectionWays` has no `null`, and remote passes 443 with a recorded reason. The tie-break is defined. The test list has one case per table cell plus a store case for a non-loopback `local_container`. Never 443 for MP-001 |
| AR-002 | Open (Low) | Resolved | SR-003; design "Design Decisions" D-1…D-5, D-5 table, Removal plan row for `node-network-service.ts` l.94 | `D-n` references resolve. D-5 covers embedded, `local_container`, remote, and remote + `runsInContainer` → "Docker <port>". The class comment is listed with its replacement text |

- New or remaining finding IDs: None
- Material classification changes: none (`Medium` / `High`)
- Recommended recipient: `/implementation_engineer` (primary); `/solution_designer` (informational)
- Remaining risks or uncertainty: RSK-001…003, R-4; implementation notes N-1, N-2; DEC-008 (PFU-001) pending with the user (SR-004 if answered before the implementation handoff)

### ARCH-REV-003 — Review of the SR-004 transport-check delta

- Canonical design review report: `/Users/normy/autobyteus-org/autobyteus-task-worktrees/phone-setup-followups-20261205/tickets/in-progress/phone-setup-followups/design-review-report.md`
- Review round and trigger: round 3; `/solution_designer` SR-004, 2026-12-06, after the implementation engineer returned `Unclear` (red-first run `47503431123`: host precheck timed out at `100.64.0.10`)
- Triggering role, report path, and finding IDs: Implementation Engineer via the Solution Designer; `handoff.md` section "SR-004", investigation P-6; no review finding IDs
- Relevant solution revision IDs: SR-001…SR-004
- Prior authoritative decision: `Pass` (ARCH-REV-002)
- Current authoritative decision: `Pass`
- What changed in the review result: reviewed the D-2 delta (precheck tries every alias; diagnostics written on failure; one diagnostic dispatch; outcomes O-1 firewall allow in CI only, O-2 another `100.64/10` address outside any runner route, O-3 `Unclear` with evidence), the escalation trigger and change sequence step 1. Recorded MP-002 (observed; cause `Unclear` between H1 and H2; each fix is gated on the diagnostic that establishes it). Requirements are unchanged, and AC-001…003 are still proven by the same criteria. Added non-blocking recommendations R-5 (record `pf` state) and R-6 (allow the resolved interpreter binary, or turn the application firewall off on the ephemeral runner). P-6's log facts were taken as recorded: the run log could not be re-read here, and the script at `1a7559c46c` corroborates them.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Resolved (ARCH-REV-002) | Resolved | SR-003 | Unaffected by SR-004 (D-4 unchanged) |
| AR-002 | Resolved (ARCH-REV-002) | Resolved | SR-003 | Unaffected by SR-004 (D-5 unchanged) |

- New or remaining finding IDs: None
- Material classification changes: none (`Medium` / `High`)
- Recommended recipient: `/implementation_engineer` (primary); `/solution_designer` (informational)
- Remaining risks or uncertainty: MP-002's cause until the diagnostic dispatch; R-5, R-6; RSK-001…003, R-4; N-1, N-2 if not yet resolved; PFU-001 comes as SR-005

### ARCH-REV-004 — Review of SR-005 (PFU-001, D-6)

- Canonical design review report: `/Users/normy/autobyteus-org/autobyteus-task-worktrees/phone-setup-followups-20261205/tickets/in-progress/phone-setup-followups/design-review-report.md`
- Review round and trigger: round 4; `/solution_designer` SR-005, 2026-12-06 (the user approved DEC-008 A)
- Triggering role, report path, and finding IDs: Solution Designer, `handoff.md` section "SR-005"; no review finding IDs
- Relevant solution revision IDs: SR-001…SR-005
- Prior authoritative decision: `Pass` (ARCH-REV-003)
- Current authoritative decision: `Pass`
- What changed in the review result: added BEH-006 to the basis table (REQ-011 user-approved; DEC-011 take-back). Reviewed D-6 against `nodeIdentityProbe.ts`, `phoneAccessStore.ts`, `PhoneWayTab.vue`, `phoneConnectionWays.ts` (`blockedReason`) and `network-admission.ts`. The probe already yields `network_refused`; admission admits the node's allowed subnets and refreshes on an allow; containers admit all, so the offer serves non-container nodes in practice. Recorded MP-003 (a refusal at a reused private address from a node other than the target): reachable, and handled by DEC-011's take-back, so no extra machinery. Added notes N-3 (`showCode` returns early on a null address; `allowThenConfirm` must branch before it and hold `creating`) and R-7 (DS-005 arrow chain, form only).

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Resolved | Resolved | SR-003 | Unaffected by SR-005 (D-4 unchanged) |
| AR-002 | Resolved | Resolved | SR-003 | Unaffected by SR-005 (D-5 unchanged) |

- New or remaining finding IDs: None
- Material classification changes: none (`Medium` / `High`; D-6 changes when a network allow is written)
- Recommended recipient: `/implementation_engineer` (primary); `/solution_designer` (informational)
- Remaining risks or uncertainty: the remote case of PFU-001 is proven by store tests against a simulated refusal, not on two computers (P-3…P-5); N-3, R-7; SR-004's MP-002 until the diagnostic dispatch; R-5, R-6; N-1, N-2 if not yet resolved; RSK-001…003, R-4

### ARCH-REV-005 — Review of SR-006 (D-2: prove the ATS decision, not reachability)

- Canonical design review report: `/Users/normy/autobyteus-org/autobyteus-task-worktrees/phone-setup-followups-20261205/tickets/in-progress/phone-setup-followups/design-review-report.md`
- Review round and trigger: round 5; `/solution_designer` SR-006, 2026-12-06, after the implementation engineer's `Unclear` (D-2 O-3; run `47618063469`)
- Triggering role, report path, and finding IDs: Implementation Engineer via the Solution Designer; `handoff.md` section "SR-006", P-9, `evidence/host-precheck-47618063469.txt`; no review finding IDs
- Relevant solution revision IDs: SR-001…SR-006
- Prior authoritative decision: `Pass` (ARCH-REV-004)
- Current authoritative decision: `Pass`
- What changed in the review result: verified P-9 from the extracted log (all aliases time out; firewall and pf off; every route `lo0`). Reviewed the new D-2: a hosted unit-test target (`TEST_HOST` = the app) asserting -1022 or not for eight URLs at port 9, run red first through `-only-testing` in the core-test step; the branch-only alias machinery removed; `check_transport_wiring` and the AC-004 mutations updated. DEC-012 restates how AC-001…AC-003 are verified (evidence decision; intended behavior unchanged; AC-005 keeps the device check). Recorded MP-004 (ATS decides before DNS for the host-name case): `Unclear` until red first, and covered by the escalation trigger. MP-002 and R-5/R-6 are superseded. Added R-8 (three stale spec lines) and N-4 (bound the hosted test's run time; use its attachment as the evidence).

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Resolved | Resolved | SR-003 | Unaffected (D-4 unchanged) |
| AR-002 | Resolved | Resolved | SR-003 | Unaffected (D-5 unchanged) |

- New or remaining finding IDs: None
- Material classification changes: none (`Medium` / `High`; the CI sudo/alias step is gone, but the ATS policy, the owner route and the host program keep the risk High)
- Recommended recipient: `/implementation_engineer` (primary); `/solution_designer` (informational)
- Remaining risks or uncertainty: MP-004 and ASM-001 until the red-first run; an actual open on a device stays AC-005; R-8, N-4; N-1…N-3 if unresolved; RSK-001…003, R-4
