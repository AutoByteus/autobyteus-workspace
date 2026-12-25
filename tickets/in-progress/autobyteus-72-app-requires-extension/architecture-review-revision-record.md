# Architecture Review Revision Record: autobyteus-72

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | 1 / handoff of SR-001 | SR-001 | N/A | Fail | 9.6; 8 | AR-001, AR-002 |
| ARCH-REV-002 | 2 / handoff of SR-002 | SR-002 | Fail | Pass | 10; 10 | AR-001, AR-002 |

## Revision Entries

### ARCH-REV-001 — An application can require an extension, first review

- Canonical design review report: `design-review-report.md`
- Review round and trigger: 1, the Solution Designer's handoff of SR-001
- Triggering role, report path, and finding IDs: Solution Designer, `handoff.md`, N/A
- Relevant solution revision IDs: SR-001
- Prior authoritative decision: N/A
- Current authoritative decision: Fail
- Baseline: the structure, ownership, routes and dependencies hold. The notice says something wrong in two cases: an extension that needs a newer AutoByteus, and a desktop window of another node

#### Prior Finding Resolution

None.

- New or remaining finding IDs: AR-001 Medium, AR-002 Medium
- Material classification changes: None (Medium, High)
- Score change: baseline
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: nothing was rendered; the rendered flow is the implementation's check

### ARCH-REV-002 — Both findings resolved, Pass

- Canonical design review report: `design-review-report.md`
- Review round and trigger: 2, the Solution Designer's handoff of SR-002
- Triggering role, report path, and finding IDs: Solution Designer, `handoff.md`, AR-001 and AR-002
- Relevant solution revision IDs: SR-002
- Prior authoritative decision: Fail (ARCH-REV-001)
- Current authoritative decision: Pass
- What changed: a sixth state with its words and a link to updating; the node's name and the links are two props

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open, Medium | Resolved | SR-002, DEC-003 | `needsNewerAutoByteus` in the state rule, texts, REQ-002, REQ-003, AC-004 (c), AC-009 and the probe; the link equals `pages/applications/index.vue:243` |
| AR-002 | Open, Medium | Resolved | SR-002 | `nodeName` and `linksToSettings` apart, set for panel and phone in the file mapping; AC-004 (e) |

- New or remaining finding IDs: None
- Material classification changes: None (Medium, High)
- Score change: 2 from 8 to 10 (AR-001), 7 from 8 to 10 (AR-002)
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: nothing was rendered yet
