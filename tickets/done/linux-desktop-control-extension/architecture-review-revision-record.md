# Architecture Review Revision Record

## Revision Index
| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | 1 / Architecture Design Complete | SR-002 | N/A | Fail (Design Impact) | 9.0; 7 | AR-001 to AR-008 |
| ARCH-REV-002 | 2 / revised design | SR-003 | Fail | Pass | 9.9; 9.5 | AR-001 to AR-008 resolved; AR-009, AR-010 new |
| ARCH-REV-003 | 3 / design revision for CR-004 | SR-004, SR-005 | Pass | Pass | 9.9; 9.5 | AR-009, AR-010 resolved; AR-011 new |
| ARCH-REV-004 | 4 / design revision for DR-001 | SR-006 | Pass | Pass | 10; 10 | AR-011 resolved; none new |

## Revision Entries

### ARCH-REV-001: initial baseline
- Canonical design review report: `design-review-report.md`
- Review round and trigger: 1, `Architecture Design Complete`
- Triggering role, report path, and finding IDs: Solution Designer, `solution-handoff.md`, none
- Relevant solution revision IDs: SR-002
- Prior authoritative decision: N/A
- Current authoritative decision: Fail
- What baseline was established: structure, ownership and dependencies hold. Outcomes missing from the contract: agents without a history row, two choices in GNOME's prompt, failures of the session program, pictures while Off, a prompt from an agent's call, the readiness rule.

#### Prior Finding Resolution
None

- New or remaining finding IDs: AR-001, AR-002, AR-005 (High); AR-003, AR-004, AR-006, AR-007 (Medium); AR-008 (Low)
- Material classification changes: None (Large, High)
- Score change: initial, 9.0
- Recommended recipient: Solution Designer
- Remaining risks or uncertainty: a session closed by logout or an unplugged screen (MP-5); the real lock

### ARCH-REV-002: outcomes completed, Pass
- Canonical design review report: `design-review-report.md`
- Review round and trigger: 2, the design revised for ARCH-REV-001 (`a5fdbbe9ad`)
- Triggering role, report path, and finding IDs: Solution Designer, `solution-handoff.md`, AR-001 to AR-008
- Relevant solution revision IDs: SR-003
- Prior authoritative decision: Fail
- Current authoritative decision: Pass
- What changed in the review result: every missing outcome now has an owner, a message and a card state

#### Prior Finding Resolution
| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open, High | Resolved | SR-003 | `inUse` apart from `agentName`; card state 12; the source in `run-events-composition.ts` covers team members |
| AR-002 | Open, High | Resolved | SR-003 | `incomplete` with `turnOn`; prototype reads all three switches; card steps name the clipboard |
| AR-003 | Open, Medium | Resolved | SR-003 | Card states 3 to 9, one for each notice kind |
| AR-004 | Open, Medium | Resolved | SR-003 | `failed`, the table of ends, 2.5 s for `forget` within the node's 5 s |
| AR-005 | Open, High | Resolved | SR-003 | `start` and `stop(ctx)` delete all pictures; `stop` clears the timer |
| AR-006 | Open, Medium | Resolved | SR-003, DEC-008 | `Lookup` first (R-4); 1 s is enough also after a cold portal start (R-5); the remaining case is recorded and decided |
| AR-007 | Open, Medium | Resolved | SR-003 | Readiness rule, packages (exist, R-8), `status(ctx)`; the node's real environment satisfies the rule (R-7) |
| AR-008 | Open, Low | Resolved | SR-003 | `ExtensionRole` in the Dependency Rules |

- New or remaining finding IDs: AR-009, AR-010 (Low)
- Material classification changes: None (Large, High)
- Score change: 9.0 to 9.9. Categories 1, 2, 5, 6 and 11 rose with the resolved findings
- Recommended recipient: Implementation Engineer
- Remaining risks or uncertainty: DEC-008 if the user objects; the real lock, logout and unplugged screen

### ARCH-REV-003: one fixed app id, Pass
- Canonical design review report: `design-review-report.md`
- Review round and trigger: 3, design revision SR-005 (`44c96f435f`) after CRR-004
- Triggering role, report path, and finding IDs: Solution Designer, `solution-handoff.md`; Code Reviewer's CR-004
- Relevant solution revision IDs: SR-005. SR-004 adds only the releases (REQ-013, AC-011)
- Prior authoritative decision: Pass
- Current authoritative decision: Pass
- What changed in the review result: ARCH-REV-002 had left the app id as a residual risk; the design now removes it. Reviewed: the app file, `Register`, the readiness rule, Remove
- Own checks: R-9 to R-11, `evidence/architecture-review/`

#### Prior Finding Resolution
| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-009 | Open, Low | Resolved | Implementation | `desktop_session.py` lists `stopped` before `started`; `index.mjs` stores it and answers `stopped` |
| AR-010 | Open, Low | Resolved | Implementation | The row in `prototype-contract.md` stands alone |

- New or remaining finding IDs: AR-011 (Low)
- Material classification changes: None (Large, High)
- Score change: overall 9.9 as before. Category 2 rose to 10; category 1 stays 9.5, now for AR-011
- Recommended recipient: Implementation Engineer
- Remaining risks or uncertainty: the fixed id under real systemd scopes and over a real update (API-V02, API-V05)

### ARCH-REV-004: contract version 6, Pass
- Canonical design review report: `design-review-report.md`
- Review round and trigger: 4, design revision SR-006 (`f69a29b059`) after delivery's DR-001
- Triggering role, report path, and finding IDs: Solution Designer, `solution-handoff.md`; DR-001
- Relevant solution revision IDs: SR-006
- Prior authoritative decision: Pass
- Current authoritative decision: Pass
- What changed in the review result: the contract was compared with autobyteus-834 and autobyteus-945 field by field ("What else could clash"); the module graph was run again on the moved base
- Own checks: R-12 to R-14

#### Prior Finding Resolution
| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-011 | Open, Low | Resolved | IR-003 | `TEXT.notSupported` in `index.mjs` says "it is not GNOME on Wayland, or it is too old"; `README.md` names portal 1.19.4 |

- New or remaining finding IDs: None
- Material classification changes: None (Large, High)
- Score change: 9.9 to 10; category 1 rose with AR-011
- Recommended recipient: Implementation Engineer
- Remaining risks or uncertainty: the merged code is not built yet; the number can move to 7
