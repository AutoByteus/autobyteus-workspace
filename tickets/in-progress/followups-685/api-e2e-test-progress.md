# API/E2E Test Progress

Ticket autobyteus-685 (followups-685), Round A, head `5b0a723b0d`. Working root `/tmp/api685` (mine). Every run under
`env -i` with an allowlist.

| Time (2026-12-01) | Case | Event | Note |
| --- | --- | --- | --- |
| 07:54 | — | Checkpoint | the machine's load 233/337/347; no burners added |
| 07:55 | API-001 | Completed: Pass | `languageDetector.spec.ts` 38/38 at load 222 |
| 07:55 | API-002 | Checkpoint | PRS plain: 2/2. PRS with the delayed CLI copy in `/tmp`: both fail at `delegate_task` (×2; the copy's location) |
| 08:00 | API-002 | Completed: Pass | the delayed copy beside the original: 2/2 (PRS-01 3320 ms); the base's test file with it: PRS-01 fails at `:359`; copies removed, `git status` clean |
| 08:01 | API-003 | Checkpoint | first RC run stopped (wrong receipt variable); its orphaned load sampler stopped; restarted |
| 08:14 | API-003 | Completed: Pass | the RC file 62/62 (743.6 s), load 82 → 18; RC-50 ties 46 and 36 |
| 08:14 | API-001 | Completed: Pass | 38/38 at load 54 |
| 08:15 | API-004 | Completed: Pass | the diff from the base: three test files |

## Round B (head `5ea653f641`, my clone `/tmp/api685/clone-b`)

| Time (2026-12-01) | Case | Event | Note |
| --- | --- | --- | --- |
| 09:36 | — | Checkpoint | clone, frozen install, `prepare:source`, `build`, `test:integration:prepare` done; load 45 |
| 10:03 | API-B01 | Completed: Pass | the five files: 22 passed, 2 skipped (09:38–10:03, load 18–92) |
| 10:04 | API-B02 | Checkpoint | found: §5.3's header check searched every agent; changed it to the named receiver; §5.3 passes |
| 10:07 | API-B02 | Completed: Pass | NC-1 and the new-check NC-2 fail as they should; the old-check NC-2 passes (the weakness); NC-3 fails as it should; each control reverted |
| 10:08 | API-B03 | Completed: Pass | without the fix: the "Agent Org root" journey times out and the unit spec fails 2; restored: green |
| 10:32 | API-B05 | Checkpoint | the whole unit suite: 9382 passed |
| 10:34 | API-B05 | Completed: Pass | typecheck PASS (969 = baseline) |
| 10:37 | API-B04 | Checkpoint | live suites on the vault: 22 passed; CLIs wrote only to their throwaway config |
| 10:58 | API-B04 | Completed: Pass | no vault or no gate: 21 skipped; fake key: 21 failed; no key: 21 failed (OBS-B1); direct CLI check; no new `~/.claude/projects` folder |
