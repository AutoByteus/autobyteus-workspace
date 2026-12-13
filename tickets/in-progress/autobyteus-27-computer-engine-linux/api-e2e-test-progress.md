# API/E2E Test Progress — autobyteus-27

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: `api-e2e-coverage-investigation.md` § Planned Cases (same case IDs)

| Time | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 2026-12-12 07:44 | build | Completed | Pass | `pnpm -C autobyteus-server-ts build` at core `4be598cbff`, 34 s; log `/home/ryan-ai/hdd_drive/ab27/api-e2e/server-build.log` |
| 2026-12-12 07:45 | API-04 | Started | | CEL-01 on Linux, built node, env -i; evidence evidence/API/API-04 |
| 2026-12-12 07:48 | API-04 | Completed | Pass | 1 passed, 12 skipped (no package); CEL-01.json platform linux-x64 |
| 2026-12-12 07:50 | API-05 | Started | | journey probe, state ex1-ubuntu-no-qemu first (harness check); runner probes/api-e2e/run-API-05.sh; evidence evidence/API/API-05 |
| 2026-12-12 07:53 | API-05 | Checkpoint | | ex1-ubuntu-no-qemu passed; starting the other 8 states in the background (runner output /home/ryan-ai/hdd_drive/ab27/api-e2e/API-05-runner.out) |
| 2026-12-12 07:54 | API-07 | Started | | pack listing, platforms, licences, pins (light; alongside API-05's background runs) |
| 2026-12-12 07:54 | API-07 | Completed | Pass | evidence/API/API-07/API-07-package-listing.log |
| 2026-12-12 08:10 | API-05 | Checkpoint | | 7/9 states passed; ex4 (fedora) and ex5 (opensuse) failed TEST_SERVER_START_FAILED: Prisma reads the namespaced os-release. Probe fixed (host engine pair passed to the node); rerunning ex4, ex5 |
| 2026-12-12 08:14 | API-05 | Completed | Pass | 9/9 states (ex4, ex5 on the second attempt after the probe fix); evidence/API/API-05/API-05-summary.md |
| 2026-12-12 08:14 | API-06 | Started | | real part, real VM under /home/ryan-ai/hdd_drive/ab27/api-06; log evidence/API/API-06/API-06-access-lost.log |
| 2026-12-12 08:18 | API-06 | Completed | Pass | 12/12; VM deleted, data root removed, no QEMU left. Observation: A-stop (cleanup step) took ~0.1 s, no forced-stop line; check stop timing in Phase 2 CEL-04/05/12 |
| 2026-12-12 08:22 | — | Checkpoint | | DEC-010 (API-13 keyless relay case required) and DEC-011 (clone /home/ryan-ai/hdd_drive/w) recorded; all remaining cases wait for the 808 rebase |
| 2026-12-12 17:51 | — | Checkpoint | HOLD | PTM via Solution Designer: zero matching local ticket processes; no API/E2E reruns queued. Old-contract evidence preserved, not approval. No builds, tests or probes. Wait for 808 in both repos, both rebases and renewed Linux review. |
| 2026-12-13 05:35 | — | Checkpoint | HOLD | DEC-014 replaces DEC-011, including the 08:22 entry: only `/home/ryan-ai/hdd_drive/ab27/w` if free for CEL/SKL. Updated directions only. Await approved code handoff and explicit relay lifting the hold on all live starts (guest elevation and successive machines). No validation started. |
| 2026-12-13 05:36 | — | Checkpoint | Await source approval | DEC-015, W `50ebc200a0`: PTM lifted the clarification hold within [SR-016 limits](handoff-execution-gate.md). Review gates unchanged. Working directions only; no validation started. |
