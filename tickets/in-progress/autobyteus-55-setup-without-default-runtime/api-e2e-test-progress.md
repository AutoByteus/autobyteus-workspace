# API/E2E Test Progress

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: the coverage investigation's Planned Cases (same case IDs)
- Scratch folder (own, outside the repository): `/root/.autobyteus-e2e/a55/`

| Time | Case ID | Event (`Started`/`Checkpoint`/`Completed`) | Result (`Pass`/`Fail`/`Blocked`/`Not Tested`) | Note (what is running and where, what to do next) |
| --- | --- | --- | --- | --- |
| 2026-12-06T22:28:28Z | API-05 | Started | - | adding SU-04 and SI-04 to the two ticket e2e files |
| 2026-12-06T22:37:15Z | API-05 | Completed | Pass | 8/8; negative control red; typecheck pass; committed 40a09f814e |
| 2026-12-06T22:38:14Z | API-06 | Started | - | whole server E2E suite in the background; log /root/.autobyteus-e2e/a55/logs/API-06-whole-server-e2e.log; HOME /root/.autobyteus-e2e/a55/e2e-home; commit 40a09f814e |
| 2026-12-06T23:33:42Z | API-06 | Completed | Pass | 657 passed, 4 failed + 1 setup failure, all three causes host conditions (container, root, no sqlite3), each file whole-green in its control; rows FU-012..FU-014 added (urgent) |
| 2026-12-06T23:35:07Z | API-10 | Started | - | real codex sign-in journeys (API-10, API-11): journey-codex-signin.mjs signin |
| 2026-12-06T23:36:54Z | API-10 | Completed | Pass | real codex: button, waiting, Cancel kills the login, completion rechecks by itself, Enter enabled; host auth.json untouched |
| 2026-12-06T23:36:54Z | API-11 | Completed | Fail | declined sign-in: node DID_NOT_FINISH, notice shows only the button, no failure text; Settings control shows it |
| 2026-12-06T23:36:54Z | API-12 | Started | - | button on a just-started node, then with update checks off (135 s wait) |
| 2026-12-06T23:40:50Z | API-12 | Completed | Fail | just-started (6 s) and checks-off (141 s): click answered AGENT_RUNTIME_NOT_INSTALLED, nothing visible, no login process |
| 2026-12-06T23:40:50Z | API-13 | Started | - | node that cannot open a browser |
| 2026-12-06T23:42:30Z | API-13 | Completed | Pass | command-on-node text with codex login and Copy, EN and zh-CN, no button |
| 2026-12-06T23:42:33Z | API-09 | Started | - | Lead Radar 1.0.0 from the public list on a node with a really signed-out Codex: journey-lead-radar.mjs |
| 2026-12-06T23:46:50Z | API-09 | Completed | Pass | installed from the list, notice, Claude RUNNABLE, native RUNNABLE, Enter, search -> run with the app tools |
| 2026-12-06T23:46:50Z | API-14 | Started | - | real claude: command and Copy, unsaved edits + Check again, node stopped; then API-15 other causes |
| 2026-12-06T23:49:09Z | API-14 | Completed | Pass | command+Copy, unsaved edits kept through Check again, check-failed line, recovery |
| 2026-12-06T23:49:09Z | API-15 | Started | - | provider key missing, model not offered, runtime not available |
| 2026-12-06T23:51:44Z | API-15 | Completed | Pass | three causes, EN and zh-CN, links open API Keys / Agent Runtimes, dummy key makes it RUNNABLE |
| 2026-12-06T23:51:44Z | API-16 | Started | - | really deleted saved team; then API-17 Configure panel after sign-out |
| 2026-12-06T23:54:29Z | API-16 | Completed | Fail | available after delete and restart, plain texts, Use the app's team and Reset work; BUT the notice says choose another runtime or model while those fields are disabled (REQ-005a) |
| 2026-12-06T23:54:29Z | API-17 | Completed | Pass | Configure panel shows the notice after sign-out; Check again clears it; app stays open |
| 2026-12-06T23:54:32Z | API-18 | Started | - | notice and pinned rows at 1200/1024/800/640/390, EN and zh-CN, command and button variants |
| 2026-12-06T23:57:45Z | API-18 | Completed | Pass | no horizontal overflow, nothing cut off, pinned rows hold at 1200..390, EN and zh-CN |
| 2026-12-06T23:57:45Z | API-19 | Started | - | standalone host with the real codex: signed out refuses, signed in starts |
| 2026-12-06T23:58:05Z | API-19 | Completed | Pass | signed out: exit 92 ApplicationSetupRequiredError; signed in: ready |
| 2026-12-06T23:58:17Z | API-20 | Started | - | build:mobile-web and the phone gate spec |
| 2026-12-07T00:03:10Z | API-20 | Completed | Pass | phone bundle builds, no demo code; gate specs 12/12 |
| 2026-12-07T00:03:46Z | API-08 | Started | - | SDK verify job from a fresh clone of 3322f07d68, then API-07 desktop job; logs /root/.autobyteus-e2e/a55/fresh/sdk-job.log, /root/.autobyteus-e2e/a55/fresh/desktop-job.log |
| 2026-12-07T00:03:52Z | API-08 | Started | - | SDK verify job from a fresh clone of 3322f07d68, then API-07 desktop job; logs /root/.autobyteus-e2e/a55/fresh/sdk-job.log, /root/.autobyteus-e2e/a55/fresh/desktop-job.log |
| 2026-12-07T00:06:57Z | API-08 | Completed | Pass | SDK verify job: 7 steps, exit=0 |
| 2026-12-07T00:06:57Z | API-07 | Started | - | desktop release job from a fresh clone, running; log /root/.autobyteus-e2e/a55/fresh/desktop-job.log |
| 2026-12-07T00:14:10Z | API-07 | Completed | Pass | desktop arm64 job from a fresh clone: FRESH_START_JOB_DONE, exit=0; root-limited units 84/84 as uid 65534; clean-image step needs docker |
