# API/E2E coverage investigation — autobyteus-1016

## Independent Group Pick

Round 1, before the implementation test plan. TEST-CATALOG.md, diff origin/personal...38103f05db and SR-013.

|Groups|Reason|Cross-cutting rule|
|---|---|---|
|user-action-requests, stream-contracts, work-journal|new feature, parser, tool conversion|—|
|autobyteus-runtime, claude-runtime, codex-runtime, antigravity-runtime, acp-runtime, grok-runtime, deepseek-runtime, agent-tools, mcp-and-tool-lists, running-agent-updates, skills|exposure, instructions, eager tools, lists, changes while running|1,2|
|agent-runs, streaming, conversation-view, composer, teams, orgs, collaboration, run-history, run-list, restart-resume, projects|delivery, status, owners and marks|1–4,6,9|
|app-runtime, app-config|name reservation/readiness, standalone|1,2,9|
|server-lifecycle, nodes, remote-collaboration, node-access, remote-access, migrations|composition, new socket and data, peer messages|6,9|
|context-files, user-files, file-explorer, workspaces, computers|file references, workspace grouping and Show|6|
|phone, ios-app, android-app, web-shell, build-release, others|paired surface, demo and wrapper consumers, text/navigation/icon build, mandatory gates|4,6|

Union: all groups above Both except file-explorer/workspaces (API only; existing viewer/section reused, cover through actual UI), ios-app/android-app (API only; demo build; no native change or wrapper test asserts these controls). No implementation-only groups. Unpicked groups and rationale per IR-002 Test Impact Plan minus those four: no shell, SDK, runtime availability, provider, definitions, unrelated storage, tool or library changes. No change to a system prompt.

## Investigation meta and current basis

Round 1; trigger code-review-report.md and code-review-revision-record.md CRR-002 Pass after CR-001–004; implementation-handoff.md and implementation-revision-record.md IR-002; design-review-report.md and architecture-review-revision-record.md ARCH-REV-002 (AR-008 C holds request, AR-009 registry copy); requirements-doc.md, investigation-notes.md, solution-revision-record.md and design-spec.md SR-013. Approved /Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/request-user-action-1016/ui-ux-spec.md UXJ-001–005/TR-001–019; evidence/tool-use-measurement.md and prototype probes are inputs not current proof. No delivery/prior API round. Current plan here. Large/High, reviewed. New open request per writable agent; successful tool call becomes an answerable card. One ordinary message back. No private applications, prompts, SDK work, release or changes to the user's instance.

## Supported scenarios and changed behavior

|UC|Status|Basis / expected boundary|Cases|
|---|---|---|---|
|001|New|REQ-001–005,007,014–015 D-9 reply, validation, resend, queued|01,02,10,11,18,19|
|002|New|REQ-003,005,015 Show and Done|01,02,13|
|003|New|REQ-006 D-10 combined answer|02,14|
|004|New|REQ-008–009 replace not duplicate|01,14|
|005|New|REQ-010 D-8,14 rows, strip and window|02,15,16|
|006|New|REQ-011–012 restart and devices|01,10,11|
|007|New|REQ-002,014 refusal leaves previous request|01,06|
|008|New|REQ-001,013 automatic offer and use|01,07,10|
|009|New|REQ-013 avoid unnecessary questions|10|
|010|New|REQ-011 stop vs remove|01,16|
|011|Passing through|REQ-001 same-name app/system exclusion|01,05|
|012|Passing through|AC-014 native question tools disabled|01,07|
|013|New|REQ-003,005 review verdict|02,12|
|014|New|REQ-016 peer card determined from conversation|02,17|
|015|New|REQ-017 waiting_for_user beside status|01,16|

Rejected: concurrent open requests of one agent, asking another agent via card, asking for secrets. No extra UC. No peer mark requirement, per FU-001. No persisted drafts.

## Surfaces, existing coverage inventory and decisions

|Boundary|Evidence and decision|Gap / selected mode|
|---|---|---|
|Domain + MCP + contract|Still Valid: presentation user-action-request.test.mjs, tests/unit/user-action-requests/* (file, queue, feed, access, offers), delegated-agent-tools, agent-tool-mcp-catalog, standalone-host-member-context-tools, application-definition-runtime-readiness, IMP-01–04,07,12,14; D-1–7,12|account selection vs visibility: real programs with scripted endpoint plus gated measurement|
|API, auth, life cycle, persistence|Still Valid: node-route-permissions, archive-run-history-graphql, standalone-error-termination-lifecycle, application-run-visibility, brief-studio-agent-tool-mcp, agent-tools-mcp-routes, request-origin-and-phone-routes. D-7–8: new stored file only (Not Affected IR-002); no old shape, conversion or compatibility, verify new node, read, restart and close|built nodes and phone, actual new WS and ordinary input|
|Components, desktop renderer and browser|Still Valid: IR-002 checks IMP-05–08,15–18 specific files therein; four admissions, marks, keyboard, card placement and title; no Electron code changed|isolated desktop via CDP, real phone bundle and viewers; need actual paging and late anchor while user reads|
|Queues/distributed|Still Valid: activeContextStore, delegatedRunsStore, agentStreamSendDelivery, localUserSubmission and Team/Org send/recovery specs, D-9,13|second device, busy agent, peer nodes|
|External|Still Valid: team-tools-real-runtimes (local model), tool-visibility, AGY capsule; D-1–5. Out Of Scope: gated agy-native-image-codex-skill (new argument only, external skill and signed-in generation, no new action assertion); CLI empty-list disables all tools explicitly, not automatic chat exposure|new gated 10; local model cannot prove voluntary use|
|Build and catalog|Still Valid: others, mobileBuildChecks, icon checks and contract-dist. No architecture-only broad rerun beyond mandatory sets|fresh desktop and demo|

Search included gated suites under tests, __tests__, changed helpers: staticAdapterToolNames, RuntimeAgentToolExposure, AgentRunHistoryService, DelegatedAgentStatus, AgyRunCapsule, materializeAgy, ApplicationDefinitionRuntimeReadiness, call_mcp_tool, toolInstances, enabledTools, tools/list, requestedToolNames, presentSentUserMessage, beginLocalUserSubmission, failLocalSubmission, ReturnableDraft, AgentInteractionPort, sendMessageAwaitingAdmission, AgentStreamSendAdmissions, useRunHistorySectionLoad and send callers. Changed fixtures already migrated; unrelated users of generic fields (e.g. gateway transport) not affected. No obsolete assertions to remove. No global runner, request gate or changed test bootstrap; use focused integrations not whole suites.

## Project execution discovery and desktop plan

- /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1016-request-user-action @38103f05db (source e597300efe), Node 22 macOS arm64; AGENTS.md, autobyteus-server-ts (B) and autobyteus-web (W) AGENTS.md + README.md and package.json, root README.md / package.json, TESTING.md (only applicable), TEST-CATALOG.md, B/vitest.config.ts. Installed worktree. Clean env -i PATH, resolved disposable HOME/TMPDIR, no inherited credentials, serialized heavy runs, check load (<20), web maxWorkers 2. B test:integration:prepare, build; W nuxt prepare, SDK contracts build before specs. Remove new outputs only.
- git diff --name-only origin/personal...HEAD: autobyteus-agent-presentation-contracts/{src,dist,tests} triggers API-09. .github/workflows/release-desktop.yml mac arm64 fresh clone job as TESTING.md; no signing, publication, runner-only platforms or Docker push (.github/workflows/release-server-docker.yml); no release gate edits.
- docs/isolated-app-instances.md: start --from-worktree against fresh package; reported control endpoint, stop by instance ID, verify list. No shell change; full product check there, renderer-equivalent phone, peer and browser evidence separately. B/tests/fixtures/agy-failure-cli.mjs linked_skills drives genuine MCP; generic CALL_TOOL returns text only, need streamed steps. W/tests/e2e/phone/mobile-shell-probe.mjs, mobile-file-open-cases.mjs + fixtures/probe-node-access.mjs: built server, free ports, temporary roots, health, fresh Chrome 390×844, pair by UI (never attach owner), nodes by grants, cleanup owned children and roots. Public APIs only. No writes to real application or Docker nodes.
- Auth: test sharing node only, TESTING.md installer and per-process gates. Not configured in shell; check designated endpoint, no real HOME, keychain, personal CLI login or .env keys. No substitution of scripted model for rates.

## Planned Cases

|API ID|Criteria|Reality|Kind|Boundary / steps|Why|
|---|---|---|---|---|---|
|API-01|AC-007–011,013,014,018; QR-002/3|No user sequence|Reused|IMP-01–04,07 (catalog),12,14|contract, ownership, runtime and gates unchanged except feed import tidy|
|API-02|AC-001–009,015–017; QR-001|No user sequence|Reused|IMP-05–09,15–21|use latest strip, feed and sender results where earlier cases overlapped. e597300efe..38103f05db ticket only. No app-stack claims|
|API-03|AC-001–003,010,012|No user sequence|Temporary Probe|Designated vault reachability and disposable CLI prerequisites|No sign-ins or provider keys from elsewhere; local preflight|
|API-04|AC-011,013|No user sequence|Existing Test|collaboration + team contract tests; others scripts and core|downstream schema importers and mandatory checks|
|API-05|AC-001–018|No user sequence|Existing Test|server prepare/build, others server and web, targeted MCP/history integrations; conversation-order and native-input-history|constructor and delivery neighbors|
|API-06|AC-009,013; QR-002|No user sequence|Existing Test|changed credential-free server E2E, origin gate, agent tools JSON lists|real consumers|
|API-07|AC-013,014|No user sequence|Existing Test|team-tools-real-runtimes against local model, isolated accounts|real launch/discovery; not live inference|
|API-08|AC-001–009,015–017|No user sequence|Existing Test|demo build, server and phone builds; native-video-node ready + stop|new socket; production bundle; last is harness not video assertion|
|API-09|AC-001–018|No user sequence|Existing Test|fresh checkout desktop job + engine / terminal probes|presentation contracts, new imports|
|API-10|UC-008,009 AC-012; UC-001,006 AC-001,010|No user sequence|Durable|gated measurement three repeats per runtime, ask/restart/answer on each|release texts and rates; not covered by prototype|
|API-11|UC-001,006 AC-001,004,009,010,015|Passed|Durable|paired phone / owner: missing, pick multiple, text, omit optional, restart and submit; check next input and remote close|production send and restoration|
|API-12|UC-013 AC-003,004|Passed|Durable|open each file, Back, request changes; approve, missing file|actual viewers and replies|
|API-13|UC-002 AC-002,004|Passed|Durable|Show named computer, missing view, Done; also no Show|owned computer or emulated engine|
|API-14|UC-003,004 AC-005,007|Passed|Durable|replace a question, send partially filled answers with box|combined single message|
|API-15|UC-005 AC-008 D-14|Passed|Durable|follow hand to older call in long chat, navigate latest, wheel during earlier page, retry|real feed and window|
|API-16|UC-005,010,015 AC-008,009,018|Passed|Durable|follow agent + Team delegation marks, Project and hidden rows, retire via archive/delete/close/remove, compare status|run tree and lifecycle on both surfaces|
|API-17|UC-014 AC-016|Passed|Durable|pair two nodes and answer peer via card and chat|peer stream not local feed|
|API-18|UC-001 AC-006|Passed|Durable|navigate from a draft, lose connection then retry; refused admission|delivery notice and recovery|
|API-19|UC-001 AC-017|Passed|Durable|send while busy with another client watching|ack vs read|
|API-20|all|No user sequence|Existing Test|both typechecks, catalog, guards as needed, hygiene, licensing, ticket cycles and secret scan|post-test gates|
|API-21|UC-001,006 AC-001,010|Passed|Temporary Probe|Narrow offline version of live suite ask → restart in-process studio → use answer|Isolate in-process harness before live access and while build load limit applies; not built node proof.|
|API-22|UC-001–002,013 AC-001–003|Passed|Temporary Probe|isolated Electron against own test node using TESTING.md window setup; repeat cards and real viewers, missing review file|desktop validation supplement to 11–13; app-specific CDP run not a second shared suite|

### Reality checks

|ID|Sequence and actor's purpose|Coincidences|Script or delay / real timing|Verdict|
|---|---|---|---|---|
|11|Person returns to a waiting agent after restart on phone and answers while desktop open|0|stop/start at idle, real pairing, scripted questions; no time bound on reply|Passed|
|12|Reviewer checks two drafts and approves or requests edit; one may have moved|1 file removed|scripted requests, actual viewers, normal time to read|Passed|
|13|Person opens screen to perform action and confirms; screen may have gone|1 computer gone|named owned computer, no simultaneous failures|Passed|
|14|Worker revises question as work proceeds; user answers in own words|0|two scripted calls, no human race|Passed|
|15|Lead asks, then handles updates from colleagues. User follows mark later; reads while older page in flight or retries a failed load|0, or 1 failed load|script later agent messages/steps; bound page delay to seconds as on slow link; no intervening user message|Passed|
|16|Person sees delegated work waiting; follows folded rows, or retires work no longer needed; manager checks status|0|separate roots per retirement, normal actions, no timing race|Passed|
|17|Person opens delegated worker on peer to answer; can also use composer|0|paired peers, independent questions, no artificial overlap|Passed|
|18|Person checks another chat before replying, finds node unreachable or refusing and retries|1 per variant|separate failures during send, as in TR-007/019; no stacked failure|Passed|
|19|Person answers promptly while agent finishes turn; his other device is open|0|keep scripted turn active for reply, seconds as for a writing agent|Passed|
|21|Server-only rehearsal of 11|0|AGY script and in-process restart; no provider call|Passed|
|22|11–13 on desktop, no restart; reviewer opens two files then opens another after a colleague removes it|1 file removed|scripted requests, real window, user timing|Passed|

## Durable changes, ambiguities and remaining work

Add API-10 in B/tests/e2e/user-action-requests (prototype was not a regression suite); API-11/12/14/17 in W/tests/e2e/user-action-requests via mobile-shell-probe, update catalog. Extend AGY test fixture to stream its real tool call as eager, not just text. Standalone diagnostic journeys for machine-specific desktop, computer and network conditions. No removals. Escalate live access if unavailable; no behavior ambiguity. Progress log required. Group evaluation after runs.

Refinement before API-07/15: add request_user_action to the scripted discovery query only (not the configured tools), examine offer as direct or discoverable per D-1–5. Narrow runs by runtime group, one file, offline. Make 15 durable too in the phone probe's desktop companion (shared long collaboration setup and fresh views).
API-13 refinement: use durable owned fixture RFB mode from MSP-996. Add manager's usable list only for matching temporary probe run, not an authorization proof. Fixture returns to list and restores same computers before the rest of the 996 cases.
API-05 Needs Update: B/tests/architecture/others/application-framework-boundaries.test.ts exact registration list predates user_action (13 vs 14). D-3 and design-spec.md startup/agent-tool-loader.ts mapping require this registration. Keep exact exhaustive assertion, add the 14th; no relaxation. API-07 keep discovery query and assert observed direct/discovered name, recheck after addition.

API-18/19 refinement: durable phone case with stop wire loses exactly one send and lets the client recover, plus phone submits while owner watches the scripted agent finish its turn (~12 s). Rejected delivery also via IR-002 sender assertions. API-05 load affected order (narrow sets first). Heavy checks not yet available: load >20 throughout 14:55–15:03 after elevated earlier readings. Requested host evidence decision, continue independent work.
SR-014 DEC-020 c803b53697: explicit user authorization through Solution Designer to run heavy checks even above 20 on this Mac for 1016 only. Retain worker caps, serialization, lower load rechecks on timing issues and no interference. DEC-019 still pending.
API-17 probe correction: B/src/agent-collaboration/execution/remote/run-agent-access.ts remoteOwnerUserMessage deliberately prefixes the origin for the recipient. Assert the exact prefix plus the form or chat message. Screenshot immediately after tap in first attempt caught a CSS transition, settle before capture.
API-16 probe correction: manager needs get_agent_status explicitly (not auto-offered); read structuredContent, not duplicate text plus structure. API-18: MSP-86 already recognizes the logged MessageNotDeliveredError on deliberate loss. Only the exact expected notice for 1016-7 during wire loss is exempted.
API-16 extra real-use checks (row 16): desktop follows a request beyond the list limit, stops that run, then retires it while its phone is open. Separate requests for delete and archive. Use the actual Archive and Delete confirmations, not state mutation. Look at both the lists and the open chat; see AC-009 vs D-7. Add one task closure and removed member on probe-owned roots (using public calls). No additional coincidence.

## Group Evaluation

Rechecked with pnpm test-catalog:files on the union of 44 feature groups and compared against the test changes from the merge base. IR group conclusions stand; API adds two files to the new group and corrects one inventory in mandatory others. No removal or move.

|Touched group|One feature? Why / comparison with IR|
|---|---|
|user-action-requests|Yes, 8 vs IR's 6. Validators, lifecycle, card and end-to-end workflows all concern asking a user. Keep model behaviour here rather than duplicate per runtime.|
|stream-contracts|Yes, public request parsing joins the other message shape tests.|
|work-journal|Yes, tool event conversion still drives journal entries.|
|autobyteus-runtime|Yes, host factory and native tool resolver tests concern one backend.|
|claude-runtime|Yes, account-independent options and gate stay in Claude launch.|
|antigravity-runtime|Yes, the eager step and transcript test the same AGY adapter.|
|agent-tools|Yes, initialization and observed lists verify the tools host.|
|collaboration|Yes, status belongs beside the delegations it describes.|
|projects|Yes, the project task rows are project-specific filtering.|
|app-runtime|Yes, same-name handling and host isolation belong with app dispatch.|
|agent-runs|Yes, receiving messages on an existing context is agent lifecycle.|
|teams|Yes, the real-program matrix exercises member tools: it must see the implicit offer without adding it to the Team and it checks Team settings changes separately.|
|orgs|Yes, restored stream shape and member sends belong with Org routing.|
|run-history|Yes, the affected setups read, archive, or delete history.|
|streaming|Yes, input acknowledgements and command events stay on the corresponding stream.|
|run-list|Yes, the hand's propagation depends on list folding and listing rules.|
|conversation-view|Yes, openings, scrolling, prepend and retention are one conversation surface.|
|phone|Yes, shared production shell and standalone screen fixture remain phone-specific. Imported feature case file itself goes in user-action-requests.|
|server-lifecycle|Yes, the registration step is part of startup.|
|composer|Yes, the box owns the typed message and submission controls.|
|restart-resume|Yes, resending into a restored session concerns recovery.|
|node-access|Yes, centralized owner/phone permission tests concern access.|
|skills|Yes, fixture changes do not change the skill availability scenarios.|
|others|Special mandatory set, not a feature. Existing global architecture inventory spans registrations; update one row, do not move it to the request feature.|

## Round 2 — CRR-004, 0c68d20f6e

Reopen API-F-001 first. SR-016, DEC-021/022 D-15, ARCH-REV-004, IR-003, SR-017 DEC-019. Independent diff 2c292a393a..HEAD: history, workspace grouping and archive, run tree and delegated visibility, composition and supervision, operation and schema. Reuse round 1 unaffected results, replace lifecycle checks with IMP-22–29 and below; no new application, package, prompt, desktop-shell or provider changes. Groups: same prior union; IR-003 touched groups stay coherent per prior table and implementation-handoff IR-003. Additional AC-019 supported normal UC-016. Existing MSP-1016-10 Still Valid unchanged. Live suite Needs Update: explicitly select signed-in auth independent of the test vault. DEC-020 applies.

|Case|Boundary and proof|Reality check|
|---|---|---|
|API-16|AC-009/010: unchanged 10 before other cases, then extend through real paired production UI for Team and delegated child with phone open, check absence after restart; task hiding and return across peers|Passed: independent normal stops, archive on another device, then restart, no forced races. Scripted requests; distinct Task close then reopen via delegator.|
|API-23|UC-016 AC-019: group archive, visible message, retained working delegate's parent, successful rows gone, repeat refusal|Passed: active delegated work while owner tidies stopped runs, sustained fixture turn to allow ordinary clicks, no concurrent fault|
|API-03/10|DEC-019, explicit signed-in gate and 30 fresh chats plus restart per CLI, isolated service data, one runtime at a time, no credential output|Same cases, normal ask, restart, answer; no forced model response, no races|
|API-20|Clean candidate checks, typecheck changed suite; reuse IMP-28 W if no TS consumers change|No user sequence|

R2 elaboration: new durable W/tests/e2e/user-action-requests/mobile-archive-cases.mjs in existing feature group (runner dispatch via phone). 12: real delegator closes beta's Task then TODO and send_message_to to reactivate it; live beta owner subscription must first lose and then regain the same request, not a reread of the backing file. 13: worker doing a long check (fixture HOLD_TURN) while its delegator and two siblings are stopped. Read actual GraphQL and toast for both attempts. 14: two separate root types archived by clicking desktop controls; real child hand then open chat on paired phone and a live owner subscription. Restart alpha with another unanswered root as control to exclude a still-loading list. None injects an error. Recheck 1, 4, 9 and 11 for affected lifecycle semantics. No additional application data or private service needed.

R2 API-09 Required: generated/graphql.ts changed for the group mutation, an explicit TESTING.md fresh-start trigger. Same release-desktop.yml and local unsigned arm64 build as R1 in a new no-local clone (not publication). Replaces W typecheck and package evidence; API-22 UI evidence remains scoped to unchanged control flows, with desktop Workspaces mutation verified in b. Server typecheck redone in 20.
API-23 on visual check: first DOM assertions and mutation IDs passed but screenshots caught the toast transition and the previous message. Strengthen durable proof to require the exact text at full opacity inside the toast container, and let the first toast dismiss before the second action. Repeat 13 alone to capture both, no behavioral change or different delay to any server calls.

## Round 3 — CRR-005 / CR-006

Local Fix to test documentation only. Keep the 14 real-use scenarios, IDs, groups, reality checks and verdicts unchanged. Add a case index with ACs to the request, archive, computer and probe headers. API-20: verify the four executable bodies are unchanged, parse each with Node and run the test catalog. Reuse API-REV-002 and the reviewer's joint computer-stack run (CRR-005-996-stack.txt); no behavioral rerun or model spend.
