# Architecture Review Revision Record

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1, first handoff | SR-004 | N/A | Fail | 9.6; 8 (Dependency Graph, Design Walk) | AR-001 to AR-006 |
| ARCH-REV-002 | Round 2, corrected design | SR-005 | Fail | Pass | 10; 10 | None open |
| ARCH-REV-003 | Round 3, corrections after code review CRR-001 | SR-006, SR-007 | Pass | Pass | 10; 10 | None open |

## Revision Entries

### ARCH-REV-001 — First review of https between nodes

- Canonical design review report: `design-review-report.md`
- Review round and trigger: round 1, handoff of SR-004 at `ef7b11d6a5`
- Triggering role, report path, and finding IDs: Solution Designer, `solution-handoff.md`, none
- Relevant solution revision IDs: SR-004
- Prior authoritative decision: N/A
- Current authoritative decision: Fail, `Design Impact`
- Baseline established: the pinned connection, the address form, the route, the moved list and the vault's refusal with sharing off are accepted. Four bounded corrections are open

#### Prior Finding Resolution

None.

- New or remaining finding IDs: AR-001 to AR-004 (Medium), AR-005 and AR-006 (Low)
- Material classification changes: none (Medium, High)
- Score change: first score
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: AC-002 unproven; the Docker row on the Windows app unproven

### ARCH-REV-002 — All six findings resolved

- Canonical design review report: `design-review-report.md`
- Review round and trigger: round 2, SR-005 at `d851dba879`
- Triggering role, report path, and finding IDs: Solution Designer, `solution-handoff.md`, AR-001 to AR-006
- Relevant solution revision IDs: SR-005
- Prior authoritative decision: Fail (ARCH-REV-001)
- Current authoritative decision: Pass
- What changed: the corrections and the new `listensOn` rule were checked against the code; the unchanged parts carry over

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open | Resolved | SR-005 | `check:module-cycles` on a scratch clone with the new plan: 0 new pairs, exit 0. The missing edges and the disposition are in Dependency Rules |
| AR-002 | Open | Resolved | SR-005 | Rule 3 and its table: the row only on macOS. The docs step for Linux holds: a container reaches the local-network address as `172.17.0.3` (probe), which the setting can admit |
| AR-003 | Open | Resolved | SR-005 | Rules 1 and 5; `listen` reaches the composition root (`server-runtime.ts:212`, `build-studio-server.ts:325`) |
| AR-004 | Open | Resolved | SR-005 | Pinned Connection: the fetch rejects with the error itself. The same form was run in round 1, at connect and on a tool call |
| AR-005 | Open | Resolved | SR-005 | Four scenario rows |
| AR-006 | Open | Resolved | SR-005 | Contract text and walk |

- New or remaining finding IDs: none
- Material classification changes: none (Medium, High)
- Score change: 9.6 to 10; Dependency Graph 8 to 10 (AR-001), Design Walk 8 to 10 (AR-002 to AR-006)
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: AC-002 unproven; Docker with the Windows app untested

### ARCH-REV-003 — The list asks admission; closing does not wait

- Canonical design review report: `design-review-report.md`
- Review round and trigger: round 3, SR-007 at `8f5cb97bc5`, changed parts only
- Triggering role, report path, and finding IDs: Code Reviewer, `code-review-report.md` (CRR-001), CR-001 and CR-002
- Relevant solution revision IDs: SR-007; SR-006 (beta release) changes no design
- Prior authoritative decision: Pass (ARCH-REV-002)
- Current authoritative decision: Pass
- What changed: `acceptsNetworkOf`, rules 2 and 5 of the list, `destroy()`, two dependency rows and the walk were checked with a prototype on a scratch clone

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001 (design) | Open | Resolved in the design | SR-007 | `acceptsNetworkOf` agrees with `admits` in ten settings; VPN ranges never overlap a local subnet |
| CR-002 (design) | Open | Resolved in the design | SR-007 | Close in 4 ms with no answer, 3 ms with a call in flight |

- Correction of ARCH-REV-002: its overlap verdict "Local network accepted: both read the same store" was wrong. It compared one input, not every way admission says yes
- New or remaining finding IDs: none
- Material classification changes: none (Medium, High)
- Score change: none (10)
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: AC-002 unproven; Docker with the Windows app untested
