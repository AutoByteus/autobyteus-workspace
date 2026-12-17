# Progress 876 — 17 Dec 2026 CET
|Time|Case|Step|Result|Detail|
|---|---|---|---|---|
|14:00:35|API-01|Started|–|Reuse checks|
|14:00:35|API-01|Completed|Pass|IMP-01..09|
|14:00:35|API-02|Started|–|Probe edits, repository checks|
|14:03:03|API-04|Started|–|DEC-003 push-only branch 7240b7cb, exact recipe and unmodified launcher|
|14:04:06|API-04|Checkpoint|–|50059200081 harness assertion rejected optional language present in baseline response. Preserve C-3, rerun with optional language allowed.|
|14:04:08|API-02|Completed|Pass|Both gates baseline, cycles clean, catalog OK|
|14:04:08|API-03|Started|–|Fresh MLX at package pin|
|14:06:39|API-03|Completed|Fail|MLX 37/44 speech; 19/19 empty; 7 failures including 30s quiet lead-in|
|14:06:39|API-03b|Started|–|Compare returned segments vs gate and language for affected IDs, without text|
|14:07:21|API-03b|Completed|Pass (diagnostic)|Reproduced 7 misses; 4 correct raw segments discarded. No adjustment.|
|14:07:44|API-07a|Started|–|Validate signed activation probe change and 16/48 kHz intersection during Linux run|
|14:10:37|API-07a|Completed|Pass|signed package actual activation, desktop and phone 48/16 kHz, health and refusal|
|14:10:37|API-07b|Started|–|Chrome packaged UI with derived patch versions and real candidate|
|14:11:30|API-07b|Checkpoint|–|Probe helper is boolean, not assert.match. Fixed; build succeeded, reuse it.|
|14:16:53|API-04|Completed|Fail|38/44 speech; 19/19 empty. Linux 6 short replies missed|
|14:16:53|API-04b|Started|–|DEC-003 replay the 6 failed Linux labels with segment observer|
|14:17:41|API-04b|Completed|Pass (diagnostic)|50061817760 five raw matches discarded, one wrong before the filter.|
|14:19:22|API-04|Cleanup|Pass|All three test runs and leased throwaway branch deleted and verified.|
|14:20:00|API-07b|Checkpoint|–|10/11. U1 Stop Test still active at timeout; no transcription result while recording. Explicit named keyboard Stop; rerun just U1 with R1–3 setup.|
|14:22:28|API-07b|Completed|Pass after harness fix|U1 focused rerun passed with one worker. Other ten passed previously.|
|14:22:28|API-05a|Started|–|Keyed non-loopback runtime metadata|
|14:22:55|API-05a|Completed|Pass|HTTP 200 ×3, exact fields, private IP redacted, stdin closed, process exited.|
|14:23:03|API-02b|Started|–|Final JS-only controls|
|14:23:37|API-02b|Completed|Pass|JS syntax, catalog, ticket cycles unchanged|
|14:24:37|Round|Cleanup|Done|Services and runner stopped; private roots, test outputs and detached tree removed. API-05/06 Next Round after design correction.|
