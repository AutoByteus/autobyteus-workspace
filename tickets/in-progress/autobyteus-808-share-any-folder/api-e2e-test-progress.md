# API/E2E Test Progress

Your own progress log while tests run. The conversation can be compacted in the middle of a run, and afterwards you may not remember which cases already ran, which one was running, or how they ended. This file tells you. Read it first whenever you pick the run back up, or are unsure what has already run.

- Write a `Started` row right before a case begins and a `Completed` row with its result right after it ends, before the next case starts. During a long case, add `Checkpoint` rows.
- Only add rows; never change earlier ones.
- Keep it to progress. What a case ran, its evidence and what it proves go into the execution report's Cases table when the case completes.

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: the coverage investigation's Planned Cases (same case IDs)

| Time | Case ID | Event (`Started`/`Checkpoint`/`Completed`) | Result (`Pass`/`Fail`/`Blocked`/`Not Tested`) | Note (what is running and where, what to do next) |
| --- | --- | --- | --- | --- |
| 2026-12-12 14:58 | setup | Completed | Pass | clone `/private/tmp/ab808w` at `92cd7ce4c1`: frozen install + `pnpm build` ok; `fetch.sh` → `/private/tmp/ab808d` (current pins OK, older GOT) |
| 2026-12-12 15:01 | setup | Completed | Pass | shared test engine `/private/tmp/ab808e` up (nohup, `EV/../` log `/private/tmp/ab808t/engine-host.log`), mounts `/host/w<S/tests/.tmp>`, `/host/w<TMPDIR>` |
| 2026-12-12 15:11 | setup | Completed | Pass | node image `ab808/autobyteus-server:t1` (beta.5 + dists), `1.5.16-skl1/2`, archive `/private/tmp/ab808t/node-images.tar` |
| 2026-12-12 15:20 | AE-01 | Completed | Pass | typecheck 869/283 = baseline, PASS |
| 2026-12-12 15:14 | PLC | Started | | suites.sh: tests/e2e/computers/plain-computer-live.e2e.test.ts on the shared engine |
| 2026-12-12 15:14 | PLC | Completed | see run.log | ;  |
| 2026-12-12 15:14 | MIG | Started | | suites.sh: tests/e2e/computers/sandboxes-migration-live.e2e.test.ts on the shared engine |
| 2026-12-12 15:14 | MIG | Completed | see run.log | ;  |
| 2026-12-12 15:14 | RDC | Started | | suites.sh: tests/e2e/computers/remove-docker-desktop-computers-live.e2e.test.ts on the shared engine |
| 2026-12-12 15:14 | RDC | Completed | see run.log | ;  |
| 2026-12-12 15:14 | CFA | Started | | suites.sh: tests/e2e/applications/application-computers-live.e2e.test.ts on the shared engine |
| 2026-12-12 15:14 | CFA | Completed | see run.log | ;  |
| 2026-12-12 15:14 | CMP | Started | | suites.sh: tests/e2e/computers/computer-live.e2e.test.ts on the shared engine |
| 2026-12-12 15:14 | CMP | Completed | see run.log | ;  |
| 2026-12-12 15:14 | DSK | Started | | suites.sh: tests/e2e/computers/computer-desktop-live.e2e.test.ts on the shared engine |
| 2026-12-12 15:14 | DSK | Completed | see run.log | ;  |
| 2026-12-12 15:14 | PLC…DSK | Completed | Not Tested | the six rows above did not run: suite.sh was not executable (Permission denied); rerun now |
| 2026-12-12 15:14 | PLC | Started | | suites.sh: tests/e2e/computers/plain-computer-live.e2e.test.ts on the shared engine |
| 2026-12-12 15:14 | PLC | Completed | see run.log | ; exit 0 |
| 2026-12-12 15:14 | MIG | Started | | suites.sh: tests/e2e/computers/sandboxes-migration-live.e2e.test.ts on the shared engine |
| 2026-12-12 15:14 | MIG | Completed | see run.log | ; exit 0 |
| 2026-12-12 15:14 | RDC | Started | | suites.sh: tests/e2e/computers/remove-docker-desktop-computers-live.e2e.test.ts on the shared engine |
| 2026-12-12 15:18 | RDC | Completed | see run.log | [31m⎯⎯⎯⎯⎯⎯⎯[39m[1m[41m Failed Tests 2 [49m[22m[31m⎯⎯⎯⎯⎯⎯⎯[39m; exit 1 |
| 2026-12-12 15:18 | CFA | Started | | suites.sh: tests/e2e/applications/application-computers-live.e2e.test.ts on the shared engine |
| 2026-12-12 15:19 | RDC | Checkpoint | Fail (stale test) | RDC-01/03 read the released records file `computers/computers.json` and expect it emptied; design-spec l.394: the old file is neither read nor deleted. Containers, volumes, peer, migration all as expected. Test updated (new list empty, old file left); rerun RDC after DSK |
| 2026-12-12 15:26 | CFA | Completed | see run.log | [31m⎯⎯⎯⎯⎯⎯⎯[39m[1m[41m Failed Tests 2 [49m[22m[31m⎯⎯⎯⎯⎯⎯⎯[39m; exit 1 |
| 2026-12-12 15:26 | CMP | Started | | suites.sh: tests/e2e/computers/computer-live.e2e.test.ts on the shared engine |
| 2026-12-12 15:26 | CFA | Checkpoint | Fail (stale test) | 9/11; CFA-02 (usedAtStart null) and CFA-11 (listedBefore false) read the old records path `computers/computers.json`; test updated to `computer-lists/`; rerun CFA after DSK |
| 2026-12-12 15:28 | CMP | Completed | see run.log | ; exit 0 |
| 2026-12-12 15:28 | DSK | Started | | suites.sh: tests/e2e/computers/computer-desktop-live.e2e.test.ts on the shared engine |
| 2026-12-12 15:43 | DSK | Completed | see run.log | ; exit 0 |
| 2026-12-12 15:43 | RDC-r2 | Started | | suite.sh tests/e2e/computers/remove-docker-desktop-computers-live.e2e.test.ts (updated test) |
| 2026-12-12 15:44 | RDC-r2 | Completed | see run.log |       Tests  3 passed (3); exit 0 |
| 2026-12-12 15:44 | CFA-r2 | Started | | suite.sh tests/e2e/applications/application-computers-live.e2e.test.ts (updated test) |
| 2026-12-12 15:50 | CFA-r2 | Completed | see run.log |       Tests  11 passed (11); exit 0 |
| 2026-12-12 15:50 | PANEL | Started | | computers-panel-probe.mjs, docker shim to the test engine |
| 2026-12-12 15:51 | PANEL | Completed | Pass | see PANEL/run.log |
| 2026-12-12 15:52 | CEL | Started | | engine-suite.sh tests/e2e/computers/computer-engine-live.e2e.test.ts  |
| 2026-12-12 16:04 | CEL | Completed | see run.log |       Tests  1 failed | 12 passed (13); exit 1 |
| 2026-12-12 16:05 | CEL-r2 | Started | | engine-suite.sh tests/e2e/computers/computer-engine-live.e2e.test.ts -t CEL-11|CEL-10 |
| 2026-12-12 16:09 | CEL-r2 | Completed | see run.log |       Tests  2 passed | 11 skipped (13); exit 0 |
| 2026-12-12 16:09 | SKL | Started | | engine-suite.sh tests/e2e/computers/computer-engine-shared-kept-live.e2e.test.ts  |
| 2026-12-12 16:16 | SKL | Completed | see run.log |       Tests  10 failed | 2 passed (12); exit 1 |
| 2026-12-12 16:19 | AE-01 | Completed | Pass | production 0; test-file errors 869 in 283 (baseline 869 in 283) |
| 2026-12-12 16:19 | SKL-r2 | Started | | engine-suite.sh tests/e2e/computers/computer-engine-shared-kept-live.e2e.test.ts  |
| 2026-12-12 16:32 | SKL-r2 | Completed | see run.log |       Tests  6 failed | 6 passed (12); exit 1 |
| 2026-12-12 16:34 | SKL-r3 | Started | | engine-suite.sh tests/e2e/computers/computer-engine-shared-kept-live.e2e.test.ts  |
| 2026-12-12 17:03 | SKL-r3 | Completed | see run.log |       Tests  5 failed | 7 passed (12); exit 1 |
| 2026-12-12 17:04 | SKL-r4 | Started | | engine-suite.sh tests/e2e/computers/computer-engine-shared-kept-live.e2e.test.ts  |
| 2026-12-12 17:15 | SKL-r4 | Completed | Not Tested (partial) | interrupted after 09; 08/09 saved before 10, no suite result. Resume same owned VM via node recovery with a new test-site login, 10–12 only. |
| 2026-12-12 17:15 | SKL-resume | Started | | engine-suite.sh tests/e2e/computers/resume-skl.e2e.test.ts -t SKL-1[012]  --reporter=verbose |
| 2026-12-12 17:17 | SKL-resume | Completed | see run.log |       Tests  9 skipped (12); exit 1 |
| 2026-12-12 17:17 | SKL-resume | Checkpoint | Not Tested | stopped only our continuation beforeAll: test site already listening but Research stopped by node startup sweep after interrupted run. Await stopped before start and verify response. |
| 2026-12-12 17:17 | SKL-resume2 | Started | | engine-suite.sh tests/e2e/computers/resume-skl.e2e.test.ts -t SKL-1[012]  --reporter=verbose |
| 2026-12-12 17:19 | SKL-resume2 | Completed | see run.log |       Tests  3 passed | 9 skipped (12); exit 0 |
| 2026-12-12 17:20 | SKL-R | Started | | Scripted service interruption, recovery plan vs applied |
| 2026-12-12 17:21 | SKL-R | Completed | exit 1 | see SKL-R/run.log |
| 2026-12-12 17:21 | AE-01 | Started | | Final edited tests incl diagnostics |
| 2026-12-12 17:22 | AE-01 | Completed | exit 0 | AE-01/final.log |
| 2026-12-12 17:23 | SKL-01-delta | Started | | engine-suite.sh tests/e2e/computers/computer-engine-shared-kept-live.e2e.test.ts -t SKL-01  --reporter=verbose |
| 2026-12-12 17:23 | SKL-01-delta | Completed | see run.log |       Tests  1 passed | 11 skipped (12); exit 0 |
| 2026-12-12 17:23 | AE-01 | Started | | SKL-01 input delta |
| 2026-12-12 17:24 | AE-01 | Completed | exit 0 | AE-01/delta.log |
