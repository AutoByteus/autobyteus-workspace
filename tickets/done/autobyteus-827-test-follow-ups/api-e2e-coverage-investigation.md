# API/E2E Coverage Investigation — autobyteus-827
Round 1, direct Small/Low. SR-003 requirements-doc.md and design-spec.md, solution-revision-record.md, handoff-solution-designer.md, investigation-notes.md and probes/, follow-ups.md; findings-on-moved-items.md excluded.

## Independent Group Pick
Initial SR-002 pick, historical only (current pick below). Before reading the handoff plan; TEST-CATALOG.md.

| Group | Reason | Rule |
|---|---|---|
|teams|admit messages after stop|4|
|orgs|preserve member selection|4|
|collaboration|restore admission and S19|4|
|remote-collaboration|owner command, paired closure|9 composition screen|
|agent-runs|turn failure record, shared demo helper|4,7|
|streaming|Team error frame, history stream|4|
|run-history|terminatedAt|4|
|run-list|removed mocks|4|
|app-runtime|application Team reopen|4,9|
|phone|demo probes|4,7|
|conversation-view|turn presentation|4|
|antigravity-runtime|slow CLI regression|—|
|others|native harness and global rules|always, 7|
|migrations|order|9|
|app-pages|SDK chat probe|—|
|projects|DONE|9|
|nodes|peer controls|9|
|server-lifecycle|composition screen, no startup change expected|9|
|autobyteus-runtime|input queue|—|
|restart-resume|end stamp consumer|—|

Union with implementation-handoff.md IR-001 (implementation-revision-record.md): all above Both. Implementation only: app-sdks (keep; test the hosted part via app-pages, no package change), team-org-definitions (construction only; keep, no definitions change). No independent architecture/source review or prior delivery/API revision: N/A. No rule 1 input change; 3 search across tests including gates (service constructors, restoreForInput, resolveManagedTeamRun, failed materialization, removed hydration/capture names, demo helper) confirms no obsolete loss assertion: direct root still must refuse, service selection now unchanged too. Rule 7 reaches five demo consumers, no unrelated caller of the native test. Unpicked: other engines, tools and prompts unchanged; no account, auth, platform, file, model, UI or release changes outside named features.

## Behavior, surfaces & existing coverage
|UC/status|Upstream and actual boundary|Inventory decision and risk|
|---|---|---|
|003 Passing through|D4 peer lifecycle|Story §5.1 now waits on B. Still Valid: CM-6/7/10, paired closure, report refusal; slow process not represented by ordinary CLI.|
|004 Passing through|D5 native FIFO through web presentation|Replacement native-accepted-input-history and RunListRow.agent / AgentRunTaskRowsDisclosure after stale mock removal Still Valid. No change in state or renderer.|
|005 Passing through|D6 mobile browser|Crawl + helper updated; sheets/upload/final/turn-failure-demo Still Valid. Need real content and mutation sensitivity.|
|006 Passing through|D7 SDK renderer|Updated message-box probe Still Valid: real zoom and scrollbar; need version rejection.|
|007 Passing through|D8 registry|Still Valid: registry controls and migration units. No migration/release recording.|
Other selected files Still Valid but out of affected execution paths (no payload, constructor, startup, definitions, media or connection change). Persisted transition Not Affected per design/IR: same reader and index; observe end reset. No schema, identity, permission, external provider, Electron lifecycle or shell change. No compatibility branch. No contrived or unlisted product scenario.

## Discovery / setup
Worktree /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-827-test-follow-ups; f547dadce7...21719fbc10. Root AGENTS.md, DESIGN.md rules 6/11/12, TESTING.md (only guideline), TEST-CATALOG.md; autobyteus-server-ts and autobyteus-web AGENTS.md, README.md, package.json, vitest.config.ts/mts; root package.json; server docs/design/collaboration_model.md, tsconfig.tests.json and scripts/integration-test-prerequisites.mjs. No fresh-start input: native suite standalone outside compiled gates; no new workspace dependency in compiled code. Dependencies prepared upstream. No credential required. No instruction conflict.
- Node 22, pnpm. probes/check.sh (env -i temp resolved HOME, PATH,TMPDIR,LANG), scripted RUN_AGY_FAILURE_E2E=1 and absolute ANTIGRAVITY_CLI_COMMAND. Vitest run --no-watch, one worker; occupied host: single narrow selections, bounded concurrency, lower priority. Server harness owns fresh data, launch credential, random ports, GraphQL definitions, pairing, streams and teardown. Check step comparisons, refusal and teardown. Rebuild before built checks.
- Browser probes own local fixture servers and fresh headless Chrome; demo build first; default results set aside/restored, fresh outputs; no user app. No full desktop journey: no product change, browser checks target existing web artifacts. Keep sanitized excerpts; no build or probe output staged.

## Planned Cases
|ID|UC/AC (REQ in requirements trace)|Reality|Kind and boundary|Action and reason|
|---|---|---|---|---|
|API-01|004/007 AC4,5,8|No user sequence|Reused|IMP-03–05,10–11,14,18: no later change to exercised paths, checks include headers/counts|
|API-05|all|No user sequence|Reused|IMP-19–26 parity, units and cheap gates incl. cycles --ticket (no source delta); secret scan after evidence commit|
|API-06|003|No user sequence|Existing Test|test:integration:prepare including server build|
|API-07|all|No user sequence|Existing Test|others: architecture/unit except migration boundary reused, integration, core setup, scripts, web others, conversation-order; native via 01. Native-video-node is a device stack launcher not an assertion; out of scope.|
|API-08|003 AC003|UC-003, as written|Existing Test|§5.1 ordinary|
|API-09|003 AC003|UC-003, as written|Existing Test|§5.1 slow-stop-agy.sh|
|API-10|005 AC006|No user sequence|Existing Test|build:mobile-web --demo|
|API-11|005 AC006|UC-005, as written|Existing Test|test:e2e:mobile-demo four probes, three sizes|
|API-12|005 AC006|No user sequence|Temporary Probe|plant extra can't in page; real checker, remove mutation|
|API-13|005 AC006|No user sequence|Temporary Probe|plant blank DOM; real checker, remove mutation|
|API-14|005 AC006|No user sequence|Temporary Probe|make Messages empty across crawl; require missing populated-run finding. Mutations test the tests once only per D6.|
|API-15|005 AC006|No user sequence|Existing Test|turn-failure-demo helper consumer|
|API-16|006 AC007|No user sequence|Existing Test|test:e2e:application-chat-message-box default|
|API-17|006 AC007|No user sequence|Existing Test|same explicitly old Chromium|
|API-18|all|No user sequence|Existing Test|pnpm check:module-cycles --ticket: origin/personal advanced after IMP-26; verify new target, keep base fixed.|

## User decision, 2026-12-29
Refusal remains correct. Solution Designer withdrew D1–3. API-02/03 removed (AGY reverted in 2703508359); API-04 cancelled, no Org probe retained. Original independent pick stands for provenance only. No lasting coverage addition or removal by API/E2E. No user sequence beyond listed UCs. API-05 cheap gates to be reused from revised implementation, cycles after final source. Defer server until revised handoff. Continue independent checks on unchanged probes (API-16/17) to fresh output dirs, before build. Progress log required.

## Current basis and SR-003 independent group pick (before IR-002)
Requirements, design, decision, handoff and solution history at a1233f9921 supersede SR-001/2. Small/Low, direct. UC-001/002 Passing through: refusal unchanged on both entries; no product coverage requested, no test of waiting. User lifted hold once withdrawn. Diff f547dadce7...21719fbc10 only eight test/doc paths, no product or gate input. No behavior changes. RSK-001 addressed by deliberate slow process; not the Linux host.
- Keep collaboration (contract), projects (DONE), remote-collaboration, nodes and teams (paired termination), run-history (B row), antigravity-runtime (scripted CLI), autobyteus-runtime and streaming (FIFO and web service), run-list (specs), others (always, shared harness); phone and agent-runs (five demo consumers, rule 7); app-pages (SDK probe); migrations (order). No cross-cutting status, owner, startup or contract change now. app-runtime, orgs, restart-resume, server-lifecycle and definition paths no longer changed.
- Plan delta: API-07 exclude unrelated Team manager/service integrations after rollback; no other probe than demo relies on its check. No S19 model allowance edits. API-16 and 17 valid per design: git diff to revised head did not touch either SDK source or probe. AC001/002 withdrawn before any completed validation result. API-02–04 removed from plan and Cases, history only in progress.

Controls detail: API-12 prepend “You can't open this conversation.” to run list; API-13 clear rendered body; call real helper check on each in all sizes. API-14 temporary copy of crawl selecting only Messages in menu, replacing populated lists with the empty-view paragraph in the DOM before checking/counting. Retain all runs, sizes, real selectors and final assertion. No tracked changes. API-08/09 compare expected refusal via story settle and reference patterns to INV-10; use contract order (S23/24 before S16).
- Union after IR-002 plan: Both except nodes (API only; pairing exercised in API-08/09), conversation-view and app-sdks (implementation only: native presentation and ready-made hosted chat via API-01/16/17, no dedicated product/package change). No group missed. Stale tests: only withdrawn waits, original files identical to base; preserve D4–D7 tests. Reuse IMP-19/20 for parity and restore/root checks. No independent review, no API or Delivery re-entry. Proceed on revised package.

API-08 first attempt: FU-002. readProcessTable in the existing AGY ownership check exceeded its 2 s limit even on retry (node A stack). Separate ps status call also took over 30 s. No command reached S19. Keep product and test unchanged. Repeat only §5.1 on a responsive host with ordinary scheduling; collect process-table latency in preflight (no user sequence). No timeout or expected difference changes. Sequence other targeted checks first.

API-11 interruption: the application update stopped the aggregate command before its third crawl size completed; isolated first run output and restarted only the incomplete command on the same demo build. No change to tests, failure criteria or execution paths.

## Group Evaluation — SR-003 final scope
Independent review of the complete pnpm --silent test-catalog:files inventories plus the executed tests. No new feature, test move, deletion, or group split required; aligns with IR-002.

|Group|Files|Judgment after execution|Comparison|
|---|---:|---|---|
|collaboration|159|Still one feature. The story is delegation, communication and Task closure across runs, like the closure fence, message tools and delegator views; pairing is setup.|Agree|
|run-list|57|Still one feature. Agent rows and Task disclosure are part of the list/tree projection, navigation and visible status, not conversation hydration.|Agree|
|phone|110|Still one feature. The crawl, sheets, upload and final probes drive the same mobile shell/views as the phone cases, with demo data instead of a paired node.|Agree|
|app-pages|84|Still one feature. The probe mounts the ready-made page chat and checks layout/controls, alongside other hosted-page UI tests, not SDK distribution.|Agree|
|others|59|Cross-cutting exception. Native history, like conversation order, exercises both halves of a workspace integration. The remaining helpers/guards include one device stack launcher, not a standalone test.|Agree|
|antigravity-runtime|63|No net change; CLI-specific lifecycle, failures and runtime variations still belong together.|Agree|

No further durable edits: implementation's repairs are directly exercised. Initial wait assertions were withdrawn, not retained as compatibility behavior. No unresolved issues for the five items. FU-002 concerns a separate AGY stop failure before S19. No expanded scope.
