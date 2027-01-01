# API/E2E test progress
See api-e2e-execution-coverage-report.md, api-e2e-coverage-investigation.md.
|UTC|ID|Event|Result|Note|
|---|---|---|---|---|
|2027-01-01T14:46:59Z|R1|Started|-|IR-001 evidence verification|
|2027-01-01T14:46:59Z|R1|Completed|Pass|Header, excerpts and diffs|
|2027-01-01T14:46:59Z|R2|Started|-|IR-001 evidence verification|
|2027-01-01T14:46:59Z|R2|Completed|Pass|Header, excerpts and diffs|
|2027-01-01T14:46:59Z|OTH|Started|-|catalog others|
|2027-01-01T14:48:07Z|OTH|Checkpoint|-|core, prepare, integration and native history green|
|2027-01-01T14:51:07Z|OTH|Completed|Pass|all layers; fixture started/stopped|
|2027-01-01T14:51:07Z|BUILD|Started|-|fresh production /mobile|
|2027-01-01T14:51:35Z|BUILD|Completed|Pass|production|
|2027-01-01T14:51:41Z|MSP-836|Checkpoint|-|A isolated setup|
|2027-01-01T14:52:16.140736Z|MSP-836-1|Started|-|A|
|2027-01-01T14:52:22.285837Z|MSP-836-1|Completed|Pass|A|
|2027-01-01T14:52:22.286486Z|MSP-836-2|Started|-|A|
|2027-01-01T14:52:25.207751Z|MSP-836-2|Completed|Pass|A|
|2027-01-01T14:52:25.208260Z|MSP-836-3|Started|-|A|
|2027-01-01T14:52:28.695374Z|MSP-836-3|Completed|Pass|A|
|2027-01-01T14:52:28.696276Z|MSP-836-4|Started|-|A|
|2027-01-01T14:52:32.470100Z|MSP-836-4|Completed|Pass|A|
|2027-01-01T14:52:32.471340Z|MSP-836-5|Started|-|A|
|2027-01-01T14:53:06.650931Z|MSP-836-5|Completed|Fail|A|
|2027-01-01T14:53:27Z|MSP-836|Checkpoint|-|B isolated setup|
|2027-01-01T14:54:02.479171Z|MSP-836-5|Started|-|B|
|2027-01-01T14:54:07.510832Z|MSP-836-5|Completed|Pass|B|
|2027-01-01T14:54:15Z|GATE|Started|-|IDs, catalog, licensing, hygiene, cycles and typechecks|
|2027-01-01T14:55:17Z|GATE|Checkpoint|-|IDs, catalog, licensing, hygiene and ticket cycles passed, types in progress|
|2027-01-01T14:56:26Z|GATE|Checkpoint|-|web type baseline passed, server typecheck in progress|
|2027-01-01T14:57:19Z|GATE|Completed|Pass|both types green at baselines; secret scan on evidence commit at handoff|

## API-REV-002 (SR-013, IR-002)
|UTC|Case|Event|Result|Notes|
|---|---|---|---|---|
|2027-01-01T17:46:41Z|R1|Started|-|Check current red/green regression and component results|
|2027-01-01T17:46:41Z|R1|Completed|Pass|IMP-09 3 old failures → 75 green; prior desktop and viewer still apply|
|2027-01-01T17:46:41Z|OTH|Started|-|Check current web and architecture readers plus unchanged others|
|2027-01-01T17:46:41Z|OTH|Completed|Pass|IMP-10 web 18 and server 33; original OTH retained outside phone path|
|2027-01-01T17:46:41Z|BUILD|Started|-|Check production build receipt and worktree inputs|
|2027-01-01T17:46:41Z|BUILD|Completed|Pass|IMP-11 same worktree and production code|
|2027-01-01T17:46:41Z|R2|Started|-|Review IMP-12/13 paired keyboard evidence vs rendered results|
|2027-01-01T17:47:11Z|R2|Completed|Pass|Real software keyboards: app/Chrome and iOS paired; AX assertion invalid, card retest passed|
|2027-01-01T17:47:11Z|OBS|Started|-|Verify state transitions, feed measurements and rendered pairs|
|2027-01-01T17:47:29Z|OBS|Completed|Pass|Android dimensions/answer and drafts stable, all three iOS pairs identical|
|2027-01-01T17:48:14Z|MSP-836-1|Started|-|production touch|
|2027-01-01T17:48:21Z|MSP-836-1|Completed|Pass|foldedOn, reclaimed, corner|
|2027-01-01T17:48:21Z|MSP-836-2|Started|-|production touch|
|2027-01-01T17:48:24Z|MSP-836-2|Completed|Pass|Tuesday, open|
|2027-01-01T17:48:24Z|MSP-836-3|Started|-|production touch|
|2027-01-01T17:48:28Z|MSP-836-3|Completed|Pass|elapsed, sends, sameFieldFocused|
|2027-01-01T17:48:28Z|MSP-836-4|Started|-|production touch|
|2027-01-01T17:48:32Z|MSP-836-4|Completed|Pass|stops, busy, ack|
|2027-01-01T17:48:32Z|MSP-836-5|Started|-|production touch|
|2027-01-01T17:48:37Z|MSP-836-5|Completed|Pass|gap, corner, reading vs resumed|
|2027-01-01T17:49:28Z|GATE|Started|-|ticket cycles on clean e163dc2788, catalog, licensing, artifact and diff hygiene; types reused|
|2027-01-01T17:49:50Z|GATE|Completed|Pass|0 new pairs, 3841 tests mapped, diff clean, hygiene and licensing pass|
