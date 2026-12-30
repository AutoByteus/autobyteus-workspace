# API/E2E test progress — 1037
See api-e2e-execution-coverage-report.md and api-e2e-coverage-investigation.md.
|Time CET|ID|Event|Result|Note|
|---|---|---|---|---|
|12:54:59|API-02|Started||CI access discovery|
|12:54:59|API-02|Completed|Not Tested|integration missing; asked for decision|
|12:54:59|API-01|Started||Evidence reuse|
|12:55:10|API-01|Completed|Pass|IR evidence|
|12:55:10|API-03|Started||others|
|12:55:25|API-08|Started||WSL archive download only; 138GB free, folder and name absent|
|12:56:05|API-04|Started||clean clone 56cca38a18|
|12:56:19|API-05|Started||own engine setup; Desktop off|
|12:59:32|API-03|Checkpoint||1+2+85 passed, building mobile for probe|
|13:00:06|API-06|Started||pull published 1.5.19-beta.2 for signed upgrade|
|13:00:41|API-03|Completed|Pass|video range 206/64; stopped|
|13:00:41|API-04|Checkpoint||clone done; clean build|
|13:04:16|API-08|Checkpoint||Windows part 1 complete; git archive transferred and hashes match|
|13:04:16|API-05|Checkpoint||Docker 29.10.2 ready on own VM; pulling pinned images|
|13:04:16|API-04|Checkpoint||clean install passed; typecheck baseline, server and mobile built|
|13:05:59|API-08|Checkpoint||verified 1.5.19-beta.2 WSL Linux, level 3; native package build|
|13:06:11|API-05|Checkpoint||real refused and missing dist/app.js on pinned 1.5.16|
|13:07:03|API-06|Checkpoint||1.5.19-beta.2 pulled; prefetching branch package builder for ARM64|
|13:07:48|API-04|Completed|Pass|clean install Mac arm64 package and terminal verified|
|13:09:43|API-08|Checkpoint||x64 branch package signed locally. Seed old data via GraphQL + WS|
|13:09:57|API-05|Completed|Pass|both exit 1, docker inventory clean|
|13:10:18|API-08|Checkpoint||old server seeded and read; WSL app-style start, C1 update|
|13:10:30|API-07|Started||old server npm runtime in Docker, home sentinels|
|13:10:58|API-08|Checkpoint||probe wrongly asserted undefined version during download; match WindowsServerManager line 180 skip, retry via same starter|
|13:11:39|API-10|Started||run CLI on arm64 branch folder directly|
|13:12:07|API-10|Completed|Pass|branch arm64 package exact fit, CLI same PID|
|13:12:35|API-08|Completed|Pass|75s; exact frames and file hashes match. Remove named guest only.|
|13:12:59|API-07|Checkpoint||old server installing runtimes normally. Require npm grok launch before signed upgrade|
|13:12:59|API-06|Checkpoint||both metadata variants signed with one test key; waiting for npm fixture before update|
|13:13:46|API-06|Checkpoint||Fixture: macOS tar provenance warnings exceeded 1 MiB unpacker stderr. Recreate both archives with Linux workflow tar and resign|
|13:15:36|API-06|Checkpoint||HTTP/1.0 fixture: old Node undici paused parser assertion on socket end. Switch test feed to keep-alive HTTP/1.1|
|13:16:30|API-07|Checkpoint||old npm 1.0.122 → 1.0.112 image shim at new health, files OK; confirm after reconcile|
|13:16:30|API-06|Checkpoint||test feed refused 4, accepted 3; now healthy in 60s confirmation|
|13:17:28|API-07|Completed|Pass|image Grok works at first health and after reconcile. Old npm pruned; both checksums unchanged|
|13:17:48|API-06|Completed|Pass|succeeded; docker restart kept installed package, healthy, all CLI versions answered|
|13:17:55|API-09|Started||catalog licensing hygiene module cycles clean inputs and secret gates|
|13:18:35|API-09|Completed|Pass|clean inputs; no new cycle, no warnings, hygiene licensing catalog secret gate|
|13:28:32|API-02|Started||SR-005 DEC-007 trial run 52749921609 on 1ceb0ee68f (Delivery); inspect both images by digest and compare archive + description|
|13:31:15|API-02|Checkpoint||Verified 14/14 trees; test-engine-host 29.10.2 isolated VM ready; no prior containers or volumes. Waiting on hosted digests.|
|13:37:44|API-02|Checkpoint||Both image jobs succeeded per Delivery. Pull digest-only images from Docker Hub; compare levels and repacked archives.|
|13:41:20|API-02|Checkpoint||Hosted logs: 6/6; package start free disk ARM64 106GB, AMD64 86GB. Same pin and pid twice each; signed later, upload skipped.|
|13:42:40|API-02|Checkpoint||ARM64 image file 4; JSON and reproduced description 3; 152743301-byte archive exact SHA-256 match. AMD64 pull underway.|
|13:47:18|API-02|Completed|Pass|6 hosted jobs, identical 4/3/3 in both digest extractions, exact archive sizes and hashes. No upload or tag. Test inventories empty.|
