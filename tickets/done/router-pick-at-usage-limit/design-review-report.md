# Design Review Report — the router's pick at a usage limit (autobyteus-771)

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (Approved; DEC-001…DEC-019, UC-001…UC-008)
- Upstream Investigation Notes: `investigation-notes.md` (G-01…G-13, H-01…H-08); evidence J-01…J-06 in design-spec § SR-010
- Upstream Solution Revision Record: `solution-revision-record.md` (SR-001…SR-034)
- Reviewed Design Spec: `design-spec.md` at `SR-034` (delta: § SR-034, DEC-034: a small agent.md and two skills; SR-033 was wording, not sent for review). Before it: `SR-032` (answers AR-036; on SR-031's port). Before it: `SR-030` (delta: § SR-030, DEC-032: the request states only the need; the router reads `list_available_agent_runtimes` itself). Before it: `SR-029` (delta: § SR-029, CRR-016 caveats; DEC-031). Before it: `SR-028` (delta: § SR-028, DEC-030, a configurable limit; on top of § SR-027's timed structure, which withdrew SR-025 C and SR-026). Before it: `SR-025` (delta: § SR-025, DEC-027 and DEC-028, with the founder's step-1 wording addition; SR-023 and SR-024 are wording and requirements only). Before it: `SR-022` (delta: § SR-022 replaces § SR-021's data contract rows and file table). Before it: `SR-021` (delta: § SR-021, DEC-025: the person sees an automatic switch). Before it: `SR-020` (delta: § SR-020, DEC-024: the router learns from the work journals when asked; template text and config only). Before it: `SR-019` (delta: § SR-019 answers AR-025 and adds DEC-023, the router's tools). Before it: `SR-018` (integration with autobyteus-844, merged first; DEC-022). Before it: `SR-016` (delta: § SR-016 replaces § SR-015's receiver, Time, Files and Validation bullets; § SR-015's peer contract, card and records bullets stand), on top of SR-014, which passed in ARCH-REV-006. Behaviour authority: `docs/model-routing-contract.md` (§ 2 `not_configured`, § 5 rule 3 and the table, updated for DEC-019).
- Supplemental Task Artifacts Reviewed: `handoff-architecture-review.md`, `follow-ups.md`, the earlier spec copies (history)
- Relevant Solution Revision IDs:
  - `SR-009` (answers ARCH-REV-002);
  - `SR-010` (UC-007 delegation card, DEC-016; folds my early notes);
  - `SR-011` (DEC-017: `availableAgentRuntimes`, `list_available_agent_runtimes({node})`, `runtime_model` with `node`);
  - `SR-012` (answers ARCH-REV-003; consistency check; DEC-018; UC-008);
  - `SR-013` (answers ARCH-REV-004: `DelegationNotices` ports);
  - `SR-014` (answers ARCH-REV-005: `noticeTargetOf` per root kind; J-06 corrected);
  - `SR-015` (DEC-019: on another node, its router decides a start only when it is configured and auto-approve is on there; otherwise the delegation card shows that router's proposal);
  - `SR-016` (answers ARCH-REV-007: the proposal comes from `CollaboratorLaunchResolver` step 3; the contract's "Start" row says "on this node");
  - `SR-017` (DEC-021, contract text; no design change reviewed here);
  - `SR-034` (DEC-034: `answer-runtime-request` and `learn-routing-knowledge` skills, `skillScope: CONFIGURED`, the request text names the skill; no code path; acceptance DEC-033, Sonnet 5.5);
  - `SR-032` (AR-036: `blocked` stays the reader's; new `AvailableModel.exhausted?: {until}` from the memory; R-16, the explicit-choice check and the web read `blocked` only by stated decision; the tool text and agent.md show both; V52'', V54, V55);
  - `SR-031` (AR-035: the runtime report marks memory-exhausted models `blocked` through an optional structural `exhaustion` dependency, passed by `agent-runtime-status-composition.ts`; V52');
  - `SR-030` (DEC-032: "Usable now" removed from the request; the answer check kept; agent.md step 2; V52, V53);
  - `SR-029` (DEC-031: the app picker's settled read waits at most 60 s; the startup repair of open proposal lines; V50, V51);
  - `SR-028` (DEC-030: `AUTOBYTEUS_MODEL_ROUTING_TIME_LIMIT_MINUTES`, default 10, range 1–30, every request; `askUntil` stored at open; `callBoundOf`, `TRANSPORT_MS`, `START_MS`, floor `MIN_ROUTING_MS`, `answerWithinMs`; AR-033: no studying after answering, "Answer within N minutes"; V37'', V37''', V46…V49);
  - `SR-027` (DEC-029: 180 s budget, 175 s due, 180 s card window, 200 s peer start bound; the usage-limit clock from the failure; the asking state timed again; the queue drop kept; the app read waits up to the window; agent.md "about 3 minutes; answer in time, continue studying after"; V37', V39', V42', V43', V45');
  - `SR-026` (withdrawn by SR-027; AR-029 option (a): `agentToolsCallBoundOf`, `START_MARGIN_MS`, `routingEndsAt`, `answerWithinMs`; AR-030; V42b, V43b, V45);
  - `SR-025` (DEC-027: the request drops the platform-gathered history, and the router learns by its instruction; DEC-028: no time limit, a stored asking state, the queue without deadlines, the same-node start bounded by the tool call, the peer start bound = the tool-call bound, the app read 60 s; V37…V44);
  - `SR-022` (answers ARCH-REV-012: opaque `details` on the generic notice tag; the spine drawn through live, native trace, external trace, replay and web; persisted transition stated);
  - `SR-021` (DEC-025: notice metadata `runtime_switch` carried to `SystemTaskNotificationSegment.runtimeSwitch`, one localized line; V33…V36);
  - `SR-020` (DEC-024: one knowledge file `model-routing-knowledge.md` in the router's semantic memory, named only in its instruction; `search_memory` added; agent.md says how to learn from the journals; contract § 6; V32);
  - `SR-019` (AR-025: `ConversationSwitchSources = {runtimes, proposals, switchRecorder}` with a Studio and a standalone binding; DEC-023: `run_bash` for the router);
  - `SR-018` (844 merged first: the app picker's suggestion from `SwitchProposals.settledProposalFor`, roots per binding kind, `PersonSwitchRecorder` in the app continuation service; DEC-022).
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-022`
- Current Review Round: `22` (a delta review of SR-034)
- Trigger: SR-026 (`handoff-architecture-review.md`, "Round SR-026"), answering ARCH-REV-014. During the review the user gave two decisions in my session: "Let's make the router still have time limit like 3 minutes", then "Just make it longer because earlier but needs time to learn, and make the time able to be configured".
- Prior Review Round Reviewed: `21` (`ARCH-REV-021`, Pass at SR-032)
- Latest Authoritative Round: `22`
- Current-State Evidence Basis:
  - Same worktree and base `a3492e07f0`.
  - Module graph carried from ARCH-REV-001, with new pairs checked: `remote-collaboration → model-routing` 4 edges, reverse 0; `remote-collaboration → agent-collaboration` 53, reverse 0; `api → agent-collaboration` 20, reverse 0.
  - Code opened for SR-034 (files written at the founder's word, uncommitted):
    - `built-in-agents/templates/model-router/`: `agent-config.json` (`skillNames` both, `skillScope: "CONFIGURED"`, `toolNames` unchanged), `skills/answer-runtime-request/SKILL.md`, `skills/learn-routing-knowledge/SKILL.md` (frontmatter `name` and a description naming the Model Router).
    - `built-in-agent-bootstrapper.ts`: `syncDirectoryMirrorFromTemplate(templateDir/skills → agentDir/skills)`.
    - `scripts/copy-build-assets.mjs:8-9`: the templates are copied to `dist`.
    - `skills/services/skill-discovery.ts` `getAgentSkillLocations`: `agents/*/skills/*` is listed.
  - Code opened for SR-032:
    - `remote-collaboration/inbound/available-agent-runtimes-answer.ts` and `peer-client.ts`: no strict model shape, so older peers ignore `exhausted`.
    - `agent-tools/agent-runtimes/list-available-agent-runtimes-contract.ts:13`: the tool's description tells every agent "A model that cannot run now has blocked: {by, until}" and says nothing of `exhausted` (AR-037).
    - `runtime-choice-check.ts`: the only server module that imports `AvailableModel`'s shape for a check.
  - Code opened for SR-031:
    - `launch-preferences/launch-usability-check.ts:7`: `launch-preferences → available-agent-runtimes` exists. The structural port avoids the reverse import; no cycle.
    - `compositions/agent-runtime-status-composition.ts:58-64`: the report's construction.
    - `model-routing-composition.ts:14`, `run-events-composition.ts:27`: compositions → launch-preferences exists.
    - `launch-preferences/launch-fallback-ports.ts:36-41`: `PROCESS_RUNTIME_EXHAUSTION` asks on each call.
    - **Other readers of the report's `blocked`:**
      - `compositions/run-events-composition.ts:73-77`, `configureModelBlockedReading` (R-16). Backends without a usage-limit signal classify a terminal error as a usage limit when the report says the model is `blocked`.
      - `agent-collaboration/runtime-choice/runtime-choice-check.ts:66-68`. The delegator's explicit `runtime_model` is refused when the model is `blocked`.
      - `launch-usability-check.ts:133-136,202-207`. Exhaustion is given "only while Model Routing is on (autobyteus-675 W5)", and `blocked` is read from the facts.
  - Code opened for SR-030:
    - `available-agent-runtimes/available-agent-runtimes-report.ts:9-52` (`ModelBlock {until, by}`) and `available-agent-runtimes-service.ts:118-133` (`blockByLimits`). A model is `blocked` only by the provider usage readers' exhausted limits.
    - `model-routing/services/fallback-chooser.ts:20-21,49-57`. `usableRuntimesNow` = not `blocked` **and** not `exhaustion.isExhausted(runtime, model)`.
    - The exhaustion memory is `PROCESS_RUNTIME_EXHAUSTION` (`launch-preferences/launch-fallback-ports.ts:39`), fed by usage-limit failures (`run-events/listeners/runtime-exhaustion-view.ts:46`; autobyteus-646 C-3).
    - `agent-tools/agent-runtimes/list-available-agent-runtimes-tool.ts` reads the report only; no `exhaust` reference in `agent-tools/agent-runtimes` or `available-agent-runtimes`.
  - Code opened for SR-027:
    - `model-routing/services/model-router.ts:252-266`. The queue entry's `send` returns `turnEnded`, and "the queue must still wait for the real turn to finish, even if its answer times out". The next request is sent only after the router's turn ends, and its deadline runs while it waits (`deadlineAt`, `expire`).
    - The peer bound comment (`peer-client.ts:66-72`) and the tool-call bounds (Codex `:18`, Claude `:13`): 180 < 200 < 3600.
  - Code opened for SR-025:
    - `model-routing/services/model-router.ts:225-301`.
      - `carry` arms the budget timer; the queue entry carries `deadlineAt` and `expire`.
      - `send` fails the session when the router's turn ends without an answer (`lifecycleObserver`, `turnEndedReason`). So "ends on the run's error or stop" already exists once the timers go.
    - `agent-execution/backends/codex/agent-tools-mcp/codex-agent-tools-mcp-materializer.ts:18,44`: `tool_timeout_sec: 3600` is the Codex client's bound.
      - No abort or cancel signal reaches the server's `delegate_task` handler (none found in `agent-tools/`).
    - `remote-collaboration/channel/peer-client.ts:66-72`: `PEER_START_REQUEST_TIMEOUT_MS` is documented as "under the runtimes' tool-call time-outs". Today B's routing (≤ 40 s) fits inside A's 50 s bound.
    - design-spec § SR-010: W7, "the peer start is not idempotent".
  - Code opened for SR-022 (each hop at the cited line, beside `preface`):
    - `agent-run-input-row-payloads.ts:21-22` (`prefaceOf`);
    - `runtime-memory-event-accumulator.ts:312-324`;
    - `external-runtime-memory-writer.ts:79-83`;
    - `raw-trace-record-normalizer.ts:82-83`;
    - `history-run-events.ts:86-88`, the same run-event payload as live;
    - autobyteus-ts `memory/models/raw-trace-item.ts:39,77,109-113,147-150,185`;
    - `agent-presentation-event.ts:142`;
    - `agent-presentation-message-projector.ts:38,81`. The frame is validated by `agentPresentationMessageSchema.parse`.
    - **`autobyteus-agent-presentation-contracts/src/agent-presentation-message-dtos.ts:137-140`: `SYSTEM_TASK_NOTIFICATION` is a `.strict()` zod object, and `autobyteus-web` depends on this package.**
  - Code opened for SR-021 (the notice's path, traced):
    - `run-events/listeners/usage-limit-listener.ts:166-182`. The notice is an `AgentInputUserMessage` with metadata `present_as_notice: {sender_id}` and `message_id`.
    - `autobyteus-ts/src/agent/message/present-as-notice-metadata.ts:1-30`. The tag "is generic: it carries no knowledge of what the notice is about", and `readPresentAsNotice` returns only `{senderId}`.
    - **Live:** `agent-execution/input/agent-run-input-rows.ts:43,52-53`. `inputRowEvents` builds the notice event from `{senderId, content, messageId, preface}` only, so other metadata is dropped here.
    - **Stored, native runtime:** `autobyteus-ts/src/agent/input-processor/memory-ingest-input-processor.ts:64-74`. `appendRawTrace({turnId, traceType: 'system_task_notification', content, senderId, sourceEvent, messageId, preface})` has fixed fields, and the metadata is not stored.
    - **Stored, other runtimes:** `agent-memory/store/external-runtime-memory-writer.ts`, `agent-memory/services/runtime-memory-event-accumulator.ts`, `agent-memory/services/raw-trace-record-normalizer.ts`, `agent-memory/domain/memory-recording-models.ts`.
    - **Replay:** `run-history/projection/transformers/raw-trace-to-historical-replay-events.ts`, `historical-replay-event-types.ts`, `history-run-events.ts`.
    - **Web:** `services/agentStreaming/protocol/messageTypes.ts`, `messageParser.ts`, `handlers/systemTaskNotificationHandler.ts`, `agentStreamMessageProjector.ts`.
  - Code opened for SR-020:
    - `agent-tools/memory/memory-tool-contract.ts:4`: `search_memory` exists, and its results point to journal files with absolute paths.
    - `agent-memory/services/agent-semantic-memory.ts:6-8,35`: every run is told its agent's semantic folder (N-14).
    - `built-in-agents/built-in-agent-registry.ts:3`: `autobyteus-model-router`.
    - `templates/model-router/agent.md:26-32`: today's knowledge paragraph. Line 32 limits writes only, so reading the journal files is allowed.
    - REQ-005 / DEC-011 hold: the file is named only in agent text, and no code reads it. DEC-024 replaces DEC-009/DEC-010's `routing.md` name.
  - Code opened for SR-019:
    - `model-routing/services/fallback-chooser.ts:99-107`. The dependencies are `{readNodeRuntimes, exhaustion, history, router.requestRuntimeChoices}`, which matches the standalone construction in § SR-019.
    - `model-routing/services/switch-proposals-binding.ts`. `configureSwitchProposals` / `requireSwitchProposals` throw when missing. There is no binding for `PersonSwitchRecorder`, which `run-events-composition.ts:113,156` returns by value.
    - `compositions/build-studio-server.ts:315,361,413`. The application services are built (line 315) before `startSwitching` (line 361), so Studio must find both at read time.
    - `built-in-agents/built-in-agent-bootstrapper.ts:94-113`: `agent.md` and `agent-config.json` are synced from the template.
    - `model-routing/services/model-router-agent.ts:121`: `autoExecuteTools: true`.
    - `built-in-agents/templates/model-router/agent-config.json`: today's `toolNames`.
    - `run_bash` is an existing tool name (`templates/daily-assistant/agent-config.json`).
  - Code opened for SR-018 (`origin/personal` `9498dbb4fc`, fetched):
    - `model-routing/services/conversation-switch-options.ts:8-17,37-80` (`ConversationSwitchSources.suggest`, `read`);
    - `application-orchestration/services/application-orchestration-host-service.ts:9,310-342`;
    - `application-agent-target-authorization-service.ts:140-155`. `authorizeConversation` returns `run: {agentRunId}` or `run: {teamRunId, memberRunId}`, so the root for each binding kind is available.
    - `application-run-binding-continuation-service.ts:196-240` (`switchAgent`, `switchMember`);
    - **`compositions/conversation-switch-sources-composition.ts:25-58`. Two hosts.**
      - `studioConversationSwitchSources` uses `PROCESS_FALLBACK_LAUNCH`.
      - `standaloneConversationSwitchSources` "composes no runtime report and no usage-limit switch … without a Model Router or switch records". It builds its own `FallbackChooser` with 844's dependency shape (`router.requestSwitch`, `switchRecords`).
      - It is used by `standalone-application-host/start-standalone-application-host.ts:82,315`.
    - Frontend SDK:
      - `agent-chat/agent-chat-switch.ts:126-134`: the picker loads on "Switch model";
      - `model-picker.ts:69-82`: it shows loading until the read returns;
      - `application-agent-conversation-client.ts:129-168`: no request timeout.
    - `agent-team-execution/services/team-flat-execution-callbacks.ts:93`: app Team members carry `applicationExecutionContext`.
  - In the 771 branch: `run-events/detectors/usage-limit-detector.ts:63` and `run-events-composition.ts:123-132` (`applicationOwned` → `propose`); `model-routing/services/switch-proposals.ts:50-105`; `person-switch-recorder.ts:37-43`.
  - Code opened for SR-016:
    - `remote-collaboration/inbound/remote-team-run-starter.ts:8-50`. It receives an already-resolved source and maps only `DelegatedRunStartError`. The receiver resolves the Team through `catalogTaskSourceOf` and catches the resolver's errors before `teams.start` (`remote-delegation-receiver.ts:66-74,92`). So the team starter really needs no change.
    - `agent-collaboration/collaborators/collaborator-definition-catalog.ts:45-50`. The resolver gets `fallback: PROCESS_FALLBACK_LAUNCH`, so `FallbackLaunchPort.fallbackLaunch(id, true)` is available on B's path.
    - `model-routing/domain/runtime-request.ts:65-75`. `RouterChoice` has `llmConfig` and `reason` for the suggestion.
    - `agent-collaboration/collaborators/collaborator-errors.ts:17-60` (`CollaboratorAddError` and its subclasses, where the new error goes).
  - Code opened for SR-015:
    - `agent-collaboration/collaborators/collaborator-launch-resolver.ts:90-200`. Step 3 is the start's router step: `router.openDelegation()`, then one `routing.route(...)` for every uncovered agent of the delegation. With the `defaults_only` base, a router failure throws `CollaboratorRouterFailedError`. The history pick for uncovered agents is `fallbackLaunches`.
    - `model-routing/services/model-router.ts:152-168`. `openDelegation` reads `readModelRoutingMode()` once and starts the delegation's 40 s budget (`ROUTING_BUDGET_MS`, line 29). `route` sends one start request (`startRequest`, `why: no_usable_default`) for all listed agents.
    - `model-routing/domain/model-routing-types.ts:78-99` (`DelegationRouting`, `ModelRouterPort`).
    - `model-routing/services/fallback-chooser.ts:33-38,110-175`. `FallbackRequest` is one agent with `why: UsageLimitReachedData`. `askRouter` sends `why: {kind: "usage_limit"}`, `launchContext: {kind: "switch", failed}` and `delegation: null`. `choose`'s `deadlineAt` is "the failure's time + 35 s".
    - `remote-collaboration/inbound/remote-delegation-receiver.ts:39,62-103`. The receiver calls the resolver and maps its errors to refusals: `CollaboratorNoDefaultLaunchError` → `NO_DEFAULT_RUNTIME`, `CollaboratorRouterFailedError` → `MODEL_ROUTER_FAILED`.
    - `remote-collaboration/channel/peer-client.ts:69` (`PEER_START_REQUEST_TIMEOUT_MS = 50_000`).
  - Code opened for SR-010/011:
    - `task-delegation.ts:140-205` (`toPeerRun`);
    - `remote-delegation.ts:25-75`;
    - `task-delegation-command.ts:46-55` (`TaskDelegationOutcome`);
    - `agent-tools/task-delegation/task-delegation-tool-serialization.ts:30-41`;
    - `member-task-capability.ts:14-71`;
    - `peer-run-state-notices.ts:1-40`;
    - `agent-work-journal/rendering/platform/message-tool-converters.ts:26,36`.
  - Code opened for SR-013:
    - `compositions/collaboration-root-resolver.ts:13-16` (`ResolvedRoot` includes `agent_org`);
    - `compositions/live-agent-root-of.ts:72-73` (`agentInputTargetOf` takes only `agent` / `agent_team`);
    - `agent-org-execution/container/live-agent-org-container.ts:100-118` (`unitRootOf(agentRunId, {restore})`);
    - `agent-org-execution/container/org-container-directory.ts` (Org agents have a `delegationSource`);
    - `build-studio-server.ts:405` (the continuation's `unitInputTarget`).
  - Code opened for SR-012:
    - `agent-collaboration/communication/cross-run-message-delivery.ts:33-35,117,127,166-169` (`CrossRunReceiverRoot`, `receiverRoot`, `restorability`);
    - `compositions/collaboration-composition.ts:290` (`receiverRoot` = `rootResolver.resolveOrRestore(run)?.root`);
    - `compositions/live-agent-root-of.ts:14,60-84` (`agentInputTargetOf(resolved: ResolvedRoot, …)`, `postNotice`).
    - Graph: `agent-collaboration → compositions` 0 edges, `compositions → agent-collaboration` 64.
  - Code opened for SR-009:
    - `agent-memory-location-service.ts:47-66`;
    - `failed-turn-continuation-composition.ts:12-45`;
    - `application-run-binding-continuation-service.ts:52`.

## Routing Classification Review

- Task size: `Large`. Architectural risk: `High`. Justified, and SR-010 adds a peer-contract change.
- Independent Architecture Review required by the classification: `Yes`.
- Classification evidence or correction required: none.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`. DEC-019 (founder, 2026-12-15) is clear: on B, the router decides a start only when it is configured and auto-approve is on. With auto-approve off, the card on A shows B's router's proposal. When B's router is not configured, off or failed, the card shows B's history pick. Same-node starts are unchanged.
- Approved requirements / intended behavior understood:
  - As before.
  - DEC-016: a remote start that cannot get a launch shows a card on the delegating node. The delegating agent is answered "waiting" at once and is told the run ID when the person starts it.
  - DEC-017: another node's runtimes can be read, and `runtime_model` can be used with `node`.
- Contract § 2, § 4, § 5 and § 7 checked against DEC-016 and DEC-017: consistent.
- Scope guardrail confirmed: same-node delegation is unchanged (W9). An explicit remote choice that B refuses gets no card (W12).
- Every prospective blocking `Design Impact` finding is traceable: `Yes`.
- Use cases missing from the design: none. DEC-017's own use case (an agent reads another node's runtimes and delegates with an explicit choice) is walked as W11 and W12, but it has no `UC-*` row in the requirements (AR-018, Low).
- Statements about existing code:
  - J-01…J-05 hold.
  - **J-06 does not hold for the use the design makes of it.** `peer-run-state-notices.ts` and `peer-run-members-notice.ts` send notices to the run's peer node (DN-1…DN-4). They do not post a system notice into the local delegating agent's run (AR-016).

| UC ID | UC Status | Design Alignment With Approved Intent | Approved Trigger / Contract And Current-State Evidence | Has Its Spines; Target Outcome / Path / Spine Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | Pass | Pass | Pass (AR-002 resolved) | Confirmed | — |
| UC-002 … UC-005 | as round 2 | Pass | Pass | Pass (AR-007 resolved) | Confirmed | — |
| UC-006 | New | Pass | Pass | Pass (an app Team member passes its Team root) | Confirmed | — |
| UC-007 | New | Pass | Pass | Pass: the waiting result is defined (AR-017); the notice rule is decided (AR-016); its delivery port is AR-019 | Confirmed | — |
| UC-008 (DEC-017; W11, W12) | New | Pass | Pass | Pass | Confirmed | — |
| UC-007 + DEC-019 (W13…W18) | Changed | Pass | Pass | Pass: one owner, the resolver's step 3 (AR-023 resolved) | Confirmed | — |
| DEC-027 / DEC-030 (SR-025 A, B; SR-027 structure; SR-028; V37'', V37''', V39', V42', V43', V45', V46…V49) | Changed | Pass: DEC-030 records the user's words verbatim. The values (10 min, 1–30) were decided by the Solution Designer within that direction, and the founder was informed (AR-031 resolved) | Pass | Pass: one derivation, each margin subtracted once, with a floor; no studying after answering (AR-033 resolved) | Confirmed | — |
| UC-001 / DEC-025, the automatic switch's notice (SR-021, V33…V36) | Changed | Pass | Pass | Pass: the spine is drawn in call order, and live and replay share one payload and frame path (AR-027 resolved) | Confirmed | — |
| UC-006 after 844 merged (SR-018, V26…V30) | Changed | Pass | Pass for the Studio host. **The standalone application host is a production path of the app picker that SR-018 does not walk** | Pass: Studio and standalone each bind `proposals` and `switchRecorder` (V26…V31; AR-025 resolved) | Confirmed | — |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope Are Clear? | Linked To Relevant Core Artifacts? | Internally Complete? | Consistent With Related Core Artifacts? | Status And Approval Applicability Are Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `docs/model-routing-contract.md` | Pass | Pass | Pass | Pass. The "Start" row now says "on this node" and points to "Not configured" for another node (AR-024 resolved) | Pass | — |
| `follow-ups.md` | Pass | Pass | Pass | Pass (FU-001 marked folded) | Pass | — |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment is present for the current task posture | Pass | § Task Design Health Assessment | — |
| Root-cause classification is explicit and evidence-backed | Pass | — | — |
| Refactor needed now / no refactor needed / deferred decision is explicit | Pass | `launchOptions` replaced by the general request (SR-011) | — |
| Refactor decision is supported by the concrete design sections or residual-risk rationale | Pass | — | — |

## Data Contract Verdict

| Record / Message | Each Field Has A Meaning, A Writer And A Reader? | Identities, Relationships And Lifecycle Are Explicit? | Each In-Scope Flow Walked Through It, With An Example Per Case? | Checked Against Existing Data And Real Dependencies It Relies On? | The Layers Above Follow It Without Mappings, Recomputed Facts Or Second Copies? | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| Switch proposal, switch record, `switchProposal`, mode | Pass | Pass | Pass (V1…V25) | Pass | Pass | Pass |
| `StartDelegatedRunRequest.launches` | Pass | Pass | Pass (W1, W11, W12) | Pass (J-01) | Pass | Pass |
| `needsLaunch[]` (+ `suggestion`) | Pass | Pass | Pass (W1, W2) | Pass (J-02) | Pass | Pass |
| `needsLaunch[].why = "auto_approve_off"`, `suggestion.proposedBy`/`reason`, refusal `AGENT_NEEDS_LAUNCH` (SR-015) | Pass | Pass | Pass (W13…W15) | Pass | Pass | Pass |
| `DelegationRouting.autoApprove`, `CollaboratorNeedsLaunchError` (SR-016) | Pass (writer `openDelegation`, reader step 3; writer the resolver, reader the receiver) | Pass | Pass (W13…W18) | Pass (`RouterChoice` has `llmConfig` and `reason`; `{}` becomes null as today, `collaborator-launch-resolver.ts:193-194`) | Pass | Pass |
| `availableAgentRuntimes` peer request | Pass | Pass | Pass (W11, card) | Pass (the `availableAgents` pattern, `peer-gateway.ts:326,344`, `peer-client.ts:123,216`) | Pass (B's own report shape) | Pass |
| Pending remote start (`pending-remote-starts.jsonl`) | Pass | Pass (`id`, latest line wins, waiting/starting/started/cancelled, restart rule) | Pass (W1…W8) | Pass (stored identities are plain data: `CollaborationMemberExecutionIdentity`, `RootExecutionIdentity`, `toPeerRun` inputs, `task-delegation.ts:147-152`) | Pass | Pass |
| `delegate_task` waiting result | Pass: third `TaskDelegationOutcome` variant; serialized `{delegated: false, pending_start_id, node, message}` | Pass | Pass (with an example) | Pass (`task-delegation-tool-serialization.ts:30-41`; description; journal converter) | Pass | Pass (AR-017 resolved) |
| Delegation notice (`system.delegation`) | Pass | Pass (owner `DelegationNotices`; restore as a message does; "undelivered" kept on the card) | Pass (W1 with the run stopped) | Pass | Pass | Pass (AR-016 resolved; dependency path AR-019) |

## Persisted-Data Transition Verdict

| Area / Stored Subject | Approved Decision | Representative Reader / Semantic / Invariant Evidence Is Sufficient? | Direct Use, Rebuild, Or Migration Choice Is Proportionate? | Migration Safety Is Complete If Required? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Earlier stores (proposals, switch records, settings) | as round 2 | Pass | Pass | N/A | Pass | |
| `pending-remote-starts.jsonl` | New store | Pass | Pass | N/A | Pass | Unreadable line skipped (rule 7) |
| Router journal traces with old tool calls | Kept converters read them (AR-015) | Pass | Pass | N/A | Pass | |

## Spine Inventory Verdict

| Spine ID | Scope | Spine Is Readable? | Narrative Is Clear? | Facade Vs Governing Owner Is Clear? | Main Domain Subject Naming Is Clear? | One Owner Per Node, In Call Order? | Off-Spine Concerns Stay Off Main Line? | Secondary Spine Attached At A Named Node? | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-A, DS-B, DS-C | UC-001…UC-006 | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| Delegation card (§ SR-010 Spine) | UC-007 | Pass | Pass | Pass | Pass (`remoteLaunchOptions` is A's GraphQL name over `availableAgentRuntimes`) | Pass | Pass | The notice step's flow is AR-016 | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Authoritative Public Entry Point Is Clear? | Internal Owned Mechanisms Stay Internal? | Caller Bypass Risk Is Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `PendingRemoteStarts` | Pass | Pass (its log) | Pass (GraphQL goes through it) | Pass | |
| `RemoteRunChannel` (the peer, from agent-collaboration) | Pass | Pass | Pass | Pass | |
| `SwitchProposals`, `PersonSwitchRecorder`, `RunFailureFacts` | Pass | Pass | Pass | Pass | |

## Existing Capability / Subsystem Reuse Verdict

| Need / Concern | Existing Capability Area Was Checked? | Reuse / Extension Decision Is Sound? | New Support Piece Is Justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| A run's folder in any state | Pass | Pass (the continuation's rule: stored folder for standalone/app, `resolveRootAgentMemoryDir` for members) | Pass | Pass | AR-007 |
| Another node's runtimes | Pass | Pass (SR-011: the general `availableAgentRuntimes`, the `availableAgents` pattern) | Pass | Pass | |
| History pick on B | Pass | Pass (`FallbackChooser.fallbackLaunch` through a receiver port) | N/A | Pass | |
| Remote start | Pass | Pass (`TaskDelegation.toPeerRun` reused for the deferred start) | N/A | Pass | |
| A system notice into the delegating run | Pass | Pass (the message-wake path) | Pass | Pass | Reused: restorability, resolveOrRestore, `agentInputTargetOf`, `postNotice`. How it is reached is AR-019 |

## Ownership Overlap Verdict

| Item | Owners (`path:line`) | Design's Verdict | Holds Against The Code? | Problem It Causes, If Any |
| --- | --- | --- | --- | --- |
| A held delegation's state | `PendingRemoteStarts` | One owner | Pass | — |
| The remote start | `TaskDelegation.toPeerRun` (`task-delegation.ts:147`), called by `RemoteDelegation` and `PendingRemoteStarts` | One owner | Pass | — |
| Another node's runtimes | B's `AvailableAgentRuntimesService`, read through one peer request | One owner | Pass | — |
| A run's memory folder | `RunFailureFacts` with the continuation's rule | One rule | Pass | — |
| **The router's choice for a delegated start's uncovered agents** (SR-015/016) | `CollaboratorLaunchResolver` step 3 (`collaborator-launch-resolver.ts:151-180`) through `DelegationRouting.route` (`model-router.ts:152-168`). B's receiver only maps the resolver's `CollaboratorNeedsLaunchError` | One owner (SR-016) | Pass | Resolved (AR-023). In ARCH-REV-007, SR-015 had added a second asker in the receiver (`FallbackChooser.choose`) |

## Dependency Graph Verdict

Module graph: carried; base unchanged. New direction checks:
- `PendingRemoteStarts` (agent-collaboration) → `TaskDelegation`, `RemoteRunChannel`: same module.
- `agent-collaboration → remote-collaboration`: forbidden, and 0 today.
- `remote-collaboration` handlers → `AvailableAgentRuntimesService` and `FallbackChooser` through handler/receiver ports, wired in the composition. `remote-collaboration → model-routing` already exists (4 edges, reverse 0).
- SR-016: no new edge. `autoApprove` is a field on the object the existing `ModelRouterPort.openDelegation` returns, and history comes through the existing `FallbackLaunchPort`. The dependency table records "receiver → `choose`/mode: none" (design-spec lines 291-292). AR-023's edge is gone.
- ARCH-REV-007 (SR-015): the receiver and team starter would call `FallbackChooser.choose` and `readModelRoutingMode()`. The dependency table has no row for either; its only receiver row is `→ FallbackChooser.fallbackLaunch` (design-spec line 290). The direction is allowed, so this is not a cycle. It is an undeclared edge, and it serves the wrong owner (AR-023). With the fix below, no new edge is needed: the resolver already reaches the router through `ModelRouterPort`.
- GraphQL → agent-collaboration exists (20, reverse 0).
- No new direct reciprocal pair.

The planned graph is explicit: `Pass`.

| Common Dependency Break (Principle 11) | The Change Adds Or Extends It? | Evidence (Edge, `path:line`) | Ownership Cause And The Move That Removes It | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules, directly or through a third | No | as above | — | Pass |
| An edge pointing back against a spine | No | — | — | Pass |
| A shared, core, or lower-level module depending on a feature or higher-level module | No | — | — | Pass |
| A boundary bypass | No | — | — | Pass |
| A hidden dependency | No | Constructors; the GraphQL binding throws when missing (SR-009) | — | Pass |
| An edge no spine uses, or a missing edge | Covered by AR-016: the notice step names a capability (J-06) that does not deliver into a local run | — | — | Pass (counted in category 11) |

Each claim in the design about imports: `Pass`. "agent-collaboration imports nothing from remote-collaboration" holds (0 edges).

## Interface Boundary Verdict

| Interface / API / Query / Command / Method | Subject Is Clear? | Responsibility Is Singular? | Identity Shape Is Explicit? | Generic Boundary Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `RunFailureFacts.of(root, agentRunId)` | Pass | Pass | Pass | Low | Pass |
| `proposalFor(root, agentRunId, turnId)`, `propose(event, agent)`, `PersonSwitchRecorder.record({root,…})` | Pass | Pass | Pass | Low | Pass |
| `RemoteRunChannel.availableAgentRuntimes(node, runtime?)` | Pass | Pass | Pass | Low | Pass |
| GraphQL `pendingRemoteStarts(agentRunId)`, `remoteLaunchOptions(pendingId)`, `startPendingRemoteStart(pendingId, launches)`, `cancelPendingRemoteStart(pendingId)` | Pass | Pass | Pass | Low | Pass |
| `list_available_agent_runtimes({runtime?, node?})`, `delegate_task` `runtime_model` with `node` | Pass | Pass | Pass | Low | Pass |
| `FallbackChooser.choose` for a start | Removed in SR-016: `choose` keeps its one meaning, the usage limit. In ARCH-REV-007: its subject is one agent's usage limit. `why: UsageLimitReachedData` does not exist at a start; it asks with `launchContext: switch` and a `failed` launch; `delegation` is null (no task, no Team); and its deadline means "the failure's time + 35 s" | — | — | — | Resolved (AR-023) |

Empty indirection check: `Pass`.

## Subsystem / Capability-Area Allocation Verdict

| Subsystem / Capability Area | Ownership Allocation Is Clear? | Reuse / Extend / Create-New Decision Is Sound? | Supports The Right Spine Owners? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `agent-collaboration/execution/remote` (held delegation) | Pass | Pass | Pass | Pass | |
| `remote-collaboration` (peer request, receiver) | Pass | Pass | Pass | Pass | |
| `model-routing`, `run-events` | Pass | Pass | Pass | Pass | |

## Reusable Owned Structures Verdict

| Repeated Structure / Logic | Extraction Need Was Evaluated? | Shared File Choice Is Sound? | Ownership Of Shared Structure Is Clear? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| A launch `{runtimeKind, llmModelIdentifier, llmConfig}` in the proposal, the start request and `needsLaunch.suggestion` | Pass | Pass | Pass | Pass | |
| The peer report = B's `AvailableAgentRuntimesReport` | Pass | Pass | Pass | Pass | No second shape |

## Shared Structure Tightness Verdict

| Shared Structure / Type / Schema | One Clear Meaning Per Field? | Redundant Attributes Removed? | Overlapping Representation Risk Is Controlled? | Shared Core Vs Specialized Variant / Composition Decision Is Sound? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Pending remote start | Pass | Pass | Pass | N/A | Pass | |
| `needsLaunch[]` | Pass | Pass | Pass | N/A | Pass | |

Derived consumers of a changed structure listed with a decision for each: `Pass` (AR-017 resolved: the serializer, the tool description and the journal converter are in the file table).

Vocabulary: `Pass`. "Launch" keeps its meaning; `not_configured` is the third reason.

## File Responsibility Mapping Verdict

| File | Responsibility Is Singular And Clear? | Responsibility Matches The Intended Owner/Boundary? | Responsibilities Were Re-Tightened After Shared-Structure Extraction? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `pending-remote-starts.ts`, `pending-remote-start-log.ts`, `available-agent-runtimes-answer.ts`, `run-failure-facts.ts`, GraphQL `pending-remote-starts.ts` | Pass | Pass | N/A | Pass | |
| Whole area | Pass | Pass | N/A | Pass | `delegation-notices.ts` added; AR-018 resolved |

## Subsystem / Folder / File Placement Verdict

| Path / Item | Target Placement Is Clear? | Folder Matches Owning Boundary? | Mixed-Layer Or Over-Split Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| New files | Pass | Pass | Low | Pass | |

## Removal / Decommission Completeness Verdict

| Item / Area | Redundant / Obsolete Piece To Remove Is Named? | Replacement Owner / Structure Is Clear? | Removal / Decommission Scope Is Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Round-2 items | Pass | Pass | Pass | Pass | AR-015 resolved: the new converter, old ones kept as trace readers with reason |
| `launchOptions` (SR-010 → SR-011) | Pass (replaced by `availableAgentRuntimes`) | Pass | Pass | Pass | One stale name in the file table (AR-018) |
| "runtime_model: local runs only" wording | Pass | Pass | Pass | Pass | |

## Legacy / Backward-Compatibility Verdict

| Area | Compatibility Wrapper / Dual-Path / Legacy Retention Exists? | Clean-Cut Removal Is Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Peer contract (`launches`, `needsLaunch`, the new request) | No (clean cut, DESIGN.md rule 9) | Pass | Pass | Version skew is not a finding (rule 9) |
| Old journal converters | No: readers of stored traces (rule 7) | Pass | Pass | |

## Change / Refactor Safety Verdict

| Area | Sequence Is Realistic? | Temporary Seams Are Explicit? | Cleanup / Removal Is Explicit? | Verdict |
| --- | --- | --- | --- | --- |
| Whole change | Pass | N/A | Pass | Pass |

## Example Adequacy Verdict

| Topic / Area | Example Was Needed? | Example Is Present And Clear? | Bad / Avoided Shape Is Explained When Helpful? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Usage-limit records and tool | Yes | Pass | N/A | Pass | |
| The waiting `delegate_task` result | Yes | Pass | N/A | Pass | |

## Design Walk Verdict

`Pass` for SR-034: no code path, edge or stored data changes. The skills reach the router through the existing mirror, catalog and configured-skill prompt. Behaviour is unchanged; acceptance stays DEC-033's Sonnet 5.5 reruns (UL-16, UL-31 cold, UL-23). Earlier, `Pass` for SR-032. V52'' (the router sees `exhausted` and picks another), V54 (R-16 reads `blocked` only; the memory is never its evidence) and V55 (an explicit choice of an `exhausted`-only model is accepted, 675 W5) walk correctly. Round 20: `Fail` for SR-031 (AR-036). V52' walks correctly for the router. Two other readers of `blocked` change with it:
- An R-16 runtime's later terminal error on a model the memory holds becomes a usage limit, because the memory is now the report's evidence.
- A delegator's explicit `runtime_model` naming such a model is refused, although an explicit choice turns Model Routing off and 675 W5 keeps exhaustion off then.

Round 19: `Fail` for SR-030 (AR-035). V52 with a second model known exhausted only from an earlier usage-limit failure (memory, no provider reader): `list_available_agent_runtimes` shows it usable, the router proposes it, and `propose_runtime_and_model` refuses it. The router has no source that shows why until it is refused, model by model, inside its time. V53 shows the refusal path but not this source gap. Before that, `Pass` for SR-029. V50 (the 60 s cap, then the interim history pick; FU-002) and V51 (the restart repair, one result per open line, never twice, before the listener) walk correctly. Before that, `Pass` for SR-028. The worked rows were checked:
- Codex to B with a 30 min limit: B ≤ 1800 s, A ≤ 3600 s.
- ACP on this node: ≤ 40 s, then rule 4.
- Unknown runtime to B: 50 / 40 / 30 s.
- 30 min stays under 3600 s − 10 s.
- V37'' and V37''' state the queue trade-off and settle it by the setting.
- V46: an open card keeps its `askUntil`.

Round 16 (SR-027): **V37' with two usage limits close together** (for example, a Team's members hit the same Codex limit): the router answers the first at about 2 min and "continues studying" in the same turn. The second request is sent only when that turn ends (`model-router.ts:255-257`), and its window, which counts from its own failure, runs out in the queue, so it gets the history pick. The same holds for a delegation queued behind it (AR-033). Round 15 (SR-026, superseded): V42b, V43b and V45 walk correctly for a 3600 s caller. For a delegator on an `unknown` runtime, the bound is 50 000 and `START_MARGIN_MS` is 120 000, so `routingEndsAt` is in the past and `answerWithinMs` is negative (AR-032). Round 14: V37…V41 and V44 walk correctly: the stored asking state, the startup repair, the queue drop and the request text. **V42 and V43 hold only while the router answers before the caller's bound.** Beyond it, the server goes on and starts a run that its caller has already given up on (AR-029). Earlier walks: V33-native, V33-codex, V35-native, V35-codex and V36 were walked through § SR-022's spine against the code. Each hop copies `details` where it copies `preface` today, and replay re-emits the live payload (`history-run-events.ts:88`). The frame passes the strict contract schema only when AR-028 is fixed, which is a Low file-table gap. In ARCH-REV-012, AR-027 had left the path undrawn. Earlier walks: SR-020 adds V32, run in the router's conversation with synthesized journals: `search_memory` → summary → ask → on "yes", write `model-routing-knowledge.md` → the next runtime request reads it. A runtime request is still answered in one turn. SR-019 adds V31: on the standalone host, the history pick at once, then a switch, with no record. The standalone host gets no asking window, and that is correct: nothing stores a proposal there. DEC-023 needs no walk beyond its sync and auto-execute (both verified).
- V26…V30 walk the Studio host correctly:
  - The roots come from `authorizeConversation`.
  - The record calls follow `switchAgent`/`switchMember`.
  - `applicationOwned` → `propose` (the detector at line 63; app Team members carry `applicationExecutionContext`).
  - The settled wait is bounded by `proposalFor`'s own window, so it ends by `ts + 40 s`.
- The standalone host (`start-standalone-application-host.ts:315`) is walked as V31 (SR-019).

SR-016's walks (ARCH-REV-008), `Pass`. W13…W18 (§ SR-016) walked again against the code:
- W13: one start request for the Team's two uncovered members, inside the delegation's 40 s budget, so it fits A's 50 s bound. Then the error, the receiver's mapping, the card, and Start with explicit launches (layer 1).
- W15: `failed` → history picks with `routerFailure`.
- W16: nothing uncovered → no request, starts at once.
- W17: `openDelegation` null → the SR-010 path.
- W18: same node, as today.

ARCH-REV-007's walk of SR-015, for the record:
- **W13** (B has a router, auto-approve off, a Team with two or more uncovered members): "the router's proposals per member" through `choose` means one request per member. Router requests run one at a time, so N requests do not fit B's 40 s budget or A's 50 s start bound (`peer-client.ts:69`), and the router never sees the task or the Team. This breaks the design's own claim that "B's proposal fits its 40 s routing budget". Today one `route` request for all uncovered agents already fits that budget.
- **W14** (auto-approve on): unchanged, through the resolver (as today). Pass.
- **W15** (the router silent for 40 s): the history pick with `routerFailure` is right. The resolver already has both (`fallbackLaunches`; the `failed` outcome).

Earlier walks (ARCH-REV-006), `Pass`:
- AR-021 is resolved. The composed `noticeTargetOf` is defined per root kind:
  - `agent` / `agent_team`: `resolveOrRestore` → `agentInputTargetOf`;
  - `agent_org`: `unitRootOf(agentRunId, {restore: true})` (`live-agent-org-container.ts:106`) → `agentInputTargetOf`, as `unitInputTarget` does (`build-studio-server.ts:405`);
  - then `postNotice`. A null target counts as "undelivered".
- W1 (stopped standalone or Team run) and W1-Org (stopped Org) are walked.
- The dependency row names both paths, and agent-collaboration imports nothing from compositions.
- Every use case, UC-001…UC-008, walks through its spines with every rule decided:
  - usage limit V1…V25;
  - delegation card W1…W12 and W1-Org;
  - the Consistency Check against contract § 5.
- The change inventory covers the area, and each removal names its replacement.

## Material Premise Validation

- `MP-005` (the delegating run stopped at Start) and `MP-006` (an Org agent delegates): both Reachable, and both served (AR-016, AR-021).
- No in-scope machinery rests on an unsupported premise.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`. SR-034 adds no finding. The package at SR-034 is ready for implementation. `Low` findings AR-026, AR-028, AR-034 and AR-037 are fixed in passing.

## Findings

### AR-034 — Low, writing (category 2): the stored `askUntil` line's shape

- § SR-028 stores `askUntil` when `propose` opens a proposal, while today the proposal log gets one line, when `choose` returns (latest line wins).
- State the opened line's shape, for example `{…, status: "asking", askUntil, proposal: null}`, and the rules that follow from it:
  - `proposalFor` answers `asking` while `now < askUntil`, then the history pick;
  - the `ready` line replaces it;
  - with no line yet (before `propose` runs), the window counts from the failure with the current setting.
- The behaviour is already decided, so implementation fixes this in passing.

SR-034 (ARCH-REV-022) adds no finding.

### AR-037 — Low, writing (category 9): the tool's description is not in the file table

- `list_available_agent_runtimes`'s description (`list-available-agent-runtimes-contract.ts:13`) is read by every agent. It says "A model that cannot run now has blocked: {by, until}".
- Add `exhausted: {until}` ("a usage limit was reached on this node; remembered from a failed turn"), and add the file to the table beside the text formatter.
- Delegators choosing an explicit `runtime_model` then see the fact, while the check still accepts their choice (V55).

### AR-036 — resolved by SR-032 (kept for the record)

### AR-036 — Medium, Design Impact (categories 2, 5, 11): the memory is merged into the shared `blocked` field, which other readers use with a different meaning

- **Protects:**
  - UC-001: the usage-limit detection stays evidence-based (R-16);
  - DEC-021, W12 and autobyteus-675 W5: an explicit `runtime_model` turns Model Routing off, and exhaustion doesn't apply then;
  - DEC-032: the router sees the facts.
- **Problem:**
  - § SR-031 marks memory-exhausted models as `blocked` in `AvailableAgentRuntimesService`'s report, the one report every reader shares, and says readers that apply exhaustion again "change nothing".
  - Two readers don't apply exhaustion; they read `blocked` as a provider reader's limit:
    - **(1) R-16 classification** (`run-events-composition.ts:73-77`, `isModelBlocked`). For backends without a usage-limit signal, a terminal error on a blocked model is classified as a usage limit. With the memory in `blocked`, any later terminal error on that model (for example after the person chose Continue on it) becomes a usage limit, because the platform's own memory is now its evidence. That refreshes the memory and can trigger an unwanted switch.
    - **(2) The explicit-choice check** (`runtime-choice-check.ts:66-68`). An explicit `runtime_model` naming a memory-exhausted model is refused. Before, it was accepted while routing was off for that delegation (autobyteus-675 W5: "off is as before 646").
  - The Settings page showing it is intended.
- **Fix (one rule, provenance kept):**
  - Keep `blocked` meaning a reader's limit.
  - Add a separate report field for the memory, for example `exhausted?: {until}` ("usage limit reached on this node"), written by the same structural port.
  - `list_available_agent_runtimes` shows both, and the router's instruction says both mean "not usable now".
  - `usableRuntimesNow` keeps applying both (unchanged).
  - The R-16 classifier and the explicit-choice check keep reading only `blocked`. Any change to them is a separate, stated decision.
  - Walk V52', an R-16 terminal error, and an explicit choice of a memory-exhausted model.

### AR-035 — resolved in intent by SR-031; its carrier is AR-036. Kept below for the record.

### AR-035 — Medium, Design Impact (categories 5, 7, 11): the router's only source of "what can run" omits the node's exhaustion memory, which the answer check applies

- **Protects:** DEC-032 and UC-001 (the router finds the facts itself; a valid proposal within its time), and V52.
- **Problem:**
  - "Usable now" in the request came from `usableRuntimesNow`, which removes models the node remembers as exhausted from usage-limit failures (`PROCESS_RUNTIME_EXHAUSTION`, `fallback-chooser.ts:54`; autobyteus-646 C-3) as well as models `blocked` by provider readers.
  - § SR-030 removes it and says the tool "already gives … each blocked model with `blocked.until`". But `list_available_agent_runtimes` reports `blocked` only from the provider readers' limits (`available-agent-runtimes-service.ts:118-133`) and knows nothing of the exhaustion memory.
  - The check still applies both. So two readings of "usable now" disagree, and the router sees as usable what the check refuses. It learns only by refusals, one model at a time, inside its time; past the time, the history pick.
  - The memory exists precisely for runtimes whose readers don't report the limit.
- **Fix (one rule, one owner):**
  - The tool's report marks a model the exhaustion memory holds as `blocked: {until, by: "usage limit reached on this node"}`, so the router's view and the check's view are the same rule.
  - Name where it is applied and through which port. For example, the tool or the report's read for the router takes the `RuntimeExhaustionPort`, and the dependency is checked against the graph.
  - Alternatively, `usableRuntimesNow`'s rule becomes the report's.
  - Walk V52 with a model exhausted only in memory.

### AR-026, AR-028 — Low, still with implementation

SR-029 (ARCH-REV-018) adds no finding. DEC-031 was decided by the Solution Designer, and the founder was informed.

### Resolved this round

- **AR-031:** DEC-030 (the user's words, verbatim; default 10, range 1–30; new requests only).
- **AR-033:** the "continue studying" line is dropped; the request states "Answer within N minutes".

AR-029 was resolved in ARCH-REV-016. AR-030 and AR-032 are moot, or answered by the floor and the single margin per hop. All earlier findings, AR-001…AR-027, are resolved; see the revision record.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 10 | — (AR-031 resolved) |
| 2 | `Data Contract And Persisted Data` | 9.5 | AR-028, AR-034 (Low) |
| 3 | `Data-Flow Spines` | 10 | — (AR-033 resolved) |
| 4 | `Boundary Encapsulation` | 10 | — |
| 5 | `Ownership Overlap And Reuse` | 10 | — (AR-036 resolved) |
| 6 | `Dependency Graph` | 10 | — |
| 7 | `Interface Boundaries` | 10 | — (AR-035 resolved in intent) |
| 8 | `Shared Structures` | 10 | — (opaque `details`) |
| 9 | `Owner-To-File Mapping` | 9.5 | AR-026, AR-037 (Low) |
| 10 | `Removal And Legacy` | 10 | — |
| 11 | `Design Walk` | 10 | — |

Overall: 9.91/10. Pass bar 9.5 in every category: met. `Low` findings AR-026, AR-028, AR-034 and AR-037 are carried into implementation.

## Classification

N/A (Pass)

## Recommended Recipient

`/implementation_engineer`. Informational to `/solution_designer`.

## Residual Risks

These are for implementation and code review; none is a finding.
- **SR-034:**
  - The router's two skills are agent-local, but the catalog lists `agents/*/skills/*` for every agent with `ALL_INSTALLED`, and on the Skills page. The design states this. Their descriptions name the Model Router, so other agents should not apply them; code review can confirm that no `ALL_INSTALLED` agent is told to use them.
  - The model-router is the first built-in agent with skills, so the bootstrapper test (not run here; it needs the contracts package built) should cover the mirror.
- **SR-029, the startup repair:**
  - As written, the repair computes the history pick at startup, before the listener starts. That reads the node's runtimes (`readFacts`, with its own bound) during startup.
  - If that read fails while starting up, the stored result would say "nothing usable now" for that card.
  - A suggestion, not a finding: write the result line without a pick, closing the window with `routerFailure` "the server restarted…", and let `proposalFor` compute the history pick when the card reads it, as it does after an expired window.
- **DEC-031:** after 60 s the app picker shows the history pick while the main card may later show the router's proposal, until the picker is reopened (FU-002).
- **SR-028, A's HTTP bound:** A's HTTP bound equals `callBoundOf(delegator)`, the tool-call bound itself. B answers by `answerWithinMs` (bound − 10 s), so the design works. But if B overran its own deadline, or the link took more than 10 s, A's failure would come too late to reach the agent. A suggestion, not a finding: give A's bound its own margin, `answerWithinMs = bound − 2 × TRANSPORT_MS`.
- **SR-028, the queue:** under a 10–30 min limit, a delegation (or a 50 s-bound runtime's start) queued behind a usage-limit request that is studying can lose its window and take the fallback layers. V37''' accepts this, and the person can tune it with the setting.
- **DEC-028 (superseded by DEC-030):** one router turn that never ends (no error, no answer) holds the one-at-a-time queue until the person stops the router's run, turns Model Routing off, or replaces the router. Usage-limit cards stay "Asking…", and the person can act at any time. This is the founder's decision; it should be visible to the person, and code review should check that stopping the router's run fails the waiting requests.
- **DEC-027 step 1 (the founder's wording):** read the knowledge file when it is not already in the conversation (a new run, after compaction, or changed by someone else). A fresh run still reads first. Consistent; no finding.
- **DEC-024:** `search_memory` reads the journals of every agent on the node, and it runs only when the user asks in the router's conversation. Tests use synthesized journals only (V32). The search needs the node's memory index; without one, the tool says so, and the router can tell the user.
- **DEC-023:** the router runs `run_bash` with `autoExecuteTools: true`. That is the founder's decision. The router keeps no collaboration tools; code review should confirm `toolNames` exactly as § SR-019 lists them.
- **SR-018 / DEC-022:**
  - While the settled read waits (at most until `ts + 40 s`), the app picker shows "loading" for the whole list, not only the preselection (`model-picker.ts:69-82`). The person cannot pick another model during the wait. That follows from DEC-022 and the SDK without a status, and FU-002 would remove it.
  - A failure reclassified late as a usage limit (V23) after the app picker was opened on the plain failure keeps the history pick until the picker is reopened. The app SDK does not reload on `errorKind`. This is narrow, and FU-002 covers it.
- **SR-016:**
  - In the receiver, the `CollaboratorNeedsLaunchError` branch must come before the generic `CollaboratorAddError` mapping (`remote-delegation-receiver.ts:71-74`).
  - The proposal-only branch writes no decision record.
  - Code that already started for SR-015's receiver mode branch (`choose` in the receiver) must be removed.
- **Open with the founder (W18):** whether auto-approve off also means "propose only" for starts on this node. Today's behaviour is kept until he decides. It would be a later revision.
- **Planned dependency graph, to check after implementation:**
  - `run-events → model-routing` is forbidden (the listener uses ports);
  - `agent-collaboration → compositions` is forbidden (`DelegationNotices` uses ports);
  - `agent-collaboration → remote-collaboration` is forbidden;
  - `remote-collaboration → model-routing` and `→ available-agent-runtimes` go through handler and receiver ports.
  - Run `pnpm check:module-cycles --ticket` once dependencies are installed in the worktree.
- **W4:** the in-process claim per pending ID must be taken before the `starting` line is appended.
- **The GraphQL `switchProposal` resolver** throws when the binding is missing; it never answers silently.
- **W7:** the peer start is not idempotent. The "may have started" note is the agreed answer.
- **On a refused first remote attempt,** reference files are uploaded and then uploaded again at Start. This was already true before 771.
- **Timing (AR-002):** the router's due time is `failure.ts + 35 s`, and the card asks until `failure.ts + 40 s`. Both read the same (latest) failure record. Tests should cover a queued request reaching its due time, and late classification.
- **Related work:** autobyteus-314 touches `model-router.ts` and the detector, so it should follow 771, rebased on it. autobyteus-844 reads `proposalFor(root, …)` and calls `PersonSwitchRecorder.record({root, …})`; an application Team member passes its binding's Team root.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 9.91. Category 2: 9.5 (AR-028, AR-034, Low). Category 9: 9.5 (AR-026, AR-037, Low). All other categories: 10.
- Notes: `Large`/`High`. Reviewed SR-004…SR-026 over twenty-two rounds (ARCH-REV-001…022).
