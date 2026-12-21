# Architecture Review Revision Record

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1; Architecture Design Complete, reviewed under the standing user rule | SR-001, SR-002 | N/A | Fail (Design Impact) | 9.63; 8 | AR-001 (Medium), AR-002 (Low), AR-003 (Low) |
| ARCH-REV-002 | Round 2; Design Impact revision SR-003 | SR-003 | Fail | Pass | 10; 10 | AR-001, AR-002, AR-003 resolved |

## Revision Entries

### ARCH-REV-001 — One named bound for whole-tree architecture scans: initial review, Fail

- Canonical design review report: `/home/autobyteus/workspace/.codex/worktrees/architecture-scan-bounds/tickets/in-progress/architecture-scan-bounds/design-review-report.md`
- Review round and trigger: 1. The Solution Designer handed off SR-002 (`52cd78a5ec`). The task is Small/Low and was reviewed under the standing rule.
- Triggering role, report path, and finding IDs: Solution Designer; `solution-handoff.md`; none
- Relevant solution revision IDs: SR-001, SR-002
- Prior authoritative decision: N/A
- Current authoritative decision: Fail (Design Impact)
- What changed in the review result or what baseline was established:
  - **The bound is sound.**
    - A probe that counted the files each case reads confirms exactly the 27 whole-tree cases (`evidence/AR-02-files-read-per-case.txt`).
    - vitest 4.1.12 fails a synchronous case that returns after its limit, so the bound acts on these scans.
    - AC-001 holds on my build.
    - AC-002 holds on the change (only NAS-80 fails).
    - Typecheck at its baseline (0; 845 in 274, identical set).
  - **AR-001 (Medium).** The whole-file check of the touched files finds 30 declarations nothing calls in APC (22) and AFB (8), 386 lines. Their callers went in `37d05c7f71` (2026-09-01). Removing them passes the typecheck (840 in 272; the 5 errors that go were in the dead code) and 39 / 39 tests (`evidence/AR-01-dead-declarations.diff`).
  - **AR-002 (Low).** A stale comment at AFB :1735 explains the bare `30_000` that is replaced.
  - **AR-003 (Low).** The counts are off (21 unbound cases and 6 bound ones with four forms, not 23 and 4 with three). SD-01 has no root column. The reuse claim does not hold. AC-002's base count of 6 depends on the run: my two base runs gave 0 and 1.

#### Prior Finding Resolution

N/A (first round).

- New or remaining finding IDs: AR-001, AR-002, AR-003
- Material classification changes: none. Still Small/Low.
- Score change and the resolved or new findings behind it: initial 9.63 (8 applicable categories); Removal And Legacy 8 (AR-001, AR-002); Use Cases 9.5 and Design Walk 9.5 (AR-003)
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: one host; a real hang now fails after 60 s.

### ARCH-REV-002 — The uncalled declarations and the stale comment are removed: re-review, Pass

- Canonical design review report: `/home/autobyteus/workspace/.codex/worktrees/architecture-scan-bounds/tickets/in-progress/architecture-scan-bounds/design-review-report.md`
- Review round and trigger: 2. The Solution Designer handed off SR-003 (`06c0b5c700`) for ARCH-REV-001.
- Triggering role, report path, and finding IDs: Solution Designer; `solution-handoff.md`; AR-001, AR-002, AR-003
- Relevant solution revision IDs: SR-003
- Prior authoritative decision: Fail (ARCH-REV-001, 9.63)
- Current authoritative decision: Pass
- What changed in the review result or what baseline was established:
  - I built the final change: SD-00, the helper text, the AFB :1735 comment removed, AR-01, and the one double blank line in AFB tidied. That is 10 files, 44 + / 423 −.
  - Build typecheck 0. Tests 840 in 272: exactly the 5 expected errors go, and none is new.
  - `--noUnusedLocals --noUnusedParameters` is clean for the 10 files.
  - AC-001 is exact (27 bounds, 9 imports, the three other bounds), and the only added lines are bounds, imports and the helper.
  - AC-002: 85 / 86 at 1 s; only NAS-80 fails.

#### Prior Finding Resolution

| Finding | Severity | Resolution | Verified |
| --- | --- | --- | --- |
| AR-001 | Medium | REQ-005, In Scope and design step 3 list the 30 names, using AR-01. REQ-004 and AC-004 allow it, with the baseline 840 in 272 | Yes: the build above |
| AR-002 | Low | Design step 2 and In Scope remove the AFB :1735 comment | Yes |
| AR-003 | Low | Current-State Read (21 and 6, four forms); E4 (no root column; :2305/:2536 are not walks; cites AR-02); the reuse claim corrected; AC-002 checks only the change; the overlap check names `os-latency-under-load.ts` | Yes, by reading |

- New or remaining finding IDs: none
- Material classification changes: none. Still Small/Low.
- Score change and the resolved or new findings behind it: 9.63 → 10 (AR-001, AR-002, AR-003 resolved)
- Recommended recipient: `/implementation_engineer`, then an independent code review before merge. An informational note goes to `/solution_designer`.
- Remaining risks or uncertainty: one host; a real hang now fails after 60 s.
