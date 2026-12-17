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
|15:54:38|API-01|Started|–|API-REV-002 re-entry CRR-003|
|15:54:38|API-01|Completed|Pass|Reused IMP-06/07/09 and 10–16; W unchanged, API-02/02b stand|
|15:55:02|API-04|Started|–|DEC-003 hosted 65 WAVs, six failed labels first|
|15:55:12|API-03|Started|–|Fresh MLX 65 WAVs, seven failed labels first|
|15:57:42|API-03|Completed|Fail pending origin|7 prior fixed, 45/46 speech, 19/19 empty; varied 565 vs 544 normalized.|
|15:57:42|API-03b|Started|–|Locate 21 extra characters by count and position only vs SR-008 long.py occurrence check.|
|15:58:18|API-03b|Completed|Pass (diagnostic)|All six sentences occur twice; 21-character suffix of sentence 7 appears twice across the window.|
|15:58:18|API-04|Completed|Fail|50081528662 6 previous misses fixed, 45/46; varied got 565 vs 544 too. 19/19 empty.|
|15:58:18|API-04b|Started|–|Repeat only the varied take with the segment observer.|
|15:58:31|API-05|Started|–|Independent Update and pairing setup; W server build.|
|16:00:27|API-04b|Completed|Pass (diagnostic)|Same exact 21-character repeated suffix and two occurrences of each complete sentence. Runs and branch deleted and verified.|
|16:01:09|API-06|Started|–|Frontend SDK built. Isolated /mobile build, then native test build.|
|16:04:47|API-05|Completed|Pass|Existing prepared test node upgraded, retained sharing, venv identity, model weights; second node Ready.|
|16:06:53|API-06|Checkpoint|–|Browser pair prompt inapplicable: Android automatic pairing DS-005/DEC-007. Observed one row; continue on current device.|
|16:07:23|API-06|Checkpoint|–|No capture attempted. Launch credential setup OK. WARN hides 200 requests; restart fixture with WebView resource timing counts, already paired.|
|16:08:40|API-06|Checkpoint|–|Cap ended INTERRUPTED, zero POSTs. First matching notice still from one-sample case. Guard against pre-existing stacked toast before accelerated limit, recheck cap plus retry.|
|16:10:02|API-06|Completed|Pass|9 uploads matched beta logs. No uploads at zero stop or cap. OK (1 test); paired test and processes cleaned up.|
|16:10:02|API-07a|Started|–|Real signed activation, new detector 16/48 kHz and endpoint behavior.|
|16:13:08|API-07a|Completed|Pass|1/1 164.6s signed activation, desktop and iPhone-format, endpoint failure recovery|
|16:13:08|API-07b|Started|–|Chrome real package targeted R1–4, U1/U2, E1|
|16:16:03|API-07b|Completed|Pass|R1–4, U1/U2, E1 7/7|
|16:16:18|API-REV-002|Cleanup|Done|Both runner IDs and ref gone; nodes, owned AVD, test fixtures and generated outputs removed. Restored prior web dist.|
