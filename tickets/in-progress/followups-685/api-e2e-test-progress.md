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
