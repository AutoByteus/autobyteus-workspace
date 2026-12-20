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
