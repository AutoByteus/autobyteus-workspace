# Architecture Review Revision Record — autobyteus-959

The latest `design-review-report.md` is authoritative.

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | 1 / first review of the design | SR-001, SR-002 | N/A | Fail (Design Impact) | 9.3; 7 (Data Contract, Design Walk) | AR-001, AR-002, AR-003 |
| ARCH-REV-002 | 2 / answers to ARCH-REV-001 | SR-003 | Fail | Pass | 9.95; 9.5 (Use Cases) | AR-001 to AR-004 |
| ARCH-REV-003 | 3 / answer to the code review's CR-002 | SR-005 | Pass | Fail (Design Impact) | 9.7; 7 (Design Walk) | AR-004, AR-005, AR-006 |
| ARCH-REV-004 | 4 / answers to ARCH-REV-003 | SR-006 | Fail | Pass | 9.9; 9.5 (Use Cases, Owner-To-File Mapping) | AR-005 to AR-008 |

## Revision Entries

### ARCH-REV-001 — Initial baseline

- Canonical design review report: `design-review-report.md` in this folder
- Review round and trigger: 1, first review of the design
- Triggering role, report path, and finding IDs: Solution Designer, `solution-handoff.md`; none
- Relevant solution revision IDs: SR-001, SR-002
- Prior authoritative decision: N/A
- Current authoritative decision: Fail (Design Impact)
- What baseline was established: the structure holds (one wake, one owner of an account change, claims reused, no new module cycle). The hand-over does not ride every first input, and it is delivered again after a notice; the finder of limit-stopped runs is not given the stored fact about applications.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: AR-001 (High), AR-002 (High), AR-003 (Medium)
- Material classification changes: none; Medium / High
- Score change and the findings behind it: first score, 9.3; category 2 = 7 (AR-002), category 6 = 8 (AR-003), category 11 = 7 (AR-001)
- Recommended recipient: Solution Designer
- Remaining risks or uncertainty: the usage-limit path, delegated runs and real vendor programs are not prototyped

### ARCH-REV-002 — The three findings are resolved

- Canonical design review report: `design-review-report.md` in this folder
- Review round and trigger: 2, SR-003
- Triggering role, report path, and finding IDs: Solution Designer, `solution-handoff.md`; AR-001, AR-002, AR-003
- Relevant solution revision IDs: SR-003
- Prior authoritative decision: Fail (Design Impact)
- Current authoritative decision: Pass
- What changed in the review result: categories 2, 6 and 11 are 10; category 1 is 9.5 for one wording finding.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open, High | Resolved | SR-003, DEC-005 | The notice text is true for a switch and a new sign-in; the invariant names the exception; UC-007 is walked for the same person. Telling the facts to a message that comes first there is not built: two coincidences (MP-004), so I no longer ask for it |
| AR-002 | Open, High | Resolved | SR-003, E-22 | "Delivered" also means a notice row with a `preface`. The hand-over is the only notice with `recordAsNotice: false`, and both trace writers store it on notice rows. Existing cases of `runtime-handover-reader.test.ts` still hold by the rule |
| AR-003 | Open, Medium | Resolved | SR-003, E-9, E-23 | The Dependency Rules name the stored owner and folder, the folders per root and the account in use; the live-only fact is forbidden in the finder |

- New or remaining finding IDs: AR-004 (Low, wording)
- Material classification changes: none; Medium / High
- Score change and the findings behind it: 9.3 to 9.95; AR-001 to AR-003 resolved, AR-004 new
- Recommended recipient: Implementation Engineer; the Solution Designer is informed
- Remaining risks or uncertainty: the usage-limit path, delegated runs and real vendor programs are not prototyped

### ARCH-REV-003 — A Stop of one Team member is not known to the finder

- Canonical design review report: `design-review-report.md` in this folder
- Review round and trigger: 3, SR-005
- Triggering role, report path, and finding IDs: code reviewer, `code-review-report.md`, CRR-002, CR-002; Solution Designer, `solution-handoff.md`
- Relevant solution revision IDs: SR-005
- Prior authoritative decision: Pass (SR-003)
- Current authoritative decision: Fail (Design Impact)
- What changed in the review result: SR-005 solves CR-002: the runs come from the history, one rule for the finder and the wake, the Org opened first, no new module cycle. Rounds 1 and 2 had passed the gap behind CR-002, and also the one now found as AR-005.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 to AR-003 | Resolved | Resolved | SR-003 | Implemented; their parts of the design are unchanged. AR-003's rule (stored owner) stays in DS-003 |
| AR-004 | Open, Low | Resolved | SR-005 | REQ-004 and AC-005 name DEC-005; DS-002 lists UC-001 to 008 |

- New or remaining finding IDs: AR-005 (High), AR-006 (Low, wording)
- Material classification changes: none; Medium / High
- Score change and the findings behind it: 9.95 to 9.7; category 11 from 10 to 7 (AR-005), category 10 from 10 to 9.5 (AR-006), category 1 from 9.5 to 10 (AR-004 resolved)
- Recommended recipient: Solution Designer
- Remaining risks or uncertainty: `RootHistory` as a class, a stopped Org staying closed and the Team with an idle coordinator are designed, not run

### ARCH-REV-004 — A Stop inside a Team or Org is stored and holds

- Canonical design review report: `design-review-report.md` in this folder
- Review round and trigger: 4, SR-006
- Triggering role, report path, and finding IDs: Solution Designer, `solution-revision-record.md`; AR-005, AR-006
- Relevant solution revision IDs: SR-006
- Prior authoritative decision: Fail (Design Impact)
- Current authoritative decision: Pass
- What changed in the review result: categories 10 and 11 are 10; categories 1 and 9 are 9.5 for one wording finding each.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-005 | Open, High | Resolved | SR-006, E-29, E-30 | `TurnFailureStops` writes the ended turn at the Stop of a member, a Team and an Org; the finder leaves it out, also after a restart. It is wider than my finding: a Team or Org that is stopped and used again is covered too. All callers of the three Stops were read |
| AR-006 | Open, Low | Resolved | SR-006 | Step 6 names `restart_resume.md:209-217`; the investigation notes give SR-006 |

- New or remaining finding IDs: AR-007 (Low, wording), AR-008 (Low, wording)
- Material classification changes: none; Medium / High
- Score change and the findings behind it: 9.7 to 9.9; category 11 from 7 to 10 (AR-005 resolved), category 10 from 9.5 to 10 (AR-006 resolved), category 9 from 10 to 9.5 (AR-007), category 1 from 10 to 9.5 (AR-008)
- Recommended recipient: Implementation Engineer; the Solution Designer is informed
- Remaining risks or uncertainty: Continue on a stopped member and a restart between Stop and switch are designed, not run
