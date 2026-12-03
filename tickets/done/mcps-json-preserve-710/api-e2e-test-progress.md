# API/E2E Test Progress — autobyteus-710

| Time (2026-12-03) | Case | Event | Note |
| --- | --- | --- | --- |
| 16:35 | — | Checkpoint | my checkout of `15036e3b0e` under `/tmp/api710`; install, build, prepare (load 38–72) |
| 16:36 | API-001 | Completed: Pass | typecheck PASS (965 baseline); guards and audit pass |
| 16:36 | API-002 | Completed: Pass | the spec: fix 10/10, base writer 10 failed |
| 16:38 | API-005 | Completed: Pass | my probe on the fix: P1…P5 all true; P6 mode 600 → 644 |
| 16:39 | API-005 | Checkpoint | the probe on a base build: the losses reproduced; mode 600 → 644 there too (FU-002, sent) |
| 16:40 | API-003 | Completed: Pass | the implementer's harness on my build |
| 16:57 | API-004 | Checkpoint | unit `1 failed \| 1154 passed`; integration green |
| 16:58 | API-004 | Checkpoint | the unit failure red on the base and from 695's `4ee91427f6` (FU-003, sent) |
| 18:42 | API-004 | Completed: Pass | the whole E2E: `223 passed \| 101 skipped`, no failure |
