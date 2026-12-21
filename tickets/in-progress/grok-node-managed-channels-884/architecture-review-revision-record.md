# Architecture Review Revision Record

The latest [design-review-report.md](design-review-report.md) is authoritative.

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1, `Architecture Design Complete` | SR-001 | N/A | Fail, `Design Impact` | 9.6; 8 (categories 1 and 11) | AR-001, AR-002, AR-003 |
| ARCH-REV-002 | Round 2, SR-002 | SR-002 | Fail | Fail, `Design Impact` | 9.4; 7 (categories 1 and 2) | AR-001 to AR-003 resolved; AR-004, AR-005, AR-006 new |

## Revision Entries

### ARCH-REV-001 — `Initial review of the latest Grok on nodes`

- Canonical design review report: [design-review-report.md](design-review-report.md)
- Review round and trigger: round 1, the completed design
- Triggering role, report path, and finding IDs: Solution Designer, [design-spec.md](design-spec.md); none
- Relevant solution revision IDs: `SR-001`
- Prior authoritative decision: `N/A`
- Current authoritative decision: `Fail`, `Design Impact`
- What baseline was established: the data contract, the persisted copies, ownership, dependencies and the two turn fixes hold. Two parts of UC-002 do not: stopping xAI's installer, and the node its update path and container test start from.

#### Prior Finding Resolution

None

- New or remaining finding IDs: AR-001 (`Medium`), AR-002 (`Medium`), AR-003 (`Low`)
- Material classification changes: none (`Medium`, `High`)
- Score change and the findings behind it: first score, 9.6
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: see Residual Risks in the report
- Note: `SR-002` was announced when this round was finished (the user corrected the channel and Switch rule for nodes). The next round reviews `SR-002`.

### ARCH-REV-002 — `One Switch rule for every install`

- Canonical design review report: [design-review-report.md](design-review-report.md)
- Review round and trigger: round 2, SR-002
- Triggering role, report path, and finding IDs: Solution Designer, [design-spec.md](design-spec.md); AR-001, AR-002, AR-003
- Relevant solution revision IDs: `SR-002`
- Prior authoritative decision: `Fail`
- Current authoritative decision: `Fail`, `Design Impact`
- What changed in the review result: the round 1 findings are resolved. Nodes now have two channels, and that brings two new problems on Grok 1.x: a restart can take the image's 2.x, and the channel can't be read from `grok --version`.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open | Resolved | SR-002 | DS-002 "stopping an install", REQ-010, AC-013, file mapping. It stops the process group, which ended the real script in my round 1 check. `signalProcessGroups` exists and fits |
| AR-002 | Open | Resolved | SR-002 | UC-002, UC-004, REQ-003, the example and the walk start from states that can occur. DEC-002 records that the user was told. The level file and the built-image check are described |
| AR-003 | Open | Resolved | SR-002 | Both documents and both comments are in the file mapping |

- New or remaining finding IDs: AR-004 (`High`), AR-005 (`High`), AR-006 (`Low`)
- Material classification changes: none
- Score change and the findings behind it: 9.6 to 9.4. Categories 10 and 11 are back at 10. Category 1 goes from 8 to 7 (AR-002 resolved, AR-005 new), category 2 from 10 to 7 (AR-004), category 9 from 10 to 9.5 (AR-006)
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: how many nodes have a stale Grok cache is unknown; I did not look at a live node
