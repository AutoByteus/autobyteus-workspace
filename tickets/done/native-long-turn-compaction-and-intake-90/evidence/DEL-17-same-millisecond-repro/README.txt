# DEL-17: deterministic reproduction - the turn input and a message taken at the same boundary get the same raw-trace ID
# commit: 479c19d9c0 (merged state); 2026-12-11; Linux arm64 container, root, Node 22, pnpm 10.28.2; autobyteus-ts
# test: "DEL-90 deterministic: turn input and taken message ingested in the same millisecond", added to a scratch copy of
#   tests/integration/agent/agent-loop-event-sequence.test.ts (its text is in ../DEL-16-seeded-test-stall/diag-copy.diff, last hunk).
#   It is the AC-012 size-refusal case with Date.now() frozen from held.release() until the refused request, so the boundary
#   ingests both inputs while the clock reads one millisecond. The copy was removed from the worktree afterwards.
# command: ./node_modules/.bin/vitest run --no-watch tests/integration/agent/zz-del90-diag.test.ts -t "DEL-90 deterministic"
#
# unpatched.jsonl / unpatched-run.log: failed 3 of 3 runs (this file is the last). Both user traces of turn_0004 have id
#   rt_<ms> (identical); compaction fails "Active raw traces contain duplicate ID 'rt_<ms>'" (run-memory-file-store.ts:368,
#   prepareCompactionArchive); the turn is held (recovery.state awaiting_user, heldTurnId turn_0004), so it never ends.
# with-unique-id-patch.jsonl: the same test, plus the original failing test, with ONE temporary change in
#   src/memory/raw-trace-ingestion.ts:155 (buildNativeUserMessageTrace) from `rt_${Date.now()}` to
#   `rt_${Date.now()}_${randomUUID()}` (as line 23 already does): both pass ("Tests 2 passed"), two distinct IDs, no error,
#   recovery null. The change was reverted at once (git diff of autobyteus-ts/src empty); it is a diagnosis, not the fix.
