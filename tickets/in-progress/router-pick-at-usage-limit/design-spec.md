# Design Spec — the router's pick at a usage limit (autobyteus-771)

- Revision `SR-016` (answers ARCH-REV-007 AR-023, AR-024: the router's proposal at a start on another node comes from the one owner of the start's router request, `CollaboratorLaunchResolver`; see § SR-016, which replaces the receiver bullet, Time, Files and W13 of § SR-015). Earlier: revision `SR-015` (DEC-019: on another node, a start waits for the card unless that node's router is configured and auto-approve is on there; SR-014 passed ARCH-REV-006; SR-014 answered ARCH-REV-005 AR-021, AR-022; SR-013 answered ARCH-REV-004 AR-019, AR-020; SR-012 answered ARCH-REV-003 AR-016, AR-017, AR-018; the founder asked for a consistency check of all behaviours, recorded in § Consistency Check; SR-011 added DEC-017; SR-010 added UC-007, the delegation card for a remote start that cannot get a launch, DEC-016; folds the reviewer's early notes on SR-009. SR-009 answered ARCH-REV-002; SR-008 renamed the router-facing names; SR-007 answered ARCH-REV-001; earlier: `design-spec-draft1.md`, `design-spec-sr006.md`)
- Behaviour authority: **[`docs/model-routing-contract.md`](../../../docs/model-routing-contract.md)** (new project document, written in this ticket at the founder's request 2026-12-15: "create one contract file to describe the behavior … the code itself and design are created based on this contract"). This design realises it; a behaviour question is answered there.
- Requirements: `requirements-doc.md` (DEC-001…DEC-014). Evidence: `investigation-notes.md` G-01…G-13, H-01…H-08.
- Base `origin/personal` `a3492e07f0` (refresh before building).

## Use Cases

UC-001…UC-006 as in `requirements-doc.md` § Use Cases (contract § 5).

## Data Contract

| Record / Message | Where | Field | Change | Meaning | Written by | Read by |
| --- | --- | --- | --- | --- | --- | --- |
| Switch proposal (new) | `<appData>/model-routing/proposals_*.jsonl`, append-only, sealed at 4 MB, kept 90 days, unreadable line skipped | `at`, `agentRunId`, `turnId`, `agentDefinitionId` | new | the failed turn (key `agentRunId` + `turnId`, latest line wins) | `SwitchProposals.propose` | `SwitchProposals.proposalFor`, `PersonSwitchRecorder` |
| same | same | `from {runtimeKind, llmModelIdentifier}` | new | the launch that hit the limit | same | the card, `PersonSwitchRecorder` |
| same | same | `need {kind: "usage_limit"}` | new | why a launch is needed (contract § 2; FU-001 adds `not_configured`). The **reset time is not here**: the card's reset text keeps its one source, the turn failure (G-01); the router reads the event's `resetAt` in its request | same | card title, runtime request |
| same | same | `proposal {runtimeKind, llmModelIdentifier, llmConfig} \| null`, `proposedBy` (`model_router` / `agent_history` / `node_fallback` / null), `reason`, `routerFailure` | new | what `FallbackChooser.choose` returned | same | the card; `PersonSwitchRecorder` |
| `usage_limit_reached` | run-event log | — | **unchanged** (no `turnId` field; AR-001) | | | |
| Switch record (646 C-2) | `switches_*.jsonl` | `to` | **+ `llmConfig`** (optional on read) | the settings switched to | listener (auto), `PersonSwitchRecorder` (tap) | runtime request text, `PersonSwitchRecorder` |
| same | same | `chosenBy` | **+ `person`**; reader allow-list extended (H-07) | the person's tap switched | `PersonSwitchRecorder` | same |
| same | same | `proposedBy`, `accepted` (optional; null on automatic records and when no proposal was stored) | new | who proposed; whether the person took it (AR-009) | `PersonSwitchRecorder` | runtime request text |
| Runtime request (system notice into the router's run) | server → router | text from `buildRuntimeRequestText` | replaces the routing and switch request texts | contract § 6; an earlier switch renders "… → … chosen by you / history / the person (you proposed X; the person took it \| chose Y instead)"; no knowledge section | `ModelRouter.requestRuntimeChoices` | the router |
| `propose_runtime_and_model` arguments | router → server (tool) | `requestId`; `choices[]` of `{agent, runtime, model, settings, taskKind, reason}` | replaces `submit_launch_choices` and `submit_runtime_switch` | contract § 6; `settings` mandatory, may be `{}` | the router | `ModelRoutingSessions.submit` |
| `switchProposal(root: {kind, runId}, agentRunId, turnId)` GraphQL query | server → web | `{status: ASKING \| READY, proposal, proposedBy, reason, routerFailure}` | replaces `fallbackLaunchSuggestion` | `READY` with `proposal: null` = nothing usable now; no third status; `root` is the conversation's root (the card knows it; an application run passes `{kind: "agent", runId: agentRunId}`) | resolver → `SwitchProposals.proposalFor` | `TurnFailureSwitchPicker` (polls every 3 s while `ASKING`; reads again when the segment's `errorKind` becomes `usage_limit`) |
| `modelRoutingStatus` | server → web | `enabled` (effective, contract § 3); `autoApprove`; `reasonCode` (`OFF` stored false, `ROUTER_NOT_SET` not configured, the existing router-not-usable codes) | changed | the page's two toggles | `ModelRouter.status` | page |
| Setting `AUTOBYTEUS_MODEL_ROUTING_AUTO_APPROVE` | node `.env` | `"true"` / absent | new | contract § 3 | mutation `setModelRoutingAutoApprove` | `readModelRoutingMode()` |
| Setting `AUTOBYTEUS_MODEL_ROUTING_ENABLED` | node `.env` | absent now means on | meaning of absent changes (DEC-007) | contract § 3 | page | `readModelRoutingMode()` |

### Examples

```json
{"at":"2026-12-15T10:00:30Z","agentRunId":"run_a","turnId":"turn_7","agentDefinitionId":"computer-use-operator","from":{"runtimeKind":"codex_app_server","llmModelIdentifier":"gpt-6.1-terra"},"need":{"kind":"usage_limit"},"proposal":{"runtimeKind":"claude_agent_sdk","llmModelIdentifier":"claude-sonnet-5","llmConfig":{"reasoning_effort":"high"}},"proposedBy":"model_router","reason":"It ran this agent well before and Claude has limit left.","routerFailure":null}
```

A `propose_runtime_and_model` call, and a refusal:

```json
{"requestId":"rq_12","choices":[{"agent":"/se_team/implementation_engineer","runtime":"claude_agent_sdk","model":"claude-sonnet-5","settings":{"reasoning_effort":"high"},"taskKind":"implementation","reason":"Strong at code and Claude has limit left."}]}
```
→ `"Not accepted: /se_team/code_reviewer is missing; claude-sonnet-5 does not accept reasoning_effort \"max\" (allowed: low, medium, high). Nothing was changed; answer again."`

Switch record after a tap: `{…,"to":{"runtimeKind":"claude_agent_sdk","llmModelIdentifier":"claude-sonnet-5","llmConfig":{"reasoning_effort":"high"}},"chosenBy":"person","proposedBy":"model_router","accepted":true,"outcome":"switched"}`

### Data Contract Validation

| Case | Walk | Served? |
| --- | --- | --- |
| V1 on, auto-approve off, the picker opened at t = 0 | failure recorded at `ts` → card queries at once → nothing stored, the mode would ask, `now < ts + 40 s` → `ASKING` with the history pick (AR-002) → listener: `openFailureOf` (AR-001) → `FallbackChooser.choose` → the router answers at t = 12 s → proposal written → next poll `READY` → router's pick preselected → tap → `PersonSwitchRecorder` → `accepted: true` | Yes |
| V2 router silent until its due time (ts + 35 s) | `choose` returns the history pick with `routerFailure` → stored → `READY`, "The Model Router didn't answer" | Yes |
| V3 the person picks another model | `accepted: false`; the next runtime request renders "you proposed X; the person chose Y" | Yes |
| V4 settings proposed | validated (AR-008); preselected; switched with them; `to.llmConfig` recorded | Yes |
| V5 a delegated copy hits its limit, nobody there | waits at its card (auto-approve off) | Yes |
| V6 desktop and phone | same stored proposal; the first tap claims; the second "already continued" | Yes |
| V7 restart while asking | nothing stored and `now ≥ ts + 40 s` → `READY` with the computed history pick; a tap writes `proposedBy: null`, `accepted: null` | Yes |
| V8 effectively off | the detector publishes nothing; `proposalFor` → `READY` with the computed history pick; a tap writes no record | Yes |
| V9 a failure that is not a usage limit | `READY` with the computed history pick | Yes |
| V10 router not configured | effectively off (V8) | Yes |
| V11 a Team delegated here, two members without defaults | one runtime request lists both → `propose_runtime_and_model` with two launches → applied with their settings; decision records | Yes |
| V12 on, auto-approve on, a member hits its limit | `choose` → `RunRuntimeSwitcher` with the settings → notice; switch record `chosenBy: model_router` | Yes |
| V13 on, auto-approve off, the same | proposal stored → the member's card | Yes |
| V14 an application-owned run hits its limit | published (AR-004) → proposal only, whatever auto-approve → 844's page route reads `proposalFor` | Yes |
| V15 `settings` missing or invalid | refused with the reasons; corrected within 40 s | Yes |
| V16 a launch for an unlisted agent, or one missing | refused | Yes |
| V17 the router's own run hits its limit | system-owned: not published (AR-004); its status is autobyteus-314's | Yes |
| V18 a node where the router already wrote `knowledge.md` | no code reads it (DEC-011) | Yes |
| V19 a person switches from an app card (844) | the app binding commits the switch with `turnId` → `PersonSwitchRecorder` → then continue without `switchTo` | Yes |
| V20 a header or Settings switch | no `turnId` → no record | Yes |
| V21 a usage-limit event whose run has no open failure | `openFailureOf` → null → no proposal (no card exists) | Yes |
| V22 three Team members hit the same limit at once | three requests, each with `deadlineAt = its ts + 35 s`; a request still queued at its deadline is not sent and history decides; every proposal is stored before its card's window (ts + 40 s) ends | Yes |
| V23 Claude classifies the limit late (seconds after the failure) | the picker, opened on a plain failure (`READY`, history), reads again when `errorKind` becomes `usage_limit` → `ASKING` → the router's proposal | Yes |
| V25 the work journal of a router run that answered before the upgrade | the old `submit_launch_choices` / `submit_runtime_switch` calls still render (kept converters); new calls render with the new converter | Yes |
| V24 a stopped Team member's card after a restart | `RunFailureFacts.of({kind: agent_team, runId}, member)` → folder and definition from the Team's stored records → `READY` computed or stored | Yes |

## Resolution of ARCH-REV-001

- **AR-001 (turn key).** The proposal's `turnId` is the run's open turn failure, read without claiming: new `TurnFailureClaims.openFailureOf(runId): Promise<TurnFailureRecord | null>`, the read half of `claimOpen` (H-01: `whenPersisted` + `openTurnFailureOf`). The event keeps no `turnId`. No open failure → no proposal (V21): without a failure record there is no card.
- **AR-002 (asking from the first query; one clock — revised in SR-009 for ARCH-REV-002).** One clock per failure, from the failure's `ts`: `SwitchProposals.propose` computes `deadlineAt = failure.ts + 35 s` and passes it to `FallbackChooser.choose(request, deadlineAt)` → `ModelRouter.requestRuntimeChoices({…, deadlineAt})`; the router's budget for this request ends at `deadlineAt`, covering the detector's runtime read, the node read in `choose` and any queue wait (a queued request still waiting at its deadline is never sent; history decides). The proposal is written as soon as `choose` returns. `proposalFor` answers `ASKING` while no proposal is stored and `now < failure.ts + 40 s` (contract § 5: "at most 40 s after the failure"), else `READY` with the computed history pick; the 5 s between the two clocks is for storing the answer, so an answer is never stored after the card stopped asking. Late classification (Claude, Grok, Antigravity re-emit the failure as `usage_limit`, `agent-turn-failures.ts:46-64`): the picker reads `switchProposal` again when its segment's `errorKind` becomes `usage_limit` (the card already updates, `turnFailureHandler.ts:37`); both sides read the same failure record, the run's latest (`openFailureOf` in `propose`, `turnFailureOf` in `proposalFor`), and count from **that record's `ts`**; after a late classification that is the re-emitted record, so the window starts at the classification. No in-memory asking state.
- **AR-003 (effective on).** One owner: `readModelRoutingMode(): {enabled, autoApprove, reason}` in `model-routing-settings.ts` (enabled = setting not `"false"` and `readModelRouterLaunch()` set; autoApprove = enabled and `"true"`; reason `OFF` / `ROUTER_NOT_SET` / null). Consumers, each replacing `readModelRoutingEnabled` (removed): detector, listener, `ModelRouter.status/openDelegation/requestRuntimeChoices`, `FallbackChooser.askRouter`, `SwitchProposals`, `PersonSwitchRecorder`, the page status. Both reason codes stay.
- **AR-004 (run kinds).** Detector gate: publish for a run that is root-held (`roots.placeOf(runId)` not null) or application-owned (`run.config.applicationExecutionContext` not null); system-owned runs (`systemRunOwner`, the router's) are skipped. Listener: application-owned → propose; root-held → switch when auto-approve is on, else propose. A run of neither kind is never published.
- **AR-005 (one owner of the choice).** `FallbackChooser` owns the order and the history pick. `choose` now carries the router's launch with settings; `SwitchProposals.propose` calls `choose` and stores what it returns; `proposalFor` computes the history pick with `fallbackLaunch(agentDefinitionId, true, failed)`. The listener's two branches differ only in what they do with the choice.
- **AR-006 (dependencies).** § Dependency Graph.
- **AR-007 (interfaces; sources — revised in SR-009).** § Interfaces. Sources for a run that is not active (V7, V9, application runs): a read-only port `RunFailureFacts.of(root, agentRunId): Promise<{memoryDir, agentDefinitionId, applicationOwned, workspaceRootPath} | null>`, composed in `run-events-composition.ts` with **the continuation's folder rule** (`failed-turn-continuation-composition.ts:28-32`): a standalone or application run's folder is `getStandaloneLocation({agentRunId, storedMemoryDir})` from its stored metadata (the folder that holds before the agent is ready); a Team or Org member's is `resolveRootAgentMemoryDir(root, agentRunId)` and the run's stored metadata (`AgentRunMetadataStore.readMetadata` for a standalone or application run; the Team or Org run's member entry for a member) for the definition, `applicationExecutionContext` and workspace. `proposalFor(root, agentRunId, turnId)` and `PersonSwitchRecorder.record({root, agentRunId, turnId, to})` read it; the card and 844's route pass the root they already hold: an application run passes `{kind: "agent", runId: agentRunId}`, an application **Team member** its binding's Team root `{kind: "agent_team", runId: binding.runtime.teamRunId}` (`application-run-binding-continuation-service.ts:52`). `propose(event, agent)` takes `agent = {agentDefinitionId, agentName, agentDescription, runKind}` from the listener's `describeRun` (AR-014), so `choose` gets the name and description.
- **AR-008 (settings at apply).** `llmConfig` is added to `RuntimeChoice`, the listener's `SwitchChoice.launch` and `SwitchAction.launch` (`Record<string, unknown>` replacing `null`), the stored proposal and the switch record's `to`. Validation input (H-06), built by `ModelRoutingSessions` from the request: a start → `{runtimeKind, currentModelIdentifier: null, workspaceRootPath: the copy's launch workspace, handOver: "no_session"}`; a switch or proposal → `{runtimeKind, currentModelIdentifier: the failed model when the runtime is the failed one, else null, workspaceRootPath: the failed run's workspace, handOver: "available"}`. The delegation resolver applies the router's `llmConfig` instead of `null` (`collaborator-launch-resolver.ts:194,200`).
- **AR-009 (the person's switch record).** One writer: `PersonSwitchRecorder.record({agentRunId, turnId, to})` (`model-routing/services/person-switch-recorder.ts`), called after a committed switch with a `turnId` (`FailedTurnContinuation`; 844's binding). It records only while the mode is effectively on and the turn's failure is a usage limit. `accepted` = a stored proposal exists and runtime, model and settings (deep-equal `llmConfig`) are equal; `proposedBy` and `accepted` are null when no proposal was stored (V7). The reader's allow-list gains `person` and reads `proposedBy`, `accepted`, `to.llmConfig` (H-07); the runtime request renders them.
- **AR-010, AR-011.** § File Changes (removals included; SR-009 adds `services/server-settings-service.ts` and the en / zh-CN `serverSettingDescriptions.ts`).
- **AR-015 (journal converters, ARCH-REV-002 update).** `agent-work-journal/rendering/platform/discovery-tool-converters.ts` gains `propose_runtime_and_model` → "Propose runtime and model (<n> agents)", one `<agent>: <runtime> / <model>, <task kind>` line per choice with its settings when not empty, and the reason. The two old converters (`submit_launch_choices`, `submit_runtime_switch`) are **kept as readers of stored traces**: journals are rendered from traces on every read (`work-journal-service.ts:56`), and a long-lived router run keeps its old calls after the upgrade (DESIGN.md rule 7: data an older version wrote is still read). They render only; no code path produces those calls any more. `agent-tools/agent-runtimes/register-agent-runtimes-tools.ts` registers `propose_runtime_and_model` instead of the two old tools.
- **AR-014 (run-kind port).** `describeRun(agentRunId)` returns `runKind: "root_held" | "application_owned"` with the agent; the listener's split reads it (port row below).
- **Residual (GraphQL binding).** The `switchProposal` resolver throws "Model Routing is not composed on this server" when the `SwitchProposals` binding is missing; it is bound in `startSwitching` (`build-studio-server.ts:347`) before `registerGraphql` (`:408`).
- **AR-012.** § Task Design Health Assessment.
- **AR-013.** V19–V21 sit in the validation table; the evidence pointer names `investigation-notes.md`; examples of a call and a refusal are above.
- **The reviewer's early note (reset time).** The card's reset text keeps its one source, the turn failure; `need` carries only the kind; the router's request reads `usage_limit_reached.data.resetAt`.

## Spines

- **DS-A usage limit:** `run ERROR (usage_limit) → UsageLimitDetector [readModelRoutingMode().enabled; root-held or application-owned] → hub usage_limit_reached → exhaustion view + UsageLimitListener → [root-held and autoApprove: chooser.choose → RunRuntimeSwitcher(launch with settings) → notice; switch record] | [otherwise: proposals.propose(event, agent) → openFailureOf → deadlineAt = ts + 35 s → chooser.choose(…, deadlineAt) → proposal written]`.
- **DS-B the card:** `TurnFailureSwitchPicker(root, agentRunId, turnId) → switchProposal → SwitchProposals.proposalFor → RunFailureFacts.of → READY / ASKING → preselect; poll while ASKING (and read again when errorKind becomes usage_limit) → tap → continueFailedTurn(switchTo with settings) → FailedTurnContinuation → root switch → personSwitches.record`.
- **DS-C start:** unchanged order (contract § 4); `ModelRouter.openDelegation()` returns null unless effectively on, so no runtime report is read without a configured router; `requestRuntimeChoices` → `propose_runtime_and_model` → applied with settings.

## Dependency Graph

| Edge (owner → owner, path) | Kind | Used at | Received how |
| --- | --- | --- | --- |
| model-routing → run-events (`run-event-types.ts`) | existing, kept (types) | `FallbackChooser`, request text | import |
| run-events → model-routing | **forbidden** | — | — |
| `UsageLimitListener` → `proposals: {propose(event): Promise<void>}` | new port declared in run-events | DS-A | constructor; `run-events-composition.ts` passes `SwitchProposals` |
| `UsageLimitListener` → `mode: () => {enabled, autoApprove}` | new port | DS-A | constructor; the composition passes `readModelRoutingMode` |
| `UsageLimitListener` → `describeRun(agentRunId): {agentDefinitionId, agentName, agentDescription, runKind}` | changed port (+ `runKind`, AR-014) | DS-A | constructor; the composition reads the live run's config (`applicationExecutionContext`) and the root directory (`placeOf`) |
| `SwitchProposals`, `PersonSwitchRecorder` → `RunFailureFacts` | new port | DS-B, V7, V9 | constructor; composed from `AgentMemoryLocationService` and the run metadata stores |
| `UsageLimitDetector` → `enabled`, application-owned test | changed port | DS-A | constructor |
| `FallbackChooser` → `router: {requestRuntimeChoices}` | kept lookup, renamed | DS-A, DS-C | composition; the explicit failure "Model Routing is not available on this server" stays when routing is not composed (recorded as `routerFailure`, not silent) |
| `SwitchProposals` → `FallbackChooser`, `ProposalLog`, `TurnFailureClaims.openFailureOf`, `turnFailureOf`, `readModelRoutingMode` | new | DS-A, DS-B | constructor, built in `run-events-composition.ts` `startSwitching` |
| `PersonSwitchRecorder` → `ProposalLog`, `SwitchRecordLog`, `turnFailureOf`, `readModelRoutingMode` | new | DS-B | constructor; `startSwitching` returns it |
| `FailedTurnContinuation` → `personSwitches: {record(...)}` | new port | DS-B | constructor; `failed-turn-continuation-composition.ts` receives it from `build-studio-server.ts` (composed after `startSwitching`, H-05) |
| GraphQL `switchProposal` → `SwitchProposals` | new | DS-B | the composition's process binding, like `findModelRouting` |

## Interfaces

```ts
// model-routing/model-routing-settings.ts
export type ModelRoutingMode = Readonly<{ enabled: boolean; autoApprove: boolean; reason: "OFF" | "ROUTER_NOT_SET" | null }>;
export const readModelRoutingMode: () => ModelRoutingMode;

// model-routing/services/switch-proposals.ts
export type ProposedLaunch = Readonly<{ runtimeKind: string; llmModelIdentifier: string; llmConfig: Readonly<Record<string, unknown>> }>;
export type SwitchProposalView = Readonly<{ status: "asking" | "ready"; proposal: ProposedLaunch | null;
  proposedBy: "model_router" | "agent_history" | "node_fallback" | null; reason: string | null; routerFailure: string | null }>;
class SwitchProposals {
  propose(event: RunEvent<"usage_limit_reached">, agent: Readonly<{ agentDefinitionId: string; agentName: string; agentDescription: string | null; runKind: "root_held" | "application_owned" }>): Promise<void>;
  proposalFor(root: RunRootRef, agentRunId: string, turnId: string): Promise<SwitchProposalView>; // facts from RunFailureFacts, failure from turnFailureOf
}
export type RunRootRef = Readonly<{ kind: "agent" | "agent_team" | "agent_org"; runId: string }>;
export type RunFailureFacts = Readonly<{ of(root: RunRootRef, agentRunId: string): Promise<Readonly<{ memoryDir: string; agentDefinitionId: string;
  applicationOwned: boolean; workspaceRootPath: string | null }> | null> }>;
// FallbackChooser.choose(request, deadlineAt: number) — the router's budget ends at deadlineAt
{
}

// model-routing/services/person-switch-recorder.ts
class PersonSwitchRecorder { record(input: Readonly<{ root: RunRootRef; agentRunId: string; turnId: string; to: ProposedLaunch }>): Promise<void>; }

// model-routing/services/model-router.ts
requestRuntimeChoices(request: RuntimeRequest): Promise<RuntimeRequestOutcome>;
type RuntimeRequest = Readonly<{ agents: readonly RuntimeRequestAgent[]; covered: readonly CoveredMember[]; task: TaskText | null;
  delegatingLaunch: SwitchLaunch | null; usable: readonly UsableRuntimeWithSettings[]; deadlineAt: number }>;
type RuntimeRequestAgent = Readonly<{ address: string; name: string; role: string | null; description: string | null;
  why: Readonly<{ kind: "no_usable_default"; skipped: readonly LaunchConfigurationFallback[] }>
     | Readonly<{ kind: "usage_limit"; data: UsageLimitReachedData }>;
  mustStayOn: string | null; history: readonly AgentLaunchHistoryEntry[]; earlierSwitches: readonly SwitchRecord[] }>;
type RuntimeRequestOutcome = Readonly<{ kind: "chosen"; launches: readonly RuntimeChoice[] }> | Readonly<{ kind: "failed"; reason: string }>;
// RuntimeChoice: { address, runtimeKind, llmModelIdentifier, llmConfig, taskKind, reason }

// agent-execution/turn-failures/turn-failure-claims.ts
openFailureOf(runId: string): Promise<TurnFailureRecord | null>;
```

GraphQL: `switchProposal(root: RunRootInput!, agentRunId: String!, turnId: String!): SwitchProposal!` with `status: SwitchProposalStatus! (ASKING | READY)`, `proposal: ProposedLaunch` (null = nothing usable), `proposedBy`, `reason`, `routerFailure`; `setModelRoutingAutoApprove(enabled: Boolean!)`. Web: `TurnFailureSwitchPicker` props `root`, `agentRunId`, `turnId`, `errorKind` replace `agentDefinitionId`, `failed` (the card passes its conversation's root and its segment's run, turn and kind, `TurnFailureSegment.vue:9,88`); it reads again when `errorKind` becomes `usage_limit`. Settings options in the runtime request come from `toAvailableModel(model, true)` / `modelSettingsView` (H-08).

## Persisted Data / State Transition

New `proposals_*.jsonl`; switch record optional fields and `chosenBy: person` (reader extended, old lines unchanged); `AUTOBYTEUS_MODEL_ROUTING_ENABLED` absent = on (no `.env` rewritten; a stored `false` stays off); new `AUTOBYTEUS_MODEL_ROUTING_AUTO_APPROVE` (absent = off); the router's old `knowledge.md` untouched and unread. No migration.

## File Changes

| File | Action | Change |
| --- | --- | --- |
| `docs/model-routing-contract.md` | **Add** | the behaviour contract (project document) |
| `autobyteus-server-ts/docs/modules/model_routing.md` | Modify | how it is built; links the contract; behaviour sections replaced by links |
| `autobyteus-server-ts/docs/modules/run_events.md`, `docs/settings.md`, `GLOSSARY.md` | Modify | runtime request, switch proposal, auto-approve, effective on |
| `server/src/model-routing/model-routing-settings.ts` | Modify | `readModelRoutingMode`, auto-approve key, absent = on; `readModelRoutingEnabled` removed |
| `server/src/services/server-settings-service.ts` | Modify | register `AUTOBYTEUS_MODEL_ROUTING_AUTO_APPROVE` beside the Model Routing keys |
| `web/localization/messages/en/serverSettingDescriptions.ts`, `…/zh-CN/serverSettingDescriptions.ts` | Modify | Model Routing "Default: on (does nothing until the router is configured)"; the auto-approve key |
| `server/src/compositions/run-failure-facts.ts` | **Add** | `RunFailureFacts` (read-only; location service + metadata stores) |
| `server/src/model-routing/services/switch-proposals.ts` | **Add** | `SwitchProposals` |
| `server/src/model-routing/services/person-switch-recorder.ts` | **Add** | `PersonSwitchRecorder` |
| `server/src/model-routing/stores/proposal-log.ts` | **Add** | `ProposalLog` (JSONL, sealing, 90 days) |
| `server/src/model-routing/stores/switch-record-log.ts` | Modify | `person`, `proposedBy`, `accepted`, `to.llmConfig` |
| `server/src/model-routing/services/runtime-request-text.ts` | **Add** | `buildRuntimeRequestText` |
| `server/src/model-routing/services/routing-request-text.ts`, `switch-request-text.ts` | **Remove** | → `runtime-request-text.ts` |
| `server/src/model-routing/services/model-router.ts` | Modify | `requestRuntimeChoices` replaces `route` and `requestSwitch`; mode; no knowledge |
| `server/src/model-routing/services/model-router-agent.ts` | Modify | remove `readKnowledge`, `KNOWLEDGE_FILE_NAME`, the 16 KB constant |
| `server/src/model-routing/services/model-routing-sessions.ts` | Modify | validates `propose_runtime_and_model` (AR-008) |
| `server/src/model-routing/services/fallback-chooser.ts` | Modify | `choose` with settings and the mode; stays the one owner |
| `server/src/model-routing/domain/model-routing-types.ts`, `runtime-switch-types.ts` | Modify | `RuntimeChoice.llmConfig`, request and outcome types; `KnowledgeText` removed |
| `server/src/agent-tools/model-routing/propose-runtime-and-model-contract.ts`, `propose-runtime-and-model-tool.ts` | **Add** | the tool |
| `server/src/agent-tools/model-routing/submit-launch-choices-contract.ts`, `submit-launch-choices-tool.ts`, `submit-runtime-switch-contract.ts`, `submit-runtime-switch-tool.ts` | **Remove** | → `propose_runtime_and_model` |
| `server/src/agent-tools/mcp/providers/model-routing-tools-mcp-adapter-provider.ts` | Modify | the one tool |
| `server/src/agent-tools/agent-runtimes/register-agent-runtimes-tools.ts` | Modify | registers `propose_runtime_and_model` instead of the two old tools |
| `server/src/agent-work-journal/rendering/platform/discovery-tool-converters.ts` | Modify | + `propose_runtime_and_model` converter; the two old converters **kept** as readers of stored traces (AR-015) |
| `server/src/run-events/detectors/usage-limit-detector.ts` | Modify | gate (AR-004) |
| `server/src/run-events/listeners/usage-limit-switch-listener.ts` → `usage-limit-listener.ts` | **Rename** + Modify | two branches, ports |
| `server/src/compositions/run-events-composition.ts` | Modify | wiring; `configureFallbackLaunch` **kept** (delegation's exhausted skip) |
| `server/src/compositions/failed-turn-continuation-composition.ts`, `build-studio-server.ts` | Modify | pass `PersonSwitchRecorder` |
| `server/src/agent-collaboration/execution/services/failed-turn-continuation.ts` | Modify | record after a committed switch |
| `server/src/agent-execution/turn-failures/turn-failure-claims.ts` | Modify | `openFailureOf` |
| `server/src/agent-collaboration/collaborators/collaborator-launch-resolver.ts` | Modify | apply the router's `llmConfig` |
| `server/src/api/graphql/types/model-routing.ts` | Modify | `switchProposal`, `setModelRoutingAutoApprove`, status |
| `server/src/api/graphql/types/available-agent-runtimes.ts` | Modify | **remove** `fallbackLaunchSuggestion` (→ `switchProposal`) |
| `server/src/built-in-agents/templates/model-router/agent.md`, `agent-config.json` | Modify | one "Runtime requests" section; `propose_runtime_and_model`; knowledge in its semantic memory, no file name; may merge an old `knowledge.md` |
| `web/components/conversation/TurnFailureSwitchPicker.vue`, `segments/TurnFailureSegment.vue` | Modify | props, states |
| `web/graphql/queries/fallbackLaunchSuggestionQueries.ts` | **Remove** | → `switchProposalQueries.ts` (**Add**) |
| `web/services/runContinuation/fallbackSuggestionReading.ts` and its spec | **Remove** | → `switchProposalReading.ts` (**Add**) |
| `web/demo/graphql/models.ts` (line 91), `web/generated/graphql.ts` | Modify | the new query |
| `web/components/settings/model-routing/ModelRoutingSetup.vue`, store, types, i18n en + zh-CN | Modify | the auto-approve toggle; the switch disabled while not configured |
| tests | Add / Modify | § Tests |
| `ConversationSwitchOptions` (autobyteus-844) | Keep | 844 changes its `suggested` source to `proposalFor` |

## Task Design Health Assessment

- Posture: a behaviour change that extends existing owners (FallbackChooser, the usage-limit listener, the router, the failed-turn card) and removes parallel paths (two router tools, two request texts, a code read of the router's knowledge, a second suggestion query).
- Structural triggers that fired: repeated coordination (two tools and two request texts → one; AR-005, one owner of the choice); data contract (new store and records → § Data Contract); several kinds or forms (run kinds → AR-004); hidden dependency avoided (ports and constructors, § Dependency Graph).
- Root cause of the reviewed gaps: the earlier revisions followed the conversation with the founder rather than one behaviour contract; the contract file now leads.

## Task Size And Architectural Risk

`Large` / `High` (unchanged).

## Tests

- Server: `readModelRoutingMode` (absent, `false`, not configured, auto-approve); detector gate per run kind; listener branches; `openFailureOf` and V21; `proposalFor` (asking window from `ts`, stored, computed, nothing usable); `propose_runtime_and_model` validation (missing, unlisted, wrong runtime, settings missing / invalid / `{}`); `PersonSwitchRecorder` (`accepted` true / false / null; effectively off writes nothing); switch-record reader with old and new lines; runtime request text for a start and a switch.
- Built-server: on + auto-approve off → proposal → card query → tap → record; on + auto-approve on → switched with settings; router silent 40 s; an application-owned run gets a proposal with auto-approve on.
- Web: picker states (asking, router's pick, didn't answer, nothing usable); the toggles; en and zh-CN; desktop and phone widths.
- Live (test vault, `env -i` with an allowlist): one real router answering `propose_runtime_and_model` with settings.


## SR-010 — The delegation card (UC-007, reason `not_configured`, DEC-016)

Contract: `docs/model-routing-contract.md` § 2 (reason), § 4 (step 4 on another node), § 5 (the delegation card), § 7 (pending remote start).

### Evidence

| ID | Source | Fact |
| --- | --- | --- |
| J-01 | `remote-collaboration/domain/remote-requests.ts:79-88,139-160` | `StartDelegatedRunRequest {address, delegator, delegatingRun, task}`; the answer is accepted (agent or Team, with `launches`) or a `RemoteRefusalAnswer {code, message, target?, modelRouting?, agentName?}` |
| J-02 | `remote-collaboration/domain/remote-refusals.ts:43-54` | `NO_DEFAULT_RUNTIME`, `AGENT_CANNOT_RUN` (no default and the router not active) and `MODEL_ROUTER_FAILED` are the refusals of a start that got no launch; the caller words them |
| J-03 | `remote-collaboration/channel/peer-client.ts:177-240` | peer calls: find, start, deliver; no call reads a peer's runtimes |
| J-04 | `agent-collaboration/execution/remote/remote-delegation.ts:30-70`; `execution/task/task-delegation.ts:148` (`toPeerRun`); `task-delegation-command.ts:53-55` | `RemoteDelegation.delegate` → `TaskDelegation.toPeerRun` (records the peer run in its Task entry) → outcome; a refusal reaches the agent as `{delegated: false, message}` (no code) |
| J-05 | `agent-collaboration/execution/remote/remote-run-channel.ts:22-27,139` | `RemoteRunChannel.startDelegatedRun` is the port agent-collaboration uses; remote-collaboration implements it (agent-collaboration imports nothing from remote-collaboration) |
| J-06 | `agent-collaboration/execution/remote/peer-run-members-notice.ts`, `peer-run-state-notices.ts` | These send notices **to the peer node** about a peer run's members and state; they are not a path into a local run (corrected in SR-014; nothing in this design relies on them: the local notice path is `DelegationNotices`, AR-016/AR-019/AR-021) |

### Data Contract (additions)

| Record / Message | Where | Field | Change | Meaning | Written by | Read by |
| --- | --- | --- | --- | --- | --- | --- |
| `StartDelegatedRunRequest` | node A → node B | **`launches?: [{address, runtimeKind, llmModelIdentifier, llmConfig}]`** | new (clean cut, DESIGN.md rule 9) | an explicit launch per agent or Team member: the person's choice on the delegation card, or the delegator's `runtime_model` with `node` (DEC-017); on B it is layer 1, checked usable on B (a refusal names the reason) | `PendingRemoteStarts.start`, `RemoteDelegation.delegate` | `RemoteDelegationReceiver` (B) |
| `RemoteRefusalAnswer` for `NO_DEFAULT_RUNTIME`, `AGENT_CANNOT_RUN` (no default), `MODEL_ROUTER_FAILED` | B → A | **`needsLaunch: [{address, name, why: "no_usable_default" \| "router_failed", detail}]`** | new | **every** agent of the copy without a launch (not only the first) | receiver (B) | `TaskDelegation.toPeerRun` (A) |
| **`availableAgentRuntimes`** peer request (new, general; DEC-017) | A → B | request `{runtime?}`; answer `{accepted, nodeId, report}` where `report` is B's own `AvailableAgentRuntimesReport` (the same shape `list_available_agent_runtimes` returns on B; with `runtime`, that runtime's models with settings, `toAvailableModel(model, true)`) | new; 20 s bound; the `availableAgents` pattern (`peer-gateway.ts:326,344`, `peer-client.ts:123,216`) | what B can run now | inbound handler (B) → `AvailableAgentRuntimesService` | the tool `list_available_agent_runtimes({node})`; the delegation card (A) |
| `needsLaunch[]` entry | B → A (in the refusal) | **`suggestion: {runtimeKind, llmModelIdentifier, llmConfig} \| null`** | new | B's history pick for that agent (B's `FallbackChooser.fallbackLaunch`; contract § 4 while B is effectively off), preselected on the card | receiver (B) | the card |
| Tool `list_available_agent_runtimes` | agent → its node | **`node?`** | new (DEC-017) | with `node`, that peer's report through `availableAgentRuntimes`; without, this node's (unchanged) | — | agents |
| Tool `delegate_task` | agent → its node | `runtime_model` **allowed with `node`** | changed (DEC-017) | the delegator's explicit choice for a run on another node; sent as the start request's `launches` (layer 1 on B; Team members by name) | — | `RemoteDelegation` |
| `TaskDelegationOutcome` | A, in-process | **`{delegated: false, message, launchNeeded?: {node, needsLaunch}}`** | changed | a refusal that a person can resolve | `TaskDelegation.toPeerRun` | `RemoteDelegation.delegate` |
| **Pending remote start** (new) | A: `<appData>/agent-collaboration/pending-remote-starts.jsonl`, append-only, latest line per `id` wins, unreadable line skipped | `id`, `at`, `delegatingRunId`, `delegatingRoot`, `sender` (the member identity and root identity `toPeerRun` needs), `invocationId` (the `delegate_task` call), `node`, `address`, `spawn` (the delegation input: task or description, reference files), `needsLaunch[]`, `status` (`waiting` / `starting` / `started` / `cancelled`), `result` (run IDs) or `lastError` | new | the held delegation | `PendingRemoteStarts` | the card (GraphQL), `PendingRemoteStarts` at start-up |
| `TaskDelegationOutcome` third variant (AR-017) | A, in-process | `{delegated: false; pending: {pendingStartId, node, target}; message}` | new | the delegation waits for the person; nothing was started yet, a pending start exists | `RemoteDelegation.delegate` | `toDelegateTaskResult` |
| `delegate_task` result (serialized) | A → the delegating agent | `{"delegated": false, "pending_start_id": "ps_…", "node": "docker", "message": "Waiting for the person to choose a runtime for <target> on node docker (<n> agents). You will be told when it starts or is cancelled; do not delegate it again."}` | new fields | the agent waits for the notice | `task-delegation-tool-serialization.ts` | the delegating agent; the journal's `delegate_task` converter |
| Delegation notice (system notice, sender `system.delegation`) | A → the delegating run | text | new | "<target> started on node N for Task <key>: run <id> (members …)." / "The person cancelled the delegation of <target> to node N." | `DelegationNotices` (AR-016) | the delegating agent |
| GraphQL | A server → web | `pendingRemoteStarts(agentRunId)`, `remoteLaunchOptions(pendingId)`, `startPendingRemoteStart(pendingId, launches)`, `cancelPendingRemoteStart(pendingId)` | new | the card | resolvers → `PendingRemoteStarts` | `DelegationLaunchCard` |

### The notice to the delegating agent (AR-016)

Owner: `DelegationNotices` (`agent-collaboration/execution/remote/delegation-notices.ts`, new). It delivers a platform notice to the delegating agent **as a message wakes a run**, through two constructor ports declared in agent-collaboration: `restorability: Pick<DelegatedRunRestorability, "refusal">` (asked first, as `CrossRunMessageDelivery` does, `cross-run-message-delivery.ts:126`) and `noticeTargetOf(run: RootExecutionIdentity, agentRunId: string): Promise<{postNotice(notice: AgentInputUserMessage): Promise<NoticePostOutcome>} | null>`. The composition implements `noticeTargetOf` per root kind (AR-021): `resolved = rootResolver.resolveOrRestore(run)`; for `agent` and `agent_team`, `agentInputTargetOf(resolved, agentRunId, …)`; for `agent_org`, `unit = resolved.root.unitRootOf(agentRunId, {restore: true})` (`live-agent-org-container.ts:106`) → `agentInputTargetOf(unit, agentRunId, …)`, as the continuation's `unitInputTarget` does (`build-studio-server.ts:405`); then its `postNotice`; as `collaboration-composition.ts:290` implements `receiverRoot` and as `FailedTurnContinuation` receives its target from its handlers; agent-collaboration imports nothing from compositions. Rule for a run that cannot be restored (refused, deleted, or `noticeTargetOf` null): the notice is not delivered; the pending record keeps `notice: "undelivered"` with the reason, and the card shows "The delegating agent could not be told: <reason>". No retry loop. Walk W1 with the delegating run stopped: Start → started → `noticeTargetOf` restores the PM's root → `postNotice` starts its next turn with the run IDs. Walk W1-Org: an agent of a stopped Org delegated to docker → Start → `resolveOrRestore` gives the Org root → `unitRootOf(agentRunId, {restore: true})` restores its unit → `agentInputTargetOf(unit, …)` → the notice starts that agent's next turn.

### Lifecycle (owner: `PendingRemoteStarts`, `agent-collaboration/execution/remote/pending-remote-starts.ts`)

- **Created** when `toPeerRun` returns `launchNeeded`: status `waiting`; `delegate_task` returns the pending variant (AR-017): `delegated: false` with `pending_start_id`, whose description tells the agent it will be told and must not delegate again.
- **Options** are read from B when the card opens, with `availableAgentRuntimes` (not stored; B's runtimes change); the suggestions come with the refusal and are stored in `needsLaunch[]`.
- **Start** (first action wins: an in-process claim per pending ID is taken before the `starting` line is appended, as `TurnFailureClaims` does; the line makes it survive a restart): `toPeerRun({…spawn, launches})` with the stored identities → B starts with the chosen launches → `started` with the run IDs, the Task entry records the peer run (as any remote delegation), the delegation notice goes to the delegating agent. B refuses (a chosen launch not usable now, the agent gone) → back to `waiting` with `lastError` shown on the card.
- **Cancel** → `cancelled`; the cancel notice.
- **No timeout**: the founder's card stays until Start or Cancel. When the delegating run no longer exists (deleted), Start and Cancel close it as `cancelled` without a notice.
- **Restart**: records are read at start-up; `waiting` cards return; a record left `starting` becomes `waiting` with `lastError` "The last Start may have started the run on node N; check its runs before starting again." (the peer start is not idempotent; this is said, not hidden).

### The card and the proposal rule

The card's preselection follows the contract's strategy (§ 4): B is effectively off (or its router failed), so the proposal is **B's history pick** for that agent, read with the options. The person's choice is the launch B starts with; B writes no decision record while effectively off (contract § 7), and A keeps the choice in the pending record. The usage-limit card and the delegation card are different cards over different records; both say who proposed.

### Spine

`delegate_task(node) → RemoteDelegation.delegate → TaskDelegation.toPeerRun → B: receiver → resolver (defaults_only, router off/failed) → refusal with needsLaunch → A: outcome.launchNeeded → PendingRemoteStarts.create → "waiting" result` … `card → remoteLaunchOptions → B: availableAgentRuntimes → card → startPendingRemoteStart → PendingRemoteStarts.start → toPeerRun({launches}) → B: launches as layer 1 → started → notice to the delegating agent`.

### Dependencies

| Edge | Kind | Received how |
| --- | --- | --- |
| `PendingRemoteStarts` → `TaskDelegation` (`toPeerRun`) | new, within agent-collaboration | constructor (composition) |
| `PendingRemoteStarts`, the tool `list_available_agent_runtimes` → `RemoteRunChannel.availableAgentRuntimes(node, runtime?)` | new method on the existing port (J-05); remote-collaboration implements it like `availableAgents` | constructor / the tool's channel access |
| `PendingRemoteStarts` → `DelegationNotices` | new, within agent-collaboration | constructor |
| `DelegationNotices` → `restorability`, `noticeTargetOf` | new ports declared in agent-collaboration (AR-019) | constructor; implemented in `compositions/` per root kind (`resolveOrRestore` → `agentInputTargetOf`, or for an Org `unitRootOf(…, {restore: true})` → `agentInputTargetOf`) → `postNotice` |
| agent-collaboration → compositions | **forbidden** (0 edges today; 64 the other way) | — |
| remote-collaboration inbound `availableAgentRuntimes` handler → `AvailableAgentRuntimesService` | new handler port (`AvailableAgentRuntimesHandler`, like `AvailableAgentsHandler`) | constructor |
| remote-collaboration receiver → `FallbackChooser.fallbackLaunch` (the suggestion) | new receiver port | constructor |
| `CollaboratorLaunchResolver` → `DelegationRouting.autoApprove` (SR-016) | a new field on the object the existing `ModelRouterPort.openDelegation` returns; no new edge | the existing port |
| remote-collaboration receiver → `FallbackChooser.choose`, `readModelRoutingMode()` | **none** (SR-016: the start's proposal comes from the resolver) | — |
| agent-collaboration → remote-collaboration | **forbidden**, unchanged | — |

No new direct reciprocal pair: agent-collaboration reaches the peer only through `RemoteRunChannel`; remote-collaboration reaches model-routing and available-agent-runtimes only through the receiver's port.

### Validation

| Case | Walk | Served? |
| --- | --- | --- |
| W1 the PM delegates a Team to docker; no defaults there; docker has no router | B refuses with `needsLaunch` (all members) → pending `waiting` → the PM gets the waiting text → card lists docker's runtimes per member with B's history picks → Start → B starts with the launches → `started`, notice with the run IDs, Task entry | Yes |
| W2 B's router failed | `MODEL_ROUTER_FAILED` with `needsLaunch` (`why: router_failed`) → as W1 | Yes |
| W3 a chosen model is gone on B by the time of Start | B refuses → `waiting` with `lastError`; the card reads options again | Yes |
| W4 two screens press Start | the first `starting` line wins; the second is told it is already starting | Yes |
| W5 Cancel | `cancelled`; the cancel notice | Yes |
| W6 A restarts while `waiting` | the card returns | Yes |
| W7 A restarts while `starting` | `waiting` with the "may have started" note | Yes |
| W8 the delegating run was deleted | Start/Cancel close it without a notice | Yes |
| W9 a same-node delegation without a default | inherits (unchanged); no card | Yes |
| W10 B effectively on and its router chooses | started as today; no card | Yes |
| W11 the PM calls `list_available_agent_runtimes({node: "docker"})`, then `delegate_task({recipient_address, node: "docker", runtime_model: {members: [...]}})` | the peer report → the PM chooses → the start request carries `launches` → B starts with them (layer 1); no card | Yes |
| W12 the same with a model docker no longer offers | B refuses with the reason; the PM is told (an explicit choice is the delegator's; no card) | Yes |

### File changes (additions to § File Changes)

| File | Action | Change |
| --- | --- | --- |
| `server/src/remote-collaboration/domain/remote-requests.ts` | Modify | `StartDelegatedRunRequest.launches`; `RemoteRefusalAnswer.needsLaunch` (with `suggestion`); `AvailableAgentRuntimesRequest` / `AvailableAgentRuntimesAnswer` |
| `server/src/remote-collaboration/channel/peer-client.ts`, `peer-gateway.ts` | Modify | the `availableAgentRuntimes` call and route (the `availableAgents` pattern) |
| `server/src/remote-collaboration/inbound/remote-delegation-receiver.ts`, `inbound/remote-team-run-starter.ts` | Modify | apply `launches` as layer 1; `needsLaunch` on the three refusals |
| `server/src/remote-collaboration/inbound/available-agent-runtimes-answer.ts` | **Add** | the `availableAgentRuntimes` handler |
| `server/src/agent-tools/agent-runtimes/list-available-agent-runtimes-{contract,tool}.ts` | Modify | `node` parameter (DEC-017) |
| `server/src/agent-tools/task-delegation/task-delegation-tool-parameter-schemas.ts`, `task-delegation-tool-input-parsers.ts`, `agent-collaboration/domain/agent-team-collaboration-llm-contract.ts` | Modify | `runtime_model` allowed with `node` (description no longer "local") |
| `server/src/remote-collaboration/domain/remote-refusals.ts` | Modify | wording kept for a refusal that is not a launch refusal |
| `server/src/agent-collaboration/execution/remote/remote-run-channel.ts` | Modify | `availableAgentRuntimes(node, runtime?)` on the port; `launches` on start |
| `server/src/agent-collaboration/execution/task/task-delegation.ts`, `task-delegation-command.ts` | Modify | `launchNeeded` outcome; `launches` passed on |
| `server/src/agent-collaboration/execution/remote/remote-delegation.ts` | Modify | create the pending start; the waiting result |
| `server/src/agent-collaboration/execution/remote/pending-remote-starts.ts` | **Add** | `PendingRemoteStarts` (owner) |
| `server/src/agent-collaboration/execution/remote/pending-remote-start-log.ts` | **Add** | the JSONL store |
| `server/src/agent-collaboration/execution/remote/delegation-notices.ts` | **Add** | `DelegationNotices` (AR-016) |
| `server/src/agent-tools/task-delegation/task-delegation-tool-serialization.ts` | Modify | the pending variant: `delegated: false`, `pending_start_id`, `node`, `message` (AR-017) |
| `server/src/agent-collaboration/domain/agent-team-collaboration-llm-contract.ts` (the `delegate_task` description) | Modify | "`delegated: false` with `pending_start_id`: the delegation waits for the person; you will be told; do not delegate it again" |
| `server/src/agent-work-journal/rendering/platform/message-tool-converters.ts` | Modify | `delegate_task` with a pending result renders "→ waiting for the person (node N)" |
| `server/src/agent-execution/domain/system-task-notification-senders.ts` | Modify | `system.delegation` |
| `server/src/api/graphql/types/pending-remote-starts.ts` | **Add** | the four operations |
| server composition (`build-studio-server.ts`, the remote-collaboration composition) | Modify | wiring |
| `web/components/conversation/DelegationLaunchCard.vue` | **Add** | the card under the `delegate_task` call (matched by `invocationId`) |
| `web/graphql/…/pendingRemoteStarts*.ts`, store, i18n en + zh-CN | **Add** / Modify | the card's data and texts |
| `docs/modules/remote_collaboration.md`, `docs/model-routing-contract.md` | Modify | the peer contract additions; the card |

### Tests (additions)

Two-server: W1, W2, W3, W5, W7 with synthesized nodes (`env -i`, allowlist); unit: `PendingRemoteStarts` lifecycle and restart; receiver with `launches` and `needsLaunch`; web: the card states (waiting, options loading, error, started, cancelled) at desktop and phone widths, en and zh-CN.


## Consistency Check (the founder, 2026-12-15: "check whether all the behaviors are consistent and reasonable by yourself")

Every behaviour was checked against the rules of contract § 5. Results:

| Behaviour | Rule | Consistent and reasonable? |
| --- | --- | --- |
| The person's launch form: no router proposal (the founder asked whether the router should be in charge) | 1: the person is the chooser there; a router call would make the form wait up to 40 s | Yes; kept as today (decided by the Solution Designer, DEC-018) |
| The delegator's explicit `runtime_model` (here or on another node) | 1 | Yes; an unusable explicit choice on another node is refused to the delegator (its choice to correct), not turned into a card |
| A start on this node with a usable default | 2 does not apply (a default is a configured choice) | Yes |
| A start on this node without a usable default, router on | 2, 3: applied at once | Yes |
| A start on this node, router off or not configured | 4: inherits | Yes |
| A start on another node without a usable default, its router on and auto-approve on there | 2, 3: applied there | Yes |
| A start on another node without a usable default, its router on but auto-approve off there | 3(b): the delegation card with that router's proposal (DEC-019) | Yes |
| A start on another node, its router off, not configured or failed | 3(b): the delegation card | Yes (UC-007) |
| A usage limit, routing off | 2 (history), 3(a): the card | Yes |
| A usage limit, routing on, auto-approve off | 2 (router), 3(a): the card | Yes |
| A usage limit, routing on, auto-approve on, root-held run | 3: applied | Yes |
| A usage limit in an application's run | 3(a): always the card | Yes (the app owns the run) |
| The router's own run | none | Yes (system-owned; 314) |
| Inconsistency found and fixed | The earlier reason "a start cannot wait" contradicted the delegation card (a start that waits). The rule is now 3: a start waits only when nothing can choose | Fixed in contract § 5 |

## SR-015 — DEC-019 (the other node's auto-approve governs a start there)

- *(Replaced by § SR-016: the owner is the launch resolver, not the receiver.)* **B's receiver** (`remote-delegation-receiver.ts`, `remote-team-run-starter.ts`), for agents without a usable launch from the explicit `launches` and the defaults: when `readModelRoutingMode()` on B gives `enabled && autoApprove`, the router decides and the run starts (as today). When `enabled && !autoApprove`, B asks its router for a **proposal** (`FallbackChooser.choose` with the request's 40 s budget; nothing is started) and refuses with `AGENT_NEEDS_LAUNCH` and `needsLaunch[]` whose `why` is `"auto_approve_off"` and whose `suggestion` is the router's proposal (or the history pick with the router's failure). When effectively off or the router failed: `needsLaunch[]` with the history pick, as in SR-010.
- **Peer contract:** a fourth launch refusal code `AGENT_NEEDS_LAUNCH` (B's router may only propose); `needsLaunch[].why` gains `"auto_approve_off"`; `needsLaunch[].suggestion` gains `proposedBy` (`model_router` / `agent_history` / `node_fallback`) and `reason`. The delegating node handles it like the other launch refusals (`launchNeeded` → `PendingRemoteStarts`).
- *(Replaced by § SR-016.)* **Time:** the start request's 50 s bound (autobyteus-32 SR-012) still holds: B's proposal fits its 40 s routing budget.
- **Card:** the preselection says who proposed ("Proposed by the Model Router on node docker: <reason>" or the history pick).
- **Records:** B writes no decision record for a proposal (nothing started); when the person starts it, B starts with the explicit `launches` (layer 1).
- *(Replaced by § SR-016.)* **Validation:** W13 docker has a router, auto-approve off → `AGENT_NEEDS_LAUNCH` with the router's proposals per member → card preselected → Start → started with the chosen launches. W14 docker auto-approve on → the router decides, no card (W10). W15 docker router configured, auto-approve off, the router silent 40 s → history pick with `routerFailure` in the suggestion → card.
- *(Replaced by § SR-016.)* **Files:** `remote-collaboration/domain/remote-refusals.ts` + `agent-collaboration/execution/remote/remote-refusal-codes.ts` (`AGENT_NEEDS_LAUNCH`), receiver and team starter (the mode branch), `remote-requests.ts` (`why`, `suggestion.proposedBy/reason`), the card (who proposed).
- **Consistency check row:** "A start on another node whose router is configured but auto-approve is off there → rule 3(b): the delegation card with that router's proposal" (contract § 5 rule 3 updated).

## SR-016 — ARCH-REV-007 (one owner of a start's router request)

AR-023: a start's router request already has one owner, `CollaboratorLaunchResolver` step 3 (`collaborator-launch-resolver.ts:151-180`), through `DelegationRouting.route` (`model-router.ts:152-168`). It knows the uncovered agents, reads the mode once (`openDelegation`), holds the 40 s budget and sends one start request (`no_usable_default`, with the task and the Team) for all uncovered agents. DEC-019's proposal therefore comes from it. The receiver no longer calls `FallbackChooser.choose` or `readModelRoutingMode()`. § SR-016 replaces § SR-015's receiver bullet, Time, Files and W13. § SR-015's peer contract, card and records bullets stand.

### Data contract (unchanged peer fields, new internal carrier)

| Item | Shape | Writer | Reader |
| --- | --- | --- | --- |
| `DelegationRouting.autoApprove` | `boolean`: the mode `openDelegation` already read (one read per delegation) | `ModelRouter.openDelegation` | `CollaboratorLaunchResolver` step 3 |
| `CollaboratorNeedsLaunchError` (extends `CollaboratorAddError`) | `{collaboratorName, needs: [{address, name, suggestion: {runtimeKind, llmModelIdentifier, llmConfig, proposedBy: "model_router" \| "agent_history" \| "node_fallback", reason: string \| null} \| null, routerFailure: string \| null}]}` | the resolver (step 3, proposal only) | B's receiver (maps it to the refusal) |
| Refusal `AGENT_NEEDS_LAUNCH` with `needsLaunch[] {address, name, why: "auto_approve_off", detail, suggestion}` | as § SR-015 | B's receiver | A's `launchNeeded` → `PendingRemoteStarts` |

`suggestion.llmConfig` is the router's checked settings (`{}` becomes null, as the routed launch does today, `collaborator-launch-resolver.ts:193-194`); a history pick has `llmConfig: null` and `reason: null`.

### The resolver's step 3, with the proposal-only branch

1. Steps 1–2 as today. `uncovered` = the agents no explicit launch or default covers.
2. Step 3 as today: when `uncovered` is not empty and `routing` is not null, one `route` request for all of them.
3. **New:** when `base.kind === "defaults_only"` (a start for a peer node) and `routing.autoApprove === false` and `uncovered` is not empty, the resolver sends the same one request, then **does not apply** its answer:
   - outcome `chosen`: each uncovered agent's suggestion is the router's choice (`proposedBy: "model_router"`, `reason`: the choice's reason);
   - outcome `failed` or `not_active`: each uncovered agent's suggestion is its history pick from the existing `FallbackLaunchPort.fallbackLaunch(agentDefinitionId, true)` (`proposedBy`: its `chosenBy`), or null when there is none; `routerFailure` is the outcome's reason;
   - it throws `CollaboratorNeedsLaunchError` with one entry per uncovered agent. Nothing starts, and no decision record is written (nothing was decided).
4. `autoApprove === true`: as today (the router decides; W14).
5. `base.kind === "inherited"` (a start on this node): `autoApprove` is not read; as today. The founder's consistency decision on same-node starts is open; if he chooses that auto-approve off means "propose only" everywhere, the same error is thrown for `inherited` too and mapped to the card on this node, in a later revision.

### B's receiver

`remote-delegation-receiver.ts:62-74` maps the resolver's errors to refusals today. It gains one branch: `CollaboratorNeedsLaunchError` → `refuse(REMOTE_REFUSAL.AGENT_NEEDS_LAUNCH, …, target, {needsLaunch})` with `why: "auto_approve_off"`, `detail` = `routerFailure` or empty, and the suggestion as it is. The team starter needs no change: it receives launches the receiver already resolved (`remote-team-run-starter.ts:8`) and maps no resolver error.

### Time

One start request inside the delegation's 40 s budget, opened by `openDelegation`, so the answer fits A's 50 s start bound (`peer-client.ts:69`), for a Team of any size.

### Dependencies

No new edge. The resolver already reaches the router through `ModelRouterPort` (`autoApprove` is a new field on the object it returns) and history through `FallbackLaunchPort`. The receiver's only model-routing edge stays the SR-010 receiver port to `FallbackChooser.fallbackLaunch` (the history suggestion when B's router is off or failed with auto-approve on).

### Files (replaces § SR-015's list)

| File | Change |
| --- | --- |
| `model-routing/domain/model-routing-types.ts` | `DelegationRouting.autoApprove` |
| `model-routing/services/model-router.ts` | `openDelegation` returns `autoApprove: mode.autoApprove` |
| `agent-collaboration/collaborators/collaborator-errors.ts` | `CollaboratorNeedsLaunchError` |
| `agent-collaboration/collaborators/collaborator-launch-resolver.ts` | the proposal-only branch of step 3 |
| `remote-collaboration/inbound/remote-delegation-receiver.ts` | the mapping to `AGENT_NEEDS_LAUNCH` |
| `remote-collaboration/domain/remote-refusals.ts`, `agent-collaboration/execution/remote/remote-refusal-codes.ts` | `AGENT_NEEDS_LAUNCH` |
| `remote-collaboration/domain/remote-requests.ts` | `why: "auto_approve_off"`, `suggestion.proposedBy`, `suggestion.reason` |
| the delegation card (web) | "Proposed by the Model Router on node <N>: <reason>", or the history pick with the router's failure |
| tests | resolver unit tests for the branch (synthesized data only); receiver mapping test |

### Validation (replaces § SR-015's)

| Case | Walk | Served? |
| --- | --- | --- |
| W13 docker: router configured, auto-approve off; a Team of three, two members without defaults | A's start request → B's resolver: steps 1–2 cover one member; **one** start request listing the two, with the task and the Team → the router answers → `CollaboratorNeedsLaunchError` with two suggestions → `AGENT_NEEDS_LAUNCH` → A's pending start `waiting` → the card, preselected "Proposed by the Model Router on node docker" → Start → B starts with the two explicit launches (layer 1) and the third member's default | Yes |
| W14 docker auto-approve on | the router decides; starts (as today, W10) | Yes |
| W15 docker auto-approve off, the router silent 40 s | outcome `failed` → each suggestion is the history pick, `routerFailure` "no answer in 40 s" → `AGENT_NEEDS_LAUNCH` → card | Yes |
| W16 docker auto-approve off, every agent covered by defaults | no uncovered agent → no request, no error; starts at once | Yes |
| W17 docker Model Routing off or router not configured | `openDelegation` null → the SR-010 path (`needsLaunch` with the history pick) | Yes |
| W18 a same-node delegation, auto-approve off | `inherited` base: as today (the router decides) until the founder's consistency decision | Yes (as specified) |
