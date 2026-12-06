# Design Review Report — autobyteus-741 (tool-list-vanished-tools)

## Review Round Meta

- Upstream Requirements Doc: `/Users/normy/autobyteus_org/autobyteus-worktrees/tool-list-vanished-tools/tickets/in-progress/tool-list-vanished-tools/requirements-doc.md` (SR-001, Approved)
- Upstream Investigation Notes: `/Users/normy/autobyteus_org/autobyteus-worktrees/tool-list-vanished-tools/tickets/in-progress/tool-list-vanished-tools/investigation-notes.md`
- Upstream Solution Revision Record: `/Users/normy/autobyteus_org/autobyteus-worktrees/tool-list-vanished-tools/tickets/in-progress/tool-list-vanished-tools/solution-revision-record.md`
- Reviewed Design Spec: `/Users/normy/autobyteus_org/autobyteus-worktrees/tool-list-vanished-tools/tickets/in-progress/tool-list-vanished-tools/design-spec.md` (SR-001, Ready)
- Supplemental Task Artifacts Reviewed: `evidence/repro-741.test.ts`, `follow-ups.md` (FU-001…FU-003), `solution-handoff.md`
- Relevant Solution Revision IDs: `SR-001`
- Architecture Review Revision Record: `/Users/normy/autobyteus_org/autobyteus-worktrees/tool-list-vanished-tools/tickets/in-progress/tool-list-vanished-tools/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: `1`
- Trigger: Solution Designer handoff, Architecture Design Complete, Medium / High, 2026-12-06
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: `1`
- Current-State Evidence Basis: branch `codex/tool-list-vanished-tools` at `cb8612a590` (base `origin/personal` `262545ca43`; no source changes). Files opened: `tool-list-update-service.ts` (whole), `tool-list-updates.ts`, `mcp-config-service.ts` (whole), `startup/background-runner.ts`, `startup/mcp-loader.ts`, `server-runtime.ts:225-260`, `agent-tool-mcp-session-service.ts`, `agent-tool-mcp-session-registry.ts`, `agent-tool-mcp-tool-route.ts`, `agent-tool-mcp-catalog.ts:95-180`, `configured-mcp-agent-tool-source.ts`, `application-agent-tool-route.ts`, `application-agent-tool-declaration-snapshot.ts`, the five backends' `applyDefinitionTools`, `claude-agent-tools-mcp-session-state.ts`, `agent-run-manager.ts:140-190`, `autobyteus-ts/src/agent/agent.ts:59-84`, `agent-definition-change-signal.ts`, `tests/e2e/helpers/studio-runtime-test-server.ts`, `tests/e2e/runtime/autobyteus-native-tool-search.e2e.test.ts:270-295`, `tests/e2e/runtime/live-tool-list-updates.e2e.test.ts`.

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
  Two statements are incomplete; they are findings: "a pass started by the notification sees the new state" (DS-004), which does not cover the input path or runs in activation (AR-001), and the settled state's start (AR-002).

| Behavior ID | Kind | Design Alignment With Approved Intent | Approved Trigger / Contract And Current-State Evidence | Target Outcome / Path / Spine Coherence | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | System | Pass | Pass | Fail: a non-Claude run activated while unsettled and published after the settle pass is never re-resolved (AR-001) | Needs Correction | AR-001 |
| BEH-002 | System | Pass | Pass | Fail: "settled" is read as "confirmed" before the run is re-resolved (AR-001); never settles in hosts that don't run the load (AR-002) | Needs Correction | AR-001, AR-002 |
| BEH-003 | System, User | Pass | Pass | Fail: a held diff of a busy run is not delivered "now" at confirmation (AR-001 c) | Needs Correction | AR-001 |
| BEH-004 | User | Pass | Pass | Fail only in hosts built without the load: removals held forever (AR-002) | Needs Correction | AR-002 |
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
| DS-001 | Primary | Pass | Pass | Pass | Pass | Fail: the pass reaches only runs already tracked when it starts (`tool-list-update-service.ts:177-178`); runs whose session was resolved before settling but published after are not on the spine (AR-001 b) | Pass | Fail |
| DS-002 | Primary | Pass | Fail: the narrative says "the pass at settling … confirms the removal", the rule reads only `isSettled()` (AR-001 a) | Pass | Pass | Fail: confirmation has no per-run owner | Pass | Fail |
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
| Startup-load lifecycle (signal start vs loader) | Pass | Pass | Fail | Fail | AR-002 |

Principle 16: `Fail` (AR-002). The composition declares "a startup load will come" (`startupLoadPending: true` at construction). Whether one comes is decided elsewhere: `server-runtime.ts:260` runs the background task. A host built by `buildStudioServer` without `server-runtime` (`tests/e2e/helpers/studio-runtime-test-server.ts:61`) never loads. So every removal notice is held for good, silently. The `getMcpConfigService()` lookup itself meets the three conditions as recorded.

## Interface Boundary Verdict

| Interface | Subject Clear | Singular | Identity Explicit | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `ConfiguredMcpToolChangeSignal` (`isSettled`, `subscribe`, `runReplacement`, `notifyChanged`) | Pass | Pass | N/A | Low | Pass |
| `NO_CONFIGURED_MCP_TOOL_CHANGES` | Pass | Pass | N/A | Low | Pass |
| `replaceForRun` (no-op when unchanged) | Pass | Pass | Pass (`runId`) | Low | Pass |
| `refreshTrackedRuns` | Pass | Pass | N/A | Low | Pass |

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
| `tool-list-updates` | Pass | Pass | Fail: per-run confirmation missing (AR-001) | Fail | — |
| `agent-tools/mcp` | Pass | Pass | Pass | Pass | — |
| backends | Pass | Pass | Pass | Pass | Two delivery forms traced; the activation-before-publication form is not traced (AR-001 b) |
| compositions / server runtime | Pass | Fail: the owner of "a startup load is coming" (AR-002) | Pass | Fail | — |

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
Vocabulary: `Pass`. "Configured MCP tool" and "settled" get GLOSSARY rows. The rename `onDefinitionsChanged` → `refreshTrackedRuns` removes a name that would say less than the method does.

## File Responsibility Mapping Verdict

`Pass` for every file in the design's table. AR-001 and AR-002 change what two of those files do (`tool-list-update-service.ts`, and `server-runtime.ts` or `build-studio-server.ts`), not which file owns what.

## Subsystem / Folder / File Placement Verdict

| Path | Placement Clear | Folder Matches Owner | Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `src/mcp-server-management/services/configured-mcp-tool-change-signal.ts` | Pass | Pass | Low | Pass | Next to its only writer |

## Removal / Decommission Completeness Verdict

| Item | Named | Replacement Clear | Scope Explicit | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Five early returns | Pass | Pass | Pass | Pass | Lines confirmed |
| `isSameRuntimeAgentToolExposure` imports in the five backends | Pass | Pass | Pass | Pass | Each backend's only use is the early return (grep); the function stays for `replaceForRun` |
| `onDefinitionsChanged` name | Pass | Pass | Pass | Pass | — |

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
| Removal hold | Yes | Fail: the example's rule is the one AR-001 corrects | Pass | Fail | AR-001 |
| Startup load wrap | Yes | Fail (Low): the `…reloadAllMcpTools…` placement leaves `provider.getAll()` (`mcp-config-service.ts:152`) outside the wrap | Pass | Fail | AR-003 |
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
- Review consequence: part of AR-001.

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
- Review consequence: part of AR-001.

### PR-003 — A Studio host built without `server-runtime` never runs the startup load

- Related contract: AC-009 (the server E2E suite passes); BEH-004 and AC-007 (preserved).
- Initiating basis kind: `Contract` (TESTING.md's server E2E suite, through the one in-process start path `startStudioE2eRuntimeServer`, kept by `tests/architecture/e2e-node-credential-paths.test.ts`).
- Path:
  - `studio-runtime-test-server.ts:61` builds the Studio, then listens; it never calls `scheduleStudioBackgroundTasks` or `loadAllAndRegister`.
  - With the design, the composition's `getMcpConfigService()` creates the signal with `startupLoadPending: true`, and it never settles.
  - `autobyteus-native-tool-search.e2e.test.ts` is ungated (`describe` at `:83`). At `:287-293` it removes a tool from the definition and expects "No longer available: ALPHA".
- Consequence: the suite fails, and the cause is silent.
- Reachability: `Reachable` (production uses `server-runtime`, so the product path is not affected).
- Review consequence: AR-002.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Fail` — Design Impact.

## Findings

### AR-001 — "Settled" is read as "confirmed", but a run's tools are confirmed only once that run is re-resolved after settling

- Type: Design Impact
- Severity: `High`; lowers category 3 (Data-Flow Spine Inventory and Clarity)
- Protects: REQ-002, REQ-003, REQ-001; AC-001, AC-003, AC-004, AC-005; the preserved delivery rule of BEH-003 ("busy: now")
- Scope status: Within Approved Scope. Changes approved behavior: `No`
- The problem: the registry settles before every run reflects it. The design's rule `removed.length > 0 && !isSettled()` uses the registry's state as the run's confirmation. DS-002's own narrative says the confirmation is the pass ("the pass at settling either restores the names or confirms the removal"). Three consequences:
  - **(a) Input during the settle pass (PR-001).** A run not yet reached hears the false removal, and its record forgets the tools. That is the ticket's defect, over a shorter window.
  - **(b) Runs in preparation at settling (PR-002).** For Codex, ACP (Grok, DeepSeek harness), AGY and native, the session or tools are resolved before `runPublished`. A run published after the settle pass started is never re-resolved: it lacks the tools until some later change, and its first input announces them removed. REQ-002 and AC-001 fail for those runtimes. The spine traces the two delivery forms but not this activation-before-publication form.
  - **(c) Busy runs at confirmation.** `applyToRun` calls `deliverIfBusy` only on `applied` (`tool-list-update-service.ts:207`). A busy restored run whose server failed has a held removal; the settle pass returns `unchanged` (names stay 15). So the confirmed removal waits for the next external input instead of being delivered now, as it usually is.
- Evidence: `tool-list-update-service.ts:106-125, 175-208`; `agent-run-manager.ts:140-188`; `codex-thread-bootstrapper.ts:301`; `agy-agent-run-backend-factory.ts:173`; `acp-agent-run-backend-factory.ts:219`; design-spec DS-002 and DS-004, and "Concrete Examples" (removal hold).
- Required update: make confirmation a per-run fact owned by `ToolListUpdateService`. Say who drives it and in what order:
  1. the signal updates its state, then calls its listeners synchronously;
  2. the listener starts `refreshTrackedRuns`;
  3. the pass re-resolves each run through `applyDefinitionTools`;
  4. after each run is applied, its diff becomes announceable, and it is delivered by the usual rule: busy now (whatever the kind, unless it waits for a turn start), otherwise with the next input.

  A removal is announceable only when the tools are settled **and** this run has been re-resolved since the last configured-tool change. For example:
  - a pass that is requested or running counts as unconfirmed (`passRunning` is set synchronously by the listener);
  - every newly tracked run is re-resolved once after tracking, through `applyDefinitionTools`. After this design that call is a no-op when nothing changed, so a run published after a pass started is covered.

  The designer may choose another shape that closes (a)–(c).
  Add the tests to the red-first list:
  - an input during the settle pass;
  - a run whose activation (Codex-style, before publication) spans the settle moment;
  - a busy run whose removal is confirmed at settling.
- Why proportionate: one rule and one call site in the service that already owns passes and notices. No new component.
- Recommended recipient: Solution Designer

### AR-002 — The startup load is declared by the composition but run by `server-runtime`; a host without the load never settles

- Type: Design Impact
- Severity: `Medium`; lowers category 4 (Ownership Clarity and Boundary Encapsulation). It is a hidden ordering dependency that fails Principle 16's "a missing one fails loudly".
- Protects: AC-009 (server E2E suite); BEH-004 and AC-007 (preserved definition-change notices) in every host built from the Studio composition
- Scope status: Within Approved Scope. Changes approved behavior: `No`
- The problem:
  - `McpConfigService` creates its signal with `startupLoadPending: true`, so "a startup load is coming" is decided when the singleton is created.
  - Whether a load runs is decided by `server-runtime.ts:260` (`scheduleStudioBackgroundTasks`).
  - The in-process E2E host (`startStudioE2eRuntimeServer`, `studio-runtime-test-server.ts:61`) builds the Studio without it. Every removal notice there would be held forever, with no error.
  - The ungated `autobyteus-native-tool-search.e2e.test.ts:293` (NTS-E2E-004) and the gated `live-tool-list-updates.e2e.test.ts:156` expect "No longer available" after a definition change (PR-003).
  - The design does not name this, so the implementer would have to invent a harness workaround.
- Required update: let the owner that schedules the startup load declare it, before any restored run can take an input. The design should name the order.
  - Example: the signal starts settled; `server-runtime` calls a `McpConfigService` method that marks the startup load pending before `app.listen` (or at least before `restartResumer.resumeAfterRestart` at `:255`), and the background task's `loadAllAndRegister` completes it.
  - An equivalent: an explicit input from `server-runtime` to `buildStudioServer`.
  - State what `startStudioE2eRuntimeServer` does: it declares no load, or runs the load on its isolated empty config.
  - Add a test that a host which declares no startup load is settled.
- Why proportionate: one call (or one input) at the owner that already schedules the load. No new mechanism.
- Recommended recipient: Solution Designer

### AR-003 — The startup-load wrap must cover the whole load body

- Type: Design Impact
- Severity: `Low`; lowers category 10 (Design Actionability)
- Protects: REQ-003 (holds end at settling); the design's own rule "a failed startup load still settles"
- The problem: the example wraps `…reloadAllMcpTools…` "inside the existing try/catch". `provider.getAll()` (`mcp-config-service.ts:152`) can throw before `reloadAllMcpTools` (`:161`). If only the reload is wrapped, a failed read never completes the startup load, and removals are held forever.
- Required update: state that the whole body of `loadAllAndRegister` (read, sync, reload) runs inside `runReplacement(…, { completesStartupLoad: true })`. Add a test: a failing config read still settles. This can be folded into the AR-002 revision.
- Recommended recipient: Solution Designer

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Behavior Basis And Product Reality | 10 | — |
| 2 | Data Contract And Persisted-Data Transition | N/A (no stored or exchanged shape changes; persisted decision `Not Affected` passes) | — |
| 3 | Data-Flow Spine Inventory and Clarity | 7 | AR-001 |
| 4 | Ownership Clarity and Boundary Encapsulation | 8 | AR-002 |
| 5 | API / Interface / Query / Command Clarity | 10 | — |
| 6 | Shared-Structure / Data-Model Tightness and Reusable Owned Structures | 10 | — |
| 7 | Separation of Concerns and File Placement | 10 | — |
| 8 | No Backward-Compatibility / No Legacy Retention | 10 | — |
| 9 | Cleanup Completeness | 10 | — |
| 10 | Design Actionability | 9 | AR-003 |

- Overall: 9.3 / 10 (nine applicable categories).
- Below the bar: category 3 (AR-001, High) and category 4 (AR-002, Medium).

## Classification

`Design Impact` (AR-001, AR-002, AR-003). No requirement changes.

## Recommended Recipient

Solution Designer (`/solution_designer`).

## Residual Risks

- RSK-001: removal notices wait up to the MCP timeouts per slow server. Accepted in DEC-002.
- RSK-002 / FU-003: a call during a re-registration fails. Out of scope.
- Recommendations (non-blocking):
  - **Application route equality.** The route is plain data. Compare its `declarationSnapshot` by `fingerprint` (`application-agent-tool-declaration-snapshot.ts:6-9`) plus its identity fields, not by reference: each resolution clones it (`application-agent-tool-route.ts:26-38`). With that, the design's escalation trigger ("non-plain route values") does not fire.
  - **The `replaceForRun` doc comment.** The record also stores `configuredMcpToolSources`. These are exactly the configured routes without `kind` (`agent-tool-mcp-catalog.ts:156-158`), so equal routes mean equal sources. Say so in the comment, so a later reader doesn't add a second comparison.
  - **Test singletons.** Tests that call `McpConfigService.resetInstance()` after a composition was built leave the tool-list service on the old signal. Keep such tests from relying on configured-tool notifications.

## Latest Authoritative Result

- Review Decision: `Fail` (Design Impact)
- Material-Premise Gate: `Pass` (PR-001, PR-002, PR-003 Reachable, with forward-traced witnesses)
- Notes: The direction is sound and should stay: one owner signals the change, the existing pass re-resolves, and the "changed?" decision moves into `replaceForRun`. The revision is local: per-run confirmation in `ToolListUpdateService` (AR-001), the owner of the startup-load declaration (AR-002), and the wrap's extent (AR-003).
