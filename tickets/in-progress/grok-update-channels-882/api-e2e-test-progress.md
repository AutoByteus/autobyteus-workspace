# API/E2E test progress
|UTC 2026-12-20|Case|Event|Result|Note|
|---|---|---|---|---|
|05:20:23|API-01|Started||Confirm IR-001 results|
|05:20:34|API-01|Completed|Pass|3f675ad8ea server, 552ad1183f web, d84bb0d968 checks; no product delta|
|05:20:34|API-03|Started||Durable scripted HTTP and browser cases|
|05:23:17|API-04|Started||Assess build and typecheck capacity per TESTING.md|
|05:23:17|API-04|Checkpoint||Above limit since IMP-10; request decision while narrowing cases|
|05:23:56|API-03|Checkpoint||Restored copies of IR-001 SDK builds; running focused GraphQL AR-882|
|05:24:50|API-03|Checkpoint||Paused by Solution Designer for SR-003. Terminated focused vitest process group 84618 during startup; exit 143; no outcome.|
|05:24:50|API-04|Checkpoint||No substitute evidence accepted. All heavy checks held for SR-003 and load ≤20.|
|05:39:57|API-04|Checkpoint||Resumed on IR-002 c647ce605e; 9.40 load, no other heavy run. Start current server build.|
|05:40:35|API-01b|Started||Compare IR-002 evidence|
|05:40:35|API-01b|Completed|Pass|IR-002 supersedes 01; IMP-23 corrected by 26/27|
|05:40:35|API-04|Checkpoint|Pass|Current server built; sanitized bootstrap passed. Start demo.|
|05:41:17|API-04|Checkpoint|Pass|Demo 283 operations; await typecheck after HTTP test changes|
|05:41:17|API-03|Checkpoint||Run scripted HTTP suite after adding channel and switch case|
|05:41:52|API-05|Started||Extend real Nuxt two-node journey, localized remote note and local refusal/retry|
|05:41:58|API-03|Checkpoint|Pass|15 HTTP tests including explicit switch, refusal and ordinary Update|
|05:41:58|API-05|Checkpoint||Run against 04a and local Nuxt|
|05:42:27|API-06|Started||Prepare base and current disposable servers, signed-out CLI installs only|
|05:43:07|API-02|Started||Catalog, cycles, others and project checks|
|05:43:55|API-02|Checkpoint|Pass|Catalog, ticket cycles, 116 script and 4 core tests passed|
|05:44:09|API-06|Checkpoint||Base from git archive d206c7f151 server + web package.json; unchanged installed dependencies (symlink) and Prisma from 04a|
|05:44:33|API-05|Checkpoint||05a cases passed except ARP-10 opened special socket as a file, harness only. Fix traversal; repeat entire probe.|
|05:44:58|API-06|Checkpoint||06a base built, 06b base did not start: app.ts argv guard vs macOS /tmp symlink. Resolve /private/tmp, new homes.|
|05:45:27|API-06|Checkpoint|Pass|Signed out 1.0.116 base has no fields; current names stable and offers 2.0.25 unified.|
|05:45:56|API-06|Completed|Pass|All three processes stopped and disposable installations removed; signed-out only|
|05:45:56|API-07|Started||Fresh macOS ARM64 unsigned local release workflow|
|05:47:58|API-07|Checkpoint|Pass|Clone and frozen install passed, local unsigned ARM64 packaging now running|
|05:49:21|API-07|Checkpoint|Pass|ARM64 fresh typecheck: zero production errors, baseline 85 test errors unchanged, continuing packaging|
|05:53:33|API-05|Checkpoint||Repeat two-node probe on e256b0f2db|
|05:53:41|API-07|Completed|Pass|Frozen clean install, macOS ARM64 only; CI signing and other platforms not tested, no publication.|
|05:55:44|API-04|Checkpoint||Server test baseline after durable additions|
|05:56:04|API-05|Checkpoint||05b all actions passed; summary incorrectly counted captured result text as a verdict. Rename evidence key, rerun.|
|05:56:35|API-04|Completed|Pass|Current server + shared packages and mobile demo; baseline checked after durable additions|
|05:56:59|API-05|Checkpoint||05c all cases rerun after metadata only commit 3487477c00.|
|05:58:41|API-03|Checkpoint||Brief Studio for running agents. Reuse 04a and 04b server and frontend SDK builds.|
|05:58:55|API-05|Completed|Pass|05a scanner, 05b evidence naming fixed; 05c 12 passed. ARP-08 Linux headless only N/A. Zero browser errors or secret hits.|
|05:58:55|API-03|Checkpoint|Pass|Brief Studio packed, integration test prerequisites present. Run shared scripted regressions.|
|06:00:45|API-07|Checkpoint||SR-005 documentation-only; carry AC-015/016 to Delivery after merge. No change to pre-merge checks.|
|06:01:07|API-02|Checkpoint||Server and web others, conversation-order|
|06:01:18|API-03|Completed|Pass|AR-882 own update, optional failure, retry and busy refusals; fake sources installed, no vendor network|
|06:02:00|API-02|Checkpoint|Pass|117 server others passed; web regressions starting.|
|06:03:10|API-02|Checkpoint|Pass|18 web others passed. Conversation-order in progress.|
|06:05:14|API-02|Completed|Pass|Selected other checks; NAS-80 and native-input-history stale on base, excluded, not passed. Unrelated Vue and empty synthetic manifest warnings.|
|07:37:16|API-08|Started||Part two AC-028 baseline input for IR-003; e686876e43, no product changes.|
|07:46:08|API-08|Completed|Pass (expected red)|AC-028 confirmed on unchanged product: 1.0.116 passed, 2.0.25 ACP_MCP_SERVER_NOT_READY. API-08-base.txt at 5905e6adb4.|
|07:46:08|API-09|Started||CRR-001 P-1. Verify refusal before server/setup with invented variable presence only.|
|07:47:02|API-09|Completed|Pass|P-1: 4 invented inputs refused before global setup; added suite and model 0 targeted TS diagnostics; config-only supplemental diagnostic identical before and after. Catalog OK. API-09-isolation.txt.|

### Part two · formal validation (UTC 2026-12-20)
|Time|Case|Event|Result|Note|
|---|---|---|---|---|
|08:19:49|API-15|Started||Asked Solution Designer for evidence decision on AC-025; no signed-in permission|
|08:19:49|API-10|Started||IR-003 and IR-004 checks and scope|
|08:19:49|API-11|Started||Build current server, shared packages, prerequisites|
|08:19:49|API-12|Started||Recheck CR-001 with previously red real-version pair|
|08:24:26|API-10|Completed|Pass|IR-004 controls overlapping results; IMP-31/32/44 corrected, no credit to failed cases|
|08:24:26|API-12|Checkpoint|Pass|12a CR-001 reproduction turned green both lines. Expanding pair.|
|08:24:26|API-15|Checkpoint|Decision|DEC-016 accepted risk only. Prepare signed-in marker/total gate without running. No plan access.|
|08:31:02|API-13|Started||ACP, MCP, Grok and DeepSeek regression. Prepare exact documented dsh in disposable prefix.|
|08:32:11|API-14|Started||Global runtime offer gate and catalog mapping|
|08:36:18|API-12|Checkpoint|Fixture corrections|12d real restore and effort settings, relayed calls, failed reopen + retry passed on both. Missing sessions renew per autobyteus-599, not refused. Correct this test and Write contents. Check 2.x background wait and process disposal independently.|
|08:39:41|API-12|Checkpoint|Fail|12e only 2.x background end absent after 40 s. All 15 other selected tests green. Probe prompt IDs and totals, test teardown.|
|08:41:46|API-12|Completed|Fail|12e and 12f 2.x follow-up never ends, normal stop stalls. APIF-001. Earlier iterations superseded per investigation. Rerun full suite after correction.|
|08:42:05|API-15|Completed|Accepted Unverified Risk|DEC-016: no signed-in test; AC-025 plan NOT VERIFIED. Release marker prepared but not executed.|
|08:42:54|API-11|Completed|Pass|No fresh clone or release proof this round; rerun clean build on fixed candidate.|
|08:42:54|API-13|Checkpoint|Focused rerun|Compare AC-022 failure to recorded Grok background turns before reroute.|
|08:43:35|API-13|Completed|Next Round|Targeted 13b four background replay controls pass, seven filtered; full replay, MCP, changed integrations and DeepSeek E2E await fix.|
|08:43:35|API-14|Completed|Pass|Global rule 736c2e7357, catalog 147dd443f1. Final project guards after fix.|
|08:45:07|API-15|Superseded|Next Round|SR-014 updated DEC-016 after the check: plan evidence now required, one authorized signed-in attempt reserved until after rework.|
|08:57:38|API-15b|Started||AC-025 interim: scripted Grok through offline availableAgentRuntimes GraphQL; IMP-49 covers parser, strategy, service|
|08:58:46|API-15b|Checkpoint|Deferred|24.93 load >20. Check scripted ACP exchange first, no server.|
|08:59:59|API-15b|Completed|Pass|Synthetic weekly read, 99.5% rounds to zero without blocking, 100% blocks despite on-demand funds, then partial and API-key reads clear the block and show no number. Use plain grok usage after authorized turn; U-3 still open.|
