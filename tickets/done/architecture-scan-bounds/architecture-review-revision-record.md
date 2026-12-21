# Architecture Review Revision Record

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1; Architecture Design Complete, reviewed under the standing user rule | SR-001, SR-002 | N/A | Fail (Design Impact) | 9.63; 8 | AR-001 (Medium), AR-002 (Low), AR-003 (Low) |
| ARCH-REV-002 | Round 2; Design Impact revision SR-003 | SR-003 | Fail | Pass | 10; 10 | AR-001, AR-002, AR-003 resolved |
| ARCH-REV-003 | Round 3; Design Impact revision SR-004 (implementation's DI-001) | SR-004 | Pass | Pass | 9.94; 9.5 | AR-004 (Low, new); DI-001 resolved |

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

### ARCH-REV-003 — The typecheck baseline is shrunk with the removal: re-review, Pass

- Canonical design review report: `/home/autobyteus/workspace/.codex/worktrees/architecture-scan-bounds/tickets/in-progress/architecture-scan-bounds/design-review-report.md`
- Review round and trigger: 3. The Solution Designer handed off SR-004 (`26a3b2d4eb`), raised by implementation's IR-001 DI-001 (`evidence/IMP-04-typecheck.excerpt.log`).
- Triggering role, report path, and finding IDs: Implementation Engineer, via the Solution Designer; IMP-04; DI-001
- Relevant solution revision IDs: SR-004
- Prior authoritative decision: Pass (ARCH-REV-002, 10)
- Current authoritative decision: Pass
- What changed in the review result or what baseline was established:
  - **The design.**
    - `typecheck-baseline.json` is in scope: only APC and AFB are dropped, generated by `typecheck:update-baseline` and committed alone, stopping if anything else changes.
    - AC-004 requires the gate to exit 0, and AC-006 runs the gate on a fresh clone.
    - E12 records the gate. E13 corrects the hang claim.
  - **Verified on `26a3b2d4eb`** (fresh frozen install):
    - gate exit 1 before the shrink;
    - `update-baseline` drops exactly lines 24–25 (APC 4, AFB 1);
    - gate exit 0 after (PASS, 840 in 272).
    - Implementation's test commit `6f0988be1b` matches my round-2 build: 10 files, 44 + / 423 −.
  - **My miss in rounds 1–2.** I checked the typecheck with raw `tsc` and compared error sets instead of running the project's gate (`pnpm typecheck`), which also fails when a count goes down. Recorded in my review lessons.
  - **AR-004 (Low, new).** The design is corrected, but E7 (investigation line 42) and `solution-handoff.md` line 30 still claim the bound ends a real hang.

#### Prior Finding Resolution

| Finding | Severity | Resolution | Verified |
| --- | --- | --- | --- |
| DI-001 (implementation's) | — | SR-004: shrink the baseline; AC-004 requires the gate to exit 0; AC-006 adds the fresh-clone check | Yes: my run of the gate, the update and the gate again |
| AR-001–AR-003 | — | Resolved in round 2; unchanged | Yes |

- New or remaining finding IDs: AR-004 (Low)
- Material classification changes: none. Still Small/Low; the baseline makes DESIGN.md Rule 12 apply, as a shrink-only typecheck check.
- Score change and the resolved or new findings behind it: 10 → 9.94 (AR-004 Low in Use Cases And Behavior Basis)
- Recommended recipient: `/implementation_engineer`, then an independent code review before merge. An informational note goes to `/solution_designer`.
- Remaining risks or uncertainty: one host; the web half of AC-006 is implementation's run.
