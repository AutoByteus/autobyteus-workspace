# API/E2E execution coverage — autobyteus-882
Round 1, Medium / Low, direct. Darwin arm64 Node 22.23.1 pnpm 10.28.2, root of assigned worktree unless receipt indicates otherwise. Temporary HOME/TMPDIR and env -i, no opt-in gates. Evidence under evidence/; headers give commands and commits.
SR-003/004, IR-002 c647ce605e on d206c7f151; durable E2E e838c652e2 + e256b0f2db + 3487477c00. IR-002 addendum 869afe7f98 is docs only (SR-005). Earlier API-01 was superseded and API-03a cancelled on request, no credit. Raw local logs /tmp/api882/<ID suffix>.

## Cases
|ID|AC / surface|Steps|Result|Evidence and look for|Notes|
|---|---|---|---|---|---|
|API-01b|001–014|IR-002 Checks Run, see listed commands|Pass|IMP-14 red; 15/16/17/19/27 181 tests total; 18/20/21 guards, keyboard Chrome and fake; 22/24/25/26 gates|IR-002 supersedes 01; IMP-23 corrected by 26/27|
|API-02|project guards and other tests|Catalog, ticket cycles, script and core tests, server and web others, pnpm test:conversation-order --maxWorkers=1|Pass|API-02-project.txt 3660 mapped; no new reciprocal pair; 116 scripts, 4 core, 117 server, 18 web, 85 conversation-order passed|Selected other checks; NAS-80 and native-input-history stale on base, excluded, not passed. Unrelated Vue and empty synthetic manifest warnings.|
|API-03|001–005,007–008,011–014|03b dedicated GraphQL test; 03c/d pack Brief Studio, sign-in, availability, running agents, notifications and shared helper users (see receipt)|Pass|API-03-http.txt 15 + 54 passed including AR-882|AR-882 own update, optional failure, retry and busy refusals; fake sources installed, no vendor network|
|API-04|001–014 build|pnpm -C autobyteus-server-ts build and typecheck; bash autobyteus-ios/scripts/prepare-demo-web.sh --build|Pass|API-04-build.txt bootstrap smoke, all 283 operations, typecheck PASS|Current server + shared packages and mobile demo; baseline checked after durable additions|
|API-05|001,009–012|node autobyteus-web/tests/e2e/runtime-management/agent-runtimes-settings-probe.mjs --skip-server-build --output-dir=/tmp/api882/browser-verified|Pass|API-05-browser.txt ARP-11/12 and 882, 2 mutations, 572 responses. API-05-*.png screenshots 05c, 3487477c00, 2026-12-20|05a scanner, 05b evidence naming fixed; 05c 12 passed. ARP-08 Linux headless only N/A. Zero browser errors or secret hits.|
|API-06|001,003,012|Clean vendor installers as upstream probe, check via HTTP on base and candidate; candidate switch once after verifying SIGNED_OUT|Pass|API-06-real.txt 1.0.116 base schema; stable offer; FAILED with vendor error + recheck unchanged; 2.0.25 null channel/offer|All three processes stopped and disposable installations removed; signed-out only|
|API-07|001–014 generated GraphQL|Clean clone; hygiene/license; pnpm install --frozen-lockfile; release-desktop.yml unsigned arm64 build, Prisma, terminal probes|Pass|API-07-fresh.txt typecheck PASS, DMG and ZIP, Prisma engines/client and ok: node-pty spawn probe|Frozen clean install, macOS ARM64 only; CI signing and other platforms not tested, no publication.|

## Acceptance-Criteria Proof
Numbers in IMP/API columns refer to receipts in evidence/. IMP-15/16 are the executed suite counts; the matching test names are in the strategy, service, automation, installer and Manager suites in IR-002. AR-882 at e838c652e2 exercises a real check, Query and Mutation over HTTP, not direct resolver calls.

|AC|Cases|Direct observation|
|---|---|---|
|001|01b,03,05,06|API-06-real: base schema exposes only state/latestVersion; identical signed-out 1.0.116 now stable, with unified 2.0.25 separately. API-05 local status, note and one Switch; IMP-20 wide no command/link.|
|002|01b,03|IMP-20 distinct Update; AR-882 alpha latest 1.0.63 alongside 2.0.25, cli-calls contains exactly grok update, resulting 1.0.63 still offers unified.|
|003|01b,03,06|API-06-real head-unified 2.0.25 UP_TO_DATE, no channel/offer; AR-882 unnamed asserts zero unified requests.|
|004|01b,03|IMP-15 strategy timeout/error; AR-882 stub 503 and malformed 200 preserve stable status/latest, no extra offer.|
|005|01b,03|AR-882 bad own latest clears all fields, CHECK_FAILED and no optional GET; next good check restores offer.|
|006|01b|IMP-15 strategy matrix compares with own newest, not installed. Equal/older, unrecognized or missing channel no offer; QR-001 URL and GET only on eligible channels.|
|007|01b,03|IMP-15 automation and service tests: stored row keeps offer but background inputs are own latest only. Notifications and rollback unchanged.|
|008|01b,03,05|AR-04/14 non-Grok rows assert null channel/offer. IMP-15 node installer and IMP-27 typed notification fixture; ARP-04/05 ordinary Codex/Claude outcomes.|
|009|01b,05|ARP-11/12 remote Node command names that install; English and Chinese instructions, no Switch. IMP-20 selectable text.|
|010|01b,05|IMP-18 localization guards and IMP-20 Chinese keyboard progress, failure, retry and success; ARP-12 Chinese stable status and remote instruction with same command.|
|011|01b,03,05|ARP-882 retry shows Switching…, command and step then 1.0.116 → 2.0.25; one request per click. AR-882 process log checks exact argv and success after refresh without offer.|
|012|01b,03,05,06|API-06-real genuine signed-out error and unchanged version after re-read. ARP-882 shows error, restored button and retry. IMP-15 also covers exit 0 without version increase.|
|013|01b,03|AR-882 concurrent switch and Update rejected BUSY; no offer rejected after success. IMP-15 guards before any process starts including running agents; IMP-20 blocked key and count.|
|014|01b,03|IMP-15 automatic updates enabled never switch, IMP-27 notification actions. AR-882 process log zero switch calls before explicit action.|

## Broader Validation Decision — Required
Unit, HTTP and component evidence alone leaves uncertainty about real signed-out behavior and rechecking after a vendor process exits, real remote/local binding, rendered progress and packaging. Run API-05/06/07. The browser probe launches both built nodes on loopback with ephemeral launch credentials, isolated Chrome, working Nuxt, actual GraphQL and fixture processes; readiness via health responses and UI selectors. Remote cases bind another node context. User-equivalent rendering rather than a live installed Electron: no IPC, shell or installer change; the packaged runtime has separate checks. No mobile route mounts the manager. Small widths, message catalogs and the demo are covered, not a native phone run.

## Scope, dependencies and test changes
No persisted data transition, legacy branch or compatibility path; field addition and operation state are in memory. Confirmed no new infoUrl/link contract. No access to a running user app, account, live model, private traces, signing, release or deployment. Test-run provider/CLI responses are synthetic except API-06 which used the vendor's public installers, version and check calls, and one real signed-out refusal. Only the scripted CLI can simulate authorized success, a held progress state and deterministic source outages. Real success and paid usage outside scope (FU-002); supplying 2.x in node-managed installs is FU-001.
- e838c652e2: autobyteus-server-ts/tests/e2e/helpers/agent-runtimes-e2e-harness.ts (selection, type, mutation), tests/e2e/runtime/runtime-management/agent-runtimes-graphql.e2e.test.ts (AR-882, nullable assertions), tests/fixtures/agent-runtimes-fake-cli.mjs (own Update).
- e838c652e2, e256b0f2db and 3487477c00: autobyteus-web/tests/e2e/runtime-management/agent-runtimes-settings-probe.mjs (remote, local, regular file scan). No coverage deleted.

## Validation confidence scorecard
Repository column scores focused suites and scripted HTTP before counting the full browser, isolated vendor and packaging runs. Final adds API-05/06/07. Equal-weight means, rounded. Scope is SR-003/004; a live account and real signed-in switch are not claimed.

|Category|Repository|Final|Evidence, limits and further check|
|---|---:|---:|---|
|Requirements/acceptance|90%|98%|01b,03 backed all branches, but lacked required vendor proof. 05/06 show real before/after, refusal and rendered recovery. Future vendor releases could alter output.|
|Changed boundaries|96%|99%|03 real HTTP, CLI subprocess and schema. 05 connects generated client and polls; 06 confirms unmodified binaries. More OS coverage could catch platform differences.|
|Integration realism|88%|96%|03 scripted sources; 05 real nodes and UI; 06 vendor endpoint and actual signed-out CLI. Only authorized vendor success could replace the success fixture.|
|Environment, identity, fixtures|90%|96%|Disposable local and remote nodes; 06 real signed-out only, 07 cold unsigned macOS ARM64. No Linux headless sign-in or signed release claim.|
|Failure, edge and recovery|96%|98%|01b optional timeout simulated; 03 503, malformed, own failure, busy, refusal and retry; 06 vendor refusal, 05 recheck. Actual vendor outage not induced.|
|User surface|90%|97%|01b component and keyboard; 05 real Nuxt two nodes, both locales. A separate packaged desktop session could confirm shell integration but no changed shell behavior.|
|Durable coverage|98%|98%|01b+03+05 cover ordinary Update versus explicit Switch and the resulting refresh. Live vendor probe intentionally temporary because public versions drift and scripted runs stay offline.|
|Mean|93%|97%|All criteria directly covered.|

## Cleanup, controls and latest authoritative result
All owned probe backends, browsers and temporary real installs stopped or removed. Removed the scratch base and unsigned build clone. Moved untracked SDK and Brief Studio build products out of the ticket checkout. Local raw receipts in /tmp/api882; no private data in committed evidence. API-04-load.txt records the prior hold and later start conditions. No exception to load limits. Scope excludes two unchanged, previously reported failing checks: node-access-boundaries.test.ts (NAS-80, 880 F-003) and native-input-history (deleted imports, 880 F-005). API-02-project.txt shows why. No claim of whole-repository green.

**Pass, 97% for AC-001…014.** Medium / Low, test review Not Required — direct low-risk route. No outstanding ticket validation failure. API-05c replaces 05a/b; 06c replaces initial setup. API-07 at e256b0f2db is reusable: only one browser evidence key changed later; no imports, product or build changes.

**Pending for Delivery, not scored:** SR-005 / UC-012 / REQ-008 / DEC-008. AC-015 one new beta after validation, merge to personal and release checks. AC-016 verify the downloaded published macOS beta on isolated Grok 1.x in a throwaway home and data directory: stable current status, unified note and Switch. If unsafe to start, document why and show released-code evidence. Local unsigned packaging is not this verification. No stable release, deployment, account access, live data change or paid call.

---

# Part two · API-REV-002 · controlling validation for agent runs
Medium / High · SR-010–013, ARCH-REV-003, IR-003/004, CRR-003. Base d82f742a4e, source 9188a65dad; reviewed a7fd98742f, decision ad61bad6bb. Darwin arm64, Node 22.23.1, pnpm 10.28.2, worktree root unless noted; extracts under evidence/grok-2-agent-runs/; raw logs /private/tmp/882g2api/<suffix>. Prior Cases and scores apply only to the Switch package.

## Cases
|ID|AC / surface|Steps|Result|Evidence and look for|Notes|
|---|---|---|---|---|---|
|API-08|028|Before production changes run both real lines|Pass|../API-08-base.txt 1.0.116 pass, 2.0.25 ACP_MCP_SERVER_NOT_READY|Required red|
|API-09|isolation|Invented variable presence|Pass|../API-09-isolation.txt four refusals|P-1|
|API-10|017–025,027,029–031|implementation-handoff Checks Run commands|Pass|IMP-28/29/34,45 sessions and failures; 33/38/39/41 views incl. Chrome; 40 smoke unit; 42 scripted reads; 46 types|IR-004 controls overlapping results; IMP-31/32/44 corrected, no credit to failed cases|
|API-12|017–024,026,031|From server directory run header command; filtered iterations b–f, see receipt|Fail|API-12-versions.txt SIGNALS, GROK_TEST_CLEANUP, Missing turn end; 12f 7 passed 1 failed|12e and 12f 2.x follow-up never ends, normal stop stalls. APIF-001. Earlier iterations superseded per investigation. Rerun full suite after correction.|
|API-15|025, U-4, U-6|15a available agent runtimes; IMP-28 strategy. Delivery instructions in receipt|Next Round|API-15-limits.txt 25 passed incl. Grok 2.x does not invent limits|SR-014 replaces previous DEC-016. Fallback passed; plan NOT VERIFIED. Authorized turn not spent.|
|API-11|server|11a build and 11b typecheck|Pass|API-11-build.txt bootstrap smoke passed, 0 prod, 845 baseline unchanged|No fresh clone or release proof this round; rerun clean build on fixed candidate.|
|API-13|022,027|13b recorded 1.x turns Grok starts itself|Next Round|API-13-replay.txt 4 passed; IMP-29/34/45 unit DeepSeek|Targeted 13b four background replay controls pass, seven filtered; full replay, MCP, changed integrations and DeepSeek E2E await fix.|
|API-14|029|14a pnpm check:test-catalog|Pass|API-13-replay.txt 3661 test files / 65 groups OK; IMP-42 fake new/load/resume|Global rule 736c2e7357, catalog 147dd443f1. Final project guards after fix.|

## Preliminary classification — APIF-001, Fail (AC-022, UC-018)

Grok 2.0.25 starts its follow-up after the background command, answers and reports usage. Studio **never ends that turn** in the observed 40 s. Even terminateAgentRun stalls. 1.0.116 completes it in under 5 s. This blocks merge. No release.

Reproduce from autobyteus-server-ts after prepare:source. Use a fresh temporary directory for HOME and TMPDIR under env -i, Node and system tools only. Follow grok-build-real-versions.e2e.test.ts header with -t 'background command' or run the entire file. No signed-in check needed. The model scripts Shell / run_terminal_command with block_until_ms 0, sleep 3; echo finished, then STARTED and FINISHED. Expected two distinct turn starts with matching ends and 360 total tokens. Evidence: API-12-versions.txt, 12e and 12f. Only test-generated events, no user data.

- 12e: three agent requests, ACP 240 + 120 with end_turn twice. WebSocket after the first TURN_COMPLETED has a second TURN_STARTED, content and TOKEN_USAGE_UPDATED but no second TURN_COMPLETED. 12f repeats it; terminateAgentRun still pending after another 6 s. Only then did bounded fixture cleanup stop its own process.
- 12f SIGNALS: 1.x matches running and completed prompt IDs twice. 2.x input matches, but the follow-up queue runningPromptId is remote-turn-<uuid> and the turn_completed prompt_id is task-completed-call_20#<same uuid>. Also no runningText on the 2.x queue. Check the user-facing notice, not just the end. GraphQL still reports 360, 0 usage reports, null latest prompt. The model does not manufacture these ACP events or the identifiers.
- Suspect a product defect in translating Grok prompt identity into shared session signals. grok-build-prompt-signals.ts passes the differing identifiers through; acp-agent-session.ts onPromptCompleted requires equality to finish a provider turn. Replayed 1.x controls pass (13b). Recommend Implementation Engineer after independent failure-origin review. Do not waive identity checks or close unrelated turns. Recheck Stop, a next input, history, notice, matching and nonmatching events, and the final total.

## Acceptance-Criteria Proof (part two)
Individual positive results below are scoped observations from filtered runs b–f, not a pass of the complete pair. API-12-versions.txt lists counts, test titles and commands in 1.x then 2.x order. 12b–d also show fixture failures superseded as recorded in investigation; a skipped case has no credit.

|AC|Case|Observed proof / gap|
|---|---|---|
|017|12a/f|Pass locally. GROK_AGENT twice, Peer returned through list_available_agents, instructions once, reply. CR-001's original readiness failure is closed by the real CLI results, not a claim that the package passes. Signed-in acceptance U-6 Next Round.|
|018|12e|Pass both real coordinators, commands on Team stream, get_handoff_rules succeeds and reply arrives on member stream.|
|019|12d/e|Pass same-line history, instructions, definition change and next-message reopen; blocked read forces failure, retry gets new tool and peer. Missing conversations renew on same run with different session ID.|
|020|12b|Pass cross-version restore: earlier question retained, marker once, prompt size cleared.|
|021|12d/e|Pass. Late read and reopen with retry; actual offline tool path. GROK_TIMEOUT 15493/16377 ms from start, 15 s deadline. GROK_EXIT start 16/13 ms, wait 121/79 ms after process stop, message Grok Build stopped unexpectedly. No surviving processes under the suite root after each failure. CR-002 confirmed for both lines.|
|022|12d/e/f,13b|FAIL APIF-001. Team, MCP, approved write/edit, denied shell, shell output, interrupted command, skills and disabled tools pass; 1.x follow-up ends; 2.x does not.|
|023|12e|Pass real 2.x /compact success and interrupted, paired compacting→compacted or failed, continued on same run.|
|024|12b/d/e/f,10|Local counts correct. Tool 240, stopped 120, restore 240, zero no revision, SIGNALS background total 360 once, report count 3 vs 0; after 1→2 historical count 1 but no prompt size. IMP-33/39/41 and unaffected 32 assertions cover Meter and Settings. Recheck after turn-end fix; U-4 still open.|
|025|15a|NOT VERIFIED. Non-plan/API key/not reported and unknown/incomplete/could not be read pass. New plan parser, scale and signed-in evidence Next Round under SR-014, not waived.|
|026|12d|Pass both real CLIs, local node relay enabled at route selection, real Studio credential proxy, fixture vault bearer verified on upstream model request, no login-token claim.|
|027|10,13|Not proven in full. 1.x follow-up replays green; IMP-29/34/45 unit evidence. Broader integrations next round.|
|028|08|Pass. Baseline 1.x works and 2.x fails at readiness as reported.|
|029|14|Pass rule and catalog discovery, IMP-42 artificial list reads, IMP-40 smoke guards.|
|030|Delivery|Not Tested here. Signed-in release smoke and full version rows required before tagging. AC-015/016 and release hold remain with Delivery.|
|031|12d/e/f|Pass both lines: medium on 4.5 on create and restore, low explicitly selected, changed to 4.7 with old effort offered and not offered, obsolete effort reset high, plain no effort, unknown model refused with Grok text.|

## Confidence and broader validation
Required: a valid 1.x replay and scripted ACP are insufficient to establish the actual vendor's queue traffic. The real-CLI diagnostic changed the outcome. Browser evidence for rendering is reused from IMP-39. No desktop shell behavior changed. No fresh package proof on this failed revision.

|Category|Repository|After broader checks|Reason / improvement|
|---|---:|---:|---|
|AC proof|70%|76%|One direct failure plus open plan, regressions and authorized turn|
|Directness|80%|96%|Real Studio through HTTP, WS, ACP, MCP and GraphQL; add plan|
|Integration realism|79%|93%|Real processes, local model and relay upstream; signed-in service outstanding|
|Environment|80%|93%|Separate homes, fresh latest installs; no signed-in test yet|
|Recovery|60%|67%|Readiness and reopen verified but follow-up and termination stuck|
|User surface|88%|91%|Real streams, component checks and Chrome; verify background notice|
|Durable coverage|80%|86%|Failing regression retained; need full-file green run and release proof|
|Arithmetic mean|77%|86%|Rounded. Below gate.|

## Scope and next round
Durable changes: TESTING.md (736c2e7357); TEST-CATALOG.md, server tests/e2e/runtime/grok-runtime/grok-build-real-versions.e2e.test.ts, tests/support/grok-local-model.ts, tests/unit/available-agent-runtimes/available-agent-runtimes-service.test.ts and tests/e2e/runtime/grok-runtime/grok-build-live-runtime.e2e.test.ts (147dd443f1). 2f6c19744b limits the latter to the requested AutoByteus tool in the new separately gated case, after typecheck 11b. Rerun types. No deletion. No migration or legacy shim; old rows and conversations consumed through normal readers. Emergency diagnostics removed. Studio closed; no Grok processes remained. No founder installs, data, credentials or signed-in calls used. Generated SDK outputs moved out, raw logs and temporary tooling in /private/tmp/882g2api.

Next Round after APIF-001 and the SR-014 parser: run affected controls first, then full unfiltered real versions file, full Grok replay, ACP/MCP/DeepSeek scripted and standalone, delegated and switch cases, settings and others, web guards, typechecks, ticket module cycles, clean-clone gates and applicable unsigned build. Reuse unchanged evidence. No live CLI substitution. One approved signed-in attempt remains unspent; use the amended DEC-016 pre/post limit checks with plan-quota safeguard, isolate application data, no inherited keys, no account values in logs. Failure returns to Solution Designer. API-15-limits.txt names the dedicated check for Delivery to require in RELEASE.md before tagging; current smoke's skill-link row alone is insufficient.

**Authoritative result: Fail 86%, API-REV-002, APIF-001. Request focused failure-origin review, not test-code approval.**

## Interim evidence after API-REV-002 · AC-025 only
CRR-005 reviewed IR-005 (4dcbd1db93). This checkpoint is not a new whole-package result. CR-004 / APIF-001 still blocks the package. No live check or real plan values. Case API-15b will be reused on the next handoff if inputs are unchanged.

|ID|AC / surface|Steps|Result|Evidence and look for|Notes|
|---|---|---|---|---|---|
|API-15b|025 scripted subset only|prepare:source; env -i, scripted Studio GraphQL AAR-01 and AAR-882, HTTP stubs|Pass|API-15b-graphql.txt: 2 passed, 5 filtered. IMP-49: 51 passed. Tests f3b87475f0.|Synthetic weekly read, 99.5% rounds to zero without blocking, 100% blocks despite on-demand funds, then partial and API-key reads clear the block and show no number. Use plain grok usage after authorized turn; U-3 still open.|

Durable changes under autobyteus-server-ts/tests: e2e/runtime/runtime-management/available-agent-runtimes-graphql.e2e.test.ts and fixtures/agent-runtimes-fake-cli.mjs. AAR-01 still covers the unmodified default 1.x billing response; AAR-882 opts into a 2.x answer, checks the returned model and verifies no plan identity or spending detail reaches the row. Recheck types with the next candidate. Preserve the authorized signed-in turn for the reviewed fix; follow SR-014 DEC-016 and ARCH-REV-004's plain-text comparison rule, not JSON or page display. AC-025 overall is not yet verified.
