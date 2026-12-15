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

## SR-018 — autobyteus-844 merged first (its FU-002): the app picker and the app switch use 771's proposal and record

844 merged into `origin/personal` (`9498dbb4fc`) before 771, without 771's services. The design's earlier line "844 changes its `suggested` source to `proposalFor`" (§ File Changes, `ConversationSwitchOptions`) therefore lands in 771 at integration. Behaviour is as already approved (UC-006, REQ-003, REQ-004, REQ-006, V14, V19); this section names where.

### Evidence (origin/personal `9498dbb4fc`)

- `model-routing/services/conversation-switch-options.ts:16,37-60`: `ConversationSwitchOptions.read({agentDefinitionId, failed})` takes `suggested` from `sources.suggest` (the history pick excluding the failed launch), `llmConfig: null`; a suggestion not in the list is dropped.
- `application-orchestration/services/application-orchestration-host-service.ts:327-340`: the picker read knows the binding, the member run and the failed `turnId` (`turnIdOfReplayTurnGroup`).
- `application-orchestration/services/application-run-binding-continuation-service.ts:196-240`: `switchAgent` and `switchMember` commit a switch with `input.turnId`; nothing records the person's switch.

### Changes

1. **Integration first:** the implementation engineer merges `origin/personal` into `codex/router-pick-at-usage-limit` and resolves against 844's code before the steps below.
2. **The picker's suggestion = the card's proposal.** `ConversationSwitchOptions.read` gains `{root, agentRunId, turnId}` for a failed turn and takes `suggested` from `SwitchProposals.proposalFor(root, agentRunId, turnId)`: `{runtimeKind, llmModelIdentifier, llmConfig}` of `proposal` (its `llmConfig`, not null). `proposal: null` → `suggested: null`. The listed-model filter stays. `ConversationSwitchSources.suggest` is removed (one source: no parallel history path). Same module (model-routing), no new edge.
3. **While asking.** The SDK contract has no status, so the app cannot refresh a preselection (progress text deferred, FU-002). The app read therefore waits for the settled proposal: `SwitchProposals.settledProposalFor(root, agentRunId, turnId)` re-reads `proposalFor` (about once a second, nothing held in memory) until `status: "ready"` or the card's window ends (failure `ts` + 40 s), then answers what `proposalFor` gives. A picker opened after the window (the usual case) answers at once. Decided by the Solution Designer (DEC-022): the app shows the same proposal the main card ends on, never an interim pick it cannot replace.
4. **Roots.** The host service passes the root: an agent binding `{kind: "agent", runId: binding.runtime.agentRunId}` with `agentRunId` = that run; a Team binding `{kind: "agent_team", runId: binding.runtime.teamRunId}` with `agentRunId` = the member run (as coordinated with 844's Solution Designer).
5. **The person's switch is recorded.** `ApplicationRunBindingContinuationService` gains the `PersonSwitchRecorder` port. After a committed switch with a non-null `turnId` (`switchAgent`: `switched`; `switchMember`: `switched` or `switched_not_posted`) it calls `record({root, agentRunId, turnId, to: {runtimeKind, llmModelIdentifier, llmConfig ?? {}}})` with the roots of step 4. As in `FailedTurnContinuation` (`failed-turn-continuation.ts:115-120`), a record that cannot be written is logged and changes nothing.
6. **Proposals only for app runs.** No change in design: the listener proposes for application-owned runs whatever auto-approve says (V14). It is verified after the merge against 844's binding code: the detector's `placeOf` must still classify app agent runs and app Team members as application-owned.

### Dependencies

`application-orchestration → model-routing` exists (`ConversationSwitchOptions`, origin/personal host service line 9). New: application-orchestration → `PersonSwitchRecorder` (model-routing), received through the constructor in `create-application-orchestration-services.ts`. Reverse edge: none.

### Files

| File | Change |
| --- | --- |
| `model-routing/services/conversation-switch-options.ts` | `read` takes `{root, agentRunId, turnId}`; suggestion from `settledProposalFor`; `sources.suggest` removed |
| `model-routing/services/switch-proposals.ts` | `settledProposalFor` |
| `application-orchestration/services/application-orchestration-host-service.ts` | passes the root, the agent run and the turn |
| `application-orchestration/services/application-run-binding-continuation-service.ts` | records the committed switch |
| `application-platform/runtime/create-application-orchestration-services.ts` | wires `SwitchProposals` and `PersonSwitchRecorder` |
| tests | unit: options from a stored proposal (router, history, null); the settled wait; the record after `switched`, `switched_not_posted`, and none after refusal or without `turnId`; synthesized data only |

### Validation (to record with the 844-side evidence of SR-005, SR-009 and SR-010)

| Case | Walk | Served? |
| --- | --- | --- |
| V26 an app agent run hits its limit, Model Routing on, auto-approve **on** | proposal only (no switch); the app picker preselects the router's proposal, settings included; the main card shows the same | Yes |
| V27 an app Team member hits its limit | root `{agent_team, teamRunId}`, the member run → the same proposal on the app picker and the main card | Yes |
| V28 the app picker opened 10 s after the failure, the router answers at 25 s | the read waits and answers the router's proposal at about 25 s | Yes |
| V29 the person switches from the app picker | committed → a switch record `chosenBy: person`, `proposedBy`, `accepted` | Yes |
| V30 Model Routing off | the history proposal (as 844 suggested before), now from the store | Yes |

## SR-019 — ARCH-REV-009 AR-025 (the standalone application host) and DEC-023 (the router's tools)

### AR-025: one port with two bindings, one per host

844 composes the picker's sources for two hosts (`compositions/conversation-switch-sources-composition.ts:25-58` on origin/personal). The standalone host has no Model Router, no switch records and no proposal store. It builds its own `FallbackChooser` with the pre-771 dependency shape (`switchRecords`, `router.requestSwitch`). § SR-018 steps 2 and 5 are revised as follows.

- **`ConversationSwitchSources`** (the one input both hosts already pass as `conversationSwitching`) becomes `{runtimes, proposals, switchRecorder}`:
  - `proposals.proposalFor(turn: {root, agentRunId, turnId, agentDefinitionId, failed}) → Promise<{runtimeKind, llmModelIdentifier, llmConfig} | null>` replaces `suggest`. `ConversationSwitchOptions.read` already has `agentDefinitionId` and `failed` (844's input); it adds `root`, `agentRunId` and `turnId` from the host service (§ SR-018 step 4).
  - `switchRecorder.record({root, agentRunId, turnId, to})`: the `PersonSwitchRecorder` port. `create-application-orchestration-services.ts` passes it to `ApplicationRunBindingContinuationService`, so the host adds no new input.
- **Studio** (`studioConversationSwitchSources`): `proposals` = the process `SwitchProposals.settledProposalFor(root, agentRunId, turnId)`, mapped to the launch (`proposal: null` → null). `switchRecorder` = the process `PersonSwitchRecorder`. Both are found at read time, like the runtime report today, and a read throws "not composed on this server" when one is missing.
- **Standalone** (`standaloneConversationSwitchSources`): `proposals` = history only, at once: `chooser.fallbackLaunch(agentDefinitionId, true, failed)` → `{runtimeKind, llmModelIdentifier, llmConfig: null}`, which is what 844 suggests today. There is no asking window on this host, because nobody stores a proposal there (a `SwitchProposals` there would wait 40 s for nothing). `switchRecorder` = a no-op, because this host keeps no switch records. Its `FallbackChooser` takes 771's dependencies: `{readNodeRuntimes, exhaustion, history, router: {requestRuntimeChoices: async () => ({kind: "failed", reason: "this host has no Model Router"})}}`, with no `switchRecords`.
- `start-standalone-application-host.ts:315` is unchanged (it already passes `standaloneConversationSwitchSources(...)`).

Files added to § SR-018's table:

| File | Change |
| --- | --- |
| `compositions/conversation-switch-sources-composition.ts` | both bindings as above; the standalone `FallbackChooser` adapted to 771's dependencies |
| `model-routing/services/conversation-switch-options.ts` | `ConversationSwitchSources = {runtimes, proposals, switchRecorder}` |

V31: on the standalone host, an app agent's turn fails at a usage limit → the picker suggests the history pick at once (as 844 did) → the person switches → the switch commits and nothing is recorded. Residual risks, covered by FU-002: under DEC-022 the Studio app picker shows "loading" during the wait (`model-picker.ts:69-82`), and a late classification after the picker opened is not refreshed.

### DEC-023: the Model Router's tools (the founder, 2026-12-15)

The founder said the router agent must have at least run bash, read file, write file and the proposal tool. Runtimes with their own file and shell tools (Codex, Claude) need nothing more.

- `built-in-agents/templates/model-router/agent-config.json`: `toolNames` gains `run_bash`. The result is `list_available_agent_runtimes`, `propose_runtime_and_model`, `search_web`, `read_url`, `read_file`, `write_file`, `edit_file`, `run_bash`. Still no `delegate_task` and no `send_message_to`.
- `agent.md` § What you know: "Use your file tools and the terminal to read, organize and update your semantic memory."
- The bootstrapper syncs the template's files over the installed copies at startup (`built-in-agent-bootstrapper.ts:94-113`), so existing nodes get the change. The router's run has `autoExecuteTools: true` (`model-router-agent.ts:121`), so a bash call never waits for an approval nobody gives.

## SR-020 — DEC-024 (the router learns from the work journals when asked)

The founder wants to build up the router's knowledge first: his own preferences, and on request an analysis of the node's work journals (typical runtime and model choices per kind of agent, switches and their outcome). Its knowledge lives in files in its semantic memory folder (`<memory>/semantic/autobyteus-model-router/`, which the platform gives every agent). The file is `model-routing-knowledge.md` there, named in the instruction (agent text); no code reads it (REQ-005 unchanged).

- `built-in-agents/templates/model-router/agent-config.json`: `toolNames` gains `search_memory` (`agent-tools/memory/memory-tool-contract.ts:4`, the node's work-journal search). The full list: `list_available_agent_runtimes`, `propose_runtime_and_model`, `search_memory`, `search_web`, `read_url`, `read_file`, `write_file`, `edit_file`, `run_bash`.
- `agent.md` § What you know:
  - "Keep your knowledge in one file, `model-routing-knowledge.md`, in your semantic memory folder; read it there and update it there." (The founder, 2026-12-15: name the file so it is clear where the knowledge is. An old `knowledge.md` in its workspace is merged into this file.)
  - A new paragraph: "When the user asks you to learn from earlier work, search the work journals of this node's agents with `search_memory` (for example 'runtime switch', 'usage limit', a runtime's or an agent's name) and read the journal lines it points to. Look for which runtimes and models each kind of agent used and how that went, which switches happened and why, and what the person chose. Record what holds in `model-routing-knowledge.md`, merged with what is already there, and tell the user in a short summary what you recorded; they can ask you to change or remove any of it." (SR-024: no asking first, DEC-026)
- Contract § 6 tools: add `search_memory`.
- No other change. A runtime request is still answered in one turn without questions; the analysis runs only when the user asks in the router's conversation.
- Validation V32: in the router's conversation the user asks it to learn from earlier work → it calls `search_memory`, records what holds in `model-routing-knowledge.md` and says what it recorded → the next runtime request reads it. Tested with synthesized journals only, never this node's data.

## SR-021 — DEC-025 (the person sees an automatic switch: from, to, why, who chose, the reason)

### Evidence (771 branch)

- The auto-approve path (`run-events/listeners/usage-limit-listener.ts:166-182`) posts the continue notice (sender `system.usage_limit`, text `CONTINUE_TEXT` "Continue the task where it was left off."). Its `cause` holds `{resetAt, chosenBy, reason}`, and `from` and `choice.launch` are at hand.
- The web shows it as a platform notice labelled "Agent runtime changed" (`SystemTaskNotificationSegment.vue:92,108`). Its body is the notice text (`:130-136`), plus the agent's hand-over preface behind "full message". The person is not told from what to what, why, who chose, or the router's reason.
- The `cause` reaches only the run's launch source (`run-history/domain/runtime-selection-rule.ts:154-159`, shown in run Settings), and the switch record has no screen. Contract § 5 rule 5 ("whatever was applied … is visible … the chat notice") is therefore not met for this path.

### Data contract

| Item | Shape | Writer | Reader |
| --- | --- | --- | --- |
| Notice metadata `runtime_switch` on the usage-limit continue notice | `{from: {runtimeKind, llmModelIdentifier}, to: {runtimeKind, llmModelIdentifier, llmConfig}, resetAt: string \| null, chosenBy: "model_router" \| "agent_history" \| "node_fallback", reason: string \| null}` | the usage-limit listener's `action()` (the facts it already holds) | the notice's stream frame and its history replay → the web segment |
| `SystemTaskNotificationSegment.runtimeSwitch?` | the same shape; absent on every other notice and on older history | the web's segment builders (live and replay) | `SystemTaskNotificationSegment.vue` |

The metadata travels with the notice wherever the notice already goes: its raw trace record, its live frame and its replay. The implementation traces each hop and adds the field where metadata is dropped today. No new store and no new event kind.

### What the person sees

The notice keeps its label "Agent runtime changed". When `runtimeSwitch` is present, its body is one line for the person (en and zh-CN):

- "Switched from **Codex · GPT-5.5** to **Claude · Sonnet 5 · thinking high**. Codex's usage limit resets Mon 09:00 (local time). Chosen by the Model Router: <reason>."
- With history: "… Chosen from this agent's history." With the node fallback: "… Chosen from this node's usable models." / "从此节点可用的模型中选择。" (SR-023: `node_fallback` is the node's most used usable launch or, without one, the first usable launch (`fallback-chooser.ts:78-88`), and the notice's `reason` is null for both, so the line must be true of both)
- `resetAt` null: "Codex's usage limit was reached."

The agent's text (the continue text and hand-over preface) stays behind "full message", as today. The same row appears on desktop and phone and in history.

### Scope and records

- Only the automatic switch at a usage limit (auto-approve on). A person's own switch from the card already shows what they picked and keeps its "Continued after an error" notice.
- The application panel maps this notice to `MODEL_CHANGED` with text (`application-agent-conversation-mapper.ts:104`). Structured switch facts in the SDK join FU-002 (deferred, no SDK release).
- Contract § 5 rule 5 names the chat notice's content.

### Files

| File | Change |
| --- | --- |
| `run-events/listeners/usage-limit-listener.ts` | the notice metadata `runtime_switch` |
| the notice's trace, stream-frame and replay mapping (server and web; traced by implementation) | carry `runtime_switch` |
| `autobyteus-web/types/segments.ts` | `runtimeSwitch?` |
| `autobyteus-web/components/conversation/segments/SystemTaskNotificationSegment.vue`, localization en + zh-CN | the person's line |
| tests | listener writes the metadata; segment renders each `chosenBy`, null reset, absent metadata (older history); replay keeps it |

### Validation

| Case | Walk | Served? |
| --- | --- | --- |
| V33 Codex weekly limit, router on, auto-approve on | switched → "Agent runtime changed: Switched from Codex · GPT-5.5 to Claude · Sonnet 5 · thinking high. Codex's usage limit resets Mon 09:00. Chosen by the Model Router: strong at code review." | Yes |
| V34 the router silent, history used | "… Chosen from this agent's history." | Yes |
| V35 reload or phone | the replayed notice shows the same line | Yes |
| V36 history from before 771 | no metadata → the notice as today | Yes |

## SR-022 — ARCH-REV-012 AR-027 (the path of the switch facts, drawn)

§ SR-022 replaces § SR-021's data contract rows and its Files table. What the person sees, the scope and V33…V36 stand.

### The carrier: the notice tag gains opaque `details` (autobyteus-ts stays generic)

- `autobyteus-ts/src/agent/message/present-as-notice-metadata.ts`:
  - `PresentAsNotice = {senderId, details?: Readonly<Record<string, unknown>>}`;
  - `presentAsNoticeMetadata({senderId, details?})` writes `present_as_notice: {sender_id, details?}`;
  - `readPresentAsNotice` returns `{senderId, details: <the object> | null}` (a non-object is null).
  - The tag still knows nothing of what a notice is about.
- Only the usage-limit listener writes `details = {kind: "runtime_switch", from: {runtimeKind, llmModelIdentifier}, to: {runtimeKind, llmModelIdentifier, llmConfig}, resetAt, chosenBy, reason}`.
- Only the web segment reads it, keyed by `kind`. Every hop in between copies `details` as an opaque JSON object, exactly as it copies `preface` today: the same files and the same lines.

### Spine, in call order

1. **Writer:** `usage-limit-listener.ts:166-176` `action()` → `presentAsNoticeMetadata({senderId: USAGE_LIMIT_NOTICE_SENDER_ID, details})`.
2. **Live:**
   - `agent-execution/input/agent-run-input-rows.ts:52-53` passes `details: presented.details` to `notice(...)`.
   - `agent-run-input-row-payloads.ts` adds `detailsOf(details)` (like `prefaceOf`, `:21-22`) to the `SYSTEM_TASK_NOTIFICATION` run-event payload.
   - Then to the frame: `agent-collaboration/execution/events/agent-presentation-event.ts:142` and `agent-presentation-message-projector.ts:81` carry `details`.
3. **Native history (AutoByteus runtime):**
   - `autobyteus-ts/src/agent/input-processor/memory-ingest-input-processor.ts:70-74` calls `appendRawTrace({…, details: presentAsNotice.details})`.
   - `memory-manager.ts`, `memory/raw-trace-ingestion.ts` and `memory/models/raw-trace-item.ts` (`:39,77,109-113,147-150`, beside `preface`) store and serialize `details` on a `system_task_notification` trace.
4. **History for other runtimes (Codex, Claude):**
   - the run event's payload `details` → `agent-memory/services/runtime-memory-event-accumulator.ts:316-322` (beside `preface`) → `agent-memory/store/external-runtime-memory-writer.ts:79-83` → the same raw-trace field;
   - `agent-memory/domain/memory-recording-models.ts`: the field.
5. **Replay:**
   - `agent-memory/services/raw-trace-record-normalizer.ts:82-83` reads `details` on `system_task_notification` (a non-object is dropped);
   - `agent-memory/domain/models.ts`: the field;
   - `run-history/projection/transformers/raw-trace-to-historical-replay-events.ts:251-263` and `historical-replay-event-types.ts` carry it;
   - `run-history/projection/history-run-events.ts:88` emits it as `detailsOf(item.details)` in the same run-event payload as live. Replay then takes the same frame path as step 2, so live and replay cannot diverge.
6. **Web:**
   - `services/agentStreaming/protocol/messageTypes.ts:252-281`: the notice payload gains `details?`;
   - `handlers/systemTaskNotificationHandler.ts:32` and `handlers/teamHandler.ts:34-55` (Team members, beside `preface`) copy it;
   - `types/segments.ts`: `details?: Record<string, unknown>`;
   - `components/conversation/segments/SystemTaskNotificationSegment.vue` reads `details.kind === "runtime_switch"`, checks the shape, and renders the line. Any other or malformed `details` renders the notice as today.

Readers that only test the tag (`post-as-notice.ts:12`, `collaboration-agent-presentation-event-adapter.ts:60`, `live-agent-org-container.ts:175`) are unchanged. The application mapper (`application-agent-conversation-mapper.ts:104`) ignores `details` (FU-002).

### Persisted-data transition

- The raw trace, written by autobyteus-ts (native) and by the server's external writer (other runtimes), gains an optional `details` JSON object on `system_task_notification` traces. It is written only on the usage-limit switch notice.
- Older traces have none, and the notice shows as today (V36).
- A `details` that is not an object is dropped on read, and the notice shows as today.
- No migration and no rebuild. Old readers ignore the unknown key, so going back to an older build is safe.

### Files (replaces § SR-021's)

| Package | File | Change |
| --- | --- | --- |
| autobyteus-ts | `agent/message/present-as-notice-metadata.ts` | `details?` in the tag |
| autobyteus-ts | `agent/input-processor/memory-ingest-input-processor.ts`, `memory/memory-manager.ts`, `memory/raw-trace-ingestion.ts`, `memory/models/raw-trace-item.ts` | carry and store `details` |
| server | `run-events/listeners/usage-limit-listener.ts` | writes `details` |
| server | `agent-execution/input/agent-run-input-rows.ts`, `agent-run-input-row-payloads.ts` | live payload |
| server | `agent-collaboration/execution/events/agent-presentation-event.ts`, `agent-presentation-message-projector.ts` | frame |
| server | `agent-memory/services/runtime-memory-event-accumulator.ts`, `agent-memory/store/external-runtime-memory-writer.ts`, `agent-memory/domain/memory-recording-models.ts` | external history |
| server | `agent-memory/services/raw-trace-record-normalizer.ts`, `agent-memory/domain/models.ts`, `run-history/projection/transformers/raw-trace-to-historical-replay-events.ts`, `run-history/projection/historical-replay-event-types.ts`, `run-history/projection/history-run-events.ts` | replay |
| web | `services/agentStreaming/protocol/messageTypes.ts`, `handlers/systemTaskNotificationHandler.ts`, `handlers/teamHandler.ts`, `types/segments.ts`, `components/conversation/segments/SystemTaskNotificationSegment.vue`, localization en + zh-CN | show the line |
| tests | tag round trip; native trace round trip (autobyteus-ts); external writer and normalizer; replay = live payload; segment per `chosenBy`, null reset, absent or malformed `details` | |

### Walks

| Case | Walk | Served? |
| --- | --- | --- |
| V33-native: an AutoByteus-runtime run switches automatically | listener → tag `details` → live: `inputRowEvents` → payload → frame → handler → segment line; history: memory-ingest → `appendRawTrace(details)` | Yes |
| V33-codex: a Codex run switches to Claude automatically | listener → tag → live as above; history: run event payload → accumulator → external writer → raw trace `details` | Yes |
| V35-native / V35-codex: reload, or open on the phone | normalizer → replay transformer → `history-run-events` → the same payload → the same frame → the same line | Yes |
| V36: a trace from before 771 | no `details` → the notice as today | Yes |

## SR-023 — wording of the node-fallback line (implementation question, 2026-12-15)

`nodeFallbackPick` (`fallback-chooser.ts:78-88`) gives `chosenBy: "node_fallback"` both for the node's most used usable launch and, when there is none, for the first usable launch. The notice's `details.reason` is null for both. The line "Chosen from the launch most used on this node" could therefore be untrue. The line is now "Chosen from this node's usable models." (zh-CN "从此节点可用的模型中选择。"), which is true of both. The data contract is unchanged. Contract § 5 rule 5 says "this node's fallback" instead of "the node's most used".

## SR-024 — CRR-011 F-771-04 (DEC-026: the router records, then says what it recorded)

- **The problem:** the router's instruction contradicted itself. Journal learning said "ask before recording", while the rest said "record the lessons you learn" and "when they teach you something, record it and say what you recorded". In live runs A and D the router wrote first.
- **The decision (DEC-026):** the founder never asked for a consent step; I added it. It is removed, so one rule holds everywhere: **the router records what holds and tells the user what it recorded; the user can ask it to change or remove anything.** Nothing is lost if a lesson is wrong: the file is small, readable, and the router edits it on request.
- **No code gate.** The knowledge is the router's own (DEC-011, DEC-024: no code reads or names the file), and the founder's direction is that agent judgment lives in its instructions.
- **V32 acceptance is instruction-based** and is stated so in the evidence:
  - over 3 guarded live runs with synthesized journals, each run calls `search_memory`, writes `model-routing-knowledge.md` in its semantic memory, and tells the user what it recorded;
  - in a following runtime request, the router reads the file before answering (its tool calls show the read).
  - A run that misses one of these is an instruction defect: the wording is tuned and the 3 runs are repeated. A code gate is not added.
- Implementation's CR-010 ("consent takes precedence") is replaced by this: remove the asking step from agent.md, and keep "say what you recorded".

## SR-025 — DEC-027 (the router learns by itself) and DEC-028 (no time limit on a proposal)

The founder, 2026-12-15:
- "the agent is able to use the search memory, able to just read files, why don't you let the agent learn by itself";
- "remove those hardcoded logic in the platform … it's just in the agent's instruction, maybe you provide where it learns, where it reads";
- "we don't limit the proposal time … initially it's going to take a bit long but later after it has the knowledge then it's fast".

This replaces the platform-gathered history in the request, the 40 s budget, the 35 s due time and the card's 40 s window, everywhere in this ticket (§ Data Contract, DS-A/DS-B, SR-016's "inside the 40 s budget", SR-018 step 3, V-walks that name 40 s). The contract (§ 4, § 5 card, § 6) is updated.

### A. The request carries only what the router cannot find itself (DEC-027)

- `model-routing/services/runtime-request-text.ts` drops the per-agent past ("Its launches in the last 30 days", "Its earlier switches") and any time wording. It keeps:
  - the request ID;
  - per agent: name, role, description, why (no usable default, or a usage limit with its reset time) and a runtime it must stay on;
  - covered Team members;
  - the Task;
  - "Usable now" with settings and allowed values (the answer is checked against them);
  - its first line: "First read your saved routing knowledge as instructed."
- `model-routing/services/model-router.ts:109-110,186-195`: the request's `history` and `switchRecords` dependencies and their reads are removed, with their wiring in the composition.
- Unchanged:
  - switch records and proposals are still written (contract § 7), for the person and for the router's own learning;
  - the history strategy (`FallbackChooser.fallbackLaunch`, Model Routing off, or the router failed) still reads launch history: that is the platform's own pick, not the router's input.

### B. The router's instruction says where and how it learns (`built-in-agents/templates/model-router/agent.md`)

Per runtime request:
1. If `model-routing-knowledge.md` (in your semantic memory folder) is not already in this conversation (a new run, after the conversation was compacted, or someone else changed it), read it first; otherwise use what you already know from it. (The founder, 2026-12-15: the router is long-lived, so after the first requests the knowledge is in its context and later answers are fast. CRR-014's miss was a fresh run, which this step still covers: nothing in context means read.)
2. If it is missing, or does not cover this agent or this kind of work, learn first:
   - search this node's work journals with `search_memory` (the agent's name, its kind of work, "runtime switch", "usage limit", a runtime or model name) and read the journal lines it points to. Look for which runtimes and models the agent and similar agents used, how that went, the switches and why, and what the person chose instead of a proposal;
   - when needed, `list_available_agent_runtimes` for what this node can run, and the web for what a model is good at.
3. Record what holds in `model-routing-knowledge.md`, short and merged with what is there.
4. Choose from "Usable now" and answer with `propose_runtime_and_model`.

There is no time limit: take the time learning needs the first times, then answer from the knowledge. In its conversation with the user it answers plainly, studies the journals when asked, records what the user teaches, and says what it recorded (DEC-026). The tools are unchanged (SR-019, SR-020).

### C. No time limit (DEC-028)

| Where | Today (771 branch) | Now |
| --- | --- | --- |
| `model-router.ts:29` `ROUTING_BUDGET_MS` (start budget, request deadline, "no valid answer within 40 seconds") | 40 s | removed. A request ends with a valid answer, or fails when the router's run errors or stops, Model Routing is turned off, or the router is replaced. The runtime report read (`readFacts`) keeps a read bound of its own (40 s; it is not the proposal) |
| `switch-proposals.ts:10-11` `ROUTER_DUE_AFTER_FAILURE_MS`, `CARD_ASKS_FOR_MS` | 35 s / 40 s | removed. The asking state is stored, not timed: `propose` appends an `asking` line when the request is queued and the `ready` line on the answer or failure. `proposalFor` is `asking` while the latest line is `asking`. At startup, an `asking` line left by a stopped server becomes `ready` with the history pick and `routerFailure` "the server restarted" (nothing is held in memory) |
| `run-events-composition.ts:137` (auto-approve on) | due at failure + 35 s | no deadline: the run switches when the router answers. On failure: the history pick, as today |
| The queue (`RoutingRequestQueue`) | each request carries its deadline | a request waits its turn without a deadline. A usage-limit request whose turn is no longer open when its turn comes (the person continued or switched) is dropped, not sent |
| Start on this node (resolver step 3) | 40 s budget | the delegating agent's `delegate_task` waits for the router. Bounded only by the tool call's own limit: Codex `AGENT_TOOLS_TOOL_CALL_TIMEOUT_SEC` = 3600 s (`codex-agent-tools-mcp-materializer.ts:18`); implementation records the Claude and native bounds |
| Start on another node (`peer-client.ts:72` `PEER_START_REQUEST_TIMEOUT_MS`) | 50 s | the start request's bound becomes the same as the tool call's (3600 s), so B's router (auto-approve on there) or B's proposal (DEC-019) can take its time |
| App picker read (`settledProposalFor`, SR-018 step 3, DEC-022) | waits ≤ the card's 40 s | waits up to 60 s for `ready`, then answers the interim history pick (an app cannot refresh without FU-002). Residual risk recorded |
| The card | "Asking the Model Router…" ≤ 40 s, then "didn't answer" | "Asking the Model Router…" until the answer, or "The Model Router failed: <why>". The person can act at any moment |

### Files

| File | Change |
| --- | --- |
| `model-routing/services/runtime-request-text.ts` | A |
| `model-routing/services/model-router.ts` | A; C (budget removed, end conditions) |
| `model-routing/services/routing-request-queue.ts` (or where the queue lives) | C (no deadline; drop a closed usage-limit request) |
| `model-routing/services/switch-proposals.ts`, `model-routing/stores/proposal-log.ts` | C (stored `asking`, startup repair, settled read 60 s) |
| `compositions/run-events-composition.ts`, `run-events/listeners/usage-limit-listener.ts` | C (no due time) |
| `remote-collaboration/channel/peer-client.ts` | C (start bound = tool-call bound) |
| `built-in-agents/templates/model-router/agent.md` | B |
| web: `TurnFailureSwitchPicker.vue`, `segments/TurnFailureSegment.vue`, localization en + zh-CN | the card: no countdown; "failed: <why>" |
| tests | request text without the past; no deadline anywhere; stored asking and startup repair; queue drop; card states; synthesized data only |

### Validation

| Case | Walk | Served? |
| --- | --- | --- |
| V37 fresh node, empty knowledge, a usage limit with auto-approve off | the card "Asking…" (history preselected) → the router reads (no file), searches the journals, records, answers after 2 minutes → the card shows its proposal and reason | Yes |
| V38 the next usage limit for the same kind of agent | the router reads its file and answers quickly | Yes |
| V39 the router's run errors while asking | "The Model Router failed: <why>", history stays preselected; auto-approve on → history switch | Yes |
| V40 the server restarts while asking | at startup → `ready` with the history pick and "the server restarted" | Yes |
| V41 the person switched before the router's turn came | the queued request is dropped | Yes |
| V42 a same-node delegation without a default, router on, auto-approve on | `delegate_task` waits until the router answers, then starts | Yes |
| V43 a delegation to another node whose router decides slowly | A's start request waits (bound 3600 s) → started | Yes |
| V44 the request text | no launches, no switches, no time wording; "First read your saved routing knowledge as instructed." | Yes |

## SR-026 — ARCH-REV-014 AR-029, AR-030 (a start's routing ends under its caller's bound)

**Choice: (a).** A start's routing is tied to its caller and ends, with nothing started, under the caller's bound. After that end the existing layers apply: on this node the delegating run's launch (rule 4); on another node the `needsLaunch` card with the history pick (W15). Proposals at a usage limit stay unbounded, so DEC-028 holds where nobody waits on a tool call. (b), a held start on the same node, would change the agent's `delegate_task` result and is not needed: the caller bounds are about an hour, so the founder's "no time limit" holds in practice.

### One owner of the caller bound

- New: `agent-execution/backends/agent-tools-call-bound.ts`, `agentToolsCallBoundOf(runtimeKind): number`. It is the one table of how long a delegating run's `delegate_task` call may take before its runtime's client gives up:
  - `codex`: `AGENT_TOOLS_TOOL_CALL_TIMEOUT_SEC` × 1000 = 3 600 000 (`codex-agent-tools-mcp-materializer.ts:18,44`);
  - `claude`: `CLAUDE_AGENT_TOOLS_TOOL_CALL_TIMEOUT_MS` = 3 600 000 (`claude-agent-tools-mcp-materializer.ts:13,33`);
  - `autobyteus` (in-process tools, no client timeout): 3 600 000, the same for uniformity;
  - every other runtime (ACP family, Antigravity, DeepSeek harness, Grok): the platform sets the agent-tools tool timeout to 3600 s where the runtime offers a setting, as for Codex and Claude, and the table says 3 600 000. Where a runtime offers none, the table holds that runtime's documented client default, and implementation records the source line. Unknown: 50 000 (today's `PEER_START_REQUEST_TIMEOUT_MS`, the old safe assumption).
  - Both materializers read their value from this table, so the bound and the table cannot drift.
- `START_MARGIN_MS = 120 000`. It covers the start itself after routing and the transport.

### Same node (V42)

`CollaboratorLaunchResolver.resolve` receives `routingEndsAt = now + agentToolsCallBoundOf(delegatingRun.runtimeKind) − START_MARGIN_MS`. `openDelegation(endsAt)` passes it to `route`. When it passes with no answer:
- the request settles as failed ("no answer before the delegating agent's tool call would end");
- the late answer, if any, is discarded;
- the resolver goes on to step 4 (the delegating run's launch, with the router's failure as a note).

So the copy starts once, inside the tool call, and the agent is told which launch it got.

### Another node (V43)

- A's start request gains an optional `answerWithinMs` = `agentToolsCallBoundOf(delegatingRun.runtimeKind) − START_MARGIN_MS`. A's HTTP bound for that request is `answerWithinMs`, which replaces the fixed `PEER_START_REQUEST_TIMEOUT_MS` for this request.
- B's resolver routes until `now + answerWithinMs − START_MARGIN_MS`. When that passes, B refuses with `needsLaunch` (the history pick, `routerFailure` "no answer in time") under auto-approve on, or with `AGENT_NEEDS_LAUNCH` (DEC-019) with the history suggestion. A holds the pending start, and the card follows.
- Nesting: B's routing < B's answer < A's HTTP bound < the agent's tool call. B never starts after A gave up.
- An older peer without the field routes as it does today (≤ 40 s) under A's bound.
- Peer contract: `StartDelegatedRunRequest.answerWithinMs?` (`remote-requests.ts`).

### AR-030

A queued usage-limit request dropped because its turn closed settles as failed (`routerFailure`: "the turn was continued before the router's turn"). `propose` then writes its `ready` line, so nothing stays `asking`.

### Residual risk (accepted under DEC-028)

One router turn that never ends holds the one-at-a-time queue. It ends when the person stops the router's run, turns Model Routing off or replaces the router; each of these fails every waiting request (`send`'s `lifecycleObserver`, `model-router.ts:286-294`). Starts are not held beyond their bound (above). Code review checks that stopping the run fails the waiting requests.

### Files (add to § SR-025's)

| File | Change |
| --- | --- |
| `agent-execution/backends/agent-tools-call-bound.ts` (new) | the table |
| `codex-agent-tools-mcp-materializer.ts`, `claude-agent-tools-mcp-materializer.ts`, the other runtimes' agent-tools configuration where a setting exists | read and set the bound |
| `agent-collaboration/collaborators/collaborator-launch-resolver.ts`, `model-routing/services/model-router.ts` (`openDelegation(endsAt)`) | `routingEndsAt` |
| `remote-collaboration/domain/remote-requests.ts`, `remote-collaboration/channel/peer-client.ts`, the remote delegation and the receiver | `answerWithinMs`, nesting |
| `model-routing/services/switch-proposals.ts` / the queue | AR-030 |

### Walks past the bound

| Case | Walk | Served? |
| --- | --- | --- |
| V42b Codex delegator, same node, the router still learning after 58 min | `routingEndsAt` passes → the request fails, the late answer is discarded → the delegating run's launch with the note "the Model Router did not answer before the tool call would end" → started once; the agent is told | Yes |
| V43b a delegation to another node, B's router still busy | B's routing ends at `answerWithinMs − 2 min` → `needsLaunch` with the history pick → A: pending start, the card → the person starts it. B never started a copy | Yes |
| V45 a usage-limit request dropped (the person continued) | settles failed → `ready` line; nothing stays asking | Yes |

## SR-027 — DEC-029 (the founder: a 3-minute limit) replaces SR-025 C and SR-026

The founder told the architecture reviewer, 2026-12-15: "Let's make the router still have time limit like 3 minutes." DEC-028 (no limit) is replaced by DEC-029: **every router request (start and usage limit) has 3 minutes.** SR-025 A and B (the router learns by itself) stand. SR-025 C (no limit) and all of SR-026 (the caller-bound table, `answerWithinMs`) are withdrawn. The 771 design returns to the timed shape it had before SR-025, with the new values.

### Values (one owner each, as before SR-025)

| Constant | Was | Now |
| --- | --- | --- |
| `model-router.ts:29` `ROUTING_BUDGET_MS` | 40 000 | **180 000** |
| `switch-proposals.ts:10` `ROUTER_DUE_AFTER_FAILURE_MS` | 35 000 | **175 000** |
| `switch-proposals.ts:11` `CARD_ASKS_FOR_MS` | 40 000 | **180 000** |
| `peer-client.ts:72` `PEER_START_REQUEST_TIMEOUT_MS` | 50 000 | **200 000** (its comment updated: routing 180 s plus the start, under the tool-call bounds) |

### Decisions

- **The usage-limit clock:** it counts from the failure's time, as the 35/40 s clocks did (one clock per failure, AR-002). The router's answer is due at failure + 175 s; the card asks until failure + 180 s. A request that waited in the queue gets what is left of its window.
- **Start nesting** (AR-029, through option (a)): B's routing (180 s) < A's peer start bound (200 s) < the tool-call bound (Codex 3600 s, `codex-agent-tools-mcp-materializer.ts:18`; Claude 3600 s, `claude-agent-tools-mcp-materializer.ts:13`; the AutoByteus runtime runs tools in process, with no client bound). The same-node budget (180 s) ends inside the tool call. So no copy starts after its caller gave up.
- **After the time:** the layers apply as before. On this node: the delegating run's launch (rule 4). On another node: the `needsLaunch` card with the history pick (W15). At a usage limit: the history pick, with "The Model Router didn't answer" on the card; under auto-approve on, the history switch.
- **The asking state:** timed again (`failure.ts + CARD_ASKS_FOR_MS`), with nothing stored and nothing held in memory, as before SR-025. SR-025's stored `asking` line and its startup repair are withdrawn.
- **The queue:** requests carry their deadline again. The drop of a usage-limit request whose turn closed (SR-025) stays. With no stored `asking` line, AR-030 needs no write: the card is gone with the closed turn, and `proposalFor` answers the history pick after the window.
- **The app picker read** (DEC-022): it waits for the settled answer again, bounded by the card's window (at most 3 minutes after the failure). SR-025's 60 s interim is withdrawn. The picker shows "loading" meanwhile (FU-002 residual).
- **The card:** "Asking the Model Router…" until the answer, the window's end ("didn't answer") or an earlier failure ("failed: <why>").
- **The router's instruction** (SR-025 B) gains: "You have about 3 minutes per request. When your knowledge is missing, learn what you can in that time and answer in time; continue studying after you answered, and record what holds." The first learning pass thus never costs a proposal.

### Files

The same files as SR-025, with C replaced by the values above. SR-026's new files are not created. Removed from scope: `agent-tools-call-bound.ts`, `answerWithinMs`, the stored asking line, the startup repair.

### Walks

| Case | Walk | Served? |
| --- | --- | --- |
| V37' fresh node, empty knowledge, usage limit, auto-approve off | the card "Asking…" → the router studies briefly, answers within 3 min (e.g. at 2 min) → proposal and reason; it goes on studying after answering | Yes |
| V39' the router does not answer in 3 min | the card "didn't answer", history preselected; auto-approve on → history switch | Yes |
| V42' same-node delegation, router busy past 180 s | the budget ends → the delegating run's launch with the note → started once, inside the tool call | Yes |
| V43' delegation to another node, B's router slow | B's routing ends at 180 s → `needsLaunch` with the history pick at < 200 s → A: pending, card | Yes |
| V45' a usage-limit request dropped (turn closed) | not sent; nothing stored | Yes |

## SR-028 — DEC-030 (a longer, configurable time limit) and ARCH-REV-016 AR-031, AR-033

The founder told the architecture reviewer, 2026-12-15: "Just make it longer because [it] needs time to learn, and make the time able to be configured." DEC-030 replaces DEC-029's fixed 180 s. SR-027's structure stands: the timed asking state, the usage-limit clock from the failure, the layers after the time, and the queue drop. Only the values and the start nesting change, as below.

### The setting (DEC-030; values decided by the Solution Designer within the founder's direction)

| Item | Value |
| --- | --- |
| Key | `AUTOBYTEUS_MODEL_ROUTING_TIME_LIMIT_MINUTES` (beside `…_ENABLED` and `…_AUTO_APPROVE`, `model-routing/model-routing-settings.ts`) |
| Where the person sets it | Settings → Model Routing, "Time the Model Router may take (minutes)", a whole number, shown only while the router is configured (like auto-approve) |
| Default | **10 minutes** |
| Range | **1–30 minutes**. Out of range or unreadable counts as the default, with one warning (DESIGN.md rule 7). The UI allows only the range |
| Covers | every router request: starts (this node and another node) and usage limits |
| A change applies to | requests opened after the change. A request already asking keeps the limit it opened with (its window is already running, and the card already shows it) |
| Owner | `readModelRoutingMode()` returns `timeLimitMs` with `enabled` and `autoApprove` (one read per request, as today) |

### Usage limit

- The router's answer is due at failure + (limit − 5 s), and the card asks until failure + limit.
- `ROUTER_DUE_AFTER_FAILURE_MS` and `CARD_ASKS_FOR_MS` become functions of the limit read when the proposal is opened. `proposalFor` uses that stored limit: the proposal record keeps `askUntil` (epoch ms), written by `propose` when it opens. So a later change of the setting does not move an open card's window. Nothing is held in memory.

### A start: one derivation, with a floor (AR-031, the AR-032 lesson: the margin is subtracted once per hop)

The delegating run's runtime determines the most its `delegate_task` call can wait:

`callBoundOf(runtimeKind)`:
- `codex` 3600 s (`codex-agent-tools-mcp-materializer.ts:18`);
- `claude` 3600 s (`claude-agent-tools-mcp-materializer.ts:13`);
- the runtime whose agent tools run in the server's process (`autobyteus`): 3600 s, for uniformity. (`deepseek_harness` and `grok` use HTTP MCP with no client timeout set (`deepseek-harness-session-profile.ts:37-41`, `grok-build-session-profile.ts:42-49`), so they are in the 60 s class below, confirmed by implementation);
- any runtime whose client bound the platform does not set (ACP family, Antigravity, unknown): **60 s**, the tool-call bound today's peer start bound was built under (`peer-client.ts:69-70`: 40 s routing < 50 s < 60 s).

It lives in `agent-execution/backends/agent-tools-call-bound.ts`; the two materializers read their values from it.

Margins, each subtracted once: `TRANSPORT_MS = 10 s` (A→B and back), `START_MS = 10 s` (starting the copy after routing). Floor: `MIN_ROUTING_MS = 10 s`.

| Where | The routing deadline (from the delegation's opening) |
| --- | --- |
| This node | `min(limit, callBoundOf(delegator) − START_MS)`; below the floor: no routing, the layers apply (rule 4) |
| A → B | A sends `answerWithinMs = callBoundOf(delegator) − 2 × TRANSPORT_MS`; A's HTTP bound for that request is `answerWithinMs + TRANSPORT_MS` = `callBoundOf(delegator) − TRANSPORT_MS`, so A's failure path keeps a margin inside the tool call (ARCH-REV-017 suggestion, adopted) |
| On B | `min(B's own limit, answerWithinMs − START_MS)`; below the floor: no routing → `needsLaunch` with the history pick (the card on A) |
| An older B (no field) | routes ≤ 40 s as today; A's HTTP bound is ≥ 50 s for every delegator, so 40 s + start < 50 s still nests, as before 771 |

Worked examples:
- A Codex delegator, B's limit 10 min: B routes ≤ 600 s; A waits ≤ 3600 s.
- An ACP delegator: A waits ≤ 50 s (today's value); `answerWithinMs` 40 s; B routes ≤ 30 s.
- A Codex delegator on this node, limit 30 min: routing ≤ 1800 s, under 3600 − 10.

The setting's maximum (30 min) stays under the smallest platform-set bound (3600 s) minus the start, as AR-031 requires. Runtimes with a 50 s bound are capped by the derivation, not by the setting.

### AR-033: the router does not study after answering

The instruction line "continue studying after you answered" is dropped, because it would hold the one-at-a-time queue while the next request's window is running. The router learns within a request's time (10 minutes by default, enough for a first pass), and when the user asks in its conversation. agent.md: "You have the time limit the platform states in each request; learn what you need within it and answer in time." The request text states the limit: "Answer within N minutes."

### Files (beyond SR-027)

| File | Change |
| --- | --- |
| `model-routing/model-routing-settings.ts` | the key, `timeLimitMs` in the mode |
| `model-routing/services/model-router.ts`, `routing-request-queue` | the limit per request; the start deadline as above |
| `model-routing/services/switch-proposals.ts`, `stores/proposal-log.ts` | `askUntil` stored at open |
| `model-routing/services/runtime-request-text.ts` | "Answer within N minutes." |
| `agent-execution/backends/agent-tools-call-bound.ts` (new), the two materializers | `callBoundOf` |
| `agent-collaboration/collaborators/collaborator-launch-resolver.ts`, `remote-collaboration/domain/remote-requests.ts` (`answerWithinMs?`), `peer-client.ts`, the remote delegation, the receiver | the derivation and floor |
| GraphQL model-routing settings, web `ModelRoutingSetup.vue`, store, i18n en + zh-CN | the minutes field |
| `built-in-agents/templates/model-router/agent.md` | AR-033 wording |
| tests | defaults and range; open card keeps its window after a change; each derivation row and the floor; older peer; two close requests |

### Walks

| Case | Walk | Served? |
| --- | --- | --- |
| V37'' two close usage-limit failures (a Team, same limit), fresh router, limit 10 min | request 1 is sent; the router studies and answers at 6 min. Request 2 waited in the queue; its window (from its failure) has 4 min left → it is sent and answered from the knowledge just written, fast | Yes |
| V37''' the same with a 3 min limit | request 2's window ends while request 1 studies → history pick with "didn't answer"; nothing is held. The person can raise the limit | Yes (as specified) |
| V46 the setting changed from 10 to 20 while a card is asking | that card keeps its 10 min (`askUntil` stored); new requests get 20 | Yes |
| V47 an ACP delegator, same node | routing ≤ 50 s (`60 − 10`) → then rule 4 | Yes |
| V48 a Codex delegator to B, B's limit 30 min | B routes ≤ 1800 s; A's HTTP ≤ 3600 s; the tool call 3600 s | Yes |
| V49 unknown runtime to B | A 50 s; `answerWithinMs` 40 s; B ≤ 30 s; an older B routes 40 s + start < 50 s, as today | Yes |

- SR-028 note (implementation, confirmed): the request also drops "Task kinds used here so far" and its statistics read, under DEC-027 like the other history. agent.md keeps the short task-kind guidance; the router finds the kinds used before in its knowledge and the journals.

## SR-029 — CRR-016 caveats (the application picker's wait; restart while asking)

1. **The application picker (DEC-031, replaces DEC-022's bound).** With a 10–30 min window, waiting for the settled proposal blocks the whole app picker (`model-picker.ts` `loadPicker`) for minutes. `settledProposalFor` waits **at most 60 s** (from the read), then answers what `proposalFor` gives at that moment: the history pick while the router is still asking. The app may then show a different pick from the main card until it is reopened; FU-002 (live refresh in the SDK) closes this. A picker opened after the router answered gets the router's proposal at once, as before.
2. **Restart while asking.** SR-028 stores the opened line with `askUntil`, so after a server restart a card would say "Asking the Model Router…" until `askUntil` with nothing asking. At startup, `SwitchProposals` appends a result line for every opened proposal that has none: the history pick, with `routerFailure` "the server restarted before the Model Router answered". The card then shows "The Model Router didn't answer" with the history pick. This is the one startup step; nothing is held in memory.
3. The SR-028 row in the revision record is corrected to the 60 s class (50/40/30 s).

Files: `model-routing/services/switch-proposals.ts` (the 60 s settled cap; the startup repair), its composition (call the repair at startup, before the listener starts), tests (the cap returns the interim pick at 60 s; the repair writes one result per open line and none twice).

Walks:

| Case | Walk | Served? |
| --- | --- | --- |
| V50 an app picker opened 20 s after the failure, limit 10 min | waits 60 s → still asking → the history pick; the main card later shows the router's proposal | Yes (FU-002 residual) |
| V51 the server restarts while asking | at startup the result line is written → the card shows "didn't answer" with the history pick | Yes |

- SR-029 note (ARCH-REV-018 suggestion, adopted): the startup repair does not compute the history pick, because the node's runtimes may not be readable during startup. It writes the result line with `routerFailure` and **no `proposal` key**. `proposalFor` reads a stored result without a `proposal` key as "compute the history pick now", which is not the same as `proposal: null` (nothing usable). The startup repair reads nothing but the proposal log.

## SR-030 — DEC-032 (the platform gathers no facts for the router; it only states the need)

The founder, 2026-12-15: give the finding and learning to the agent. The platform has no hardcoded fact-finding; when the agent is ready, it calls the tool.

- **The runtime request** (`runtime-request-text.ts`) carries only the need, which only the platform knows:
  - the request ID;
  - per agent: name, role, description, why (no usable default, or a usage limit on runtime/model with its reset time), and a runtime it must stay on;
  - covered Team members;
  - the Task;
  - the time limit ("Answer within N minutes");
  - the lead line: "First read your saved routing knowledge as instructed."
- "Usable now" is **removed**. The router calls `list_available_agent_runtimes` itself. That report already gives each runtime's models with settings and allowed values, its usage limits, and each blocked model with `blocked.until` (`available-agent-runtimes-report.ts:9-52`, `available-agent-runtimes-service.ts:121-132`).
- **The answer's check stays.** It is validation, not fact-finding. `propose_runtime_and_model` refuses a launch that is not usable now (blocked, not signed in, unknown model, settings not allowed, an agent missing or not listed) and names the reason; the router corrects and calls again within its time. The checker keeps its own reading of the node (`usableRuntimesNow`), as today.
- **`model-router.ts`:** the request no longer embeds `usableRuntimesNow(...)` in the text. The facts read stays for the check only.
- **agent.md:** step 2 adds "Call `list_available_agent_runtimes` to see what this node can run now (models, settings, usage limits, blocked models and when they reset)". Then choose and call `propose_runtime_and_model`.
- **Contract § 6:** the request lists only the need. The router finds what can run with its tool.

Files: `runtime-request-text.ts`, `model-router.ts` (the request builder), `agent.md`, contract § 6, tests (request text without "Usable now"; a blocked-model choice is refused with its reason and corrected).

Walks:

| Case | Walk | Served? |
| --- | --- | --- |
| V52 usage limit on Codex | request: the agent, why (Codex limit until Mon 09:00), "Answer within 10 minutes" → the router reads its knowledge, calls `list_available_agent_runtimes` (Codex blocked until Mon), chooses Claude · Sonnet 5 → `propose_runtime_and_model` accepted | Yes |
| V53 the router proposes a blocked model | refused: "codex / gpt-5.5 is blocked until …" → it chooses another and calls again | Yes |


## SR-031 — ARCH-REV-019 AR-035 (the report the router reads shows what the node remembers as used up)

**The rule:** the runtime report (`list_available_agent_runtimes`, the page and the peer request alike) marks a model that the node's exhaustion memory holds as `blocked: {until, by: "usage limit reached on this node"}`. So the router sees as blocked exactly what `propose_runtime_and_model`'s check refuses for that reason.

**Where:**
- `AvailableAgentRuntimesServiceDependencies` gains an optional `exhaustion?: Readonly<{ isExhausted(runtimeKind: string, llmModelIdentifier: string): Readonly<{ until: string }> | null }>`.
  - The type is declared structurally in `available-agent-runtimes/`, with no import of `launch-preferences`. `launch-preferences → available-agent-runtimes` already exists (`launch-usability-check.ts`), so an import back would make a cycle.
- After `blockByLimits` (`available-agent-runtimes-service.ts:118-133`), a model that is not already blocked and for which `exhaustion.isExhausted` answers gets `blocked: {until, by: "usage limit reached on this node"}`. A model blocked by a provider reader keeps that block, because the reader is more specific.
- The composition (`compositions/agent-runtime-status-composition.ts:59`) passes `PROCESS_RUNTIME_EXHAUSTION` (`launch-preferences/launch-fallback-ports.ts:39`).
  - The edge compositions → launch-preferences exists already (`model-routing-composition.ts:14`, `run-events-composition.ts:27`). No new module edge and no cycle.
- The standalone application host's report (`conversation-switch-sources-composition.ts:47`) passes none, and there is no exhaustion memory on that host. Unchanged.
- Readers that already apply exhaustion themselves (`usableRuntimesNow`, `fallback-chooser.ts:49-57`; the launch usability check) see an already-blocked model and drop it, as they would. Applying it twice changes nothing.
- On another node, B's report carries B's memory, which is correct: B is the node that will run the agent.

**Visible:** Settings' runtime page shows such a model as "blocked until …, usage limit reached on this node". This is the same fact the card and the switch already use.

**Files:** `available-agent-runtimes/available-agent-runtimes-service.ts` (the dependency and the marking), `compositions/agent-runtime-status-composition.ts` (passes the port), tests (a model exhausted only in memory shows as blocked with its `until`; a reader block wins; no port means unchanged).

**Walk V52' (exhausted only in memory):**
1. Antigravity's reader reports no limit, but the node remembers `antigravity / gemini-3-pro` as exhausted until 18:00 (a usage-limit failure an hour ago).
2. The router calls `list_available_agent_runtimes`, which shows it blocked until 18:00, "usage limit reached on this node".
3. The router picks another model, and `propose_runtime_and_model` accepts it on the first call.

Served: yes.

## SR-032 — ARCH-REV-020 AR-036 (keep where a block comes from: `blocked` stays the reader's, `exhausted` is the memory's)

SR-031's port and composition stand. Its marking changes:
- **`blocked`** stays only a provider reader's limit (`blockByLimits`), unchanged.
- **New `exhausted?: {until: string}`** on an available model, written by the service through the same optional `exhaustion` port. It means "a usage limit was reached on this node (remembered from a failed turn)". It is set whenever the memory holds the model, whether or not a reader also blocks it.
- **Readers stay as they are, by stated decision:**
  - R-16 classification (`run-events-composition.ts:73-77`) reads `blocked` only. The platform's own memory never becomes its evidence of a usage limit.
  - The explicit-choice check (`runtime-choice-check.ts:66-68`) reads `blocked` only. An explicit `runtime_model` turns Model Routing off, and autobyteus-675 W5 keeps exhaustion off then.
  - `usableRuntimesNow` (`fallback-chooser.ts:49-57`) applies both, as today (reader `blocked` plus its own exhaustion read), and the proposal check uses it.
  - The web (Settings page, the card pickers) reads `blocked` only: no visible change. The new field is for the router.
- **For the router:** `list_available_agent_runtimes`'s text shows both, for example "gemini-3-pro: usage limit reached on this node, until 18:00" for `exhausted`, and "blocked by <limit> until …" for `blocked`. agent.md: "A model marked blocked or with a usage limit reached on this node is not usable now."
- **The report type:** `AvailableModel.exhausted?` (`available-agent-runtimes-report.ts`). The peer report carries it as is (B's memory), and older peers ignore it.

Files: `available-agent-runtimes-report.ts` (the field), `available-agent-runtimes-service.ts` (writes `exhausted`, not `blocked`), the tool's text formatter for `list_available_agent_runtimes`, agent.md, tests: `exhausted` without `blocked`, both together; R-16 not triggered by `exhausted`; an explicit choice of an `exhausted`-only model accepted.

| Case | Walk | Served? |
| --- | --- | --- |
| V52'' a model exhausted only in memory | the report has `exhausted: {until: 18:00}` and no `blocked` → the tool text says "usage limit reached on this node, until 18:00" → the router picks another → accepted at once | Yes |
| V54 R-16: a terminal error on that model after the person chose Continue on it | `isModelBlocked` reads `blocked` only → false → not classified as a usage limit by the memory (as before SR-031) | Yes |
| V55 a delegator's explicit `runtime_model` names that model | the explicit-choice check reads `blocked` only → accepted (Model Routing off for the delegation, 675 W5), as before | Yes |

## SR-033 — CRR-025 F-771-09 (recording is its own required step)

**Decision: keep learning instruction-only (DEC-027).**
- The code-level options are not taken, because they put the agent's work into platform code, against DEC-027, DEC-032 and the founder's rule (`semantic-global/founder-rule-agents-learn-by-themselves.md`). They were: refusing the proposal until a lesson is written; the platform writing the lesson; a separate record tool.
- The evidence points at the wording. Every step Sonnet 5.5 obeyed is its own step with a named action and "you must": the search, and the focused settings read. Recording was only a trailing clause of the search sentence, with no action named.
- This restates how the router is told to record. It does not change approved behaviour (DEC-026 and V32 already require recording before proposing), so no new approval is needed. The founder is informed.

**agent.md** (§ Runtime requests). Step 2 is split into two steps:
- **2. Learn.** If the file is missing, empty or has no lesson for a listed agent or this kind of work, you must call `search_memory` next and read the matching journal lines (the bullets as today).
- **3. Record.** After step 2, you must write `model-routing-knowledge.md` with your file tool before calling `list_available_agent_runtimes`:
  - create the file if it is missing; otherwise merge the new lessons and keep it short;
  - if the search found nothing useful, still write one line saying so (for example "No lessons yet for code review agents; journals searched 2026-12-15"), so the next request knows the search was done.
- The later steps are renumbered.

**Request text** (`runtime-request-text.ts:41-44`). The learning sentence is split the same way:
- "If the file is missing, empty or has no lesson for a listed agent or this kind of work, you must call search_memory next and read the matching journal lines."
- "Then you must write what you learned (or that nothing was found) to your saved knowledge with your file tool before calling list_available_agent_runtimes."

**Acceptance:** unchanged (`checkCold`: a lesson saved before the proposal). On Claude · Sonnet 5.5 (DEC-033), rerun UL-16 and UL-31 cold.

**If a qualifying Sonnet 5.5 run still misses after this:** it goes to the founder as a behaviour question. Either it is acceptable that a cold router sometimes proposes without saving (the routing is still right, and the next cold request searches again), or a stronger mechanism is needed. It is not another wording round.

## SR-034 — DEC-034 (the router's instruction: a small agent.md and two skills)

**Decided by the founder (2026-12-15), written by the Solution Designer in this ticket at his word** ("you can just write it by yourself … we don't have to do it in follow up do it in this ticket"). FU-003 is folded in here.

**Why.** Skills are divided by responsibility. The router has two jobs: answering a runtime request, and talking with the user on the Model Routing page to learn and keep its knowledge. A small `agent.md` says who it is and which skill to use when; each skill holds one job's procedure. The founder can keep improving the skills without platform code changing (DEC-027).

**Template** (`autobyteus-server-ts/src/built-in-agents/templates/model-router/`):

| File | Holds |
| --- | --- |
| `agent.md` | Who the router is; "Your two jobs" (a "Runtime request <id>" notice → skill `answer-runtime-request`, one turn, within the stated time, no questions, no study after answering; the user on the Model Routing page → skill `learn-routing-knowledge`); "What you know" (`model-routing-knowledge.md` in its semantic memory, read at run start, kept short, an old `knowledge.md` merged); its workspace and web limits |
| `skills/answer-runtime-request/SKILL.md` | The request procedure moved unchanged from SR-033's agent.md (steps 1–9: read knowledge, Learn, Record, full list with `blocked`/`exhausted`, the focused settings read, choose, preferences, answer fields, correct if refused). One addition from CRR-026: "Skip this step when you did not search in step 2." |
| `skills/learn-routing-knowledge/SKILL.md` | Learn from earlier work (`search_memory`, read the lines, what to look for, the runtimes tool or web); Record (merge, short, remove stale; inside a request, record before answering); With the user (record what they teach and say so, change or remove on request, a short summary after learning) |
| `agent-config.json` | `skillNames: ["answer-runtime-request", "learn-routing-knowledge"]`; `skillScope: "CONFIGURED"` (was `ALL_INSTALLED`: the router sees only its own two skills). `toolNames` unchanged |

**How the skills reach the router (no new code).**
- The bootstrapper mirrors the template's `skills/` folder into `<app data>/agents/autobyteus-model-router/skills/` at each start (`built-in-agent-bootstrapper.ts:135-147`), and `scripts/copy-build-assets.mjs` copies the templates into `dist`.
- The skill catalog's tier 2 (`definition_root`, the app data dir first) lists `agents/*/skills/*` (`skill-discovery.ts:59-70`), so both names resolve by catalog lookup (`configured-agent-skill-resolver.ts:59-78`).
- AutoByteus lists configured skills in the system prompt with their `SKILL.md` paths and tells the agent to read the skill before the work it governs (`append-configured-skills-catalog.ts`). Claude and Codex materialize configured skills into the run workspace (the existing bootstrappers).
- A known effect of the existing catalog: other agents with `ALL_INSTALLED` and the Skills page also see the two skills. Their descriptions name the Model Router, so they do not apply elsewhere.

**Request text** (`runtime-request-text.ts`). Adds "Use your answer-runtime-request skill." after the first sentence. The SR-033 "must" sentences stay as they are; trimming them is a later wording change once Sonnet 5.5 evidence on the skill path exists.

**Tests.**
- `tests/unit/model-routing/model-router-tools.test.ts`: checks `skillNames`, `skillScope`, each SKILL.md's frontmatter, the small agent.md, the request procedure in `answer-runtime-request` and the learning and user rules in `learn-routing-knowledge`.
- `usage-limit-switch-built-server.e2e.test.ts`: UL-03 checks that the router's prompt names `answer-runtime-request` and lists both skills; UL-23 checks that both installed SKILL.md files equal the template.

**Acceptance (DEC-033).** On Claude · Sonnet 5.5, rerun UL-16 and UL-31 cold, and UL-23 (V32): the router reads its skill, then learns, records and proposes as before.

**SR-034a (the founder, 2026-12-15).** Step 1 of `answer-runtime-request` drops "make this your first tool call" (CRR-027). It now reads: "Read `model-routing-knowledge.md` in your semantic memory folder with your file tool. If you already read it in this conversation and it has not changed, reuse what you read. If the file does not exist, go to step 2 and learn." The unit test checks this text and that "first tool call" is gone. API/E2E corrects `checkCold` (`usage-limit-switch-built-server.e2e.test.ts:1761`, which still asserts `calls[0]` is the knowledge read at `2e8720396e`) to accept any calls before the read, such as a skill load (DEC-035), and lands it with its evidence before the Sonnet 5.5 reruns count (CRR-028).
