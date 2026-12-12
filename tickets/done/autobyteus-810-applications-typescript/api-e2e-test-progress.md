# API/E2E Test Progress — autobyteus-810

- Execution coverage report: [api-e2e-execution-coverage-report.md](api-e2e-execution-coverage-report.md)
- Planned cases: [api-e2e-coverage-investigation.md](api-e2e-coverage-investigation.md) § Planned Cases (same case IDs)

| Time | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 2026-12-12 16:18 | H1 | Started | — | fresh clone of b3dd5ccecd at /private/tmp/ab810-api/clone, frozen install |
| 2026-12-12 16:20 | H1 | Completed | Pass | install done (logs/H1-clone.log) |
| 2026-12-12 16:20 | API-01 | Started | — | scripts/api-01-sdk-verify-job.sh in the clone, log /private/tmp/ab810-api/logs/API-01.log |
| 2026-12-12 16:23 | API-01 | Checkpoint | — | devkit test 34 (watcher) timed out in the full run at load ~52; alone 5/5 pass ~0.5 s; continuing the job from the devkit step (api-01b) |
| 2026-12-12 16:25 | API-01 | Completed | Pass | the job's remaining steps passed (logs/API-01b.log); test 34's full-run timeout recorded |
| 2026-12-12 16:25 | API-02 | Started | — | desktop build in the clone (logs/API-02.log) |
| 2026-12-12 16:25 | API-05 | Started | — | starter setup + scripts/api-05-starter-probe.sh |
| 2026-12-12 16:26 | API-05 | Completed | Pass | logs/API-05.log; backend/shared errors print once per tsc -b program (observation) |
| 2026-12-12 16:36 | API-02 | Completed | Pass | logs/API-02.log; app at clone/autobyteus-web/electron-dist/mac-arm64/AutoByteus.app |
| 2026-12-12 16:36 | API-06 | Started | — | dev journey (scripts/api-06-dev-journey.mjs), HOME /private/tmp/ab810-api/home-dev |
| 2026-12-12 16:36 | API-06 | Completed | Pass | evidence/api-e2e/API-06-*; dev exited 0, no leftover process |
| 2026-12-12 16:36 | API-03 | Started | — | test:engine-config in the clone, PATH led by /private/tmp/ab810-api/fakebin (scripted agy, signedIn) |
| 2026-12-12 16:42 | API-03 | Completed | Pass (32/33; test 31 fails on base too → FU-006) | evidence/api-e2e/API-03-engine-config.log |
| 2026-12-12 16:42 | API-07 | Started | — | isolated instance of the API-02 app, data root /private/tmp/ab810-api/instance |
| 2026-12-12 16:50 | API-07 | Completed | Pass | file install, enter, typed calls, Studio worker-log stack (DEC-008) |
| 2026-12-12 16:50 | API-08 | Completed | Pass | three examples imported from folders, entered (scripted codex for slot readiness), rendered; Brief Studio create |
| 2026-12-12 16:51 | API-04 | Started | | server application E2E file set, clone, env -i fresh HOME |
| 2026-12-12 17:00 | API-04 | Completed | Pass | 17 files passed, 6 gated files skipped (92 passed, 22 skipped); 3 gated host files run next as API-04b |
| 2026-12-12 17:00 | API-04b | Started | | gated standalone-host E2E files |
| 2026-12-12 17:00 | API-04b | Completed | Pass | 3 files, 7 tests passed |
| 2026-12-12 17:02 | — | Cleanup | Done | scratch under /private/tmp/ab810-api removed; monitors stopped |
| 2026-12-12 17:12 | API-03L | Started | | AC-013 on Linux: node:22-bookworm container (linux/arm64), e0dd1a4823, scripted agy |
| 2026-12-12 17:18 | API-03L | Completed | Pass | Linux arm64 container: test:engine-config 33/33; before-Enter case alone 3/3 |
| 2026-12-12 17:19 | — | Cleanup | Done | round 2: container removed (--rm), /private/tmp/ab810-api2 removed; monitors stopped |
| 2026-12-12 17:30 | API-10 | Completed | Fail | fresh tip 0f47bbb266: check_licensing exit 1 (starter-0.2.0 fixture package.json, license missing); base a8d348cd22 exit 0; hygiene exit 0 on both |
| 2026-12-12 17:39 | API-10 | Started | | round 4 rerun on a fresh clone of the tip (fix df3d9a19ff) |
| 2026-12-12 17:42 | API-10 | Completed | Pass | fresh clone of f5827dd1cb: hygiene 0, licensing 0, test_check_licensing 14 OK; fixture unchanged |
