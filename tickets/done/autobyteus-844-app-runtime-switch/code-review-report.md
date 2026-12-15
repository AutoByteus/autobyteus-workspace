# Code Review Report

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `tickets/in-progress/autobyteus-844-app-runtime-switch/requirements-doc.md` (SR-002 basis)
- Investigation Notes Reviewed As Context: `investigation-notes.md` (sections the design cites)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md` (SR-006)
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md` (FU-001, FU-002), `product-design-request.md`, `prototype-844.patch` (as the design's reference only)
- Relevant Solution Revision IDs: SR-006 (DI-1)
- Design Review Report Reviewed As Context: `design-review-report.md` (ARCH-REV-003 Pass, L-1)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-003
- Implementation Handoff Reviewed As Context: `implementation-handoff.md` (evidence commit `4471e6b851`)
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-001, IR-002
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-002`
- Current Review Round: `2`
- Review Scope: `Targeted Delta Review`
- Review Scope Evidence (round >1): IR-002 source `48bbb1b7ff..80858a3ec7` touches only the files of CR-001 (`conversation-switch-sources-composition.ts`, one test case in `required-host-owners.test.ts`) and CR-002 (`agent-chat.ts`, `conversation-actions.ts`, `agent-chat/index.ts`: a type moved, no logic); CR-003 is handoff evidence. No spine, shared data shape or other file changed. Unaffected checks carried from CRR-001.
- Trigger: implementation engineer, IR-002 Local Fix for CRR-001
- Prior Review Round Reviewed: 1 (CRR-001, Fail)
- Latest Authoritative Round: 2
- Reviewed revisions: AutoByteus branch `codex/autobyteus-844-app-runtime-switch`, round 1 HEAD `a68df5d8b6`, source diff `50ec9899f4..6f396cbdb7`; round 2 HEAD `e4148152dc`, fix `48bbb1b7ff..80858a3ec7`, evidence `9a6876ef30`; Lead Radar same branch, `20900be..81d0c87` (unchanged in round 2)
- Machine load at review: 60–71 (load averages 60.20/71.41/69.62 at 08:15, 67.14/62.82/65.96 at 08:17); checks ran serially at `nice 19`; round 2: 45.25/50.08/58.77 at 08:30

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: confirmed. Cross-package contract, binding lifecycle, shared claims, two released projects. No correction.

## Review Scope

- Changed implementation and behavior reviewed:
  - server: v2 conversation read, switch-options / model / continue page routes in Studio and the standalone host, binding switch and continue in the binding queue, conversation authorization, conversation runs port, claims `stateOf` / `continuableTurnOf`, notice/input target split, nullable notice and `pendingSwitch` (SR-006, L-1), never-started refusal, switch sources composition;
  - packages: `switchableModels` in agent-presentation-contracts (source and tracked dist), SDK contracts v2 types, backend SDK re-exports, frontend SDK client, chat controller, card/header/picker/controls/view/model;
  - web: `nodeReadingCatalog` mapping of the shared rule;
  - Lead Radar: `continueChat` through the search queue, `beginChatWork` reporting `opened`, `follow`, the app command and frontend handler.
- Files / areas reviewed: every non-test file in both diffs; changed tests read for plan and placement, assertions where they back a trace.
- Explicit exclusions: API/E2E-owned checks the handoff assigns downstream (AC-008 released package, AC-009 actual old server, AC-012 standalone host journey, independent journeys). Not rerun: IMP-02..13 (code they exercise unchanged since; IMP-13 shows `1cd70f0570 → 6f396cbdb7` is formatting only).

## Use Cases And Behavior Basis

- Approved requirements basis understood: yes. UC-001..014, REQ-001..012, AC-001..015, DEC-001..008.
- Design spec's use cases and production paths verified against the implementation: yes, DS-001..005 traced in code.
- Design review report and round confirmed: ARCH-REV-003 Pass. L-1 (both Team member checks receive `pendingSwitch`) is implemented. The residual-risk request for a refused header switch on a never-started run is implemented (`standalone-in-place-runtime-switch.ts`, `!metadata.startedAt` refusal) and unit-tested.
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior: none.
- Remaining material ambiguity: none.

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting / Newly Discovered |
| --- | --- | --- | --- |
| UC-001, UC-004 | Confirmed | page route `version=2` → `ApplicationAgentConversationService.readWithSwitching` → mapper `toEntriesWithSwitching` (failure facts from claims, `resetsAt` only for the newest page's open usage-limit failure) → SDK validator (v2 or v1) → `AgentChatModel` → card in `agent-chat-switch.ts` | — |
| UC-002, UC-005 | Confirmed | `switch-options` route → host `readSwitchOptions` → `ConversationSwitchOptions.read` → shared `switchableModels(reading, exclude)` → SDK `model-picker.ts`; empty list → "No other model can run now" with Continue kept | — |
| UC-003 | Confirmed | `continue` route → host `continueConversationTurn` → binding queue `continueTurn` (reopen TERMINATED) → `conversationRuns.continueTurn` → `FailedTurnContinuation` with `switchTo: null` and a notice target (no user input resent) | — |
| UC-006 | Confirmed | queue and claims: `isTaken` → ALREADY_CONTINUED, `prepare` not quiet → WORKING, TERMINATING → WORKING / NOT_ACCEPTED, switch refusal reason surfaced; SDK keeps the refused pick or reports a committed switch without continuation | — |
| UC-007 | Confirmed | mapper marks only the latest open failure actionable; SDK draws other cards without buttons | — |
| UC-008 | Confirmed | Lead Radar `continueChat` in the search queue: optional `switchModel` → non-SWITCHED returns → `beginChatWork` (`opened`) → `follow` (unwatch + reopen when switched or TERMINATED, then watch) → `continueTurn` → not ACCEPTED and `opened` → `endChatWork` | — |
| UC-009 | Confirmed | `authorizeConversation` requires a member for Team bindings → `switchMemberRuntime` (`notice: null`, `pendingSwitch: "re_edit"` to both member checks, L-1) → `continueMemberTurn` | — |
| UC-010 | Confirmed | default read stays v1 (`version !== "2"` → unchanged `read`); v1 mapper path unchanged | — |
| UC-011 | Confirmed | SDK sends `version=2`; an older host answers v1 → v1 validator → old failure display, no header model; optional backend methods | — |
| UC-012 | Confirmed | refused send keeps input and "Try again"; `switching` suppresses retry only on a live ERROR of a turn | — |
| UC-013 | Confirmed | header model from `factsOf` + `modelNames`; switch while idle through the `model` route, no input; `pendingSwitch: "re_edit"` keeps a pending selection editable; working header text only | — |
| UC-014 | Confirmed | no run → no model, no switch offered | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related IDs | Kind | Actor | Goal / Event | Entry | Shape | Forward Path | Expected Outcome | Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-001, AC-001 | User | app user | see a usage-limit failure with its reset time | SDK chat panel open / reconnect | Normal | v2 read → `resetsAtOf` → `readRuntime` | card with "Resets at …" when the node knows it | requirements UC-001; design DS-001 | Supported Normal Scenario | Use (CR-001) |
| C-1 | DESIGN.md / Principle 11, TESTING.md module-cycles gate | Contract | — | no new import cycle | `pnpm check:module-cycles --ticket` | — | frontend SDK `agent-chat` files | no new cyclic group | checker output below | Contract | Use (CR-002) |
| C-2 | Principle 13 | Contract | — | a missing collaborator fails loudly | Studio composition | — | `studioConversationSwitchSources().runtimes.readRuntime` | rejection, logged by `resetsAtOf` | code | Contract | Use (CR-001) |
| C-3 | TESTING.md "Cheap gates" | Contract | — | ticket evidence records cycle mode, target, base, HEAD, dispositions | implementation handoff | — | Checks Run | recorded | handoff Checks Run | Contract | Use (CR-003) |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract | Independent Trigger | Forward Path / Consequence | Evidence | Disposition | Scope | Reason / Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| K-1 | `readRuntime` answers `null` silently when the Studio runtime report is not composed, while `readWithSettings` in the same object rejects | C-2, S-1 | a composition or binding-order mistake | v2 read loses "Resets at" with no log; `resetsAtOf` would log a rejection | `conversation-switch-sources-composition.ts:25` vs `:21-24`; `conversation-switch-options.ts:64-71` | Promote → CR-001 | This ticket (new code) | reject like `readWithSettings`; one line |
| K-2 | new file cycle `agent-chat.ts` ↔ `conversation-actions.ts` | C-1 | — | `conversation-actions.ts:6` imports `AgentChatConversation` from `agent-chat.ts`, which imports `conversation-actions.ts` by value (`agent-chat.ts:12`) | checker: "files of autobyteus-application-frontend-sdk/src: new, 2 members" | Promote → CR-002 | This ticket (new cycle) | move the conversation contract type to the side that does not import back |
| K-3 | handoff lacks `check:module-cycles --ticket` record and dispositions; `check:contract-dist` not recorded although contract packages changed | C-3 | — | the record would have surfaced K-2 before review | handoff Checks Run IMP-01..13 | Promote → CR-003 | This ticket | record both in the next handoff; contract-dist passes now (below) |
| K-4 | server file cyclic group grows 403 → 404 with `application-conversation-runs.ts` | C-1 | — | the new file uses only what `process-run-supervisor.ts` (already a member) imports: `agent-run-service`, `team-run-service`, `agent-memory-location-service` (`process-run-supervisor.ts:10,35,45`); it is the supervisor's composition piece | checker output | Reject | — | joins the pre-existing group through the supervisor's existing dependencies; no new folder pair, no new tangle |
| K-5 | host `readSwitchOptions` calls `turnFailureOf` directly (`application-orchestration-host-service.ts:8,337`) instead of through `conversationRuns` | Principle 10 | — | reads the failed launch from the record owner's read function | design file mapping: "Turn failure facts: `turnFailureStateOf`, `turnFailureOf` … Reuse" | Reject | — | planned reuse of the record owner's reader; `conversationRuns.failureStateOf` answers a different fact (claim state) |
| K-6 | SDK Thinking setting (first of `reasoning_effort` / `thinking_level` / `thinking_type` / `thinking_enabled`) differs from the web adapter | UC-002 | — | Anthropic `thinking_enabled` defaults true; config valid; Off not offered | `model-picker.ts`; approved product UI: one Thinking select | Reject | — | follows the approved UI; main picker parity is FU-001 |
| K-7 | `readConversation` return type widened to `Page \| PageV2` | UC-011 | — | public SDK type change; no consumer in repo or Lead Radar | client validator | Reject | — | intended by the design; release note for delivery (Residual Risks) |
| K-8 | standalone switch sources stub exhaustion, switch records and router | design "standalone host composes no runtime report and no usage-limit switch" | — | explicit, named stubs with a reason, no silent owner lookup | `conversation-switch-sources-composition.ts:46-52` | Reject | — | matches the design |
| K-9 | `input.memberRunId!` assertions in the continuation service | UC-009 | — | `authorizeConversation` guarantees a member for Team bindings (INVALID_TARGET otherwise) | `application-agent-target-authorization-service.ts` | Reject | — | invariant held by the authorizer |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Pass | UC table above; queue order, refusals and TERMINATING/TERMINATED handling traced in `application-run-binding-continuation-service.ts`; Lead Radar `opened` guard | — |
| Behavior-defining supplemental artifacts | 1 | Pass | product UI strings and card/header layout per product design request; IMP-08 screenshots | — |
| Data contract | 2 | Pass | v2 page fields written by mapper only; `model`, `notice`, `failure` read as Contracts A–E say; v1 unchanged | — |
| Persisted-data transition | 2 | Pass | Not Affected, as designed; no migration, no dual read | — |
| Reusable owned structures | 2 | Pass | `switchableModels` moved to agent-presentation-contracts, used by server and web; `noticePostOutcomeOf` shared by root and conversation runs; `endAsIdle` shared with `shutDownIfIdle` | — |
| Shared-structure tightness | 2 | Pass | `AgentNoticeTarget` / `AgentInputTarget` split; `ContinueTurnInput` union; `ConversationSwitchOptions` in model-routing (AR-001) | — |
| Data-flow spine preserved | 3 | Pass | DS-001..005 run through the design's owners in order; switch then continue as two queue operations | — |
| Off-spine concerns | 3 | Pass | model names cache, reset time and suggestion stay off the read spine and never reject the read | — |
| Task design health assessment | 4 | Pass | handoff: "Shared Structure Looseness; Refactor Needed Now, implemented as reviewed" | — |
| Ownership boundaries (P10) | 4 | Pass | claims own taken/continuable; binding queue owns order; roots own switch commit; no second owner found | — |
| Existing capability reuse | 4 | Pass | existing `FailedTurnContinuation`, binding queue, `switchRuntimeInPlace`, `switchAgentRuntime`, `PROCESS_FALLBACK_LAUNCH` | — |
| Repeated coordination ownership | 4 | Pass | `switchingOffered` single rule in `conversation-actions.ts` | — |
| No unjustified duplication | 4 | Pass | `node-launch-history.ts` moved, not copied; `switch-controls.ts` strings mirror the web's copy by design (SDK must not import web) | — |
| Empty indirection (P8) | 4 | Pass | `ApplicationAgentConversationRunsReading` is an asker-side port re-declaring the union so the communication module does not import agent-execution; it narrows, it does not just forward | — |
| Authoritative Boundary Rule | 4 | Pass | host depends on the scope's ports, not lifecycle or roots (design rule "Forbidden (through the scope)") | — |
| Dependency graph (P11) | 5 | Pass | round 2: SDK file group gone (checker below); CR-002 resolved | — |
| Visible dependencies (P13) | 5 | Pass | round 2: both Studio readers go through `requireStudioRuntimeReport()` (`conversation-switch-sources-composition.ts:18-22`), which throws when the report is missing; CR-001 resolved | — |
| Interface clarity | 6 | Pass | one subject per route and port: switch-options, model, continue; explicit `turnId`, `from`, `to` | — |
| Separation of concerns / file responsibility | 7 | Pass | picker, controls, actions, card/header split into own files | — |
| File placement | 7 | Pass | `conversation-switch-options.ts` in model-routing (AR-001); validator in orchestration domain; conversation runs beside run access | — |
| Flat vs over-split | 7 | Pass | SDK `agent-chat/` gains four files with distinct UI roles | — |
| Naming (P9) | 8 | Pass | `pendingSwitch`, `notice`, `switchingOffered`, `conversationRuns` each keep one meaning | — |
| Patch-on-patch | 9 | Pass | `hasContinued` replaced by `check` / `isTaken`, not wrapped | — |
| Test scenarios and assertions | 11 | Pass | new server e2e covers AC-001..007/010/014/015; unit cases for refusals and order | — |
| Test fixtures / structure | 11 | Pass | fake DOM and supervisor builders extended, not copied | — |
| No stale / compatibility-only tests | 11 | Pass | v1 assertions kept as preserved behavior, not compatibility | — |
| Test Plan And Placement: outside picked groups | 11 | Pass | 30 changed test files compared with `pnpm test-catalog:files` of the 18 picked groups: only `autobyteus-server-ts/tests/unit/node-access/node-route-permissions.test.ts` is outside, and the plan decides it (search hit, "Needs Update", REQ-011). None undecided | — |
| Test Plan And Placement: added tests' folder and name | 11 | Pass | `tests/e2e/applications/app-pages/application-agent-conversation-switch.e2e.test.ts` (app-pages), `tests/unit/model-routing/conversation-switch-options.test.ts` (llm-providers), `tests/unit/application-orchestration/application-conversation-change-validator.test.ts` (app-runtime), `autobyteus-agent-presentation-contracts/tests/switchable-models.test.mjs` (stream-contracts): folders right, names say what they prove. Lead Radar: changed tests in its chat/agent/page groups as planned | — |
| Test Plan And Placement: catalog entries and check | 11 | Pass | no new group or folder line needed; `pnpm check:test-catalog` at HEAD `a68df5d8b6`: "3609 test files in 65 groups, 718 folder lines; OK", exit 0 | — |
| API/E2E readiness | 11 | Pass | round 2: handoff records the ticket cycle check with dispositions (IMP-16) and contract-dist (IMP-17); CR-003 resolved | — |

### Dependency checker evidence

`pnpm check:module-cycles --ticket`: target `origin/personal` = `ef1543f079`, base (merge base) `1100d70291`, HEAD `a68df5d8b6`, exit 0, new reciprocal folder pairs 0. Diagnostic `--base 50ec9899f4` gives the same 6 review items. Dispositions:

| Review item | Disposition |
| --- | --- |
| frontend SDK files: new group `agent-chat.ts` ↔ `conversation-actions.ts` (`agent-chat.ts:12` V, `conversation-actions.ts:6` T) | CR-002 |
| server files: group 403 → 404, adds `agent-execution/runtime/application-conversation-runs.ts` | Accepted (K-4) |
| server depth-1/2/3 folder groups, new internal edges, membership unchanged: `agent-collaboration/execution/domain → run-history/domain` (T, `PendingSwitchRule`), `agent-execution/runtime → agent-collaboration/execution/domain`, `→ agent-execution/turn-failures`, `application-agent-communication/services → agent-execution/domain` and `→ llm-management/services`, `application-orchestration/services → agent-collaboration/execution/services` (T), `→ agent-execution/turn-failures` (K-5), `→ model-routing/services` (planned), `→ run-history/projection`, `standalone-application-host → agent-execution/turn-failures` | Accepted: each is an edge the design plans (file mapping, Dependency Rules) inside groups that already exist |
| type-only direction of a retained pair now carries value: `application-orchestration → runtime-management` (`application-conversation-change-validator.ts:6 → runtime-kind-enum.ts`, `runtimeKindFromString`) | Accepted: the validator parses the wire value through the runtime-kind owner; the pair already exists |

`pnpm check:contract-dist`: exit 0, "PASS: the tracked dist/ of 3 contract packages matches their source."

Round 2 (CRR-002), my rerun of `pnpm check:module-cycles --ticket`: target `ef1543f079`, base `1100d70291`, HEAD `e4148152dc`, exit 0, new reciprocal folder pairs 0, 5 review items. The frontend SDK group is gone. The remaining four group items and one value-direction item are the ones above, with the same dispositions (also recorded in the handoff, IMP-16).

## Source File Size And Structure Audit

Effective non-empty lines, changed source files over 220 after the change (all others smaller).

| Source File | Before | After | `>500` | `>220` Delta | SoC / Ownership | Placement | Classification | Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `autobyteus-server-ts/src/application-orchestration/services/application-orchestration-host-service.ts` | 451 | 498 | Pass | +47 | Pass | Pass | Pressure: 2 lines under the limit | none now; the next addition needs its own owner file |
| `autobyteus-server-ts/src/agent-execution/runtime/process-run-supervisor.ts` | 500 | 499 | Pass | −1 | Pass | Pass | kept under by two formatting collapses | — |
| `autobyteus-application-frontend-sdk/src/agent-chat/agent-chat-view.ts` | 373 | 446 | Pass | +73 | Pass | Pass | — | — |
| `autobyteus-application-sdk-contracts/src/index.ts` | 424 | 440 | Pass | +16 | Pass | Pass | — | — |
| `autobyteus-server-ts/src/compositions/build-studio-server.ts` | 440 | 440 | Pass | 0 | Pass | Pass | — | — |
| `autobyteus-server-ts/src/standalone-application-host/start-standalone-application-host.ts` | 395 | 401 | Pass | +6 | Pass | Pass | — | — |
| `autobyteus-server-ts/src/application-platform/runtime/build-application-platform-runtime.ts` | 390 | 399 | Pass | +9 | Pass | Pass | — | — |
| `autobyteus-server-ts/src/available-agent-runtimes/available-agent-runtimes-service.ts` | 364 | 373 | Pass | +9 | Pass | Pass | — | — |
| `autobyteus-server-ts/src/application-platform/runtime/create-application-orchestration-services.ts` | 353 | 367 | Pass | +14 | Pass | Pass | — | — |
| `autobyteus-server-ts/src/standalone-agent-run-root/domain/standalone-agent-run-root.ts` | 364 | 365 | Pass | +1 | Pass | Pass | — | — |
| `autobyteus-application-frontend-sdk/src/agent-chat/agent-chat.ts` | 281 | 348 | Pass | +67 | Pass | Pass | — | CR-002 touches |
| `autobyteus-server-ts/src/application-platform/execution/application-execution-scope.ts` | 258 | 284 | Pass | +26 | Pass | Pass | — | — |
| `autobyteus-application-frontend-sdk/src/agent-chat/agent-chat-switch.ts` | 0 | 254 | Pass | new | Pass | Pass | — | — |
| `autobyteus-server-ts/src/application-orchestration/services/application-run-binding-continuation-service.ts` | 104 | 244 | Pass | +140 | Pass (queue owner) | Pass | — | — |
| `autobyteus-application-frontend-sdk/src/agent-chat/model-picker.ts` | 0 | 237 | Pass | new | Pass | Pass | — | — |
| `autobyteus-application-frontend-sdk/src/agent-chat/agent-chat-styles.ts` | 123 | 225 | Pass | +102 | Pass | Pass | — | — |
| `autobyteus-application-sdk-contracts/src/application-agent-communication.ts` | 129 | 221 | Pass | +92 | Pass | Pass | — | — |
| Lead Radar `src/backend/services/search-chat-service.ts` (largest Lead Radar change) | 42 lines total | 96 lines total | Pass | +54 | Pass | Pass | — | — |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | v1 read is the preserved, approved contract for installed apps (UC-010, DEC), not a compatibility branch; SDK accepting v1 is UC-011 |
| No legacy old-behavior retention | Pass | `hasContinued` replaced |
| Dead code removed (P17) | Pass | no unused export found in changed files; `agentRuntimeName` still used (`nodeReadingCatalog.ts:33`) |

## Dead / Obsolete / Legacy Items Requiring Removal

None.

## Docs-Impact Verdict

- Docs impact: `Yes`
- Why: SDK 0.5.0 adds switch/continue for app chats; `readConversation` now returns `Page | PageV2`; new optional backend `agentExecution.switchModel` / `continueTurn`.
- Files or areas likely affected: SDK READMEs / changelog, app-author docs on the chat panel and custom `send`, release notes (delivery).

## Additional Material Premise Validation

None. ARCH-REV-003 premises unchanged; its never-started residual risk is answered in code.

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 10 | — |
| 2 | Data Contract And Data-Model Tightness | 10 | — |
| 3 | Data-Flow Spine Clarity And Preservation | 10 | — |
| 4 | Ownership Clarity And Boundary Encapsulation | 10 | — |
| 5 | Dependency Graph And Direction | 10 | — (CR-001, CR-002 resolved in CRR-002) |
| 6 | API / Interface / Query / Command Clarity | 10 | — |
| 7 | Separation Of Concerns And File Placement | 10 | — |
| 8 | Naming Quality And Local Readability | 10 | — |
| 9 | No Backward-Compatibility / No Legacy Retention | 10 | — |
| 10 | Cleanup Completeness | 10 | — |
| 11 | Tests And API/E2E Readiness | 10 | — (CR-003 resolved in CRR-002) |

- Overall: 10 / 10 (CRR-002). Categories 1–4 and 6–10 carried from CRR-001; categories 5 and 11 re-scored. CRR-001 was 9.8 with category 5 at 8.

## Findings

All three findings are resolved in CRR-002 (verification in `code-review-revision-record.md`). Kept below for history.

### CR-001 — Medium, category 5 — silent fallback for a missing runtime report — Resolved (CRR-002)

- Protects: UC-001 / AC-001 (reset time on the card), Principle 13 (a missing collaborator fails loudly). Candidate K-1.
- Problem: `autobyteus-server-ts/src/compositions/conversation-switch-sources-composition.ts:25` is `findAvailableAgentRuntimesService()?.readRuntime(runtimeKind) ?? Promise.resolve(null)`. When the report is not composed, the v2 read silently drops "Resets at" and nothing is logged. Its sibling `readWithSettings` (`:21-24`) rejects loudly for the same missing owner, and `resetsAtOf` (`model-routing/services/conversation-switch-options.ts:64-71`) already catches, logs and answers null. So rejecting costs nothing and the wiring mistake becomes visible. (The same idiom at `run-events-composition.ts:76` predates the ticket and is not part of this finding.)
- Required action: make `readRuntime` reject like `readWithSettings`; share the one lookup between both. One line plus a unit case for the missing report.
- Classification: Local Fix, implementation.

### CR-002 — Medium, category 5 — new file cycle in the frontend SDK — Resolved (CRR-002)

- Protects: Principle 11 and the TESTING.md cycle gate. Candidate K-2.
- Problem: `autobyteus-application-frontend-sdk/src/agent-chat/agent-chat.ts:12` imports `switchingOffered`, `switchOutcome`, `continueOutcome`, `modelRef` and the `ContinueInput` / `ContinueResult` types from `conversation-actions.ts`. `conversation-actions.ts:6` imports the `AgentChatConversation` type back from `agent-chat.ts`. Checker: "files of autobyteus-application-frontend-sdk/src: new, 2 members". The cause is a type in the wrong module: the conversation contract (`AgentChatConversation` with its `continueTurn` input and result) is defined in the controller that consumes it, while the actions module owns the rest of that contract.
- Required action: define `AgentChatConversation` beside `ContinueInput` / `ContinueResult` (in `conversation-actions.ts` or a small contract file both import), keeping the public export path unchanged; or have `switchingOffered` take the narrow shape it reads. Rerun `check:module-cycles --ticket`: the SDK group must be gone.
- Classification: Local Fix, implementation.

### CR-003 — Low, category 11 — cycle check and contract dist not recorded — Resolved (CRR-002)

- Protects: TESTING.md "Cheap gates": "Record mode, target, base, HEAD and warning dispositions"; contract-dist "when a contract package changed". Candidate K-3.
- Problem: the handoff's Checks Run (IMP-01..13) records neither. The cycle record would have surfaced CR-002 before review.
- Required action: in the next handoff, record `pnpm check:module-cycles --ticket` (mode, target, base, HEAD, each review item's disposition; this report's table can be reused for the items unchanged by the fix) and `pnpm check:contract-dist`.
- Classification: Local Fix, implementation.

## Follow-ups

- Follow-ups this review added: None.

## Classification

CRR-002: none (Pass). CRR-001 was `Local Fix` (CR-001..003), owned by implementation, now resolved.

## Recommended Recipient

- `/api_e2e_engineer` (Pass), then an informational note to `/implementation_engineer`.

## Residual Risks

- Downstream checks still open (handoff): AC-008 (released Lead Radar on the new server), AC-009 (actual old server), AC-012 (standalone host journey), independent journeys.
- `readConversation` now returns `Page | PageV2`: a public SDK type widening; no consumer in this repo or Lead Radar. Release note for 0.5.0 (delivery).
- Lead Radar validated against local SDK `971448af50` dist; its `package.json` and lock move to `^0.5.0` only after publication (design step 6).
- Branch is behind `origin/personal` (`ef1543f079`, merge base `1100d70291`); integration and its cycle rerun belong to delivery.
- Host service at 498 effective lines: the next addition there needs its own file.
- High machine load during review (60–71 round 1, 45–59 round 2); checks ran serially, all exit 0.
- API/E2E should rebuild the server from `80858a3ec7` or later before AC-008 / AC-012.

## Latest Authoritative Result

- Review Decision: `Pass` (CRR-002)
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10 / 10; no category below 10; no open findings
- Recommended Recipient: `/api_e2e_engineer`
- Notes: CR-001..003 resolved and verified in code and the checker; no Low finding carried.
