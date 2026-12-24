# Architecture Review Revision Record

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | 1 / first review | SR-001, SR-002 | N/A | Fail | 9.2; Design Walk 7 | AR-001 to AR-006 |
| ARCH-REV-002 | 2 / SR-003 | SR-003 | Fail | Pass | 9.95; Design Walk 9.5 | AR-001 to AR-006 resolved; AR-007 (Low) |

## Revision Entries

### ARCH-REV-001 — First review of the design

- Canonical design review report: `design-review-report.md`
- Review round and trigger: 1, handoff of SR-002 by the Solution Designer
- Triggering role, report path, and finding IDs: N/A
- Relevant solution revision IDs: SR-001, SR-002
- Prior authoritative decision: N/A
- Current authoritative decision: Fail, `Design Impact`
- Baseline established: the access-code shape, DEC-002, DEC-004, the split queries, the pair state per row, the dependency graph and the removal plan hold. One-click Pair, Add node, the announced address, the source of "accepted" and the rule for "Needs connecting" rows need changes.

#### Prior Finding Resolution

None

- New or remaining finding IDs: AR-001 (High), AR-002 (High), AR-003 to AR-006 (Medium)
- Material classification changes: none (Medium, High)
- Score change: N/A
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: none beyond the report's Residual Risks

### ARCH-REV-002 — This node's answer replaces the guess

- Canonical design review report: `design-review-report.md`
- Review round and trigger: 2, SR-003 answering ARCH-REV-001
- Triggering role, report path, and finding IDs: Solution Designer, `solution-revision-record.md`, AR-001 to AR-006
- Relevant solution revision IDs: SR-003
- Prior authoritative decision: Fail
- Current authoritative decision: Pass
- What changed: the window's node now says whether an address is on its local network and accepted; one plan and one store carry the question; the announcement follows the present addresses; the setup-code rule is exact.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open, High | Resolved | SR-003, REQ-007, DS-004 | Both premises walked: another home's node and a container here answer `none`, today's rule. `NetworkAdmission` holds subnets with this computer's own address (`network-admission.ts`, `ip-network.ts`) |
| AR-002 | Open, High | Resolved | REQ-006, AC-009, Ownership Map `AddNodePanel` | Filled in only when empty or still holding an earlier code's address; both orders in AC-009 |
| AR-003 | Open, Medium | Resolved | REQ-007, F-12, `nodeChangeDialogStore` | The three controls all pass through `pairDirect` or `request('finish')`; no other caller found |
| AR-004 | Open, Medium | Resolved | REQ-008, Overlap table | Every pair prompt reads admission's answer; only the visibility switch keeps the stored one, for its own question |
| AR-005 | Open, Medium | Resolved | REQ-011, DS-007, AC-014 | Addresses in the announcer's key and TXT; the library replaces a service when its TXT changes (`browser.js`) |
| AR-006 | Open, Medium | Resolved | DEC-007, QR-002 | Contract, QR-002, UC-008, Preserved Behavior Boundary and the NA-5 row agree |

- New or remaining finding IDs: AR-007 (Low, passed with)
- Material classification changes: none (Medium, High)
- Score change: 9.2 to 9.95. Categories 1, 2 and 5 rise from 8 to 10 (AR-005, AR-006, AR-004); 11 from 7 to 9.5 (AR-001 to AR-003 resolved, AR-007 new). Others carried from ARCH-REV-001, their new parts checked.
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: R-2 and R-3 accepted. Nothing built or tested yet.
