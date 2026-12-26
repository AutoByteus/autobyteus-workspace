# Architecture Review Revision Record (autobyteus-97)

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | 1 / `Architecture Design Complete` | SR-001, SR-002 | N/A | Fail (`Design Impact`) | 9.7; Design Walk 7 | AR-001, AR-002 |
| ARCH-REV-002 | 2 / `SR-003` | SR-003 | Fail | Pass | 10; none below 10 | AR-001, AR-002 (resolved) |
| ARCH-REV-003 | 3 / `SR-004` (after CRR-001) | SR-004 | Pass | Fail (`Design Impact`) | 9.7; Use Cases 7 | AR-003, AR-004 |
| ARCH-REV-004 | 4 / `SR-005` | SR-005 | Fail | Pass | 10; none below 10 | AR-003, AR-004 (resolved) |

## Revision Entries

### ARCH-REV-001 — a failure is told more than once in a team

- Canonical design review report: `design-review-report.md`
- Review round and trigger: 1, the design at `0530e63095`
- Triggering role, report path, and finding IDs: Solution Designer, `solution-handoff.md`; none
- Relevant solution revision IDs: `SR-001`, `SR-002`
- Prior authoritative decision: N/A
- Current authoritative decision: `Fail`
- Baseline established: the gate, the shared owner, the order of `ATTACHED` and `WORKING`, no `ATTACHED` after an end, the single agent's rules and the dependency graph hold. The team's rule for "once per failure" does not.

#### Prior Finding Resolution

None

- New or remaining finding IDs: AR-001 (High), AR-002 (Low)
- Material classification changes: none
- Score change: baseline
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: no real node run yet; the timing in MP-002 was not measured

### ARCH-REV-002 — each member turn is told once

- Canonical design review report: `design-review-report.md`
- Review round and trigger: 2, `SR-003` at `95a93af895`
- Triggering role, report path, and finding IDs: Solution Designer, `solution-revision-record.md`; AR-001, AR-002
- Relevant solution revision IDs: `SR-003`
- Prior authoritative decision: `Fail` (ARCH-REV-001)
- Current authoritative decision: `Pass`
- Review delta: the team reporter's rule, its walks, the tests to have and the document list. The rest of the design and the base are unchanged, so round 1's module graph and checks are carried.

#### Prior Finding Resolution

| Finding | Resolution | Evidence |
| --- | --- | --- |
| AR-001 | Resolved | The rule equals the variant that passed 9 of 9 in round 1 (`evidence/architecture-review/review-r1-results.txt`), plus a limit of 32 turns, judged by reading `agent-turn-failures.ts` |
| AR-002 | Resolved | Change inventory names `application_orchestration.md:343-346` |

- New or remaining finding IDs: none
- Material classification changes: none
- Score change: Design Walk 7 to 10 (both findings resolved)
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: no real node run yet; the timing in MP-002 was not measured

### ARCH-REV-003 — a turn stopped by an internal error is told no more

- Canonical design review report: `design-review-report.md`
- Review round and trigger: 3, `SR-004` at `f3ffb13ef5`, after the code review's `CRR-001`
- Triggering role, report path, and finding IDs: Solution Designer, `solution-handoff.md`; CR-001 (`code-review-report.md`)
- Relevant solution revision IDs: `SR-004`
- Prior authoritative decision: `Pass` (ARCH-REV-002). It was wrong on one row: the table took an error that names no effect for a mended one (CR-001), and this review had not listed the senders.
- Current authoritative decision: `Fail`
- Review delta: the three rows of SR-004, REQ-002, REQ-004, UC-009, DEC-005 and DEC-006. The rules were run behind the real native agent (`evidence/architecture-review/review-r3-results.txt`).

#### Prior Finding Resolution

AR-001 and AR-002 stay resolved. CR-001 is corrected in the design.

- New or remaining finding IDs: AR-003 (High), AR-004 (Low)
- Material classification changes: none
- Score change: Use Cases 10 to 7 (AR-003); Design Walk 10 to 9.5 (AR-004)
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: no real node run by this review; the correction at the source was tried by changing the value in the probe, without the runtime's own tests

### ARCH-REV-004 — a native turn ended by an internal error is a failed turn

- Canonical design review report: `design-review-report.md`
- Review round and trigger: 4, `SR-005` at `cfff541581`
- Triggering role, report path, and finding IDs: Solution Designer, `solution-handoff.md`; AR-003, AR-004
- Relevant solution revision IDs: `SR-004`, `SR-005`
- Prior authoritative decision: `Fail` (ARCH-REV-003)
- Current authoritative decision: `Pass`
- Review delta: UC-010, AC-011, DEC-006, the guardrail's one exception, the changed value and its readers, the compaction's order.

#### Prior Finding Resolution

| Finding | Resolution | Evidence |
| --- | --- | --- |
| AR-003 | Resolved | `evidence/internal-error-turn-probe.txt` (built runtime); `evidence/architecture-review/review-r4-results.txt` (a message already waiting); readers of the value read |
| AR-004 | Resolved | `design-spec.md`, "A paused compaction" and its walk |

- New or remaining finding IDs: none
- Material classification changes: none
- Score change: Use Cases 7 to 10, Design Walk 9.5 to 10 (both findings resolved)
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: no real node run by this review; the runtime's and the server's test runs with the value are the Solution Designer's
