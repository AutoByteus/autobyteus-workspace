# Implementation Handoff — router-pick-at-usage-limit (autobyteus-771)

Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/router-pick-at-usage-limit`, branch
`codex/router-pick-at-usage-limit`. Initially refreshed from `a3492e07f0` to `940936fd26`; merged
`origin/personal` at `9498dbb4fc` (includes autobyteus-844) in `3e086fe96e`. IR-006 source: `6ef24ec75f`. IR-007: `9be06f04c3..6aeaec33ad` (notice `cf5b095013`, copy `6aeaec33ad`).

## Upstream Artifact Package

All ticket files below are relative to this directory. Requirements and approved use cases: [requirements-doc.md](requirements-doc.md). Behaviour authority: [model-routing-contract.md](../../../docs/model-routing-contract.md). See [investigation-notes.md](investigation-notes.md), [solution-revision-record.md](solution-revision-record.md) through SR-034a (ARCH-REV-022 for DEC-034 after SR-033's instruction decision; ARCH-REV-021 pass for DEC-032, after ARCH-REV-018 for DEC-031), including DEC-022/023/024/025/026 and [design-spec.md](design-spec.md). Independent architecture review applied and passed: [design-review-report.md](design-review-report.md), [architecture-review-revision-record.md](architecture-review-revision-record.md) ARCH-REV-013 (SR-021/022; AR-027 resolved after ARCH-REV-012), building on ARCH-REV-010/011 and ARCH-REV-008. No separate UI package. [Code review](code-review-report.md) and [revision record](code-review-revision-record.md): CRR-013 passed IR-009 under DEC-026; CR-001–010 resolved. CRR-014 classified [API-REV-005](api-e2e-execution-coverage-report.md) F-771-05 as CR-011, a local instruction fix. No new architecture round for the instruction correction. DR N/A.

## Current Implementation Summary

[IR-019](implementation-revision-record.md), **Large / High**, 1a101029f7..2e8720396e. [CRR-027](code-review-revision-record.md) passed IR-018. [SR-034a](design-spec.md) addresses its wording caveat only (DEC-034, ARCH-REV-022 retained; no new finding, DR N/A). Committed the Solution Designer's two edits unchanged. Step 1 of answer-runtime-request directs the router to read its knowledge without requiring that read to precede loading the skill. Reuse, missing-file learning, record and propose rules are unchanged. No platform, API, data, tool or configuration change.

### IR-018 (prior)

[IR-018](implementation-revision-record.md), **Large / High**, fb78d01af3..e56006fa49. [CRR-026](code-review-revision-record.md) passed IR-017. Founder DEC-034, [SR-034](design-spec.md), [ARCH-REV-022](architecture-review-revision-record.md) pass, no new finding, DR N/A. [API-REV-011](api-e2e-execution-coverage-report.md) UL-16/31/23 evidence is on SR-033, not this new skill path.

- d5cf43c736 preserves all seven Solution Designer files as reviewed. The short built-in agent.md directs start and switch requests to answer-runtime-request, and learning with the user to learn-routing-knowledge. The request names its skill and keeps SR-033's ordered instructions. No tools or proposal logic changed. The config uses CONFIGURED with exactly those two skills. The existing build asset copy and startup mirror install them; configured names resolve through the existing catalog. Earlier AR-026/028/034/037 are already implemented (switch-proposals-binding, strict notice schema, asking line with askUntil, runtimes tool description).
- e56006fa49 adds unit coverage for installation and refresh, including stale, missing and extra files, and checks both notice paths name the skill. No platform access to router knowledge, change to run history or migration. As approved, the two names also appear to ALL_INSTALLED agents and on the Skills page. Both descriptions identify the Model Router.

### IR-017 (prior)

[IR-017](implementation-revision-record.md), **Large / High**, 5fba9907eb..aec677fac3. [CRR-024](code-review-revision-record.md) passed IR-016. [API-REV-010](api-e2e-execution-coverage-report.md) confirmed CR-014 live but found F-771-09. [CRR-025](code-review-report.md) reopened CR-012 High as Design Impact. Solution Designer decided [SR-033](design-spec.md#sr-033--crr-025-f-771-09-recording-is-its-own-required-step): instruction change only, unchanged acceptance. ARCH-REV-021 retained, no new architecture round, DR N/A.

- For both a delegation start and a usage-limit switch (UC-001/002), the Model Router template now separates learning (2) from recording (3). After a search, it must create or merge its knowledge file before runtime discovery, even if it can only note a search without useful results. Removed the conflicting instruction to skip writes when nothing changed. The request lead gives the same order and explicit file-tool instruction without naming the file.
- REQ-005, DEC-026/027/032, V32: no platform read/write of knowledge, proposal gate, tool, storage contract or timing change. The guards verify instructions; only a live run shows whether the agent followed them. SR-033 requires escalation of any further qualifying miss to the founder, not another wording fix.

### IR-016 (prior)

[IR-016](implementation-revision-record.md), **Large / High**, 1aa6a80e9f..69e2f9795e. [CRR-022](code-review-revision-record.md) passed IR-015. [API-REV-009](api-e2e-execution-coverage-report.md) F-771-08 MR-09/W18/C-05 → [CRR-023](code-review-report.md) CR-014 High Local Fix. No design change; SR-028, ARCH-REV-021, DR N/A.

- ModelRouterAgent retires the watcher at the first offline and detaches it before restoring an inactive run or changing launch. Old events cannot cancel the first request on a restored run, even under the same run ID.
- model-routing-composition connects offline to ModelRouter.agentStopped. ModelRoutingSessions fails waiting requests immediately and closes the posted request to answers, including a validation in flight. Its lifecycle fact (or deadline if absent) settles only that request. The stopped queue is released. An interruption on the current turn, disabling routing or replacing the router still ends posted and waiting calls. No wire, data, time limit or prompt change.

### IR-015 (prior)

[IR-015](implementation-revision-record.md), **Large / High**, 3bf583cf1d..6f565ebc55. [CRR-020](code-review-revision-record.md) passed IR-014. [API-REV-008](api-e2e-execution-coverage-report.md) F-771-07 on Sonnet 5.5 (DEC-033) → [CRR-021](code-review-report.md) reopened CR-012, High, Local Fix. CR-013 stayed resolved. No design change; ARCH-REV-021, DR N/A.

- UC-001/002, REQ-005, V37'': step 1 sends a missing-file read to learning. Step 2 and the first line of every runtime request now explicitly require search_memory as the next call for missing, empty or incomplete knowledge, followed by journal reading and recording before calling list_available_agent_runtimes. The closing instruction includes learning when needed in the same turn. No file name or supplied facts in the notice. No runtime gate, timer, validation, storage or report change.
- DEC-027/032 and AR-033 retained. This instructs the model; unit checks cannot prove live compliance.

### IR-014 (prior; cold learning wording superseded above)

[IR-014](implementation-revision-record.md), **Large / High**, ba527330e5..031f78f898. [CRR-018](code-review-revision-record.md) passed IR-013. [API-REV-007](api-e2e-execution-coverage-report.md) F-771-06 → [CRR-019](code-review-report.md) Local Fix CR-012/013. Same approved DEC-026/027/032, ARCH-REV-021. DR N/A.

- CR-012 (High, V37'): both the request's first line (starts and switches) and the built-in agent procedure require learning before discovery if knowledge is missing or does not cover an agent or this work. Search memory, read the matching journal lines and record lessons before listing runtimes. The template owns the file name. Preserve the time bound, fresh-run first read and no study after the proposal.
- CR-013 (Medium, V52): explicitly distinguish the full list (no settings included) and required focused call per chosen runtime. Give {} only when that model has no settings in the focused report. Aligned the shared local/MCP descriptions and settings parameter. No JSON addition, no change to whether {} validates, no code gate or platform catalog lookup. This is wording only; live repetitions remain required.

### IR-013 (prior; request sequence superseded above)

[IR-013](implementation-revision-record.md), **Large / High**, d9bebed3d7..3792f515e5. CRR-017 passed IR-012. [SR-030/031/032](design-spec.md) DEC-032, ARCH-REV-019–021 → pass at 021. AR-035/036 resolved by SR-032; AR-037 addressed in the shared tool description. DR N/A.

- V52 (UC-001/002/004/006/007): runtime-request-text sends only the need, time and instructions. No catalog, settings enrichment, delegator launch or related blocked-model list. Step 2 of the router template now calls list_available_agent_runtimes on this node, then focuses by runtime for the allowed settings. Saved knowledge and autonomous learning before proposing remain. Choice checking, the inherited fallback and 60 s app picker cap remain separate.
- V52''/54/55: agent-runtime-status-composition injects PROCESS_RUNTIME_EXHAUSTION through a structural port. AvailableAgentRuntimesService adds exhausted.until for external and native provider models independently of blocked. The local and MCP text format is the shared JSON result, not a separate prose renderer. Both marks appear as JSON fields; the description and template explain their meaning. PeerClient accepts the peer's report intact. No reverse import into launch-preferences. No change to standalone, R-16, explicit runtime_model checks, or web: only the reader's blocked flag counts for those checks.
- V53: ModelRoutingSessions still validates against the request's internal usableRuntimesNow result and launch validator, not against what the router says. For rejected choices it uses the node reading already obtained for routing to explain a reader block, remembered exhaustion or signed-out runtime. It accepts corrections on the same request ID. The proposal tool no longer references a list in the request.

### IR-012 (prior)

[IR-012](implementation-revision-record.md), **Large / High**, 7f01918057..cf52d36df1. CRR-016 passed IR-011. SR-029 / DEC-031; ARCH-REV-018 passed, with the designer adopting the deferred history pick. DR N/A.

- V50: Studio's application picker polls until the earlier of the card boundary and 60 s from the read. It gets the current history pick if still asking, without interrupting the router. A later read sees the settled proposal. No standalone change.
- V51: buildStudioServer awaits startSwitching. After retention cleanup, SwitchProposals closes unanswered turns in the proposal log before binding and subscribing. Only a card read asks for history, preserving the restart reason. A log I/O failure warns rather than preventing Studio startup.

### IR-011 (prior; catalog in prompt, picker wait and restart superseded above)

[IR-011](implementation-revision-record.md), **Large / High**, 2456b7a540..ec1471f43c (3d50404ebb plus the composition fix). [CRR-015](code-review-revision-record.md) passed IR-010; [API-REV-006](api-e2e-execution-coverage-report.md) confirmed its guarded readers. This is a new revision: ARCH-REV-014–017 → pass at 017, SR-025 A/B DEC-027 and SR-028 DEC-030, including Solution Designer corrections after the pass. SR-025 C, SR-026 and the fixed three-minute values are withdrawn. DR N/A.

- Runtime requests give the current work, reason, usable choices with settings and time left at dispatch (minutes plus any remaining seconds for a partial minute or capped caller). No platform-collected launch history, switch history, task-kind counts or knowledge file read. The template retains the read-first rule and teaches a cold router how to search journals, study and save before proposing. No studying after the answer. Platform history remains for manual preselection and fallback.
- Settings → Model Routing: the existing ModelRoutingManager owns status and mutations (no separate Pinia store). Its minutes selector appears beside auto-approve only with a configured launch. A whole number 1–30, default 10 with one warning for an invalid read. Service persistence validator, JSON status timeLimitMinutes, setModelRoutingTimeLimit, generated types, demo exclusion and en/zh-CN copy. Time edits affect only subsequent requests.
- AR-034: proposal log appends asking with askUntil and no pick on open. The card still offers history. A ready line wins, including old lines without status. If the opening line survives alone, the deadline still yields history and a failure note. Prior to that first line the current limit applies. Automatic switches use the same deadline function; the application picker polls to the stored boundary. Before dispatch, a queued proposal checks that the same turn is open. An interrupted or stopped run, disable, or changed router launch cancels outstanding sessions. An expired answer does not unlock a still-busy run.
- Caller window: TaskDelegation gets the bound from composition using the actual sender's live runtime, not an inherited root default. Codex/Claude materializers and native: 3600 s. DeepSeek Harness and Grok Build use ACP via HTTP MCP (agent-execution/backends/deepseek-harness/deepseek-harness-session-profile.ts:37–46, grok/grok-build-session-profile.ts:42–57); tool projection describes results and sets no client timeout. Designer confirmed 60 s class with Antigravity and unknowns. Same node routing gets min(limit, bound − 10 s). A waits bound − 10 s, sends bound − 20 s; B deducts 10 s then caps by own limit. Below 10 s skip the router. Older sender with no field retains the 40 s routing window. Older receiver ignores the field and has ≥50 s to answer. PeerClient composes the pinned direct/relay dispatcher with the same header deadline to avoid Node's default five-minute cutoff.

### Earlier revisions (superseded where above differs)

[IR-010](implementation-revision-record.md), **Local Fix** CRR-014 CR-011, REQ-005 / V32, SR-024 DEC-026. Delta `2387e93919..7f129d6645`. Three completed live trials in [API-04K5-live.log](evidence/API-04K5-live.log) found, saved and reported the lesson but each fresh reader proposed without reading. The prior procedure began with choosing, while the read was in another section. The built-in Model Router's agent.md now puts the file read first in the request procedure, including the first turn. Reuse only a still-current read from this conversation; a missing file is not a blocker. Prioritize what the file or user taught the router. Read and propose in the same turn; existing time budget and retry procedure remain. No change to journal learning on user request.

runtime-request-text.ts now reminds the router on every delegation and switch to read its saved routing knowledge as instructed **before** choosing. No filename, lookup or knowledge contents in the request builder. No code gate, extra model request, session or tool change. The three updated specs cover the shipping instructions, delegation notice and switch notice. No public API or persisted data change.

[IR-009](implementation-revision-record.md), Local Fix for CR-010 (High), **as revised** by [SR-024](design-spec.md) and [DEC-026](requirements-doc.md) after CRR-012. Delta `d2b356e41d..f301806af8` only. REQ-005, V32: when asked to learn from earlier work the built-in Model Router searches the journals, merges what holds into its one semantic knowledge file, tells the user what it recorded in a short summary, and changes or removes it on request. No separate confirmation turn. The startup and read-before-answer instructions and one-turn runtime tool contract stay in place. Only agent.md and model-router-tools.test.ts changed. No application reader, permission gate or new data path. As before, only the agent uses the file and only on request does it analyze journals.

[IR-008](implementation-revision-record.md) Local Fix for [CRR-010](code-review-report.md) CR-009 (Medium, ownership), after IR-007. Source `73fe9cd0d6..bfcb8c311a`; the intervening `a93a594f1e` and `73fe9cd0d6` after IR-007 are independent API/E2E tests, not the implementation delta. Requirements UC-002/DEC-025 V33, SR-021–023, ARCH-REV-013 unchanged. Separate [API-REV-004](api-e2e-execution-coverage-report.md) failed on F-771-04 (V32 consent), not the trigger of this local fix. Its origin review is separate; DR N/A. Large / High confirmed for the ticket.

The notice calls llmThinkingConfigAdapter.isThinkingParamKey, derived from PROVIDER_KEYS without a schema. runtimeSwitchNotice groups recorded thinking values under the one translated heading, uses the existing chat On/Off labels for booleans and locale list formatting, and leaves other options as key: value. It never consults a model catalog, runtime or backend. No wire, data, launch, picker or approval change. SystemTaskNotificationSegment.spec.ts checks a stored Claude-shaped launch with thinking_enabled, reasoning_effort and service_tier in both locales.

[IR-007](implementation-revision-record.md), SR-021 as revised by SR-022/023, DEC-025. Only UsageLimitListener writes the automatic switch facts. The generic notice tag and optional strict payload field (AR-028) carry an opaque object. Native ingest → RawTraceItem and external event accumulator → external writer store it. Normalization → replay transformer → historyRunEvents yields the same payload as inputRowEvents. The agent stream mapper preserves the payload. The collaboration adapter, presentation event, projector and tracked contracts carry it too. Only SystemTaskNotificationSegment (with its colocated runtimeSwitchNotice helper) interprets it: old and new runtime/model, applied settings, reset in local time or the limit reached, choice source and any router reason. Plain text, en and zh-CN. The model still reads the original continue input; the person can expand it even without a preface. A manual switch still shows its ordinary notice.

File trace refinements: memory-manager already passes RawTraceItemOptions through appendRawTrace. Native notice ingest bypasses raw-trace-ingestion's user path. Team/Org conversations use each member’s own agent stream (teamStreamDtoAdapters); teamHandler handles inter-agent rows, not notices. systemTaskNotificationHandler is shared for live and replay. No unnecessary second path. No new event, SDK, router request or change to approval, claim or deadline behavior. AR-026 already implemented in IR-006.

SR-023: nodeFallbackPick selects by usable node history, then first usable when that history has no candidate. Both send node_fallback with a null reason. Solution Designer confirmed the line “Chosen from this node's usable models.” (zh-CN “从此节点可用的模型中选择。”) so neither path falsely asserts prior use. This only changes two strings and the scoped component spec.

[IR-006](implementation-revision-record.md) implements SR-018…020 after the merge. Studio resolves the proposal and recorder together at use time (AR-026), standalone uses immediate history and keeps no records (AR-025). The authorized conversation maps to one target for reads and committed switch attribution. The template gives the router run_bash and search_memory, and names one knowledge file in its semantic memory. The original confirmation instruction is superseded by IR-009; no platform code reads or names the file. No SDK or wire change in this delta. Integrated diff `9498dbb4fc..6ef24ec75f`; for delta review see merge resolutions (`git show --remerge-diff 3e086fe96e`) and `3e086fe96e..6ef24ec75f`.

IR-005 (passed CRR-008), Local Fix for CRR-007 CR-008 / API-REV-003 F-771-03. SR-016/017, ARCH-REV-008, DR N/A. Source `cd1ba29615` (base `940936fd26`, delta since `cf6e9c582d`). Only `autobyteus-web/demo/graphql/unreachable-operations.json` changed. Auto-approve is in desktop ModelRoutingManager, under the existing settings reason. Four pending-start operations belong to the phone-capable DelegationLaunchCard. ToolCallSegment requires delegate_task with a pending_start_id; the demo node has no peers and demo/world/conversations.ts returns "Started …" instead. The new reason is specific to the demo, not all phone connections. No fixtures or guard changes.

IR-004 `cb7ab28b17` passed CRR-006 (CR-007). ModelRouter.carry now enforces the deadline through startup, queue, preparation and answer. IR-003 `cddaee5128` passed CRR-004 (CR-006). On a partial explicit peer delegation the tool now names each uncovered member and address and explains how to complete the choice. No new card or peer contract. IR-002 `88ee610ef6` passed CRR-002 (CR-001–005). Delegated failed turns read their own execution roots; both surfaces use the same usage-limit rule and active ownership; one proposer vocabulary validates stored lines and peer answers. No scope or migration change. Baseline: server routing `3f01a72a69`, peer delegation `edc1dfe6dc`, type ownership `4bb3e59e60`, UI/validation/contracts `1771bb5475`, refusal refresh `fe83bdd0e1`, EOF only `1f13cee44d`. All work on ticket branch, no release.

## Routing Classification

**Large / High — Confirmed**, design § Task Size And Architectural Risk. The server, peer wire, stored state, multi-screen claims, application profile, tools, generated GraphQL and both web layouts changed. Route: **Code Review**. Direct-route self-review not applicable; no new design escalation.

## Reviewed Behavior Implementation Trace

| UC ID | Result | Production path |
| --- | --- | --- |
| UC-001 | Usage-limit proposal with settings; history while asking, manual edits survive. Record who chose and whether accepted. | UsageLimitDetector → UsageLimitListener → SwitchProposals/ProposalLog → switchProposal → TurnFailureSwitchPicker → FailedTurnContinuation/PersonSwitchRecorder |
| UC-002 | Enabled + auto-approve: automatic continuation, settings and structured chat notice including replay (DEC-025). | readModelRoutingMode, UsageLimitListener, FallbackChooser, switch records; ModelRoutingManager/Setup and setting mutations |
| UC-003 | Off/not configured: history; explicit stored false preserved. | mode gate, SwitchProposals.proposalFor and FallbackChooser |
| UC-004 | Same-node launch order preserved; validated router settings applied. | CollaboratorLaunchResolver step 3 → ModelRouter.openDelegation / ask → ModelRoutingSessions; decision draft on actual start |
| UC-005 | Other failures use history, not a router request. | switchProposal, failure kind watcher, activeContextStore |
| UC-006 | Application runs never auto-switch. Studio waits at most 60 s within the existing card window, keeps listed settings, records committed failed-turn switches. Standalone uses history immediately. | Detector → SwitchProposals.settledProposalFor → ConversationSwitchOptions.read via studioConversationSwitchSources or standalone history; ApplicationRunBindingContinuationService → switchRecorder |
| UC-007 | Peer can propose at step 3 without starting. Hold unresolved remote start, edit each member, Start/Cancel, record result and notify delegator. | CollaboratorNeedsLaunchError → receiver → TaskDelegation.toPeerRun → RemoteDelegation/PendingRemoteStarts → pending GraphQL, ToolCallSegment, DelegationLaunchCard/Row, DelegationNotices |
| UC-008 | Node-scoped report and explicit launch checked on receiving peer; rejected explicit choice goes back to delegator. A partial choice names each uncovered member/address and how to retry; only the no-choice branch opens a card. | list_available_agent_runtimes, discovery channel, peer client/gateway, delegate_task runtime_model and receiver layer 1 |

Scope Guardrail: Yes. FU-001 was folded into this ticket by DEC-016.

## Key Files Or Areas

Server `src/{model-routing,run-events,agent-collaboration,remote-collaboration,agent-tools,api/graphql,compositions}`, built-in router template, work-journal converters, application and streaming integration. Web `components/{conversation,run-settings,settings/model-routing}`, `services/{runContinuation,delegationCard}`, demo, GraphQL operations/generated client and English/Chinese catalogs. See GLOSSARY, server module docs, web settings and execution docs.

## Important Assumptions

The start budget permits an older peer; the pending card requires both sides to speak the new contract. Same-node delegation retains its inherited floor (W18); an explicit peer choice is the delegator's to correct (W12). One process owns the pending log. Proposal budget is measured from the recorded failure: router due at limit − 5 s, card ASKING window until the limit (late reclassification uses the updated record). Settings and availability are checked on the executing node.

The failed-turn picker and Continue eligibility now read the target binding's browse subject rather than its enclosing view, including a task opened under a Team. Peer runs have no local continuation root. Both live readers use the active run's application context; only an inactive lookup uses stored ownership. See IR-002.

## Known Risks

FU-002: loading covers the Studio picker's list while polling (up to 60 s); reopen the picker to see a later answer or late classification. Journal search needs a memory index. V32 is a live conversational scenario, not established by template inspection.

Peer Start is not idempotent. W4 claims before writing starting; W7 restores waiting with a check-runs warning, not automatic retry. Notice delivery failure is visible, not retried. Full usable model/setting lists can make large router requests. No cross-version bridge. Base advanced independently; delivery must validate integrated changes. Preview fixtures don't exercise backend transport.

## Task Design Health Assessment Implementation Check

Behaviour change, not a local symptom patch. Root cause: divergent earlier rules without one contract. Refactor Needed Now, matched: unified request/text/tool, resolver owns the start decision, failed-turn read shared, separate persistence owners for proposals and held starts, explicit composition ports. Design Impact: N/A.

## Legacy / Compatibility Removal Check

No parallel legacy execution path. SR-028 explicitly allows a missing start window on an older peer. Previously written settled proposals need no migration. Dead code removed in scope (old router submissions, request split, knowledge-file read, fallback suggestion operation and reader); existing old tool names remain only where needed to render stored journal entries. No new outside dead-code follow-up. Shared structures kept narrow, design guidance reapplied, no principle exceptions. Size check against 940936fd26: no hand-written implementation over 500 effective lines (IR-011 peer-client 497, server-settings-service 490); DelegationLaunchCard exceeded 220 changed lines and was assessed: card owns the interaction, with row rendering, transport and schema translation split out. Generated GraphQL and tests excluded.

Implementation details relative to the design:
- `RouterChoice` instead of DEC-015's internal `RuntimeChoice`: GLOSSARY already gives `RuntimeChoice` to `delegate_task`'s
  `runtime_model` (Principle 9: one word, one meaning).
- Start request `launches` carries the existing `RuntimeChoice` shape (`chooser`, `whole`, members by name) instead of a
  per-address list: B's layer 1 is that path (`catalogTaskSourceOf(..., choice)`), and B needs who chose for the launch
  source (`origin: delegator, chooser`), which a per-address list does not carry.
- The router's request text reads each agent's history and earlier switches by `agentDefinitionId` in `ModelRouter`
  (one owner of the request's content) for starts and switches alike; `composeModelRouting` owns the switch records and
  launch history and passes them to `startSwitching`.
- Application runs: the design's detector gate needed the detector added to the application profile's notices
  (`platformNoticeSources`, required input; the standalone application host passes `[]`).
- The listener passes the failure time; the composition adds `ROUTER_DUE_AFTER_FAILURE_MS` (run-events may not import
  model-routing).


- The card links via the opaque pending_start_id in its tool result. It reads options live and caches settings per runtime per card, refreshing on refusal. Only the choice and outcome, not a potentially stale peer catalog, are persisted. The failed launch remains a picker input to filter the catalog, not to resolve the proposal.

## Persisted Data Transition Check

IR-013: no persistence change. The optional report field comes from existing failed-turn memory at read time. No data migration. Older peers can ignore the extra JSON property.

IR-012: directly usable, no migration. ProposalLog scans complete records oldest first across sealed and active files, tracking only last-open run/turn pairs during repair. Invalid lines warn and are skipped. A restart result has status ready, routerFailure and no proposal or askUntil; explicit proposal null remains settled with no pick. No old rows are rewritten, no live state is consulted, and each completed append prevents another repair on subsequent starts.

IR-007: optional JSON object on system_task_notification raw traces only. Directly usable, no migration or rebuild of stored conversations. Older readers ignore the field on disk; absent, non-object or unrecognized details leave the existing notice unchanged. This is not a mixed-version stream guarantee. Structured facts in the application SDK remain FU-002.

Directly Usable — No Migration (design § Persisted Data / State Transition and SR-010 Data Contract). New proposal and pending-start logs, optional switch attribution and config. IMP-04 reads old and person switches together, latest proposal across rotation and pending state after restart. Absent enabled defaults on; absent auto-approve off. No file rewrite, version-specific branch, knowledge read, migration or transition deviation.

## Environment Or Dependency Notes

2026-12-15 macOS, Node 22.23.1, pnpm 10.28.2, local test DB. JS checks used a clean environment (`env -i PATH="$PATH" HOME="$HOME" TMPDIR="$TMPDIR" LANG=en_US.UTF-8`); no live credentials needed. Avoid overlapping server Vitest runs: they share a resettable test DB.

## Test Impact Plan

Written from `TEST-CATALOG.md` before changing code (2026-12-15).

Picked groups:

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `llm-providers` | `src/model-routing` (mode, sessions, router, chooser, proposals, recorder, logs, request text), the Model Routing page | — |
| `agent-runs` | `src/run-events` (detector gate, listener rename and branches), `agent-execution/turn-failures` (`openFailureOf`), web `services/runContinuation` (suggestion reading replaced) | 3 (behaviour replaced: the automatic switch now only with auto-approve) |
| `runtime-switch` | the failed-turn card's picker, the switch with settings, `chosenBy: person` | 3 |
| `conversation-view` | `TurnFailureSegment.vue`, the new `DelegationLaunchCard` in the conversation | — |
| `collaboration` | resolver applies the router's settings; `FailedTurnContinuation` records the person's switch; `TaskDelegation`/`RemoteDelegation` pending outcome; `PendingRemoteStarts`; `DelegationNotices`; `delegate_task` `runtime_model` with `node` | 1 (`FailedTurnContinuation`, `RemoteDelegation`, `TaskDelegation` gain inputs) |
| `remote-collaboration` | start request `launches`, refusal `needsLaunch`, `availableAgentRuntimes` peer request, receiver | 1 (`RemoteDelegationReceiver` gains ports) |
| `agent-tools` | `propose_runtime_and_model` replaces two tools; `list_available_agent_runtimes({node})`; `delegate_task` schema | 2 (the router's tools) |
| `mcp-and-tool-lists` | the model-routing MCP provider's tool list; tool registrations | 2 |
| `work-journal` | the new converter; the two old ones kept as readers | — |
| `settings` | `AUTOBYTEUS_MODEL_ROUTING_AUTO_APPROVE` registration; descriptions (en, zh-CN) | 3 (default of Model Routing) |
| `runtime-management` | `fallbackLaunchSuggestion` removed from `available-agent-runtimes.ts`; peer runtimes report | 3, 5 |
| `web-shell` | `demo/graphql/models.ts`, demo world | 5 |
| `server-lifecycle` | `build-studio-server.ts` wiring (switch proposals, person recorder, pending starts, notices) | 9 |
| `others` | always | — |

Unaffected areas:
- Runtime internals unchanged (the router runs on any runtime as before; no exposure-rule change): `autobyteus-runtime`, `codex-runtime`, `claude-runtime`, `antigravity-runtime`, `acp-runtime`, `grok-runtime`, `deepseek-runtime`.
- Not reached by the change: `streaming`, `composer`, `run-settings` (the launch form is unchanged, DEC-018), `background-tasks`, `compaction`, `token-usage`, `skills`, `memory`, `memory-sync`, `agent-definitions`, `agent-packages`, `context-files`, `user-files`, `file-explorer`, `workspaces`, `terminal`, `projects`, `app-catalog`, `app-config`, `app-pages`, `app-sdks`, `computers`, `node-access`, `remote-access`, `extensions`, `updates`, `migrations` (no migration), `phone` (same web components), `ios-app`, `android-app`, `desktop-shell`, `message-gateway`, `ts-*`, `stream-contracts`, `build-release`.
- `teams`, `orgs`, `run-history`, `app-runtime`: reached only through owners listed above; their tests that construct `TaskDelegation` (closure-stop tests) are in the search below.

Search (2026-12-15, `git grep -l -e <name> -- '*.test.*' '*.spec.*' 'autobyteus-web/tests/e2e/*.mjs' ':!tickets'`):

| Name Or Owner | Tests Found |
| --- | --- |
| `submit_launch_choices`, `submit_runtime_switch`, `requestSwitch`, `openSwitchSession`, `submitSwitch`, `LaunchChoice`, "Routing request", "Switch request", `readKnowledge`, `knowledge.md` | `tests/unit/model-routing/{model-router,model-router-agent,model-router-tools,model-routing-sessions,runtime-switch-request,submit-launch-choices-and-records,fallback-chooser}.test.ts`; `tests/unit/agent-collaboration/collaborators/collaborator-launch-resolver-model-routing.test.ts`; `tests/agent-work-journal/rendering/work-journal/{platform-completeness,platform-tool-converters}.test.ts`; `tests/e2e/model-routing/model-routing-delegation.e2e.test.ts`; `tests/e2e/run-events/usage-limit-switch-built-server.e2e.test.ts`; `autobyteus-web/tests/e2e/llm-providers/model-routing-decisions-probe.mjs` |
| `UsageLimitSwitchListener`, `usage-limit-switch-listener`, `new UsageLimitDetector` | `tests/unit/run-events/{usage-limit-switch-listener,usage-limit-detector}.test.ts` |
| `fallbackLaunchSuggestion`, `FallbackLaunchSuggestion`, `fallbackSuggestionReading`, `TurnFailureSwitchPicker` | `autobyteus-web/components/conversation/__tests__/runtime-switch/TurnFailureSwitchPicker.spec.ts`, `segments/__tests__/TurnFailureSegment.spec.ts`, `services/runContinuation/__tests__/fallbackSuggestionReading.spec.ts`, `demo/__tests__/web-shell/demoWorld.spec.ts`, `tests/e2e/fixtures/switch-settings-model.mjs`; `tests/e2e/run-events/turn-failure-continue-built-server.e2e.test.ts` |
| `MODEL_ROUTING_ENABLED` (default changes) | `model-routing-delegation.e2e`, `usage-limit-switch-built-server.e2e`, `usage-limit-switch-peer-run.e2e`, `model-routing-decisions-probe.mjs` |
| `chosenBy` | `tests/unit/model-routing/{fallback-chooser,runtime-switch-request,switch-records-and-launch-history}.test.ts`, `tests/unit/run-events/usage-limit-switch-listener.test.ts`, the runtime-switch unit tests (cause, standalone, team, org unit), `collaborator-launch-resolver-exhaustion.test.ts`, `task-delegation.test.ts`, the two remote-delegation harnesses, both usage-limit e2e |
| `NO_DEFAULT_RUNTIME`, `AGENT_CANNOT_RUN`, `MODEL_ROUTER_FAILED` (refusal gains `needsLaunch`; a launch refusal becomes pending) | `tests/unit/remote-collaboration/remote-collaboration/{peer-client,remote-delegation-receiver,remote-team-run-starter}.test.ts`, `tests/e2e/remote-collaboration/remote-delegation-two-server.e2e.test.ts` |
| `list_available_agent_runtimes`, `runtime_model` | `tests/unit/agent-tools/agent-runtimes/list-available-agent-runtimes-tool.test.ts`, `tests/unit/agent-tools/task-delegation/{task-delegation-runtime-descriptions,task-delegation-work-source}.test.ts`, `tests/unit/agent-tools/agent-discovery/peer-discovery-tools.test.ts`, `tests/unit/agent-team-execution/teams/agent-team-collaboration-llm-contract.test.ts`, `tests/unit/agent-collaboration/{collaborators/collaborator-admission-launch-defaults,delegation/task-delegation}.test.ts`, `tests/unit/agent-definition/internal-agents.test.ts`, `tests/integration/agent-tools/mcp/delegation-runtime-schema.integration.test.ts`, e2e `delegation-runtime-choice`, `available-agent-runtimes-graphql`, `available-agent-runtimes-live-agents`, `remote-delegation-two-server` |
| Owners gaining inputs: `FailedTurnContinuation`, `RemoteDelegation`, `RemoteDelegationReceiver`, `TaskDelegation`, `FallbackChooser`, `ModelRouter`, `ModelRoutingSessions` | `tests/helpers/{turn-failure-fakes,task-side-binding}.ts`; `failed-turn-continuation.test.ts`, `compositions/failed-turn-continuation-composition.test.ts`; `remote-delegation-receiver`, `standalone-remote-delegation`, `team-remote-delegation`; `task-delegation`, `closure-stop-during-delivery-team`, `closure-stop-during-delivery` |

Coverage decisions: recorded per slice below as the code lands (`Needs Update` for every test above that asserts a removed name; `Add` for the new owners; `Replace` for `fallbackSuggestionReading.spec.ts` and `submit-launch-choices-and-records.test.ts`).

### Extended impact before the focused peer-settings correction
- Add `run-settings` (the delegated row needs the standard controls with the **peer's** schema rather than a local lookup) and `phone` (use mobile choice sheets and model-setting rows over peer data, not the phone's local catalog); supersedes their exclusion above. Search: `RunSettingsCard`, `useRunSettingsPresentation`, `MobileChoiceSheet`, `MobileModelSettingRows` in web tests: Still Valid for all existing local callers; Add dedicated peer selection, settings and mobile cases in `DelegationLaunchCard.spec.ts`. The launch form is unchanged. Add `app-runtime`, `streaming`, `teams`, `orgs` for fixture updates found in IMP-03: Needs Update for the scoped notice and continuation users; others Still Valid.
- Add cases to PendingRemoteStarts for exact address coverage, choice retention and member IDs in Team notices (UC-007); exercise toPeerRun's existing remote harnesses again. Server application and turn fixture updates already evidenced in IMP-03 failure list.

### Coverage decisions (final)

| Cases (paths in search above or IMP-04/05) | Groups | Decision | Scope |
| --- | --- | --- | --- |
| Old two router tools, switch listener, fallback reader | llm-providers, agent-runs, runtime-switch | Replace | UC-001–005: single request/answer, proposal and person path |
| Sessions, router, resolver, detector, tool schema, journal, continuation, composition, receiver, client, settings, demo and affected fixture constructors | groups above | Needs Update | UC-001–008: mode/contract, notice source, root identity, settings and pending outcome |
| Logs, person recorder, proposals, held start lifecycle and notices, pending GraphQL unit, peer report, delegation result/card/row, phone and refused Start refresh | llm-providers, collaboration, remote-collaboration, conversation-view, phone, run-settings | Add | UC-001/006/007/008 |
| Existing underlying switches, closure-stop, ordinary launch defaults, journal readers, schema integration and local run-settings consumers with no renamed assertion | remaining picked cases | Still Valid | UC-002/004/005; no semantic change to those paths |
| E2E/probe/CLI fixture references to retired names, implicit automatic mode or immediate peer refusals | llm-providers, agent-runs, remote-collaboration, runtime-switch | Needs Update by API/E2E | UC-001–008; see below |

### IR-002 impact before CRR-001 corrections

Same picked groups, especially agent-runs, runtime-switch, llm-providers, server-lifecycle/compositions, collaboration and remote-collaboration. Search: git grep -lE 'activeRunRoot|createRunFailureFacts|UsageLimitListener|SwitchProposals|ProposedBy|needsLaunchOf' -- '*.test.ts' '*.spec.ts' found only switch-proposals, usage-limit-listener and TurnFailureSegment. Needs Update: listener constructor fixtures; Add: root matrix in activeContextStore and run-failure-facts composition tests, including wrong member and active vs inactive ownership. Still Valid: picker/segment, proposals, stored records, peer and resolver tests. No changed GraphQL operations or layout.

### IR-003 impact before CRR-003 correction

UC-008/DEC-021: remote-collaboration, collaboration, agent-tools; no web, peer schema, persisted data or local delegation change. Search: git grep -lE 'RemoteDelegation\(|launchNeeded|pending_start_id|partial explicit' -- autobyteus-server-ts/tests/unit. Still Valid: pending-remote-starts and task-delegation-runtime-descriptions (serializer and card lifecycle). Add a durable delegate_task boundary regression for partial explicit peer choice, including the no-choice control. API-02T temporary source used for exact local reproduction; paired E2E remains API/E2E's.

### IR-004 impact before CRR-005 correction

UC-001/002/004/006/007: llm-providers, agent-runs, collaboration, remote-collaboration, runtime-switch. Search `rg -l 'no valid answer within 40 seconds|the Model Router was busy'` plus ensureRun / ModelRouter / RoutingRequestQueue. Still Valid: API-03D usage-limit-router-deadline, queue, sessions, router agent, fallback chooser, switch proposals, routing logs, peer refusal and resolver formatters, settings display; existing examples/fixture strings are not the budget owner. Add delegation startup deadline, late dispatch guards and startup error cases in model-router.test.ts. Preserve delegation's budget-derived duration and busy reason. Needs Update by API/E2E: usage-limit-switch-built-server's old hardcoded 40 s reason; check remaining live routing probes. No schema, UI or persistence change.

### IR-005 impact before CRR-007 correction

TESTING.md GraphQL operations row; catalog build-release (demo manifest), phone and collaboration (reachability check only). Still Valid: mobileBuildChecks.spec.ts including its real-source check, demoImportBoundary, phone case IDs, card and settings tests. Searched for unreachable-operations, mobile-build-checks, the five operation names and pending_start_id across web source and tests. No renamed operations, test changes or new cases needed. The unmodified source guard already detects this exact regression. Run red/green and the authoritative compiled demo build.

### IR-006 integration impact (SR-018/019/020)

- Catalog: agent-definitions, app-runtime, app-pages, runtime-switch, agent-runs, teams, orgs, conversation-view, streaming, llm-providers, server-lifecycle, run-history, build-release. Include the Model Router tool lists, built-in templates, launcher, authorization, stream targets, claims, application runtime isolation, peer picker, app SDK and demo. Searched for ConversationSwitchSources, suggest, requestSwitch, nodeLaunchHistory, FailedTurnContinuation and application service constructors, switchableModels/ChatOptions, exact router lists, memory and shell expectations.
- Still Valid: incoming authorization, application page, SDK, runtime switches and claims; existing picker, delegation card, ownership, detector/listener and person recorder. Needs Update: source and settings expectations in conversation-switch-options, model-router-tools, recorder dependencies and assertions for both continuation owners; startup test teardown joins its real write. Add: settled wait and bounded history, app picker root and turn mapping, Studio late binding and standalone adapter, committed member outcomes, refusal/turnless exclusions and write failure. No retired tests or compatibility input. Verify the app/standalone E2E and journal conversation downstream.
- Merge plan per TESTING.md: [IMP-24](evidence/IMP-24-merge.log) defines own (276), incoming (479), intersection and three conflict paths. Continuation keeps 844 notice-only input and requires the root for switches; the binding records its own switch separately. Run events retain 771's shared history and requestRuntimeChoices, both hosts reuse 844's nodeLaunchHistory. Web keeps proposal polling and manual edits; both cards consume 844's switchableChatOptions (shared runnable list). Rerun conflict and cross-owner paths in IMP-25/26. No lockfile, Prisma schema, common test/bootstrap config, phone-case registry, migration list or GraphQL operation change at the merge. Rebuilt affected SDK and type dependencies. Earlier unrelated routing, peer, UI, codegen and manifest checks stand for their recorded scopes. Built apps and paired runs using these paths require fresh downstream outputs.

### IR-007 impact (SR-021–023, DEC-025)

- Catalog ts-agent, ts-memory, agent-runs, llm-providers, runtime-switch, memory, run-history, streaming, teams/orgs, stream-contracts, conversation-view, phone, web-shell (localization). Traced presentAsNoticeMetadata/readPresentAsNotice, preface, appendRawTrace, trace normalization and history, SYSTEM_TASK_NOTIFICATION projections, parser/handler, full-message disclosure and label tests.
- Still valid: ordering and identity, plain tasks, manually continued turns, prefaces, member streams, app mapping and older notices. Update exact notice-tag assertions (no details → null), listener and trace tests. Add nested tag/native and external round trips, equal live and replay payloads, strict frame validation including invalid inputs, parsed live/reloaded rows, all three choices, empty settings, no reset, bad/absent data, en/zh-CN, original input and a manual continuation control. No tests retired. Rebuild tracked contracts and check all dependent suites, conversation order and the actual row at desktop/phone widths. No GraphQL operation change. The SR-023 wording revision affects only the existing segment spec in both languages and localization guards.

### IR-008 impact (CRR-010 CR-009)

- Catalog run-settings, conversation-view, web-shell and phone. Traced PROVIDER_KEYS, getThinkingParamKeys, humanizeThinkingValue, chat thinking menu, model options and runtimeSwitchNotice. The schema-aware controls, replay transport, non-thinking display, ordinary notices and existing solo-effort coverage stay valid. Add the Claude enable+effort case with a non-thinking control and check localized replay from stored values. Recheck adapter, menu, segment, guards and rendered settings; no contract or storage changes.

### IR-009 impact (CRR-011/012 CR-010 as revised by SR-024, DEC-026)

- Catalog agent-definitions, llm-providers and runtime-switch. Searched built-in template tests, router tools/agent, runtime request text and UL-23 for learning, recording and reader expectations. Keep tool inventory, one-turn request, ownership, restart, bootstrap and switch behavior. Replace the shipped instruction assertion for asking first with recording, summary, change/removal and read-before-answer assertions. No production code, tool or model access changes.
- The former API-owned UL-23 in a93a594f1e expected zero bytes before approval and sends a second turn. Replaced separately by API/E2E in 71cde03130. Downstream API/E2E needs three guarded live runs on synthesized journals, search → write → tell in the first turn and a fresh reader before proposing. Keep UL-16 and V33–36 in the downstream plan.

### IR-010 impact (CRR-014 CR-011 / API-REV-005 F-771-05)

- Catalog agent-definitions, llm-providers, runtime-switch. Reviewed the shipped procedure, request builder, delegation and switch notice assertions, tool, timer and built-in bootstrap coverage and the completed k51/k52b/k53 receipts. Add checks that the read is first, a current read can be reused, missing knowledge is nonblocking, and the reminder precedes choice on both request paths without naming the file. Retain the teacher rule, one-turn and settings constraints, no knowledge injection, budgets and prior notice checks. No obsolete tests or wire changes. Three fresh guarded UL-23s plus UL-16 remain with API/E2E.

### IR-011 impact plan — 2026-12-15 (before implementation)

Large / High retained. Start 2456b7a540, CRR-015 passed IR-010; now ARCH-REV-017 pass (SR-025 A/B, SR-027 timed structure, SR-028 DEC-030 with the designer's corrections). No unbounded requests or fixed three-minute policy. Check the router template/wording guards, model-routing request, sessions, chooser and statistics tests after deleting all platform-supplied past, including counts. Preserve saved-knowledge read and short task-kind guidance. Exercise default/range, caller bound and both margins, older peer, floor, queue drop and two close calls, durable asking line (AR-034), fallback and app read. Impact search found server-settings-service, GraphQL status, request bindings, both materializers, admission/peer gateway and client, usage listener wiring, proposal logs, runtime-switch-request, usage-limit-router-deadline and switch-proposals; keep the run-events boundary. Verify Settings manager and persistence, desktop render en/zh, generated GraphQL and demo gate; both typechecks, catalog, repository/web guards and cycles. Reuse earlier checks outside these intersections; API/E2E owns provider and paired runs. AR-026 and AR-028 already addressed in IR-006/007.

### IR-012 impact plan — 2026-12-15 (before implementation)

ARCH-REV-018 pass, SR-029 plus designer note, DEC-031. Large / High retained. Base 7f01918057; CRR-016 passed IR-011; API-REV-007 in progress. Catalog: llm-providers/model-routing, runtime-switch, run-events and Studio composition. Searched startSwitching, new SwitchProposals/ProposalLog, SwitchProposalRecord and settledProposalFor constructions across server/web tests and source. Test the read-relative cap vs the failure window, resolved-before-cap and reopened picker, restart across sealed and active files with completed and incomplete keys, no runtime reads during repair, explicit null vs omitted proposal, second startup and Studio startup order. Reuse earlier checks for unchanged UI, schema, transport, timing policy and learning; rerun both type gates and applicable repository checks. No SDK or UI change, no live data.

- Needs Update / Add: switch-proposals.test.ts, synthetic V50/V51 and fake-log interface. Still Valid: switch records/history, deadline, switch recorder, conversation options, Studio construction/teardown (rerun); earlier routing, run-event, API and web checks for unchanged paths reused. No replacement or removal. API/E2E owns built-host V50/V51.

### IR-013 impact plan — 2026-12-15 (before implementation)

SR-030/031/032 DEC-032, ARCH-REV-021 pass. Base d9bebed3d7, CRR-017 passed. Catalog and search: buildRuntimeRequestText, ModelSettingView, modelSettings, composeModelRouting, requestFacts, delegatingLaunch, Usable now, openSession, AvailableAgentRuntimesService, listAvailableAgentRuntimesFor, isModelBlocked, runtime-choice-check. llm-providers/model-routing Needs Update: request/fixture/agent wording for start and switch and session diagnostics. Replace stale catalog-preparation queue test with the remaining async open-turn check. runtime-management Add: memory alone, both limits, focused/full and provider; existing absent port and concurrency Still Valid. agent-tools Needs Update: local, MCP, peer JSON and descriptions; add blocked correction. collaboration Needs Update: request shape; add explicit exhausted-only acceptance. run-events / shared backend Add: actual R-16 reading vs memory, existing detector tests Still Valid. Studio startup, runtime switch, remote report and fallback checks remain applicable; web and schema unchanged. Run narrow unit files, both prepared type gates, catalog, hygiene, licensing and ticket cycles. Live, built-host and paired confirmation downstream. Large / High.

### IR-014 impact plan — 2026-12-15 (before implementation)

CRR-019 failure-origin Local Fix (CR-012/013, API-REV-007 F-771-06); Large / High, base ba527330e5. Reviewed API-04K7-discovery.log: missing-file read → list → answer in l81 and no focused settings read in k83. DEC-026/027/032, V37', V32/V52. Catalog llm-providers + agent-tools. Searched template procedure, prompt lead, list and proposal descriptions, request and built-host guards. Needs Update: model-router-tools, model-router and runtime-switch-request unit guards for both mandatory steps and ordering. Still Valid: capability exposure, full/focused report transport, validation, deadlines, built-server budgetOf and discovery assertions (latter downstream). No replacement or removal. Red on old wording, green on new; run both type gates, catalog, licensing, hygiene and ticket cycles. No JSON, validation policy or frontend change. API/E2E owns repeated live trials on synthetic data.

### IR-015 impact plan — 2026-12-15 (before implementation)

CRR-021 Local Fix reopens CR-012 via API-REV-008 F-771-07 after CRR-020. Large / High, base 3bf583cf1d. API-04S8-sonnet.log: ls1 and both qs1 turns went from a missing file straight to discovery on Sonnet 5.5; the focused read passed. Catalog llm-providers/model-routing. Search: learn before choosing, missing file, close, expectRequestProcedure, first-line and budgetOf readers. Needs Update: the shared start/switch lead guard and template tool-order test. Still Valid: availability, tool descriptions, queue, time guard, built-server first-line budget, discovery, teaching and decision checks. No replacement/removal. Red/green focused unit runs, both type gates, catalog, licensing, hygiene, cycles. Instruction-only per DEC-027/032; no JSON, validator or frontend delta. DEC-033 live rechecks downstream.

### IR-016 impact plan — 2026-12-15 (before implementation)

CRR-023 Local Fix for API-REV-009 F-771-08, CR-014, after CRR-022. Base 1aa6a80e9f. Large / High retained. Evidence API-01R9-recovery.log: duplicate offline precedes the interruption; termination's offline during restore cancels the next session. Catalog llm-providers/model-routing, Studio compositions, agent run lifecycle and runtime switch. Searched ensureRun, resolveCommandReadyAgentRun, onStopped, OpenSession, failAll, cancelRequests and callers/tests. Needs Update: real-agent recovery test with composition stop callback, duplicate offline and restore on same ID, plus stop/disable/change/late lifecycle and deadline checks. Still Valid: existing posted+queued interruption, failed-turn, queue, session validation, settings, Studio construction, usage-limit deadline, built-host MR-09 (unchanged; API/E2E owns that run). No removal or replacement. Reproduce in unit, run focused suites and type/structure gates. No UI, provider, storage or transport change.

### IR-017 impact plan — 2026-12-15 (before implementation)

SR-033 after CRR-025, F-771-09 / API-REV-010, CR-012 reopened. Base 5fba9907eb. Large / High retained. Prior live reproduction API-04R10-sonnet.log ls16 (journal lesson found but not saved). Catalog: llm-providers (runtime notices), agent-definitions (built-in template), run-events (cold switch acceptance); no change to tools, inputs or lifecycle. Searched the procedure wording, buildRuntimeRequestText, expectRequestProcedure and checkCold. Needs Update: model-router-tools template guard, model-routing-fixtures shared notice guard used by model-router and runtime-switch-request tests. Still Valid: built-in bootstrap/template, other model-routing tests and checkCold (unchanged; API/E2E runs UL-16/31). No removal/replacement. Red against old wording, then focused unit suites and both type gates, catalog, licensing, hygiene and cycles.

### IR-018 impact plan — 2026-12-15 (before implementation)

SR-034 DEC-034, ARCH-REV-022, Large / High. Reviewed seven designer edits on fb78d01af3 including UL-03/23. Catalog: llm-providers (template and notices), agent-definitions (bootstrapper and internal identity), skills (catalog, scope, workspace), run-events (live acceptance). No new tools or owner APIs. Searched model-router, MODEL_ROUTER_AGENT_DEFINITION_ID, the old section, the two names, expectRequestProcedure, coldCall/checkCold and configured skill paths. Needs Update: designer's template guards plus UL-03/23; strengthen both notice guards and bootstrapper coverage of real installed skills. Still Valid: other built-in, routing, skill, internal visibility and collaboration tests, no change to migration or tools. No removals. Build contracts, run focused suites and type/repository gates. API/E2E owns built UL-03, UL-16/31 cold and UL-23. Preserve the reviewed edits as supplied.

### IR-019 impact plan — 2026-12-15 (before commit)

SR-034a: Solution Designer's two edits after CRR-027, base 1a101029f7. Catalog llm-providers, agent-definitions and skills: searched first tool call, old read wording, reuse and checkCold. Needs Update: supplied model-router-tools guard. Still Valid: bootstrapper installation/refresh, notice tests, registry and catalog, search, write and proposal checks. UL-16/31/23 live evidence and handling skill load in checkCold belong to API/E2E. No test removal or replacement. Verify the shipped skill and bootstrapper, type and repository gates; reuse IMP-63 for unaffected cases.

## Checks Run

2026-12-15. All commands from worktree except as marked, environment as above. Evidence relative to `evidence/`. The '*.log' excerpts include exact commands or selections, counts and local raw log locations. Earlier iterative slices superseded by final runs below.

| ID | Command / steps | Commit tested | Code / criteria | Result and what to look for | Evidence |
| --- | --- | --- | --- | --- | --- |
| IMP-02 | pnpm -s check:module-cycles --ticket | 4bb3e59e60 | initial server slice | Pass, 0 new pairs, 4 warnings superseded by IMP-09 | IMP-02-module-cycles.log |
| IMP-03 | cd autobyteus-server-ts; pnpm -s test:unit --reporter=dot | 4bb3e59e60 + changes in progress | server incl. affected fixtures | **Fail** before migration: 25 files, 68 failed tests, 3 errors. Overlapping DB reset possible. No full-suite pass claimed. All failing files or successors rerun in IMP-04. | IMP-03-server-unit-first-run.log |
| IMP-04 | cd autobyteus-server-ts; pnpm exec vitest run --no-watch with the 36 selectors in evidence | staged 1771bb5475 | UC-001–008, server unit, journal, tracked imports | Pass, **536** tests / 51 files | IMP-04-server.log |
| IMP-05 | pnpm -C autobyteus-web test:nuxt with filters in evidence, --run --maxWorkers=2 | fe83bdd0e1 | picker, card, delegation, settings, demo | Pass, **90** tests / 10 files, including W3 and phone poll | IMP-05-web.log |
| IMP-06 | pnpm -C autobyteus-{server-ts,web} typecheck (separately); web guard:web-boundary, guard:localization-boundary, audit:localization-literals, codegen:check | fe83bdd0e1; web typecheck and codegen 1f13cee44d | both projects, GraphQL and localization | Pass, 0 production errors; existing test baselines 848 server, 85 web; generated file current | IMP-06-gates.log |
| IMP-07 | Nuxt dev preview, Chrome 159, steps below | 1771bb5475 + card update committed in fe83bdd0e1 | UC-001/002/007 | Pass on observed states: overflow 0 twice, submitted sonnet, started team-42, refused model cleared with Start disabled, cancelled | IMP-07-render.log; IMP-07-{960,ready,390,refused}.png |
| IMP-08 | pnpm check:test-catalog; python3 scripts/check_licensing.py; python3 scripts/check_repository_artifact_hygiene.py | fe83bdd0e1 | repository | Pass, 3627 files in 65 groups, all exit 0 | IMP-08-repository.log |
| IMP-09 | pnpm -s check:module-cycles --ticket | 1f13cee44d | committed server/web dependencies | Pass, 0 new reciprocal pairs, 6 review findings below | IMP-09-cycles.log |
| IMP-10 | server Vitest selectors in log | 88ee610ef6 | CR-001–005: facts, continuation, usage limits, logs, peer and resolver | Pass, 151 tests / 21 files | IMP-10-server.log |
| IMP-11 | Nuxt Vitest filters in log | 88ee610ef6 | CR-001/005: binding matrix, picker, segment and reader | Pass, 67 tests / 4 files | IMP-11-web.log |
| IMP-12 | server prepare:source then node scripts/typecheck.mjs; web typecheck | 88ee610ef6 | server + web | Pass, production 0, unchanged baselines | IMP-12-typecheck.log |
| IMP-13 | Chrome 159 Nuxt dev, fixture below | 88ee610ef6 | UC-001, delegated Team member | Pass, task-team on every read, submitted sonnet | IMP-13-render.log, IMP-13-asking.png, IMP-13-ready.png |
| IMP-14 | catalog, licensing, artifact hygiene, ticket module cycles | 88ee610ef6 | committed source | Pass, 3628 test files, zero new reciprocal pairs | IMP-14-gates.log |
| IMP-15 | API-02T temporary **unit** repro, extraction/command in log | 96872e5107 → cddaee5128 | UC-008/DEC-021, real receiver and client with in-process transport | Fail → Pass, one case. Tool result now includes editor (/editor), writer (/writer) and no pending ID. Invalid member control still names ghost. | IMP-15-refusal.log |
| IMP-16 | server Vitest four filters in log | 96872e5107 + new test → cddaee5128 | tool serialization, explicit vs no choice, pending lifecycle, peer client | Fail 1/45 → Pass 45/45, including both new cases | IMP-16-refusal.log |
| IMP-17 | server node scripts/typecheck.mjs; catalog, licensing, artifact hygiene, ticket module cycles | cddaee5128 | IR-003 | Pass; 0 production errors, baseline 848 test errors; 3629 test files, 0 new reciprocal pairs | IMP-17-gates.log |
| IMP-18 | server Vitest unit filters in evidence, E1 | 4e6d6fa6aa → cb7ab28b17 | AR-002/V2/V22; cold start, restoration, busy, late text, silent and failed turns | Fail → Pass. Cold-start fallback moved from +41000 to +35000 ms; 111 passed in 16 files, including unmodified API-03D test | IMP-18-deadline.log |
| IMP-19 | API-03W temporary wall-clock unit as in log, E1 | cb7ab28b17 | CR-007 fallback ready before tap | Pass. Stored +35000 ms, ready +40102 ms while startup held until +41 s. Direct recorder call proposedBy node_fallback, accepted true; no actual switch | IMP-19-wall.log |
| IMP-20 | server node scripts/typecheck.mjs and repository checks as in log | cb7ab28b17 | IR-004 | Pass, 0 production errors; 848 existing test errors, catalog 3630, license/hygiene OK, 0 new pairs | IMP-20-gates.log |
| IMP-21 | NUXT_TEST=true pnpm -C autobyteus-web exec vitest run scripts/__tests__/build-release/mobileBuildChecks.spec.ts --maxWorkers=2; sourceOperations and demoOperationCoverage | cf6e9c582d → cd1ba29615 | CR-008 demo source, UC-001/002/007/008 | Reproduced 5 unanswered, then 8/8 pass; 282 operations, 0 unanswered/stale/unexplained | IMP-21-demo-source.log |
| IMP-22 | autobyteus-ios/scripts/prepare-demo-web.sh --build; compare output to DemoWeb | cd1ba29615 | CR-008 compiled demo | Pass, “The demo answers all 282 compiled operations (handled or listed as unreachable).” Identical copy. | IMP-22-demo-build.log |
| IMP-23 | catalog, licensing, artifact hygiene, module cycles --ticket | cd1ba29615 | repository | Pass, 3631 tests catalogued; no new reciprocal pair | IMP-23-gates.log |
| IMP-24 | three merge sets and conflict resolution, ownership paths | f5f6300786 → 3e086fe96e + 6ef24ec75f | V14/26/27 | 13 common paths plus run-events conflict. Detector and Team execution feed application context; auto-approve excludes these runs. | IMP-24-merge.log |
| IMP-25 | isolated pnpm vitest selections as logged | 6ef24ec75f including narrow reruns on test edits | UC-001/002/004–007, V26–31, template | 267 + 198 = 465 distinct tests passing. First selection 266/267 before fixing one cleanup race; 2/2 clock and 19/19 typed tests on corrected files. | IMP-25-routing-apps.log |
| IMP-26 | web vitest and SDK node --test selections | 3e086fe96e (unchanged at 6ef24ec75f) | merge contacts: both pickers, catalog, demo, SDK actions | 57/57 web, 20/20 SDK | IMP-26-web-sdk.log |
| IMP-27 | prepare:source, SDK build, web typecheck and node scripts/typecheck.mjs (server) | 6ef24ec75f, timing in log | both projects | Pass: web/server production 0; 85/848 test errors match baselines after fixing mock signature and address type | IMP-27-types.log |
| IMP-28 | catalog, licensing, artifact hygiene, contract-dist, module cycles | 6ef24ec75f | integrated gates | 3641 files, all gates pass, 0 new pairs | IMP-28-gates.log |
| IMP-29 | prepare-demo-web.sh --build; diff copy | 6ef24ec75f | demo build with merged shared catalog | Pass, 282 compiled operations covered; copy identical | IMP-29-demo.log |
| IMP-30 | isolated Chrome 159 built SDK picker, synthetic result | 6ef24ec75f | UC-006 picker preselection and manual edit | Pass, High then Low, preserved speed fast, overflow 0 | IMP-30-picker.log, IMP-30-suggested.png, IMP-30-edit.png |
| IMP-31 | autobyteus-ts targeted Vitest | cf5b095013 | tag → native ingest → RawTraceItem | 18 passed | IMP-31-native.log |
| IMP-32 | strict frame regression then three contract package suites | cf5b095013 | AR-028, stream consumers | previous schema rejected details; now 30 + 40 + 12 passed | IMP-32-contracts.log |
| IMP-33 | E1 targeted server Vitest | cf5b095013 | writer, plain inputs, external storage, replay = live, strict projection, order | 162 passed across 14 files after updating one exact payload assertion | IMP-33-server.log |
| IMP-34 | focused Nuxt Vitest + web, localization and literal guards | cf5b095013 | V33–36, locale, old/malformed data, parsed and reopened rows | 49 passed; guards clean | IMP-34-web.log |
| IMP-35 | pnpm test:conversation-order --maxWorkers=1, isolated HOME | cf5b095013 | stream writer, live and reopened, Team/Org, failures and hand-over order | 85 passed | IMP-35-order.log |
| IMP-36 | prepared server and web type gates | cf5b095013 server, 6aeaec33ad web | production and test projects | zero production errors; unchanged test baselines 848 server, 85 web | IMP-36-typechecks.log |
| IMP-37 | catalog, licenses, hygiene; contract dist; ticket cycles | cf5b095013 first three, 6aeaec33ad dist/cycles | packaging and imports | Pass, 3 contract builds clean, no reciprocal folder pair added | IMP-37-gates.log |
| IMP-38 | real Nuxt notice markup, offline Chrome 159 | 6aeaec33ad | desktop en, phone widths en + zh-CN; original disclosure | Pass, no horizontal overflow | IMP-38-render.log, IMP-38-*.png |
| IMP-39 | targeted segment and both localization guards | 6aeaec33ad | SR-023 node fallback line in both locales | 31 passed (recheck of IMP-34 subset); both guards clean | IMP-39-copy.log |
| IMP-40 | Nuxt Vitest regression then notice, adapter, thinking menu and controls | bfcb8c311a | CR-009 | Failed as reported before; 63 passed after | IMP-40-thinking.log |
| IMP-41 | scoped Nuxt mount and offline Chrome at 960/390 | bfcb8c311a | Claude enable + effort, non-thinking tier, en/zh-CN | Pass, no overflow or browser errors | IMP-41-render.log, IMP-41-*.png |
| IMP-42 | prepared type gates, catalog, licensing, hygiene, web/localization guards, --ticket cycles | bfcb8c311a | repository gates | Pass; 0 production errors; test baselines unchanged | IMP-42-gates.log |
| IMP-43 | shipped prompt red/green, built-in bootstrap and router unit tests in isolated HOME | f301806af8 | DEC-026 recording, summary, edits, reader instruction and tools | Previous template failed the new check; 41 passed after | IMP-43-router-template.log |
| IMP-44 | both prepared typecheck gates, licensing, hygiene, catalog; cycles --ticket | f301806af8, cycles at a68416cb36 | packaging, imports and type baselines | Pass, no new errors or reciprocal pairs | IMP-44-gates.log |
| IMP-45 | shipped prompt and two real request-text guards red/green, built-in and router tests in isolated HOME | 7f129d6645 | CR-011 read-first procedure and reminder for both paths, deadlines | 3 guards failed before; 43 passed after | IMP-45-read-first.log |
| IMP-46 | both prepared type gates, catalog, licensing, hygiene; scoped graph diff | 7f129d6645 | package checks | Pass; unchanged baselines, reuse IMP-44 cycles | IMP-46-gates.log |
| IMP-47 | E1 server Vitest (selection in log) | 3d50404ebb; repeated at ec1471f43c | router learning, queue, proposal log, settings, materializers and delegation | 356 passed in 32 files, both cold and silent stored at +595 s | IMP-47-routing.log |
| IMP-48 | Settings and picker, mobileBuildChecks, mounted edits and offline Chrome inspection | 3d50404ebb | Settings, demo source, UX | 52 passed; two locale mounts; 960 en and 500 zh-CN inspected | IMP-48-settings.log + PNGs |
| IMP-49 | source-schema codegen check and compiled demo | 3d50404ebb | GraphQL + phone packaging | byte match, negative check, 283 compiled operations accounted for, identical copy | IMP-49-graphql-demo.log |
| IMP-50 | package typechecks, guards and ticket cycles | 3d50404ebb → ec1471f43c | architecture and package gates | type baselines unchanged, no new reciprocal pair after injection | IMP-50-gates.log |
| IMP-51 | focused server Vitest (6 files) | cf52d36df1 | app picker, interrupted proposals, history, clock, recorder, Studio construction | 41 passed, including V50/51 | IMP-51-picker-and-restart.log |
| IMP-52 | prepared type gates, repository checks and ticket cycles | cf52d36df1 | server + web, structure | both baselines held; no new pair | IMP-52-gates.log |
| IMP-53 | server Vitest (32 files) | 3792f515e5 | V52–55, tools, reports, validation, composition, queue | 226 passed | IMP-53-runtime-discovery.log |
| IMP-54 | prepared type gates, project guards, ticket cycles | 3792f515e5 | type, catalog and boundary checks | both type baselines held; no new reciprocal pair | IMP-54-gates.log |
| IMP-55 | regression guards then focused Vitest (8 files) | ba527330e5 → 031f78f898 | CR-012/013, V37', V52; start and switch procedures | 3 expected failures with old instructions; 73 passed with fix | IMP-55-request-procedure.log |
| IMP-56 | both type gates, project guards, ticket cycles | 031f78f898 | type, catalog and boundary checks | both type baselines held; no new reciprocal pair | IMP-56-gates.log |
| IMP-57 | focused Vitest (3 files red, 6 green) | 3bf583cf1d → 6f565ebc55 | reopened CR-012, V37'', template, both leads, queue and clock | 3 expected failures then 39 passed | IMP-57-cold-learning.log |
| IMP-58 | type gates, project guards, ticket cycles | 6f565ebc55 | type, catalog and boundary checks | both type baselines held; no new reciprocal pair | IMP-58-gates.log |
| IMP-59 | focused Vitest (1 file red, 22 green) | 1aa6a80e9f → 69e2f9795e | CR-014 restore, interruption, stop, disable, replacement, deadline | 2 expected failures then 198 passed | IMP-59-router-recovery.log |
| IMP-60 | type gates, project guards, ticket cycles | 69e2f9795e | type, catalog and boundary checks | both type baselines held; no new reciprocal pair | IMP-60-gates.log |
| IMP-61 | focused Vitest (3 files red, 18 green) | 5fba9907eb → aec677fac3 | SR-033 CR-012, template and both notice paths | 3 expected failures then 140 passed | IMP-61-record-lessons.log |
| IMP-62 | type gates, project guards, ticket cycles | aec677fac3 | type, catalog and boundary checks | both type baselines held; no new reciprocal pair | IMP-62-gates.log |
| IMP-63 | contracts build, asset copy and focused Vitest | d5cf43c736 + e56006fa49 | SR-034 skill installation, refresh, request, catalog, scope, workspace | exact copy, 10 bootstrapper + 193 other passes (25 files total) | IMP-63-router-skills.log |
| IMP-64 | type gates, project guards, ticket cycles | e56006fa49 | type, catalog and boundary checks | both type baselines held; no new reciprocal pair | IMP-64-gates.log |
| IMP-65 | asset copy and focused Vitest | 2e8720396e | SR-034a step 1 guard, template and startup mirror | only the intended skill hash changed, 15 passed | IMP-65-skill-read.log |
| IMP-66 | type gates, project guards, ticket cycles | 2e8720396e | type, catalog and boundary checks | both type baselines held; no new reciprocal pair | IMP-66-gates.log |

IR-019: both prepared typecheck scripts ran serially at low priority. Production zero, unchanged test baselines. Same six cycle dispositions as IR-018. Two files +3/−3; only production file 22 nonempty lines. No import or frontend delta, no codegen/demo or full-suite rerun. Target update not integrated.

IR-018: both prepared typecheck scripts ran serially at low priority under load. Production zero, unchanged test baselines. Same six cycle dispositions as IR-017. Nine files +134/−61; largest production file 62 nonempty lines, no delta >220. Target update not integrated. No repeat of UI/demo, codegen or full suites: no frontend/operation delta. Use rebuilt hosts for the live reruns below.

IR-017: both prepared typecheck scripts ran serially at low priority while load >20. Production zero, unchanged test baselines. Same six cycle dispositions as IR-016. Four files +24/−18; largest production file 61 nonempty lines, no delta >220. Target update not integrated. No repeat of UI/demo, codegen or full suites: no frontend/operation delta. Use rebuilt hosts for the live reruns below.

IR-016: prepared typecheck scripts serial at low priority while load >20. Production zero, unchanged test baselines. Same six cycle dispositions as IR-015; no import change. Five files +138/−27, largest production file 293 nonempty lines, no delta >220. Target update not integrated. No repeat of UI/demo, codegen or full suites: no frontend/operation delta. MR-09 unchanged.

IR-015: both prepared typecheck scripts ran at low priority while load >20. Production zero, unchanged test baselines. Cycle output identical to IR-014 except hashes; same six dispositions. Four files +13/−8, largest production file 60 nonempty lines, no delta >220. Target 4e0cf3e49e not integrated. No repeat of UI/demo, codegen or full suites: no frontend/operation delta. Use rebuilt hosts for the live reruns below.

IR-014: both prepared typecheck scripts ran at low priority while load >20. Production zero, unchanged test baselines. Cycle output identical to IR-013 except candidate hash, same six dispositions. Eight files +36/−16, largest production file 60 nonempty lines, no delta >220. Target 074271268c not integrated. No repeat of UI/demo, codegen or full suites: no frontend/operation delta. Use rebuilt hosts for the live reruns below.

IR-013: both prepared typecheck scripts ran at low priority while load >20. Production zero, unchanged test baselines. Same six cycle groups and dispositions as IR-011/012, no new folder edge in the delta (structural port; no available-agent-runtimes → launch-preferences). 26 files +187/−141, largest production file 445 nonempty lines, no delta >220. Target 074271268c not integrated. No repeat of UI/demo, codegen or full suites: no frontend/operation delta; live tests and rebuilt hosts downstream.

IR-012: reused unchanged prepared dependencies from IMP-50, ran both package typecheck scripts directly at low priority while load >20. No production errors. No new import edges in production; six cycle groups identical to IR-011 below and same dispositions (target now 7570ade7f8, not integrated). Five files +141/−23; largest production file 445 nonempty lines, no delta >220. Inspected startup order and card reads. No new live, demo, GraphQL, or full-suite runs: no operation or frontend delta, broader verification downstream.

IR-011: cycle gate first reported agent-collaboration/execution → agent-execution/backends on 3d50404ebb; removed by injecting the bound via composition, preserving the actual runtime lookup and the one callBoundOf definition. Final check ec1471f43c: retain six groups with the same dispositions as IR-006 below. Server file group still 403→415; server groups 77/243/276 unchanged; depth 3 composition → backend owns the injection and adds no back edge. Web groups 95→96 and 109→110 still the delegation-card service. No new reciprocal pair. Scope 60 files, +630/−235, no hand-written production file >500 nonempty lines or >220 changed in this delta. Early test edits missed one spread fixture and installed the settings spy after constructing the router; corrected before the green runs. Operations and web unchanged after 3d50404ebb.

IR-010: two production files, three specs (+17/-8); no contract changes. Reused the IR-008/009 dependencies; Nuxt inputs and package configuration unchanged. Retain all six cycle dispositions from IR-006; no import changes. IMP-44 graph reused, not rerun at host load 636.58. Git diff --check clean. The unit checks establish instruction content and delivery, not model compliance.

IR-009: template and unit assertion only (+7/-3). Reuse unchanged IR-008 dependencies and guards. Six cycle findings have the same dispositions as IR-006; reports match IMP-42 except candidate. Separate UL-23 test and evidence commits by API/E2E are not implementation changes. No live validation claim. The former consent scenario in API-REV-004 is historical only.

IR-008: retain IMP-37's six cycle dispositions above the same 9498dbb4fc base; the reports differ only by candidate hash. No new reciprocal pair. Source delta: two production files (+23/-6), one segment test (+10); below size limits. Reuse IMP-31–39 for unchanged behavior, including the native, server and replay paths. The change only consumes already-present keys. No generated surface changed. Prepared dependencies reused as in IMP-36.

IR-007: 26 handwritten non-test source paths, 182 added + removed lines combined, maximum 48 changed lines in one (runtimeSwitchNotice.ts), longest 395 nonblank (collaboration-agent-presentation-adapter.ts). git diff --check clean. The contract test rejected the field against the previous tracked dist; IMP-32/37 validate the updated schema and dependent builds. Reused unchanged application SDK outputs and Prisma generation; prepared the three touched native modules with the TS build project and ran both real typecheck scripts with Nuxt prepare, not full product builds. Initial Nuxt setup reported missing untracked SDK dist; restored IR-006 outputs, repeated the focused tests without setup errors and moved the copies out afterward. Conversation-order emits its existing synthetic missing-manifest / Vue inject warnings, with no failed checks.

IMP-37: origin/personal had advanced to f16a53a1cc, merge-base 9498dbb4fc; ticket mode only. Retain the six groups for the same reasons documented in IR-006 below (same memberships, no new notice-group dependency). The new notice helper imports the existing localTime formatter already used by TurnFailureSegment. Delivery checks the integrated tree again.

IR-006: integrated cycles, target and base origin/personal 9498dbb4fc, HEAD 6ef24ec75f. Retain all six findings. (1) Server file group 403→415: proposal and recorder ports, shared switch target, pending notices and tools; the new target's outgoing imports are type-only. No model-routing dependency on app orchestration, no run-events → model-routing or collaboration → remote/compositions import. (2–4) Server folder groups 77, 243, 276 unchanged: the typed preference, report, notice and routing inputs and runtime composition keep the same owners. (5–6) Web depth 2 and 3 grow by services/delegationCard as in IMP-09. Host service 499 nonblank lines; new mapping in conversation-switch-target.ts. No new persistence or migration.

IMP-25 cleanup diagnosis: both clock assertions reported storedMs 35000. The late-start case released the simulated agent but removed its temp folder before the shared startup finished writing model-router-agent.json; ENOTEMPTY left precisely that file. Teardown now awaits the observed startup promises. No production timer or regression assertion changed. Initial failed fixture cleaned up.

IR-005: ticket mode target origin/personal 9498dbb4fc, base 940936fd26, candidate cd1ba29615. Same six dispositions as IMP-09 (identical to IMP-20 from tool line onward). No merge. 259-line manifest, +7/−1. No operation text, generated types or typed code changes; reuse IMP-06/12/20 for unaffected code, not for new downstream tests. No repeat codegen or typecheck on this manifest-only delta. Cumulative tests and integration checks remain downstream. No runtime, schema, persistence or architecture change.

IR-004: ticket mode target origin/personal fffc6a9fa7, base 940936fd26, candidate cb7ab28b17. Same six dispositions as IMP-09 (report identical to IMP-17 except candidate). No merge. Scope and classification confirmed; no changes to UI, public interface, persistence or schema. Reuse earlier unaffected gates. The one in-flight turn rule remains: expiry ends the request, not the shared agent startup or an already posted turn. No file-size exception or new follow-up. Local checks only.


IR-003: no merge. Unit runs with disposable HOME and no live variables. Initial collection of the new test lacked application SDK dist; restored unchanged local prepare:source outputs from IR-002 before red/green. No full builds or paired-node probes under host load. Ticket cycles target origin/personal fffc6a9fa7, base 940936fd26, candidate cddaee5128, identical six findings/dispositions to IMP-14. No imports, wire, persistence, runtime settings or UI changes; reuse unaffected web and codegen gates. Handwritten source stayed below guardrails. No new architecture risk, design change, exception or follow-up. Large / High, return to Code Review for CR-006.


IR-002 checks IMP-10–13 used the changes before commit (only docs and one blank line excluded). IMP-14 ticket mode, target origin/personal fffc6a9fa7, base 940936fd26, HEAD 88ee610ef6: identical findings to IMP-09, same six dispositions. Reuse earlier unaffected checks including GraphQL, localization and other rendered states. No merge.


IMP-09: ticket only, origin/personal fffc6a9fa7, base 940936fd26, candidate 1f13cee44d. Dispositions (first four cover IMP-02 as well):
1. Server file group 402→407: retain. Pending/notices cross-links are type-only constructor ports; runtime tool resolution and discovery refusal rendering reuse existing platform tooling, not a second peer service.
2. Server depth 1: retain report/launch-preference type imports in remote-collaboration, no runtime dependency for them.
3. Server depth 2: retain composition, tool, API and typed service/validation edges. Same membership, dependencies go through the feature ports.
4. Server depth 3: retain scoped execution and discovery ports; same membership, no new reciprocal pair. Shared launch types extracted into router-choice.ts, avoiding a direct domain cycle.
5. Web depth 2: retain services/delegationCard. Conversation uses one GraphQL client adapter, not its own Apollo or duplicated report.
6. Web depth 3: same addition; report/schema imports are types and the existing Apollo client is the runtime edge, no import back to the component.

IR-001 base merged after implementation began: No. Initial base refresh noted at top. Integration, cross-branch checks, broader live tests and executable coverage still required downstream; no contract-package change or release work here.

Build ordering: the initial final web typecheck overlapped the codegen prerequisite rebuilding autobyteus-ts/dist. The cross-package phase reported 470 errors including TS2307 for autobyteus-ts modules. IMP-06 records the isolated rerun after codegen; do not overlap these commands. Server typecheck prepares the untracked SDK dist directories.

## Frontend Rendered-Result Check

IR-019: Not Applicable. Agent-facing skill wording only.

IR-018: Not Applicable. Agent instructions and packaged skill data only; the existing Skills page lists catalog entries without any presentation change.

IR-017: Not Applicable. Agent-facing server instructions only, no visual change.

IR-016: Not Applicable. Server router lifecycle only; no frontend change.

IR-015/014: server instructions and tool text only. No UI, layout, operations or stored state transition. Both rendered notice strings tested at the server dispatch boundary.

IR-013: no UI change. The web still uses blocked, not exhausted. Server notice content tested at dispatch; no changed component, style, or layout.

IR-012: no frontend changes. Existing picker, loading and fallback states, no new copy or layout. Built-host observation of the changed wait and restart paths is downstream.

IR-011: IMP-48, production SFC with test-owned status and mutations. Verified whole minutes, successful edit and error restoration, and hidden state without a launch. Inspected selected 20 and keyboard focus in isolated Chrome on [English, 960](evidence/IMP-48-960-en.png) and [Chinese, 500](evidence/IMP-48-500-zh-CN.png); labels wrap, values align, no overflow. Numeric keyboard typeahead changed both to 21. Mounted interaction and offline browser layout are separate checks, not a live connected Studio. API/E2E still needs real persistence and a refreshed screen.

IR-010: not applicable. Agent-directed instruction and request copy only, no frontend change. The posted plain system notices and their tool contract are checked in IMP-45. No new UI or browser claim.

IR-009: not applicable. Only an internal built-in prompt and its source assertions changed. No frontend or wire delta; the natural-language conversation outcomes are for V32.

IR-008: [IMP-41](evidence/IMP-41-render.log), repeated IMP-38 with the Claude toggle, effort and fast service tier. Inspected [desktop](evidence/IMP-41-960-en.png), [phone](evidence/IMP-41-390-en.png) and [zh-CN](evidence/IMP-41-390-zh-CN.png). “thinking on, high” and “思考强度 开、high” each read as one setting group before the separate service tier. No raw enabled key, duplicated thinking heading, clipping, horizontal overflow or browser errors. Full message opens by click and closes by Enter. Isolated Nuxt markup in Chrome, not a live runtime journey.

IR-007: [IMP-38](evidence/IMP-38-render.log) inspected the actual mounted notice output under app Tailwind, scoped component and phone styles in Chrome: [desktop](evidence/IMP-38-960-en.png), [phone](evidence/IMP-38-390-en.png), [Chinese](evidence/IMP-38-390-zh-CN.png) and [expanded](evidence/IMP-38-expanded.png). One label per width, aligned muted row, readable from/to and setting emphasis; long identifiers wrap even at 390px. Click revealed the preface and exact continue text; Enter collapsed it. No preface still offers the original on a summarized notice. The fourth row without metadata retains its old body. No browser errors. Isolated DOM inspection of Nuxt-mounted rows (no full dev server under load); no live transport, physical phone, or app-shell coverage claimed.

IR-006: IMP-30 at 390×500 with the real SDK picker and stylesheet, synthetic options. Inspected loading → Suggested GPT B on Codex App Server, Thinking High despite the Low model default, submit; opened Thinking, selected Low, submitted again. Both submitted payloads kept the other setting (speed fast). Labels and buttons fit, no horizontal overflow or clipping, readable model badge and clear primary action. English/light, fixture only, not a live SDK journey. Main-product picker merge uses the same component states as IMP-07, shared catalog mapping covered by IMP-26.

IR-005: Not applicable. Build-time coverage metadata only; no rendering, interaction or demo fixture changed.

DEC-013, contract §§ 4–5 and design V1/W1/W3/W5. Used Nuxt dev on IPv4 loopback, disposable HOME/page, real Vue components, deterministic Apollo responses, stub health and catalogs, no running desktop session touched. A two-member delegation to docker with Sonnet/high and GPT 5.4 shows the standard RunSettingsCard and mobile choice sheets/model-setting rows. In Chrome:
- 960×1160: inspected spacing, hierarchy, proposed choices, loading → reason on poll, toggled Auto-approve (aria-checked true), submitted Sonnet, started team-42.
- 390×830 mobile route: inspected long title wrapping, peer settings, full-width actions and no horizontal overflow. Opened model sheet and selected; simulated Sonnet blocked on Start, saw refusal, cleared only stale selection, Start disabled, then Cancel.
- Fixed non-editable peer settings, local catalog filtering on phone, unclear approval copy and stale options after refusal. Unit tests cover settings edits and preservation of incomplete phone selection across polling. Disposable page removed. Nuxt logged duplicate auto-import warnings and transient app-manifest pre-transform warnings during dev startup; controls rendered and completed, no page error in captured interactions.
- Limits: English/light only for direct inspection, local failed-picker fixture has no local thinking schema, no visual verification of Chinese/dark, keyboard-only, all failure variants or full conversation navigation. Check those and actual backend synchronization downstream.

IR-002 IMP-13: on a disposable Nuxt page with a simulated task-Team binding under standalone parent, real activeContextStore and TurnFailureSwitchPicker, a local Apollo fixture returned a result only for agent_team/task-team, worker, turn1. At 720×340 inspected ASKING and the subsequent proposal; clicked Switch and continue. Both reads used task-team rather than parent. No UI layout change. Test-only page, server and home removed. This is not a two-node or live provider test.

## Downstream Coverage Hints / Suggested Scenarios

IR-019: use the updated skill for UL-16/31 cold and UL-23 on Sonnet 5.5 with synthetic journals. Confirm the API/E2E checkout accounts for skill loading: at 2e8720396e the committed checkCold still checks calls[0] for the missing knowledge file. A successful skill load may precede that read. No change to this API/E2E-owned check in IR-019.

IR-018: after source review, on rebuilt hosts verify UL-03 prompt catalog and rerun UL-16/31 cold and UL-23 (DEC-033 Sonnet 5.5, synthetic journals). Verify installed skill equality and actual use, journal search and lesson write, proposal and subsequent reading. Check the ordered trace: checkCold currently expects tool call zero to be the missing knowledge file. A SKILL.md read may now precede that miss. Distinguish such a read from skipping knowledge; preserve search, write and saved-lesson evidence. No change to checkCold here.

IR-017: after targeted source review, rerun UL-16 and UL-31 cold on rebuilt hosts with Claude Sonnet 5.5 (DEC-033), synthetic indexed journals and unchanged checkCold. Verify the installed template and notice, successful search, matching lines, actual file write and saved lesson before proposing. Record call order including discovery. A qualifying miss returns to Solution Designer for the founder decision in SR-033.

IR-016: on a rebuilt host run MR-09 alone then with MR-02. Assert interrupted fallback and a successful very first post-crash delegation reaching the restored CLI. Recheck SR-028 stop/disable/replace with both posted and waiting calls. API-REV-009 already recovered F-771-07 on Sonnet 5.5.

IR-015: rerun UL-16, UL-23 × 3, UL-31 on rebuilt hosts with the revised first line AND built-in template. Use DEC-033 Claude Agent SDK sonnet, canonical claude-sonnet-5-5, synthesized indexed journals only. Verify search_memory immediately after the cold miss, journal read and saved lesson before discovery. Check the focused read, warm reuse, second turn and remaining time. Earlier passing live results cannot prove the new wording.

IR-014 priority: UL-16 first with a fresh router, no knowledge file and a synthesized indexed journal. On a rebuilt host with current template, verify read attempt, search_memory, journal read, recorded lesson, full list, focused read on proposed runtime and answer in that order. Repeat three fresh guarded V32/V52 trials, confirming the completed settings result and the proposal occur on the same turn; a full list alone is not evidence. Then resume API/E2E's remaining list. No live result claimed here.

IR-013: rebuild Studio and reinstall the template. Repeat request-sensitive built-host checks for delegation and usage-limit prompts (UL-16 and guarded V32 as applicable). V52: verify tool use without a prefilled list, focused settings and a memory-only mark on the owning node, including a peer read. V53: refused choice with reset, corrected answer same ID. V54/55: after explicitly continuing or delegating on an exhausted-only model, unrelated terminal errors do not become usage limits. Time is still measured from the original failure, including discovery calls. No live or peer sign-off by implementation.

IR-012: on a rebuilt Studio, open a picker 20 s into a 10-minute window. Delay the proposal beyond the next 60 s: verify interim history at the cap, continued asking on the main card, then the later pick on reopening (V50). Restart with open and settled turns and verify restart reason plus current history without waiting, a settled null remains empty, and no duplicate completion after a second restart (V51). Use synthesized runs only.

IR-011: API/E2E should update old timing and earlier-switch text assumptions in its built-host specs (especially MR-03/04 and UL-14/16/21/23; old 35/40 s and single proposal-line counts no longer apply). Use the 1-minute setting for shorter timed runs, 55 s due, 60 s card. Verify cold autonomous journal learning from synthetic data, same-conversation reuse, 3 guarded V32 trials, no-file behavior and queue close/drop. Verify app picker and open card before/after a setting edit, restart with asking only, old peer and both caller classes. No claim of live model compliance from template tests. Preserve V33–36 checks and W18. The integration target advanced to 0c6fd3a63b; no merge in this round.

IR-010: first repeat UL-23 on **three** fresh isolated nodes with synthetic journals. Require the search, saved lesson and disclosure, and a completed fresh turn with a successful file read returning the lesson before propose_runtime_and_model each time. Run UL-16 on a rebuilt host too: verify the no-file path still proposes within budget. API-REV-005 notice/legacy evidence remains applicable to unchanged paths. Continue remaining API work per that report.

IR-007: V33–36 on rebuilt packages, auto-approval with router, history and node fallback; inspect both switched-to-native and switched-to-external histories at reload, member and standalone, desktop and phone, local reset or unavailable, expanded hand-over and original input. Compare a manual Continue and pre-change notice as controls.

Verify the design’s V scenarios and W1–W18 as applicable, especially late classification, elapsed 35/40 s, non-system application vs root, changed settings and person attribution, deleted run, stopped Org restore, two screens, interrupted Start, missing peer model, and one router request for uncovered Team members with auto-approve off. Confirm W18 same-node remains immediate.

## API / E2E / Executable Coverage Investigation And Execution Still Required

After independent review, recheck the application page and standalone switch scenarios on rebuilt hosts, including V14/V19 and V26–31: proposal only with auto-approval, agent and member identity, settled router settings, history when off, switch attribution and standalone history. Run UL-23 V32 three times on rebuilt hosts with synthesized journals only (71cde03130). Each time verify search_memory, saved lesson, short disclosure to the user on that turn, then a completed fresh router turn with a successful file read before the proposal. Missing evidence in any run is not a pass. Repeat UL-16 on the updated prompt. No real user journals or host data. Check remaining cross-branch paths, updated tool exposure, phone and desktop cases against the API/E2E plan. Fresh-release build and live checks are not claimed here. No release authorized.
