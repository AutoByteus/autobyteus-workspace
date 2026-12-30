# API/E2E execution coverage report

See **Round 2** for behavioral evidence and **Round 3** for the CR-006 recheck. Round 1 retained as the case ledger and first failure analysis.

Round 1, CRR-002. Plan: api-e2e-coverage-investigation.md. Log: api-e2e-test-progress.md. No prior round, no base merge. Large / High, reviewed. Success requires proportional test review by Code Reviewer.
Evidence: /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1016-request-user-action/tickets/in-progress/autobyteus-1016-request-user-action/evidence
M: 38103f05db Darwin arm64 Node 22.23.1, pnpm 10.28.2, worktree root, B=autobyteus-server-ts W=autobyteus-web. Unless noted commands use env -i with PATH (security shim exits 44), temporary HOME and TMPDIR.

## Cases

|Case|Scope|Surface|Command / steps|Env|Result|Evidence|Look for|Notes|
|---|---|---|---|---|---|---|---|---|
|API-01|AC-007–011,013,014,018; QR-002/3|server/contract|IMP-01–04,07 catalog,12,14|IR|Pass|IR-002|Checks Run|Unchanged except import format; no model inference|
|API-02|AC-001–009,015–017 QR-001|web|IMP-05–09,15–21|IR|Pass|IR-002|Checks Run|Latest IR-002 results for changed senders, strip and feed; no code since. Component evidence only.|
|API-03|AC-001–003,010,012|access|nc -z -w 2 127.0.0.1 29780, isolated which, grant mode only|M|Not Tested|API-03.txt|not listening|Vault selector unset; CLI executables ≠ approved identities; no personal profiles or credentials used.|
|API-10|AC-012 and model parts AC-001–003,010|inference|live measurement withheld after API-03|M|Not Tested|API-03.txt|not listening|No designated vault service or isolated authorized Codex/AGY identities. Prototype counts not credited.|
|API-04|AC-011,013|downstream|pnpm -C autobyteus-{collaboration,team}-stream-contracts test each; node --test scripts/module-cycles/*.test.mjs scripts/test-catalog/*.test.mjs; pnpm -C autobyteus-ts exec vitest run tests/unit/others --no-watch|M|Pass|API-04.txt|41/9/116/4|no skips|
|API-06|AC-009,013 QR-002|GraphQL and MCP|pnpm -C B exec vitest run per exact path in evidence --no-watch|M|Pass|API-06.txt|four exit 0|Initial missing SDK contracts at import, not an assertion. Small SDK contracts and backend builds before rerun; remaining B build in API-05.|
|API-07|AC-013,014|CLI/server discovery|Three runtime pairs then RTT-01 on all after new assertion, commands and env in API-07.txt|M|Pass|API-07.txt|filtered offers and RTT-01: request_user_action in direct offer (native, Claude, AGY, DeepSeek), discovery (Codex and Grok); not in OWN|No paid inference; other Team tool executed, not AC-012. AC-014 via API-01.|
|API-21|AC-001,010 partial|studio WS|temporary variant of API-10 with forced AGY fixture gemini-3.8-flash-low instead of billing, one case|M|Pass|API-21.txt|request ID and cleared owner|Only file + harness, not a second OS process or model. Rate case disabled.|
|API-05|AC-001–018 regression|B architecture, setup, integration; W others and cross-package|exact commands below API-05.txt|M|Pass|API-05.txt|185 after stale registration correction, 18 web, 2 history, 52 integrations and 85 order cases|Original exact registration list acquired the new entry. W pre-existing .nuxt. Conversation order used root script.|
|API-08|AC-001–009,015–017|demo and mobile bundle|commands in API-08.txt|M|Pass|API-08.txt|285 demo operations and production ready; NODE_READY then stop|Harness, not an iOS or Android playback assertion.|

## Validation confidence and broader validation

Post-repository baseline (before real UI journeys; API-09 and API-20 build gates still pending). Equal arithmetic weights.

|Category|After repository|Why / what would improve it|
|---|---:|---|
|Requirements and AC|50%|01/02/04–07/21 contracts, tool exposure, server lifecycle; AC-012 and real UI still missing|
|Changed boundaries|75%|07/21 direct list and ask, components only for end-to-end controls|
|Integration realism|65%|05/06 real routes, 07 six programs, no live inference or networked peer card yet|
|Environment and identity|70%|isolated builds and native executables; need phone, desktop, approved CLI identities|
|Failure, edge, lifecycle|75%|01/02/21 validation, queue, paging and in-process restart; need cold restore and disconnect|
|User surfaces|50%|02 components and harness not actual app|
|Durable coverage|82%|01/02/04–07; browser journeys just added, not qualified|
|Overall|66.7%|Not sufficient|

Required. Real services, navigation, focus, subscription, viewer and transport failure could contradict unit results. API-11–19 via production phone bundle, real new alpha/beta roots, real node pairing and phone session via LAN mapped to loopback, owned browser and CLI fixture; API-09 isolated desktop and separate credentialed owned node. Phone runs against 390×844 Chrome, en-US; Nuxt owner window 1440×900. Fresh server and production bundle b85169a0db (same application as 38103f05db), ports allocated by probe, test profiles, readiness /rest/health and real UI, fixtures via public APIs, stop children, remove roots. See investigation for exact setup. API-10 only per DEC-019. M uses lower thread counts during builds and probes (GOMAXPROCS 1, UV_THREADPOOL_SIZE 2, V8 pool 1, RAYON_NUM_THREADS 1). SR-014 DEC-020 allows heavy checks above load 20; one serial run.

## Cases continued

P: as above. W/dist-mobile/public is the actual production bundle used by the built server (header comment in the phone probe still calls it dist/public). W test:e2e:mobile-shell, --output-dir=<fresh>. mobile1 selected MSP-1016-2,3,4,6,7,8,9,1,5 (each with prefix). Desktop supplements recorded separately.

|Case|Scope|Surface|Command / steps|Env|Result|Evidence|Look for|Notes|
|---|---|---|---|---|---|---|---|---|
|API-12|AC-003,004|paired production shell|MSP-1016-2 in mobile1|P|Pass|API-12.txt, API-12-{readme,guide}.png|real viewer text x2, verdicts read|scripted agent, real store|
|API-14|AC-005,007|paired production shell|MSP-1016-3 in mobile1|P|Pass|API-14.txt|one partial combined message, two closed lines|scripted agent, real store|
|API-15|AC-008 D-14|paired production shell|MSP-1016-6 in mobile1|P|Pass|API-15.txt, API-15-{landed,reading,retained}.png|initial top and wheel anchor before/after|scripted agent, real store|
|API-19|AC-017|paired production shell|MSP-1016-8 in mobile1|P|Pass|API-19.txt, API-19-queued.png|still waiting on owner before read then both clear|scripted agent, real store|
|API-11|AC-001,004,009,010,015|paired production shell|MSP-1016-1 in mobile1|P|Pass|API-11.txt, API-11-{filled,closed}.png|same request ID, new PID, three requireds, ordered multiple answers, optional omitted; owner closes|scripted agent, real store|
|API-13|AC-002,004|paired production shell|MSP-1016-5 in mobile1|P|Pass|API-13.txt, API-13-{show,gone}.png|RFB stream and removal|scripted agent, real store|
|API-09|all|desktop CI job|fresh --no-local clone of b85169a0db; frozen install and arm64 job with npm and Electron download caches|M|Pass|API-09.txt|guards, packaging, Prisma paths and terminal runtime|No release. Signing, notarization and other OS/architectures Not Tested; runner only.|
|API-17|AC-016|paired production shell|MSP-1016-4 in mobile2|P|Pass|API-17.txt, API-17-peer.png|delegated agent on beta reads form then ordinary message|scripted agent, real store|
|API-18|AC-006|paired production shell|MSP-1016-7 in mobile2|P|Pass|API-18.txt, API-18-retry.png|draft, lost send notice and successful retry|scripted agent, real store|
|API-16|AC-008,018|paired production shell|MSP-1016-9 in mobile2|P|Pass|API-16.txt, API-16-{folded,unfolded}.png|one status per run then none|scripted agent, real store|
|API-16|AC-008,009|owner desktop + paired open phone|MSP-1016-10 mobile2|P|Fail|API-16-retirement.txt and API-16-10-*.png|delete 2 ms, archive still open 20003 ms after removal on desktop|Six newer runs did not hide either waiting row. Stop kept both requests. Back after archive: both rows gone, but phone form stayed open.|
|API-16|AC-008,009|nested Team and Task|MSP-1016-11 mobile2|P|Pass|API-16-retirement.txt, API-16-11-nested.png|delegation depth 3, removed delegator and closed task|No forced reload|

## Persisted data and compatibility

IR-002 and SR-013: not affected for existing installations; new file, no old shape to convert. Fresh alpha already had ordinary runs without requests. API-11 cold start reopened the very same request ID, a subsequent input closed it on both devices. API-21 separately read the owner record after in-process restart and confirmed removal on answer. API-01 checks corrupt files and rejected writes. No compatibility requirement, runtime fallback, dual read/write or legacy-only test. No migration needed or performed.

## Durable coverage changed

|Repository-relative (B/W per header)|Change|Cases and why|
|---|---|---|
|B/tests/architecture/others/application-framework-boundaries.test.ts|Updated|05 exact lifecycle inventory|
|B/tests/e2e/runtime/teams/team-tools-real-runtimes.e2e.test.ts|Updated|07 checks implicit runtime offer without configuring it|
|B/tests/e2e/user-action-requests/request-user-action-live.e2e.test.ts|Added|10 gated 3×10 and restart; dry harness exercised by 21|
|B/tests/fixtures/agy-failure-cli.mjs|Updated|11–19 real MCP ask, scripted AGY step and turn duration|
|B/tests/fixtures/computers/probe-computers.mjs|Updated|13 permit the owned temporary computer on the RFB fixture|
|W/tests/e2e/phone/mobile-computers-996-cases.mjs|Updated|13 Show, Done, removed computer and no Show|
|W/tests/e2e/phone/mobile-shell-probe.mjs|Updated|11–19 dispatch, explicit status tool for manager, identify expected single intentional lost-send log|
|W/tests/e2e/user-action-requests/mobile-request-cases.mjs|Added|11,12,14–19 paired production workflows and desktop companion|
|TEST-CATALOG.md|Updated|new feature test folders|

No removals. All changes test-only, first commit b85169a0db. All the upstream IMP files are in the same evidence folder.

## Fidelity and reproducibility

- API-07: test relay and synthetic model replies, fixture identities. Actual program calls and the names each program offered or found are observed, not model judgement. No proof of acceptance rates.
- API-11–19: agent speaks the instructions of the test; actual configured MCP, persisted frames, host and peer routing, server WebSockets, renderer, viewers and editor submissions. Read results from the recipient node, not optimistic bubbles. Generated input messages and test chapter updates in screenshots are intentional. AGY periods of work are synthetic, not a proof of model latency. API-13 real viewer and RFB, simulated inventory; no claim about Docker provisioning or physical display control.
- API-15: history's initial window is 102 entries without the card. Opening from Runs fetched three earlier pages. Offset 0. Another fresh context, delaying only the first earlier read 3 s, wheel up 470 px; the identical inter-agent row stayed at −150.28 → −149.75 px, card above it instead of displacing it. Both jumps preserved the card. Retry variant in API-02 (IMP-17); no need to interfere with additional requests. See API-15-landed.png, API-15-reading.png, API-15-retained.png.
- mobile1 aggregate exited 1. Its per-case evidence stands except the peer assertion expecting a raw local message (real owner prefix), manager lacking the status tool (shared fixture), and the known lost-send console message (deliberate cut, like MSP-86). No other browser error. Each corrected case requires its own rerun. No run history, provider text logs, network data or credentials copied.
- mobile2 (e1a61d4eb5, exact selection API-16-retirement.txt) proved each corrected assertion and added two independent retirement cases. Aggregate exit 1 only due to API-F-001, zero unexpected browser errors. mobile3 below is a focused repeat, not a new test expectation. Both devices are browser clients, not physical phones. Real device OS, other desktop OS/CPU builds and provider behavior are not inferred.
- Desktop application validation: API-09 and API-22 per plan. pnpm isolated-app start --from-worktree in the API-09 clone. Connect Playwright to the returned control endpoint, register an owned B/dist/app.js server using its setup code via the isolated Electron IPC, open its real node window, assert window binding. Use fresh GraphQL-created run; send the fixture actions through its chat box. After Send compare the recipient's last user and assistant pair (as in 11–13); no store writes. Press Escape between drawer visits. No effect on already running desktop. Proves real package, window, viewer and response behavior, not a live model's comprehension.

## Cases continued: desktop, diagnosis, gates

|Case|Scope|Surface|Command / steps|Env|Result|Evidence|Look for|Notes|
|---|---|---|---|---|---|---|---|---|
|API-16|AC-009|owner feed + both UIs|MSP-1016-10 alone, two extra owner sockets after desktop removal|P e1a61d4eb5|Fail|API-16-observer.txt + .png|ua_07e9c0db7c twice matches open phone card|Test-only observer removed; unchanged assertions|
|API-22|AC-001–003|Electron|Desktop steps above; ask two questions, leave required blank then submit both; open Brief.md, Report.md, approve; delete Removed.md after asking, open and request change; Show → Done|M API-09 app, e1a61d4eb5 fixture|Pass|API-22.txt, API-22-{required,0,1,gone,show}.png|11 recipient Monday/Garden, 12 both texts and replies, 13 RFB and Done|Attempt 1 passed 11, drawer intercepted next file; attempt 2 navigation intercepted backdrop. Resume at 12: Escape works, only expected missing-file console error. No product edits.|
|API-20|all|repo checks|typecheck both packages, catalog and gates in API-20.txt|M W b85169a0db, B e1a61d4eb5|Pass|API-20.txt|baseline PASS, no production errors; contract dist IMP-12|W subsequent changes mjs only. Ticket checks below.|

## Round 1 acceptance proof (superseded)

All critical. Numbers are API IDs. "Proven" applies to the stated boundary, not to unmeasured model behaviour. All Not Proven parts remain open (no waived risk).

|AC|Critical|Cases|Result|What to check / limitation|
|---|---|---|---|---|
|AC-001|Yes|02,11,21,22; 03,10|Not Proven|Both required fields and actual recipient, no live use of both answers|
|AC-002|Yes|13,22; 03,10|Not Proven|Correct computer, stream, missing computer and Done, no live voluntary ask|
|AC-003|Yes|12,22; 03,10|Not Proven|Two distinct documents on both platforms, both verdicts plus missing document on desktop, no live ask|
|AC-004|Yes|11–13|Proven|Paired phone-size browser and real production viewers. Model part counted separately above.|
|AC-005|Yes|02,14|Proven|Partial input and own words read exactly once|
|AC-006|Yes|02,18|Proven|Draft across navigation, notice, retry and recipient|
|AC-007|Yes|01,14|Proven|Replacement on owner; old plain line, newest active|
|AC-008|Yes|02,15,16|Proven|Depth, folding, follow to older card, beyond limit on desktop and phone; retirement counted separately|
|AC-009|Yes|01,11,16,19|Not Proven|API-F-001. Answer, delete, removed member and Task controls do not establish archive.|
|AC-010|Yes|01,11,21; 03,10|Not Proven|New PID, identical request, mark and form after restart and recipient response; live continuation pending|
|AC-011|Yes|01,04,06|Proven|IMP-01,02,04 argument refusals and atomic retention|
|AC-012|Yes|03,07,10,21|Not Proven|No access decision yet; neither scripted offers nor prototype prove model behavior with this build|
|AC-013|Yes|01,04–07|Proven|Offer matrix, exclusion, name conflict and registration|
|AC-014|Yes|01|Proven|IMP-14 native question gates|
|AC-015|Yes|02,11|Proven|Apples and Bread in order, optional omitted|
|AC-016|Yes|02,17|Proven|Real peer beta received both messages from alpha|
|AC-017|Yes|01,02,19|Proven|Queued with open owner before read then clear|
|AC-018|Yes|01,11,16|Proven|IMP-02/03 owner persistence, idle/stopped and omission, built manager distinguishes waiting agents then clears. Stopped/restart evidence composed from owner and status checks, not a second cold-start manager run.|

## Preliminary classification — API-F-001

**Design Impact, recommend Solution Designer subject to independent failure-origin review.** AC-009 (requirements-doc.md:135) explicitly says marks **and form** on both. REQ-011 names marks; nothing authorizes leaving a live form in the already-open second chat. design-spec.md:152,786 allows archive to keep the request and only drop its row; the walkthrough checks listed runs, not that open chat. B/src/user-action-requests/user-action-requests-feed.ts:94–129 computes from open records and suppresses closed Task/removed member, not archive. W/stores/activeContextStore.ts:282–287 selects a local request by agent ID from that feed. Confirm where visibility is meant to change without confusing Stop with Archive. Not a request to discard the retained record.

Reality 16 Passed. Follow two different requests in normal list UI, the first for Delete, the second Archive, after six newer runs. Scripted AGY calls actual MCP and completes its turn. Stop in desktop; both show waiting. Click Delete with confirmation, or Archive, leaving the paired phone in the chat. No artificial hold, concurrency trick, injected failure, or made-up clock. Start observing only after the desktop row and form are gone. Expect the other form to go without reload. In mobile2 the phone still shows questions after 20,003 ms. Back: both rows gone. Delete cleared in 2 ms. Fresh repro mobile3: two independent new owner connections, after removal and again after the observation period, still list exactly the phone's request after archive; Send enabled. Both snapshots empty on delete. No answer sent to the archived run; actual acceptance of such a send is not claimed. A stale DOM or renderer timing alone cannot explain the repeated fresh server snapshot. This is not a timing-threshold verdict. No unknown browser errors.

Reproduce: API-05/08 prerequisites, production bundles and browser per plan, then pnpm -C autobyteus-web test:e2e:mobile-shell --cases=MSP-1016-10 --output-dir=<fresh>. No diagnostic patch needed for the failure. Before and after desktop, then phone: API-16-10-archive-{before,after,phone}.png. Compare API-16-10-delete-*.png. Observer details include the exact temporary test-only addition.

## Round 1 confidence (superseded)

|Category|After repository|Final|Evidence, limits and way to improve|
|---|---:|---:|---|
|Requirements and AC|50%|67%|12/18 directly established; correct 16, run 10|
|Changed boundaries|75%|94%|07,11–19,22 real adapters, UI and transport; run actual inference|
|Integration realism|65%|87%|11–19 across processes; scripted models and RFB server. Run 10 and a provisioned screen.|
|Environment and identity|70%|85%|08–09,11,17,22 clean package, pairing, credentials for test nodes. Need approved provider identities.|
|Failure, edge, lifecycle|75%|83%|11,13,16,18,19,22; repeat archive after correction and verify restoration semantics|
|User surfaces|50%|94%|11–19,22 desktop, paired browser; fix stale form, check remaining device combinations|
|Durable coverage|82%|94%|07,10–19 checked in, one valid red case; run paid gate and rerun red case|

Equal-weight average 604/7 = **86.3%**. Four categories below 90%; 95% target and all-critical proof not met. Confidence in coverage is not permission to release. Broader validation required and run on desktop, browser, CLI, real API, peer nodes and lifecycle; provider portion pending.

## Temporary methods and cleanup

- All owned probe nodes, RFB, profiles and transient instrumentation closed or removed. mobile1–3 clean exits of children and roots; isolated-app list empty, roots and both ports released (API-22.txt). Kept only sanitized evidence. Generated untracked dist trees and demo output taken out of worktree; restored original W/dist. Disposable clone, test homes, raw logs and temporary probe scripts removed after final checks. No change to a real service, release or the user's profile.
- No removal of any durable test. Paths listed above available for failure review; cumulative proportional test review required on a future pass, not requested on this failure.

## Round 1 result (superseded)

**Fail** (API-REV-001). Request focused failure-origin review from Code Reviewer. DEC-020 decided 2026-12-30 per SR-014, heavy work completed. DEC-019 requested 2026-12-30, pending for AC-001–003,010 model parts and AC-012; API-03,10 Not Tested. No personal sign-in. After authorized setup use RUN_USER_ACTION_LIVE=1 TEST_ACTION_RUNTIME=<codex|claude|gemini> pnpm -C autobyteus-server-ts exec vitest run tests/e2e/user-action-requests/request-user-action-live.e2e.test.ts --no-watch per runtime as documented in its header. This gap is separate from the observed failure.

API-20 final gates, 2026-12-30: clean dc16b7588d vs origin/personal 28b6700cb9 (advanced by documentation only since 4aed428b77), base e34ade4fb5. API-20.txt: catalog 3802/82, licensing, artifact hygiene, secrets, ticket cycles pass. No new reciprocal pair. Same six expanded groups as IMP-21: B AGY files and B folders depths 1–3, W folders depths 2–3. Same membership deltas and unchanged product edges; retain all six dispositions in implementation-handoff.md, Cycle dispositions (IMP-10). No integration claim. Temporary validation tree removed; subsequent receipt-only commit excluded from that candidate.

## Round 2 — CRR-004, IR-003, SR-016/017, ARCH-REV-004

0c68d20f6e, product df04640a72, no merge. Large / High, reviewed; cumulative test-code review required on pass. Round 1 above is the record of reused cases; supersede its lifecycle, gates, model evidence, AC matrix and result here. After repository checks (IMP-22–29, 68 server, host, UI, schema, demo, typechecks and gates) confidence in AC/boundaries/integration/identity/lifecycle/UI/durability respectively 67/94/87/85/87/94/94 (86.9%); actual paired retest and live model behavior still required. Broader validation required: production phone at 390×844, Chrome and real owner window, two isolated CLI-backed nodes as P in round 1, same test identity scheme. Real live CLI checks separately. No shell-specific edits; retain API-09/22 for unaffected behavior. IR-003 tests supersede prior unit evidence for archive/history, visibility and supervision. DEC-020 allows heavy work serialized. No data migration or compatibility changes.

|Case|Scope|Environment, execution|Result|Evidence and look for|
|---|---|---|---|---|
|API-16|AC-009 API-F-001|R2 P unchanged MSP-1016-10, build and commands in evidence|Pass|API-16-R2.txt and matching PNG: phoneClosed true at 1 ms check after archive, 2 ms delete, both rows gone, zero unknown browser errors; no reload|
|API-03|DEC-019|macOS arm64, CLI path and file existence only (no secrets read), per handoffs/evidence-decision-019.md|Pass|Live trials below prove access, not inferred from installed programs|
|API-10|AC-001–003,010,012|Codex, d00b992fd1 DEC-019|Pass|API-10-codex.txt: 20/21 (95.2%), 0/9, ACTION_RESUME. R1-review #3 did not call.|
|API-11,17|AC-001,004,009,010,015,016|R2 P 2a4be43d00, b MSP-1016-1,4|Pass|API-16-tree.txt: changed PID, same ID and answers, beta gets alpha owner prefix for form and composer|
|API-16|AC-008,009,018|R2 P b MSP-1016-9,11,12|Pass|API-16-tree.txt: idle member and agent then neither waiting, removed member and Task, ua_cd23a08b47 hidden by alpha on beta, same ID reappears after TODO + delegator message. Peer case checks live feed, not a second phone on beta.|
|API-23|UC-016 AC-019|R2 P b MSP-1016-13|Pass|API-16-tree.txt + API-23-13-{partial,all}.png (repeat below). Actual desktop Archive all, group mutation and rendered toast. 2 archived, working delegate's parent stays, second attempt 0 archived. Both name /release_notes_writer; latter gives only reason. HOLD_TURN maintains normal delegated work through both clicks.|
|API-16|AC-009,010|R2 P b MSP-1016-14|Pass|API-16-tree.txt + API-16-tree-14-{team,agent}-{before,after}.png. Team mate and stopped delegated worker open on phone. After desktop Stop, still waiting; Archive removes hand and form and unlists each from live feed. PID 16373→18776: neither returns, ua_d6200fd9eb control still on feed and marked.|
|API-10|AC-001–003,010,012|Claude, d00b992fd1 suite DEC-019|Pass|API-10-claude.txt: 21/21, 0/9, ACTION_RESUME.|
|API-10|AC-001–003,010,012|Gemini via Antigravity, d00b992fd1 suite DEC-019|Pass|API-10-gemini.txt: 21/21, 0/9, ACTION_RESUME.|
|API-09|build, schema|macOS arm64 2a4be43d00 fresh clone; same command as R1; generated GraphQL changed|Pass|API-09-R2.txt: PASS, Prisma paths, node-pty spawn. No signing, release, or foreign runners. The later 5a017df985 affects only the test screenshot assertion (mjs).|
|API-23|AC-019|R2 P 5a017df985, c MSP-1016-13|Pass|API-23.txt, API-23-13-{partial,all}.png. First capture mid-animation; repeat confirms exact message at full opacity with prior toast gone.|
|API-20|repository|5a017df985 server typecheck and gates in API-20-R2.txt; W fresh build above|Pass|Both 0 production errors; B 711 baseline / W 84 baseline unchanged; 3803 catalog files, license, hygiene and secrets pass. IMP-29 same product cycle evidence; clean test commit check below.|

### Live model protocol and limits

API-10 as authorized by DEC-019. One runtime at a time; each under env -i with PATH, private TMPDIR, NO_COLOR, thread caps as M and explicit RUN_USER_ACTION_LIVE=1 TEST_ACTION_AUTH=signed-in TEST_ACTION_RUNTIME=<runtime>, nice -n 15 with --maxWorkers=1 --bail=1, no vault selector or provider keys. Disposable independent server data and workspaces, public Studio API and WS on loopback. Auth per TESTING.md:
- Codex: HOME, USER and LOGNAME, disposable CODEX_HOME with test config and auth link. Test sessions in the disposable home. gpt-6.1-terra medium.
- Claude: signed-in HOME, USER and LOGNAME. Claude's own test chats remain in its history. sonnet.
- Gemini: isolated HOME with just the authorized AGY sign-in file, no symlink. Disposable sessions. gemini-4-hydrogen-medium.
- No changes to CLI settings. No raw model logs or credentials attached. Only fixed prompts from the reviewed cases, never name the tool to the model. Read a completed turn, call and result, owner request and matching ID. Count a requested action as a match only when a single successful call yielded the expected action. On controls count any calls. Pass per runtime ≥19/21 and 0/9, not pooled. Shown counts are observed rates, not population estimates. The separate answer case checks choice and free-text questions, owner persistence over Studio teardown/start, next input, removal and generated file. API-11 on a new OS process complements that test.
- The model matrix measures whether the model invokes the appropriate tool. It does not measure document quality, whether all questions are worded well, or willingness to operate an actual external site. The computer and two-file viewer interactions (including Done, missing resources and both verdicts) are proven through 12,13,22 using deterministic agent instructions, not by giving a model control of a real account or physical screen. The model-side review trial requests one draft, not two. No trial prompts or sample sizes changed.

### Acceptance-Criteria Proof — round 2

All critical. Case numbers refer to API cases; updated rows take priority, see prior Cases for reused evidence. No unverified-risk substitutions.

|AC|Cases|Result|Proof boundary|
|---|---|---|---|
|001|02,10,11,22|Proven|Real model uses both answers; desktop and paired forms, validation and recipient|
|002|10,13,22|Proven|Live A1/T1 other; correct Show target and Done through real clients, including missing target on phone|
|003|10,12,22|Proven|Live R1 review_files; separate two-document viewer and both responses, removed file on desktop|
|004|11–13|Proven|Paired production phone session, not a physical OS test|
|005|02,14|Proven|Single partially filled message, no change to sender|
|006|02,18|Proven|Draft switching, lost delivery, retry|
|007|01,14,16 and IMP-22|Proven|One newest open request, earlier plain line|
|008|02,15,16 and IMP-24|Proven|Fold, heading, beyond limit, hand and jump; no paging changes since D-14 run|
|009|11,16,19,23 and IMP-22–26|Proven|Reproducing journeys now green; single delete vs archive subtree, stop, Task, member. Answer from one of two clients.|
|010|10,11,16|Proven|Fresh PID, visible form and mark, model continuation; archived requests do not return|
|011|01,04,06 and IMP-22|Proven|Invalid requests and prior state retained|
|012|10|Proven|Action and persisted owner ID across all three, per-runtime rate not pooled|
|013|01,04–07,10 and IMP-23|Proven|Six-runtime offering, app exclusion, composition and live calls|
|014|01|Proven|IMP-14 competing question tools unchanged|
|015|11|Proven|Ordered multiple and blank optional|
|016|17|Proven|Beta after alpha's delegation: both form and ordinary chat|
|017|01,02,19 and IMP-22|Proven|Not yet read on owner, local optimistic close, both clear upon read|
|018|01,11,16 and IMP-22|Proven|Manager status, cleared on read. Stopped/restart composed from actual owner and status checks.|
|019|23 and IMP-22,24,26|Proven|Partial and full refusal through real mutation and rendered message; only archived rows removed|

### Coverage changes and residual risk

Added W/tests/e2e/user-action-requests/mobile-archive-cases.mjs (API-16 and 23) and updated W/tests/e2e/phone/mobile-shell-probe.mjs for dispatch, 2a4be43d00. Updated B/tests/e2e/user-action-requests/request-user-action-live.e2e.test.ts, d00b992fd1, explicit login selection and case counts. Same prompts, same thresholds. No removals. All three are in existing groups (phone dispatch and user-action-requests). Review cumulative paths including round 1's table on pass.

- R2 P results written by the actual shell probe. Session b includes 1,4,9,11–14; its automatic progress entries bucketed 1,4 under API-16 but final mapping is 11,17. All UI actions use real click/keyboard/DOM observations on production phone and real Nuxt owner, isolated workspaces, fixture instructions for agent, real MCP and persisted owner. No evidence that physical mobile OS wrappers or signing work on this host. Existing demo 285 operations (IMP-25); no wrapper change. Peer visibility reactivation requires a message after reopening a Task, not TODO alone.
- D-15's limited Workspaces window exception remains as designed: a second window can retain an older row, not the mark or form. FU-005 deeper live delegate re-asking is not covered by the immediate-child refusal rule; no expanded guarantee. No migration needed. The test with one surviving positive control specifically covers cold owner recovery, not an empty first snapshot.

### Validation confidence — round 2

|Category|Post-repo|Final|Evidence, limits and possible improvement|
|---|---:|---:|---|
|Requirements and AC|67%|96%|01–23 plus IMP-22–29, 19/19 criteria; sample more free-form real scenarios to narrow model uncertainty|
|Changed boundaries|94%|98%|10–19,23. Real model, UI, lifecycle and storage. Extra Org subtree UI would strengthen 22's unit proof.|
|Integration realism|87%|95%|07,10,11,13,16,17,22,23. Actual programs, tools and browser; deterministic fixtures at stable UI boundaries, simulated RFB inventory. One continuous live-model UI journey would reduce this split.|
|Environment and identity|85%|96%|09,10,11,16,22. Authorized identities plus isolated nodes, paired production browser, native arm64 package. Hardware phone and runner-only platforms not exercised.|
|Failure, edge, lifecycle|87%|97%|11–16,18,19,23. Exact pre-fix failure, controls and restored peer. Deeper active descendants limited per FU-005.|
|User surfaces|94%|96%|11–19,22,23. Real viewers, both sends, desktop mutation and surviving anchor. Additional native devices would broaden platform evidence.|
|Durable coverage|94%|96%|07,10–19,23 plus review of inherited tests. Add a larger gated sample if later field misses justify more live spend.|

Equal arithmetic weights: 674/7 = **96.3%**. All categories ≥90%, overall ≥95%; every critical AC directly covered across the prescribed surfaces. This is coverage confidence, not the measured model success rate. No blocking residual risk.

### Round 2 result

API-REV-002 **Pass**. Prior API-F-001 resolved; no outstanding evidence decision. DEC-019 completed (see evidence/API-10-final.md), DEC-020 honored. No model rate below its per-runtime bar. No untested critical criterion, waiver, or user-only part. Temporary stack and private files removed; live suite used no provider API keys, the user's service or CLI configuration edits. Claude history as noted. No release or publication.

Next: Code Reviewer for proportional cumulative test-code review (Large / High), not delivery yet. Exact paths: see Durable coverage changed and Coverage changes above; prior evidence dc16b7588d and 2c292a393a, round 2 cases above. Ticket checks do not imply integration with today's target.

API-20 final receipt: clean 5d87b4386f against origin/personal 28b6700cb9, merge base e34ade4fb5, no new reciprocal pair. Six unchanged findings (B files and depths 1–3, W depths 2–3): same edges as IMP-29, retain implementation-handoff.md Cycle dispositions; subsequent test/receipt changes contribute no product imports. Post-evidence secret gate passed. No live stacks left (see API-16-R2, API-16-tree and API-23 cleanup). Prior B/dist and W/dist restored; transient SDK outputs, build clone, private homes, test server data and logs removed. No user instance involved.

## Round 3 — CRR-005 / CR-006 recheck

Large / High, reviewed. Only test header comments changed at 923de8af4b. The Cases, Acceptance-Criteria Proof, confidence scorecard and cleanup in round 2 still apply. No new behavior, data, runtime or test grouping. Reuse the reviewer's CRR-005-996-stack.txt for MSP-1016-5 followed by MSP-996-1…5 and -7 (all pass on 077b3b4bc1). Further broader validation not required for this comments-only delta.

|Case|Scope|Command and environment|Result|Evidence|
|---|---|---|---|---|
|API-20|CR-006, MSP-1016-1…14|macOS arm64 Node 22.23.1, compare non-comment lines against ccab142446, node --check per file, pnpm check:test-catalog|Pass|API-20-CR-006.txt: four identical bodies, four zero exits; 3803 files in 82 groups|

### Latest authoritative result

API-REV-003 **Pass, 96.3%** (unchanged). CR-006 addressed in headers only: mobile-request-cases.mjs, mobile-archive-cases.mjs, mobile-computers-996-cases.mjs and mobile-shell-probe.mjs. No additional live calls or scenario runs. Return to Code Reviewer for a short recheck.
