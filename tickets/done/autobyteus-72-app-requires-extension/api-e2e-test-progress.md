# API/E2E Test Progress

Read this first when picking the run back up.

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: `api-e2e-coverage-investigation.md` → Planned Cases
- Scratch (delete at the end): `/home/ryan-ai/hdd_drive/autobyteus_org/scratch-72-api-e2e/`

| Time | Case ID | Event (`Started`/`Checkpoint`/`Completed`) | Result | Note |
| --- | --- | --- | --- | --- |
| 09:02 | API-01..06 | Completed | Pass | Reused IMP-01, 03-10, 12, 14; only ticket files changed after fa83edf982 |
| 09:03 | API-07 | Started | | scratch probes/api07.sh in background; log scratch logs/api07-vitest.log |
| 10:07 | API-07 | Checkpoint | | 25/43 files done (only API-28 red, 240 s node-start timeout); remaining 18 + API-28 rerun started (probes/api07b.sh) |
| 10:14 | API-07 | Completed | Pass | 43 files; API-28 red once (node start > 240 s on saturated disk), green alone |
| 10:14 | API-08 | Started | | probes/api08.sh; log logs/api08-vitest.log |
| 10:18 | API-08 | Completed | Pass | 8/8 (first run 7/8: my expectation after restart was wrong, corrected) |
| 10:18 | API-10 | Started | | desktop probe, output scratch probe-out/API-10-run1 |
| 10:35 | API-10 | Completed | Pass | run5 first all-green; final run7 after two probe edits (stand-in updater `disabled`; panel-settings-load assertion): 6/6, 0 unexpected browser errors; evidence evidence/api-e2e/API-10-* |
| 10:35 | API-11 | Started | | phone bundle rebuilt; probe-out/API-11-run1 |
| 10:38 | API-11 | Completed | Pass | run1 MSP-72-1 + MSP-781-1..8 all Pass; run2 MSP-72-1 alone Pass after adding settings-load assertion; 0 unknown browser errors |
| 10:40 | API-09 | Started | | probes/api09.sh in background; summary scratch logs/API-09-summary.txt |
| 10:45 | API-09 | Checkpoint | | application-configuration red: clean env has no Antigravity CLI (node log); rerun with the fake CLI after the batch. setup-without-default-runtime green |
| 10:45 | API-15 (node) | Completed | Pass | v1.5.21-beta.8 server: refuses the key, takes the package without it, route 404 (first script run misread the import response) |
| 11:08 | API-10 | Completed | Pass | run9: added case g (needs newer AutoByteus, second node window) and settings-load / Enter assertions; 7/7, 0 unexpected browser errors; evidence replaced |
| 11:06 | API-09 | Checkpoint | | configuration, page-isolation green with fake AGY; setup-without-default-runtime, listing green; full-mode green without the stale 774 tag condition; header/voice red on stale released-SDK expectations; header also counts 2 sandbox messages -> base control at 1ef51a4a18 in /var/tmp/ar72/base |
| 11:15 | API-09 | Completed | Pass | base control at 1ef51a4a18 reproduces the header probe count (2); voice green with sdk v0.5.0; FU-006, FU-007 recorded |
| 11:24 | API-16 | Completed | Pass | typecheck at baseline, test catalog OK, module cycles exit 0; tests committed as 2d57535075 (secret gate after the evidence commit) |
| 11:25 | API-13 | Started | | probes/api13-run.sh (container ar72-api-runner, /var/tmp/ar72/fs, commit cfe7cfb2cc); logs scratch logs/API-13-{sdk,desktop}.log |
| 11:35 | API-13 | Checkpoint | | sdk verify job exit 0; desktop job building Electron |
| 11:46 | API-13 | Completed | Pass | SDK verify and desktop Linux x64 jobs from fresh clones; startup step needed runtime libs the runner has; clean-image check on host; images removed |
| 11:47 | API-12 | Started | | probes/API-12-real-computer-engine.mjs, node root /var/tmp/ar72/e1, output scratch probe-out/API-12-run1 |
| 11:55 | API-12 | Completed | Pass | real engine installed in 280 s; all states walked; VM and engine removed, node root deleted |
| 11:55 | API-14 | Started | | packaged AppImage from API-13 (ded27aac…), Xvnc :74, env probes/API-14-env.mjs; API-15 window part with it |
| 12:07 | API-10 | Checkpoint | | case API-10g added (needs a newer AutoByteus, both windows); run9 7/7 is the evidence |
| 12:07 | API-14 | Completed | Pass | packaged app, this window and Second Node window; no browser errors; evidence API-14-* |
| 12:07 | API-15 | Completed | Pass | node part (run2) and older node window: no notice, no alert, Enter enabled |
| 12:07 | API-11 | Started | | rerun of MSP-72-1 with the added too-new assertion (AC-004 c on the phone); probe-out/API-11-run3 |
| 12:08 | API-11 | Completed | Pass | run3 MSP-72-1 Pass with the too-new assertion, committed 101533ba23 |
| 12:09 | API-17 | Completed | Pass | doc read; evidence API-17-doc-read.txt |
| 12:11 | RESULT | Completed | Pass | 96%; report, revision record (API-REV-001) and evidence committed; handoff to /code_reviewer next |
