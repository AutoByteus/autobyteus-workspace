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

# Part two · API-REV-002 · superseded by API-REV-003 below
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

## API-REV-003 · rerun after CRR-006
Medium / High. Source a254021cdd, review 7dfb4c12db. SR-014–017, IR-005/006. Same environment and evidence folder as API-REV-002. Red APIF-001 first. See 15b for unchanged synthetic limit proof.
### Cases
|ID|AC / surface|Steps|Result|Evidence and look for|Notes|
|---|---|---|---|---|---|
|API-11|server|Root pnpm -C autobyteus-server-ts build in isolated env|Pass|API-11c-server.txt: Sanitized built-module/bootstrap smoke passed|11c prepares shared packages, generates Prisma and builds dist. Typecheck after E2E edits in API-14.|
|API-10|017–027,029,031|Reused implementation-handoff commands; unchanged IMP-33/38/39/40/41/42, IMP-49 limits strategy, IMP-56 and IMP-58 under IR-006|Pass|IMP-58-server.txt: 284 in 21 files, incl input order, joins, Stop, DeepSeek. IMP-39 renders. IMP-60-web-types.txt: 0 production errors|IR-006 supersedes overlapping controls. API-15b plan path unchanged. No schema or storage transition.|
|API-12|017–024,026,031|12g exact earlier failure union; 12h expansion; 12i no filter, both real CLIs, local model and relay, isolated Studio HTTP, WS, MCP and ACP|Pass|API-12g-retest.txt; API-12i-pair.txt: 41 passed, 0 pending, GROK_AGENT, GROK_TIMEOUT and GROK_EXIT on both versions|CR-001 closed on the full real pair. CR-002 and CR-004 / APIF-001 verified. 11 added command, Stop, goal and watch journeys. No unclosed turn or owned CLI at teardown.|
|API-14|024,027,029|13g server guards, 13g2 tracked imports, 13h Nuxt, 14b server types, 14c catalog, 14d ticket cycles, 14e/f localization|Pass|API-14-project.txt: 157 pass plus both tracked-import tests after tracking; Nuxt 55 pass; 845/274 baseline unchanged; 3664/65 catalog; 0 new pairs, target 160544bea6. IMP-60 web.|API-02c/d still valid, unchanged core and script test code; NAS-80 and native-input-history exclusions stand. Same server group 410→410, accept six edges as in IMP-62: two new same-folder or type-only and four previously reviewed, no new reverse edge. Integrated strict check still required.|
|API-13|019,022,024,027,031|13c/d replays, MCP, Studio, limits, usage; 13e built switches, routing and launches; 13f dsh 0.2.2-rc.1 real CLI, synthetic relay; 13i conversation-order|Pass|API-13cd-replay.txt: 4 focused, 64+2. API-13ef-controls.txt: 7+2, EX-01 tracked green, dsh 7. API-14-project.txt: 85/85.|13d2 corrects 13d setup and stale option trace; 13e2 and e3 supersede timing and observer failures in 13e. Filters select related cases only. 13i2 supersedes the sleep-corrupted 13i.|
|API-14|027,029|14g server type gate, h catalog, i ticket cycles|Pass|API-14-project.txt: PASS 0 production; catalog OK; no new pair|After EX-01 baseline fix only; no new runtime source or edge. Same IMP-62 disposition at 5a5f5f731b.|

### Repository confidence and broader decision
**Required.** Post-repository scores include the unfiltered local-model suite: acceptance 88%, directness 94%, integration 90%, identity/environment 86%, recovery 98%, user surface 96%, durable regression 97%. Mean 92.7%. The model fixture cannot show whether a signed-in service accepts instructions or prove the scale on a real plan. API-15 is the single authorized account check (DEC-013/016); check generous quota first and return to design on failure, never repeat. No reason to expose an account to browser automation: 13h, 13i2, IMP-39 and Studio GraphQL provide the display, stream and ledger checks. API-16 tests a clean unsigned build because scripts changed. No deployment, other platform, signing, installed-app mutation, CI, user data or release in this round.

|ID|AC / surface|Steps|Result|Evidence and look for|Notes|
|---|---|---|---|---|---|
|API-12j|030 offline subset|Read unfiltered 12i report and stdout with scripts/release_smoke.py parse_report, evaluate and grok_version_rows|Pass|API-12i-pair.txt: both exact real CLI rows parsed with correct versions and passed=True|12j2 uses python -I because a temporary local org.py shadowed copy.py optional import in 12j. Harness only; no release command.|
|API-16|fresh start|16a clone 5a5f5f731b; 16b guards, frozen install; 16c desktop job + bundled Prisma and Electron spawn; 16d server types|Pass|API-16-fresh.txt: both types PASS, zip/dmg, node-pty spawn probe, exit=0|No checkout builds before install; unsigned Personal job only. Signing, notarization, other OS/CPU and release pipeline not tested here.|
|API-15|017,024,025 / U-3,4,6|API-15c one attempt between plan probes (approval record incorrect, SR-018). Commands and sanitized output in receipt.|Fail|API-15c-signed.txt: exit 1, line 180. Plan readable, usage still zero, no on-demand change.|APIF-002 signed-in U-6 proof fails. U-4 and tool assertions not reached; no inference about their actual values. Limits only were authorized. U-3 not distinguished, compare after smoke before tag per DEC-016.|

### APIF-002 — signed-in instruction proof failed (UC-013/019/020, DEC-016)
**Fail.** Exact command and redacted predicates: [API-15c-signed.txt](evidence/grok-2-agent-runs/API-15c-signed.txt). The run completed but its collected text did not equal the instruction-only nonce (grok-build-live-runtime.e2e.test.ts:180). U-6 failed as asserted. The tool result and U-4 ledger comparison at lines 181–191 are **Not Proven**, not observed failures. The stand-in verifies instructions once on the wire, MCP and usage, not how the real service answers. This execution failure overrides a local green suite. No independent product attribution: the check demands only the marker and cannot distinguish extra words from a missing marker. No raw live reply retained. Review the oracle and projection; do not lower it, rerun or read sessions. Correction (SR-018): no turn was covered by the original approval. Return to Solution Designer per DEC-016. No merge or tag.

### Acceptance-Criteria Proof (part two, supersedes API-REV-002)
The controlling real-agent result is **API-12i**, not the earlier filtered attempts. Grok 1.0.116 and 2.0.25 installed in separate fresh homes, Studio on loopback, actual tool server and SQLite, invented provider key and local model. No fabricated CLI replies in 12. Reports are positive for executed scopes only.

|AC|Cases|Direct result and where to look|
|---|---|---|
|017|12i|Pass. GROK_AGENT twice. First request offers the MCP tool and has one instructions marker; absent peer appears in second request after list_available_agents; WS reply. This full real pair closes CR-001.|
|018|12i|Pass. Both Team coordinators call get_handoff_rules with commands on the Team connection and results on the member stream.|
|019|12i,13d2|Pass. Same-line stop/restore, history and instructions. On definition edit the refused reopen makes no model call; old read does not count. Retry receives the newly added tool and finds the peer. Missing conversations get a new session on the same run.|
|020|12i last case|Pass. Real 1.x conversation read by 2.x; earlier user text retained, marker once, effort retained; new usage clears old prompt size.|
|021|12i|Pass. Late read succeeds. Offline tool route fails with correct text at 15s deadline (15,501 / 16,276 ms from launch). Killing each real CLI at initialize and during the wait reports Grok stopped in 16/121 and 15/93 ms respectively. GROK_EXIT and noAgent; no background service left. CR-002 closed.|
|022|12g,h,i; 13c,d; IMP-58|Pass. Both lines write/edit and return shell output under approval; denial preserves file. Stop interrupts a running tool. Command wake shows a note and ends. Messages waiting in a user turn and sent during Grok's turn both join at the provider turn and are answered or cancelled with it. Two joined messages before next goal step on 2.x; Stop both, continue later, and watch output then completion with separate notes. Per-turn IDs, no open turns on close. 1.x replay also checks persisted note, idle and actual hand-over gap. APIF-001 / CR-004 resolved.|
|023|12i|Pass. 2.x /compact starts and finishes, also interrupted with failed status; same run answers next input. FU-003 label outside scope.|
|024|12i,13d,h; IMP-33/39/41|Pass local accounting. GraphQL equals 120 per stand-in call (including cache), two-call tool turn 240, stopped shell 120, background 360. Stream breakdown for each joined prompt, also after Stop. Zero creates no revision. 2.x report count zero, latest prompt null; cross-version retains historical 1.x count only. Real Vue narrow and wide previews and store tests cover visible totals and hidden count/context.|
|025|15b,15c; IMP-49,56|Plan read verified on real 2.x. Recorded-answer units and scripted GraphQL confirm reset time, remaining percent, rounding and block at exhaustion plus clearing and fallback. U-3 scale **not proven** at zero. DEC-016 requires plain-text comparison after smoke before tag.|
|026|12i|Pass. Relay route selected in-process, real proxy to loopback upstream, synthetic vault bearer received; reply on both CLIs. No login-token claim.|
|027|10,13|Pass in scope. Full recorded Grok replay and compaction, both dsh files, shared MCP and controls. EX-01 stale Org test observer repaired separately after diagnostics; tracked rerun 13e3 green.|
|028|08|Pass. Unchanged baseline receipt: original 1.x pass and 2.x ACP_MCP_SERVER_NOT_READY before production edits.|
|029|14, IMP-42|Pass. TESTING.md Runtime offers and agent launches and TEST-CATALOG.md grok-runtime. Updated fakes read tools/list on new/load/resume. Catalog OK.|
|030|12j2, IMP-40, Delivery|Not Tested before merge. 27 smoke unit checks and exact real rows here do not replace the versioned release report, including signed-in run. No tag if absent or failing.|
|031|12i,13d2|Pass. Both versions use 4.5 medium on create/restore, low explicitly, reset after change or obsolete effort to 4.7 high, send no effort on plain, and reject unknown model with Grok text.|

### Changes and controls
- **Coverage paths:** Part two only, server paths relative to autobyteus-server-ts. 5905e6adb4, ca72345964, 147dd443f1, 2f6c19744b, 22f7e061bf: vitest.config.ts (guard before env stripping), tests/support/grok-local-model.ts, tests/e2e/runtime/grok-runtime/grok-build-real-versions.e2e.test.ts, grok-build-live-runtime.e2e.test.ts and grok-build-runtime-replay.e2e.test.ts in that directory, tests/e2e/helpers/grok-{fake-cli,provider-turns}.ts. Stand-in controls the HTTP model, not the agents or Studio. Barriers require the joined prompt before wake completion. Synthetic waits in the real CLI cases use held model responses; missed timing is an assertion failure, not a skip. The unfiltered run also checks for active turns at ACP close. Existing paid cases were updated, not selected.
- Tests for unknown answers in tests/unit/available-agent-runtimes/available-agent-runtimes-service.test.ts; f3b87475f0 tests/fixtures/agent-runtimes-fake-cli.mjs and tests/e2e/runtime/runtime-management/available-agent-runtimes-graphql.e2e.test.ts (API-15b). TESTING.md and TEST-CATALOG.md as in 14. No API/E2E production changes or deleted tests.
- 13d contained two failures. Build the missing frontend SDK before packing Brief Studio (13a2). The scripted reopen trace didn't allow the model/effort selections required by AC-031. 22f7e061bf tests/e2e/runtime/mcp-and-tool-lists/tool-list-reopen-failure.e2e.test.ts now requires both before a prompt. 13d2 green. 13e RS-07's CLI exited **during** setup, not after. e3c241d30f tests/e2e/runtime/runtime-switch/runtime-switch-native-built-server.e2e.test.ts answers both selections then exits. The unchanged post-commit failure, retry and cleanup pass (13e2). EX-01 observed the first AGY turn on the wrong connection (688 C-6). Member-stream diagnostic 13e2 proved cause. TESTING.md rule 9 baseline fix 5a5f5f731b updates only the observer in tests/e2e/runtime/runtime-switch/runtime-switch-members-extended-built-server.e2e.test.ts.
- 13i: four OS sleep intervals intersected four 120 s timeouts. Durations match the sleep windows; outstanding view loops then shared the next Pinia (compaction-card.integration.test.ts:138–140). No test or timeout changed. 13i2 repeats the whole gate without interruption. No cause inferred from a green rerun alone.
- No migration, backfill, conversion or duplicate history writer. Current readers consume the 1.x conversation and token records across the version change. Both supported agent lines are active product requirements (DEC-017), not a legacy compatibility shim. No new UI workflow or shell interaction; token projections use the existing cards. IMP-39 renders real Vue against synthetic data, not a live-account screenshot.

### Final confidence and next action
|Category|After broader execution|Reason|
|---|---:|---|
|AC proof|50%|Required signed-in evidence failed. AC-017 and 024 pass the local matrix, **not** the signed-in supplement.|
|Changed boundary|91%|Real process through the server and live turn, but no signed-in tool/result corroboration.|
|Integration realism|91%|Actual service reached, exact reason for mismatched text unknown. Relay upstream local by design.|
|Environment|96%|Disposable installs, package and one real plan read around a single attempt. U-3 pending before tag.|
|Failures and recovery|98%|Both lines, early exit, stopped prompts and joins, stale reads and recovery covered.|
|User surface|96%|Studio streams, reconnect/order and settings rendering. No claim for released desktop.|
|Durable coverage|88%|Release rows parsed and full pair passed; signed-in diagnostics stop at first assertion.|
|Mean|87%|610/7 rounded. Critical failure blocks pass.|

API-REV-003 **Fail**. Medium / High. Request focused failure-origin review of APIF-002, not successful-test review. Carry the failure to the Solution Designer (DEC-016). No new live call unless separately authorized. Preserve 12i, 13–14 and 16 results on unchanged inputs. Delivery owns RELEASE.md: require the dedicated check of the marker, AutoByteus tool and raw total on each release; the existing signed-in skills row does not check these. Before tagging, compare non-zero raw usedPercent with plain grok usage, not JSON or rounded app values. AC-030, AC-015/016 and the release hold remain with Delivery, after validation and merge only. No account data or session ID in the ticket. Left only the created Grok session in place; identifier passed privately in the handoff.

Cleanup: removed the fresh clone, moved generated SDK, devkit and Brief Studio dist outputs out of the checkout. No test-owned server or agent under the isolated temp roots left running. No signing, publication or app launch outside the packaged Node probe.

## API-REV-004 · SR-018 DEC-019 (after CRR-007)
**Correction to API-REV-003:** The permission recorded by the team for API-15c was wrong. The user's yes covered reading limits only. API-15c stays Fail; no retroactive interpretation or inspection of the session. No account use in these controls. Source unchanged. Same TESTING.md, AGENTS.md, server instructions and environment rules; paths below relative to evidence/grok-2-agent-runs.
### Cases
|Case|AC|Command / environment|Result|Evidence|Notes|
|---|---|---|---|---|---|
|API-15d|017/024 CR-006|From server: clean Vitest grok-build-real-versions.e2e.test.ts, only 2.x controls and regular first title, real 2.0.25, invented key+local model.|Pass|API-15d-controls.txt d3, 5a625fef26, 10 selected passed. All seven review controls plus persistent empty and deliberately wrong ledger. See filters in header.|d1/d2 diagnostics documented in investigation. False proof on a negative control is expected. No inference about API-15c.|
|API-14j|027/029|Server typecheck, tracked imports, catalog, licensing, artifact hygiene, ticket cycles|Pass|API-14j-controls.txt. TS2345 at 5a625fef26 corrected by 7856706ec3 (type only); baseline unchanged. Tracked imports 2, catalog 3664/65.|No new pair. Same six server edges as API-14, IMP-62 disposition unchanged, no source changes. Integrated strict check remains required.|
|API-15e|017/024 U-4/U-6|Signed-in Grok 2.x with actual service|Not Tested|DEC-019, waiting for user decision via Solution Designer|No account, limits or prior session accessed in this round. API-15c stays Fail.|

### Acceptance-Criteria Proof — delta
- AC-017 / AC-024: CR-006 local fix verified. The gated test and controls share the same instruction generator, one WS command, approval policy, text-only marker search, raw ACP notification capture, HTTP ledger check and decision. The marker is not in user input. The first request contains it once. Results contain no conversation text, arguments, identifier or totals. API-15d3 accepts exact, pre-tool sentence and post-marker sentence. A missing marker fails independently. Grok retries empty output: the fixture's default response on retry has no marker; another empty response ends in error. In both, tool and ledger pass. Denial records write_file and cancelled with no executed tool. Marker alone fails tool. A one-token discrepancy fails the total only. **Signed-in proof not established**: these controls cannot determine why API-15c failed, whether the service accepts the instructions, or its real tool/usage results.
- AC-025: same status as API-REV-003. U-3 remains open until Delivery compares nonzero raw usedPercent to plain grok usage after release smoke, before tagging. AC-030: on every release require the separately gated test “checks one signed-in Grok 2.x instruction and turn total” and a passing GROK_RELEASE_TURN result in addition to the signed-in skills row and the unfiltered local pair. A skipped case is not evidence. Delivery owns RELEASE.md and release gating. No merge or release permitted here.
- All other AC proof and earlier case notes stand: no product, build or web inputs changed after 83fc01013f, including API-16 unsigned build and API-12i actual pair. Only the fixture's optional pre-tool text changed existing 2.x response generation; ordinary tool/answer covered again in API-15d3. No new full-suite result claimed.
- Changed test paths relative to autobyteus-server-ts/tests: e2e/helpers/grok-release-turn.ts (new), e2e/runtime/grok-runtime/grok-build-{live-runtime,real-versions}.e2e.test.ts, support/grok-local-model.ts. 5a625fef26 and type-only 7856706ec3. Removed the session-ID log option. No production changes.

### Confidence and decision
|Category|After repository controls and final|Evidence and gap|
|---|---:|---|
|AC proof|50%|Required signed-in supplement unresolved; only the user can authorize a new attempt.|
|Changed boundary|91%|Real Grok, ACP and Studio through SQLite; service behavior still unknown.|
|Integration realism|91%|Real tool, decoder and token ledger; loopback model instead of vendor.|
|Environment|96%|Isolated actual CLI and synthetic identity; no additional account access.|
|Failure and recovery|98%|Previous evidence plus cancellation and error with separate results.|
|User surface|96%|Unchanged streams/settings, no new renderer or shell code.|
|Durable coverage|96%|Shared probe, negative controls, corrected independent verdicts; not yet run signed in.|
|Mean|88%|618/7 rounded. Critical evidence missing.|

**Broader validation: Blocked. API-REV-004: Blocked.** Medium / High. DEC-019's user decision is already requested by the Solution Designer. No action on the account until a new explicit decision. No login, limits, session, release or delivery operation attempted. Release hold unchanged. No handoff while awaiting the decision.

Cleanup: real-version suite closed Studio, local model and Grok, removed disposable roots and asserted no open turns or test-owned Grok process remained. Removed this round’s throwaway home, raw logs and generated untracked SDK dist folders.

## API-REV-005 · DEC-019 user decision d3e4092c83
Medium / High. Only API-15e reopened. API-REV-004's repository score 88%, broader validation Required now that explicit approval was received. No product or test changes.
### Cases
|Case|AC|Command / environment|Result|Evidence|Notes|
|---|---|---|---|---|---|
|API-15e|017,024,025 / U-6,4,3|One signed-in real Grok 2.0.25 turn between two plan reads. CLI login, env -i, updater disabled, no keys, disposable Studio, no retries. See exact invocation in receipt.|Pass|API-15e-signed.txt: one proof, markerPresent, toolPassed, totalEqual, noCallCount, raw only; Vitest and runner exit 0.|Headroom confirmed before sending. No change in on-demand use. No prior session opened.|

### Acceptance-Criteria Proof — final part two
API-15e supersedes the block in API-REV-004. In [API-15e-signed.txt](evidence/grok-2-agent-runs/API-15e-signed.txt) read the single GROK_RELEASE_TURN line followed by the post-read and scale comparison:
- **AC-017 / UC-013 / U-6 Pass.** Real Grok 2.0.25, signed in. The instructions-only marker occurred in reply text. Other text preceded it, none followed. Exactly one successful list_available_agents; no denials. Clean end_turn. The corrected probe distinguishes these facts independently. API-15c remains a failed check of unknown cause; nothing was read back from it.
- **AC-024 / UC-019 / U-4 Pass.** The GraphQL run ledger matched the one positive raw turn_completed total before Studio's conversion. No model-call count. Combined with API-12i and the existing projection evidence, this closes the real-service gap.
- **AC-025 / UC-020 / U-3 Pass.** The post-turn read was nonzero. Only the raw usedPercent matched the CLI's printed plan percentage within its display precision; not a fraction or either complement. This settles the 0–100 interpretation without retaining values. No further scale read is needed under DEC-016. Existing API-15b, IMP-49/56 cover presentation, exhaustion and fallback. Plan read before and after; on-demand usage unchanged.
- Carry forward the API-REV-003 Acceptance-Criteria Proof and Cases for AC-018–023, 026–029, 031, plus API-REV-004's changes and controls. Reuse unchanged product evidence, including the 41-case real pair on that tree, not a claim that the expanded file was run unfiltered. No source, test, or build-input changes since API-REV-004. CR-001/002/004 and APIF-001 resolved. CR-006 fixed, APIF-002 evidence gap closed under DEC-019. No pre-merge criterion outstanding.
- **Delivery only:** AC-030 Not Tested here; release report must include the installed signed-in version and both supported real CLI rows. Require the dedicated instruction/tool/total check at every release, in addition to the signed-in skills row (not equivalent). Add the requirement to RELEASE.md. Missing/skipped/failed proof blocks tagging. Carry the release hold, integrated-base checks and post-merge AC-015/016 to Delivery. No deployment, merge or tag in API/E2E.

### Final confidence and result
|Category|After broader execution|Reason and residual|
|---|---:|---|
|AC proof|98%|All pre-merge criteria including the actual signed-in turn. Release-specific proof belongs to Delivery.|
|Changed boundary|99%|Real process, model-facing protocol, MCP, WS and HTTP ledger; the CLI versions can change.|
|Integration realism|97%|Real service corroborates the local pair. Fault injection and relayed upstream remain local.|
|Environment|98%|Actual login with isolated Studio and unchanged on-demand usage, plus both disposable installs. Other plans by fixture.|
|Failure and recovery|98%|Earlier lifecycle coverage plus all seven reviewer controls and extra negatives. First failed reply is intentionally not recoverable.|
|User surface|96%|Reused Vue, stream and settings checks. No claim for a published artifact.|
|Durable coverage|97%|One shared test of all three independent outcomes. Release guide enforcement still belongs to Delivery.|
|Mean|98%|683/7 rounded.|

**API-REV-005 Pass**, Medium / High. Broader validation Required and completed. Request proportional test-code review of the cumulative durable test paths listed under API-REV-003 Changes and controls and API-REV-004 Acceptance-Criteria Proof. No new durable paths this round. Retest on integration where the two sides meet; origin/personal had advanced to b2d014b1be, still based on d82f742a4e. No inference of an integrated pass.
Cleanup: test server, run and workspace closed by the harness. Removed temporary runner, generated untracked SDK dist folders and disposable files. No settings changes or existing sessions opened. Left only the new CLI session in place; no identifiers, conversation or account values recorded. Permission for this one attempt consumed.
