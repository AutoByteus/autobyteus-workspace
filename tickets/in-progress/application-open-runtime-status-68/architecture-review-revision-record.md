# Architecture Review Revision Record

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1, architecture design complete | SR-001, SR-002 | N/A | Fail | 9.4; Design Walk 7 | AR-001 to AR-006 |
| ARCH-REV-002 | Round 2, SR-003 | SR-001, SR-003 | Fail | Fail | 9.8; Design Walk 8 | AR-001 to AR-006 resolved; AR-007, AR-008 new |
| ARCH-REV-003 | Round 3, SR-005 (new design) | SR-005 | Fail | Fail | 9.7; Design Walk 7 | AR-001 to AR-008 obsolete; AR-009, AR-010 new |
| ARCH-REV-004 | Round 4, SR-006 | SR-005, SR-006 | Fail | Pass | 10.0 (9.95); Use Cases 9.5 | AR-009, AR-010 resolved; AR-011 new |

## Revision Entries

### ARCH-REV-001 — The split is right; a question needs an end

- Canonical design review report: `design-review-report.md`
- Review round and trigger: 1, handoff from the Solution Designer
- Triggering role, report path, and finding IDs: Solution Designer, `handoff-solution-design.md`, none
- Relevant solution revision IDs: SR-001, SR-002
- Prior authoritative decision: N/A
- Current authoritative decision: Fail (Design Impact)
- What baseline was established: behavior basis, contract, owners and dependencies confirmed against the code; the import check repeated with own stubs; a silent Claude and the short reads tried (`evidence/architecture-review/`)

#### Prior Finding Resolution

None

- New or remaining finding IDs: AR-001 (High), AR-002 to AR-005 (Medium), AR-006 (Low)
- Material classification changes: none
- Score change and the findings behind it: first score
- Recommended recipient: Solution Designer
- Remaining risks or uncertainty: see Residual Risks in the report

### ARCH-REV-002 — Six resolved; a local model server is not asked again

- Canonical design review report: `design-review-report.md`
- Review round and trigger: 2, the revision after round 1
- Triggering role, report path, and finding IDs: Solution Designer, `handoff-solution-design.md`, AR-001 to AR-006
- Relevant solution revision IDs: SR-001, SR-003
- Prior authoritative decision: Fail
- Current authoritative decision: Fail (Design Impact)
- What changed: the design has the ends, the following reads, one owner of "can be entered", the mark in the execution profile and the person's view of a check. The new parts were reviewed as new design

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | How It Was Verified |
| --- | --- | --- | --- |
| AR-001 | Open, High | Resolved | the reader's total record of ends; `claude-model-catalog.ts` passes the deadline on and `claude-sdk-client.ts` throws its error; `silent-claude-with-end.mjs` run again: ended after 3.0 s, no program left. The claim beside it about a local model server is AR-007 |
| AR-002 | Open, Medium | Resolved | table "Who begins a question", `mustAsk`, the contract; `reading-rules.mjs` run again; the unreadable account file has an identity. No rest of the 10-second rule found |
| AR-003 | Open, Medium | Resolved | `savedSetupAllowsEntry` against `applicationSetupGate.ts`, the notice and the phone's reading; each saved state has its text; no loop |
| AR-004 | Open, Medium | Resolved, in another place than suggested | `agent-run-manager.ts:145-152`, `agent-run-backend-preparation.ts`, `build-application-platform-runtime.ts`: every start passes, the wrapper keeps `cancel` and `release`, nothing is connected after construction |
| AR-005 | Open, Medium | Resolved | table "What the person sees" against `checkAgain` and the saves in `useApplicationLaunchSetup.ts` |
| AR-006 | Open, Low | Resolved | Ownership Map, reader |

- New or remaining finding IDs: AR-007 (Medium), AR-008 (Low)
- Material classification changes: none
- Score change and the findings behind it: 9.4 to 9.8. Data-Flow Spines 8 to 10 (AR-002), Ownership Overlap 8 to 10 (AR-003), Design Walk 7 to 8 (AR-001, AR-004, AR-005, AR-006 resolved, AR-007 new), Dependency Graph 10 to 9.5 (AR-008)
- Recommended recipient: Solution Designer
- Remaining risks or uncertainty: see Residual Risks in the report

### ARCH-REV-003 — No check any more; one refusal is lost with it

- Canonical design review report: `design-review-report.md`
- Review round and trigger: 3, a new design after the user's decision that no runtime is checked for an application
- Triggering role, report path, and finding IDs: Solution Designer, `handoff-solution-design.md`, AR-007, AR-008
- Relevant solution revision IDs: SR-005 (replaces SR-002 to SR-004)
- Prior authoritative decision: Fail
- Current authoritative decision: Fail (Design Impact)
- What changed: the kept runtime answers are gone. The whole design was reviewed as new: the meaning of `readiness`, the Codex client part in a prototype, the readers of what is removed, the planned edges with the import check, and a start with a model that is no longer offered on the built server

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | How It Was Verified |
| --- | --- | --- | --- |
| AR-001 to AR-006 | Resolved in round 2 | Obsolete | the kept answers, their questions and their ends are not in SR-005 |
| AR-007 | Open, Medium | Obsolete | no kept answer and no "Check again"; the requirement it protected is gone (SR-005 numbers the requirements anew) |
| AR-008 | Open, Low | Obsolete | the wrapped factories are not in SR-005 |

- New or remaining finding IDs: AR-009 (High), AR-010 (Low)
- Material classification changes: none
- Score change and the findings behind it: scored anew, 9.7. Design Walk 7 (AR-009, AR-010); all others 10
- Recommended recipient: Solution Designer
- Remaining risks or uncertainty: see Residual Risks in the report

### ARCH-REV-004 — The runtime says that a model is gone; ready for implementation

- Canonical design review report: `design-review-report.md`
- Review round and trigger: 4, the revision after round 3; changed parts only
- Triggering role, report path, and finding IDs: Solution Designer, `handoff-solution-design.md`, AR-009, AR-010
- Relevant solution revision IDs: SR-005, SR-006
- Prior authoritative decision: Fail
- Current authoritative decision: Pass
- What changed: AC-007 and DEC-003 let the runtime say that the model of a single agent's first start is gone; the false statements are corrected; the order of the remembered error is written

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | How It Was Verified |
| --- | --- | --- | --- |
| AR-009 | Open, High | Resolved, through the requirements | each of the six runtimes checked at a single agent's first start: two run by the designer, three in the code and tests, DeepSeek Harness by an own run (`evidence/architecture-review/dsh-unknown-model.mjs`). Each names the model, none takes another |
| AR-010 | Open, Low | Resolved | the text in "Codex that is not installed" against the prototype of round 3 |

- New or remaining finding IDs: AR-011 (Low)
- Material classification changes: none
- Score change and the findings behind it: 9.7 to 10.0. Design Walk 7 to 10 (AR-009, AR-010 resolved), Use Cases And Behavior Basis 10 to 9.5 (AR-011)
- Recommended recipient: Implementation Engineer
- Remaining risks or uncertainty: see Residual Risks in the report
