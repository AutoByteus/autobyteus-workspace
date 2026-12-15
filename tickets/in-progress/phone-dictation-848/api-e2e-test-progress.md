# API/E2E Test Progress
Round 1; planned cases per investigation, results in api-e2e-execution-coverage-report.md. Local clock.
|Time|Case|Event|Result|Note|
|---|---|---|---|---|
|13:45|API-08a|Completed|Not Tested|Discovery: physical routing; evidence decision requested|
|13:46:08|API-01|Started|-|check IMP evidence|
|13:46:30|API-01|Completed|Pass|reuse validated|
|13:47:43|API-07|Started|-|preflight gRPC availability|
|13:51:00|API-07|Checkpoint|-|gRPC crashed emulator twice, need DEC-012 seam|
|13:51:55|API-02|Started|-|test:e2e:composer-voice-lifetime --output-dir /private/tmp/api848.lV7VN2/life|
|13:52:40|API-02|Completed|Pass|B-001..007 all Pass incl B-006 late transcript; dev port closed|
|13:52:47|API-06|Started|-|catalog license hygiene|
|13:52:59|API-06|Checkpoint|-|catalog hygiene licensing done; cycles follow on clean tree|
|13:52:59|API-03|Started|-|test:e2e:projects --voice-input --skip-server-build --output-dir=/private/tmp/api848.lV7VN2/project|
|13:55:06|API-03|Completed|Pass|17 Projects and B-001..006 Pass; samples, tracks ended; 3 ports released|
|13:57:18|API-06|Checkpoint|-|f8c43aa716 native refresh; repeat cheap gates including cycles on a88afd6341|
|13:57:48|API-06|Completed|Pass|3633 tests; 4 exit 0. Both depth-2/3 existing groups unchanged; retain type-only transcription shape and reuse existing auth and resume owners.|
|13:58:11|API-04|Started|-|test:e2e:background-contention --output-dir=/private/tmp/api848.lV7VN2/bg|
|13:59:25|API-04|Completed|Pass|BG-BROWSER-006A/B Pass; recording p95 and windows; failures empty|
|14:01:32|API-05|Started|-|Production build not yet started: TESTING.md host load ceiling, 1-minute load >100. Prepared temporary hosted and instrumentation fixtures.|
|14:03:52|API-06|Started|-|5f48dfda01 drain, final commit-scope gates|
|14:04:09|API-06|Completed|Pass|same findings after converter update, gates 4 exit 0|
|14:04:28|API-01|Started|-|check IR-004 receipts|
|14:04:40|API-01|Completed|Pass|IR-004 24 Android, 5 hosted iOS, tail drained|
