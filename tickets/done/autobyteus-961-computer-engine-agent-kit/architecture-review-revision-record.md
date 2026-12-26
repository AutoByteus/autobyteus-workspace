# Architecture Review Revision Record

The latest `design-review-report.md` is authoritative; this file records each round's result.

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | 1 / design handoff | SR-001, SR-002 | N/A | Fail (`Design Impact`) | 9.5; 7 | AR-001, AR-002, AR-003 |
| ARCH-REV-002 | 2 / SR-003 and SR-004 | SR-001, SR-003, SR-004 | Fail | Fail (`Design Impact`) | 9.6; 8 | AR-001 to AR-003 resolved; AR-004, AR-005 new |
| ARCH-REV-003 | 3 / SR-005 and SR-006 | SR-001, SR-003 to SR-006 | Fail | Pass | 9.95; 9.5 | AR-004 resolved; AR-005 withdrawn with UC-011; AR-006 new (`Low`) |

## Revision Entries

### ARCH-REV-001 — Skills follow the definition, not the run; the contract leaves answers and errors open

- Canonical design review report: `design-review-report.md` in this folder
- Review round and trigger: 1, the Solution Designer's handoff of SR-002
- Triggering role, report path, and finding IDs: Solution Designer, `solution-handoff.md`; none
- Relevant solution revision IDs: `SR-001`, `SR-002`
- Prior authoritative decision: N/A
- Current authoritative decision: `Fail`, `Design Impact`
- What baseline was established: the move, `ctx.computers` for one role, no fallback for the earlier engine and the kept names hold against the code. The planned edges close no cycle (import graph at `a7fef927d4`). Two findings block, one is `Low`

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| None | - | - | - | - |

- New or remaining finding IDs: AR-001 (`High`), AR-002 (`Medium`), AR-003 (`Low`)
- Material classification changes: none (`Large`, `High`)
- Score change and the findings behind it: first score. Category 5: 7 (AR-001); category 2: 8 (AR-002); category 10: 9.5 (AR-003)
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: Linux, a real engine, a real model and the skill's commands have not been run; `null` for an optional argument is refused after the move

### ARCH-REV-002 — The three findings are resolved; the fix's imports make new folder cycles, and UC-011 has an open case

- Canonical design review report: `design-review-report.md` in this folder
- Review round and trigger: 2, SR-003; SR-004 (UC-011, the Computer Use Operator) came in before the round was reported and is included
- Triggering role, report path, and finding IDs: Solution Designer, `solution-handoff.md`; AR-001, AR-002, AR-003
- Relevant solution revision IDs: `SR-001`, `SR-003`, `SR-004`
- Prior authoritative decision: `Fail`
- Current authoritative decision: `Fail`, `Design Impact`
- What changed in the review result: behavior, contract and ownership now pass. The imports SR-003 adds were run through the project's module-cycles check, and it refuses them. SR-004's tick and skill section fit; the case without the tools is not decided

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open (`High`) | Resolved | SR-003 | The run decides for skills. A search for `SkillService`'s callers gives the same list as the design's table; the tracker, `RunWorkspaceSkills` and Antigravity each hold their run; UC-004 walks the three forms |
| AR-002 | Open (`Medium`) | Resolved | SR-003 | The fields equal those of `computer-calls.ts` and `computer-views.ts`; the host types answers as `unknown`; the adapter alone gives `COMPUTER_TOOL_FAILED`; the prototype's handler no longer decides a code |
| AR-003 | Open (`Low`) | Resolved | SR-003 | The three tests are in the inventory |

- New or remaining finding IDs: AR-004 (`Medium`), AR-005 (`Medium`)
- Material classification changes: none (`Large`, `High`)
- Score change and the findings behind it: category 5 from 7 to 10, category 2 from 8 to 10, category 10 from 9.5 to 10 (resolved); category 6 from 10 to 8 (AR-004, new in SR-003); category 11 from 10 to 8 (AR-005, new in SR-004)
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: Linux, a real engine, a real model and the skill's commands have not been run

### ARCH-REV-003 — The imports pass, UC-011 is withdrawn; the design passes

- Canonical design review report: `design-review-report.md` in this folder
- Review round and trigger: 3, SR-005; SR-006 (the user withdrew UC-011) came in before the round was reported and is the reviewed state
- Triggering role, report path, and finding IDs: Solution Designer, `solution-handoff.md`; AR-004, AR-005
- Relevant solution revision IDs: `SR-001`, `SR-003`, `SR-004`, `SR-005`, `SR-006`
- Prior authoritative decision: `Fail`
- Current authoritative decision: `Pass`
- What changed in the review result: the planned imports pass the module-cycles check. The Computer Use Operator's package is no longer changed; each user ticks the extension himself

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-004 | Open (`Medium`) | Resolved | SR-005, unchanged in SR-006 | My own run of `check.mjs` with the whole move and the planned imports in a throwaway clone: exit 0, no new pair. A search for the rule and its type gives the importers of the inventory: six source files and three tests |
| AR-005 | Open (`Medium`) | No longer applies | SR-006 | The user, 2026-12-26: "It depends on the user. When they add it, then they get it." UC-011, REQ-010, AC-014 and the package's two files are out of the documents; what is left of the case is a residual risk |

- New or remaining finding IDs: AR-006 (`Low`)
- Material classification changes: none (`Large`, `High`)
- Score change and the findings behind it: category 6 from 8 to 10 (AR-004 resolved); category 11 from 8 to 10 (AR-005 no longer applies); category 1 from 10 to 9.5 (AR-006)
- Recommended recipient: `/implementation_engineer`; `/solution_designer` for information
- Remaining risks or uncertainty: Linux, a real engine, a real model, the skill's commands, and the type check and tests of the moved rule have not been run
