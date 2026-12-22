# Architecture Review Revision Record

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1 / Architecture Design Complete (Task autobyteus-150, Small/Low, standing user rule) | SR-001, SR-002 | N/A | Fail (Design Impact) | 9.75; Removal And Legacy 8 | AR-001 |
| ARCH-REV-002 | Round 2 / SR-003 (AR-001 fix) and SR-004 (base refresh) | SR-003, SR-004 | Fail (Design Impact) | Pass | 10; none below 10 | AR-001 resolved |
| ARCH-REV-003 | Round 3 / SR-005 and SR-006 (code review CRR-001 CR-001) | SR-005, SR-006 | Pass | Fail (Design Impact) | 9.75; Removal And Legacy 8 | AR-002 |
| ARCH-REV-004 | Round 4 / SR-007 (AR-002 fix) | SR-007 | Fail (Design Impact) | Fail (Design Impact) | 9.75; Removal And Legacy 8 | AR-002 resolved; AR-003 |
| ARCH-REV-005 | Round 5 / SR-008 (AR-003 fix) | SR-008 | Fail (Design Impact) | Pass | 10; none below 10 | AR-003 resolved |

## Revision Entries

### ARCH-REV-001 — Part 3 reproduces exactly; three dead members remain in touched files

- Canonical design review report: `tickets/in-progress/dead-exports-sweep-3/design-review-report.md`
- Review round and trigger: round 1, the Solution Designer's Architecture Design Complete (SR-002) at records commit `3f763e187e`, base `673baca1f7`.
- Triggering role, report path, and finding IDs: Solution Designer, `solution-handoff.md`; no prior findings.
- Relevant solution revision IDs: SR-001, SR-002
- Prior authoritative decision: N/A
- Current authoritative decision: `Fail`, Design Impact.
- What changed in the review result or what baseline was established: I rebuilt SD-00 on `673baca1f7` in a throwaway worktree. Every check the design names matches SD-01:
  - the AC-001 greps;
  - cycles 76/220/254, 0 new pairs, no finding;
  - emitted JS: 12 of 21 identical;
  - the gate at 840 in 272;
  - unused check: the same 60 as SD-03;
  - the 76 suites: 69 passed, 6 skipped, and only the root-only E-002/E-004 failed.

  The all-member scans found three dead members in touched files (AR-001). The design's write-only scan had covered private members only.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: AR-001 (Medium).
- Material classification changes: none. Still Small/Low.
- Score change and the resolved or new findings behind it: baseline 9.75; Removal And Legacy 8 for AR-001.
- Recommended recipient: `/solution_designer`.
- Remaining risks or uncertainty: none beyond the report's Residual Risks. The probe in `evidence/AR-02-probe-fix.diff` shows the fix passes the gate and its 30 suites.

### ARCH-REV-002 — AR-001 resolved; the design holds on the refreshed base

- Canonical design review report: `tickets/in-progress/dead-exports-sweep-3/design-review-report.md`
- Review round and trigger: round 2, SR-003 and SR-004 at records commit `e00eb537fc`, base `e19bc82c07` (merged as `ff3797fcf3`).
- Triggering role, report path, and finding IDs: Solution Designer, `solution-handoff.md`; AR-001.
- Relevant solution revision IDs: SR-003, SR-004
- Prior authoritative decision: `Fail` (Design Impact)
- Current authoritative decision: `Pass`
- What changed in the review result or what baseline was established: SD-04 adds the three removals, the one test case and the doc phrase. I re-measured it on the refreshed base and the results match SD-06. The round was interrupted by application restarts and paused for the base refresh. No result was issued in between.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open (Medium) | Resolved | SR-003, DEC-003, DEC-006 | SD-04 equals SD-00 + AR-02 + the `skills.md:225` phrase. `getSkills` occurs nowhere in S; neither parse error has a `filePath` field, and every throw passes one argument. The member, export and write-only scans and the unused check are clean, including `skill-service.test.ts` |

- New or remaining finding IDs: none.
- Material classification changes: none. Still Small/Low.
- Score change and the resolved or new findings behind it: 9.75 → 10. Removal And Legacy 8 → 10, because AR-001 is resolved.
- Recommended recipient: `/implementation_engineer`; an informational note to `/solution_designer`.
- Remaining risks or uncertainty: the report's Residual Risks (target drift; whole-object error logs).

### ARCH-REV-003 — CR-001's list holds; one dead returned field remains in a touched file

- Canonical design review report: `tickets/in-progress/dead-exports-sweep-3/design-review-report.md`
- Review round and trigger: round 3, SR-005 and SR-006 reviewed together at records commit `42d4911ab9`, base `08e2a74b86` (merged as `3bc6316e18`).
- Triggering role, report path, and finding IDs: Code Reviewer, CRR-001 CR-001, through the Solution Designer's `solution-handoff.md`.
- Relevant solution revision IDs: SR-005, SR-006
- Prior authoritative decision: `Pass` (ARCH-REV-002, on SR-004)
- Current authoritative decision: `Fail`, Design Impact.
- What changed in the review result or what baseline was established:
  - CR-001 showed that ARCH-REV-002's "no dead member" rested on a search by name, which misses members that share a name. This round uses a type-aware scan and compares all members of S/src before and after.
  - Every figure I re-measured on SD-09 matches SD-11. The early `team.md` read is kept, and the new test case fails without it.
  - DEC-007, DEC-008 and DEC-009 are accepted.
  - A scan of inferred object literals and ignored return values, which no earlier scan covered, finds `validation` in `inspectSkillSource` (AR-002).

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Resolved | Resolved | SR-003 | `getSkills` and both `filePath` fields are still absent |

- New or remaining finding IDs: AR-002 (Medium). The code is older than this ticket; rounds 1 and 2 missed it.
- Material classification changes: none. Still Small/Low.
- Score change and the resolved or new findings behind it: 10 → 9.75. Removal And Legacy 10 → 8 for AR-002.
- Recommended recipient: `/solution_designer`.
- Remaining risks or uncertainty: the report's Residual Risks. `evidence/AR-04-probe-fix.diff` shows that the fix passes the gate and that its 35 suites have no failure.

### ARCH-REV-004 — AR-002 resolved; the branch FU-007 defers belongs to this ticket

- Canonical design review report: `tickets/in-progress/dead-exports-sweep-3/design-review-report.md`
- Review round and trigger: round 4, SR-007 at records commit `2fc6dcf36c`, base `08e2a74b86`.
- Triggering role, report path, and finding IDs: Solution Designer, `solution-handoff.md`; AR-002, and FU-007 for my judgment.
- Relevant solution revision IDs: SR-007
- Prior authoritative decision: `Fail` (Design Impact)
- Current authoritative decision: `Fail`, Design Impact.
- What changed in the review result or what baseline was established: SD-12 gives the same tree as SD-09 plus AR-04, so round 3's checks hold. FU-007 is not accepted: principle 17 has a branch that can never run removed in a touched file. Two new scans look for dead branches in all touched files and show no other.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-002 | Open (Medium) | Resolved | SR-007, DEC-003, E20 | SD-12 equals SD-09 + AR-04 (tree `4d729a9e4c`). `validation` is gone, `assertNoIncomingSkillNameConflicts` returns `void`, and the scan has no RET hit |

- New or remaining finding IDs: AR-003 (Medium). The branch is older than this ticket; I missed it in round 3.
- Material classification changes: none. Still Small/Low.
- Score change and the resolved or new findings behind it: 9.75 → 9.75. AR-002 is resolved; Removal And Legacy stays at 8 for AR-003.
- Recommended recipient: `/solution_designer`.
- Remaining risks or uncertainty: the report's Residual Risks. `evidence/AR-06-probe-fix.diff` shows that the fix passes the gate and that its 35 suites have no failure.

### ARCH-REV-005 — AR-003 resolved; steps 6–14 are ready to implement

- Canonical design review report: `tickets/in-progress/dead-exports-sweep-3/design-review-report.md`
- Review round and trigger: round 5, SR-008 at records commit `a6e869a9a8`, base `08e2a74b86`.
- Triggering role, report path, and finding IDs: Solution Designer, `solution-handoff.md`; AR-003.
- Relevant solution revision IDs: SR-008
- Prior authoritative decision: `Fail` (Design Impact)
- Current authoritative decision: `Pass`
- What changed in the review result or what baseline was established: SD-14 gives the same tree as SD-12 plus AR-06, which I scanned and tested in round 4. This round compared the trees and read the records.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-003 | Open (Medium) | Resolved | SR-008, step 14, DEC-003, E21 | Both trees are `5253d5a600`. `inspectSkillSource` occurs nowhere outside the ticket; its replacement has no layout condition. FU-007 and the Out Of Scope line are gone |

- New or remaining finding IDs: none.
- Material classification changes: none. Still Small/Low.
- Score change and the resolved or new findings behind it: 9.75 → 10. Removal And Legacy 8 → 10, because AR-003 is resolved.
- Recommended recipient: `/implementation_engineer`; an informational note to `/solution_designer`.
- Remaining risks or uncertainty: the report's Residual Risks.
