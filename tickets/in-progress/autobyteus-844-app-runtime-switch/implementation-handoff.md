# Implementation Handoff — autobyteus-844 (switch runtime and model from an app's chat)

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: independent architecture review selected (Large / High); Pass, ARCH-REV-002 and 003, SR-006. Under the founder's rule of 2026-12-08 the Pass counts as his design approval.
- Requirements doc: `requirements-doc.md` (SR-002 with SR-003/005 clarifications)
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md` (SR-001..SR-006)
- Design spec (required on every route): `design-spec.md`
- Supplemental task artifacts: `product-design-request.md` (Product design approved SR-005), `prototype-844.patch`, `follow-ups.md`
- Design review report: `design-review-report.md`
- Architecture review revision record: `architecture-review-revision-record.md`
- Triggering rework: Code Review round 1, CRR-001 (Fail, Local Fix), `code-review-report.md` and `code-review-revision-record.md` at 48bbb1b7ff; CR-001, CR-002, CR-003.

## Current Implementation Summary

IR-002 (implementation-revision-record.md), ready for Targeted Delta Review of CRR-001. SR-006 / ARCH-REV-003 unchanged; API-REV, DR: N/A.

- CR-001: `conversation-switch-sources-composition.ts` now requires the Studio runtime report on each read. Both missing-owner reads reject alike; `resetsAtOf` logs the problem and returns an unknown reset. A missing report no longer looks like a successful lookup. Regression: `tests/unit/compositions/required-host-owners.test.ts`.
- CR-002: `AgentChatConversation` lives alongside the continue types in SDK `agent-chat/conversation-actions.ts`. The controller imports it from there; `agent-chat/index.ts` still exports it to apps. The reverse dependency on the controller is gone.
- CR-003: added the ticket-mode cycle report and dispositions, contract-dist result and other gate evidence below. No design, data, release or UI change.

Approved behavior unchanged from IR-001. No open decision. DI-1 resolved by SR-006: only the app switch opts into re-editing a pending selection against the displayed launch. Both member checks receive the rule via AgentRuntimeSwitchRequest.pendingSwitch (L-1).

- AutoByteus: /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-844-app-runtime-switch, branch codex/autobyteus-844-app-runtime-switch. IR-002 source delta 48bbb1b7ff..80858a3ec7; evidence 9a6876ef30. IR-001 source 50ec9899f4..6f396cbdb7. Server/contracts 373d1f092e; built-server regression d87210428e; panel, SDK, web 971448af50; exact capability assertion 1cd70f0570; two formatting edits 6f396cbdb7. Evidence committed in 4471e6b851. Reviewer-owned ARCH-REV-003 docs are present in this worktree as found; not staged by implementation.
- Lead Radar: /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-844-lead-radar, same branch name in its own repository, 20900be..81d0c87. No local paths in manifests. Use the SDK overlay described below until Delivery changes the versions.

## Routing Classification (Mandatory)

- Task size: `Large`
- Architecture risk: `High`
- Design classification section / evidence reference: `design-spec.md`, "Task Size And Architectural Risk"
- Classification confirmed: cross-package API, binding lifecycle, execution and shared claim paths, plus two separately released projects.
- Selected route: `Code Review`, Targeted Delta Review. IR-002 does not change size or risk.
- Lightweight implementation self-review completed for the direct route: `Not Applicable`
- New design impact or escalation trigger: none after SR-006.

## Reviewed Behavior Implementation Trace

| Behavior | Production path and outcome | Local evidence |
| --- | --- | --- |
| UC-001, UC-004 | Conversation page read with version=2 → failure facts from replay and claims → validated SDK history → usage limit/reset or ordinary error. Live ERROR settles from history; the event contract does not change and no resubmit is offered while waiting. | IMP-04, 06, 08, 12, 14 |
| UC-002, UC-005 | switch-options → ConversationSwitchOptions → shared switchableModels (also web) → SDK model-picker. Runtime groups, excluded failed launch, suggestion, Thinking, empty path. Selection flows through switch then continue; model-change and label-only continue notices are stored rows. | IMP-04, 06, 08, 09, 12, 14 |
| UC-003 | Continue without switch → reopen/connect or app handler → binding continuation queue → FailedTurnContinuation/TurnFailureClaims → notice, not user input. | IMP-06, 07, 12; same-runtime reset on a built node still downstream |
| UC-006, UC-007 | Queue and launch/open-failure checks; same claim across callers. SDK shows refusal, preserves refused pick or reports committed switch without continuation; only latest open failure gets actions while idle. | IMP-04, 06, 07, 12; concurrent device proof downstream |
| UC-008 | AgentChatConversation.continueTurn → Lead Radar continueChat → search queue → optional switch → open work → reopen/follow → continue. Failure closes only work this action opened, not another device's. No custom sender is bypassed. | IMP-06, 07, 08, 15 |
| UC-009 | Member address authorized and mapped to memberRunId → Team root switch without post → member continuation. Team remains live or is restored. | IMP-04 TM-01/02, 12 |
| UC-010, UC-011 | Default server response remains v1; older host ignoring version returns v1 → SDK's unchanged validator → old failure display, no header model. Capabilities optional. | IMP-04, 06, 12; actual release pair checks downstream |
| UC-012 | Refused send retains input and Try again; it is not a failed turn. | IMP-06 |
| UC-013, UC-014 | Header uses current launch or hides when empty. Switch while idle via page route (no input), no change to app defaults, pending selection editable, hand-over at next activation. Working header is text only. | IMP-04 SW-03/05/06/07, 06, 08, 12 |

## Design Health, Compatibility and Persisted Data

Shared Structure Looseness; Refactor Needed Now, implemented as reviewed. Split notice-only from switch-capable targets, made the switch notice nullable, used the existing binding queue, moved runnable-model selection into presentation contracts and removed the local web rule. No new compatibility shim or legacy mechanism: v1 is the approved independent app release boundary (DESIGN.md rule 9); current shared structures use distinct entry/page types. No dead code identified in scope or new follow-ups. No deviations. DI-1 was routed to Solution Designer before implementing re-edit. Design-spec persisted-data decision: Not Affected. No schema or migration; existing launch, pending switch, notices and claim traces (IMP-04).

Rechecked size: touched source files ≤500 nonblank lines including comments (supervisor 499, orchestration host 498, panel view 446). Split picker, controls, action mapping and card/header drawing instead of shipping one prototype file. The picker and card/header modules each have a single UI responsibility; queue coordination stays in the continuation service, not in routes.

## Environment Or Dependency Notes

Lead Radar 81d0c87 was typechecked, packed, rendered and unit-tested with SDK source 971448af50. Its dependency tree came from npm ci --include=dev on the identical package-lock.json (cmp, test clone); copied only the built dist contents of application-{sdk-contracts,frontend-sdk,backend-sdk} over their corresponding installed directories under node_modules/@autobyteus. Installed devkit 0.4.2 packs the application. IR-002 refreshed only the frontend SDK from 80858a3ec7 and rechecked Lead Radar 81d0c87 types (IMP-15); contracts and backend SDK code unchanged. This is not a published-package check. An npm ci resets those overlays. Per design step 6 (4e72899391), Delivery owns the AutoByteus beta first, four-package 0.5.0 bump, minimum and compatibility row, publication, then Lead Radar ^0.5.0 manifest and lock, rebuild and verify before release/listing. Include the widened readConversation result type in the SDK release notes. No releases or pushes here.

## Test Impact Plan

Written before the first code change, on `66ca57c837` (branch merged with `origin/personal` `1100d70291`).

### Picked groups

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `app-runtime` | binding continuation, orchestration host, execution scope, capability protocol, conversation service and mapper, standalone host | 1, 9 |
| `app-pages` | new page routes; `version=2` read; built-server app-chat tests | 3 |
| `app-sdks` | SDK contracts (optional methods, v2 types), frontend SDK client and chat panel | 3 |
| `app-config` | search hit: the standalone host e2e reads the conversation routes | — |
| `runtime-switch` | switch without a notice (standalone root and Team member) | 3 |
| `agent-runs` | run access and supervisor input; web `services/runContinuation` | 1 |
| `collaboration` | `FailedTurnContinuation` target type split | 1, 3 |
| `teams` | Team member switch; a supervisor input | 1 |
| `orgs` | a required supervisor input; Org units use the standalone root's switch | 1 |
| `llm-providers` | new `model-routing` switch-options service | — |
| `stream-contracts` | `switchableModels` moves into agent-presentation-contracts | 3 |
| `server-lifecycle` | both compositions pass the claims | 9 |
| `conversation-view` | the main failed-turn card and picker read the moved rule | 3 |
| `run-history` | catalog kind 1; an integration test builds the orchestration host | 1 |
| `migrations`, `projects`, `remote-collaboration` | catalog kind 9 (server composition). Their tests stay `Still Valid`: the composition change passes one existing object, which the server typecheck and a built-server start prove | 9 |
| `others` | every ticket | — |

Unaffected areas:

- Runtime adapters, their availability and prompts unchanged (the switch reads and calls the existing lifecycle): every `*-runtime` group, `runtime-management`, `agent-tools`, `mcp-and-tool-lists`, `skills`.
- No change to what a run streams, records or reports: `streaming`, `token-usage`, `compaction`, `background-tasks`, `memory`, `memory-sync`, `work-journal`, `restart-resume`, `phone`.
- Feature not touched: `composer`, `run-settings`, `context-files`, `user-files`, `file-explorer`, `workspaces`, `terminal`, `agent-definitions`, `agent-packages`, `app-catalog`, `computers`, `node-access` (one permission test is a search hit, below), `remote-access`, `extensions`, `settings`, `updates`, `ios-app`, `android-app`, `desktop-shell`, `web-shell`, `message-gateway`, `ts-*`, `build-release`.

### Search

Command for each row: `git grep -l -F <name> -- '*.test.*' '*.spec.ts' '*.type-test.ts' 'autobyteus-web/tests/e2e/*' 'test-support/*' 'autobyteus-server-ts/tests/**'`.

| Name Or Owner | Tests Found |
| --- | --- |
| `ProcessRunSupervisor` / `createProcessRunSupervisor` | 2 architecture tests, `standalone-run-roots-fixture.ts`, `process-run-supervisor-ownership`, `org-units-remote-files-and-renewal`, `application-scope-session-renewal`, `required-host-owners`, 3 standalone-host tests |
| `ApplicationRunAccess`, `ApplicationExecutionScope` | `application-execution-scope`, `application-platform-runtime-isolation`, `application-scope-session-renewal`, 2 architecture tests |
| `ApplicationOrchestrationHostService`, `...ContinuationService` | 8 integration files (app backend, orchestration, computers, run-history), 3 host-service unit files, `application-run-binding-continuation-service` |
| `FailedTurnContinuation`, `switchAgentRuntime`, `AgentRuntimeSwitchRequest` | `failed-turn-continuation`, `failed-turn-continuation-composition`, `turn-failure-fakes.ts`, member, standalone-root and org-unit switch tests, `live-agent-root-of`, stream handler tests |
| `ApplicationAgentConversationService` / mapper | `application-agent-conversation-service` |
| `agent-conversations` (routes) | `application-page-agent-conversations`, `node-route-permissions`, 3 app-chat e2e, `standalone-application-configuration.e2e`, frontend SDK `application-agent-conversations` |
| `agentExecution` (capability, context) | `application-handler-context-factory`, `application-engine-context-capability-handler`, app-backend integration and worker tests |
| `agent-chat` | frontend SDK `agent-chat-controller`, `application-agent-conversations`, `typed-backend-calls.type-test.ts` |
| `switchableModels`, `nodeReadingCatalog`, `TurnFailureSwitchPicker` | web `nodeReadingCatalog.spec`, `TurnFailureSwitchPicker.spec`, `TurnFailureSegment.spec`, phone turn-failure cases, turn-failure desktop and demo probes |

### Coverage decisions

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| built-server e2e from `prototype-844.patch`, `tests/e2e/applications/app-pages/` | app-pages | Add | AC-001..AC-007, AC-010, AC-014, AC-015 | agent and Team, on a built server with scripted runtimes |
| built-server case: released Lead Radar 1.2.2 package on the new server | app-pages | Add (check, or e2e case) | AC-008 | installed apps read v1 unchanged |
| `application-run-binding-continuation-service.test.ts` | app-runtime | Needs Update | REQ-004 | `switchModel`, `continueTurn`, shared quiet end; idle-shutdown cases stay |
| new unit file for the switch sequence, if the service splits | app-runtime | Add | REQ-004, UC-006 | refusals and order |
| `application-orchestration-host-service*.test.ts`, `application-team-input-root-dispatch` | app-runtime | Needs Update / Still Valid | UC-009 | new host methods; existing cases unchanged |
| `application-execution-scope.test.ts`, `...-runtime-isolation`, `...-session-renewal` | app-runtime | Needs Update | — | run access gains two ports |
| `application-agent-conversation-service.test.ts` | app-runtime | Needs Update | AC-001, AC-007, REQ-008 | v2 cases; v1 assertions stay unchanged |
| `application-handler-context-factory`, `application-engine-context-capability-handler` | app-runtime | Needs Update | REQ-006 | two operations |
| `application-page-agent-conversations.test.ts` | app-pages | Needs Update | contracts A–D | new routes and `version` |
| `node-route-permissions.test.ts` (NAS autobyteus-789 case) | node-access | Needs Update | REQ-011 | new page routes are the page's, phone included |
| `process-run-supervisor-ownership`, standalone-host tests, `standalone-run-roots-fixture.ts`, other supervisor builders | agent-runs, server-lifecycle, app-runtime, orgs | Needs Update where they build the input | — | supervisor requires the claims |
| `failed-turn-continuation.test.ts` | collaboration | Needs Update | REQ-005 | a notice target without a switch |
| `team-member-runtime-switch.test.ts`, `standalone-root-runtime-switch.test.ts` | runtime-switch | Needs Update | UC-009, UC-013 | `notice: null` switches without posting |
| `org-unit-runtime-switch.test.ts`, `live-agent-root-of`, stream handler tests | runtime-switch, server-lifecycle, streaming | Still Valid | — | they pass a notice |
| new `conversation-switch-options` unit test | llm-providers | Add | AC-004, AC-011, REQ-003 | options, exclusion, settings, suggestion |
| new `switchable-models.test.mjs` in agent-presentation-contracts | stream-contracts | Add | REQ-003 | the rule moves here |
| server and web type tests: each report satisfies `RuntimeModelsReading` | llm-providers, agent-runs | Add | AR-003 | a report change that breaks the rule fails to compile |
| web `nodeReadingCatalog.spec.ts` | agent-runs | Needs Update | REQ-003 | rule cases move to the package; the web mapping stays |
| `TurnFailureSwitchPicker.spec`, `TurnFailureSegment.spec` | runtime-switch, conversation-view | Still Valid (run) | 83 REQ-009 | same list from the moved rule |
| phone turn-failure cases, turn-failure probes | phone, agent-runs | Still Valid | — | main card unchanged; covered by the two specs above |
| frontend SDK `application-agent-conversations`, `agent-chat-controller` | app-sdks | Needs Update | REQ-001..003, REQ-009, REQ-012, AR-002 | card, picker, header, four `switchingOffered` cases, old-server double |
| sdk-contracts, backend SDK, devkit and sample-app tests | app-sdks | Still Valid (run) | REQ-008 | additive optional members |
| `turn-failure-continue-built-server.e2e` | agent-runs | Still Valid (rerun) | 83 | shared continuation split |
| `runtime-switch-members-built-server.e2e`, `...-native-built-server.e2e` | runtime-switch | Still Valid (rerun) | 646 | roots' switch gains a nullable notice |
| 3 app-chat e2e, `standalone-application-configuration.e2e` | app-pages, app-config | Still Valid (rerun) | REQ-008, AC-012 | v1 read and routes unchanged |

- Selected to run: see Checks Run.

### Lead Radar test impact plan (before editing 20900be)

No AutoByteus test catalog here. Searched src and tests for sendChatMessage/searchConversation/search chat service, old refusal copy and error selectors. Update chat/search-chat-service and chat/page-chat for continuation, agent/manifest command list and e2e/page/lead-radar.ui failure locators (AC-001/002/006/007). Keep refused send, send, Stop, chat-work, launch, deletion, real-node and upgrade cases (unchanged); live provider checks not part of local implementation. Validate with local builds of the unpublished SDK; update released dependency lock only at coordinated publication.
Lead Radar's own TEST-CATALOG: groups chat, agent, page (updates above); lifecycle, start, results, tavily, deletion, real-node (cross-cutting #1: beginChatWork now reports whether it opened work); database (upgrade sends); others (always). Keep all unchanged tests; search also covered beginChatWork, SearchChatService and failure text. Plan unit + catalog locally, real-node/browser gates by API/E2E.

Additional SDK test selection: application-connections.test.mjs (agentCommunication key enumeration, Needs Update); component and transport tests cover new methods, refusal and old host. Standalone app and hosted release journeys are assigned to API/E2E, not local gates.

### IR-002 impact plan (48bbb1b7ff before local fix)

Retain IR-001 groups. For CR-001 add a missing-report case in server-lifecycle/required-host-owners (Studio reads; exercise the warning from llm-providers/ConversationSwitchOptions). Existing reset tests still valid; rerun. CR-002 app-sdks: existing controller and SDK type tests still valid, rebuild, run and verify the Lead Radar consumer typecheck. Searches for studioConversationSwitchSources, findAvailableAgentRuntimesService, AgentChatConversation, switchingOffered in tests found no direct callers requiring migration. No public import or UI change. CR-003 others: ticket cycles, contract dist and catalog. No edits to Lead Radar or web.

## Checks Run

macOS, Node 22.23.1. Files below are in evidence/implementation/; each text file includes command details. Checks after runtime handover were serialized at nice 19, with CPU/memory checks before heavy work. No user node, user data or real provider credentials. No base merged after the implementation baseline (66ca57c837 already included 1100d70291). Results are scoped to this branch, not the current target branch.

| ID | Command / commit | Code and criteria | Result and evidence |
| --- | --- | --- | --- |
| IMP-01 | Design reproduction on 66ca57c837, prototype test only | Missing switch, AC-001/002 | Expected failure, 5 failed, IMP-01-reproduction-on-base.txt |
| IMP-02 | pnpm -C autobyteus-server-ts build, 373d1f092e | Composition | Pass, IMP-02-server-build.log, sanitized bootstrap smoke passed |
| IMP-03 | Vitest integration (four selections in log), 373d1f092e | Backend bridge, orchestration, run-history, deletion, REQ-006/008 | Pass, 20 files / 64 tests, IMP-03-server-integration.log. Needed the sample Brief Studio build first. |
| IMP-04 | Prior runtime's isolated Studio regression, d87210428e | Scripted provider, real bindings and page routes, agent + Team, AC-001/002/007/010/014/015, SR-006 | 9 tests passed, IMP-04-studio.log. Before handover; supporting evidence, not independent E2E sign-off. |
| IMP-05 | Three SDK builds then Lead Radar typecheck + pack, 971448af50 / 81d0c87 | DS-001..005 compilation, packing | Pass, IMP-05-builds.log, generated importable package |
| IMP-06 | Node test and Vitest plus both SDK type-test suites, 1cd70f0570 | Controllers, validators, default/app-owned handlers, member-addressed routes, shared rule, AC-001/002/004/005/006/007/009/014/015 | Pass 54 frontend, 15 contracts, 14 backend, 3 presentation; IMP-06-sdks.log. Initial capability list failure corrected in 1cd70f0570. |
| IMP-07 | npm test single worker, 81d0c87 + 971448af50 | Lead Radar work lifecycle, queue, app command, tests/others catalog; AC-002/005 | Pass 273, gated 42 skipped, IMP-07-lead.log |
| IMP-08 | Chromium fixture interaction with built Lead Radar, 81d0c87 + 971448af50 | UI UXJ-001/003 desktop and phone | Pass, IMP-08-panel.log, IMP-08-render.cjs.txt and IMP-08-{1440,390}-{card,picker,continued,header}.png; see below |
| IMP-09 | Nuxt Vitest three files, 1cd70f0570 | Main product picker and failed turn, REQ-003 | Pass 36 tests, IMP-09-web.log. First invocation lacked .nuxt/tsconfig.json; pnpm exec nuxt prepare generated it. |
| IMP-10 | pnpm check:test-catalog, source before 971448af50 | Group coverage | Pass, IMP-10-catalog.log, 3609 files, 65 groups. No test path changes since. |
| IMP-11 | pnpm typecheck in server, 1cd70f0570 | Includes new test | Pass, IMP-11-server-type.log: source clean, tests at known 848 diagnostic baseline (275 files), not zero diagnostics. |
| IMP-12 | Vitest one worker, file list in log, 1cd70f0570 | Changed server owners and consumers incl. architecture, admission, claims, member, app service, routes, standalone wiring | Pass 400 tests in 35 files, IMP-12-server-unit.log |
| IMP-13 | TypeScript syntax tree comparison, 1cd70f0570 → 6f396cbdb7 | Constructor formatting + import grouping, no changed logic | Pass, IMP-13-format.log, equivalent nodes except commas; previous results stand. |

### IR-002 checks and warning dispositions

| ID | Command / commit | Code and criteria | Result and evidence |
| --- | --- | --- | --- |
| IMP-14 | Server Vitest on 48bbb1b7ff + new case, then 80858a3ec7 | CR-001 Studio composition and reset options, UC-001/002 | Before: promise resolved "null" instead of rejecting. After: 11/11 across 2 files, including warning and unknown reset. IMP-14-runtime-report.log |
| IMP-15 | Frontend SDK build, Node tests, type tests, emitted JS comparison and Lead Radar typecheck, 80858a3ec7 / 81d0c87 | CR-002 public type, consumers and AR-002 | 54/54 and both type checks passed; 32/33 JS files identical, one trailing import comma. IMP-15-sdk-type-owner.log |
| IMP-16 | `pnpm check:module-cycles --ticket`, 80858a3ec7 | CR-002/003 committed source only | Exit 0; no new reciprocal pairs, SDK file group gone. Five server items below. IMP-16-ticket-cycles.log |
| IMP-17 | `pnpm check:contract-dist`, 80858a3ec7 | CR-003 shared presentation and stream packages | PASS: the tracked dist/ of 3 contract packages matches their source. IMP-17-contract-dist.log |
| IMP-18 | `pnpm -C autobyteus-server-ts typecheck` and `pnpm -C autobyteus-web typecheck`, 80858a3ec7 | Server, frontend and cross-package compilation | PASS, no production errors. Test diagnostics match baselines (server 848 in 275 files, web 85 in 35). IMP-18-typechecks.log |
| IMP-19 | `pnpm check:test-catalog`, licensing, artifact hygiene, web and localization guards and literal audit, 80858a3ec7 | Placement and project checks | Pass, 3609 files / 65 groups, no unresolved literal findings. IMP-19-project-gates.log |

IMP-16: **ticket** mode (pre-integration), target `origin/personal` = `ef1543f079c3517599485a969ea432e2e3b57156`, merge base `1100d70291c82896d3e051a2c9c9ba0439d86be2`, HEAD `80858a3ec7ffaa79cb0670060d55f3af4e73075b`. The five remaining items match CRR-001. Reuse its ownership findings (K-4, K-5); none is a new reciprocal folder pair.

| Server item | Disposition |
| --- | --- |
| Files, 403 → 404 | Accept K-4. `application-conversation-runs.ts` is a supervisor composition piece using its existing agent, team and memory service dependencies. |
| Depth 1 folders, same 77 members | Accept. App communication reads execution facts and model names; orchestration and platform use the planned model-routing owner. |
| Depth 2 folders, same 243 members | Accept. The services read the launch projection and the failure record through their owners (`turnFailureOf`, K-5), validate the runtime kind, and compose model selection and claims, including the standalone host. |
| Depth 3 folders, same 276 members | Accept. In addition to the service edges, the member request uses the run-history `PendingSwitchRule` type; execution and orchestration use the shared switch and continuation contracts. No parallel policy. |
| Retained application-orchestration → runtime-management pair now imports a value | Accept. `application-conversation-change-validator.ts` uses the enum owner's `runtimeKindFromString` to validate the wire value instead of duplicating parsing. |

No base refresh in IR-002. No GraphQL or generated web changes, so no codegen check. Run integration-mode cycles on the refreshed branch at integration. Reused unaffected IR-001 checks; Studio's missing report is tested directly, not on a built server. Rebuild the server before downstream host checks; IMP-02 predates this fix.

## Frontend Rendered-Result Check

IR-002 does not change rendering or interaction. IMP-15 verifies the emitted SDK delta; reuse the following IR-001 proof.

Approved lead-radar-design/tickets/done/app-chat-runtime-switch-844/ui-ux-spec.md (9132df7) and prototype; used existing SDK panel styles and Lead Radar tokens. Following the browser fixture path, Playwright served packed Lead Radar files with synthetic bootstrap, REST and WS (not a running standalone engine). Inspected the actual panel captures at 1440×900 and 390×844; also asserted DOM at 320×844. Verified failure/reset, suggested choice, high Thinking payload, continue through Lead Radar command, both notices, old card closed, header preselection, Escape restoring focus, header switch with no turn ID. No horizontal overflow or page errors. Adjusted narrow action sizing and model truncation, kept the selected control focus across redraws. Phone sheet grows to tall, runtime yields to model, label-only continuation. Ordinary errors, old hosts, stale claim, empty/working and refusal controls have component coverage; real provider and full cross-device timing still require downstream checks. No unresolved layout defect observed.

## Downstream Coverage Hints / Suggested Scenarios

- AC-008 was interrupted in the previous runtime before completion. No release compatibility result. The v1.2.2 archive was downloaded and checksum checked in /tmp/844-ac008.BOkcr2/download; the clone is at /tmp/844-ac008.BOkcr2/repo, not the 844 worktree. Confirm the test harness actually starts a fake Codex and scripted model with test auth; do not use any real login. Validate list/read/send/stop/Try again.
- AC-012 standalone switch/continue not run by implementation. IMP-08 only simulates the transport. Verify the isolated standalone host with real routes and claims. AC-009 needs a built old node in addition to the SDK double.
- Use isolated nodes to check Lead Radar first-search and follow-up failures, work open for tools and closed on refusal, new search defaults, no resend, reset / still limited, blocked choices, two devices claiming the same failure, and model hand-over at next message. Check the user-visible timing of live ERROR → stored card. Compare the pick to the main product and revisit 771 at integration. Reuse unchanged evidence; wider turn continuation, member/native switch, existing app E2E and gated suites belong downstream.

## API / E2E / Executable Coverage Investigation And Execution Still Required

Independent executable validation is required for AC-001..015. Implementation did not run full repository suites, devkit release workflows, live providers, release validation, or the real phone/remote journey. No API/E2E verdict here.
