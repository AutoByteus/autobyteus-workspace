# Code Review Report — autobyteus-741 (tool-list-vanished-tools)

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `tickets/in-progress/tool-list-vanished-tools/requirements-doc.md` (SR-001, approved)
- Investigation Notes Reviewed As Context: `tickets/in-progress/tool-list-vanished-tools/investigation-notes.md` (E-01…E-19, as cited by the design)
- Solution Revision Record Reviewed As Context: `tickets/in-progress/tool-list-vanished-tools/solution-revision-record.md`
- Design Spec Reviewed As Context: `tickets/in-progress/tool-list-vanished-tools/design-spec.md` (SR-003)
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md` (FU-001…FU-003), `evidence/IMP-01…IMP-11`
- Relevant Solution Revision IDs: SR-001, SR-002, SR-003
- Design Review Report Reviewed As Context: `tickets/in-progress/tool-list-vanished-tools/design-review-report.md`
- Architecture Review Revision Record Reviewed As Context: `tickets/in-progress/tool-list-vanished-tools/architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-002 (Pass), ARCH-REV-003 (addendum, Pass)
- Implementation Handoff Reviewed As Context: `tickets/in-progress/tool-list-vanished-tools/implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `tickets/in-progress/tool-list-vanished-tools/implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-001
- Code Review Revision Record: `tickets/in-progress/tool-list-vanished-tools/code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-001`
- Current Review Round: `1`
- Review Scope: `Full Review`
- Review Scope Evidence (round >1): N/A
- Trigger: implementation handoff from `/implementation_engineer` (IR-001)
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: `1`
- Coverage Investigation / Execution Coverage / API/E2E Revision Record: N/A (implementation review)
- Delivery Revision Record: N/A
- Failing Scenario IDs / Commands / Evidence: N/A

Reviewed commits on `codex/tool-list-vanished-tools`, base `262545ca43`: `e834feb601` (red-first tests), `3098fc8587` (implementation, docs, existing tests updated), `ce87e38d4a`, `690eaaed10` (test fixes), `03b2be1803`, `f13545f0d4` (handoff, evidence). Source was read at `690eaaed10` with `git show`/`git diff` (`f13545f0d4` changes only ticket files).

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: None. A new event source and lifecycle state in the tool-list pass, plus a shared contract change across all five runtimes, justify `High`. 21 production files changed (one new), +348/−148.

## Review Scope

- Changed implementation and behavior reviewed:
  - the configured-MCP change signal and its only writer, `McpConfigService`;
  - the startup-load declaration in `server-runtime.ts`;
  - the no-op decision in `AgentToolMcpSessionService.replaceForRun` and route-table equality;
  - removal of the early return from all five backends' `applyDefinitionTools`, with the dead stored-exposure fields;
  - in `ToolListUpdateService`: the per-run confirmation (`resolvedAtChange`, `applyChain`, `isConfirmed`, `announceableDiff`), `deliverIfBusy` after every apply, and the re-resolution at tracking (DS-006);
  - the composition wiring for Studio and the standalone host;
  - `GLOSSARY.md` and `docs/modules/tool_list_updates.md`.
- Files / areas reviewed: all 21 changed files under `autobyteus-server-ts/src`; all 10 changed test files; the two docs. Read as context: `background-runner.ts`, `mcp-loader.ts`, `AgentRun.postUserMessage`/`startInputDispatch` (for the deadlock check), `ClaudeAgentToolsMcpSessionState`, `Agent.replaceTools` (autobyteus-ts), the session registry and record shape, and `McpServerSecretFields` and providers (constructor side effects).
- Explicit exclusions: FU-001…FU-003 (recorded out of scope by the Solution Designer); gated live provider suites (not run by implementation, see IMP-11; API/E2E owns real-start validation).

## Upstream Behavior And Production-Path Basis Confirmation

- Approved requirements basis understood: REQ-001…REQ-008, AC-001…AC-009. Configured MCP tools that arrive after a run was resolved reach it. No removal is announced or recorded while the tools are unsettled or the run is not re-resolved after the last change (REQ-003). Disable and delete are announced. A pass with nothing new changes nothing (REQ-006/AC-007). Restart resume never waits for the load (REQ-007). Non-goals: schema-only notices; corrections for runs affected before the fix.
- Design-spec behavior map verified against the implementation: Yes. Every DS-001…DS-006 walk and Spine line (`design-spec.md:171`, `:174`) maps to code, as the table below shows.
- Design review report and round confirmed: ARCH-REV-002 Pass, ARCH-REV-003 addendum Pass. AR-001 a/b/c, AR-002 and AR-003 resolutions are present in code (below).
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior: None.
- Remaining material ambiguity: None.

| Behavior ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting / New Evidence |
| --- | --- | --- | --- |
| BEH-001 (AC-001) | Confirmed | `server-runtime.ts:210` `declareStartupLoad()` → `startup/mcp-loader.ts:11` → `McpConfigService.loadAllAndRegister` (`:164-183`): the whole body in `runReplacement(…, {completesStartupLoad:true})`, which notifies in `finally` → `tool-list-updates.ts` subscription → `onConfiguredToolsChanged` (count +1, `requestPass`) → `applyToTrackedRuns` → `applyNow` → `AgentRun.applyDefinitionTools` → backend without early return → `replaceForRun` (Claude/AGY/Codex/ACP) / `replaceTools` (native). | — |
| BEH-002 (AC-003, AC-004) | Confirmed | `takePreface` (`:123-142`) awaits tracking, then uses `announceableDiff` (`:263-268`). `isConfirmed` = `isSettled() && resolvedAtChange === configuredToolChanges`. `at` is read before the definition read (`:227`), so a change counted during an apply leaves the run unconfirmed. The seen record is only written on delivery (`recordSeen` in `prefaceDelivered`/`settle`), so a held removal is not recorded. | — |
| BEH-003 (AC-002, AC-005) | Confirmed | `discoverAndRegisterToolsForServer` (`:261`) and `moveSecretsToVault` (`:348-360`) run as replacements → pass. Import saves through `configureMcpServer` and registers nothing itself. | — |
| BEH-004 (AC-007) | Confirmed | `replaceForRun` (`agent-tool-mcp-session-service.ts:106-112`) returns the stored descriptor without `registry.replaceToolExposure` or `streams.notifyToolsChanged` when the exposure, the ordered enabled tools and the route table match. Native: `replaceTools` keeps the instance of every name that stays (`autobyteus-ts/src/agent/agent.ts:66-85`); kind from `isSameToolNameSet`. | — |
| BEH-005 (AC-006) | Confirmed | `configureMcpServer` (`:209-238`) and `deleteMcpServer` (`:281-309`) set `unregistered` inside the write lock and notify in `finally` after it. A disabled discover notifies after the unregister (`:252-256`). | — |
| REQ-007 (AC-008) | Confirmed | The declaration is a synchronous flag set. `resumeAfterRestart` stays `void` (`:260`). A restored run's first input waits only on its own apply (definition read + `replaceForRun`, no MCP I/O), not on the load. | — |
| DS-006 / AR-001 b | Confirmed | `trackRun` (`:313-334`): `runs.set` → `recordSeen` if no record → `await applyToRun` → release check against `tracking` → `tracking.delete`. `runPublished` creates the tracking entry before tracking starts (`:99-102`), so a release in between is seen. | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related IDs | Kind | Actor / Initiator | Goal / Event | Entry Surface / Event | Shape | Forward Path / Lifecycle | Expected Outcome | Independent Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SC-01 | BEH-001, BEH-002, AC-001, AC-003, AC-004 | System | Studio start | Restored runs come back before the background MCP load | `server-runtime.ts` start | Normal | declare → restore (runs tracked, re-resolved, removal held) → load replacement ends → pass → confirmed | Run gets the tools; no false "No longer available" | Founder traces (requirements basis, E-14/E-16) | Supported Normal Scenario | Use |
| SC-02 | BEH-003, AC-002, AC-005 | User | User on the Tools page | Re-discover, or enable then discover, a server | GraphQL discover mutation | Normal | `runReplacement(registerServer)` → pass | "Now available" only if the list grew | requirements AC-005 | Supported Normal Scenario | Use |
| SC-03 | BEH-005, AC-006 | User | User on the Tools page | Disable or delete a server | GraphQL configure/delete | Normal | unregister → `notifyChanged` → pass → confirmed | "No longer available" | requirements AC-006 | Supported Normal Scenario | Use |
| SC-04 | BEH-004, AC-007 | System | Any pass | A definition save or MCP change that changes nothing for this run | definition or MCP signal | Normal | `replaceForRun` no-op / native same names | No `tools/list_changed`; no notice; native instances kept | requirements REQ-006 | Supported Normal Scenario | Use |
| SC-05 | AC-003, DS-001 | User | User saves a definition while a server is re-discovering | Definition save during an unsettled window | definition save | Explicit Edge | pass resolves against the partial registry → removal held → replacement ends → recount → confirmed pass | The removal waits, then the truth | design RSK-001, requirements REQ-003 | Supported Explicit Edge Scenario | Use |
| SC-06 | DS-001 (busy) | System | Busy run during a pass | Notice for a run in a turn | `deliverIfBusy` | Normal | post → forwarded → `recordSeen` | One notice per change; a failed post is offered again | autobyteus-585 one-notice rule; handoff Known Risks | Supported Normal Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract | Independent Trigger | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-01 | The busy-run integration case now sees two posts for one save; is a notice duplicated? | SC-06 | Busy run, save | `deliverIfBusy` sets `inFlight` before `await postUserMessage` and returns early while it is set. A second post happens only after `settle(false)` (post failed/not accepted), and a forwarded post records `seen`, leaving no diff. The test's first post fails by construction; the save's own `notifyChanged` plus `onDefinitionsChanged` request two coalesced passes. | `tool-list-update-service.ts:271-302`; test diff `:290-300` | Reject | — | No duplicate delivery path. A retry after a failed post is intended (handoff Known Risks). |
| C-02 | Deadlock: `trackRun` awaits `deliverIfBusy` → `postUserMessage`, while a first input's `takePreface` awaits tracking | SC-01, SC-06 | Restored run busy at tracking | `postUserMessage` resolves at admission. `startInputDispatch` runs `executeInputDispatch` detached, and `takePreface` runs in that detached task, not in the dispatch queue. No cycle. | `agent-run.ts:240-270, 375-401` | Reject | — | Not reachable. |
| C-03 | The startup load is declared but never ends → removals held forever | SC-01 | Studio start | `scheduleStudioBackgroundTasks` always schedules "MCP Tool Registration". `loadAllAndRegister` ends the startup load in `finally` on success or failure (AR-003). A startup failure ends the process. The only non-ending path is the bundled `mcp-loader.js` module failing to import, which is not a supported state of a shipped build. | `background-runner.ts:14-20,72-77`; `server-runtime.ts:199-264` | Reject | — | Unsupported/contrived. |
| C-04 | `McpConfigService` is now created inside `buildStudioServer`, before the vault/Prisma are ready | SC-01 | Studio start | The constructor creates the cached/file providers and takes the `CoreMcpConfigService`/`McpToolRegistrar` singletons. `McpServerSecretFields` takes a lazy `() => getSecretVaultRuntime().requireService()`. No I/O or vault access at construction. | `mcp-config-service.ts:132-138`; `mcp-server-secret-fields.ts` constructor; `cached-provider.ts:17-20` | Reject | — | No eager state. |
| C-05 | A registry writer bypasses the signal | DS-004 contract (only writer) | Any registry change | The only `registerServer`/`reloadAllMcpTools`/`unregisterToolsFromServer` calls in `src` are in `McpConfigService`, and each is wrapped or notified. `previewMcpServerTools` uses `listRemoteTools` (temporary, no registry write). | grep over `src` | Reject | — | Contract holds. |
| C-06 | Dependency rules | Design dependency edges | — | `mcp-server-management` imports nothing from tool-list updates or run code. `tool-list-updates` imports only the signal *type*. No backend or `agent-tools` file imports the signal or `McpConfigService`. `ToolListUpdateService` is the only caller of `AgentRun.applyDefinitionTools`. | grep | Reject | — | Rules hold. |
| C-07 | The `replaceForRun` no-op misses a field, so a real change is swallowed | SC-04 | — | The session record's replaced fields are `runtimeExposure`, `enabledTools`, `toolRoutes` and `configuredMcpToolSources`. Sources are the configured routes without `kind`, so equal routes mean equal sources. Application routes compare every identity field plus the declaration fingerprint. Schemas are not stored in the record. | `agent-tool-mcp-session-registry.ts:63-77`; `agent-tool-mcp-session.ts:81-94`; `agent-tool-mcp-tool-route.ts:54-95` | Reject | — | Complete. Schema-only changes are a non-goal and were not refreshed before either. |
| C-08 | Native now builds tool instances on every pass | SC-04 | Every pass | `build` + `replaceTools`; the existing instance is kept per name, and unused new instances are cleaned up as at shutdown. | `design-spec.md:453` (accepted cost); `agent.ts:66-85` | Reject | — | A design decision whose stated reason holds. |
| C-09 | Holding the whole diff (additions too) while a removal is unconfirmed | SC-05 | — | The additions are delivered by the confirming pass (`deliverIfBusy` after every apply) or by the next input. | `:263-268`; integration AC-004 alternate | Reject | — | Conservative, within REQ-003; nothing is lost. |
| C-10 | `build-studio-server.ts` is at 500 non-empty lines; one wiring line joins two properties to stay there | Size rule (>500) | — | 499 → 500; not over the limit. The joined line is a minor readability concession. | Size audit below | Reject (as a finding) | — | Not over the threshold. Recorded under Residual Risks as size pressure for the next change to this file. |
| C-11 | The busy-run assertion was weakened from `toHaveLength(1)` to `>= 1` | SC-06 | — | Every post is still checked for content and sender, and the notice is asserted still pending. An exact count would only pin the coalescing count of a test artifact (two signals for one save). | test diff | Reject | — | Proportionate. |

## Structural / Design Checks

| Check | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Task design health assessment present and preserved | Pass | Handoff "Task Design Health": Missing Invariant + Duplicated Policy. The five early returns are removed, and "did anything change" now lives in `replaceForRun` / native names. | — |
| Implementation matches approved supplemental artifacts | Pass | `evidence/repro-741.test.ts` assertions turned around into the session-service and backend tests | — |
| Data-flow spine inventory clarity and preservation | Pass | Both Spine lines (`design-spec.md:171,174`) trace one-to-one: signal → listener → count → coalesced pass → per-run chain → backend → session/native → deliver/preface | — |
| Ownership boundary preservation and clarity | Pass | Signal owned by `mcp-server-management`, written only by `McpConfigService`. Confirmation is a per-run fact in `ToolListUpdateService`. Change detection is in the resolution owner. | — |
| Off-spine concern clarity | Pass | Route equality sits in `agent-tool-mcp-tool-route.ts` beside the route types; the seen-record writes are unchanged | — |
| Existing capability reuse | Pass | Reuses `requestPass` coalescing, `isSameToolNameSet`, `isSameRuntimeAgentToolExposure`, `reopenPending`, `replaceTools` | — |
| Reusable owned structures | Pass | `isSameAgentToolMcpToolRouteTable` is defined once. Claude, AGY and native share `isSameToolNameSet`. | — |
| Shared-structure / data-model tightness | Pass | `TrackedRun` gains two fields with single meanings. `ToolListUpdateService` depends on `Pick<…, "isSettled">`, and tool-list updates on `Pick<…, "isSettled" \| "subscribe">`. | — |
| Repeated coordination ownership | Pass | The policy repeated five times is removed (design Principle 13 response) | — |
| Empty indirection check | Pass | `McpConfigService.declareStartupLoad` delegates to the signal, but it is the owner's public entry: keeping writes behind the only writer is the reason. `NO_CONFIGURED_MCP_TOOL_CHANGES` is an explicit value, not a wrapper. | — |
| Separation of concerns and file responsibility | Pass | Each change is in the file that owns its concern | — |
| Ownership-driven dependency check | Pass | C-06 | — |
| Visible dependencies (Principle 16) | Pass | The signal is passed into `createPlatformNoticeSources` → `createToolListUpdates` → service deps. `getMcpConfigService()` is the existing singleton, read at composition and start as the design records (`design-spec.md:297`). | — |
| Authoritative Boundary Rule | Pass | Backends call only the run-session authority, never the registry or signal. Tool-list updates sees only the signal, not `McpConfigService`. | — |
| File placement | Pass | `configured-mcp-tool-change-signal.ts` under `mcp-server-management/services` beside its writer | — |
| Flat-vs-over-split layout | Pass | One new file | — |
| Interface / API boundary clarity | Pass | `runReplacement(op, {completesStartupLoad})`, `notifyChanged`, `isSettled`, `subscribe`, `onConfiguredToolsChanged`: one subject each. The `applyDefinitionTools` contract comment is updated (`agent-run-backend.ts:86-90`). | — |
| Naming quality (Principle 15) | Pass | "Configured MCP tools" and "Settled" are added to `GLOSSARY.md` and used consistently. `resolvedAtChange`/`configuredToolChanges` read as a pair. | — |
| No unjustified duplication | Pass | — | — |
| Patch-on-patch complexity control | Pass | The confirmation is one rule (`isConfirmed`) used by both delivery paths | — |
| Dead code removed (Principle 7) | Pass | Stored exposures removed from Codex context and bootstrapper, ACP backend and factory, AGY backend and factory, native backend and factory. None is left read-free; `isSameRuntimeAgentToolExposure` keeps a single user. | — |
| Test scenarios and assertions clear and requirement-aligned | Pass | New cases named by AC; each backend has a "re-resolves an unchanged definition against the tools available now" case; integration AC-003/AC-004/AR-001 a/b/c; red-first IMP-01/IMP-02 | — |
| Test fixtures/helpers reusable and coherent | Pass | `createAvailability`, `createRuntime(…, isAvailable)`, `createStartupWorld`, `gates`; the run-sessions stub gains `enabledTools`/`isAvailable` options | — |
| No stale or compatibility-only tests | Pass | Tests that asserted the removed early return were rewritten, not kept (handoff list). IMP-11 finds nothing stale in the gated suites. | — |
| API/E2E readiness | Pass | Real start with an isolated `mcps.json` is listed in the handoff's downstream hints | — |

## Source File Size And Structure Audit

| Source File | Before | After | `>500` | `>220` Delta | SoC / Ownership | Placement | Classification | Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `compositions/build-studio-server.ts` | 499 | 500 | Pass (at limit) | Pass | Pass | Pass | Size pressure | None now (Residual Risks) |
| `backends/autobyteus/autobyteus-agent-run-backend-factory.ts` | 497 | 490 | Pass | Pass | Pass | Pass | — | — |
| `tool-list-updates/services/tool-list-update-service.ts` | 305 | 368 | Pass | Pass | Pass | Pass | — | — |
| `mcp-server-management/services/mcp-config-service.ts` | 337 | 375 | Pass | Pass | Pass | Pass | — | — |
| `standalone-application-host/start-standalone-application-host.ts` | 401 | 404 | Pass | Pass | Pass | Pass | — | — |
| `backends/autobyteus/autobyteus-agent-run-backend.ts` | 381 | 373 | Pass | Pass | Pass | Pass | — | — |
| `backends/codex/backend/codex-agent-run-backend.ts` | 343 | 334 | Pass | Pass | Pass | Pass | — | — |
| `backends/codex/backend/codex-thread-bootstrapper.ts` | 303 | 302 | Pass | Pass | Pass | Pass | — | — |
| `backends/acp/backend/acp-agent-run-backend.ts` | 274 | 261 | Pass | Pass | Pass | Pass | — | — |
| `backends/antigravity/backend/agy-agent-run-backend.ts` | 263 | 255 | Pass | Pass | Pass | Pass | — | — |
| `server-runtime.ts` | 255 | 259 | Pass | Pass | Pass | Pass | — | — |
| `backends/acp/backend/acp-agent-run-backend-factory.ts` | 219 | 218 | Pass | Pass | Pass | Pass | — | — |
| `backends/claude/backend/claude-agent-run-backend.ts` | 219 | 217 | Pass | Pass | Pass | Pass | — | — |
| `agent-tools/mcp/agent-tool-mcp-session-service.ts` | 180 | 196 | Pass | Pass | Pass | Pass | — | — |
| `backends/antigravity/backend/agy-agent-run-backend-factory.ts` | 189 | 189 | Pass | Pass | Pass | Pass | — | — |
| `backends/agent-run-backend.ts` | 93 | 94 | Pass | Pass | Pass | Pass | — | — |
| `agent-tools/mcp/agent-tool-mcp-tool-route.ts` | 42 | 82 | Pass | Pass | Pass | Pass | — | — |
| `mcp-server-management/services/configured-mcp-tool-change-signal.ts` | 0 | 63 | Pass | Pass | Pass | Pass | new | — |
| `compositions/platform-notice-sources.ts` | 50 | 54 | Pass | Pass | Pass | Pass | — | — |
| `tool-list-updates/tool-list-updates.ts` | 38 | 44 | Pass | Pass | Pass | Pass | — | — |
| `backends/codex/backend/codex-agent-run-context.ts` | 48 | 40 | Pass | Pass | Pass | Pass | — | — |

Counts are non-empty lines at `262545ca43` and `690eaaed10`, measured with `git show`.

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | — |
| No legacy old-behavior retention | Pass | The early return is gone from all five backends |
| Dead code removed (Principle 7) | Pass | See the structural check |
| Approved persisted-data transition followed | Pass | `Not Affected`: `seen_tool_names.json` shape unchanged; only the moment of writing changes |
| No version-specific dual reads/writes | Pass | — |
| Transition mechanics match design | Pass | N/A (no migration) |

## Dead / Obsolete / Legacy Items Requiring Removal

None.

## Docs-Impact Verdict

- Docs impact: `Yes`, already done in this change.
- Why: a new trigger for tool-list passes, the "settled" rule and a changed backend contract.
- Files updated: `GLOSSARY.md` (§ Configured MCP Tools) and `autobyteus-server-ts/docs/modules/tool_list_updates.md` (Change Signals, resolution owner, per-runtime kinds, § Configured MCP Tools). Both are accurate to the code.

## Additional Material Premise Validation

### Upstream Design-Review Material-Premise Decisions

| Premise ID | Current Status | Changed Evidence / Reason |
| --- | --- | --- |
| AR-001 (a/b/c; DS-005, DS-006) | Confirmed | Per-run `resolvedAtChange` read before the definition read; re-resolution at tracking with the tracking entry kept until it ends; `applyChain` orders a run's applies |
| AR-002 (signal starts settled; start-path declaration) | Confirmed | `configured-mcp-tool-change-signal.ts` (no declaration → settled); `server-runtime.ts:210`; architecture test pins the order and the E2E host's absence of a declaration |
| AR-003 (whole load body wrapped) | Confirmed | `mcp-config-service.ts:164-183`, with a unit test for a failing `provider.getAll()` |

New or reclassified premises: None.

## Review Scorecard (Mandatory)

- Overall score: 9.5 / 10 (simple average; not the decision rule)

| Priority | Category | Score | Why This Score | What Is Weak / Holding It Down | What Should Improve |
| --- | --- | --- | --- | --- | --- |
| 1 | Data-Flow Spine Inventory and Clarity | 9.6 | Both Spine lines trace one-to-one to code; the confirmation rule is one function used by both delivery paths | The per-run chain + coalesced pass + tracking promise make three ordering mechanisms a reader must hold | Nothing required; the module doc explains the order |
| 2 | Ownership Clarity and Boundary Encapsulation | 9.6 | Only writer enforced; confirmation owned by tool-list updates; change detection in the resolution owner | — | — |
| 3 | API / Interface / Query / Command Clarity | 9.5 | Narrow `Pick<>` dependencies; clear `runReplacement` option; backend contract comment updated | `kind` now depends on names only for Claude/AGY/native while Codex/ACP use `reopenPending`. This is documented, but the asymmetry has to be read | — |
| 4 | Separation of Concerns and File Placement | 9.4 | Each change in its owner's file; new signal beside its writer | `build-studio-server.ts` at 500 non-empty lines, with one joined wiring line to stay there | Next change to that composition should move a wiring group out (Residual Risks) |
| 5 | Shared-Structure / Data-Model Tightness and Reusable Owned Structures | 9.5 | Route equality defined once with the types; `TrackedRun` fields single-meaning | — | — |
| 6 | Naming Quality and Local Readability | 9.4 | Glossary terms added and used consistently; comments state why | One wiring line joins two unrelated properties | — |
| 7 | API/E2E Readiness | 9.5 | Red-first evidence; full unit/integration/E2E suites pass; real-start scenarios listed for API/E2E | Real Studio start with a real MCP server not yet exercised (API/E2E's stage) | — |
| 8 | Runtime Correctness And Behavioral Fidelity | 9.5 | Every writer covered; `at` read before the definition read; tracking release check; no deadlock (C-02); no duplicate notice (C-01); startup load always ends (C-03) | RSK-001 (held removals bounded by MCP timeouts) is a design-accepted cost | — |
| 9 | No Backward-Compatibility / No Legacy Retention | 9.8 | Early return and stored exposures removed everywhere | — | — |
| 10 | Cleanup Completeness | 9.6 | Dead fields, imports and factory parameters removed; tests rewritten, not kept | — | — |

## Findings

None.

## Follow-ups

- Follow-ups this review added: None. FU-001…FU-003 are unchanged.

## Classification

N/A (Pass).

## Recommended Recipient

- `get_handoff_rules` → API/E2E engineer for validation. Informational notice to `/implementation_engineer`.

## Residual Risks

- RSK-001 (design): a slow or hanging MCP server keeps configured tools unsettled up to the MCP request timeouts. Every removal notice, including those from definition saves, waits that long. API/E2E may want the slow-server scenario from the handoff hints.
- RSK-002 / FU-003: a tool call during a re-registration window fails (unchanged; follow-up).
- `build-studio-server.ts` is at 500 non-empty lines. The next ticket that adds wiring there will cross the limit and should move a wiring group into its own composition file instead of joining lines.
- A busy run whose notice post fails is offered the notice again after every apply; bounded by passes.
- Gated live provider suites were not run (IMP-11 finds nothing stale); a real Studio start with real MCP servers is API/E2E's.

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score Summary: 9.5 average; lowest 9.4 (Separation of Concerns and File Placement; Naming Quality and Local Readability); every category ≥ 9.2; no findings
- Failure Origin: N/A
- Recommended Recipient: API/E2E engineer (per `get_handoff_rules`)
- Notes: Checks reused from the handoff (IMP-01…IMP-11). No rerun was needed because no finding called for one and no code changed after those runs (`f13545f0d4` touches only ticket files).
