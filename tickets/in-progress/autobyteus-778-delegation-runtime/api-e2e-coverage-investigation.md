# API/E2E coverage investigation — autobyteus-778
Round 1, initial CRR-002 Pass → API-REV-001. No prior API round, merge or delivery. Current basis here: requirements-doc.md, investigation-notes.md (E1–11/P1–2 and A series), solution-revision-record.md SR-007, design-spec.md DS-001..007, handoff-architecture-review.md, design-review-report.md + architecture-review-revision-record.md ARCH-REV-004, implementation-handoff.md + implementation-revision-record.md IR-002 and code-review-report.md + code-review-revision-record.md CRR-002. Contract prototype supporting only. No UI supplement. See follow-ups.md FU-001..003 for excluded work. This file is the current plan; history in api-e2e-revision-record.md.

## Current basis, supported scenarios and changed behavior
DEC-007..010 supersede swap and partial routing. Every explicit local choice disables routing for the entire start. Test configured and catalog admission; do not infer user intent, test swaps, delegate an Org, change existing runs or promise future credit. No unlisted use case.
|UC|Status|Scope, boundary and proof|
|---|---|---|
|001,002|Changed|REQ-006 focused report and visible local team only; no widening full/peer reads. Verify native + scoped MCP, including unset members.|
|003,012|Passing through|REQ-007..008 routing on/off, subwork, saved Task and restart: inspect decisions, stored rows, later member activation and old data.|
|004,005,007|New|REQ-001..004,007 agent, whole, named and combined override with and without routing; verify actual first session, member overrides and no router.|
|006|Removed|Never shipped. No swap test to preserve; strict unknown fields.|
|008|New|REQ-004..005 all-or-nothing including missing runtime service on standalone application host, signed out and paid zero vs blocked. Correct after refusal.|
|009|Changed|REQ-008..009 settings and conversation card, historical source, localized keyboard/touch, no invented rows.|
|010,011|Changed|REQ-001,008 new peer result vs exact existing assignment, both refuse explicit choice before side effects.|
|013|New|REQ-010 and REQ-009 skill-guided reads and delegation without runtime in owner message.|

## Surfaces, existing durable coverage and validity
Server paths relative to autobyteus-server-ts/tests. No auth, worker or Electron-specific change. Existing auth/session still exercised by real scoped MCP, node pairing and app.
|Surface and files|Decision|Residual gap and action|
|---|---|---|
|Backend unit/agent-collaboration/{delegation,collaborators}, unit/agent-tools, unit/available-agent-runtimes, unit/llm-management, unit/remote-collaboration|Still Valid: parser, no-start, grouping, defaults, live-report fixtures and CR-001/003 source and key errors|Run joined server path. Check no service, credit fixtures, reads.|
|Transport integration/agent-tools/mcp/delegation-runtime-schema.integration.test.ts|Still Valid: actual SDK sessions but stops before launch|Add durable server journeys; temporary CLI probe for vendor-specific acceptance, no paid inference.|
|Distributed e2e/remote-collaboration/remote-delegation-two-server.e2e.test.ts, e2e/projects/task-existing-copy-assignment.e2e.test.ts|Still Valid: peer tool pin corrected by CR-002, lifecycle and assignments|Verify corrected pin and returned launches; no protocol change.|
|e2e/model-routing/model-routing-delegation.e2e.test.ts|Needs Update: valid no-choice assertions; lacks explicit path and launch assertions|Extend the scripted real node suite (API-02).|
|Persistence and lifecycle: e2e/projects/{delegated-launch-config-defaults,delegated-team-lazy-member-activation,delegation-forest-restore}*, unit/agent-collaboration/delegation/delegator-source, contract packages|Still Valid: origin union additive. Directly Usable — No Migration (design §Persisted Data, handoff §Task design health)|Check stored old default and new chooser using same tree and history readers, later start after restore.|
|Renderer web components/{conversation,run-settings}/__tests__ and utils/__tests__, mobile-activity-details-cases.mjs|Still Valid: component/witness, old result and Settings, mobile activity|Add durable production phone case; desktop browser/app real skill journey. No change to shell.|
No stale removals identified (including collaboration prompt snapshots); credentialed provider tests out of scope.

## Project execution discovery
Assigned /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-778-delegation-runtime, branch codex/autobyteus-778-delegation-runtime, a8d348cd22...8d75bef6ce (code d954513e5a). git diff --name-only shows collaboration-stream and team-stream contracts are build inputs; no GraphQL operation change. Fresh macOS build required. No build step changed. No closer testing guide.
- AGENTS.md, DESIGN.md rules 6/9/11–13, TESTING.md layers, fresh-start build, machine load, clean environment, phone bundle and browser probes; autobyteus-{server-ts,web}/AGENTS.md and README.md, root README.md and package.json; package scripts and server vitest.config.ts: Node 22/pnpm, Nuxt --run max 2 workers, server forks serial --no-watch. IMP-16 setup in place. No live secrets needed. No user app or data.
- Real node test harnesses (file headers in inventory): env -i PATH, resolved temporary HOME, TMPDIR; AGY fixture gate RUN_AGY_FAILURE_E2E=1 and absolute ANTIGRAVITY_CLI_COMMAND; scoped tool sessions, GraphQL definitions and fresh SQLite, wait for CONNECTED and recorded results, terminate sockets/servers and owned dirs. Built peer nodes require test:integration:prepare and current server build. One heavy run at a time; above 20 or two heavy jobs do narrower work.
- Desktop: docs/isolated-app-instances.md and TESTING.md. Use fresh packaged worktree build, isolated-app start --from-worktree, reported controlEndpoint, attach only to owned instance and test node. Assert DOM live and reopen and correlate result and tree; stop by instance id. Phone production probe owns node, credential, Chromium and ports; verify cleanup. No evidence credentials. No testing live provider accounts.

## Planned cases (progress log required)
|Case|UC / AC|Kind|Method and reason|
|---|---|---|---|
|API-01|001–013 / 001–009|Reused|IMP-03 contracts, IMP-10/11 web, IMP-12 guards/dist, IMP-19..21 latest checks. No change to web or contract since those checks, only ticket edits since d954513e5a. Earlier partial reds superseded.|
|API-02|001–005,007–009 / 001,003–007|Durable|Extend real MCP scripted model-routing file: discovery, invalid then corrected, whole/named, tree, first calls, no routing; verify existing no-input launches.|
|API-03|004,005,007,008,012 / 002–006|Durable|Scripted Codex recording, strict limits/settings, restore and native parity using server fixtures; add where missing.|
|API-04|003,009–011 / 005,007|Existing Test|Built gated two-server suite incl RC-26, new result, unchanged no-choice routing, project assignment/restore.|
|API-05|all|Existing Test|Both typechecks; server unit, integration:prepare + integration, built clean-env root test:e2e; Nuxt, conversation-order.|
|API-06|009,012|Journey|Fresh clone --no-local 8d75bef6ce or later validated revision, frozen install then release-desktop.yml unsigned arm64 build and packaged checks. Runner-only signing/other OS excluded.|
|API-07|004,005,007 / 002–004|Temporary Probe|Local real clients configured against scripted services, if feasible. Vendor binaries vary; design requires scripted clients.|
|API-08|009,013 / 008|Durable + Journey|Add MSP-778-1 to web tests/e2e mobile-shell, run whole probe, desktop skill journey. Compare per-member provenance, live/reopen, configured and old results.|
|API-09|all / 009|Existing Test|Descriptions, examples and docs compared with results.|
Proceed: yes. No reroute at intake. No testing-guideline change. Not tested/deferred: platform signing and paid inference as above. If load prevents required layers seek evidence decision; don't claim coverage.

DEC-011 (ee3fc2a0d6, requirements and solution record): no waiver. Return to build/typechecks/dist → whole gates → two-server → packaged desktop/phone and fresh build if 1-min <=20 and no other heavy run. API-03 adds tests/e2e/projects/delegation-runtime-choice.e2e.test.ts with collaboration-root-harness.ts; extend tests/fixtures/codex-usage-limit-app-server.mjs to record effort and simulate remaining paid credit without changing normal mode.
API-03N (UC-004, AC-002/008): add native parity to runtime/autobyteus-anthropic-stored-config-edit-launch.e2e.test.ts canned provider harness. Verify wire result and first-turn effort independent of scoped MCP (Still Valid AC-013 case; extend, not replace).
API-07 probe path temporary tests/e2e/projects/choice-binaries-778.e2e.test.ts. Reuse scoped AGY endpoint from API-03 harness, no paid inference: actual codex app-server local MCP tool RPC; claude -p with test-owned SSE stub. Inspect stored member settings. Vendor client acceptance only, not real provider or launch composition.

API-08S (UC-009/013 AC-008) durable narrow precursor to API-08: extend linked_skills in tests/fixtures/agy-failure-cli.mjs only for the test-skill trigger; scoped MCP steps use actual runtime and member report. Test via delegation-runtime-choice + add mobile-delegated-launches-cases.mjs to mobile-shell-probe. Prove real scoped results in stored window before testing card integration.

API-08S finding: real AGY stored toolResult has { provider_state: "DONE", output: receipt }, matching runtime/agy-mcp-tool-call-transport.e2e.test.ts assertions. Read this envelope when checking server data. Capture live event and compare with stored. API-08W: needs new durable regression at web/components/conversation/__tests__/ToolCallIndicator.spec.ts: mount observed successful AGY payload through buildToolCardPresentation, unwrapped positive control and wrapped negative (old call). A missing list on the valid payload fails AC-008 independent of packaged checks.
API-10: narrow new test diagnostics via IMP-13 TypeScript compiler pattern incl changed test paths. No full package equivalence.

Reroute trigger after execution: API-08W, AC-008. Real provider envelope (08S) missing on rendered card despite bare positive control. Local Fix recommended, implementation engineer; no requirements change. Pending heavy cases remain per DEC-011, mobile automation addition deferred to fixed rendering. No removals.
