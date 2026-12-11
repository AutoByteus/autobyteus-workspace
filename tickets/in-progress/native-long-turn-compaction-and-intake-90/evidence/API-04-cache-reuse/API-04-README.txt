Case ID: API-04 (CCR-E2E-001/002/004, the updated cache-reuse suite; REQ-001 stale coverage)
Commit: c13e437d99 plus this round's test files
Date: 2026-12-11 (UTC)
Environment: in-process server (NativeRuntimeLiveHarness), Anthropic key from the test vault
Commands (from autobyteus-server-ts):
  (a) env -i PATH="$PATH" HOME=<temp> TMPDIR="$TMPDIR" AUTOBYTEUS_TEST_VAULT=/root/.autobyteus-test/vault RUN_COMPACTION_CACHE_E2E=1 \
        COMPACTION_CACHE_E2E_ANTHROPIC_MODEL=claude-haiku-5-5 COMPACTION_CACHE_E2E_EVIDENCE_DIR=<this folder> \
        ./node_modules/.bin/vitest run tests/e2e/runtime/autobyteus-compaction-cache-reuse-live.e2e.test.ts -t "CCR-E2E-00[124]" --no-watch
  (b) the same without COMPACTION_CACHE_E2E_ANTHROPIC_MODEL (Opus 5.5, strict thinking check active), -t "CCR-E2E-002",
      evidence in opus-ccr-002/
Files: run.log, case-results.json, calls-summary.json (and the same in opus-ccr-002/). The full request bodies
(calls-full.json, 7.3 MB and 1.7 MB) stay in the worktree and are not committed.
Look for: (a) "Tests  3 passed | 1 skipped (4)"; (b) "✓ CCR-E2E-002", summary call strictInjected true, status 200.
