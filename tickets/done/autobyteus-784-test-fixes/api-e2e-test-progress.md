# API/E2E Test Progress: autobyteus-784, parts B, C and D

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: the coverage investigation's Planned Cases (same case IDs)
- Scratch folder of this run (scripts, temp homes, clone): `/private/tmp/api784.co7aCH`

| Time | Case ID | Event (`Started`/`Checkpoint`/`Completed`) | Result (`Pass`/`Fail`/`Blocked`/`Not Tested`) | Note (what is running and where, what to do next) |
| --- | --- | --- | --- | --- |
| 23:29 | API-01 | Started | | BSV x5 at a4c3433326, /private/tmp/api784.co7aCH/api01.sh |
| 23:32 | API-01 | Completed | Pass | 5 of 5 runs passed, evidence/API-01-bsv-five-passes.log |
| 23:32 | API-03 | Started | | probe discovery phase: /private/tmp/api784.co7aCH/probe.sh discover discover '' ; probe in autobyteus-server-ts/tests/e2e/zz-api784/ (temporary, remove) |
| 23:41 | API-03 | Checkpoint | | Claude: fix keeps the frames, base behaviour loses one offline under a held window. Running all six (probe.sh stop stop) |
| 23:52 | API-03 | Completed | Pass | All six runtimes, step+busy: fix loses no frame; base behaviour loses offline (native step also the background step's end). Results in scratch out-stop (+out-agy for antigravity) |
| 23:52 | API-04 | Started | | team phase: probe.sh team team |
| 00:01 | API-04 | Checkpoint | | Claude team passes (member reads reach the registry through agentRuntimes.runningAgentCount; no frame lost even with base behaviour). All six running (probe.sh team team). API-07 journey script ready at scratch journey.mjs, needs the clone built |
| 00:19 | API-04 | Completed | Pass | All six runtimes, step+busy, team view + member stream: fix loses no frame; base loses a member offline (native step also the background step's end). evidence/API-04-team-stop-real-runtimes.log. The first team run did not open the member stream and is superseded |
| 00:19 | API-05 | Started | | probe.sh send send '' |
| 00:27 | API-05 | Completed | Pass | All six: delivered after the old runtime ends, never two; same outcome with the base behaviour (300 ms and runtime-ended timings). evidence/API-05-send-during-stop.log |
| 00:27 | API-06 | Started | | probe.sh died died '' |
| 00:44 | API-06 | Completed | Pass | Behaviour as the base on all five program runtimes. Found an older defect: a killed Codex app server can leave the run stuck (4/8 branch, 1/6 base source; Stop recovers) -> FU-007, not urgent. evidence/API-06-runtime-dies-by-itself.log |
| 01:19 | API-08 | Completed | Pass | U01-U05 twice; U03 with 4/6 unavailable passes. Pointer's way: identical to base in 24 timed moves; slow moves switch runtime at base and branch -> FU-008; short side menu -> FU-009 |
| 01:30 | API-09 | Completed | Pass | Unknown request caught by 2 probes (4 plants); console error caught by 4 of 5 planted (diagram-zoom does not fail: FU-010, as base); side menu offset fails U03; missing hover cancel fails the component spec and switches runtime in Chrome. evidence/API-09-planted-faults.log |
| 01:37 | API-07 | Completed | Pass | Fix: both windows get the task's end and both offline frames. Base server: both windows lose them (row still ends by the web's own fallback). evidence/API-07-web-stop-journey.log |
| 01:38 | API-02 | Started | | whole server E2E in 3 shards: /private/tmp/api784.co7aCH/e2e.sh shardN tests/e2e --shard=N/3 (log e2e-shardN.log in scratch); shard 1 running |
| 01:47 | API-06 | Checkpoint | | Correction of the 00:44 row: recounted from the result files, stuck Codex runs were 3 of 8 on branch source (not 4 of 8), 1 of 6 on base source. FU-007 and the evidence log are corrected |
| 02:41 | API-02 | Checkpoint | | Shard 1: 134 files, 5 failed; 4 pass alone (vault lock x3, npm missing from PATH x1); context-file file fails the same on base source -> FU-011. Running shards 2 and 3 |
| 03:24 | API-02 | Checkpoint | | User asked why testing still runs. The whole-suite run went beyond the catalog pick (team rule: the picked groups bound the run). Stopped shard 2 after 68 files (all passed); running the 70 picked stop-related files left and the 15 unit/integration files that import a changed module (log e2e-picked.log in scratch) |
| 03:57 | API-02 | Completed | Pass | Picked stop-related files all pass or skip by their gates; DeepSeek scripted 6/6 after putting dsh on PATH. One file fails the same on base (FU-011, urgent, sent to the Solution Designer). evidence/API-02-server-tests.log |
| 03:57 | API-12 | Completed | Pass | 15 unit/integration files that import a changed module: 12 pass, 3 live suites skipped |
| 03:57 | API-11 | Started | | licensing, hygiene, catalog pass; module cycles (clean clone) and secrets run after the commit |
| 03:58 | API-11 | Completed | Pass | licensing, catalog, hygiene, module cycles (clean clone), secrets all exit 0; evidence/API-11-gates.log |
