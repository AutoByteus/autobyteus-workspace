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
