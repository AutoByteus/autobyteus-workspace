# Architecture Review Revision Record

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1; Architecture Design Complete, reviewed under the standing user rule | SR-001, SR-002 | N/A | Pass | 10; 10 | None (missed the importers' dead exports: DI-001) |
| ARCH-REV-002 | Round 2; design revision SR-004 (DI-001) | SR-001 to SR-004 | Pass | Pass | 9.95; 9.5 | AR-001, AR-002 (Low) |

## Revision Entries

### ARCH-REV-001 — The host-name rule moves to node-access: initial review, Pass

- Canonical design review report: `/home/autobyteus/workspace/.codex/worktrees/host-name-rule-owner/tickets/in-progress/host-name-rule-owner/design-review-report.md`
- Review round and trigger: 1. The Solution Designer handed off SR-002 (`4725cffcb0`). The task is Small/Low and was reviewed under the standing rule.
- Triggering role, report path, and finding IDs: Solution Designer; `solution-handoff.md`; none
- Relevant solution revision IDs: SR-001, SR-002
- Prior authoritative decision: N/A
- Current authoritative decision: Pass
- What changed in the review result or what baseline was established:
  - **Reproduced.**
    - The move is a 100% rename.
    - Cycle check: 81/223/257 → 80/222/256. `api <-> remote-access` is gone at d1, and the security/services pair at d2 and d3; 0 new pairs; review "no finding".
    - Typecheck: production 0 errors; the test-error set is identical (848 in 275 files); declaration emit has 0 errors.
    - ES-module emit: the moved file is byte-identical, and the importers differ only in the specifier.
    - E9's 13 files pass, with 1 skipped by its gate, once Brief Studio and the server are built. `tracked-imports` also passes.
  - **The points to weigh.** DEC-002 and the overlap check hold.
  - **Rule 12.** Not triggered, which I confirmed against TESTING.md's list and by grepping the build inputs for the old path.
  - **Outside this ticket.** `node-access-boundaries.test.ts` fails on the base and on the current `origin/personal`, because no test names `NAS-80` (from autobyteus-848). It is a follow-up for the Solution Designer.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: none
- Material classification changes: none
- Score change and the resolved or new findings behind it: initial 10/10
- Recommended recipient: `/implementation_engineer`, then an independent code review before merge. An informational note goes to `/solution_designer`.
- Remaining risks or uncertainty: the `NAS-80` failure on `origin/personal`, which predates this change and is outside its scope.

### ARCH-REV-002 — SR-004 (DI-001): the nine unused exports; Pass

- Canonical design review report: `/home/autobyteus/workspace/.codex/worktrees/host-name-rule-owner/tickets/in-progress/host-name-rule-owner/design-review-report.md`
- Review round and trigger: 2. The Solution Designer's SR-004 (package `9098d5a743`) resolves the implementer's Design Impact DI-001 (IR-001, `evidence/IMP-01-exports.log`).
- Triggering role, report path, and finding IDs: Solution Designer, on the implementer's DI-001; `solution-revision-record.md` SR-004; DI-001
- Relevant solution revision IDs: SR-001 to SR-004
- Prior authoritative decision: Pass (ARCH-REV-001, 10/10)
- Current authoritative decision: Pass
- What changed in the review result or what baseline was established:
  - **Reproduced on a throwaway worktree** (removed), with SD-01's diff as commit 1 and the nine `export` drops as commit 2:
    - declaration emit has 0 errors, and the types stay as local `.d.ts` declarations;
    - production typecheck has 0 errors, and the test-error set is identical to the base (848);
    - against commit 1, the emit changes by exactly the two 7-byte `export ` keywords, and the other two files are identical;
    - 20 test files, 231 tests passed.
  - **DEC-006 holds.**
  - **DEC-007:** the decision holds, but only for the pattern reason, so FU-002 must cover the pattern (AR-001, Low). There are 37 `…ForTests` hooks in `src`, used by 70 test files, and the e2e helper resets four singletons together, three of them in untouched files. Rule 11 rejects the reason recorded now.
  - **node-access:** the module receiving the file has 13 unused exports, neither removed nor recorded (AR-002, Low; Principle 17).

#### My own miss in ARCH-REV-001, recorded

- I passed Removal And Legacy at 10 after checking only the moved file. The five importers the diff touches (with path-only edits) carried nine unused exports, which the implementer found.
- This is the third time: autobyteus-118 (one touched file), -119 (one function instead of the module), and now -133 (path-only edits skipped).
- What I do from now on: before scoring Removal And Legacy, list every file in the trial diff (`git diff --name-only`), including rename targets and import-path-only edits, plus the modules they belong to or are added to. Run the export and private-name check on every one, and the `…ForTests` search for test-only production code.

#### Prior Finding Resolution

| Item | Status | Evidence |
| --- | --- | --- |
| DI-001 (the implementer's; not an AR finding) | Resolved by SR-004 commit 2 | Reproduced as above |

- New or remaining finding IDs: AR-001, AR-002 (Low; for the Solution Designer's records, with an optional removal in commit 2 for AR-002)
- Material classification changes: none (Small/Low)
- Score change and the resolved or new findings behind it: 10 → 9.95. Category 10 is at 9.5 because of AR-001 and AR-002. Round 1's 10 was too high (my miss).
- Recommended recipient: `/implementation_engineer`, then an independent code review before merge. An informational note goes to `/solution_designer`.
- Remaining risks or uncertainty: FU-001 (NAS-80, urgent, sent) and FU-002 (the test-hook pattern).
