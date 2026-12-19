# API/E2E test progress
|UTC 2026-12-19|Case|Event|Result|Note|
|---|---|---|---|---|
|19:08:12|API-01|Started||Check retained receipts and diff|
|19:08:30|API-01|Completed|Pass|Native and post-removal receipts still valid|
|19:08:30|API-02|Started||Cycles, script tests, core others|
|19:09:15|API-02|Completed|Pass|8f44d66295 vs origin/personal 90da83f64f, no warning|
|19:09:15|API-03|Started||Loop with scripted missing final heading|
|19:09:32|API-03|Completed|Pass|Single failed operation, no early request; 42 filtered|
|19:09:32|API-04|Started||Build and focused server Vitest|
|19:10:19|API-04|Checkpoint||Server build + smoke passed, targeted server tests running|
|19:10:40|API-04|Checkpoint||35 files/190 passed. Run focused server recovery after event-pipeline rollback.|
|19:11:26|API-04|Completed|Pass|Native server consumer after rollback. NAS-80 missing from tests: CRR-001-checks.txt F, F-003 out of scope (excluded); codegen reused IMP-24.|
|19:11:26|API-05|Started||Serialized status replay and focused web tests|
|19:11:43|API-05|Checkpoint||Three mapped statuses; DOM matches diagnostic. Web compaction consumers and others.|
|19:12:22|API-05|Checkpoint||83 consumer checks pass. Mount before delivery with real router (post-feed fixture warned of missing route).|
|19:25:37|API-05|Completed|Pass|Post-feed mount warned of missing route in a sibling; live variant with router did not. No network claim.|
|19:25:37|API-06|Started||Workspace integration harnesses|
|19:25:48|API-06|Checkpoint||native input exit=1; conversation-order next|
|19:26:25|API-06|Checkpoint||06a collection: missing collaboration hydration; deletion c17a11f2ef, known autobyteus-827|
|19:27:16|API-06|Checkpoint||History frame writers passed; multiple provider-shape ordering checks running; Solution Designer sent F-005.|
|19:28:34|API-06|Checkpoint||Reached final Antigravity shape; orders in progress.|
|19:29:21|API-06|Completed|06a Fail (F-005), 06b Pass|85 passed; no scope failure.|
