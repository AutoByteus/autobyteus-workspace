# Handoff: Architecture Design Complete (SR-010, answers to ARCH-REV-006)

- Package: `turn-failure-error-and-continue`, Project Task `autobyteus-83`. `task_size` Large, `architectural_risk` High. Route: `/architecture_reviewer`.
- Reviewed basis: ARCH-REV-006 on SR-009 (Fail: AR-014, AR-015, both Medium, Design Impact). Worktree and branch as in handoff-architecture-review-sr-009.md.
- Where answered: design-spec.md, section "SR-010 revision" (authoritative over SR-009's "Derived facts"); solution-revision-record.md SR-010.

## AR-014

- Both premises (MP-009, MP-011) were verified and accepted.
- Your first option was taken: every derived fact is defined by turn id.
  - The latest turn is the turn of the last record that is not a `turn_failure`, a marker or a `system_instruction`.
  - The open failure is that turn's latest `turn_failure`.
  - Continued means a continue sender's notice is among the next turn's records.
- The late classification is kept. The alternative loses `usage_limit` on the card and still leaves the after-a-switch case.
- The replay folds by turn id: the card stays in its turn group with the latest fields.
- The backward read goes on chunk by chunk with no cap; 64 KB is stated as a measurement.
- Walk rows added: a late classification after a newer turn, both orders of UC-012, a restart preface before Continue, a typed message, and a late classification after a switch.

## AR-015

- MP-010 was verified.
- The fallback walks the complete segments from newest to oldest, in manifest order, until it finds a turn record.
- The archive reader is named: `RunMemoryFileStore.listCompleteRawTraceArchiveSegments` and `getCompleteRawTraceArchiveSegmentPathByFileName`, which delegate to `RawTraceArchiveManager`. A backward line reader is added beside the reader.
- The new edge `agent-execution/turn-failures` → `autobyteus-ts/memory/store` is stated.
- The two-switch row is added to the walk.
