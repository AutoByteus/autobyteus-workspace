# Architecture Review Revision Record

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1; Architecture Design Complete, reviewed under the standing user rule DEC-004 | SR-001, SR-002 | N/A | Pass | 10.0; 10 | None |
| ARCH-REV-002 | Round 2; SR-003 reduction (base moved, `/System` fixed upstream) | SR-003 | Pass | Pass | 10.0; 10 | None |

## Revision Entries

### ARCH-REV-001 — Unreadable-folder and /System stand-ins: initial review, Pass

- Canonical design review report: `/home/autobyteus/workspace/.codex/worktrees/package-root-and-computer-folder-tests/tickets/in-progress/package-root-and-computer-folder-tests/design-review-report.md`
- Review round and trigger: 1. The Solution Designer handed off SR-002 (`2e76cafd28`). The task is Small/Low and urgent, and was reviewed under DEC-004.
- Triggering role, report path, and finding IDs: Solution Designer; `solution-handoff.md`; none
- Relevant solution revision IDs: SR-001, SR-002
- Prior authoritative decision: N/A
- Current authoritative decision: Pass
- What changed in the review result or what baseline was established:
  - **The reader check.** I confirmed against the code that every reader these cases reach goes through the shared `fs.promises` object. The two `node:fs` users in the area, the folder watcher and the skill catalog's sync org index, are not wired by the test helper.
  - **The `/System` walk.** It reaches the never-list check, and the stand-in folder must not be an ancestor of home, vault or appData.
  - **Gating.** Both stand-ins are off where the machine has the fact.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: none
- Material classification changes: none
- Score change and the resolved or new findings behind it: initial score 10.0 in all 7 applicable categories.
- Recommended recipient: `/implementation_engineer`, then an independent code review before merge (DEC-004). An informational note goes to `/solution_designer`.
- Remaining risks or uncertainty: the EACCES stand-in covers `fs.promises` only. The non-root run and every macOS run exercise the real path.

### ARCH-REV-002 — SR-003 reduction: `/System` stand-in withdrawn, re-review Pass

- Canonical design review report: `/home/autobyteus/workspace/.codex/worktrees/package-root-and-computer-folder-tests/tickets/in-progress/package-root-and-computer-folder-tests/design-review-report.md` (the "Round 2 (SR-003)" section)
- Review round and trigger: 2. The Solution Designer sent SR-003 (head `ce9222a9ea`) after the implementer's Design Impact: the base moved to `21ca4244b7`, which includes `71f7cdc9c0`.
- Triggering role, report path, and finding IDs: Solution Designer; `solution-revision-record.md` SR-003 and `implementation-handoff.md`; none
- Relevant solution revision IDs: SR-003
- Prior authoritative decision: Pass (ARCH-REV-001)
- Current authoritative decision: Pass
- What changed in the review result:
  - **The reduction is verified.** At the tip the real `/System` assertion runs only on darwin (`:88`), `/dev` stays real, and the macOS never-list is tested on simulated folders (`:103–133`). The `/System` verdicts from round 1 are superseded.
  - **The round-1 basis is unchanged.** The definition source folders, the test helper and both target test files are identical between `6e92767800` and `21ca4244b7`.
  - **The implementation matches.** The ticket's diff outside `tickets/` is `unreadable-package-root.test.ts` only, and it matches the passed Intended Change 1, including the "through `fs.promises`" comment.

#### Prior Finding Resolution

None (round 1 had no findings).

- New or remaining finding IDs: none
- Material classification changes: none (Small/Low)
- Score change and the resolved or new findings behind it: 10.0 → 10.0
- Recommended recipient: `/implementation_engineer` (run `implementation_engineer_81aab3b5e4b34125bf19dda3a3414e5c`), who forwards its existing handoff to `/code_reviewer` and `/api_e2e_engineer`. An informational note goes to `/solution_designer`.
- Remaining risks or uncertainty: as in round 1, the EACCES stand-in covers `fs.promises` only.
