# Design Review Report — autobyteus-741 (tool-list-vanished-tools)

## Review Round Meta

- Upstream Requirements Doc: `/Users/normy/autobyteus_org/autobyteus-worktrees/tool-list-vanished-tools/tickets/in-progress/tool-list-vanished-tools/requirements-doc.md` (SR-001, Approved)
- Upstream Investigation Notes: `/Users/normy/autobyteus_org/autobyteus-worktrees/tool-list-vanished-tools/tickets/in-progress/tool-list-vanished-tools/investigation-notes.md`
- Upstream Solution Revision Record: `/Users/normy/autobyteus_org/autobyteus-worktrees/tool-list-vanished-tools/tickets/in-progress/tool-list-vanished-tools/solution-revision-record.md`
- Reviewed Design Spec: `/Users/normy/autobyteus_org/autobyteus-worktrees/tool-list-vanished-tools/tickets/in-progress/tool-list-vanished-tools/design-spec.md` (SR-002, Ready)
- Supplemental Task Artifacts Reviewed: `evidence/repro-741.test.ts`, `follow-ups.md` (FU-001…FU-003), `solution-handoff.md`
- Relevant Solution Revision IDs: `SR-001`, `SR-002`
- Architecture Review Revision Record: `/Users/normy/autobyteus_org/autobyteus-worktrees/tool-list-vanished-tools/tickets/in-progress/tool-list-vanished-tools/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-003`
- Current Review Round: `3` (the user asked for a focused recheck of ownership, spines and dependencies on SR-002; no design change since round 2)
- Trigger: Solution Designer re-review request (SR-002, design revised after ARCH-REV-001), 2026-12-06, branch at `96746d3ad2`
- Prior Review Round Reviewed: `1` (ARCH-REV-001, Fail: AR-001, AR-002, AR-003)
- Latest Authoritative Round: `3`
- Current-State Evidence Basis: branch `codex/tool-list-vanished-tools` at `cb8612a590` (base `origin/personal` `262545ca43`; no source changes). Files opened: `tool-list-update-service.ts` (whole), `tool-list-updates.ts`, `mcp-config-service.ts` (whole), `startup/background-runner.ts`, `startup/mcp-loader.ts`, `server-runtime.ts:225-260`, `agent-tool-mcp-session-service.ts`, `agent-tool-mcp-session-registry.ts`, `agent-tool-mcp-tool-route.ts`, `agent-tool-mcp-catalog.ts:95-180`, `configured-mcp-agent-tool-source.ts`, `application-agent-tool-route.ts`, `application-agent-tool-declaration-snapshot.ts`, the five backends' `applyDefinitionTools`, `claude-agent-tools-mcp-session-state.ts`, `agent-run-manager.ts:140-190`, `autobyteus-ts/src/agent/agent.ts:59-84`, `agent-definition-change-signal.ts`, `tests/e2e/helpers/studio-runtime-test-server.ts`, `tests/e2e/runtime/autobyteus-native-tool-search.e2e.test.ts:270-295`, `tests/e2e/runtime/live-tool-list-updates.e2e.test.ts`.

## Round 3 Scope (Ownership, Spines, Dependencies Recheck)

The user asked to make sure ownership, the data-flow spines and the dependencies are clear. Each was checked again against the code.

**Ownership: one owner per fact and per sequence (verified).**

| Fact / sequence | Single owner | Evidence that nothing else does it |
| --- | --- | --- |
| Changing configured MCP tools in the registry | `McpConfigService` | No call to `registerServer`, `reloadAllMcpTools` or `unregisterToolsFromServer` outside it in the server (`grep`); none outside `tool-registrar.ts` in `autobyteus-ts`. The cache preloader and the GraphQL resolver only read (`cache-preloader.ts:14-16`) or call its operations (`mcp-server.ts:36`) |
| Settled (registry complete) | `ConfiguredMcpToolChangeSignal`, written only by `McpConfigService` | Consumers get `Pick<…, "isSettled" \| "subscribe">` |
| Declaring the startup load | `server-runtime.ts` (the scheduler of the load) | The only call, before restore (`:206` vs `:255`, `:260`) |
| Resolving a run's Agent Tools and deciding "changed?" | `AgentToolMcpSessionService` | Backends no longer compare exposures |
| Giving the runtime its list | each backend | at once (Claude, AGY, native), at the next turn start (Codex, ACP) |
| Applying a run's tools, in order | `ToolListUpdateService` (per-run chain) | It is the only caller of `AgentRun.applyDefinitionTools` (`tool-list-update-service.ts:198`; `agent-run.ts:163` forwards to the backend) |
| A run's confirmation, notices, seen record | `ToolListUpdateService` | — |

**Spines.** Each node has one owner, in call order. One spine needs a clearer owner statement in the document (AR-004).

**Dependencies (one-way).** The arrows, all verified:

```
server-runtime ──declareStartupLoad──▶ McpConfigService ◀──loadAllAndRegister── startup/mcp-loader (background task)
GraphQL MCP resolvers ──operations──▶ McpConfigService ──owns──▶ ConfiguredMcpToolChangeSignal
build-studio-server ──toolChanges──▶ createPlatformNoticeSources ──▶ createToolListUpdates ──subscribe──▶ signal
signal ──notification (no data)──▶ ToolListUpdateService.onConfiguredToolsChanged
ToolListUpdateService ──isSettled──▶ signal (Pick)
ToolListUpdateService ──applyDefinitionTools──▶ AgentRun ──▶ backend ──replaceForRun──▶ AgentToolMcpSessionService ──▶ catalog ──▶ tool registry
```

Forbidden, and nothing does it: `mcp-server-management` → tool-list updates or run code; `ToolListUpdateService` → `McpConfigService` or the registrar; backends → the registry or the signal.

The dependency rules in the design document do not list all of these (AR-005).

### AR-004 — DS-001 names two governing owners

- Type: Design Impact. Severity: `Low`; lowers category 3.
- The problem: the spine inventory gives DS-001's governing owner as "`ToolListUpdateService` (pass), `McpConfigService` (signal)", an "A + B" owner (Principle 2). The arrow chain itself has one owner per node, and the hand-over between the two is a notification (the Return/Event spine). Nothing built changes; a reader just can't tell from the inventory which owner decides the outcome.
- Required update: give DS-001 one governing owner, `ToolListUpdateService`. Its trigger is the notification. The trigger's own spine (`McpConfigService` operation → signal state → listeners) is DS-004 and the Return/Event spine, owned by `McpConfigService` / the signal.

### AR-005 — The dependency rules are stale after SR-002

- Type: Design Impact. Severity: `Low`; lowers category 4.
- The problem:
  - The design says `getMcpConfigService()` is "read once in `build-studio-server.ts`". Since SR-002, `server-runtime.ts` reads it too (to declare the load), and the load itself runs through `startup/mcp-loader.ts:11`.
  - The startup-load lifecycle (declare → restore → load → settle) has three edges, and "Allowed directions" lists none of them: `server-runtime` → `McpConfigService.declareStartupLoad`, `startup/mcp-loader` → `loadAllAndRegister`, and the existing `ToolListUpdateService` → `AgentRun.applyDefinitionTools`.
  - Principle 16's three conditions still hold (one singleton; created on first call; no cycle), so nothing built changes.
- Required update: list these edges in "Dependency Rules", and correct "read once" to the three reads and why each holds.
- Recommendation (optional): let `buildStudioServer` return its `McpConfigService` (or a `declareStartupLoad` handle), so `server-runtime` declares on the composition's own instance instead of a second lookup. That makes "same instance" visible in code.

## Round 2 Scope (SR-002)

Requirements are unchanged (SR-001). The design changes only where ARCH-REV-001 pointed. Each change was checked against the code.

- **AR-001 is resolved.** Confirmation is now a per-run fact owned by `ToolListUpdateService` (DS-005, DS-006):
  - `onConfiguredToolsChanged` raises the change count synchronously. The signal calls its listeners synchronously after its state update (DS-004, as `agent-definition-change-signal.ts:15-23`), so no input can see "settled" before the count rises.
  - A run is confirmed when the tools are settled **and** `resolvedAtChange` equals the count. `resolvedAtChange` is the count read on the run's apply chain before its `applyDefinitionTools`.
  - (a) A run the settle pass hasn't reached is unconfirmed, so its removal is held.
  - (b) Every newly tracked run is re-resolved once inside `trackRun`. A Codex, ACP, AGY or native run resolved in preparation (`agent-run-manager.ts:140-188`) and published after the pass started is covered. Restore already builds its tools from the current definition by ID (`codex-thread-bootstrapper.ts:200-211`, `agy-agent-run-backend-factory.ts:114-118`), so the re-resolution changes nothing else for the run. It does no MCP I/O, and with the `replaceForRun` no-op it changes nothing when nothing changed.
  - (c) `deliverIfBusy` runs after every apply. It still returns early for a run waiting for a turn start (`tool-list-update-service.ts:213`).
  - Red-first tests are named for (a), (b) and (c), plus an unchanged definition-change removal.
- **AR-002 is resolved.** The signal starts settled. `server-runtime.ts`, which schedules the load (`:260`), calls `McpConfigService.declareStartupLoad()` right after `buildStudioServer` returns (`:200-206`). That is before `prepareBeforeListen`, listen, `recoverAfterListen` and restart resume (`:255`). The in-process E2E host declares nothing and stays settled, so `autobyteus-native-tool-search.e2e.test.ts:287-293` passes unchanged. A source-order test in `tests/architecture/` and a "new service is settled" test are added.
- **AR-003 is resolved.** The example wraps the whole `loadAllAndRegister` body (read, sync, reload), with a test that a failing `provider.getAll()` still settles.
- **Recommendations adopted:**
  - application routes compared by identity and `declarationSnapshot.fingerprint`;
  - the `replaceForRun` comment on `configuredMcpToolSources`;
  - the `resetInstance()` note.
- **Rename dropped.** `onDefinitionsChanged` stays, and `onConfiguredToolsChanged` is added: two entry points named for their triggers, sharing one coalesced pass. Sound.
- **Implementation notes (not findings):**
  - Today `trackRun` removes the run from `tracking` right after `runs.set` (`tool-list-update-service.ts:262-263`). Keep the `tracking` entry (and its release check at `:253`) until the first re-resolution ends. Otherwise `takePreface` and passes do not wait for it, as DS-006 intends. Without the wait no false notice results (the run is unconfirmed), but the first input could miss an addition.
  - The first re-resolution runs at `runPublished`, before the restart reminder's input. If a run is already `running` there, `deliverIfBusy` may post its notice on its own rather than combine it with that input. `inFlight` prevents a duplicate.

## Routing Classification Review

- Task size: `Medium` — agreed. About 13 production files in existing owners; one new small class; no API or stored-shape change.
- Architectural risk: `High` — agreed. A new event source into the pass, a "settled" lifecycle across startup and user operations, a changed `replaceForRun` contract, and the early return removed on all five runtimes (blast radius: every run).
- Classification rationale reviewed: yes (design-spec "Task Size And Architectural Risk").
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none.

## Upstream Behavior And Production-Path Basis Confirmation

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: a running agent (any runtime) gets the configured MCP tools its definition lists once they are registered; no removal is announced or recorded while configured tools are not settled; a confirmed removal is announced as usual; startup order unchanged.
- Relevant existing behavior and evidence confirmed:
  - restore before registration: `server-runtime.ts:255` (`void restartResumer…then(runningRunRestorer.restore)`) before `:260` (`scheduleStudioBackgroundTasks`), whose task calls `loadAllAndRegister` (`mcp-loader.ts:11`);
  - resolution only at activation or `replaceForRun` (`agent-tool-mcp-session-service.ts:62-107`);
  - all five early returns (`claude…:199`, `codex…:260`, `acp…:210`, `agy…:156`, `autobyteus…:168`);
  - passes only on definition changes (`tool-list-updates.ts:27`);
  - `takePreface` announces any diff (`tool-list-update-service.ts:115`).
- Scope guardrail confirmed: in-scope UC-001…UC-004; out of scope FU-001, FU-003, registration speed, restart resume; preserved BEH-004, REQ-006, notice texts and delivery (AC-007).
- Every prospective blocking `Design Impact` finding traceable to an approved ID: `Yes` (AR-001: REQ-002, REQ-003, AC-001, AC-003, AC-005, BEH-003 delivery; AR-002: AC-007, AC-009, BEH-004).
- Remaining material ambiguity: none.
- Statements about existing code the design relies on, opened at their cited lines: all cited lines hold, including the design's premises:
  - `McpConfigService`'s constructor does no I/O (`mcp-config-service.ts:126-132`);
  - `replaceToolExposure` has no side effect (`agent-tool-mcp-session-registry.ts:63-77`);
  - `replaceTools` keeps instances whose name stays (`agent.ts:65-84`).
  Round 1 found two incomplete statements (AR-001, AR-002); SR-002 corrects both (Round 2 Scope).

| Behavior ID | Kind | Design Alignment With Approved Intent | Approved Trigger / Contract And Current-State Evidence | Target Outcome / Path / Spine Coherence | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | System | Pass | Pass | Pass (DS-006: every newly tracked run re-resolved once; DS-001 passes) | Confirmed | — |
| BEH-002 | System | Pass | Pass | Pass (per-run confirmation, DS-005; the load declared by its scheduler) | Confirmed | — |
| BEH-003 | System, User | Pass | Pass | Pass (`deliverIfBusy` after every apply) | Confirmed | — |
| BEH-004 | User | Pass | Pass | Pass (a host that declares no load is settled) | Confirmed | — |
| BEH-005 | User | Pass | Pass (`mcp-config-service.ts:207-210, 225-229, 256-259`) | Pass (`notifyChanged` after the unregister, settled stays true) | Confirmed | — |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope Clear | Linked | Internally Complete | Consistent | Status And Approval Clear | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/repro-741.test.ts` | Pass | Pass | Pass | Pass | Pass (evidence only) | — |
| `follow-ups.md` | Pass | Pass | Pass | Pass | Pass | — |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment is present for the current task posture | Pass | Bug Fix | — |
| Root-cause classification is explicit and evidence-backed | Pass | Missing Invariant + Duplicated Policy; E-11, E-14, reproduction | — |
| Refactor decision is explicit | Pass | Yes: early return moves into `replaceForRun` | — |
| Refactor decision is supported by the concrete design sections | Pass | Removal plan, DS-003 | — |

## Data Contract Verdict

`N/A`: no stored or exchanged shape changes. `seen_tool_names.json` keeps its list of names. The signal carries no data, like `AgentDefinitionChangeSignal` (`agent-definition-change-signal.ts:12-31`).

## Spine Inventory Verdict

| Spine ID | Scope | Readable | Narrative Clear | Facade Vs Owner | Naming | One Owner Per Node, In Call Order | Off-Spine Off Main Line | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | Pass | Pass | Pass | Pass | Pass (runs published after the pass starts are covered by DS-006) | Pass | Pass |
| DS-002 | Primary | Pass | Pass (the narrative and the rule now agree: confirmed = settled + re-resolved since the last change) | Pass | Pass | Pass | Pass | Pass |
| DS-005 | Bounded local | Pass | Pass | N/A | Pass | Pass (count raised synchronously, `at` read on the run's chain before its apply) | Pass | Pass |
| DS-006 | Primary | Pass | Pass | N/A | Pass | Pass (publication → tracking → first re-resolution → tracking settles) | Pass | Pass |
| DS-003 | Bounded local | Pass | Pass | N/A | Pass | Pass | Pass | Pass |
| DS-004 | Bounded local | Pass | Pass | N/A | Pass | Pass (listeners run synchronously after the state update, as `AgentDefinitionChangeSignal.notifyChanged`) | Pass | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Point Clear | Internals Stay Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `McpConfigService` (signal writer) | Pass | Pass | Pass | Pass | Every registry change of configured tools goes through it (E-07 confirmed) |
| `AgentToolMcpSessionService.replaceForRun` | Pass | Pass | Pass | Pass | Backends no longer compare exposures |
| `ToolListUpdateService` | Pass | Pass | Pass | Pass | Knows only "settled" and "changed" |

## Dependency Direction / Forbidden Shortcut Verdict

| Owner / Boundary | Allowed Clear | Forbidden Explicit | Coherent | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `tool-list-updates` → signal type | Pass | Pass | Pass | Pass | — |
| Compositions → `mcp-server-management` | Pass | Pass | Pass | Pass | — |
| Startup-load lifecycle (signal start vs loader) | Pass | Pass | Pass | Pass | Declared by `server-runtime.ts`, the owner that schedules it |

Principle 16: `Pass`. The signal starts settled; the owner that schedules the load declares it first (AR-002 resolved). The `getMcpConfigService()` lookup meets the three conditions as recorded. A forgotten declaration is covered by the start-path source-order test (design Risks).

## Interface Boundary Verdict

| Interface | Subject Clear | Singular | Identity Explicit | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `ConfiguredMcpToolChangeSignal` (`isSettled`, `subscribe`, `runReplacement`, `notifyChanged`) | Pass | Pass | N/A | Low | Pass |
| `NO_CONFIGURED_MCP_TOOL_CHANGES` | Pass | Pass | N/A | Low | Pass |
| `replaceForRun` (no-op when unchanged) | Pass | Pass | Pass (`runId`) | Low | Pass |
| `onDefinitionsChanged` (kept), `onConfiguredToolsChanged` (new) | Pass | Pass | N/A | Low | Pass |
| `McpConfigService.declareStartupLoad()` | Pass | Pass | N/A | Low | Pass |

Empty indirection check: `Pass`. The signal owns state and listeners. Consumers take `Pick<…>` of it, and no port is added.

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked | Decision Sound | New Piece Justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Change event | Pass | Pass | Pass | Pass | Same shape as `AgentDefinitionChangeSignal`; a separate subject, so a separate class |
| Pass over runs | Pass | Pass | N/A | Pass | Existing coalesced pass |
| "Did the session change" | Pass | Pass | N/A | Pass | Owner of resolution |

## Subsystem / Capability-Area Allocation Verdict

| Subsystem | Allocation Clear | Decision Sound | Supports Spine Owners | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `mcp-server-management` | Pass | Pass | Pass | Pass | — |
| `tool-list-updates` | Pass | Pass | Pass | Pass | Per-run confirmation and the first re-resolution |
| `agent-tools/mcp` | Pass | Pass | Pass | Pass | — |
| backends | Pass | Pass | Pass | Pass | Two delivery forms and the activation-before-publication form traced (E-18, DS-006) |
| compositions / server runtime | Pass | Pass | Pass | Pass | `server-runtime.ts` declares the load |

## Reusable Owned Structures Verdict

| Structure | Evaluated | Shared File Sound | Ownership Clear | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Name-set comparison (`isSameToolNameSet`) | Pass | Pass | Pass | Pass | Existing |
| Route-table equality | Pass | Pass | Pass | Pass | Next to the route types |

## Shared Structure Tightness Verdict

| Structure | One Meaning Per Field | Redundant Removed | Overlap Controlled | Core Vs Variant | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Signal state (`loaded`, `replacing`) | Pass | Pass | Pass | N/A | Pass | — |

Derived consumers: `Pass`. The seen record has one writer and one reader. `tools/list_changed` is now sent only on a real change.
Vocabulary: `Pass`. "Configured MCP tool" and "settled" get GLOSSARY rows. The two pass triggers are named for what triggers them (SR-002 drops the rename). "Confirmed" is a design-only term, defined once.

## File Responsibility Mapping Verdict

`Pass` for every file in the design's table, including `server-runtime.ts` (SR-002). `tool-list-update-service.ts` grows by about 40 lines and stays under 500.

## Subsystem / Folder / File Placement Verdict

| Path | Placement Clear | Folder Matches Owner | Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `src/mcp-server-management/services/configured-mcp-tool-change-signal.ts` | Pass | Pass | Low | Pass | Next to its only writer |

## Removal / Decommission Completeness Verdict

| Item | Named | Replacement Clear | Scope Explicit | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Five early returns | Pass | Pass | Pass | Pass | Lines confirmed |
| `isSameRuntimeAgentToolExposure` imports in the five backends | Pass | Pass | Pass | Pass | Each backend's only use is the early return (grep); the function stays for `replaceForRun` |
| `onDefinitionsChanged` name | N/A | N/A | N/A | Pass | Kept in SR-002; nothing to remove |

## Legacy / Backward-Compatibility Verdict

| Area | Retention Exists | Clean-Cut Explicit | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Tool re-resolution path | No | Pass | Pass | One `applyDefinitionTools` path; a separate `refreshTools` is rejected |

## Persisted-Data Transition Verdict

| Stored Subject | Decision | Evidence Sufficient | Proportionate | Migration Safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `seen_tool_names.json` | Not Affected | Pass | Pass | N/A | Pass | Only the moment of writing changes |

## Change / Refactor Safety Verdict

| Area | Sequence Realistic | Temporary Seams Explicit | Cleanup Explicit | Verdict |
| --- | --- | --- | --- | --- |
| Red-first, signal, service, backends, wiring, tests, docs | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed | Present And Clear | Bad Shape Explained | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Removal hold | Yes | Pass (`isConfirmed` + `announceableDiff`) | Pass (`isSettled()` alone rejected) | Pass | — |
| Startup load wrap | Yes | Pass (the whole body) | Pass | Pass | — |
| Backend after the change | Yes | Pass | Pass | Pass | — |

## Material Premise Validation

### PR-001 — An input reaches a run after the tools settle but before the settle pass has re-resolved it

- Related requirement: REQ-003, AC-003, AC-004
- Behavior IDs: BEH-002
- Initiating basis kind: `System`
- Trigger: SCN-001. A restored run receives messages from its team or the user while the startup load ends.
- Path:
  - `runReplacement` ends: state settled, then listeners run synchronously;
  - `refreshTrackedRuns` sets `passRunning`;
  - `applyToTrackedRuns` awaits tracking, then applies run by run with `await getAgentDefinitionById` and `await applyDefinitionTools` (`tool-list-update-service.ts:175-207`).
  - Meanwhile `takePreface` for a run not yet applied computes `diffToolNames(seen 19, current 15)`, and `isSettled()` is true.
- Consequence: "No longer available: droplet_…" is announced and recorded. The pass then gives the tools back, and the next input says "Now available". That is the ticket's defect.
- Reachability: `Reachable`. The window lasts as long as the pass, which is short and grows with the number of runs.
- Review consequence: part of AR-001; resolved in SR-002 (DS-005).

### PR-002 — A run's session is resolved while unsettled, and the run is published after the settle pass started

- Related requirement: REQ-002, REQ-001, AC-001, AC-003, AC-005
- Behavior IDs: BEH-001, BEH-002
- Initiating basis kind: `System` (SCN-001 restore) and `User` (SCN-002 new run)
- Trigger: restart resume and the running-run restorer restore every running run (autobyteus-638), and a person or a delegation starts a run during startup. The startup load ends at a time independent of either.
- Path: `AgentRunManager.beginActivation` → `factory.beginPreparation`. That resolves the session:
  - Codex `codex-thread-bootstrapper.ts:301`, then the thread starts;
  - AGY `agy-agent-run-backend-factory.ts:173`;
  - ACP `acp-agent-run-backend-factory.ts:219`;
  - native tools are built in its factory.
  Then `onPublished` → `runPublished` (`agent-run-manager.ts:165,188`).
  The settle pass waits only for runs in `tracking` and iterates the runs tracked at that moment (`tool-list-update-service.ts:177-178`). A run still in preparation is in neither.
  Claude is not affected: its session activates lazily on `getToolNames()` at tracking (`claude-agent-tools-mcp-session-state.ts:22-50, 63-65`).
- Consequence:
  - the run lacks the configured tools until some later change (REQ-002, AC-001, AC-005 broken);
  - its first input announces and records "No longer available" (REQ-003, AC-003 broken).
- Reachability: `Reachable`. The window is each run's preparation time, seconds for a Codex thread or an ACP process, during a restore of many runs.
- Review consequence: part of AR-001; resolved in SR-002 (DS-006).

### PR-003 — A Studio host built without `server-runtime` never runs the startup load

- Related contract: AC-009 (the server E2E suite passes); BEH-004 and AC-007 (preserved).
- Initiating basis kind: `Contract` (TESTING.md's server E2E suite, through the one in-process start path `startStudioE2eRuntimeServer`, kept by `tests/architecture/e2e-node-credential-paths.test.ts`).
- Path:
  - `studio-runtime-test-server.ts:61` builds the Studio, then listens; it never calls `scheduleStudioBackgroundTasks` or `loadAllAndRegister`.
  - With the design, the composition's `getMcpConfigService()` creates the signal with `startupLoadPending: true`, and it never settles.
  - `autobyteus-native-tool-search.e2e.test.ts` is ungated (`describe` at `:83`). At `:287-293` it removes a tool from the definition and expects "No longer available: ALPHA".
- Consequence: the suite fails, and the cause is silent.
- Reachability: `Reachable` (production uses `server-runtime`, so the product path is not affected).
- Review consequence: AR-002; resolved in SR-002 (the signal starts settled).

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`.

## Findings

- AR-004 (Low, category 3) and AR-005 (Low, category 4), document corrections. See "Round 3 Scope". They change neither what is built nor how it behaves, so the review still passes.
- AR-001, AR-002 and AR-003 (ARCH-REV-001) are resolved in SR-002.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Behavior Basis And Product Reality | 10 | — |
| 2 | Data Contract And Persisted-Data Transition | N/A (no stored or exchanged shape changes; persisted decision `Not Affected` passes) | — |
| 3 | Data-Flow Spine Inventory and Clarity | 9 | AR-004 (Low) |
| 4 | Ownership Clarity and Boundary Encapsulation | 9 | AR-005 (Low) |
| 5 | API / Interface / Query / Command Clarity | 10 | — |
| 6 | Shared-Structure / Data-Model Tightness and Reusable Owned Structures | 10 | — |
| 7 | Separation of Concerns and File Placement | 10 | — |
| 8 | No Backward-Compatibility / No Legacy Retention | 10 | — |
| 9 | Cleanup Completeness | 10 | — |
| 10 | Design Actionability | 10 (AR-003 resolved) | — |

- Overall: 9.8 / 10 (nine applicable categories). Every category is at or above the bar of 9.

## Classification

N/A (Pass).

## Recommended Recipient

Implementation Engineer (`/implementation_engineer`); informational notice to the Solution Designer.

## Residual Risks

- RSK-001: removal notices wait up to the MCP timeouts per slow server. Accepted in DEC-002.
- RSK-002 / FU-003: a call during a re-registration fails. Out of scope.
- A run whose apply keeps failing stays unconfirmed, so its removals stay held (logged). This is accepted in the design's Risks.
- Round 1 recommendations, all adopted in SR-002:
  - **Application route equality.** The route is plain data. Compare its `declarationSnapshot` by `fingerprint` (`application-agent-tool-declaration-snapshot.ts:6-9`) plus its identity fields, not by reference: each resolution clones it (`application-agent-tool-route.ts:26-38`). With that, the design's escalation trigger ("non-plain route values") does not fire.
  - **The `replaceForRun` doc comment.** The record also stores `configuredMcpToolSources`. These are exactly the configured routes without `kind` (`agent-tool-mcp-catalog.ts:156-158`), so equal routes mean equal sources. Say so in the comment, so a later reader doesn't add a second comparison.
  - **Test singletons.** Tests that call `McpConfigService.resetInstance()` after a composition was built leave the tool-list service on the old signal. Keep such tests from relying on configured-tool notifications.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass` (PR-001, PR-002, PR-003 Reachable; each is handled by SR-002)
- Notes (round 3): Ownership and dependency direction are verified single and one-way in the code. Two Low document corrections are open (AR-004, AR-005); implementation may proceed.
- Notes (round 2): SR-002 keeps the round-1 direction and closes each finding locally: per-run confirmation and a first re-resolution in `ToolListUpdateService`, the startup load declared by `server-runtime.ts`, and the whole load body wrapped. Two implementation notes are in "Round 2 Scope".
