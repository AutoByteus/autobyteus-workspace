# API/E2E Test Progress: autobyteus-910

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: the coverage investigation's Planned Cases (same case IDs; MKC-01 to MKC-04 are API-01 to API-04 in the test file)

| Time (UTC) | Case ID | Event (`Started`/`Checkpoint`/`Completed`) | Result | Note |
| --- | --- | --- | --- | --- |
| 2026-12-22 12:14:24 | API-01..04 | Started |  | MKC real engine, clone /private/tmp/910e, log /private/tmp/910e-mine/mkc-run1.log |
| 2026-12-22 12:20:49 | API-01..04 | Completed | exit 1 | see /private/tmp/910e-mine/mkc-run1.log |
| 2026-12-22 12:22:38 | API-01..04 | Checkpoint | Fail (first run) | MKC-02/04: sign-in lost after stop right after sign-in; MKC-01 failed on a wrong test assertion (node: null), fixed; MKC-03 passed. Next: temporary probe (API-13) on the cause |
| 2026-12-22 12:22:38 | API-13 | Started |  | probe of sign-in across stops, clone /private/tmp/910e |
| 2026-12-22 12:37:17 | API-13 | Checkpoint |  | node-level probe done: agent stop and user Stop both lose a fresh sign-in; kept after 45 s. Now container-level experiment on a test engine |
| 2026-12-22 12:41:21 | API-13 | Completed | Done | cause: any stop within ~30 s of a sign-in loses it (agent and user Stop); AppArmor in the engine VM blocks signals to Chromium; signals alone did not fix it; DevTools Browser.close before stop kept it 3/3 |
| 2026-12-22 12:41:21 | API-06 | Started |  | plain-computer-live on the test engine (/private/tmp/910s) |
| 2026-12-22 12:42:03 | API-06 | Completed | Pass | 4/4 after updating PLC-01 to the new name field (first run 3/4) |
| 2026-12-22 12:42:03 | API-07 | Started |  | computers-panel-probe, docker = test engine |
| 2026-12-22 12:43:23 | API-07 | Completed | Pass | CP-01..06 pass; test engine stopped and removed |
| 2026-12-22 12:43:27 | API-01..04 | Started |  | MKC real engine, clone /private/tmp/910e, log /private/tmp/910e-mine/mkc-run2.log |
| 2026-12-22 12:49:28 | API-01..04 | Completed | exit 1 | see /private/tmp/910e-mine/mkc-run2.log |
| 2026-12-22 12:51:23 | API-01..04 | Completed | Fail | run 2: MKC-01, MKC-03 pass; MKC-02, MKC-04 fail on the lost sign-in only |
| 2026-12-22 12:51:24 | API-05 | Started |  | server E2E, 143 files of the picked groups; log /private/tmp/910e-mine/api05.log |
| 2026-12-22 13:00:53 | API-05 | Completed | exit 0 | see /private/tmp/910e-mine/api05.log |
| 2026-12-22 13:06:33 | API-08 | Started |  | web mobile-build |
| 2026-12-22 13:07:02 | API-08 | Completed | exit 0 | web mobile-build, log /private/tmp/910e-mine/web/mobile-build.log |
| 2026-12-22 13:07:02 | API-09 | Started |  | web display-size |
| 2026-12-22 13:07:18 | API-09 | Completed | exit 0 | web display-size, log /private/tmp/910e-mine/web/display-size.log |
| 2026-12-22 13:07:18 | API-08 | Started |  | web interrupt |
| 2026-12-22 13:07:33 | API-08 | Completed | exit 1 | web interrupt, log /private/tmp/910e-mine/web/interrupt.log |
| 2026-12-22 13:07:33 | API-08 | Started |  | web notice |
| 2026-12-22 13:07:48 | API-08 | Completed | exit 1 | web notice, log /private/tmp/910e-mine/web/notice.log |
| 2026-12-22 13:07:48 | API-08 | Started |  | web blocks |
| 2026-12-22 13:09:26 | API-08 | Completed | exit 0 | web blocks, log /private/tmp/910e-mine/web/blocks.log |
| 2026-12-22 13:09:26 | API-08 | Started |  | web standalone |
| 2026-12-22 13:10:18 | API-08 | Completed | exit 0 | web standalone, log /private/tmp/910e-mine/web/standalone.log |
| 2026-12-22 13:10:18 | API-08 | Started |  | web sysinstr |
| 2026-12-22 13:10:29 | API-08 | Completed | exit 1 | web sysinstr, log /private/tmp/910e-mine/web/sysinstr.log |
| 2026-12-22 13:10:29 | API-10 | Started |  | web settings |
| 2026-12-22 13:12:02 | API-10 | Completed | exit 1 | web settings, log /private/tmp/910e-mine/web/settings.log |
| 2026-12-22 13:12:02 | API-10 | Started |  | web dlp |
| 2026-12-22 13:20:36 | API-10 | Completed | exit 0 | web dlp, log /private/tmp/910e-mine/web/dlp.log |
| 2026-12-22 13:20:59 | API-08 | Started |  | web interrupt |
| 2026-12-22 13:21:17 | API-08 | Completed | exit 1 | web interrupt, log /private/tmp/910e-mine/web-base/interrupt.log |
| 2026-12-22 13:21:17 | API-08 | Started |  | web notice |
| 2026-12-22 13:21:30 | API-08 | Completed | exit 1 | web notice, log /private/tmp/910e-mine/web-base/notice.log |
| 2026-12-22 13:21:30 | API-08 | Started |  | web sysinstr |
| 2026-12-22 13:21:41 | API-08 | Completed | exit 1 | web sysinstr, log /private/tmp/910e-mine/web-base/sysinstr.log |
| 2026-12-22 13:21:41 | API-10 | Started |  | web sw-dirty |
| 2026-12-22 13:22:06 | API-10 | Completed | exit 0 | web sw-dirty, log /private/tmp/910e-mine/web-base/sw-dirty.log |
| 2026-12-22 13:23:46 | API-10 | Started |  | web sw-dirty |
| 2026-12-22 13:24:12 | API-10 | Completed | exit 0 | web sw-dirty, log /private/tmp/910e-mine/web-head2/sw-dirty.log |
| 2026-12-22 13:24:29 | API-11 | Started |  | building the desktop app in /private/tmp/910e (git status of the clone: e2e test files only) |
| 2026-12-22 13:35:00 | API-11 | Checkpoint |  | first launch: test catalog unreachable (harness: the helper's EC certificate cannot be decoded by the packaged app); no computer created; instance and data root removed |
| 2026-12-22 13:37:20 | API-11 | Started |  | second launch with an RSA certificate for the test catalog, log /private/tmp/910e-mine/api11.log |
| 2026-12-22 13:46:30 | API-11 | Checkpoint |  | second launch: catalog verified, computer created and stopped; the tile was read while still "Stopping…", and the scripted agent reported no tool step, so the settle-triggered refresh was not exercised (harness, not product) |
| 2026-12-22 13:48:30 | API-11 | Started |  | third launch: the scripted agent (scratch clone only) reports the MCP step; measures the tab after the stop with the screen connected and disconnected |
| 2026-12-22 13:55:00 | API-11 | Completed | Pass | the tab shows Stopped as the call answers, screen connected and disconnected; Settings lists the computer under its name |
| 2026-12-22 13:57:00 | API-12 | Completed | Pass | typecheck on the final test files (production 0, tests 773 = baseline), check:test-catalog OK, git diff --check clean |
| 2026-12-22 14:47:00 | R2 | Checkpoint |  | round 2 starts: IR-002, CRR-003; fresh clone of bf2d6a0410 and server build in /private/tmp/910e |
| 2026-12-22 14:51:50 | API-01..04,14,15 | Started |  | round 2: MKC-01..06 real engine, clone /private/tmp/910e, log /private/tmp/910e-mine/mkc-run1.log |
| 2026-12-22 15:00:07 | API-01..04,14,15 | Completed | exit 0 | see /private/tmp/910e-mine/mkc-run1.log |
| 2026-12-22 15:00:39 | API-05 | Started |  | round 2: server E2E of the computers group |
| 2026-12-22 15:00:55 | API-05 | Completed | exit 0 | round 2 |
| 2026-12-22 15:02:29 | API-14-red | Started |  | round 2: MKC-05 with the browser close switched off in the scratch build, expected red, clone /private/tmp/910e, log /private/tmp/910e-mine/mut-run.log |
| 2026-12-22 15:07:35 | API-14-red | Completed | exit 1 | see /private/tmp/910e-mine/mut-run.log |
| 2026-12-22 15:10:29 | API-16 | Started |  | round 2: MKC-07, a kept computer With AutoByteus on the published server image, clone /private/tmp/910e, log /private/tmp/910e-mine/lab-run.log |
| 2026-12-22 15:18:46 | API-16 | Completed | exit 0 | see /private/tmp/910e-mine/lab-run.log |
| 2026-12-22 15:20:09 | API-12 | Completed | Pass | round 2: typecheck on the final test file (production 0, tests 773 = baseline), check:test-catalog OK, git diff --check clean |
| 2026-12-22 15:20:09 | R2 | Checkpoint |  | round 2 result Pass, 93%; report and revision record API-REV-002 written |
