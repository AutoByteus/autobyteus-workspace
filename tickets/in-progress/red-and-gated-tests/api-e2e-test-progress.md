# API/E2E Test Progress · autobyteus-153 `red-and-gated-tests`

- Execution coverage report: [api-e2e-execution-coverage-report.md](api-e2e-execution-coverage-report.md)
- Planned cases: [api-e2e-coverage-investigation.md](api-e2e-coverage-investigation.md), "Planned Cases"

| Time | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 2026-12-23T13:04:23Z | API-01 | Started |  | half A, 53 files; log /var/tmp/api153/API-01A.log |
| 2026-12-23T13:57:52Z | API-01 | Started |  | half B, 53 files; log /var/tmp/api153/API-01B.log |
| 2026-12-23T13:58:04Z | API-01 | Checkpoint | Pass so far | half A: 49 files passed, 4 skipped; 227 passed, 34 skipped, 0 failed; no refusal; no checkpoint.prisma.io |
| 2026-12-23T14:39:53Z | API-01 | Completed | Pass | half B: 52 files passed, 1 skipped; 277 passed, 25 skipped, 0 failed; no refusal; 2 checkpoint.prisma.io lookups from one process during list-running-agents-native-and-mcp, traced next |
| 2026-12-23T14:39:53Z | API-01C | Started | | rerun of list-running-agents-native-and-mcp alone to trace the lookup |
| 2026-12-23T14:41:54Z | API-01C | Completed | Traced | alone: 2 passed, 2 checkpoint.prisma.io lookups (prisma migrate deploy). LRN-1 alone: 0. LRN-2 alone: 2. The standalone host LRN-2 starts itself has no CHECKPOINT_DISABLE; suite unchanged since base |
| 2026-12-23T14:41:54Z | API-02 | Started | | five FU-008 suites with their gates; log /var/tmp/api153/API-02.log |
| 2026-12-23T14:44:00Z | API-02 | Checkpoint | Pass so far | five suites: 12 passed, 2 skipped (live), 0 failed; 2 version checks from standalone hosts (deepseek-harness-standalone-host, native-application-tool-search) |
| 2026-12-23T14:44:00Z | API-02T | Started | | token-meter-tps-transport suite, then the probe's default mode |
| 2026-12-23T14:44:53Z | API-02T | Checkpoint | Rerun needed | first attempt failed with EEXIST on the output folder that I had created beforehand (my setup error); log /var/tmp/api153/API-02T.log |
| 2026-12-23T14:46:53Z | API-02T | Completed | Pass | suite 1 passed; probe default mode pass, 11 checks, no errors |
| 2026-12-23T14:46:53Z | API-03 | Started | | probe of a started server, changed and base starter, image marker seen and hidden |
| 2026-12-23T14:47:33Z | API-03 | Completed | Pass | image host: changed starter USER, own preload loaded, CHECKPOINT_DISABLE=1, 0 lookups; base starter NODE, 1 version lookup; marker hidden: both USER |
| 2026-12-23T14:47:33Z | API-05 | Started | | five files as uid 65534 without capability; log /var/tmp/api153/API-05.log |
| 2026-12-23T14:54:07Z | API-05 | Completed | Pass | uid 65534, no capability: 68 passed, 0 failed, 0 skipped; 2 version checks from the standalone host that remove-built-in-project-task-manager-startup starts itself |
| 2026-12-23T14:55:00Z | API-01D | Started | | the one file of the earlier list that has no gate: tests/unit/setup/outside-request-guard.test.ts |
| 2026-12-23T14:55:06Z | API-01D | Completed | Pass | 19 passed; 504 + 19 = 523 passed, 59 skipped, as the earlier full run |
| 2026-12-23T14:55:36Z | API-03R | Started | | which runtimes a started server finds, changed and base starter (the design's risk for live suites) |
| 2026-12-23T14:55:56Z | API-03R | Completed | Pass | changed (USER) and base (NODE) starters: the same six runtimes, five available, antigravity_cli not signed in in both |
| 2026-12-23T14:57:37Z | API-04 | Completed | Pass | four repository gates on 8664f69b62, all exit 0 |
