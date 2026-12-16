# API/E2E test progress — 314

2026-12-16 UTC, E1 9b404e7b5c plus test changes

|UTC|Case|Step|Result|Note|
|---|---|---|---|---|
| 17:18:05 | API-01 | Started | - | D-10 test vault status, no credentials read |
| 17:20:31 | API-01 | Completed | Pass | Vault status configured Anthropic/Grok. GraphQL read 17:18:47.384Z 31 models, autobyteus Kimi kimi-k3 blocked, 30 unblocked. |
| 17:20:31 | API-01 | Started | - | AC-021 Kimi blocked → Sonnet 5.5 router → Grok. One case, fail closed on missing test vault. |
| 17:22:03 | API-01 | Completed | Fail | F-314-01 AC-021: Kimi live 429 insufficient balance. TURN_FAILED error_kind null; after 45s zero proposals or requests. Not a Sonnet miss. |
| 17:22:55 | API-02 | Started | - | stored-router-launch 2 scripted cases. Real lifecycle via built Studio. |
| 17:23:24 | API-02 | Completed | Pass | Both modes: old AGY process stopped, pending same ID, Talk delivered real journal handover to Codex, settings-only edit, fresh replacement after two changes. |
| 17:23:24 | API-06 | Started | - | Catalog and narrow diagnostics for the two new files first; no full gates on failing candidate. |
| 17:24:11 | API-06 | Completed | Pass | check:test-catalog 3656 in 65 groups; focused semantic and syntactic diagnostics zero each. No broad gate verdict. |
| 17:28:57 | API-01 | Started | - | SR-014 / D-25: read-only recheck. Original Kimi case Not Tested, retained for FU-004. |
| 17:29:13 | API-01 | Completed | Not Tested | D-25 precondition unmet: 31 models read, only native Kimi blocked. No inference. |
| 17:29:13 | API-03 | Started | - | Update built probes for request records, card events and live-only limits. |
| 17:29:55 | API-04 | Started | - | MR-01/02 and MR-09 targeted real processes, AGY plans without task kind. |
| 17:30:23 | API-04 | Setup | - | mr1 omitted ANTIGRAVITY_CLI_COMMAND (no tests); set fixture path. |
| 17:31:15 | API-04 | Completed | Pass | mr2 MR-01/02/09 3/3 including recovered failure status and two choices. |
| 17:32:34 | API-04 | Setup | - | mr3 invalid subset left out MR-02 that enables routing; re-run ordered cases. |
| 17:35:18 | ul1 | Started | - | autobyteus-server-ts/tests/e2e/run-events/usage-limit-switch-built-server.e2e.test.ts RUN_USAGE_LIMIT_SWITCH_E2E=1 -t UL-(01|03|17|21)  |
| 17:35:39 | API-05 | Started | - | Revise paired phone/browser probes, including real event monitoring and reload. |
| 17:35:46 | ul1 | Completed | Pass |       Tests  4 passed / 33 skipped (37) |
| 17:35:46 | peer1 | Started | - | autobyteus-server-ts/tests/e2e/run-events/usage-limit-switch-peer-run.e2e.test.ts RUN_USAGE_LIMIT_PEER_E2E=1 |
| 17:36:07 | peer1 | Completed | Pass |       Tests  2 passed (2) |
| 17:36:07 | tfc1 | Started | - | autobyteus-server-ts/tests/e2e/run-events/turn-failure-continue-built-server.e2e.test.ts RUN_TURN_FAILURE_CONTINUE_E2E=1 -t TFC-16  |
| 17:36:15 | tfc1 | Completed | Pass |       Tests  1 passed / 28 skipped (29) |
| 17:36:27 | API-04 | Completed | 5 pass, fixture | mr4 MR-02..06 pass, MR-07 expected earlier requests in intentionally fresh run; now route there before Talk. |
| 17:36:27 | mr5 | Started | - | autobyteus-server-ts/tests/e2e/model-routing/model-routing-delegation.e2e.test.ts -t MR-0[67] |MR-778  |
| 17:36:56 | mr5 | Completed | Pass |       Tests  3 passed / 7 skipped (10) |
| 17:36:56 | ul2 | Started | - | autobyteus-server-ts/tests/e2e/run-events/usage-limit-switch-built-server.e2e.test.ts RUN_USAGE_LIMIT_SWITCH_E2E=1 -t UL-(0[2456789]|1[01235]|20|24|30)  |
| 17:37:56 | ul2 | Completed | Pass |       Tests  15 passed / 22 skipped (37) |
| 17:38:05 | rc1 | Started | - | autobyteus-server-ts/tests/e2e/remote-collaboration/remote-delegation-two-server.e2e.test.ts RUN_CODEX_PEER_BUDGET_E2E=1 -t RC-(03|40|771I)  |
| 17:38:07 | rc1 | Completed | Inspect |       Tests  70 skipped (70) |
| 17:38:07 | ul3 | Started | - | autobyteus-server-ts/tests/e2e/run-events/usage-limit-switch-built-server.e2e.test.ts RUN_USAGE_LIMIT_SWITCH_E2E=1 -t UL-18|UL-2[789] |UL-32  |
| 17:39:49 | API-06 | Decision | D-26 | Contract builds + both typechecks in fresh clone; package gate remains required before merge. Load 68.15. |
| 17:40:26 | ul3 | Completed | Inspect |       Tests  2 failed / 8 passed / 27 skipped (37) |
| 17:40:35 | API-06 | Started | - | Focused file diagnostics |
| 17:40:39 | rc2 | Started | - | Reuse built server, missing three integration prereqs per integration-test-prerequisites.mjs |
| 17:40:43 | rc2 | Started | - | autobyteus-server-ts/tests/e2e/remote-collaboration/remote-delegation-two-server.e2e.test.ts RUN_CODEX_PEER_BUDGET_E2E=1 -t RC-(03/40/771I)  |
| 17:41:10 | rc2 | Completed | Pass |       Tests  3 passed / 67 skipped (70) |
| 17:41:36 | API-06 | Completed | Scoped | diag2 unchanged 3 existing RC diagnostics match type baseline; others zero. rc1 missing Brief Studio now prepared; rc2 passed. ul3 cancels are not failures per Contract F; corrected oracles. |
| 17:41:37 | API-06 | Started | - | D-26 single-thread no-local clone, frozen install and metadata, contract builds and both typechecks. |
| 17:43:15 | API-06 | Setup | - | Clone 2c2608a91a clean. Corrected wrapper (nice env) before first install. |
| 17:43:33 | API-06 | Completed | Pass | Clean install metadata and contract builds |
| 17:43:33 | API-06 | Started | - | fresh autobyteus-server-ts typecheck |
| 17:44:28 | API-06 | Completed | Pass | autobyteus-server-ts fresh types |
| 17:44:28 | API-06 | Started | - | fresh autobyteus-web typecheck |
| 17:45:49 | API-06 | Completed | Pass | autobyteus-web fresh types |
| 17:45:53 | ul4 | Started | - | autobyteus-server-ts/tests/e2e/run-events/usage-limit-switch-built-server.e2e.test.ts RUN_USAGE_LIMIT_SWITCH_E2E=1 -t UL-(28/29/33)  |
| 17:46:49 | ul4 | Completed | Inspect |       Tests  1 failed / 2 passed / 35 skipped (38) |
| 17:46:49 | API-05 | Started | - | mrd1 autobyteus-web/tests/e2e/llm-providers/model-routing-decisions-probe.mjs |
| 17:49:01 | API-05 | Completed | Inspect | mrd1 |
| 17:49:05 | ul5 | Started | - | autobyteus-server-ts/tests/e2e/run-events/usage-limit-switch-built-server.e2e.test.ts RUN_USAGE_LIMIT_SWITCH_E2E=1 -t UL-33  |
| 17:49:14 | ul5 | Completed | Inspect |       Tests  1 failed / 37 skipped (38) |
| 17:49:50 | API-03 | Started | - | ul6 delayed 400 with independent status and read after failure, preserve actual turn history |
| 17:51:26 | API-03 | Completed | Fail | ul4/5/6 F-314-02; AC-026 native router 400 reported as NO_ANSWER; ul4 both cancellation oracles passed |
| 17:51:26 | API-05 | Completed | Partial | 7/9 mrd1; MRD-02 dev reload and MRD-09 invalid setup. Adjusted, rerun pending. |
| 17:53:03 | API-06 | Completed | Pass | UL-33 0 diagnostics, 3 browser syntax checks, catalog and tests-only secret range clean. Packaging Pending D-26. |
| 17:53:03 | API-REV-002 | Completed | Fail | F-314-02 focused failure-origin request; next round see Cases. |
| 18:07:46 | API-03 | Started | - | IR-002 01b24e3bd9 rebuild Studio dist only |
| 18:08:09 | API-03 | Completed | Pass | rebuilt with native error fix |
| 18:08:09 | ul7 | Started | - | autobyteus-server-ts/tests/e2e/run-events/usage-limit-switch-built-server.e2e.test.ts RUN_USAGE_LIMIT_SWITCH_E2E=1 -t UL-33  |
| 18:08:20 | ul7 | Completed | Pass |       Tests  1 passed / 37 skipped (38) |
| 18:08:20 | API-05 | Started | - | mrd2 autobyteus-web/tests/e2e/llm-providers/model-routing-decisions-probe.mjs |
| 18:10:13 | API-05 | Completed | Inspect | mrd2 |
| 18:10:18 | API-05 | Started | - | production phone build /mobile, single workspace |
| 18:10:33 | API-05 | Investigated | Fixture | mrd2 MRD-01…06/08/09 pass; MRD-07 localStorage access on about:blank from own init script. Restrict script to Studio origin; preserve pageerror check. |
| 18:10:48 | API-05 | Completed | Pass | production phone build |
| 18:10:48 | API-05 | Started | - | sw1 autobyteus-web/tests/e2e/agent-runs/turn-failure-desktop-probe.mjs --settings=proposal |
| 18:11:37 | API-05 | Completed | Inspect | sw1 |
| 18:11:42 | ul8 | Started | - | autobyteus-server-ts/tests/e2e/run-events/usage-limit-switch-built-server.e2e.test.ts RUN_USAGE_LIMIT_SWITCH_E2E=1 RUN_ROUTING_WINDOW_E2E=1 -t UL-(14/33/19/22)  |
| 18:12:23 | API-05 | Investigated | - | sw1: ready suggestion console missing icon both clients; Team one extra read each. Inspect source and receipt. |
| 18:14:32 | ul8 | Completed | Inspect |       Tests  1 failed / 3 passed / 34 skipped (38) |
| 18:14:37 | API-06 | Started | - | buildIconBundle current-source test |
| 18:14:41 | API-06 | Completed | Fail | Committed icon bundle |
| 18:14:41 | API-05 | Started | - | sw2 autobyteus-web/tests/e2e/agent-runs/turn-failure-desktop-probe.mjs --settings=proposal |
| 18:15:24 | API-05 | Completed | Inspect | sw2 |
| 18:15:24 | API-05 | Started | - | mrd3 autobyteus-web/tests/e2e/llm-providers/model-routing-decisions-probe.mjs |
| 18:16:55 | API-05 | Completed | Fail | F-314-03 missing icons and F-314-04 Team duplicate reads before opening picker confirmed sw2; Org single snapshot per client. |
| 18:17:27 | API-05 | Completed | Inspect | mrd3 |
| 18:17:31 | ul9 | Started | - | autobyteus-server-ts/tests/e2e/run-events/usage-limit-switch-built-server.e2e.test.ts RUN_USAGE_LIMIT_SWITCH_E2E=1 -t UL-(33/19)  |
| 18:17:42 | API-05 | Completed | Fail | mrd3 no about:blank error; MRD-07 caught missing minus-circle-solid. API-05-decisions.log |
| 18:18:11 | ul9 | Completed | Inspect |       Tests  1 failed / 1 passed / 36 skipped (38) |
| 18:18:20 | API-03 | Investigated | Fixture | ul9: combined consecutive runtime requests after refused turn; scripted model selected previous closed ID. Parse latest in test fixture. No change to production or acceptance. |
| 18:18:21 | ul10 | Started | - | autobyteus-server-ts/tests/e2e/run-events/usage-limit-switch-built-server.e2e.test.ts RUN_USAGE_LIMIT_SWITCH_E2E=1 RUN_ROUTING_WINDOW_E2E=1 -t UL-(33/19)  |
| 18:40:58 | ul10 | Interrupted | Unverified | Mac restarted; scratch receipts removed, no test process survived. No pass claimed. UL-33 independently passed three times. AC-029 rerun needed. |
| 18:41:49 | API-REV-003 | Completed | Fail | F-314-03/04; scoped catalog + browser syntax pass, packaging Pending D-26 |
| 18:51:16 | API-06 | Started | - | CRR-006 icons and buildIconBundle |
| 18:51:20 | API-06 | Completed | Pass | icon check + unit |
| 18:51:20 | API-05 | Started | - | fresh production phone build |
| 18:51:49 | API-05 | Completed | Pass | production phone build |
| 18:51:49 | API-05 | Started | - | sw3 autobyteus-web/tests/e2e/agent-runs/turn-failure-desktop-probe.mjs --settings=proposal |
| 18:52:32 | API-05 | Completed | Pass | sw3 |
| 18:52:32 | API-05 | Started | - | mrd4 autobyteus-web/tests/e2e/llm-providers/model-routing-decisions-probe.mjs |
| 18:54:26 | API-05 | Completed | Pass | mrd4 |
| 18:54:32 | ul11 | Started | - | tests/e2e/run-events/usage-limit-switch-built-server.e2e.test.ts RUN_USAGE_LIMIT_SWITCH_E2E=1 RUN_ROUTING_WINDOW_E2E=1 -t UL-(33/19)  |
| 18:56:01 | API-REV-004 | Pausing | - | Founder via implementation engineer: no more tests until IR-004 reviewed. Stopped the runner before queued cases. Let current UL-19 finish cleanup. |
| 19:04:16 | ul11 | Completed | Mixed | Invalidated mixed artifacts during IR-004. CRR-007 received; resume on fresh build. |
| 19:04:16 | API-06 | Started | - | CRR-007 contracts, Studio, icons, new mobile |
| 19:05:13 | API-06 | Completed | Pass | IR-004 fresh rebuild |
| 19:05:18 | API-05 | Started | - | sw5 autobyteus-web/tests/e2e/agent-runs/turn-failure-desktop-probe.mjs --settings=proposal |
| 19:05:57 | API-05 | Completed | Pass | sw5 |
| 19:05:57 | API-05 | Started | - | mrd5 autobyteus-web/tests/e2e/llm-providers/model-routing-decisions-probe.mjs |
| 19:07:49 | API-05 | Completed | Pass | mrd5 |
| 19:07:49 | ul13 | Started | - | tests/e2e/run-events/usage-limit-switch-built-server.e2e.test.ts RUN_USAGE_LIMIT_SWITCH_E2E=1 RUN_ROUTING_WINDOW_E2E=1 -t UL-(17/21/33/19)  |
| 19:10:31 | ul13 | Completed | Pass |       Tests  4 passed / 34 skipped (38) |
| 19:10:35 | API-05 | Started | - | settle1 autobyteus-web/tests/e2e/agent-runs/turn-failure-desktop-probe.mjs --settings=settle |
| 19:12:04 | API-05 | Completed | Inspect | settle1 |
| 19:12:10 | API-05 | Investigated | Fixture | settle1 waited for info-level sentinel with WARN server logging; move proof to child stderr. No timer verdict. |
| 19:12:10 | API-05 | Started | - | settle2 autobyteus-web/tests/e2e/agent-runs/turn-failure-desktop-probe.mjs --settings=settle |
| 19:13:41 | API-05 | Completed | Pass | settle2 |
| 19:13:45 | API-06 | Started | - | D-26 clean clone after SR-017 |
| 19:15:26 | API-06 | Completed | Pass | D-26 clean install and both metadata guards |
| 19:15:26 | API-06 | Started | - | D-26 unsigned arm64 load 7.01 |
| 19:22:09 | API-06 | Completed | Pass | arm64 packaged and verified, unsigned |
| 19:22:15 | ul14 | Started | - | tests/e2e/run-events/usage-limit-switch-built-server.e2e.test.ts RUN_USAGE_LIMIT_SWITCH_E2E=1 -t UL-(18[A-C]/22/28/29)  |
| 19:24:53 | ul14 | Completed | Pass |       Tests  9 passed / 29 skipped (38) |
| 19:24:53 | mr6 | Started | - | tests/e2e/model-routing/model-routing-delegation.e2e.test.ts -t MR-0[239]  |
| 19:26:36 | mr6 | Completed | Pass |       Tests  3 passed / 7 skipped (10) |
| 19:26:36 | rc3 | Started | - | tests/e2e/remote-collaboration/remote-delegation-two-server.e2e.test.ts -t RC-(03/40/41/771B)  |
| 19:28:18 | rc3 | Completed | Pass |       Tests  4 passed / 66 skipped (70) |
| 19:28:18 | API-05 | Started | - | crew1 autobyteus-web/tests/e2e/agent-runs/turn-failure-desktop-probe.mjs --settings=crew |
| 19:28:53 | API-05 | Completed | Pass | crew1 |
| 19:28:53 | API-05 | Started | - | ms1 autobyteus-web/tests/e2e/phone/mobile-shell-probe.mjs --cases=MSP-771-1 |
| 19:30:08 | API-05 | Completed | Pass | ms1 |
| 19:30:17 | API-06 | Started | - | Demo --build on 68e3808e98 clone (after unsigned packaging) |
| 19:30:50 | API-06 | Completed | Pass | DemoWeb identical |
| 19:30:50 | API-06 | Started | - | server typecheck with SR-017 UL changes |
| 19:31:45 | API-06 | Completed | Pass | server types |
| 19:31:49 | ul15 | Started | - | tests/e2e/run-events/usage-limit-switch-built-server.e2e.test.ts RUN_USAGE_LIMIT_SWITCH_E2E=1 RUN_ROUTING_WINDOW_E2E=1 -t UL-(25/26)  |
| 19:34:57 | ul15 | Checkpoint | Running | Single Vitest worker and built node active; pair held under ten-minute setting. JSON receipt written at afterAll. |
| 19:38:44 | ul15 | Checkpoint | Running | Wall-clock suite still in flight, no verdict until full test receipt. |
| 19:41:11 | ul15 | Completed | Pass |       Tests  2 passed / 36 skipped (38) |
| 19:41:52 | API-REV-004 | Completed | Pass | 97.6%, D-26 complete, D-25 conditional Not Tested; request proportional review. |
