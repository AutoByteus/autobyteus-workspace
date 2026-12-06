# Design Spec — autobyteus-741: running agents keep their configured MCP tools

## Solution And Approval Basis

- Current solution revision ID: `SR-001`
- Approved requirements baseline: `requirements-doc.md` at SR-001, approved by the Solution Designer within the direction (user informed in this conversation, 2026-12-06)
- Behavior-defining supplements: None
- User approval of the design: `Not required` (the Task does not ask for it)
- Design status: `Ready`
- Canonical investigation-notes path: `/Users/normy/autobyteus_org/autobyteus-worktrees/tool-list-vanished-tools/tickets/in-progress/tool-list-vanished-tools/investigation-notes.md`
- Authorities read (2026-12-06): `references/architecture-design.md`, `references/design-principles.md`, `DESIGN.md` (worktree root), `TESTING.md` (worktree root); `GLOSSARY.md` searched for "configured MCP", "settled" (no entry for either; see Terminology)
- Project design-principle conflicts or discrepancies: None

## Current-State Read

- **Startup order.** Runs come back before configured MCP tools are registered. `server-runtime.ts:255` starts `restartResumer.resumeAfterRestart(...).then(() => runningRunRestorer.restore())` before `scheduleStudioBackgroundTasks()`, whose "MCP Tool Registration" task calls `McpConfigService.loadAllAndRegister()` (E-04, E-05).
- **Resolution happens once.** A run resolves its tools once, at activation:
  - Agent Tools session: `AgentToolMcpSessionService.activateForRun`, which skips unregistered names (E-09, E-10);
  - native: `resolveAutoByteusAgentTools`, which also skips them (E-12).
- **Nothing re-resolves.** The tool registry has no change events (E-08). `McpConfigService`, which performs every change of configured MCP tools, tells no one (E-07). `ToolListUpdateService` runs passes only on definition changes (E-14). Every backend's `applyDefinitionTools` returns early when the requested names did not change (E-11), so even a pass would not re-resolve.
- **The notice.** `ToolListUpdateService.takePreface` announces any difference between the stored record and the run's current tools, removals included, with no notion of whether the configured tools are complete yet (E-13).

The ownership is sound: one owner each for registry changes, for session resolution and for notices. Two pieces are missing: a signal between the first and the other two, and the "same names, nothing to do" policy sits in five backends instead of in the owner that knows whether the resolution changed.

## Task Size And Architectural Risk (Mandatory)

- **Task size: `Medium`.** About 13 production files in five areas: MCP server management, tool-list updates, the Agent Tools MCP session service, five run backends and two compositions. Each edit is small. No new subsystem; one new small class; no API, route or stored-shape change.
- **Architectural risk: `High`.**
  - It adds a new event source into the tool-list pass, and a lifecycle state ("settled") that spans startup and user operations: concurrency/lifecycle.
  - It changes a shared contract: `replaceForRun` becomes a no-op when nothing changed, and `applyDefinitionTools` re-resolves on every call on all five runtimes, so the blast radius is every run.
  - It moves `McpConfigService`'s creation earlier in the Studio composition.
- Escalation trigger:
  - an application route that holds non-plain values (so route tables cannot be compared field by field);
  - a runtime that cannot take a re-resolved list as described;
  - any test showing that a restored run's first input waits on MCP registration.
  Any of these returns a Design Impact.

## Architecture Investigation Evidence

| Source / Command / Probe | Exact Path / Reference | Observation | Design Decision Supported | Remaining Uncertainty |
| --- | --- | --- | --- | --- |
| E-01…E-04 | investigation notes | Resume before registration; notice at the next input; record overwritten | Fix by re-resolving after registration; hold unconfirmed removals | — |
| E-06 | `autobyteus-ts/src/tools/mcp/tool-registrar.ts:110-148`; SDK `protocol.js:8` | Re-registration unregisters first; bounded by 60 s request timeouts | "Not settled" during every replace; settling is bounded | Slow servers delay held notices (RSK-001) |
| E-07 | `mcp-config-service.ts` (lines in the notes) | One owner for every configured-MCP registry change | The signal is owned by `McpConfigService` | — |
| E-09, E-10 | `agent-tool-mcp-session-service.ts:60-110`; resolver | Resolution only at activation or `replaceForRun` | Re-resolve through `replaceForRun` on every pass, no-op when unchanged | — |
| E-11 | five backends | The same-requested-names early return everywhere | Remove it; decide "changed?" in the session service (and native: by names) | — |
| E-12 | `autobyteus-agent-tool-resolver.ts:139-144`; `autobyteus-ts/src/agent/agent.ts:66-86` | Native skips unregistered names; `replaceTools` keeps existing instances, cleans unused given ones | Native always rebuilds and calls `replaceTools`; kind by name comparison | — |
| E-13, E-14 | `tool-list-update-service.ts`; `tool-list-updates.ts` | Pass trigger and notice rule | Second trigger; removal hold while not settled | — |
| Premise check | `file-provider.ts:253-260`; `persistence-provider.ts:17-18` | `McpConfigService` constructor does no I/O | The Studio composition may create it early | — |
| Premise check | `agent-tool-mcp-session-registry.ts:63-77`; `agent-tool-mcp-tool-route.ts` | Session records and routes are plain frozen data (application routes cloned by `cloneApplicationAgentToolRoute`) | Records can be compared field by field | Application route fields to be confirmed in implementation (escalation trigger) |
| Reproduction | `evidence/repro-741.test.ts` | Stale session after registration; same-exposure pass does not re-resolve | The red-first tests | — |

## Intended Change

When configured MCP tools change, every running agent's tools are resolved again against what is registered now. A removal is not announced or recorded while configured MCP tools are not settled. `McpConfigService` signals each change and tells whether it is settled; `ToolListUpdateService` runs its existing pass on that signal; the backends stop short-circuiting and let the resolution owner decide whether anything changed.

## Change Scope (Mandatory)

- **In scope.** UC-001…UC-004. Areas:
  - MCP server management: the new change signal, and `McpConfigService` driving it;
  - tool-list updates: the second trigger, the removal hold and the rename;
  - the Agent Tools MCP session service: a no-op `replaceForRun` when nothing changed;
  - five run backends' `applyDefinitionTools`;
  - the Studio and standalone compositions, and `createPlatformNoticeSources`;
  - tests.
- **Derived consumers.** The seen record (`seen_tool_names.json`): its shape is unchanged; it is now written only for announceable diffs. Readers: `SeenToolNamesStore` only, so there is no other derived view. `tools/list_changed` to Agent Tools streams: now sent only when the resolved session changed.
- **Deliberately left alone:**
  - the startup order and restart resume (REQ-007);
  - `McpToolRegistrar`'s unregister-then-register behavior (FU-003);
  - the tool registry (`autobyteus-ts`; no events added: the operations' owner signals instead);
  - browser and other built-in tool units (FU-001);
  - notice texts;
  - `SeenToolNamesStore`;
  - application agent tools (their availability has its own lifecycle and is not part of this defect);
  - the founder's runs, MCP configuration and personal settings.
- **Follow-ups:** FU-001, FU-002, FU-003.

## Relevant Behavior And Production-Path Map (Mandatory)

| Behavior ID | Kind | Approved Requirement / AC IDs | Approved Trigger | Existing Behavior And Evidence | Approved Change Or Preserved Outcome | Target Production Path / Spine IDs |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | System | REQ-001, REQ-002; AC-001 | Startup load of configured MCP tools ends | Never re-resolved (E-11, E-14) | The restored run gets them at once (Claude/AGY/native) or at its next turn start (Codex/ACP) | DS-001 |
| BEH-002 | System | REQ-003, REQ-004; AC-003, AC-004 | A restored run's first input before the load ends | Removal announced and recorded (E-13) | Held; after settling: nothing (tools back) or a confirmed removal | DS-002 |
| BEH-003 | System, User | REQ-001, REQ-004; AC-002, AC-005 | Re-discovery, enable + discover, import, move to vault | Never reaches running agents | Agents get the tools; "Now available" when their list grew | DS-001 |
| BEH-004 | User | REQ-006; AC-007 | Definition change | As autobyteus-324 | Preserved; a pass with nothing new changes nothing | DS-001 (same pass) |
| BEH-005 | User | REQ-005; AC-006 | Server disabled or deleted | Not applied to running agents | Applied and announced | DS-001 |

## Relevant Supplemental Task Artifacts

| Artifact Path | Purpose | Related IDs | Relationship To This Design | Status |
| --- | --- | --- | --- | --- |
| `evidence/repro-741.test.ts` | Component reproduction | AC-001, AC-002 | Basis of the red-first tests | Evidence |
| `follow-ups.md` | Out-of-scope findings | — | Change Scope | Current |

## Task Design Health Assessment (Mandatory)

- Change posture: `Bug Fix`
- Current design issue found: `Yes`
- **Structural triggers that fire.** Each is listed with its evidence and the response.
  - **Repeated coordination (Principle 13).** All five backends repeat the "same requested names → nothing to do" policy (E-11). Response: the policy moves to the owner that knows the resolution. For the four runtimes on an Agent Tools session that is `AgentToolMcpSessionService.replaceForRun`; native keeps its own, since it does not use a session, and compares built names.
  - **Capability-area reuse (Principle 4).** The pass needs a "configured tools changed" event. Response: reuse the `AgentDefinitionChangeSignal` shape (listener set, no IDs), owned by MCP server management, and reuse `ToolListUpdateService`'s coalesced pass. No new event bus.
  - **Hidden dependency (Principle 16).** The Studio composition reads the existing process-wide `getMcpConfigService()` to pass its signal in. The three conditions hold:
    - the composition reads it once, before any run exists;
    - the singleton is created on first call, so it cannot be missing;
    - it hides no cycle, because MCP server management does not depend on tool-list updates.

    The new collaborator is passed in to `createToolListUpdates`, not looked up.
  - **Behavior by absence (Principle 13).** A host that loads no configured MCP tools must be settled by an explicit rule, not because no signal is ever sent. Response: an explicit constant, `NO_CONFIGURED_MCP_TOOL_CHANGES` (settled, never notifies), which the standalone host passes.
  - **Several kinds or forms (Principle 1).** One mechanism serves five backends with two delivery forms (at once: Claude, AGY, native; at the next turn start: Codex, ACP for Grok and DeepSeek harness). It also serves four registry-change operations (startup load, re-discovery, move to vault, disable/delete, the last also through import). Each one is traced in Spines and the Interface table.
  - **Vocabulary drift (Principle 15).** `onDefinitionsChanged` will run on configured-tool changes too. Response: it is renamed `refreshTrackedRuns`.
  - **Empty indirection (Principle 13).** The new signal class owns state (whether the configured tools are settled) and listeners, so it is not a forwarder. Consumers take `Pick<ConfiguredMcpToolChangeSignal, "isSettled" | "subscribe">`, and no port is added.
- Deliberate deviations: None.
- Root cause classification: `Missing Invariant`, with `Duplicated Policy Or Coordination`. The invariant: a running agent's tools are resolved against the registry as it is now, whenever it changes. The duplicated policy is the early return in the backends, which made the invariant impossible to keep.
- Refactor needed now: `Yes`, limited to removing the early return from the five backends and moving the "did anything change" decision into `replaceForRun`.
- Evidence: E-11, E-14, and the reproduction.
- Design response: Spines DS-001…DS-003 below.
- Refactor rationale: without it, the new trigger would reach backends that discard it.
- Intentional deferrals and residual risk:
  - FU-003: calls during a re-registration window fail;
  - RSK-001: slow servers delay held removal notices.

## Terminology

No project glossary entry exists for these terms. GLOSSARY.md gains two rows in this change (implementation adds them):

- **Configured MCP tool**: a tool registered from a server configured in Settings → MCP (`ToolOrigin.MCP`, metadata `mcp_server_id`). This is the term the code already uses (`ConfiguredMcpAgentToolSource`).
- **Settled (configured MCP tools)**: the configured MCP tools in the tool registry are settled when this process has finished loading them at start and no operation that replaces a server's tools is in progress. A removal seen while they are settled is real.

## Section Fill Order

Followed as listed in the template.

## Legacy Removal Policy (Mandatory)

- Obsolete paths in this scope: the five early returns on `isSameRuntimeAgentToolExposure` in `applyDefinitionTools`, and the name `onDefinitionsChanged`.
- Compatibility wrappers, dual paths or legacy fallbacks kept: `None`

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

`Not Affected`.
- No stored or wire shape changes: `seen_tool_names.json` keeps its list of names, and no GraphQL, REST, MCP or tool payload changes.
- The new signal is an in-process notification without data: listeners get no arguments and re-read what they need, as with `AgentDefinitionChangeSignal`.

## Persisted Data / State Transition Decision

`Not Affected`. The seen record's shape, readers and writer are unchanged. Only the moment of writing changes: an unconfirmed removal is not recorded. Existing records, including the founder's 15-name record, are read as today.

## Data-Flow Spine Inventory

| Spine ID | Scope | Related Behavior ID(s) | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary End-to-End | BEH-001, BEH-003, BEH-004, BEH-005 | A change of configured MCP tools (startup load end, re-discovery, move, disable/delete), or a definition change | Each running agent has the tools available now; "Now available / No longer available" delivered | `ToolListUpdateService` (pass), `McpConfigService` (signal) | The missing path |
| DS-002 | Primary End-to-End | BEH-002 | A run's next external input (or a busy run's pass) | A notice only when announceable; record written only then | `ToolListUpdateService` | The false notice |
| DS-003 | Bounded Local | BEH-001 | `replaceForRun` call | Session replaced and streams told, or nothing | `AgentToolMcpSessionService` | Decides "changed?" once, for four runtimes |
| DS-004 | Bounded Local | BEH-001…BEH-005 | Operation start in `McpConfigService` | Settled state updated; listeners called | `ConfiguredMcpToolChangeSignal` | The settled state |

## Primary Execution Spine(s)

DS-001, re-discovery shown:
`Tools page (user) -> GraphQL discover mutation -> McpConfigService.discoverAndRegisterToolsForServer -> ConfiguredMcpToolChangeSignal.runReplacement(registrar.registerServer) -> listeners -> ToolListUpdateService.refreshTrackedRuns -> (per run) AgentDefinitionService.getAgentDefinitionById -> AgentRun.applyDefinitionTools -> backend: AgentToolMcpSessionService.replaceForRun (Claude/AGY/Codex/ACP) | agent.replaceTools (native) -> runtime re-lists (Claude/AGY: tools/list_changed; Codex/ACP: reopen at next turn start) -> ToolListUpdateService.deliverIfBusy / takePreface -> notice "Now available: …"`

DS-001, startup:
`server start -> background task "MCP Tool Registration" -> McpConfigService.loadAllAndRegister -> runReplacement(reloadAllMcpTools, completes startup load) -> listeners -> refreshTrackedRuns -> … (as above)`

DS-002:
`external input -> AgentRunPlatformNotices -> ToolListUpdateService.takePreface -> diffToolNames(seen, current) -> [diff has removals && !configuredMcpTools.isSettled()] ? no notice, record unchanged : notice + prefaceDelivered -> recordSeen`

## Spine Narratives (Mandatory)

| Spine ID | Short Narrative | Main Domain Subject Nodes | Governing Owner | Key Off-Spine Concerns |
| --- | --- | --- | --- | --- |
| DS-001 | Whenever configured MCP tools change, `McpConfigService` signals it at the end of the operation. Tool-list updates runs one coalesced pass: each tracked run's definition is re-read and handed to its run. The backend re-resolves the definition against the registry as it is now. Only a run whose tools really changed gets a new list, and is told. | configured MCP tools, running agent, definition, Agent Tools session | `ToolListUpdateService` | Seen record store; notice builder |
| DS-002 | A notice is the difference between what the run was last told and what it has. A difference containing a removal waits while configured MCP tools are not settled, and nothing is recorded. The pass at settling either restores the names (no notice) or confirms the removal (announced with the next input). | seen record, notice | `ToolListUpdateService` | `ConfiguredMcpToolChangeSignal.isSettled` |
| DS-003 | `replaceForRun` resolves the exposure as activation does. When the result (exposure, enabled tools, routes) equals the stored session, it returns the current descriptor and does nothing else; otherwise it replaces the record and tells the streams. | Agent Tools session | `AgentToolMcpSessionService` | — |
| DS-004 | The signal is not settled from creation until the startup load completes, and during each replacement. A replacement's end (success or failure) and every completed removal call the listeners. | settled state | `ConfiguredMcpToolChangeSignal` | — |

## Spine Actors / Main-Line Nodes

`McpConfigService`, `ConfiguredMcpToolChangeSignal`, `ToolListUpdateService`, `AgentRun`, the five backends, `AgentToolMcpSessionService`.

## Ownership Map

- **`McpConfigService`** owns the operations that change configured MCP tools in the registry, and drives the signal around them.
- **`ConfiguredMcpToolChangeSignal`** owns two things:
  - the settled state: a startup-load flag, and a count of replacements in progress;
  - the listener set.
- **`ToolListUpdateService`** owns:
  - the passes, coalesced as today;
  - the rule that decides whether a diff is announceable;
  - the seen record.
- **`AgentToolMcpSessionService`** owns resolution, and the decision whether a resolution changed the session.
- **Backends** own giving the runtime the resolved list:
  - at once (Claude, AGY, native);
  - at the next turn start (Codex, ACP).
- **The Studio composition** owns creating the link: it reads `getMcpConfigService().toolChanges` and passes it to `createPlatformNoticeSources`.
- **The standalone composition** passes `NO_CONFIGURED_MCP_TOOL_CHANGES`.

## Thin Entry Facades / Public Wrappers (If Applicable)

| Facade / Entry Wrapper | Governing Owner Behind It | Why It Exists | Must Not Secretly Own |
| --- | --- | --- | --- |
| `createToolListUpdates` | `ToolListUpdateService` | Wires both signals to `refreshTrackedRuns` and unsubscribes at close | Any notice policy |
| `ClaudeAgentToolsMcpSessionState.applyExposure` (existing) | `AgentToolMcpSessionService` via the scoped authority | Claude's run-context bookkeeping | The "changed?" decision |

## Removal / Decommission Plan (Mandatory)

| Item To Remove / Decommission | Why It Becomes Unnecessary | Replaced By | Notes |
| --- | --- | --- | --- |
| `if (isSameRuntimeAgentToolExposure(...)) return …` in `claude-agent-run-backend.ts:199-201` | Re-resolution is required on every pass | `replaceForRun` no-op check; kind from name comparison | — |
| Same in `codex-agent-run-backend.ts:260-264` | Same | `replaceForRun` + existing `reopenPending` computation | The existing `isSameToolNameSet(descriptor.enabledTools, openedToolNames)` already yields the right kind |
| Same in `acp-agent-run-backend.ts:210-214` | Same | Same | Grok and DeepSeek harness included |
| Same in `agy-agent-run-backend.ts:156-158` | Same | `replaceForRun` no-op check; kind from name comparison | — |
| Same in `autobyteus-agent-run-backend.ts:168-170` | Same | Rebuild + `agent.replaceTools` (keeps existing instances); kind from name comparison | — |
| `ToolListUpdateService.onDefinitionsChanged` (name) | Now also runs on configured MCP tool changes | `refreshTrackedRuns` | Callers: `tool-list-updates.ts:27` and tests |
| `isSameRuntimeAgentToolExposure` import in the five backends | Dead: the early returns were its only use in each backend file (`grep` in each file after the change) | — | The function stays exported; `AgentToolMcpSessionService` now uses it for its no-op check (`agent-tools/mcp` already imports `agent-execution/shared/runtime-agent-tool-exposure.ts` types, `agent-tool-mcp-catalog.ts:3`) |

## Return Or Event Spine(s) (If Applicable)

The event direction is `McpConfigService → ConfiguredMcpToolChangeSignal → listeners (createToolListUpdates) → ToolListUpdateService.refreshTrackedRuns`. It is a notification only: the signal carries no data, and its emitter behaves the same with or without listeners (Principle 16, "Where it bends").

## Bounded Local / Internal Spines (If Applicable)

- **DS-003**, parent `AgentToolMcpSessionService`:
  `replaceForRun(input) -> requireSession -> catalog.resolveRuntimeSessionToolExposure -> sameRecord(stored, resolved)? return describe(stored) : registry.replaceToolExposure -> streams.notifyToolsChanged -> describe(new)`
- **DS-004**, parent `ConfiguredMcpToolChangeSignal`:
  `runReplacement(op, {completesStartupLoad}) -> replacing += 1 -> await op (finally:) -> replacing -= 1; if completesStartupLoad: loaded = true -> notify listeners`
  `notifyChanged() -> notify listeners`
  `isSettled() = loaded && replacing === 0`
  Listeners run after the state update, so a pass started by the notification sees the new state.

## Off-Spine Concerns Around The Spine

| Off-Spine Concern | Related Spine ID(s) | Serves Which Owner | Responsibility | Why It Exists | Risk If Misplaced On Main Line |
| --- | --- | --- | --- | --- | --- |
| Settled state | DS-002, DS-004 | `ToolListUpdateService` | Answers whether a removal is confirmed | REQ-003 | Each backend would invent its own timing rule |
| Route-table equality | DS-003 | `AgentToolMcpSessionService` | Field-by-field comparison of two route tables | REQ-006 | Backends would compare partial data |
| Seen record store (existing) | DS-002 | `ToolListUpdateService` | Persistence | — | — |

## Ownership Boundaries

- `McpConfigService` is the only writer of the signal. `runReplacement` and `notifyChanged` are called only inside it. Consumers receive `Pick<…, "isSettled" | "subscribe">`.
- Backends reach the session only through the existing scoped `AgentToolMcpRunSessionAuthority` → `AgentToolMcpSessionService`. They do not compare route tables themselves.
- `ToolListUpdateService` does not know MCP. It knows only "settled" and "changed".

## Boundary Encapsulation Map

| Authoritative Boundary | Internal Owned Mechanism(s) | Upstream Callers That Must Use The Boundary | Forbidden Bypass Shape | If Boundary API Is Too Thin, Fix By |
| --- | --- | --- | --- | --- |
| `McpConfigService` | `McpToolRegistrar`, the signal's writer methods | GraphQL MCP resolvers, the startup loader | A caller registering MCP tools through `McpToolRegistrar` directly (would skip the signal) | Add the operation to `McpConfigService` |
| `AgentToolMcpSessionService` (through the scoped authority) | Catalog, session registry, streams | Backends | A backend comparing descriptors to decide whether to call `replaceForRun` | Extend `replaceForRun`'s result |

## Dependency Rules

- **Allowed directions:**
  - `tool-list-updates` → the `ConfiguredMcpToolChangeSignal` type, from `mcp-server-management`;
  - compositions → `mcp-server-management` (`getMcpConfigService`, `NO_CONFIGURED_MCP_TOOL_CHANGES`);
  - backends → the session authority (existing).
- **Forbidden:**
  - `mcp-server-management` → `tool-list-updates` or any run code;
  - `ToolListUpdateService` → `McpConfigService` or the registrar;
  - backends → the registry or the signal.
- **How each owner gets its collaborators:**
  - `ToolListUpdateService` receives `configuredMcpTools: Pick<ConfiguredMcpToolChangeSignal, "isSettled">` through its constructor deps. The input is required: a missing one fails at construction (TypeScript), and tests pass `NO_CONFIGURED_MCP_TOOL_CHANGES`.
  - `createToolListUpdates` and `createPlatformNoticeSources` receive `configuredMcpTools: Pick<ConfiguredMcpToolChangeSignal, "isSettled" | "subscribe">`.
  - `McpConfigService` creates its own signal in its constructor (`new ConfiguredMcpToolChangeSignal({ startupLoadPending: true })`) and exposes it as `readonly toolChanges`. The signal is state owned by `McpConfigService`, not a collaborator.
- **Process-wide lookups used:** `getMcpConfigService()`, the existing singleton, read once in `build-studio-server.ts` at composition. Why Principle 16's conditions hold:
  - **Nothing uses it before it is set.** The composition reads it before any run exists, and the singleton is created on first call.
  - **A missing one fails loudly.** It cannot be missing: `getInstance` creates it.
  - **No cycle.** `mcp-server-management` depends on nothing in run execution.

  The background task and GraphQL resolvers keep using the same singleton, so both sides share one signal. A test that calls `McpConfigService.resetInstance()` gets a new signal; production never resets.

## Interface Boundary Mapping

| Interface / API / Method | Subject Owned | Responsibility | Accepted Identity Shape(s) | Notes |
| --- | --- | --- | --- | --- |
| `ConfiguredMcpToolChangeSignal.isSettled(): boolean` | configured MCP tools | True when the startup load completed and no replacement runs | — | Read by `ToolListUpdateService` |
| `ConfiguredMcpToolChangeSignal.subscribe(listener: () => void): () => void` | same | Called after each replacement ends and after each completed removal | — | Listener errors logged, others still called (as `AgentDefinitionChangeSignal`) |
| `ConfiguredMcpToolChangeSignal.runReplacement<T>(operation: () => Promise<T>, options?: { completesStartupLoad?: boolean }): Promise<T>` | same | Not settled while `operation` runs; listeners after it ends, success or failure; rethrows its error | — | Writer: `McpConfigService` only |
| `ConfiguredMcpToolChangeSignal.notifyChanged(): void` | same | A removal complete when it happens | — | Writer: `McpConfigService` only |
| `NO_CONFIGURED_MCP_TOOL_CHANGES: Pick<…, "isSettled" \| "subscribe">` | a host without configured MCP tools | `isSettled()` true; `subscribe` returns a no-op unsubscribe | — | Standalone host and tests |
| `McpConfigService.toolChanges` (readonly) | — | The signal | — | — |
| `ToolListUpdateService.refreshTrackedRuns(): Promise<void>` | tracked runs | Renamed `onDefinitionsChanged`; behavior unchanged | — | — |
| `AgentToolMcpSessionService.replaceForRun(input)` | one run's session | Unchanged signature; now does nothing when the resolution equals the stored record | `runId` | Doc comment updated |
| `AgentRunBackend.applyDefinitionTools(definition)` | one run | Unchanged signature; doc: "resolves the definition's tools against the tools available now"; `unchanged` when the runtime's names stay the same | — | Five implementations |

For each new piece, what it adds beyond forwarding:
- The signal owns state (whether the tools are settled) and the listener set.
- `NO_CONFIGURED_MCP_TOOL_CHANGES` is an explicit rule for a host without loading, not a forwarder.
- No port or adapter is added.

## Interface Boundary Check

| Interface | Responsibility Is Singular? | Identity Shape Is Explicit? | Ambiguous Selector Risk | Corrective Action |
| --- | --- | --- | --- | --- |
| `ConfiguredMcpToolChangeSignal` | Yes | N/A (no IDs) | Low | — |
| `replaceForRun` | Yes | Yes (`runId`) | Low | — |
| `refreshTrackedRuns` | Yes | N/A | Low | — |

## Main Domain Subject Naming Check

| Node / Subject | Current / Proposed Name | Natural? | Same Meaning Everywhere? | Naming Drift Risk | Corrective Action |
| --- | --- | --- | --- | --- | --- |
| Signal | `ConfiguredMcpToolChangeSignal` | Yes | Yes ("configured MCP" as in `ConfiguredMcpAgentToolSource`; "change signal" as in `AgentDefinitionChangeSignal`) | Low | GLOSSARY row |
| Settled state | `isSettled` | Yes | New word; defined once | Low | GLOSSARY row |
| Pass | `refreshTrackedRuns` | Yes | Yes | Low | Replaces `onDefinitionsChanged` |
| No-op constant | `NO_CONFIGURED_MCP_TOOL_CHANGES` | Yes | Matches `NO_PEER_CHANNEL` style | Low | — |
| `McpConfigService.toolChanges` | Yes | Yes | Low | — |

## Existing Capability / Subsystem Reuse Check

| Need / Concern | Existing Capability Area | Decision | Why | If New, Why Existing Areas Are Not Right |
| --- | --- | --- | --- | --- |
| Event "configured tools changed" | `AgentDefinitionChangeSignal` pattern | Extend pattern (new class in MCP server management) | Same shape, different owner and subject | The definition signal means "a definition changed"; merging subjects would give one word two meanings |
| Pass over running agents | `ToolListUpdateService` coalesced pass | Reuse | Already re-reads and applies per run | — |
| "Did the session change" | `AgentToolMcpSessionService` | Extend | It owns resolution | — |
| Registry events in `autobyteus-ts` | `ToolRegistry` | Not used | Per-tool events would fire mid-reload; the operation's owner knows its boundaries | — |

## Subsystem / Capability-Area Allocation

| Subsystem | Owns Which Concerns | Spine IDs | Decision |
| --- | --- | --- | --- |
| `src/mcp-server-management` | Signal and its writers | DS-001, DS-004 | Extend |
| `src/tool-list-updates` | Second trigger, removal hold, rename | DS-001, DS-002 | Extend |
| `src/agent-tools/mcp` | No-op replace | DS-003 | Extend |
| `src/agent-execution/backends/*` | Early-return removal | DS-001 | Modify |
| `src/compositions`, `src/standalone-application-host` | Wiring | DS-001 | Modify |

## Draft File Responsibility Mapping / Final File Responsibility Mapping

| File | Owning Subsystem | Owner / Boundary | Concrete Concern | Why This Is One File | Reuses Shared Structure? |
| --- | --- | --- | --- | --- | --- |
| `src/mcp-server-management/services/configured-mcp-tool-change-signal.ts` (new) | MCP server management | `ConfiguredMcpToolChangeSignal`, `NO_CONFIGURED_MCP_TOOL_CHANGES` | Settled state and listeners | One small class and its no-op constant | Pattern of `AgentDefinitionChangeSignal` |
| `src/mcp-server-management/services/mcp-config-service.ts` | same | `McpConfigService` | Wraps `loadAllAndRegister` (completes the startup load), `discoverAndRegisterToolsForServer` (enabled: replacement; disabled with registered tools: `notifyChanged`), `moveSecretsToVault` (the re-register loop as one replacement), and calls `notifyChanged` after `configureMcpServer` / `deleteMcpServer` unregistered a server's tools (after the write lock releases) | Existing owner | — |
| `src/tool-list-updates/services/tool-list-update-service.ts` | tool-list updates | `ToolListUpdateService` | New dep `configuredMcpTools`; one private `announceableDiff(tracked)` used by `takePreface` and `deliverIfBusy`; rename | Existing owner (331 lines; about +15) | — |
| `src/tool-list-updates/tool-list-updates.ts` | same | `createToolListUpdates` | Subscribes both signals; unsubscribes both at close | — | — |
| `src/compositions/platform-notice-sources.ts` | compositions | `createPlatformNoticeSources` | Passes `configuredMcpTools` | — | — |
| `src/compositions/build-studio-server.ts` | compositions | Studio | `configuredMcpTools: getMcpConfigService().toolChanges` | — | — |
| `src/standalone-application-host/start-standalone-application-host.ts` | host | Standalone | `configuredMcpTools: NO_CONFIGURED_MCP_TOOL_CHANGES` | — | — |
| `src/agent-tools/mcp/agent-tool-mcp-session-service.ts` | Agent Tools MCP | `AgentToolMcpSessionService` | No-op in `replaceForRun` when the record is the same | — | Route-table equality next to the route types |
| `src/agent-tools/mcp/agent-tool-mcp-tool-route.ts` | same | route types | `isSameAgentToolMcpToolRouteTable(a, b)` | Owner of the route shapes | — |
| `src/agent-execution/backends/claude/backend/claude-agent-run-backend.ts` | backends | Claude | Always `session.applyToolExposure`; kind by `isSameToolNameSet(before, after)` | — | `isSameToolNameSet` (`backends/shared/runtime-session-reopen.ts:20`) |
| `src/agent-execution/backends/antigravity/backend/agy-agent-run-backend.ts` | backends | AGY | Always `replaceForRun`; kind by name comparison | — | same |
| `src/agent-execution/backends/codex/backend/codex-agent-run-backend.ts` | backends | Codex | Always `replaceForRun`; existing `reopenPending` rule | — | same |
| `src/agent-execution/backends/acp/backend/acp-agent-run-backend.ts` | backends | ACP (Grok, DeepSeek harness) | Same as Codex | — | same |
| `src/agent-execution/backends/autobyteus/autobyteus-agent-run-backend.ts` | backends | native | Always `replaceTools(build(definition, exposure))`; kind by comparing tool names before/after | — | same |
| `src/agent-execution/backends/agent-run-backend.ts` | backends | contract doc | Doc comment of `applyDefinitionTools` | — | — |
| `GLOSSARY.md` | docs | — | Two rows (Terminology) | — | — |
| `autobyteus-server-ts/docs/modules/tool_list_updates.md` | docs | — | Add: configured MCP tool changes also start a pass; a removal is announced only when configured MCP tools are settled; backends re-resolve on every pass | The module's canonical doc | — |

## Reusable Owned Structures Check

| Repeated Structure / Logic | Candidate Shared File | Owning Subsystem | Why Shared | Redundant Attributes Removed? | Overlapping Representations Removed? | Must Not Become |
| --- | --- | --- | --- | --- | --- | --- |
| Name-set comparison | `backends/shared/runtime-session-reopen.ts` (existing `isSameToolNameSet`) | backends | Already shared | Yes | Yes | A place for exposure policy |

## Shared Structure Tightness Check

| Shared Structure | One Clear Meaning Per Field? | Redundant Attributes Removed? | Overlap Risk | Corrective Action |
| --- | --- | --- | --- | --- |
| Signal state (`loaded`, `replacing`) | Yes | Yes | Low | — |

## Applied Patterns (If Any)

Observer (signal with listeners), as `AgentDefinitionChangeSignal`. Coalesced pass, the existing one.

## Target Subsystem / Folder / File Mapping

As the file table above. One new file:
`src/mcp-server-management/services/configured-mcp-tool-change-signal.ts`. It belongs next to `mcp-config-service.ts`, its only writer. It must not contain run, notice or registry logic.

## Folder Boundary Check

| Path / Folder | Intended Structural Depth | Ownership Boundary Is Clear? | Risk | Justification |
| --- | --- | --- | --- | --- |
| `src/mcp-server-management/services/` | Main-Line Domain-Control | Yes | Low | Existing folder of the owner |

## Concrete Examples / Shape Guidance

| Topic | Good Example | Bad / Avoided Shape | Why The Example Matters |
| --- | --- | --- | --- |
| Removal hold | `private announceableDiff(t) { const diff = diffToolNames(t.seen, t.current); if (!diff) return null; return diff.removed.length > 0 && !this.deps.configuredMcpTools.isSettled() ? null : diff; }` used by both `takePreface` and `deliverIfBusy` | Filtering out the removed names and announcing only additions, then recording `current` (the record would forget the tools, and the later return would be announced as "Now available" for tools the agent never lost) | The record must stay unchanged while a removal is unconfirmed |
| Backend after the change (Claude) | `const before = this.getToolNames(); const after = this.session.applyToolExposure(exposure); return { kind: isSameToolNameSet(before, after) ? "unchanged" : "applied", toolNames: [...after] };` | Keeping `if (isSameRuntimeAgentToolExposure(...)) return unchanged` and adding a second "refresh" method beside it (two paths for one capability) | One path; the owner of resolution decides whether anything changed |
| McpConfigService writer | `return this.toolChanges.runReplacement(() => this.toolRegistrar.registerServer(config));` | `this.toolRegistrar.registerServer(config); this.toolChanges.notifyChanged();` (the window during the await is not marked as unsettled) | The window is the problem |
| Startup load | `await this.toolChanges.runReplacement(async () => { …reloadAllMcpTools… }, { completesStartupLoad: true })` inside the existing try/catch, so a failed load still completes and settles | Completing the startup load only on success (a failed load would hold removals forever) | Settled means "nothing more is coming" |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate Compatibility Mechanism | Why It Was Considered | Rejection Decision | Clean-Cut Replacement / Removal Plan |
| --- | --- | --- | --- |
| Keep the backends' early return and add a separate `refreshTools()` path for availability changes | Smaller diff per backend | Rejected | One `applyDefinitionTools` path; early return removed |
| Re-announce tools to runs already affected (a one-off repair of seen records) | The founder's run | Rejected | Non-goal: the first pass after the fix restores the tools and announces "Now available" |

## Derived Layering (If Useful)

N/A: the spines show the shape.

## Change / Refactor Sequence

1. **Red first.** Write the tests under Guidance For Implementation against the base and see them fail.
2. Add `configured-mcp-tool-change-signal.ts` with its unit tests.
3. `McpConfigService`: create the signal and wrap or notify in each operation.
4. `AgentToolMcpSessionService.replaceForRun`: the no-op check, plus `isSameAgentToolMcpToolRouteTable`.
5. Five backends: remove the early return; kinds as described.
6. `ToolListUpdateService`: the `configuredMcpTools` dep, `announceableDiff`, the rename. `createToolListUpdates`: the second subscription. `createPlatformNoticeSources`: pass it through. Compositions: Studio and standalone.
7. Update every test construction of `ToolListUpdateService`, `createToolListUpdates` and `createPlatformNoticeSources` (TESTING.md: "A required input of a server owner"). Rename the `onDefinitionsChanged` calls in tests.
8. GLOSSARY rows, and `autobyteus-server-ts/docs/modules/tool_list_updates.md`.
9. Run the suites TESTING.md names for "The tools a run gets", and both typechecks.

## Key Tradeoffs

- **Re-resolving on every pass costs one catalog resolution per run per change.** Passes are rare: definition saves and configured-MCP operations. The no-op check keeps runtimes untouched when nothing changed.
- **Removal notices wait while not settled.** That is bounded by MCP request timeouts (RSK-001). The alternative, announcing and later correcting, gives the agent false information, which the Task forbids.
- **Native runs rebuild tool instances on each pass.** `replaceTools` keeps the existing instances and cleans up the unused new ones, as it already does whenever one name changes.

## Risks

- **RSK-001.** A slow or hanging MCP server keeps the tools unsettled for up to about 2 min per server (initialize + list timeouts). Removal notices (including definition-change removals) wait that long.
- **RSK-002 / FU-003.** A tool call during a re-registration window fails. This is unchanged by this ticket.
- **Application routes compared field by field.** If one holds a non-plain value, the comparison may report "changed" every time, causing extra `tools/list_changed` notifications. The implementation confirms the route's fields (escalation trigger).
- **Test constructions miss the new required input.** They fail only at run time. Mitigation: run the whole unit and integration suites (TESTING.md).

## Guidance For Implementation

- **Reproduction to start from:** `tickets/in-progress/tool-list-vanished-tools/evidence/repro-741.test.ts`.
  - It asserts today's stale behavior. Copy it under `autobyteus-server-ts/tests/unit/tmp-repro/` to run it: `pnpm -C autobyteus-server-ts exec vitest run tests/unit/tmp-repro/repro-741.test.ts --no-watch`.
  - Then turn it into the durable red-first tests below, and delete the temporary copy.
- **Red-first tests.** Each must fail on `262545ca43` and pass on the fix:
  1. **AgentToolMcpSessionService** (unit, beside `tests/unit/agent-tools/mcp/agent-tool-mcp-session-service.test.ts`):
     - a session activated before a configured tool is registered;
     - the tool registered;
     - `replaceForRun` with the same exposure includes it and notifies the streams once;
     - a second identical `replaceForRun` notifies nothing (AC-001, AC-007).
  2. **Each backend's `applyDefinitionTools`** with an unchanged definition after a registration returns the new names: Claude and AGY `applied`; Codex and ACP `on_next_turn` until reopened; native `applied` with the new tool instance (AC-001). An unchanged pass returns `unchanged` (AC-007).
  3. **ToolListUpdateService** (integration, `tests/integration/tool-list-updates/tool-list-update-service.integration.test.ts`), with a real `ConfiguredMcpToolChangeSignal`:
     - a restored run whose record has a configured tool not yet registered: its first input while unsettled carries no notice, and the record keeps the name (AC-003);
     - the load completes and registers the tool: no notice, and the run has it (AC-004);
     - the load completes and the server failed: "No longer available" with the next input (AC-004 alternate);
     - a new run created while unsettled hears "Now available" after the load (AC-005).
  4. **McpConfigService** with a fake registrar: re-discovery is unsettled during, and listeners run after (AC-002); disable and delete notify (AC-006); a failed startup load still settles.
- **Suites (TESTING.md, "The tools a run gets", "A required input of a server owner", "Both typechecks"):**
  - the whole server unit suite;
  - the whole `test:integration`;
  - the whole server E2E suite;
  - a search of the gated suites for `enabledTools`, `toolInstances`, `tools/list`, `requestedToolNames`, `onDefinitionsChanged`;
  - `pnpm -C autobyteus-server-ts typecheck` and `pnpm -C autobyteus-web typecheck`.
  - `tests/e2e/runtime/live-tool-list-updates.e2e.test.ts` is gated (live). Run it only if the API/E2E stage decides the live proof is needed; the scripted runtimes prove the transport.
- **Do not touch** the founder's running runs, his MCP configuration or personal settings. No release.
