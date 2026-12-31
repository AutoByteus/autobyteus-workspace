# Architecture Review Revision Record: autobyteus-1050

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1, design complete | SR-001, SR-002, SR-003 | N/A | Fail (`Design Impact`) | 9.5; Design Walk 7 | AR-001, AR-002, AR-003, AR-004 |
| ARCH-REV-002 | Round 2, revision after ARCH-REV-001 | SR-004 | Fail | Fail (`Design Impact`) | 9.8; Design Walk 8 | AR-004 (open), AR-005 (new); AR-001, AR-002, AR-003 resolved |
| ARCH-REV-003 | Round 3, revision after ARCH-REV-002 | SR-005 | Fail | Pass | 9.95; Dependency Graph 9.5 | AR-006 (new, Low); AR-004, AR-005 resolved |
| ARCH-REV-004 | Round 4, one design change after code review CR-003 | SR-006, SR-007, SR-008 | Pass | Pass | 9.95; Dependency Graph 9.5 | AR-006 (done in code, table row open) |

## Revision Entries

### ARCH-REV-001: initial review

- Canonical report: `design-review-report.md`
- Trigger: `/solution_designer`, "Architecture Design Complete", `solution-handoff.md`
- Prior decision: N/A. Current decision: `Fail`, `Design Impact`
- Baseline: approach, data contract, spines and ownership pass. The folders rule misses links and programs named by settings, a start inside an instance fails on the Mac, and the folder `sandbox/` closes a new folder pair.

#### Prior Finding Resolution

None.

- New findings: AR-001 (Medium), AR-002 (High), AR-003 (High), AR-004 (Medium)
- Classification changes: none (`Medium` / `High`)
- Recommended recipient: `/solution_designer`
- Remaining risks: R-1, R-2, and the known limits listed in the report

### ARCH-REV-002: three findings resolved, the inner instance still fails

- Canonical report: `design-review-report.md`
- Trigger: `/solution_designer`, SR-004
- Prior decision: `Fail`. Current decision: `Fail`, `Design Impact`

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open | Resolved | SR-004 | Files directly in `src/evaluation-instances/`; Dependency Rules complete; 0 new pairs with that layout |
| AR-002 | Open | Resolved | SR-004 | Folders rule by name with links and a bounded depth; `try-folders.sh` repeated on the Mac; Linux result read |
| AR-003 | Open | Resolved | SR-004 | Point 3 and `programFiles`; the exception for AutoByteus data is right (`DB_NAME` in this Mac's settings confirmed) |
| AR-004 | Open | Open | SR-004 | Temporary folder and patterns solved; a real inner server ends at its start: `probes/architecture-review/inner-instance-mac.sh` |

- New findings: AR-005 (Low). The designer's own correction P-15 (process group) was repeated and is right.
- Classification changes: none
- Score: 9.5 to 9.8; Dependency Graph 8 to 10 (AR-001), Design Walk 7 to 8 (AR-002, AR-003)
- Recommended recipient: `/solution_designer`
- Remaining risks: R-1, R-2

### ARCH-REV-003: pass

- Canonical report: `design-review-report.md`
- Trigger: `/solution_designer`, SR-005
- Prior decision: `Fail`. Current decision: `Pass`

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-004 | Open | Resolved | SR-005 | `inner-instance-mac.sh` repeated on the designer's final rule: healthy, reads the package; a stuck inner program ended with the server's own stop code |
| AR-005 | Open | Resolved | SR-005 | Both sentences corrected |

- New findings: AR-006 (Low, one missing row in the Dependency Rules)
- Classification changes: none (`Medium` / `High`)
- Score: 9.8 to 9.95; Design Walk 8 to 10 (AR-004, AR-005), Dependency Graph 10 to 9.5 (AR-006)
- Recommended recipient: `/implementation_engineer`
- Remaining risks: R-1, R-2 and the known limits

### ARCH-REV-004: pass, login shells on the Mac

- Canonical report: `design-review-report.md`, "Round 4"
- Trigger: `/solution_designer`, SR-008 (from code review CR-003)
- Prior decision: `Pass`. Current decision: `Pass`

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-006 | Open (Low) | Open in the design's table only (Low) | SR-008 | `sandbox-folders.ts:4` imports the patterns from their owner; the Dependency Rules still lack the row |

- New findings: none
- Classification changes: none (`Medium` / `High`)
- Score: unchanged, 9.95
- Evidence: `login-shell-rule.mjs` repeated with the same result; `probes/architecture-review/login-shell-files-mac.mjs` (shell files that call `path_helper` themselves)
- Recommended recipient: `/implementation_engineer`
- Remaining risks: macOS 12 to 15 not yet run (DEC-007); R-1, R-2 and the known limits
