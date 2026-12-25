# API/E2E Test Progress

autobyteus-86, round 1. Scratch folder (full logs, probe output): `/home/ryan-ai/hdd_drive/autobyteus_org/scratch-86-api-e2e`.

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: `api-e2e-coverage-investigation.md`, Planned Cases

| Time | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 23:26 | API-07 | Started | | MSP-86-1 added to mobile-applications-789-cases.mjs; bundle and SDK built. Output: scratch out/api07 |
| 23:27 | API-07 | Completed | Pass | MSP-86-1 Pass; screenshots checked |
| 23:27 | API-08 | Started | | base's two components and catalogs checked out temporarily; restore with: git checkout HEAD -- autobyteus-web/components autobyteus-web/localization |
| 23:35 | API-08 | Completed | Pass | MSP-86-1 fails on the base bundle (count 0; old note on agent change), as expected. First attempt did not start (EMFILE, inotify), no case ran. Sources restored (git status clean for product files) |
| 23:36 | API-09 | Started | | whole apps781 stack on the rebuilt HEAD bundle; out/api09 |
| 23:41 | API-09 | Checkpoint | | first run: 11 pass, MSP-86-1 failed (its own order dependency: the list shown by MSP-789-2 was not re-read after the import). Test fixed; rerunning the stack, since no later case ran after a completed MSP-86-1; out/api09b |
| 23:46 | API-09 | Checkpoint | | out/api09b ran the unfixed case (the edit had been refused); same failure. Fix now applied; checking MSP-789-2 then MSP-86-1 in that order first; out/api09c |
| 23:50 | API-09 | Checkpoint | | cause shown with a temporary diagnostic (api09-diag, since removed): after back, toApplications saw the list still on screen. Fixed with a wait for the list to be gone. Checking the two cases, then the stack; out/api09d, out/api09e |
| 23:56 | API-07 | Completed | Pass | final case text, in api09e |
| 23:56 | API-09 | Completed | Pass | api09e: 12/12 apps781 cases on the rebuilt branch bundle |
| 23:58 | API-10 | Started | | probes/api-e2e-runtime-folder-restart.mjs; out/api10 |
| 00:00 | API-10 | Checkpoint | | first run: R1-R3, R5, R6 pass; R4 measured launches after the reopened chat had already restored the run. Probe corrected; rerunning; out/api10b |
| 00:02 | API-10 | Completed | Pass | out/api10b: 6/6 checks |
| 00:02 | API-11 | Started | | probes/api-e2e-team-conversation.mjs; out/api11 |
| 00:02 | API-11 | Checkpoint | | out/api11: the probe read no members from the stored tree (wrong field names), so its passes were vacuous. Reader fixed; rerunning; out/api11b |
| 00:03 | API-11 | Completed | Pass | out/api11b: 5/5 checks |
| 00:03 | API-12 | Started | | repository gates on 8882f18e94; logs/api12.log |
| 00:06 | API-12 | Completed | Pass | gates pass; report written; next: commit, secret gate, handoff |
