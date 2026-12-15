# Architecture Design Complete · autobyteus-111 (Task 98 Round 16) · user-file-routes-etag-tests

2026-12-15 UTC · SR-002 · task_size **Small**, architectural_risk **Low**.

## Request and approval
- **Trigger:** under the standing user rule "urgent first", the user-file route ETag cases are flaky and red on the base (Round 12 FU-001).
- **Task:** the Project Task Manager set **autobyteus-111** (part of 98) to IN_PROGRESS. Its direction, constraints and done-when are adopted verbatim (investigation-notes "Initial Request"). The user was told and may say no.
- **The Task's product question was answered first: YES.**
  - With real writes on this container's `/tmp` (overlayfs, 1 ms ctime ticks), same-size in-place rewrites in one tick keep the version.
  - Through the real `sendUserFile`, 43 of 100 tries answered 304 for changed bytes (evidence/SD-01).
  - It was reported at once and is **autobyteus-113** (TODO, not part of 98, awaiting the user). This ticket must not fix or hide it.
- **Approval:** the Solution Designer approved requirements SR-001 under that rule.
- **Standing user rules:**
  - architecture review before implementation, and an independent code review before the merge (DEC-004);
  - finalize without asking once reviews and validation pass; no release (DEC-005).
  - Task 111 adds: re-fetch before the merge, and tell the Project Task Manager the merge commit so autobyteus-16 can be updated.

## Workspace
- Worktree /home/autobyteus/workspace/.codex/worktrees/user-file-routes-etag-tests, branch codex/user-file-routes-etag-tests, base origin/personal ef1543f079c3517599485a969ea432e2e3b57156.
- Ticket folder /home/autobyteus/workspace/.codex/worktrees/user-file-routes-etag-tests/tickets/in-progress/user-file-routes-etag-tests.
- Already run in the worktree: install, `prisma generate` and `prepare:shared`. The `dist/` folders are untracked and must never be committed.

## Scope
- One file: `autobyteus-server-ts/tests/unit/api/rest/user-files/user-file-routes.test.ts`.
  - **The in-place step** (DEC-002): it repeats `utimes(second)` until the real change time leaves the tick of the version before. The wait is bounded at 3 s and asserted. The replaced step is unchanged. A comment names the tick fact and autobyteus-113.
  - **An added case** (DEC-003): it sends through the real `sendUserFile` with a stat the test builds. The same stat keeps the ETag; a change of mtime, ctime or inode alone gives a new one.
- No src change; no existing assertion changes.
- Feasibility (evidence/SD-02):
  - 30 of 30 runs of the file pass, where the base failed 1–4 per run;
  - the `versionOf` mutations without ctime, without inode and without mtime are each caught in every run;
  - the typecheck stays at its baseline;
  - the base passes 5/5 with a fine-grained `TMPDIR`.

## Expected output
- **Architecture Reviewer:** an independent review of design-spec.md, in particular DEC-002 (waiting past the tick, not a stat stand-in, so 113 is not hidden) and DEC-003 (a test-built stat through the real function).
- **Then, on a pass:**
  - implementation, with proofs AC-001–004: ≥ 30 runs alone and ≥ 3 whole-suite runs; a fine-grained `TMPDIR`; a non-root run; mutations; the wait removed;
  - independent code review, API/E2E validation and delivery;
  - finalization per DEC-005.
- No release, publish, version or tag; no user nodes or real data; do not start autobyteus-113.

## Package
- /home/autobyteus/workspace/.codex/worktrees/user-file-routes-etag-tests/tickets/in-progress/user-file-routes-etag-tests/solution-handoff.md
- /home/autobyteus/workspace/.codex/worktrees/user-file-routes-etag-tests/tickets/in-progress/user-file-routes-etag-tests/requirements-doc.md
- /home/autobyteus/workspace/.codex/worktrees/user-file-routes-etag-tests/tickets/in-progress/user-file-routes-etag-tests/investigation-notes.md
- /home/autobyteus/workspace/.codex/worktrees/user-file-routes-etag-tests/tickets/in-progress/user-file-routes-etag-tests/design-spec.md
- /home/autobyteus/workspace/.codex/worktrees/user-file-routes-etag-tests/tickets/in-progress/user-file-routes-etag-tests/solution-revision-record.md
- /home/autobyteus/workspace/.codex/worktrees/user-file-routes-etag-tests/tickets/in-progress/user-file-routes-etag-tests/follow-ups.md
- /home/autobyteus/workspace/.codex/worktrees/user-file-routes-etag-tests/tickets/in-progress/user-file-routes-etag-tests/evidence/SD-01-stale-etag-production-probe.log
- /home/autobyteus/workspace/.codex/worktrees/user-file-routes-etag-tests/tickets/in-progress/user-file-routes-etag-tests/evidence/SD-02-test-fix-feasibility.log

## Route
- `get_handoff_rules`: "Architecture Design Complete, Small / Low" matches the direct rule (→ /implementation_engineer).
- The user explicitly requires the Architecture Reviewer before implementation, so the package goes to /architecture_reviewer now. Implementation starts from its pass handoff.
