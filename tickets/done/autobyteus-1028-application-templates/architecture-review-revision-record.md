# Architecture Review Revision Record — autobyteus-1028

The latest `design-review-report.md` is authoritative; this record is the history of the rounds.

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1, `Architecture Design Complete` | SR-005, SR-006 | N/A | Fail (`Design Impact`) | 9.4; 7 (Design Walk) | AR-001 to AR-008 |
| ARCH-REV-002 | Round 2, SR-007 | SR-007 | Fail | Fail (`Design Impact`) | 9.7; 7 (Design Walk) | AR-001 open, AR-006 `Low`; the others resolved |
| ARCH-REV-003 | Round 3, SR-008 | SR-008 | Fail | Pass | 10; 10 | AR-001, AR-006 resolved; none open |

## Revision Entries

### ARCH-REV-001 — First review: the second install has outcomes nobody decided

- Canonical design review report: `design-review-report.md`
- Review round and trigger: round 1, handoff of SR-006 (commit `9cf8cfd854`)
- Triggering role, report path, and finding IDs: Solution Designer, `handoff.md`; none
- Relevant solution revision IDs: SR-005, SR-006. SR-004 was handed over first; the user paused that review, it gave no result, and SR-006 replaced it. Its evidence on the unchanged parts was reused.
- Prior authoritative decision: N/A
- Current authoritative decision: `Fail`, `Design Impact`
- What baseline was established: the behavior basis is confirmed and the structure holds. Six walks do not reach their outcome: a second install AutoByteus refuses (AR-001), a second install that repairs the application (AR-002), an install during the start (AR-003), a failed read on focus (AR-004), the repository's checks over the fifth package (AR-005), the package install on Windows (AR-008). Two facts keep a second owner (AR-006), and the dependency table lacks edges (AR-007).

#### Prior Finding Resolution

None

- New or remaining finding IDs: AR-001 (High), AR-002 (High), AR-003, AR-004, AR-005, AR-006, AR-007, AR-008 (Medium)
- Material classification changes: none (`Large`, `High`)
- Score change and the resolved or new findings behind it: first scorecard
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: R-1; the length of the start window with real data and the package install on Windows were not measured or run

### ARCH-REV-002 — Six findings resolved, AR-006 down to one line; one reason is read from the wrong place

- Canonical design review report: `design-review-report.md`
- Review round and trigger: round 2, SR-007 (commit `8dfbcbfbbb`)
- Triggering role, report path, and finding IDs: Solution Designer, `solution-revision-record.md` SR-007; AR-001 to AR-008
- Relevant solution revision IDs: SR-007
- Prior authoritative decision: `Fail`
- Current authoritative decision: `Fail`, `Design Impact`
- What changed in the review result: the design's server part was built in a scratch clone and run through its own answer table with a real node. Recovery works in every sequence tried. The reason is wrong when an application has just become invalid.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open, High | Open, High, narrowed | SR-007, UC-018, AC-018 | The false "Reloaded" is gone: `problem`, exit 1, a table of every result. The reason is still wrong for a build that has just become invalid (run) |
| AR-002 | Open, High | Resolved | SR-007, DEC-013, AC-023 | `recoverPreviouslyInactive` on the package reload; run: each mistake, then corrected, gives a usable application; another wrong name gives the new reason |
| AR-003 | Open, Medium | Resolved | SR-007 | `STARTING`; `readiness()` in the lifecycle, whose states it maps completely (`application-platform-lifecycle.ts`) |
| AR-004 | Open, Medium | Resolved | SR-007, AC-022 | The message stands above the list; the records stay in the store after a failed read (`applicationStore.ts:182-231`) |
| AR-005 | Open, Medium | Resolved | SR-007 | `src/` to `dist/index.js`; the override and the project check are named in the script's row; module-cycles passed with this layout in round 1 |
| AR-006 | Open, Medium | Open, `Low` | SR-007 | The constant and the folder rule have one owner; the PowerShell launcher's copy is missing from the named copies |
| AR-007 | Open, Medium | Resolved | SR-007 | Table compared with the file mapping; the edge inside the cyclic group is gone |
| AR-008 | Open, Medium | Resolved | SR-007 | `packageManagerCommand`, pure, one fixed line through the shell on Windows |

- New or remaining finding IDs: AR-001 (High), AR-006 (Low)
- Material classification changes: none (`Large`, `High`)
- Score change and the findings behind it: 9.4 to 9.7; category 5 from 8 to 9.5 (AR-006 narrowed), 6 from 8 to 10 (AR-007 resolved); 11 stays at 7 (AR-001)
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: R-1; no run on Windows

### ARCH-REV-003 — The reason comes from the catalog; the design passes

- Canonical design review report: `design-review-report.md`
- Review round and trigger: round 3, SR-008 (commit `39abc5fc48`)
- Triggering role, report path, and finding IDs: Solution Designer, `solution-revision-record.md` SR-008; AR-001, AR-006
- Relevant solution revision IDs: SR-008
- Prior authoritative decision: `Fail`, `Design Impact`
- Current authoritative decision: `Pass`
- What changed in the review result: both open findings are resolved; nothing else in the design changed.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open, High | Resolved | SR-008, UC-018, AC-018, AC-023 | `packageProblem` reads the catalog's diagnostic of the package first, then the record of a listed application. Round 2's run recorded the right message in the diagnostic in all three invalid cases, and no diagnostic in the others. All statements that rested on the record are corrected; both sequences are in the real-node tests with the reason's text |
| AR-006 | Open, `Low` | Resolved | SR-008 | `Commands.ps1:111` and both launcher tests are named; a search finds no other copy outside the server's own tests |

- New or remaining finding IDs: none
- Material classification changes: none (`Large`, `High`)
- Score change and the findings behind it: 9.7 to 10; category 5 from 9.5 to 10 (AR-006), 11 from 7 to 10 (AR-001)
- Recommended recipient: `/implementation_engineer`; `/solution_designer` is informed
- Remaining risks or uncertainty: R-1; the corrected method itself has not been run
