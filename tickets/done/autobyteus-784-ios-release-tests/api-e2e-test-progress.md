# API/E2E Test Progress: autobyteus-784, part A

| Time (local) | Case ID | Event | Result / Note |
| --- | --- | --- | --- |
| 19:20 | API-01 | Started | branch pushed at d3582442b9; run 1 dispatched with publish_app_store_connect=false |
| 19:21 | API-04 | Started | 6 real UI-test logs of past failed jobs |
| 19:22 | API-04 | Completed | see evidence/API-04-real-past-logs.log: RESULT: PASS |
| 19:23 | API-05 | Started | simulator 2F0E64AF-67E1-45DC-A892-ABAB19BF5CB1; build |
| 19:26 | API-05 | Checkpoint | whole suite: exit 0; Executed 10 tests, with 0 failures (0 unexpected) in 139.662 (139.672) seconds |
| 19:26 | API-05 | Checkpoint | alone DemoUITests/testAKeptShareIsUsedOnce: exit 0 |
| 19:26 | API-05 | Checkpoint | alone DemoUITests/testFirstScreen: exit 0 |
| 19:27 | API-05 | Checkpoint | alone DemoUITests/testScanningTheDemoCodeOpensTheDemo: exit 0 |
| 19:27 | API-05 | Checkpoint | alone DemoUITests/testTheDemoLinkOpensTheDemo: exit 0 |
| 19:27 | API-05 | Checkpoint | alone DemoUITests/testTheDemoOpensATeamAMemberAndAnOrg: exit 0 |
| 19:28 | API-05 | Checkpoint | alone DemoUITests/testTheDemoWebViewBlocksTheNetwork: exit 0 |
| 19:28 | API-05 | Checkpoint | alone DemoUITests/testTryDemoThenLeaveDemoThenColdLaunch: exit 0 |
| 19:28 | API-05 | Checkpoint | alone AutoByteusMobileUITests/testFakeNodeOpensAndRestoresWithFakeMobileMarker: exit 0 |
| 19:29 | API-05 | Checkpoint | alone AutoByteusMobileUITests/testUnreachableNodeShowsNativeDiagnosticWhenSmokeEnvironmentIsPresent: exit 0 |
| 19:29 | API-05 | Checkpoint | alone AddedNodeUITests/testOffersTheComputerConnectsOnTapAndOffersItAboveSavedNodes: exit 0 |
| 19:29 | API-05 | Completed | tests that did not pass alone: 0 of 10 |
| 19:56 | API-01 | Checkpoint | run 1 (51988927843) green, build-ios 33.4 min; run 2 (51993250336) dispatched |
| 20:15 | API-01 | Checkpoint | Solution Designer: a beta is tagged about 21:45; start a run only if it ends by about 21:30, then none until told the beta has its Mac; the series stays one while the commit is unchanged |
| 20:29 | API-01 | Checkpoint | run 2 (51993250336) green, build-ios 29.7 min; run 3 (51997186710) dispatched; no further run before the Solution Designer's word |
| 20:44 | API-01 | Checkpoint | run 51997186710 cancelled by the Solution Designer for beta.16 before it was given a Mac (0 steps): counts neither way; standing 2 green |
| 20:56 | API-01 | Checkpoint | run 3 (52000380126) dispatched after the release build job got its Mac; guarded |
| 20:56 | API-01 | Checkpoint | run 3 is 52000380126 (head d3582442b9), started after beta.16's build job had its Mac |
| 21:25 | API-01 | Checkpoint | run 3 (52000380126) green, build-ios 25.8 min; run 4 waits until beta.16's archive job has its Mac |
| 21:26 | API-01 | Checkpoint | run 4 (52004035677) dispatched after the release job 'Archive And Upload To App Store Connect' had its Mac; guarded |
| 22:04 | API-01 | Checkpoint | run 4 (52004035677) green, build-ios 29.4 min; the release's archive job got its Mac 3 s after its gate while run 4 held one |
| 22:04 | API-04 | Checkpoint | added v1.5.21-beta.16 attempt 1 (failed today on base code with one 'Failed to terminate' launch failure): RESULT: PASS |
| 22:04 | API-01 | Checkpoint | run 5 (52008457105) dispatched after the release job 'Archive And Upload To App Store Connect' had its Mac; guarded |
| 22:07 | API-01 | Checkpoint | the application restarted (update to beta.16) and stopped the guard; run 5 (52008457105, head d3582442b9) had already been dispatched; guard restarted |
| 22:40 | API-01 | Completed | five build-ios jobs in a row green (runs 51988927843, 51993250336, 52000380126, 52004035677, 52008457105), no second UI run |
| 22:40 | API-02 | Started | boot-before-first-core-test in the five job logs |
| 22:40 | API-02 | Completed | BOOT FIRST in all five |
| 22:40 | API-03 | Started | durations of the series and of recent release tags |
| 22:40 | API-03 | Completed | build-ios 25.8 to 33.4 min; limit 360 min; recent tags 21.6 to 37.3 min |
| 22:42 | API-13 | Started | gates on 4e2b74cf2b |
| 22:42 | API-13 | Completed | hygiene, licensing, catalog check, its test and the secret gate: all pass |
