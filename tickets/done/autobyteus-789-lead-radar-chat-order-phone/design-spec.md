# Design Spec — autobyteus-789 (Lead Radar chat, order and dates; framework chat; phone Configure)

## Solution And Approval Basis

- Current solution revision ID: `SR-013` (SR-005: ARCH-REV-001; SR-008: CRR-003; SR-009: ARCH-REV-003 AR-009; SR-012: base update after autobyteus-810; SR-013: delivery DR-001, two folder cycles removed: the conversation history port moves to its asker, the agent-chat entry moves into its folder; requirements at SR-011)
- Approved requirements: `requirements-doc.md` at SR-003. The founder decided DEC-001..DEC-004 and DEC-013. He approved the mock through his delegated check (`mock-consistency-check.md`). The other decisions were made within his direction, and he was told.
- Founder decisions given during design (2026-12-12):
  - "New"/"Rewritten" marks dropped (DEC-012 revised, SR-003).
  - On how chat work adds leads, the founder said: "You understand the project a lot … design reasonable solutions. I trust you." The design follows the rule I told him: new leads are added, old ones are kept, and the agent's order is shown.
- Behavior-defining supplements:
  - Lead Radar UI/UX spec `/Users/normy/autobyteus_org/lead-radar-design/tickets/done/lead-radar-chat-phone-789/ui-ux-spec.md`;
  - AutoByteus phone UI/UX spec `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/lead-radar-chat-phone-789/ui-ux-spec.md`;
  - both approved through `mock-consistency-check.md`, with DEC-012 revised.
- User approval of the design: an architecture reviewer Pass counts as the founder's design approval (his standing rule).
- Design status: `Ready` for architecture review, round 2. See "Contract validation" for the prototype result and "Review response (ARCH-REV-001)" for where each finding is answered.
- Canonical investigation notes: `investigation-notes.md` (this folder).
- Authorities read (design reading gate, 2026-12-12):
  - `.claude/skills/solution-designer/references/design-principles.md` (whole) and `references/project-documents.md`;
  - AutoByteus `DESIGN.md` (rules 1–13, the four frozen-contract exceptions, rule 9's clean cut);
  - Lead Radar `DESIGN.md` (whole).
- Project-principle conflicts: none.
- Discrepancy for the founder (not blocking): Lead Radar `TESTING.md` runs a real Tavily search with the key in the `LEAD_RADAR_TAVILY_KEY` environment variable. The Task and AGENTS.md forbid reading keys from the environment. The real-Tavily check therefore waits for DEC-009: a test-vault key, read by the vault only. Recorded in `follow-ups.md` (FU-002).

## Current-State Read

Three code bases change.

1. **Lead Radar** (`AutoByteus/autobyteus-lead-radar`, v1.1.0 `bbf2ced`). It is a one-shot search.
   - `startSearch` writes a `running` row and starts one agent run with `launchRequestId = searchId`. The run's first input is `buildLaunchMessage` (`search-launch-service.ts`: "Find leads for this target: …" plus settings lines; target ≤ 300 characters).
   - The agent delivers results through seven app tools. Each tool finds its search from the caller's binding and refuses unless the search is `running` (`tool-call.ts` `NOT_RUNNING`, `search-result-service.ts`):
     - `submit_leads` replaces the leads;
     - `submit_drafts` must write exactly min(5, leads scoring ≥ 5) drafts, and it completes the search.
   - The backend watches the run's stream (`search-run-monitor.ts`). At every turn end it ends the run (`search-lifecycle-service.ts` `onStreamSignal` → `endRun` → `agentExecution.terminate`). A turn that ends while the search is still `running` fails it.
   - Leads are read `ORDER BY score DESC, position` (`lead-repository.ts:68`).
   - Tavily results keep only url/title/content (`tavily-client.ts`). Posts use `time_range: "year"` (`tavily-search-service.ts`).
   - The agent writes `postedAt` as free text, and the page shows it raw (`results-renderer.ts`).
   - There is no chat.
2. **AutoByteus application framework.**
   - An app talks to its agents through bindings:
     - `agentExecution.startAgent/sendInput/subscribeEventStream/terminate/delete/get/list/findByLaunchRequestId` (contracts `index.ts:230-254`);
     - the page's `agentCommunication.connect(address)` (`application-client.ts`).
   - Live events are only TURN_STARTED, TEXT_DELTA, TURN_COMPLETED, TURN_INTERRUPTED and ERROR (`application-agent-events.ts`, projector `application-agent-stream-event-projector.ts`). The page's validator refuses any other type (`application-agent-event-validator.ts` `isStreamEvent` default `false`).
   - A TERMINATED or ORPHANED binding refuses input and streams (`application-agent-target-authorization-service.ts:163-176`).
   - The binding observer already turns a binding ATTACHED again when its run attaches (`application-run-observer-service.ts` `handleAttached`). Observing a run restores it (`agent-run-service.ts:232` `observeAgentRunLifecycle` → `resolveAgentRun` → `restoreAgentRun`). This is the path that restart recovery takes for open bindings (`application-orchestration-recovery-service.ts` `resumeApplication`).
   - An app run's stored history exists and is read for the desktop's read-only app run view (`AgentRunViewProjectionService.getHistory`, `history-window.ts` windows and cursors). No app can read it.
   - A run queues input while it works: it is appended to the active turn when the runtime supports that, else it runs as the next turn (`agent-run-input-contract.ts`, `agent-run-input-admission-state.ts:180-197`). Runs support `interrupt` (`agent-run.ts:315`).
3. **AutoByteus phone Configure** (781).
   - `MobileApplicationSettingRow.vue` draws a label column (`w-24`), transparent inline inputs with a blue "Enter" placeholder, a native `<select>` and `<select multiple>`, and no help text.
   - `MobileApplicationConfigure.vue` keeps Save always visible and pale when disabled.
   - The phone's model settings reuse the desktop `ModelConfigSection` (`MobileRuntimeModelRows.vue`).

Constraints:
- The node-update, extension, devkit-entry and listing contracts are frozen. None of them changes here. The application package format and the SDK contract versions are a clean cut (DESIGN.md rule 9).
- Lead Radar builds only on published npm SDK packages (Lead Radar DESIGN.md).
- Lead Radar writes status only through conditional updates. The model never names a search. Only `TavilySearchService` touches the key.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Large`.
- Size rationale: three code bases, as listed in Change Scope (about 45 files changed or added):
  - the framework: contracts, server orchestration, streaming, history, page routes, the standalone host, the worker protocol, the frontend SDK and a new UI entry;
  - Lead Radar: migration, five services, two new tools, page and chat;
  - the phone Configure: four components and one screen.
- Architectural risk: `High`.
- Risk rationale:
  - New public SDK contract surface (events, conversation read, reopen, idle shutdown, interrupt, chat panel).
  - A binding lifecycle change: a TERMINATED binding can be reopened.
  - The frontend SDK contract version goes 6 → 7, a clean cut that every packaged app follows.
  - A Lead Radar data migration that renames a column.
- Escalation trigger: return to design if any of these turns out false in implementation or validation:
  - restoring an ended app run cannot continue with its memory on a supported runtime (Codex app server, Claude, native);
  - a restored run on Codex or Claude does not follow its agent's current instructions (the native runtime is fixed here: "Restored runs follow the current instructions"; API/E2E round 1 proved the tools are current, CRR-003 CR-005);
  - the existing quiescent preparation (`tryPrepareAgentRunTerminationIfQuiescent`, the team root's) cannot be split from its finish as the idle shutdown order below needs;
  - the history projection cannot give tool names as the app declared them.

## Architecture Investigation Evidence

| Source / Command / Probe | Exact Path / Reference | Observation | Design Decision Supported | Remaining Uncertainty |
| --- | --- | --- | --- | --- |
| Code | `application-orchestration-host-service.ts:300-313, 366-396` | `sendRunInput` authorizes, then posts. `endBinding` detaches the observer, terminates and transitions to TERMINATED | Reopen and idle shutdown enter through the host beside `endBinding`; one per-binding queue serializes them with send | — |
| Code | `application-run-observer-service.ts:115-160, 208-243` | `attachBinding` observes the run. The `ATTACHED` phase persists status ATTACHED with `terminatedAt: null` | Reopen = `attachBinding` on a TERMINATED binding (no new state machine) | — |
| Code | `agent-run-service.ts:218-292, 391` | `observeAgentRunLifecycle` resolves, and so restores, the run. It polls `isActive` to report TERMINATED. `resolveAgentRun` swallows a restore error and returns `null` (`:218-230`); `restoreAgentRun` itself rethrows | Reopen restores explicitly through `restoreAgentRun` (the error and its text reach the app), then attaches the observer to the live run (AR-002) | Restore of long-ended Codex/Claude runs (AC-011) |
| Code | `team-run-service.ts:254-269, 279-284, 337` | `observeTeamRunLifecycle` restores through `resolveActiveTeamRun`, which also swallows the error. `restoreForInput` answers a refusal with its code and text | Team reopen restores through `restoreForInput` (AR-002) | — |
| Code | `application-agent-target-authorization-service.ts:163-176` | Refuses TERMINATED/ORPHANED for input and streams | Stays: input to an ended binding is refused until the app reopens it (explicit order: reopen → subscribe → send) | — |
| Code | `agent-run-view-projection-service.ts`, `historical-replay-event-types.ts`, `history-window.ts` | Replay events: message (role user/assistant), reasoning, tool (invocationId, toolName, toolArgs, status, error), compaction; windows of whole turns; cursor + `beforeTurnId` paging | The conversation read maps replay events to three entry kinds, with an opaque cursor | Tool names as the app declared them for the Codex runtime (it normalizes MCP names: `codex-item-event-converter.ts:127`) |
| Code | `application-agent-stream-event-projector.ts`; `agent-run-event.ts`; `team-agent-event.ts:115-122` | TOOL_EXECUTION_* events carry `invocation_id`, `tool_name`, `arguments`, `error` | Tool activity is added in the one projector | — |
| Code | `application-agent-event-validator.ts:37-58` | The page SDK rejects unknown event types | The frontend SDK contract version goes 6 → 7 (clean cut) | — |
| Code | `agent-run-termination.ts:58-79`, `prepared-agent-run-termination.ts`, `agent-run-manager.ts:229-258` | The run already owns "end only if quiet": `tryPrepareIfQuiescent` checks, in one dispatch-queue step, no input dispatch, no interrupt reservation, no active turn, no pending command, no running background task, and quiesces input. It answers a reversible preparation (`cancel` / `commit().finish()`). The manager wraps it with its preparation bookkeeping | App idle shutdown reuses it; no new idle read (AR-001) | — |
| Code | `delegated-run-idle-shutdown.ts:66-74`; `standalone-agent-run-root.ts:188-204`; `root-team-run.ts:439-448` | Delegated runs already use it as **idle shutdown**: quiet → end; the next message restores the run with its conversation. The team root's `shutDownIfQuiet` is the all-or-nothing team form | The app operation takes the same word: `shutDownIfIdle` (AR-001 vocabulary) | — |
| Code | `agent-run-service.ts:174-203`; `team-run-service.ts:352-356` | The owner's Stop (`terminateAgentRunAsOwner`, `terminateTeamRunAsOwner`) ends the run and records it terminated in the run history catalog. An application's run is never a standalone-eligible root | The owner's idle shutdown records the end the same way | — |
| Code | `application-run-observer-service.ts:115-167, 226-271` | `attachBinding` waits for the initial ATTACHED handling only with `emitAttachedEvent`, which also appends RUN_STARTED | New option `awaitInitialAttached` (AR-002) | — |
| Code | `application-run-binding-terminal-transition-service.ts:91-107` | A terminal transition appends RUN_TERMINATED with `payload.reason` and publishes the end | Lead Radar tells its own idle shutdown by `reason: "idle_shutdown"` (AR-003) | — |
| Code | Lead Radar `search-lifecycle-service.ts:16-29, 79-105`; `search-run-monitor.ts:47-55`; `on-run-ended.ts` | Today every stream signal fails a running search and ends the run; RUN_TERMINATED/FAILED/ORPHANED fail a running search | The run-end rule table (section "Lead Radar run-end rules") replaces `failureForSignal`/`onStreamSignal` (AR-003) | — |
| Code | `agent-turn-failures.ts` (the one turn-failure decision), `lifecycle-status-event-transformer.ts:79`, `agent-run-resource-manager.ts:95-97`; `turn-failure-replay-placement.ts:9-24`; `history-run-events.ts:90-92` | (Corrected in SR-008, CRR-003 CR-006: SR-005 said "ERROR, then TURN_FAILED".) Runtimes report a failure in different raw shapes: Codex sends three turn-terminal `ERROR`s for one failure; the native runtime sends only diagnostic `ERROR`s and an error answer; others a runtime-global `ERROR`. The lifecycle turns every shape into **one `TURN_FAILED` per failed turn**; a later classification (usage limit) re-emits `TURN_FAILED` for the same turn. (Corrected again in SR-009, ARCH-REV-003 AR-009:) what ends a failed turn differs by runtime: native sends `TURN_FAILED`, then `TURN_COMPLETED` (`agent-run-resource-manager.ts:95-97`); Codex reports a failed `turn/completed` as one turn-terminal `ERROR` and no `TURN_COMPLETED` (`codex-turn-event-converter.ts:72-80`), and that `ERROR` ends the turn (`agent-turn-lifecycle-state.ts:254-263`); a runtime-global `ERROR` retires the active turn the same way (`:246-251`). The app projector mapped only raw non-diagnostic `ERROR`, so a native failure reached apps as nothing and a Codex failure as three errors. History keeps one `turn_failure` replay event per failed turn | The app's `ERROR` is projected from `TURN_FAILED`, once per turn, and **is** the failed turn's end for apps on every runtime (section A, "Turn ends"); contract B's `TURN_FAILURE` (AR-007) | — |
| Code | `autobyteus-ts/src/memory/restore/working-context-snapshot-bootstrapper.ts:24-60`; `agent/bootstrap-steps/agent-bootstrapper.ts:12-15`; Codex `codex-thread-bootstrapper.ts:200-228` + `codex-thread-manager.ts:263-276` (`thread/resume` with `baseInstructions`); Claude `claude-session-bootstrapper.ts:103-125` | Codex and Claude rebuild the run's instructions from the agent's current definition when a run is restored. The native runtime processes the current system prompt first (`SystemPromptProcessingStep`) but the snapshot restore ignores it (`_systemPrompt`) and keeps the snapshot's stored system message. API/E2E round 1: a reopened 1.1.0 run on native kept its 1.1.0 prompt; its tools were current and `rank_leads` worked (`API-09-upgrade-from-1.1.0.log`) | The native restore puts the current system prompt into the restored working context, as the other runtimes do (CRR-003 CR-005; DEC-017 confirmed by the founder, SR-009) | Codex honouring `baseInstructions` on `thread/resume` is checked live in API/E2E (AC-011 on Codex) |
| Code | `tests/architecture/application-framework-boundaries.test.ts:126-129, 638-671`; `application-platform-runtime-contracts.ts`; `process-run-supervisor.ts:355-363`; `create-application-orchestration-services.ts:235` | AFB-001: routes take application services only through the runtime contracts. AFB-004: run machinery comes from `ApplicationRunAccess`. `application-agent-communication/` is composed there already | The conversation read lives in `application-agent-communication/`, reads history through the scope's port over `ApplicationRunAccess` (AR-004) | — |
| Code | frontend SDK `package.json` (`build: tsc`), devkit `frontend-builder.ts:71-82` (esbuild `outfile: app.js`) | A CSS file in the SDK is neither shipped by `tsc` nor linked by the devkit | The panel injects its own style element (AR-008) | — |
| Code | `autobyteus-web/components/workspace/config/ModelConfigSection.vue`; `utils/llmThinkingConfigAdapter.ts:171-369`; `utils/llmConfigSchema.ts:258-306` | The desktop section owns the model-setting edit rules: thinking state, toggle and dependent edits, defaults and sanitizing, read-only reason, validation error per key, historical fallback | One composable extracted from it serves the desktop section and the phone rows (AR-006) | — |
| Code | `autobyteus-web/components/mobile/views/MobileRunSettings.vue:34-44` | Run settings renders `MobileRuntimeModelRows` with `disabled: !canEdit` and the run's saved selection | UC-017 covers it (AR-005) | — |
| Code | `api/rest/application-page-computers.ts`; `standalone-application-host/api/register-standalone-application-rest.ts` | Page REST routes `/rest/application-pages/:applicationId/:pageToken/...`, owner-only, with a standalone twin | Conversation read, reopen and interrupt follow this precedent | — |
| Code | Lead Radar `search-lifecycle-service.ts`, `search-result-service.ts`, `search-run-monitor.ts`, `tool-call.ts`, `001_create_lead_radar_tables.sql` | See Current-State Read | Lead Radar's lifecycle and tool rules below | — |
| Spec | Lead Radar ui-ux-spec (DC-L05..L10, UXJ-L04..L09, "Data, Contract, And Mock Boundaries") | The chat is available while the first search runs and after it; a message sent while the agent works waits; Stop keeps results; notes with Show come from the app | Panel contract, Lead Radar chat service, page notes | — |
| Prototype | `autobyteus-server-ts/tests/e2e/applications/prototype-789-reopen.e2e.test.ts` (copied to `evidence/prototype/`), receipt `evidence/prototype/receipt.json` | See Contract validation | Contract validation | — |

## Intended Change

- Give every AutoByteus app a ready-made chat with one of its agent conversations. It shows earlier messages, streams the reply, shows tool activity, sends messages, stops, and continues an ended conversation.
- Use the chat in Lead Radar. The user types a free sentence for a search and chats with the search's agent, which adds leads, re-ranks and rewrites drafts through its tools. Leads show in the agent's order with real source dates. The agent's instructions carry the ranking and age rules.
- Fix the phone's Configure screen for every app.

## Change Scope (Mandatory)

- In scope:
  - UC-001..UC-015 and UC-017;
  - Framework: SDK contracts, frontend SDK (client methods, `agent-chat` entry), backend SDK types, server (streaming projector, orchestration host, conversation read, page routes, standalone host routes, worker protocol and context);
  - built-in apps' manifests (contract version 7);
  - developer docs;
  - Lead Radar: migration 002, launch, lifecycle, results, new chat service, Tavily client and service, read service, the two new tools, agent instructions, page and chat;
  - Lead Radar docs (README, DESIGN.md words that follow the approved change);
  - phone Configure components.
- Derived consumers:
  - `searches.target` renamed to `request`. Readers: the read service, list and detail, the launch message, the page header; all are updated.
  - `leads.position` now means the agent's order. Readers: `listBySearch`, read by the read service and the page.
  - The stream event union grows. Readers:
    - the frontend validator (extended);
    - Lead Radar's monitor (ignores tool events);
    - the server's streaming mapper (extended);
    - other built-in apps (they ignore unknown types or are rebuilt on 7).
  - The binding status may go TERMINATED → ATTACHED. Readers:
    - Agent activity / running feed (told through `agentActivityChanged`);
    - Lead Radar `onRunEnded` (conditional writes, unchanged).
- Deliberately left alone:
  - Socratic Math Teacher's own chat. It keeps working on contract 7 after a rebuild; moving it to the panel is FU-001.
  - The desktop's read-only app run view (autobyteus-732).
  - The desktop Configure.
  - Lead Radar's companies, scoring, sites list and key handling.
  - The node-update, extension, devkit-entry and listing contracts.
- Follow-ups (`follow-ups.md`): FU-001 Socratic onto the panel; FU-002 Lead Radar TESTING.md's environment-key gate versus the no-environment-keys rule; FU-003 an automatic idle shutdown of app bindings for apps that want the framework to do it at every turn end (only if a second app asks).

## Terminology

| Term | Meaning here |
| --- | --- |
| Conversation | One app binding with its run(s) and stored history, seen as a chat (for a team binding: one member's). One Lead Radar search has one conversation (its binding). Added to `GLOSSARY.md` |
| Reopen | Bring a TERMINATED binding back to ATTACHED: its run is restored with its memory. ORPHANED (the run is gone) cannot be reopened. Added to `GLOSSARY.md` |
| Idle shutdown | The existing word (`delegated-run-idle-shutdown.ts`): end a run only when it is quiet, as its run owns that check (`tryPrepareIfQuiescent`: no input dispatch, no turn, no pending command, no interrupt, no running background task); the next message restores it with its conversation. Delegated runs do it by a timer; an app does it for its binding when it asks (`agentExecution.shutDownIfIdle`). The binding ends TERMINATED with reason `idle_shutdown` and can be reopened. `GLOSSARY.md` gets the word with both uses. (SR-004 called it "release"; that word is dropped) |
| Request (Lead Radar) | The user's sentence for a search (was "target"). It may contain the website or product name |
| Chat work (Lead Radar) | Work the agent does for a chat message. While it lasts the search shows "Working" and the agent's tools are accepted |

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Path (Evidence) | Target Path | Spine IDs |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | `startSearch({target})` ≤ 300, launch message "Find leads for this target" | `startSearch({request})` ≤ 1,000. Target domain from a website in the sentence, else the profile. Launch message "The user's request: …" | DS-L1 |
| UC-002 | Changed | `ORDER BY score DESC`; raw `postedAt` | Read `ORDER BY position` (the agent's order). The page shows the age from an ISO date, or "Date unknown" | DS-L1, DS-L4 |
| UC-003 | Changed | `time_range: year`, no dates to the agent | Tavily `include_published_date`; each result carries `publishedDate`; optional `timeRange` narrows; the instructions hold the 12/6-month rules | DS-L1 |
| UC-004 | New | — | Page mounts the framework panel for the selected search's binding | DS-F3, DS-L2 |
| UC-005 | New | — | Message → Lead Radar `sendChatMessage` → reopen if needed → watch → send. Reply and activity stream to the panel. Refusals: a restore that fails rejects the reopen with the node's text (e.g. "Codex isn't signed in …"); a turn that fails shows its message live and, after the turn, from history (`TURN_FAILURE`) | DS-L2, DS-F1, DS-F2, DS-F4 |
| UC-006 | New | — | The agent calls `submit_leads` (adds), `rank_leads`, `submit_drafts` (adds). Each accepted call notifies; the page redraws and adds a note with Show | DS-L2, DS-L3, DS-L4 |
| UC-007 | New | — | `rewrite_drafts` replaces text and resets the decision to pending | DS-L3 |
| UC-008 | New | — | Message while working → `sendChatMessage` → `sendInput` (the run queues it). The idle shutdown at the turn end does nothing while input waits (the run's own quiescence check) | DS-L2, DS-F2, DS-F4 |
| UC-009 | Changed | Stop fails the search and terminates | Stop: first search as today (fails "stopped", terminates); chat work: clears chat work, terminates. The chat stays usable (reopen) | DS-L5 |
| UC-010 | New | — | Panel reads the conversation (history); a new message reopens and continues | DS-F3, DS-F4 |
| UC-011 | New | 1.1.0 bindings are TERMINATED | Same as UC-010: reopen restores the 1.1.0 run with its memory | DS-F4 |
| UC-012 | New | — | `rank_leads` | DS-L3 |
| UC-013 | Changed | Deletes the one binding and rows | Unchanged path: one binding per search across reopenings, so `agentExecution.delete` removes the run and its history | Existing |
| UC-014 | Changed | Inline fields, native selects | Rows open sheets; help under rows; Save bar after a change | DS-P1 |
| UC-015 | New | Hand-built (Socratic) | `mountAgentChat` + `readConversation` + `reopen` + `interrupt` + activity events; backend `reopen`/`shutDownIfIdle` | DS-F1..DS-F4 |
| UC-016 | Passing through | v1.1.0 | Unchanged except the above. The failure kinds stay those of today, per cause (section "Lead Radar run-end rules") | DS-L2, DS-L6 |
| UC-017 | Passing through | `ModelConfigSection` in New run and in Run settings (`views/MobileRunSettings.vue:34-44`, `disabled: !canEdit`, the run's saved selection) | Same rows as Configure (`MobileModelSettingRows`) over the same edit rules (`useModelConfigEditing`). Run settings: a live run's rows are disabled; a stopped run's saved settings are shown, edited and saved as today | DS-P1 |

## Relevant Supplemental Task Artifacts

| Artifact Path | Purpose | Related IDs | Relationship To This Design | Status |
| --- | --- | --- | --- | --- |
| Lead Radar `ui-ux-spec.md` (path above) | Page, chat, states, copy | UC-001..UC-013, DC-L01..L10 | Normative for Lead Radar's UI. DC-L07's marks dropped (DEC-012 revised) | Approved |
| AutoByteus `ui-ux-spec.md` (path above) | Phone Configure | UC-014, UC-017, DC-P01..P06 | Normative for the phone rows | Approved |
| `mock-consistency-check.md` | Mock approval and boundaries | DEC-010..DEC-014 | Boundaries: history and busy from the framework, step words from the app, notes not stored | Approved, item 4 revised |
| `evidence/founder-phone-configure-4.jpg` | Founder's screenshot | UC-014 | Before state | Evidence |
| `/Users/normy/autobyteus_org/lead-radar-design/prototype/sdk/agent-chat.ts` | The mock's panel API stand-in | REQ-020 | The production `mountAgentChat` keeps its options and handle names | Reference |

## Task Design Health Assessment (Mandatory)

- Change posture: `Larger Requirement`.
- Current design issue found: `Yes`, at the framework boundary.
- Structural triggers that fire:
  - **A missing capability at an owner's boundary.** Every app that wants a chat rebuilds history, activity and continuation (Socratic: about 330 lines and its own message table). Response: the framework owns conversation history, activity and continuation behind its existing app boundary (`agentExecution` / `agentCommunication`). One generic panel sits on top.
  - **A lifecycle extended without a new state.** Reopen reuses the observer's existing ATTACHED transition; no parallel "paused" status. Idle shutdown reuses the run's quiescent termination and the terminal transition service.
  - **Lead Radar's one-shot tool rules.** "Running only" gating and replace-semantics tools cannot serve follow-up work. Response: one gate (`canWork`), add-semantics on the same tools, two new single-purpose tools.
- Deliberate deviations: none. The prototype stayed design-phase only and was removed from the tree.
- Root cause classification: `Boundary Or Ownership Issue`. The conversation's history, activity and continuation had no framework owner exposed to apps.
- Refactor needed now: `Yes`, bounded.
  - Lead Radar's lifecycle and tool gating move from "status running" to `canWork`.
  - The lead order moves from score to the agent's position.
  - `target` is renamed `request`.
- Evidence: Current-State Read.
- Design response: below.
- Refactor rationale: the old gating would refuse every follow-up tool. Keeping the score order would contradict DEC-003.
- Intentional deferrals: FU-001 (Socratic) and FU-003. Neither is needed for a coherent result.

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

- Contract location: this section. The SDK's TSDoc and `docs/custom-application-development.md` carry the developer-facing form after implementation.
- Shown to the founder: the plain-words summary goes in his chat with the design handoff note (see Contract validation).

### A. Framework: live events (SDK contracts `application-agent-events.ts`)

| Record / Message | Boundary | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- |
| `TOOL_STARTED` | Server → app backend and page (stream) | `invocationId` | The tool call's ID; the same in `TOOL_FINISHED` and in history | Streaming projector | Panel (step row), any app |
| | | `toolName` | The tool's name as the app declared it (app tools) or the runtime names it (built-in tools) | Projector | Panel → app `describeStep` |
| | | `arguments` | The call's arguments, or `null` when they exceed the event size limit (`APPLICATION_AGENT_EVENT_TEXT_LIMIT`) | Projector | App `describeStep` (Lead Radar reads `query`, `scope`, `timeRange`, `url`) |
| `TOOL_FINISHED` | Same | `invocationId`, `toolName` | As above | Projector | Panel |
| | | `outcome` | `SUCCEEDED` \| `FAILED` \| `INTERRUPTED` \| `DENIED` | Projector (TOOL_EXECUTION_SUCCEEDED/FAILED/INTERRUPTED, TOOL_DENIED) | Panel (step ✓ / !) |
| | | `error` | Failure or denial text; `null` otherwise | Projector | Panel (step detail) |
| `ERROR` (existing type, meaning made exact in SR-008/SR-009) | Same | `message` | **The current turn failed, and it has ended**, with the node's reason: one event per failed turn, projected from the run's `TURN_FAILED` (agent run event; for a team member, the same event on the team stream, added to `TeamAgentEvent`). It is that turn's end (see "Turn ends" below). Raw runtime `ERROR` events are no longer projected: their turn failures arrive as `TURN_FAILED`, and a run failure outside a turn reaches the app as RUN_FAILED (binding FAILED), as today | Projector + subscription | Panel (turn end with an error line), Lead Radar monitor (`turnEnded` with the message), any app (Socratic already treats it as a terminal turn event) |

Tool results are not forwarded: nothing reads them, they can be large, and apps get results through their own tools.

**Turn ends (ARCH-REV-003 AR-009).** Every turn an app sees start ends with exactly one of `TURN_COMPLETED` (it finished), `TURN_INTERRUPTED` (it was stopped) or `ERROR` (it failed), on every runtime. The stream subscription (`application-agent-stream-subscription.ts`) keeps this exact with two per-subscription rules:
- after it sends `ERROR` for turn T, it drops the next `TURN_COMPLETED` / `TURN_INTERRUPTED` whose turn ID is T or absent, until the next `TURN_STARTED` (the native runtime's trailing `TURN_COMPLETED` of a failed turn);
- it drops a `TURN_FAILED` of a turn it already reported (a later usage-limit classification); it remembers the last 32 failed turn IDs.
Codex and runtime-global failures need no rule: their `TURN_FAILED` is the only end the app gets. A subscription that connects after a turn's `ERROR` and then sees only its re-emitted classification may show one extra error line; the settle re-read corrects it (cosmetic, as the review notes).

### B. Framework: conversation read (page)

`client.agentCommunication.readConversation(address, options?: { before?: string })` → `ApplicationAgentConversationPage`.

| Field | Meaning | Written By | Read By |
| --- | --- | --- | --- |
| `address` | The conversation read (binding, member) | Server | Panel |
| `entries` | Oldest first; whole turns (the history window rule) | Server, from `AgentRunViewProjectionService` (team member: its member projection) | Panel |
| `entries[].kind` | `USER_MESSAGE` \| `AGENT_TEXT` \| `TOOL_CALL` \| `TURN_FAILURE` | Server | Panel |
| `entries[].entryId` | Stable within the history (the replay event ID) | Server | Panel (de-duplication on settle) |
| `entries[].turnId` | The turn group; entries of one turn share it | Server | Panel (folds steps per turn) |
| `entries[].at` | ISO time, or `null` when the trace has none | Server | Panel (day separators) |
| `USER_MESSAGE.text` | The person's message as sent (agent-to-agent deliveries are left out) | Server | Panel → app `presentUserMessage` |
| `AGENT_TEXT.text` | The agent's reply text | Server | Panel |
| `TOOL_CALL.invocationId`, `toolName`, `arguments`, `outcome` (`SUCCEEDED`/`FAILED`/`INTERRUPTED`/`DENIED`/`RUNNING`), `error` | As in A, with A's size rule: `arguments` is `null` when its JSON exceeds `APPLICATION_AGENT_EVENT_TEXT_LIMIT` (one shared function in the projector's folder, used by both the projector and the mapper; tested on both). `RUNNING` for a call of the current turn | Server | Panel |
| `TURN_FAILURE.message` | The failed turn's reason as the node recorded it (the `turn_failure` replay event: `turn-failure-replay-placement.ts:9-24`; one per failed turn, the latest record wins). Example: "Codex isn't signed in on the node this agent runs on. …" | Server (from `turn_failure`) | Panel: the turn's error line, the same look as a live `ERROR` |
| `earlier` | Opaque cursor for the page before; `null` at the start | Server (wraps the history cursor and the page's first turn ID) | Panel (load earlier) |
| `working` | The binding's run works now (the observer's working fact) | Server | Panel (busy on open) |
| `ended` | The binding is not ATTACHED (no live connection possible until reopened) | Server | Panel (connect or not) |

Reasoning and compaction entries are not exposed (nothing in an app's chat reads them). A refusal before any turn (a reopen whose restore fails) is not part of history: the panel shows the rejection's text, and a reload no longer shows it, because nothing was sent.

### C. Framework: reopen, idle shutdown, interrupt

| Operation | Side | Input | Result | Rules |
| --- | --- | --- | --- | --- |
| `agentExecution.reopen(bindingId)` | Backend | binding ID | the binding (ATTACHED) | The app's binding; the app must be active (`requireApplicationActive`, as every app-facing method). ATTACHED/TERMINATING/FAILED: returned as is. TERMINATED: (1) the run is restored through its owner's restore that reports its reason (agent: `restoreAgentRun`; team: `restoreForInput`); (2) the observer is attached with `awaitInitialAttached`, so reopen resolves after ATTACHED is persisted, with no RUN_STARTED (prototype P2). Restore failure: rejects with code `RUN_NOT_RESTORED` and the node's text (e.g. `RuntimeNotSignedInStartError`'s); the binding stays TERMINATED. The run ends again between (1) and (2): rejects `TARGET_NOT_AVAILABLE`; the binding stays TERMINATED. ORPHANED or unknown: `TARGET_NOT_AVAILABLE`. No lifecycle event to the app (the app asked). The running feed is told |
| `agentCommunication.reopen(address)` | Page | address | the binding's status | Same rules (owner-only page route) |
| `agentExecution.shutDownIfIdle(bindingId)` | Backend | binding ID | `{ shutDown: boolean; binding }` | Idle shutdown of the binding's run (see Terminology). The binding must be ATTACHED or FAILED, else `shutDown: false`. The run's owner prepares its termination only if it is quiet; not quiet or not active → nothing changes, `shutDown: false`. Quiet → the binding ends TERMINATED with reason `idle_shutdown` (RUN_TERMINATED with `payload.reason: "idle_shutdown"`, record D `DONE`, or `FAILED` for a FAILED binding) → `shutDown: true`. Order and failure handling: DS-F2 |
| `agentCommunication.interrupt(address)` | Page | address | — | Interrupts the current turn of the binding's run (of the member, for a member address) through the run's own `interrupt` (team: the root's member command `kind: "interrupt"`). Nothing when no turn runs; refused when the binding is not ATTACHED or FAILED (as input) |

Serialization: one per-binding operation queue (`ApplicationBindingOperationQueue`, its own file) runs `sendRunInput`, `reopen`, `shutDownIfIdle`, `terminate`/`end` and `delete` of one binding one after another. The quiet check itself is the run's (inside its dispatch queue, atomic with input admission), so an input admitted before it makes the run not quiet.

### D. Framework: chat panel (`@autobyteus/application-frontend-sdk/agent-chat`)

```ts
mountAgentChat(options: {
  client: ApplicationClient;
  agentName: string; subtitle?: string; placeholder?: string; suggestions?: string[]; launcherLabel?: string;
  roomFor?: HTMLElement;                       // wide pages: gets `abc-room` while the panel is docked
  conversation: AgentChatConversation | null;
}): AgentChatHandle;

type AgentChatConversation = {
  address: ApplicationAgentTargetAddress;
  send?: (text: string) => Promise<void>;      // default: reopen if ended → connect → connection.sendInput
  stop?: () => Promise<void>;                  // default: agentCommunication.interrupt(address)
  describeStep?: (step: { toolName: string; arguments: Record<string, unknown> | null }) => string; // default: toolName
  presentUserMessage?: (message: { text: string; isFirst: boolean }) => string;                       // default: text
};
type AgentChatHandle = {
  open(): void; close(): void; isOpen(): boolean; showLauncher(shown: boolean): void; setSubtitle(text: string): void;
  setConversation(conversation: AgentChatConversation | null): void;
  addNote(note: { text: string; action?: { label: string; run: () => void } }): void; // page-only, not stored
  dispose(): void;
};
```

The look comes from CSS custom properties `--agent-chat-*`, with fallbacks; the panel has no colours of its own (DC-L08). The phone layout is a bottom sheet below 900 px (DEC-010).

Style delivery (AR-008): the panel brings its own styles. `agent-chat/agent-chat-styles.ts` exports the stylesheet text; `mountAgentChat` adds one `<style data-autobyteus-agent-chat>` to the page's document the first time it mounts (later mounts reuse it; it stays for the page's life). The app adds no stylesheet, and neither the SDK build (`tsc`) nor the devkit bundler (esbuild → `app.js`) changes. The package's public contract stays one call: `exports["./agent-chat"]` → `dist/agent-chat.js` (+ `.d.ts`). App pages are served without a content security policy today; if one is added later it must allow this style element (noted in the guide).

Default send (when the app gives no `send`): `agentCommunication.reopen(address)` (returns at once for an ATTACHED binding) → connect → `sendInput`. An app that ends its runs by idle shutdown sends through its own backend instead (Lead Radar does), so its own order holds.

### E. Lead Radar: stored data (migration `002_chat_and_request.sql`)

| Record | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- |
| `searches` | `request` (renamed from `target`, NOT NULL) | The user's sentence (≤ 1,000 characters for new searches; old rows keep their target text, which is a valid request) | Launch service | Launch message, read service, page header, chat's first message |
| `searches` | `chat_work_since` (TEXT, NULL) | Set when a chat message is sent and chat work has not ended; cleared by the run-end rules (an accepted idle shutdown, a stop, any other run end) or at worker start | Lifecycle service (conditional writes) | Tool gate (`canWork`), read service → `working` |
| `leads` | `position` (existing) | The agent's order, 0-based, contiguous per search | `submit_leads` (appends), `rank_leads` (all) | `listBySearch ORDER BY position` |
| `leads` | `posted_at` (existing) | New rows: `YYYY-MM-DD` from the source date, or NULL. Old rows: whatever 1.1.0 stored | `submit_leads` | Page age display |

Nothing else changes. Tavily dates are not stored: no reader needs them, and the agent receives them in the tool output.

### F. Lead Radar: tools (manifest `agentTools`)

| Tool | Change | Accepted when | Effect |
| --- | --- | --- | --- |
| all app tools except `report_search_failure` | gate | `canWork`: `status = 'running'` or `chat_work_since IS NOT NULL` | Refusal text: "The work on this search has stopped." |
| `search_tavily` | + optional `timeRange` (`day`\|`week`\|`month`\|`year`; posts default `year`; also narrows `news`). Output results + `publishedDate` (`YYYY-MM-DD` or `null`) | gate | Tavily `include_published_date: true`, `time_range` |
| `submit_leads` | `postedAt` pattern `^\d{4}-\d{2}-\d{2}$` (optional). Semantics: no leads yet → the first list (today's rules incl. the empty-list rules, `leads_submitted_at`); leads exist → adds: each URL new to the search (a duplicate is refused, naming it), 1..maxLeads per call, positions after the last | gate; profile present | Same source, own-site and quote checks as today |
| `rank_leads` (new) | `{ leadUrls: string[] }` | gate; leads exist | Every lead of the search exactly once (else refused, naming the missing or unknown URL) → positions 0..n-1 |
| `submit_companies` | gate only | gate | As today |
| `submit_drafts` | First search (status `running`, no drafts yet): today's exact rule, completes the search. Otherwise: adds drafts for leads without one, each lead scoring ≥ 5, at most 5 per call | gate; leads submitted | Same disclosure rules |
| `rewrite_drafts` (new) | `{ drafts: [{ leadUrl, text }] }` | gate | Each lead has a draft (else refused). Text replaced, `edited_text` cleared, decision `pending`, `decided_at` NULL (DEC-007). Same disclosure rules |
| `report_search_failure` | unchanged | `status = 'running'` | As today. In chat work the agent answers in words |

### G. Lead Radar: backend queries and commands

| Name | Input | Result | Change |
| --- | --- | --- | --- |
| `startSearch` | `{ request }` | `{ searchId }` | renamed field, 1,000 limit |
| `sendChatMessage` (new) | `{ searchId, text }` | `{ accepted: true }` | See DS-L2. Text 1..the framework's input limit. Refusals reject the command with plain text, after chat work is cleared: no conversation ("This search has no conversation."); a reopen that fails (the node's text, e.g. not signed in); input refused (the node's text) |
| `stopSearch` | `{ searchId }` | — | First search as today; chat work: clear and terminate |
| `listSearches` | — | items + `request`, `working` | `working = chat_work_since IS NOT NULL` |
| `getSearch` | `{ searchId }` | detail + `request`, `working`, `conversation: { bindingId } \| null` | `conversation` from `findByLaunchRequestId` (the framework owns the binding; not stored) |

- Identities and relationships:
  - A search has at most one binding (`launchRequestId = searchId`), kept across reopenings.
  - Leads belong to their search and are unique by `(search_id, url)`.
  - A draft belongs to one lead.
  - The conversation's entries belong to the binding's run history (framework-owned); Lead Radar stores none of them.
- Invariants and lifecycle:
  - `status`: `running` → `done` | `failed` (unchanged machine, conditional writes).
  - `chat_work_since`: NULL → set (send) → NULL (idle shutdown, stop, run end, worker start); each write is conditional.
  - Binding: ATTACHED → TERMINATED (idle shutdown, stop, end) → ATTACHED (reopen) … → deleted with the search.
- Examples:
  - Conversation page (finished search):
    `{ "address": {"bindingId":"b1","memberAddress":null}, "entries": [ {"kind":"USER_MESSAGE","entryId":"e1","turnId":"t1","at":"2026-12-12T09:00:01Z","text":"The user's request: cal.com — small agencies\nSettings…"}, {"kind":"TOOL_CALL","entryId":"e2","turnId":"t1","at":"…","invocationId":"c1","toolName":"search_tavily","arguments":{"query":"scheduling tool for my agency","scope":"posts"},"outcome":"SUCCEEDED","error":null}, {"kind":"AGENT_TEXT","entryId":"e9","turnId":"t1","at":"…","text":"Found 8 leads…"} ], "earlier": null, "working": false, "ended": true }`
  - Live events of a chat turn: `TURN_STARTED` → `TOOL_STARTED {invocationId:"c7", toolName:"search_tavily", arguments:{query:"…", scope:"posts", timeRange:"month"}}` → `TOOL_FINISHED {…, outcome:"SUCCEEDED", error:null}` → `TOOL_STARTED {toolName:"submit_leads", arguments:null}` (too large) → … → `TEXT_DELTA` × n → `TURN_COMPLETED`.
  - Edge cases:
    - `submit_leads` add with an existing URL → refused: "Already in this search: <url>. Send only new posts.";
    - `rank_leads` missing one → refused: "Every lead exactly once; missing: <url>.";
    - reopen of an ORPHANED binding → `TARGET_NOT_AVAILABLE`;
    - `shutDownIfIdle` with a queued message → `{ shutDown: false }`;
    - reopen when the runtime is not signed in → rejected `RUN_NOT_RESTORED` with "Codex isn't signed in on the node this agent runs on. …"; Lead Radar clears chat work and the panel shows the text.

### Lead Radar run-end rules (AR-003)

The signals a search's run gives Lead Radar, and what each one writes. Today every stream signal fails a running search and ends the run (`failureForSignal`, `onStreamSignal`), and RUN_TERMINATED/FAILED/ORPHANED fail a running search (`onRunEnded`). With chat work and idle shutdown, an idle shutdown would itself produce RUN_TERMINATED and a `closed` stream, so the stored failure kind would depend on which arrives first. The rules below keep one cause, one kind (Lead Radar DESIGN.md) by two choices:

- **The turn's own end decides, after the idle shutdown is accepted.** The writes for the first search and for chat work happen only when `shutDownIfIdle` answers `shutDown: true`.
- **The idle shutdown's own echoes write nothing.** `onRunEnded` ignores RUN_TERMINATED with `payload.reason: "idle_shutdown"` (only Lead Radar asks for it on its bindings). The monitor's `closed` with `BINDING_ENDED` only unwatches: every binding end also reaches `onRunEnded`, which the framework delivers at least once.

Signal changes in `search-run-monitor.ts` (what the monitor tells the lifecycle):
- `turnEnded { interrupted: boolean; errorMessage: string | null }` replaces `turnCompleted`, `turnInterrupted` and `error`, one per turn end (section A, "Turn ends"): `TURN_COMPLETED` → `{ interrupted: false, errorMessage: null }`; `TURN_INTERRUPTED` → `{ interrupted: true, errorMessage: null }`; `ERROR` → `{ interrupted: false, errorMessage: message }`. No pairing state is kept. A failed turn therefore always reads as `run_failed`, never `incomplete`, on every runtime and whether it is handled before or after RUN_FAILED (CRR-003 CR-006, ARCH-REV-003 AR-009).
- `closed { reason }` and `followFailed` stay.

Every handler runs in the per-search queue (`search-work-queue.ts`), so a send, a turn end and a run end of one search never interleave in the worker. Every write is a conditional update, as today.

States at the time of the signal: **R** = the first search is running (`status = 'running'`); **C** = chat work is open (`chat_work_since` set); R and C may both hold (a message sent during the first search).

| Signal | First: framework call | R only | C only | R and C | Neither |
| --- | --- | --- | --- | --- | --- |
| `turnEnded` | `shutDownIfIdle` | `shutDown: true` → fail: `run_failed` with `errorMessage` if the turn failed; else `stopped` "The run was interrupted." if `interrupted`; else `incomplete` "The agent finished without delivering results." (today's kinds and texts). `shutDown: false` → nothing (input waits, or the binding already ended and its end event decides) | `shutDown: true` → clear chat work. `false` → nothing | `shutDown: true` → both: the R write, then clear chat work. `false` → nothing | `shutDown: true` → nothing to write. `false` → nothing |
| then, when `shutDown: true` | — | unwatch; notify if a row changed | same | same | unwatch |
| `closed`, reason `BINDING_ENDED` | — | unwatch only (`onRunEnded` decides) | same | same | same |
| `closed`, any other reason (`STREAM_FAILED`, `RUNTIME_UNAVAILABLE`, `ABORTED`, `WORKER_STOPPED`); `followFailed` | after the writes: `terminate` | fail `run_failed` (today's texts) | clear chat work | both | — |
| then | — | unwatch; notify | same | same | unwatch |
| RUN_TERMINATED, reason `idle_shutdown` | — | nothing (the turn end above wrote) | nothing | nothing | nothing |
| RUN_TERMINATED, any other reason (`user_stopped` from Agent activity, `application_stopped`, `runtime_terminated`, Lead Radar's own `explicit_terminate`) | — | fail `run_failed` "The run ended before delivering results." (today) | clear chat work | both | — |
| RUN_FAILED | after the writes: `shutDownIfIdle` (accepted for FAILED bindings) | fail `run_failed` with the binding's error (today) | clear chat work | both | `shutDownIfIdle` only |
| RUN_ORPHANED | — | fail `interrupted` (today) | clear chat work | both | — |
| then (each run end) | — | unwatch; for RUN_FAILED only when `shutDown: true`. When `shutDown: false` (a turn still runs) the watch stays, and that turn's end (`turnEnded`, always sent: section A) runs the idle shutdown again, so a failed run is never left live waiting for a message (U-003). Notify if a row changed | same | same | same |
| Stop (`stopSearch`, from the page or the panel) | after the writes: `terminate` | fail `stopped` "You stopped this search." (today) | clear chat work | both | — |
| then | — | unwatch; notify | same | same | unwatch |
| Worker start (`recoverOnStart`) | after the writes: `terminate` every ATTACHED and every FAILED binding (today: ATTACHED only; a FAILED binding's run may still be live) | fail `interrupted` (today) | clear all chat work (`clearAllChatWork`) | both | — |

Who writes first: on every path the R write and the chat-work clear are made by one handler, inside the queue, before the handler unwatches; the only end Lead Radar causes without writing first (the idle shutdown) is answered by the turn-end handler after it returns, and its echoes write nothing. Lead Radar's own Stop and `followFailed` write first, then terminate, as today, so their RUN_TERMINATED finds nothing left to change.

An unexpected run end clears chat work on every path: a user's stop from Agent activity (RUN_TERMINATED `user_stopped`), an app Stop (`application_stopped`), a run that died (`runtime_terminated`), a failure (RUN_FAILED), a node restart (RUN_ORPHANED), and the worker's own restart (`recoverOnStart`).

### Data Contract Validation

| UC ID | Flow Step (Refusals Included) | Reads | Writes | Served? |
| --- | --- | --- | --- | --- |
| UC-001 | Start with a sentence; a website in it gives the target domain; > 1,000 refused | request | searches row | Yes |
| UC-002/003 | Agent gets `publishedDate`; delivers `postedAt`; page shows age | Tavily dates | leads | Yes |
| UC-004/010 | Open chat: `getSearch.conversation` → `readConversation` (ended or open) → connect if open | history, working, ended | — | Yes |
| UC-005 | Send on a finished search: chat work set → reopen → watch → sendInput; reply streams. Reopen refused: chat work cleared, the text shown. A failed turn: `TURN_FAILURE` entry after the turn | binding | `chat_work_since` | Yes |
| UC-006 | `submit_leads` add, `rank_leads`, `submit_drafts` add; duplicate URL refused | leads | leads, drafts | Yes |
| UC-007 | `rewrite_drafts`; lead without a draft refused | drafts | drafts | Yes |
| UC-008 | Send while working: sendInput queues; turn end → `shutDownIfIdle` → `shutDown:false` → wait for the next turn end | run's quiet check | — | Yes |
| UC-009 | Stop in chat work: clear chat work, terminate; the next message reopens | — | `chat_work_since`, binding | Yes |
| UC-011 | 1.1.0 search: binding TERMINATED → reopen restores the 1.1.0 run with its memory; the restored run must use the 1.2.0 instructions and tools (escalation trigger; AC-011 asks for a re-rank) | binding | binding | Yes (prototype P2/P3 on the native runtime; Codex/Claude and the instructions in validation, AC-011) |
| UC-012 | `rank_leads` | leads | positions | Yes |
| UC-013 | Delete: unchanged (one binding) | — | — | Yes |
| UC-015 | Panel defaults: reopen → connect → send; interrupt; describeStep default; styles added by the panel | all of B–D | — | Yes |
| UC-017 | Run settings: stopped run → rows with its saved settings, edit, Save; live run → rows disabled | the run's saved selection | the run's selection (existing save) | Yes |

- Checks run against real dependencies: the design-phase prototype (see Contract validation).
- Contract changes the validation caused: see Contract validation.

### Contract validation (DESIGN.md rule 13)

- Prototype: a minimal reopen in the host (observer `attachBinding`), the projector's tool events and the backend `reopen` capability.
- Run on a built isolated node (`dist/app.js`, a test-owned data root) with:
  - the probe application's single agent on the native runtime;
  - a scripted LM Studio stand-in (`NATIVE_CALL` makes the model call the app tool).
- No key, no account. The founder's node and installed copy were not touched.
- Flows walked:
  - P1: tool activity reaches the app backend's stream;
  - P2: end → reopen: same binding and run, ATTACHED again;
  - P3: a message after reopening continues the same conversation (the model receives the earlier turns);
  - P4: the stored history of the app run holds user messages, agent text and tool calls;
  - P5 refusals: input to an ended binding without reopening; reopening an unknown binding.
- Result: **passed** (`evidence/prototype/result.md`, `receipt.json`, `run-summary.txt`):
  - P1: tool events carry the declared name, arguments and the FAILED outcome with its error.
  - P2/P3: the same binding and run come back ATTACHED after a reopen. The model receives all earlier turns.
  - P4: the stored history holds three turns with user messages, the tool call and text segments.
  - P5: both refusals answer as designed.
- One contract detail changed by the prototype: `reopen` must resolve only after the ATTACHED transition is persisted. The prototype's first version returned while the binding still read TERMINATED (it attached with `emitAttachedEvent: false`, which does not wait); the test waited instead. Production: the observer's new `awaitInitialAttached` option (section C, DS-F2).
- A second confirmation: the old subscription closes with `BINDING_ENDED` at the end, so the app subscribes again after reopening, before it sends (DS-L2).
- Prototype code: copied to `evidence/prototype/` (`prototype-server.patch`, the test) and removed from the source tree. The build output was deleted.

## Persisted Data / State Transition Decision (Mandatory When Persisted Data May Be Affected)

- Stored subject:
  - Lead Radar `app.sqlite` per installation: tens to hundreds of searches, ≤ 20 leads each.
  - AutoByteus binding records (status field only; no shape change).
  - Run history (no change).
- Code-model change:
  - `searches.target` → `request`;
  - new nullable `searches.chat_work_since`;
  - `leads.position` meaning (order) unchanged in storage.
- Normal reader/writer behavior: the repositories read and write current columns only.
- Required semantics: an old row's `target` text is a valid `request`, and an old `posted_at` text is shown as text.
- Decision: `Migration Required`, Lead Radar only.
- Rationale:
  - The column rename keeps one name everywhere (Principle 9).
  - A rebuild is impossible: the data is the user's.
  - Cost: two `ALTER TABLE` statements on a small file.

### Migration Plan

- Current schema: 001. New: `002_chat_and_request.sql`:
  - `ALTER TABLE searches RENAME COLUMN target TO request;`
  - `ALTER TABLE searches ADD COLUMN chat_work_since TEXT;`
- Trigger: the framework's numbered app migrations at worker start (as 001).
- Owner: the `src/backend/migrations/` file only. Runtime code is current-schema only.
- Completion marker: the framework's migration ledger. The SQL is idempotent by ledger, never re-run.
- Validation: unit test on a 1.1.0-shaped database (row with `target`, leads with free-text `posted_at`) migrated, then read.
- Backup and rollback: the framework's app-data handling, as for 001. A failed migration leaves the app quarantined with the reason (existing behavior).
- Old and new application access at once: not possible; one installed version runs.

| Migration Step | Source | Target | Owner | Validation | Failure |
| --- | --- | --- | --- | --- | --- |
| Rename `target` | 001 | 002 | `002_chat_and_request.sql` | Unit: old row readable as `request` | Worker start fails with the SQL error; app shown unavailable |
| Add `chat_work_since` | 001 | 002 | same | Unit: NULL for old rows | same |

AutoByteus bindings need no migration: the status values are unchanged; only a new transition is allowed.

## Data-Flow Spine Inventory

| Spine ID | Scope | Use Case(s) | Attached At | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-F1 | Return-Event | UC-005, UC-006, UC-015 | DS-L2 at AgentRun; DS-F3 at the panel's connection | Runtime tool/text events | App backend observer and page connection | `ApplicationAgentStreamEventProjector` | Activity events |
| DS-F2 | Primary End-to-End | UC-005, UC-008, UC-010, UC-011, UC-015 | — | `agentExecution.reopen` / `shutDownIfIdle` | Binding ATTACHED / TERMINATED (`idle_shutdown`) | `ApplicationRunBindingContinuationService` (behind the host) | Continuation and idle shutdown |
| DS-F3 | Primary End-to-End | UC-004, UC-005, UC-010, UC-015 | — | Page `readConversation` | Panel entries | `ApplicationAgentConversationService` (new, in `application-agent-communication/`) | History |
| DS-F4 | Bounded Local | UC-004..UC-010 | DS-F3 at the panel | Panel state (history, connection, busy, send, stop, settle) | Rendered chat | `agent-chat` panel controller | The one chat state machine |
| DS-L1 | Primary End-to-End | UC-001..UC-003 | — | `startSearch` | Leads in the agent's order with dates | Lead Radar launch/result services | Search |
| DS-L2 | Primary End-to-End | UC-005, UC-006, UC-008, UC-016 | — | `sendChatMessage` | Turn end → idle shutdown → writes | `SearchChatService` (new) + `SearchLifecycleService` | Chat work |
| DS-L3 | Bounded Local | UC-006, UC-007, UC-012 | DS-L2 at the agent's tool calls | Tool call | Rows written, notification | `SearchResultService` | Add/rank/rewrite rules |
| DS-L4 | Return-Event | UC-002, UC-006 | DS-L3 at the notify step | `search-changed` | Page redraw + chat note with Show | Page app controller | Live results |
| DS-L5 | Primary End-to-End | UC-009 | — | `stopSearch` | Chat work cleared, run terminated | `SearchLifecycleService` | Stop |
| DS-L6 | Return-Event | UC-005, UC-009, UC-016 | DS-L2 at the idle shutdown and at any run end | RUN_TERMINATED / RUN_FAILED / RUN_ORPHANED; stream `closed` | Rule table writes, or nothing for the idle shutdown's echoes | `SearchLifecycleService` | No race on the failure kind; chat work cleared on every end |
| DS-P1 | Primary End-to-End | UC-014, UC-017 | — | Row tap | Draft value → Save | `MobileApplicationConfigure`; New run; Run settings | Phone settings |

**Area (owners and files):**
- framework:
  - contracts `application-agent-events.ts`, `application-agent-communication.ts`, `index.ts`;
  - server: see the File Mapping (streaming projector; orchestration host, continuation service, operation queue, observer; agent and team run services and the team root; run access and execution scope; the conversation service and mapper in `application-agent-communication/`; runtime contracts and compositions; page routes, Studio and standalone; worker protocol and context);
  - frontend SDK `application-client.ts`, `application-client-transport.ts`, the page transport (`create-application-backend-mount-transport.ts` and the iframe transport), `application-agent-event-validator.ts`, new `agent-chat/`;
  - backend SDK `index.ts` (types);
  - devkit templates;
  - built-in app manifests;
  - docs.
- Lead Radar: see the File Mapping.
- Phone: see the File Mapping.

## Primary Execution Spine(s)

- DS-F2 reopen:
  `App backend (worker capability) / page route → host.reopenRunBinding [startup gate, requireApplicationActive] → ApplicationBindingOperationQueue.run(bindingId) → ApplicationRunBindingContinuationService.reopen → bindingStore.getBinding (the app's own) → status TERMINATED? → scope.agentExecution.restoreAgentRun(runId) [ApplicationRunAccess.agentRuns.restoreAgentRun: active run, else restore; rethrows its error] / scope.teamExecution.restoreTeamRunForInput(teamRunId) [teamRuns.restoreForInput: refusal with its text] → runObserverService.attachBinding(binding, { awaitInitialAttached: true }) → lifecycleGateway.observeBoundRun → observeAgentRunLifecycle → resolveAgentRun (the live run; no second restore) → ATTACHED phase → handleAttached → bindingStore.persistBinding(ATTACHED, terminatedAt null) → initial ATTACHED settled → runningFeed.agentActivityChanged → binding`
  - Refusal (UC-005): restore throws (e.g. `RuntimeNotSignedInStartError` from the AGY, Grok or ACP backend factory) → the continuation service rejects `RUN_NOT_RESTORED` with the error's message → the worker capability / page route carries code and text → Lead Radar clears chat work and rejects `sendChatMessage` with the text → the panel's error box shows it. The binding stays TERMINATED; nothing was attached.
  - `attachBinding` answers `false` (the run ended in between) → `TARGET_NOT_AVAILABLE`; binding stays TERMINATED.
- DS-F2 idle shutdown:
  `App backend → host.shutDownRunBindingIfIdle → queue.run(bindingId) → continuation.shutDownIfIdle → binding ATTACHED or FAILED? (else shutDown:false) → scope.prepareIdleShutdown(runtime) [agent: AgentRunService.prepareIdleShutdownAsOwner → AgentRunManager.tryPrepareAgentRunTerminationIfQuiescent(activeRun); team: TeamRunService.prepareIdleShutdownAsOwner → RootTeamRun.tryPrepareShutdownIfQuiet] → (not_active | not_quiet → shutDown:false) → prepared → runObserverService.detachBinding → prepared.finish() [commit().finish(); accepted → history catalog records the run terminated, as the owner's Stop does] → terminalTransitionService.transition(TERMINATED, reason "idle_shutdown", endedWhileWorking false) → RUN_TERMINATED { reason: "idle_shutdown" } + running feed → shutDown:true`
  - Order, and what cancels a preparation: until `finish` is called, any failure (the binding read, the detach) calls `prepared.cancel()` (input is admitted again and the run's queued input drains, `agent-run-termination.ts` `cancelPrepared`), re-attaches the observer (`attachBinding` without waiting; the run is live, so it is not restored again) and rethrows. After `finish` is called the preparation is committed and cannot be cancelled: a `finish` that is not accepted or throws is followed by the owner's Stop (`terminateAgentRun` / `terminateTeamRun` through the scope; it joins the committed preparation and retries the provider end) and the terminal transition is still written, as `endBinding` does today.
  - Why prepare before detach: a run that is not quiet keeps its observer the whole time (no window without FAILED or working reports). Why detach before finish: the observer would otherwise report the end as `runtime_terminated` and race the host's `idle_shutdown` transition.
  - `not_active` (the binding is ATTACHED but its run already ended): nothing changes; the attached observer reports that end as today (`runtime_terminated`, within its 1-second poll / the team's lifecycle).
- DS-F2 interrupt:
  `Page route → host.interruptRun [requireApplicationActive] → authorizeTarget(app, address) (ATTACHED or FAILED) → scope.agentExecution.interruptAgentRun(runId) [agentRunReads.getActiveRun(runId)?.interrupt()] / scope.teamExecution.interruptTeamMember(teamRunId, memberRunId) [the root's member command kind "interrupt"]`
- DS-F3:
  `Page → GET /rest/application-pages/:app/:token/agent-conversations/:bindingId?member=…&before=… (api/rest/application-page-agent-conversations.ts, registered by api/rest/application-pages.ts) → ApplicationPlatformRestContracts.agentConversations.read (AFB-001) → ApplicationAgentConversationService.read(app, address, before) → host.getRunBinding (the app's own; any status) + host.isBindingWorking → scope.history.agentRunHistory(runId, page) / teamMemberHistory(teamRunId, memberRunId, page) [ApplicationRunAccess.runViews: AgentRunViewProjectionService / TeamMemberRunViewProjectionService, AFB-004] → ApplicationAgentConversationMapper (entries, TURN_FAILURE, size rule, cursor wrap) → page`. The standalone host registers the same route in `register-standalone-application-rest.ts` over the same contract.
- DS-L1:
  `Page startSearch → SearchLaunchService.start [per-search queue] (request ≤ 1,000, website from sentence) → row → startAgent(no initial input) → watchSearchRun → agentExecution.sendInput(launch message) → agent: search_tavily(posts, publishedDate) → submit_profile → submit_leads (first list, ordered) → submit_drafts (complete) → read ORDER BY position`
  - Why this order (CRR-003 CR-004; the same rule as the chat send, "Concrete Examples"): a first turn that ends at once (the agent gives up, or answers in text only) must reach the watch, or the search stays running and the binding ATTACHED. The launch holds the per-search queue until `sendInput` returns, so a turn end that arrives meanwhile is handled after it.
  - Refusals: `startAgent` fails → `failLaunch` (as today). The watch cannot subscribe → `followFailed` (rule table). `sendInput` refused or throws → `failLaunch` with the node's text, then `terminate` the binding and unwatch.
- DS-L2:
  `Panel send → command sendChatMessage → SearchChatService.send [per-search queue] → beginChatWork (conditional) → binding TERMINATED ? agentExecution.reopen : — → watchSearchRun (if not watched) → agentExecution.sendInput → notify → … monitor turnEnded {interrupted, errorMessage} → SearchLifecycleService.onTurnEnded [per-search queue] → agentExecution.shutDownIfIdle → shutDown ? (rule table: first-search write, clear chat work, unwatch, notify) : nothing`
  - Refusal: reopen or `sendInput` rejects → `endChatWork` (conditional) → notify → the command rejects with the node's text.
- DS-L5:
  `Panel/page Stop → stopSearch → [per-search queue] running ? fail "stopped" : — → clear chat work → terminate → unwatch → notify`
- DS-P1:
  `Row tap → sheet (choice / text / multi-choice / model setting) → draft value → Save bar → existing save mutation → refusal at its field`
  - Model settings (Configure, New run, Run settings): `MobileRuntimeModelRows → MobileModelSettingRows(schema, modelConfig, disabled, applyDefaults) → useModelConfigEditing (defaults and sanitizing as automatic writes; thinking state, toggle and read-only reason; dependent edits; per-key validation errors) → row (switch for Thinking, choice sheet with "Default" for an enum, text sheet for a number or text) → update:llmConfig`.
  - Run settings walk (UC-017): a stopped run → `MobileRunSettings` passes the run's saved selection (`existingRunConfigStore`) and `disabled: false` → the rows show the saved values (a value the schema no longer offers is shown as stored, as the desktop's sanitizing decides) → an edit emits `update:llmConfig` → `change()` → Save (existing) → the node's refusal under the rows (existing). A live run → `disabled: !canEdit` → every row shows its value without a chevron and does not open (the shell's disabled look); the stop icon stays the way to change it (existing).

## Return Or Event Spine(s) (If Applicable)

- DS-F1:
  `AgentRun event (TOOL_EXECUTION_*, SEGMENT_CONTENT, TURN_STARTED/COMPLETED/INTERRUPTED, TURN_FAILED) → ApplicationAgentStreamRuntimeSource → ApplicationAgentStreamEventProjector.project / projectTeam (TURN_FAILED → ERROR) → subscription (drops a TURN_FAILED of a turn it already reported) → (backend) worker observer / (page) communication session → frontend validator → panel` (attached at DS-L2 at AgentRun, and at DS-F4 at the connection).
- DS-L4:
  `SearchResultService accept → publishNotification(search-changed) → page app controller → getSearch → diff with the previous snapshot (new lead IDs, drafts whose text changed, order change) → redraw → chat.addNote({text, action: Show})` (attached at DS-L3 at the notify step).
- DS-L6 (attached at DS-L2 at the idle shutdown, and at any run end):
  - `continuation.shutDownIfIdle → terminal transition → RUN_TERMINATED {reason "idle_shutdown"} → engine event journal → Lead Radar on-run-ended.ts → SearchLifecycleService.onRunEnded [per-search queue] → reason idle_shutdown → nothing`
  - `… → binding ended → streaming subscription closed BINDING_ENDED → search-run-monitor onClosed → closed {BINDING_ENDED} → onClosed [per-search queue] → unwatch only`
  - `Any other end (Agent activity stop, app Stop, runtime died, FAILED, ORPHANED) → RUN_TERMINATED/FAILED/ORPHANED → onRunEnded [per-search queue] → rule table (first-search failure, clear chat work, unwatch except FAILED, notify)`

## Bounded Local / Internal Spines (If Applicable)

- **DS-F4, the panel controller** (attached at DS-F3 at the panel).
  - Chain: `setConversation → readConversation → render(entries, working) → (!ended) connect → READY → re-read newest page (catch-up) → live events [TURN_STARTED busy; TOOL_* steps; TEXT_DELTA stream; TURN_COMPLETED / TURN_INTERRUPTED / ERROR (the three turn ends) → settle: re-read newest page, replace live turn] → close BINDING_ENDED → idle/ended`.
  - Send: `optimistic bubble (waiting if busy) → send() → (not connected) connect → busy`.
  - Stop: `stop() → "Stopped" line on TURN_INTERRUPTED or BINDING_ENDED`.
  - Errors: a live `ERROR` ends the turn (busy off, running steps marked failed) and shows as the turn's error line; it settles like any turn end (SR-009: `ERROR` returns "turn ended" in the panel model), and the history's `TURN_FAILURE` entry of that turn replaces the live line with the same look, so it stays after the settle and after a reload. A rejected `send` (reopen refused, input refused) shows its text in the panel's error box and keeps the typed message in the input.
  - Styles: the first mount adds the panel's style element (section D).
  - Why: one owner for history + live + send/stop. The settle re-read makes the stored history the source of truth, so events missed before connecting never leave the chat wrong.
- **Lead Radar per-search queue** (attached at DS-L2 at `SearchChatService`/`SearchLifecycleService`, and at DS-L6):
  - one promise chain per search ID in the worker;
  - why: a send, a turn end and a run end of one search never interleave in the app. The framework's per-binding queue covers the node side.
- **Framework per-binding operation queue** (attached at DS-F2 at the host): `ApplicationBindingOperationQueue` (own file, the terminal-transition `tails` pattern), one chain per `applicationId + bindingId`; used by the host for send, terminate, end and delete, and by the continuation service for reopen and idle shutdown.

## Spine Narratives (Mandatory)

| Spine ID | Short Narrative | Main Nodes | Governing Owner | Key Off-Spine Concerns |
| --- | --- | --- | --- | --- |
| DS-F1 | Tool calls and text the agent produces reach the app as small typed events; large arguments become null | Projector | Projector | Size limit, team mapping |
| DS-F2 | An app reopens an ended conversation: the run is restored with its memory (or the restore's reason comes back), and the binding is live again. After its work the app asks for an idle shutdown, which ends the run only if the run says it is quiet | Host, continuation service, observer, run services | Continuation service | Per-binding queue, the run's quiescent preparation, running feed |
| DS-F3 | The page reads its own conversation's stored history as chat entries, page by page | Conversation service, projection | Conversation service | Ownership check, cursor wrap, mapping |
| DS-F4 | The panel shows history, goes live when it can, settles each turn from history, and sends or stops by the app's handlers or the framework defaults | Panel controller | Panel | CSS variables, phone sheet, notes |
| DS-L1 | A sentence starts a search; the agent sees dates; leads show in its order | Launch, Tavily, result services | Result service | Website extraction, date display |
| DS-L2 | A chat message marks chat work, reopens if needed, then goes to the agent. At each turn end Lead Radar asks for an idle shutdown; the work ends, with the turn's failure rule for a first search, when the shutdown is accepted | Chat service, lifecycle | Lifecycle service | Queue, notifications |
| DS-L6 | Every end of a search's run reaches the lifecycle once by its event; the idle shutdown's own echoes write nothing, every other end applies today's failure rules and clears chat work | Lifecycle, monitor | Lifecycle service | Queue |
| DS-L3 | Tools add leads, rank all leads, add or rewrite drafts under one gate | Result service | Result service | Checks as today |
| DS-L4 | Each accepted tool call notifies; the page redraws and notes what changed, with Show | Page controller | Page controller | Diff, highlight |
| DS-L5 | Stop ends the current work and keeps every result | Lifecycle | Lifecycle | — |
| DS-P1 | Each setting is a row that opens a sheet; Save appears after a change. New run and Run settings show the model's settings with the same rows over the desktop's edit rules | Configure screen, model rows | Configure screen; model rows' rules: `useModelConfigEditing` | Model rows shared with New run and Run settings |

## Spine Actors / Main-Line Nodes

- Framework:
  - `ApplicationOrchestrationHostService`;
  - `ApplicationRunBindingContinuationService` (new) and `ApplicationBindingOperationQueue` (new);
  - `ApplicationRunObserverService`;
  - `AgentRunService` / `AgentRunManager` / `AgentRun`; `TeamRunService` / `RootTeamRun`;
  - `ApplicationExecutionScope` over `ApplicationRunAccess`;
  - `ApplicationAgentStreamEventProjector`;
  - `ApplicationAgentConversationService` (new);
  - the panel controller.
- Lead Radar:
  - `SearchLaunchService`;
  - `SearchChatService` (new);
  - `SearchLifecycleService`;
  - `SearchResultService`;
  - `TavilySearchService`;
  - the page controller.
- Phone: `MobileApplicationConfigure`; `MobileModelSettingRows` with `useModelConfigEditing`; `MobileRunSettings` (passing through).

## Ownership Map

```text
ApplicationOrchestrationHostService (autobyteus-server-ts/src/application-orchestration/services/application-orchestration-host-service.ts; existing, modified)
- Decides: Now: start/send/terminate/delete of an app's bindings. After: + thin entries for reopen, idle shutdown and interrupt (startup gate, `requireApplicationActive`, then the continuation service inside the per-binding queue); its own send/terminate/end/delete also run in that queue; `getRunBinding` and `isBindingWorking` reads for the conversation service
- Holds or writes: binding records through the store (unchanged)
- Used by: DS-F2, DS-F3 (binding ownership and working reads), DS-L2
- Does not own: the reopen and idle-shutdown orders (continuation service), run restore (run services), "quiet" (the run's termination owner), history (projections)
- Size: the file is at 500 lines today; the orders go to the continuation service and the queue to its own file, so the host gains only entries

ApplicationRunBindingContinuationService (…/application-orchestration/services/application-run-binding-continuation-service.ts; planned)
- Decides: the reopen order (restore with its reason → attach with `awaitInitialAttached` → feed) and the idle-shutdown order (prepare if quiet → detach → finish → transition `idle_shutdown`), and what cancels a preparation
- Holds or writes: nothing of its own; the observer writes ATTACHED, the terminal transition service writes TERMINATED
- Used by: DS-F2
- Does not own: when to reopen or shut down (the app), "quiet" (the run's owner)

ApplicationBindingOperationQueue (…/application-orchestration/services/application-binding-operation-queue.ts; planned)
- Decides: one operation at a time per binding
- Used by: host, continuation service (one instance, built in `create-application-orchestration-services.ts`)

ApplicationRunObserverService (…/application-run-observer-service.ts; existing, modified)
- Decides: binding status from observed run phases (ATTACHED clears terminatedAt). After: + option `awaitInitialAttached` on `attachBinding`: wait for the initial ATTACHED handling (persist + lookups) without appending RUN_STARTED; `emitAttachedEvent` keeps its meaning (waits and appends)
- Used by: DS-F2 reopen, idle shutdown (detach / re-attach)
- Does not own: when to reopen (app via the continuation service)

AgentRunService (…/agent-execution/services/agent-run-service.ts; existing, modified) and AgentRunManager / AgentRunTermination (existing, reused unchanged)
- Decides: After: + `prepareIdleShutdownAsOwner(runId)` → `not_active` | `not_quiet` | `{ prepared: { finish(): Promise<boolean>; cancel(): void } }`: the manager's `tryPrepareAgentRunTerminationIfQuiescent` on the active run; `finish` = `commit().finish()`, then `historyCatalogService.recordRunTerminated` when accepted (as `terminateAgentRunAsOwner`). `restoreAgentRun` is exposed to the scope as it is (rethrows)
- Used by: DS-F2 through `ApplicationRunAccess.agentRuns`
- Does not own: what "quiet" means (`AgentRunTermination.tryPrepareIfQuiescent`, unchanged)

TeamRunService (…/agent-team-execution/services/team-run-service.ts; existing, modified) and RootTeamRun (…/agent-team-execution/domain/root-team-run.ts; existing, modified)
- Decides: After: `RootTeamRun.tryPrepareShutdownIfQuiet()` → a preparation `{ finish, cancel }` or null: the first half of today's `shutDownIfQuiet` (its gate, the root's all-or-nothing `tryPrepareTerminationIfQuiescent`, `lifecycle = "terminating"`); `finish` = `terminate(quiet)`, `cancel` = `quiet.cancel()` and the lifecycle restored to the value it had. `shutDownIfQuiet` is rewritten on it, so one definition serves the delegated team's idle timer and the app. `TeamRunService.prepareIdleShutdownAsOwner(teamRunId)` wraps it and records `recordTeamRunTerminated` on an accepted finish; `restoreForInput` is exposed to the scope as it is
- Used by: DS-F2 through `ApplicationRunAccess.teamRuns`

ApplicationExecutionScope (…/application-platform/execution/application-execution-scope.ts, `…-contracts.ts`; existing, modified) over ApplicationRunAccess (…/agent-execution/runtime/application-run-access.ts; modified; built in `process-run-supervisor.ts`)
- Decides: After: + agent `restoreAgentRun`, `prepareIdleShutdown`, `interruptAgentRun`; team `restoreTeamRunForInput` (a refusal becomes an error with its text), `prepareIdleShutdown`, `interruptTeamMember`; + `history` (`agentRunHistory`, `teamMemberHistory`) over the new `ApplicationRunAccess.runViews` (the process's `AgentRunViewProjectionService` and `TeamMemberRunViewProjectionService`)
- Used by: continuation service, host, conversation service (AFB-004: run machinery only from `ApplicationRunAccess`)

ApplicationAgentStreamEventProjector (…/application-agent-stream-event-projector.ts; existing, modified)
- Decides: After: + TOOL_STARTED/TOOL_FINISHED from agent and team tool events; arguments over the limit → null; `ERROR` from `TURN_FAILED` (agent and team), no longer from raw `ERROR`
- Its subscription (`application-agent-stream-subscription.ts`) drops a `TURN_FAILED` of a turn it already reported (the last 32 turn IDs)

WorkingContextSnapshotBootstrapper (autobyteus-ts/src/memory/restore/working-context-snapshot-bootstrapper.ts; existing, modified) + MemoryManager (autobyteus-ts/src/memory/memory-manager.ts; existing, modified)
- Decides: After: a restored native run's working context carries the run's current system prompt (the one `SystemPromptProcessingStep` just built from the agent's current definition): `MemoryManager.replaceWorkingContextSystemMessage(content)` replaces the leading system message's content (or puts one first when the snapshot has none), before the tool-protocol repair and the snapshot persist that `bootstrap` already does. An empty prompt keeps the stored one
- Does not own: composing the prompt (`SystemPromptProcessingStep`), the conversation messages (kept as stored)
- Why here: the native runtime is the one runtime whose restore ignored the current instructions; Codex (`baseInstructions` on `thread/resume`) and Claude (the session's `carpenterSystemPrompt`, rebuilt at restore) already follow them

TeamAgentEvent (autobyteus-server-ts/src/agent-team-execution/domain/team-agent-event.ts; existing, modified)
- After: + the `TURN_FAILED` variant the presentation adapter already publishes (`agent-presentation-event.ts:113`, `collaboration-agent-presentation-adapter.ts:309-312`); the union was missing it
- Used by: DS-F1
- Does not own: delivery, validation

ApplicationAgentConversationService (autobyteus-server-ts/src/application-agent-communication/services/application-agent-conversation-service.ts; planned) + ApplicationAgentConversationMapper (same folder)
- Decides: which history a page may read (its app's binding, member; any binding status), how replay events map to entries (incl. `TURN_FAILURE`, the arguments size rule), cursor wrapping; forwards the page's reopen and interrupt to the host
- Holds or writes: nothing (read-only)
- Used by: DS-F3 (Studio and standalone page routes, through `ApplicationPlatformRestContracts.agentConversations`)
- Does not own: history storage or windows (projection services, `history-window`), binding ownership (host)
- Placement: `application-agent-communication/` already owns the page's agent communication and is composed through the runtime contracts, so no new top folder joins the server's strongly connected set (stays 77)
- Owns the port it asks (SR-013, DR-001; `docs/design-cases.md` Case 45): `ApplicationAgentConversationHistory` (`agentRunHistory(runId, page)`, `teamMemberHistory(teamRunId, memberRunId, page)` → `HistoryRead`), declared in `application-agent-communication/domain/application-agent-conversation-history.ts`. The execution scope's `history` member implements it, still over `ApplicationRunAccess.runViews` (AFB-004 unchanged), and `application-platform` imports the port type. `application-execution-scope-contracts.ts` no longer declares `ApplicationExecutionHistory`. So `application-agent-communication` imports nothing from `application-platform`; the one direction is `application-platform` → `application-agent-communication`, which the runtime composition already had

agent-chat panel (autobyteus-application-frontend-sdk/src/agent-chat/; planned)
- Entry (SR-013, DR-001): `src/agent-chat/index.ts`, inside the panel's folder. The package export `./agent-chat` points at `dist/agent-chat/index.js` and `.d.ts`, so the public subpath `@autobyteus/application-frontend-sdk/agent-chat` is unchanged. No file at the package root imports `agent-chat/`; the panel imports the root's public client files, one direction only. (A root entry file `src/agent-chat.ts`, as `computer-screen.ts` is, made the root and the folder import each other.)
- Decides: chat state (entries, busy, waiting, errors, stopped), when to connect, settle after a turn, the turn's error line (live `ERROR`, then `TURN_FAILURE`)
- Creates: DOM inside the given page; its one style element in the page's document
- Used by: DS-F4
- Does not own: send/stop policy when the app gives handlers; step words (app); notes (app)

Lead Radar SearchLaunchService (src/backend/services/search-launch-service.ts; existing, modified)
- Decides: After: the launch order `startAgent` (no initial input) → watch → `sendInput`, inside the per-search queue; a refused first send is a launch failure (CRR-003 CR-004)

Lead Radar SearchChatService (src/backend/services/search-chat-service.ts; planned)
- Decides: the order of a chat send (chat work → reopen → watch → send); refusals (no conversation, text limits)
- Used by: DS-L2
- Does not own: chat work clearing and turn-end handling (SearchLifecycleService), tool rules (SearchResultService)

Lead Radar SearchLifecycleService (src/backend/services/search-lifecycle-service.ts; existing, modified)
- Decides: Now: failure rules, end of run at every turn end. After: the run-end rule table: chat work set/clear; at a turn end the idle shutdown, then the turn's failure rule for a first search; run ends by event (ignoring `idle_shutdown`); `closed`/`followFailed`; Stop for both kinds of work; worker-start clearing. `failureForSignal` and `onStreamSignal` are replaced by `onTurnEnded`, `onClosed`, `onFollowFailed`
- Used by: DS-L2, DS-L5
- Does not own: send (chat service), tool writes (result service)

Lead Radar SearchResultService (src/backend/services/search-result-service.ts; existing, modified)
- Decides: After: `canWork` gate, add semantics for leads and drafts, `rank_leads`, `rewrite_drafts`
- Used by: DS-L3
- Does not own: companies (CompanyResultService, gate only), lifecycle

Lead Radar page controller (src/frontend/app.ts; existing, modified) + chat glue (src/frontend/search-chat.ts; planned)
- Decides: which search the panel shows; Lead Radar's step words; first message = request; notes from the redraw diff
- Does not own: chat state (panel), results rules (backend)

MobileApplicationConfigure (autobyteus-web/components/mobile/applications/MobileApplicationConfigure.vue; existing, modified)
- Decides: rows per field kind, Save bar visibility, refusal placement
- Does not own: saving (useApplicationConfiguration), sheet behavior (sheet components)

useModelConfigEditing (autobyteus-web/composables/useModelConfigEditing.ts; planned, extracted from ModelConfigSection.vue)
- Decides: the model-setting edit rules, once: thinking control state and read-only reason (`getThinkingControlState`), the Thinking toggle (`applyThinkingToggle`), edits of thinking-dependent values (`applyThinkingDependentEdit`), defaults and sanitizing as automatic writes (`applyModelConfigSchemaDefaults`, `sanitizeModelConfigAgainstSchema`, with `applyDefaults`, `preserveInvalidDraft`, `readOnly`, `historical`), the per-key validation error, the split between toggle-owned and other keys, the historical projection
- Used by: `ModelConfigSection.vue` (desktop; its behavior unchanged) and `MobileModelSettingRows.vue` (phone)
- Does not own: presentation

MobileModelSettingRows (autobyteus-web/components/mobile/newRun/MobileModelSettingRows.vue; planned)
- Decides: presentation only: one row per setting over `useModelConfigEditing`
- Keeps from the desktop: Thinking switch with its read-only reason as the row's help; every other setting as a row (enum → choice sheet with "Default"; number/text → text sheet; boolean → switch); dependent edits; defaults and sanitizing (`applyDefaults` as today); per-key validation errors at the row; `disabled`
- Drops, with reason: the "Advanced" disclosure (DC-P06 shows every setting as a row; the phone list is short); the historical fallback, `readOnly`, `compact`, `trackAutomaticChanges` and `missingHistoricalConfig` (no phone caller passes them today: `MobileRuntimeModelRows.vue` passes `disabled`, `apply-defaults` and `id-prefix` only)
```

## Thin Entry Facades / Public Wrappers (If Applicable)

| Facade | Owner Behind It | Why It Exists | Must Not Secretly Own |
| --- | --- | --- | --- |
| Worker context `agentExecution.reopen/shutDownIfIdle` | Host → continuation service | Crosses the worker process | Any rule |
| Host entries `reopenRunBinding`, `shutDownRunBindingIfIdle`, `interruptRun` | Continuation service / scope | The app boundary (gate, active check, queue) | The orders |
| Page routes `agent-conversations/*` (Studio, standalone) | Conversation service (through `ApplicationPlatformRestContracts.agentConversations`) | HTTP entry with the page token | Ownership or mapping rules |
| Frontend client `agentCommunication.readConversation/reopen/interrupt` | Server routes | Page API | Caching or state |
| Lead Radar `sendChatMessage` command handler | SearchChatService | Command entry | Rules |
| Lead Radar tool entries `rank-leads.ts`, `rewrite-drafts.ts` | SearchResultService | Tool entry | Rules |

## Off-Spine Concerns Around The Spine

| Concern | Spines | Serves | Responsibility | Why | Risk If On Main Line |
| --- | --- | --- | --- | --- | --- |
| Per-binding operation queue | DS-F2 | Host, continuation service | Serialize send/reopen/idle shutdown/end/delete of one binding (`ApplicationBindingOperationQueue`) | No shutdown between an admitted input and its turn | Races hidden in callers |
| One end per turn | DS-F1 | Stream subscription | Drop native's trailing `TURN_COMPLETED` after a failed turn's `ERROR`; drop re-emitted `TURN_FAILED` | Every app sees exactly one turn end on every runtime | Each app de-duplicating, or waiting for an end that never comes on Codex |
| Conversation mapper | DS-F3 | Conversation service | Replay events → entries; tool name as declared | One mapping | Duplicated mapping in routes |
| Event size rule | DS-F1, DS-F3 | Projector, conversation mapper (one shared function) | Arguments over the limit → null, in events and in history | Bounded frames and pages | Oversized frames break streams |
| Website-in-sentence extraction | DS-L1 | Launch service | First website token → domain | Own-site check | Rule spread |
| Step words | DS-F4 | Lead Radar page | Tool name + arguments → plain words | App-specific | Framework knowing app tools |
| Change diff for notes | DS-L4 | Page controller | Previous vs new detail → note text and IDs | Notes not stored | Backend tracking UI notes |
| CSS variables, style element | DS-F4 | Panel | `--agent-chat-*` with fallbacks; the panel adds its own style element | Fits any app; one call | App colours in SDK; a stylesheet the app must link |

## Existing Capability / Subsystem Reuse Check

| Need | Search Terms | Places Searched | Existing Holder(s) Found | Decision | If New, Why |
| --- | --- | --- | --- | --- | --- |
| Continue an ended run | restore, resolveAgentRun, restoreForInput, attachBinding | agent-execution, agent-team-execution, application-orchestration | `agent-run-service.ts:391` (`restoreAgentRun`, rethrows), `team-run-service.ts:254-269` (`restoreForInput`, refusal with text), `application-run-observer-service.ts:115` | Reuse; + observer option `awaitInitialAttached` | — |
| Read stored history | projection, history window | run-history | `AgentRunViewProjectionService`, team member projection | Reuse | — |
| Map history for chat | replay mapping | run-history, web | Desktop maps to its own frames (web side) | Create New (server mapper) | Apps need a small stable shape, not the desktop's frames |
| Tool activity | TOOL_EXECUTION | streaming projector | Projector | Extend | — |
| Interrupt | interrupt | agent-run | `AgentRun.interrupt` | Reuse | — |
| End a run only when quiet | tryPrepareIfQuiescent, idle shutdown, shutDownIfQuiet | agent-execution, agent-team-execution, agent-collaboration | `AgentRunTermination.tryPrepareIfQuiescent` (`agent-run-termination.ts:58-79`), `AgentRunManager.tryPrepareAgentRunTerminationIfQuiescent` (`:229-258`), `RootTeamRun.shutDownIfQuiet` (`root-team-run.ts:439-448`), used by `delegated-run-idle-shutdown.ts:66-74` | Reuse (agent unchanged; the team root's split into prepare + finish, `shutDownIfQuiet` rewritten on it) | — |
| Record an owner's end | terminateAgentRunAsOwner, recordRunTerminated | agent-execution, agent-team-execution | `agent-run-service.ts:174-203`, `team-run-service.ts:352-356` | Reuse the same catalog writes | — |
| Model-setting edit rules | ModelConfigSection, thinking adapter, schema | autobyteus-web | `ModelConfigSection.vue`, `llmThinkingConfigAdapter.ts`, `llmConfigSchema.ts`, `historicalModelConfigFields.ts` | Extract (`useModelConfigEditing`), used by desktop and phone | One owner for two presentations |
| Page REST | application-pages | api/rest | computers route | Extend precedent | — |
| UI piece in SDK | computer-screen | frontend SDK | `computer-screen` entry (TS only, no stylesheet) | Reuse the pattern; styles as a TS string added by the panel | — |
| A failed turn in history | turn_failure | run-history | `turn-failure-replay-placement.ts`, `history-run-events.ts:90-92` | Reuse (map to `TURN_FAILURE`) | — |
| Phone choice sheet | MobileChoiceSheet | components/mobile | `MobileChoiceSheet.vue`, `MobileBottomSheet.vue` | Extend / reuse | — |
| Lead Radar notifications | search-changed | Lead Radar | `SEARCH_CHANGED_TOPIC` | Reuse | — |

## Main Domain Subject Naming Check

| Subject | Name | Natural? | Same Everywhere? | Drift Risk | Action |
| --- | --- | --- | --- | --- | --- |
| The user's sentence | `request` (DB, model, UI "You asked") | Yes | Yes after rename | Old "target" in docs | Rename in Lead Radar DESIGN.md terminology |
| Continue an ended binding | `reopen` | Yes | Yes (backend, page, glossary) | Confusion with recovery's `resumeBindings` | TSDoc and glossary distinguish |
| End when quiet | `shutDownIfIdle`, reason `idle_shutdown` (the existing "idle shutdown") | Yes | Yes (delegated runs, team root, app SDK, glossary) | "release" (SR-004) | Dropped; one word |
| Chat work | `chat_work_since` / `working` | Yes | Yes | "Working" vs "Running" | Pill words per spec |
| History entries | `ApplicationAgentConversationPage`, entry kinds | Yes | Yes | — | — |

## Ownership Overlap Check (Mandatory)

| Pass | Item | Owners | Verdict | Owner Chosen | What Changes |
| --- | --- | --- | --- | --- | --- |
| 1 | Binding status changes | Host (`endBinding`), continuation service, observer (`handleAttached`), terminal transition service | One owner | The observer writes ATTACHED, the terminal transition service writes TERMINATED; the host and the continuation service only trigger | Reopen and idle shutdown go through these, not a new writer |
| 1 | A run is quiet enough to end | `AgentRunTermination.tryPrepareIfQuiescent`, the team root's all-or-nothing preparation; SR-004's planned `isIdle` | One owner | The run's termination owner | `isIdle` and team idle removed from the design |
| 1 | Model-setting edit rules | `ModelConfigSection.vue`; planned phone rows | One owner | `useModelConfigEditing` | The phone rows are presentation |
| 1 | A search's failure kind at a run end | Lead Radar turn-end handler, `onRunEnded`, `closed` | One owner per cause | The rule table: the turn end for an idle shutdown; `onRunEnded` for every other end; `closed` only for non-binding ends | `failureForSignal` / `onStreamSignal` removed |
| 1 | "Agent is working" | Observer `isWorking`, Lead Radar `chat_work_since`, panel busy | Separate owners | Different facts: the run works now (framework); Lead Radar has work open for a chat message across turns, used for its tool gate and list pill; the panel shows the live fact | Panel busy from framework only; Lead Radar's list pill from its own fact |
| 1 | Conversation history | Framework history; Lead Radar | One owner | Framework | Lead Radar stores no messages |
| 1 | Lead order | score, position | One owner | `position` (the agent's) | Score no longer orders |
| 1 | When the run ends | Lead Radar lifecycle, framework | One owner | Lead Radar decides (idle shutdown / terminate); the framework executes | — |
| 2 | Re-check: "working" | As above | Separate owners (confirmed) | Requirement link: DC-L06 needs the search's pill in the list for searches whose panel is closed: only Lead Radar knows | — |

## Ownership Boundaries

- Apps reach runs only through the host (`agentExecution` / page `agentCommunication`). Restore, quiet checks and history stay behind it. Inside the server, everything that touches run machinery takes it from the execution scope over `ApplicationRunAccess` (AFB-004), and routes take services only through the runtime contracts (AFB-001).
- Lead Radar's page reaches its backend only through queries, commands and the notification. It reaches the framework only through the panel and `agentCommunication`.

## Boundary Encapsulation Map

| Boundary | Encapsulates | Callers | Forbidden Bypass | If Too Thin |
| --- | --- | --- | --- | --- |
| Host service (+ continuation service, queue) | Observer, execution scope, terminal transitions | Worker capability handler, conversation service, communication session | Routes calling run services or the observer directly | Add a host method |
| Execution scope | `ApplicationRunAccess` (run services, managers, projections) | Host, continuation service, observer gateway, conversation service | Any application-platform file importing run services directly (AFB-004) | Add a scope method |
| Conversation service | Scope's history port, mapper | Page routes (Studio, standalone) through the runtime contracts | Routes reading projections | — |
| `SearchResultService` | Repositories | Tool entries | Tool entries writing SQL | — |
| `SearchLifecycleService` | Status / chat-work writes, run end | Chat service, monitor, handlers | Others writing `chat_work_since` | — |

## Dependency Rules

| From | To | Used By | Rule |
| --- | --- | --- | --- |
| Page routes `api/rest/application-page-agent-conversations.ts`, standalone `register-standalone-application-rest.ts` | `application-platform-runtime-contracts.ts` (`ApplicationPlatformRestContracts.agentConversations`) only | DS-F3, reopen, interrupt | Allowed (AFB-001); importing the service or the host is Forbidden |
| Conversation service | Host (`getRunBinding`, `isBindingWorking`, `reopenRunBinding`, `interruptRun`); its own port `ApplicationAgentConversationHistory` (communication `domain/`), given by the composition from the execution scope's `history` | DS-F3 | Allowed; importing anything from `application-platform/` is Forbidden (folder cycle, SR-013) |
| Execution scope (`application-platform/execution`) | `ApplicationAgentConversationHistory` type (communication `domain/`) | implements `history` | Allowed (the implementer imports the asker's port, Case 45) |
| Host | Continuation service, queue, observer, execution scope | DS-F2 | Allowed |
| Continuation service | Queue, observer, terminal transition service, execution scope, binding store | DS-F2 | Allowed |
| Execution scope | `ApplicationRunAccess` (`agentRuns.restoreAgentRun/prepareIdleShutdownAsOwner`, `teamRuns.restoreForInput/prepareIdleShutdownAsOwner`, `agentRunReads.getActiveRun`, `teamRunReads.getActiveTeamRun`, `runViews`) | DS-F2, DS-F3 | Allowed (AFB-004) |
| `process-run-supervisor.ts` | the process's `AgentRunViewProjectionService`, `TeamMemberRunViewProjectionService` | builds `ApplicationRunAccess.runViews` | Allowed (the one builder) |
| `ModelConfigSection.vue`, `MobileModelSettingRows.vue` | `useModelConfigEditing` | DS-P1 | Allowed; the phone rows calling the thinking adapter or schema utilities directly is Forbidden |
| Frontend `agent-chat` | `application-client` public API only | DS-F4 | Allowed; importing server or transport internals is Forbidden |
| Frontend SDK root files (`src/*.ts`) | `src/agent-chat/` | — | Forbidden (folder cycle, SR-013); the subpath entry lives in `src/agent-chat/index.ts` |
| Lead Radar `search-chat-service.ts` | `search-lifecycle-service.ts`, `search-run-monitor.ts`, repositories | DS-L2 | Allowed |
| Lead Radar `search-lifecycle-service.ts` | `search-chat-service.ts` | — | Forbidden (cycle) |
| Lead Radar frontend | backend files | — | Forbidden (as today) |

| Contract | Owner: Path | Files That Import It | Spine |
| --- | --- | --- | --- |
| `ApplicationAgentStreamEvent` (+ tool events) | contracts `application-agent-events.ts` | projector, frontend validator, panel, Lead Radar monitor | DS-F1 |
| `ApplicationAgentConversationPage` | contracts `application-agent-communication.ts` | conversation service, client, panel | DS-F3 |
| Worker capability `agentExecution.reopen/shutDownIfIdle` | `application-engine/runtime/protocol.ts` | capability handler, context factory | DS-F2 |
| `ApplicationPlatformRestContracts.agentConversations` | `application-platform-runtime-contracts.ts` | Studio and standalone page routes, `build-application-platform-runtime.ts` | DS-F3 |
| `search-changed` | Lead Radar `lead-radar-model.ts` | services, page | DS-L4 |

Collaborators: constructor injection from the existing compositions. No new process-wide singletons. Lead Radar's existing `watches` map is reused, and its per-search queue is a module-level map documented beside it, under the same Principle 13 conditions as `watches` (the worker's lifetime is its lifetime).

## Interface Boundary Mapping

| Interface | Subject | Responsibility | Identity | Notes |
| --- | --- | --- | --- | --- |
| `agentExecution.reopen(bindingId)` | Binding | Reopen | bindingId of the calling app | Real boundary (worker → node) |
| `agentExecution.shutDownIfIdle(bindingId)` | Binding | Idle shutdown | bindingId | Real boundary |
| `agentCommunication.readConversation(address, {before})` | Conversation | Read entries | address (binding + member) | Real boundary |
| `agentCommunication.reopen(address)` | Binding | Reopen | address (bindingId used) | Real boundary |
| `agentCommunication.interrupt(address)` | Run / member | Stop current turn | address | Real boundary |
| `mountAgentChat(options)` | Panel | Chat UI | address via conversation | UI entry |
| Lead Radar `sendChatMessage` | Search | Chat send | searchId | — |
| Lead Radar `rank_leads`, `rewrite_drafts` | Search (from caller) | Order; rewrite | caller binding | — |

## Interface Boundary Check

| Interface | Singular? | Identity Explicit? | Ambiguity | Action |
| --- | --- | --- | --- | --- |
| All above | Yes | Yes | Low | — |

## Subsystem / Capability-Area Allocation

| Area | Owns | Spines | Decision |
| --- | --- | --- | --- |
| SDK contracts | Event, conversation, operation types | DS-F1..F3 | Extend |
| Server streaming | Tool events | DS-F1 | Extend |
| Server orchestration | Reopen, idle shutdown, interrupt, queue | DS-F2 | Extend |
| Server `application-agent-communication/` | History read for apps (beside the page's live connection) | DS-F3 | Extend |
| Server agent and team run services | Owner idle shutdown, restore with reason | DS-F2 | Extend |
| Frontend SDK `agent-chat/` | Panel | DS-F4 | Create New |
| Lead Radar backend services | Chat, lifecycle, results, Tavily | DS-L1..L5 | Extend + one new service |
| Lead Radar page | Chat glue, dates, pills, notes | DS-L4 | Extend |
| Web mobile | Configure rows and sheets | DS-P1 | Extend |
| Web composables | Model-setting edit rules | DS-P1 | Extract |

## Draft File Responsibility Mapping / Final File Responsibility Mapping

The draft and the final mapping are the same. See Target Subsystem / Folder / File Mapping.

## Reusable Owned Structures Check

| Repeated Structure | Shared File | Owner | Why | Removed Redundancy? | Overlap Removed? | Must Not Become |
| --- | --- | --- | --- | --- | --- | --- |
| Tool outcome words (`SUCCEEDED`…) | contracts `application-agent-events.ts` (`ApplicationAgentToolOutcome`) | Contracts | Event and history share it | Yes | Yes | A general status enum |
| Draft disclosure checks | Lead Radar `draft-rules.ts` (extracted from `submitDrafts`) | Result service | `submit_drafts` and `rewrite_drafts` | Yes | Yes | A place for other rules |
| Phone row look | `MobileSettingRowShell.vue` (label, value, chevron, help, error) | Web mobile | Choice, text, multi, model rows | Yes | Yes | A form framework |

## Shared Structure Tightness Check

| Structure | One Meaning Per Field? | Redundant Removed? | Overlap Risk | Action |
| --- | --- | --- | --- | --- |
| `ApplicationAgentConversationPage` | Yes (`working` ≠ `ended`) | Yes | Low | — |
| `TOOL_FINISHED` | Yes | Yes | Low | — |

## Applied Patterns (If Any)

- A UI entry in the SDK (the `computer-screen` pattern) for `agent-chat`.
- A per-key operation queue (the existing terminal-transition `tails` pattern) for host bindings (`ApplicationBindingOperationQueue`) and Lead Radar searches.
- A reversible preparation (`prepare → cancel | commit → finish`), reused from the run's termination owner for the app's idle shutdown.

## Target Subsystem / Folder / File Mapping

### AutoByteus (branch `codex/autobyteus-789-lead-radar-chat-order-phone`)

| Path | Kind | Change | Owner | Responsibility | Must Not Contain |
| --- | --- | --- | --- | --- | --- |
| `autobyteus-application-sdk-contracts/src/application-agent-events.ts` | File | Modify | Contracts | + `TOOL_STARTED`, `TOOL_FINISHED`, `ApplicationAgentToolOutcome` | — |
| `…/src/application-agent-communication.ts` | File | Modify | Contracts | + `ApplicationAgentConversationPage`, entry types incl. `TURN_FAILURE` | — |
| `…/src/index.ts` | File | Modify | Contracts | `ApplicationAgentExecution.reopen`, `shutDownIfIdle`; error code `RUN_NOT_RESTORED`; `APPLICATION_FRONTEND_SDK_CONTRACT_VERSION = "7"` | — |
| `…/src/manifests.ts` | File | Modify | Contracts | `frontendSdkContractVersion: "7"` | — |
| `autobyteus-application-backend-sdk/src/index.ts` | File | Modify | Backend SDK | Re-export new types | Logic |
| `autobyteus-application-frontend-sdk/src/application-client.ts`, `application-client-transport.ts` | File | Modify | Frontend SDK | `agentCommunication.readConversation/reopen/interrupt`, added to 810's typed `ApplicationClient<D>` after the base update (SR-012) | — |
| `…/src/create-application-backend-mount-transport.ts` (and the page transport that implements `ApplicationClientTransport`) | File | Modify | Frontend SDK | HTTP calls to the page routes | — |
| `…/src/application-agent-event-validator.ts` | File | Modify | Frontend SDK | Validate the tool events | — |
| `…/src/agent-chat/agent-chat.ts` | File | Add | Panel | Panel controller + DOM (from the mock's `agent-chat.ts`) | App words, colours |
| `…/src/agent-chat/agent-chat-styles.ts` | File | Add | Panel | The stylesheet text (from the mock's `agent-chat.css`) on `--agent-chat-*`, and `ensureAgentChatStyles(document)` (one `<style data-autobyteus-agent-chat>`) | Colours of its own |
| `…/src/agent-chat/index.ts` (moved from `src/agent-chat.ts`, SR-013) + `package.json` `exports["./agent-chat"]` (`dist/agent-chat/index.js`, `.d.ts`); `tests/typed-backend-calls.type-test.ts` imports `../dist/agent-chat/index.js` | File | Move/Modify | Panel | Entry | Imports from the package root into `agent-chat/` |
| `autobyteus-server-ts/src/application-agent-streaming/services/application-agent-stream-event-projector.ts` | File | Modify | Projector | Tool events (agent + team); `ERROR` from `TURN_FAILED` (agent + team); the raw `ERROR` case removed | — |
| `…/application-agent-streaming/services/application-agent-stream-subscription.ts` | File | Modify | Subscription | Exactly one turn end per turn: one `ERROR` per failed turn (remembered turn IDs), native's trailing `TURN_COMPLETED` of a failed turn dropped | — |
| `autobyteus-application-frontend-sdk/src/agent-chat/agent-chat-model.ts` | File | Modify | Panel | `ERROR` is a turn end ("turn_ended" → settle) | — |
| `…/agent-team-execution/domain/team-agent-event.ts` | File | Modify | Team events | + `TURN_FAILED` variant | — |
| `autobyteus-ts/src/memory/restore/working-context-snapshot-bootstrapper.ts`, `autobyteus-ts/src/memory/memory-manager.ts` (+ `memory-manager-working-context-controller.ts` if the replace lives there) | File | Modify | Native restore | Current system prompt into the restored working context | Message changes other than the system message |
| `autobyteus-ts/docs/agent_memory_design_nodejs.md` (and `agent_memory_design.md`) | File | Modify | Docs | Restore: the system message is the current prompt | — |
| `…/application-agent-streaming/services/application-agent-stream-event-mapper.ts` | File | Modify (if it enumerates types) | Streaming | Pass the new types | — |
| `…/application-agent-streaming/domain/application-agent-event-arguments.ts` | File | Add | Streaming | The arguments size rule (JSON over `APPLICATION_AGENT_EVENT_TEXT_LIMIT` → `null`), used by the projector and the conversation mapper | — |
| `…/application-orchestration/services/application-orchestration-host-service.ts` | File | Modify | Host | Entries `reopenRunBinding`, `shutDownRunBindingIfIdle`, `interruptRun`; reads `getRunBinding`, `isBindingWorking`; its send/terminate/end/delete run in the queue | The orders; the queue's code |
| `…/application-orchestration/services/application-run-binding-continuation-service.ts` | File | Add | Continuation service | Reopen and idle-shutdown orders (DS-F2) | Entries, gates |
| `…/application-orchestration/services/application-binding-operation-queue.ts` | File | Add | Queue | One chain per binding | Rules |
| `…/application-orchestration/services/application-run-observer-service.ts` | File | Modify | Observer | `attachBinding` option `awaitInitialAttached` | — |
| `…/application-platform/execution/application-execution-scope-contracts.ts`, `application-execution-scope.ts` | File | Modify | Execution scope | Agent `restoreAgentRun`, `prepareIdleShutdown`, `interruptAgentRun`; team `restoreTeamRunForInput`, `prepareIdleShutdown`, `interruptTeamMember`; `history`, typed with the communication port `ApplicationAgentConversationHistory` (SR-013; no `ApplicationExecutionHistory` here) | Declaring the history port |
| `…/agent-execution/runtime/application-run-access.ts` | File | Modify | Run access | `agentRuns` + `restoreAgentRun`, `prepareIdleShutdownAsOwner`; `teamRuns` + `restoreForInput`, `prepareIdleShutdownAsOwner`; new `runViews` | — |
| `…/agent-execution/runtime/process-run-supervisor.ts` | File | Modify | Run supervisor | Builds `runViews` from the process's projection services | — |
| `…/agent-execution/services/agent-run-service.ts` | File | Modify | Agent run service | `prepareIdleShutdownAsOwner` over the manager's quiescent preparation, with the catalog write | Its own "quiet" |
| `…/agent-team-execution/domain/root-team-run.ts` | File | Modify | Team root | `tryPrepareShutdownIfQuiet`; `shutDownIfQuiet` rewritten on it | — |
| `…/agent-team-execution/services/team-run-service.ts` | File | Modify | Team run service | `prepareIdleShutdownAsOwner`, with the catalog write | — |
| `…/application-agent-communication/domain/application-agent-conversation-history.ts` | File | Add (SR-013) | Conversation service | The port `ApplicationAgentConversationHistory` (moved from the scope contracts' `ApplicationExecutionHistory`; same two methods) | Implementations |
| `…/application-agent-communication/services/application-agent-conversation-service.ts` | File | Add | Conversation service | Read, ownership, cursor wrap; forwards reopen and interrupt to the host | Route code |
| `…/application-agent-communication/services/application-agent-conversation-mapper.ts` | File | Add | Conversation service | Replay → entries (`TURN_FAILURE`, size rule) | — |
| `…/application-platform/runtime/application-platform-runtime-contracts.ts` | File | Modify | Runtime contracts | `ApplicationPlatformRestContracts.agentConversations: Pick<ApplicationAgentConversationService, "read" \| "reopen" \| "interrupt">` | — |
| `…/application-platform/runtime/create-application-orchestration-services.ts` | File | Modify | Composition | Builds the queue, the continuation service and the conversation service (beside `ApplicationAgentCommunicationService`) | — |
| `…/application-platform/runtime/build-application-platform-runtime.ts`, `application-platform-lifecycle-contracts.ts` | File | Modify | Composition | Puts `agentConversations` in the REST contracts | — |
| `…/api/rest/application-page-agent-conversations.ts` | File | Add | Routes | GET conversation, POST reopen, POST interrupt | Rules |
| `…/api/rest/application-pages.ts` | File | Modify | Routes | Registers the new routes (as `registerApplicationPageComputerRoutes`) | — |
| `…/api/security/node-route-permissions.ts` | File | Modify | Security | Owner-only for the new page routes | — |
| `…/standalone-application-host/api/register-standalone-application-rest.ts`, `services/standalone-application-bootstrap-service.ts` | File | Modify | Standalone | Same routes over the same contract | — |
| `…/application-engine/runtime/protocol.ts`, `services/application-engine-context-capability-handler.ts`, `worker/application-handler-context-factory.ts` | File | Modify | Worker | `reopen`, `shutDownIfIdle`; the `RUN_NOT_RESTORED` error carried with its text | — |
| `GLOSSARY.md` (Applications) | File | Modify | Glossary | Conversation, Reopen, Idle shutdown (delegated runs and app bindings, reason `idle_shutdown`) | — |
| `autobyteus-server-ts/tests/architecture/application-framework-boundaries.test.ts` | File | Modify | Tests | AFB-004 governs the new continuation service and conversation service files | — |
| `applications/{brief-studio,computer-desk,socratic-math-teacher}/application.json` (+ bundle sdkCompatibility) | File | Modify | Built-in apps | Contract 7 | — |
| `autobyteus-application-devkit` templates | File | Modify | Devkit | Contract 7 | — |
| `autobyteus-server-ts/tests/fixtures/application-configuration/build-package.mjs` | File | Modify | Tests | Contract 7 | — |
| `docs/custom-application-development.md` | File | Modify | Docs | "A chat with your agent" (panel, reopen, idle shutdown, events, the three turn ends, `TURN_FAILURE`, the panel's style element) | — |
| `autobyteus-server-ts/docs/modules/application_communication_model.md`, `application_orchestration.md` | File | Modify | Docs | Reopen, idle shutdown, conversation read, events | — |
| `autobyteus-web/components/mobile/applications/MobileApplicationConfigure.vue` | File | Modify | Phone | Rows per kind, Save bar after a change, refusals at field | — |
| `…/mobile/applications/MobileApplicationSettingRow.vue` | File | Modify | Phone | Kind → row + sheet | Inline inputs |
| `…/mobile/newRun/MobileChoiceSheet.vue` | File | Modify | Phone | Label width, grey "Choose", help, error, note | — |
| `…/mobile/newRun/MobileTextSheet.vue` | File | Add | Phone | Text/number sheet | — |
| `…/mobile/newRun/MobileMultiChoiceSheet.vue` | File | Add | Phone | Checkbox sheet, "N of M", summary | — |
| `autobyteus-web/composables/useModelConfigEditing.ts` | File | Add | Web | The model-setting edit rules, extracted from `ModelConfigSection.vue` | Presentation |
| `autobyteus-web/components/workspace/config/ModelConfigSection.vue` | File | Modify | Desktop | Uses `useModelConfigEditing`; same behavior (its tests unchanged) | — |
| `…/mobile/newRun/MobileModelSettingRows.vue` | File | Add | Phone | Rows over `useModelConfigEditing` (keeps / drops as in the Ownership Map) | Edit rules |
| `…/mobile/MobileSettingRowShell.vue` | File | Add | Phone | Shared row look | — |
| `…/mobile/newRun/MobileRuntimeModelRows.vue`, `MobileRunSetup.vue` | File | Modify | Phone | Use the model rows; label colour | — |
| `…/mobile/views/MobileRunSettings.vue` | File | Unchanged | Phone | Passes through (UC-017): its rows change with `MobileRuntimeModelRows`; covered by its tests and screenshots | — |

### Lead Radar (branch `codex/autobyteus-789-chat-order-phone`)

| Path | Kind | Change | Owner | Responsibility | Must Not Contain |
| --- | --- | --- | --- | --- | --- |
| `src/backend/migrations/002_chat_and_request.sql` | File | Add | Schema | Rename, add column | — |
| `src/backend/domain/lead-radar-model.ts` | File | Modify | Domain | `request`, `working`, `conversation`, `TavilyTimeRange`, limits (1,000) | — |
| `src/backend/repositories/search-repository.ts` | File | Modify | SQL | `request`; `beginChatWork`/`endChatWork`/`clearAllChatWork` (conditional) | Rules |
| `src/backend/repositories/lead-repository.ts` | File | Modify | SQL | `appendForSearch`, `setOrder`, `ORDER BY position`; drop `replaceForSearch` | Rules |
| `src/backend/repositories/draft-repository.ts` | File | Modify | SQL | `rewrite` | — |
| `src/backend/services/tool-call.ts` | File | Modify | Tools | `canWork`, refusal text | — |
| `src/backend/services/search-result-service.ts` | File | Modify | Results | Add semantics, `rankLeads`, `rewriteDrafts` | Lifecycle |
| `src/backend/services/draft-rules.ts` | File | Add | Results | Disclosure rules shared by drafts | — |
| `src/backend/services/company-result-service.ts` | File | Modify | Companies | Gate | — |
| `src/backend/services/search-chat-service.ts` | File | Add | Chat | Send order | Turn-end handling |
| `src/backend/services/search-lifecycle-service.ts` | File | Modify | Lifecycle | The run-end rule table: `onTurnEnded`, `onClosed`, `onFollowFailed`, `onRunEnded` (ignores `idle_shutdown`), Stop, recovery | Send |
| `src/backend/event-handlers/on-run-ended.ts` | File | Modify | Handler | Passes `payload.reason` for RUN_TERMINATED | Rules |
| `src/backend/services/search-work-queue.ts` | File | Add | Lifecycle | Per-search queue | — |
| `src/backend/services/search-run-monitor.ts` | File | Modify | Monitor | `isWatched`; signals `turnEnded {interrupted, errorMessage}` (from any of the three turn ends), `closed {reason}`, `followFailed` | Rules; pairing state |
| `src/backend/services/search-launch-service.ts` | File | Modify | Launch | `request`, website from sentence, launch message; order `startAgent` (no input) → watch → `sendInput` in the per-search queue (CR-004) | — |
| `src/backend/services/quote-matcher.ts` | File | Modify | Rules | `websiteIn(sentence)` | — |
| `src/backend/services/tavily-client.ts`, `tavily-search-service.ts` | File | Modify | Tavily | `include_published_date`, `timeRange`, `publishedDate` in output | Key exposure |
| `src/backend/services/search-read-service.ts` | File | Modify | Read | `request`, `working`, `conversation` | — |
| `src/backend/agent-tools/rank-leads.ts`, `rewrite-drafts.ts` | File | Add | Tool entries | Thin | Rules |
| `src/backend/index.ts` | File | Modify | Entry | `sendChatMessage`, tools | — |
| `application.json` | File | Modify | Manifest | Tools, schemas, descriptions; `frontendSdkContractVersion "7"`; version 1.2.0 | — |
| `package.json`, `package-lock.json` | File | Modify | Build | SDK packages at the new published versions | — |
| `src/agents/lead-radar/agent.md` | File | Modify | Agent | Request wording, dates, ranking and age rules, time window, chat behaviour, new tools | — |
| `src/frontend/app.ts` | File | Modify | Page | Mount panel, switch on selection, notes from diff | Chat state |
| `src/frontend/search-chat.ts` | File | Add | Page | Lead Radar's conversation config: send/stop via commands, step words, first message | — |
| `src/frontend/lead-radar-renderer.ts`, `results-renderer.ts`, `view-model.ts`, `styles.css`, `index.html` | File | Modify | Page | Textarea, "You asked", age + "Date unknown", FIT caption, pills, highlight, `--agent-chat-*` mapping | — |
| `README.md`, `DESIGN.md` | File | Modify | Docs | Words that follow the approved change (Request, chat work, flows) | New rules |
| `tests/…` | File | Modify/Add | Tests | Per TESTING.md | — |

## Folder Boundary Check

| Folder | Depth | Clear? | Risk | Note |
| --- | --- | --- | --- | --- |
| `autobyteus-server-ts/src/application-agent-communication/services/` (conversation service, mapper) | Main-line read | Yes | Low | The folder that owns the page's agent communication; no new top folder, the strongly connected set stays at 77 |
| `autobyteus-web/composables/useModelConfigEditing.ts` | Shared rules | Yes | Low | Beside the other model composables |
| `autobyteus-application-frontend-sdk/src/agent-chat/` | UI entry | Yes | Low | Its entry is `agent-chat/index.ts` in the folder (SR-013): the root never imports the folder |
| `autobyteus-server-ts/src/application-agent-communication/domain/` (history port) | Port | Yes | Low | The asker owns the port (Case 45); `application-platform` implements it |
| Lead Radar `services/` | Main-line | Yes | Low | Each file under 500 lines (Lead Radar rule) |

## Derived Layering (If Useful)

N/A. The existing layers hold.

## Legacy Removal Policy (Mandatory)

- Obsolete paths:
  - `replaceForSearch` (leads);
  - score ordering;
  - the "Find leads for this target" message;
  - `MAX_TARGET_LENGTH`;
  - the run end at every turn end (`onStreamSignal`, `failureForSignal`);
  - Lead Radar's signals `turnCompleted`, `turnInterrupted`, `error` (folded into `turnEnded`);
  - the phone's inline inputs and native selects;
  - the model-setting edit rules inside `ModelConfigSection.vue` (moved, not copied);
  - frontend SDK contract 6.
- Compatibility wrappers kept: `None`.

## Removal / Decommission Plan (Mandatory)

| Item | Why Unnecessary | Replaced By | Notes |
| --- | --- | --- | --- |
| `leadRepository.replaceForSearch` | Add semantics | `appendForSearch`, `setOrder` | — |
| `ORDER BY score DESC, position` | DEC-003 | `ORDER BY position` | — |
| `endRun` at every turn end | Idle shutdown semantics | `shutDownIfIdle` at the turn end; `terminate` only for Stop, `followFailed`/`closed` (other reasons) and recovery | — |
| The projector's raw `ERROR` case (`application-agent-stream-event-projector.ts`) | A failed turn's fact is `TURN_FAILED`; raw errors vary by runtime (none for native, three for Codex) | `TURN_FAILED` → `ERROR`, once per turn | Run failures outside a turn stay RUN_FAILED |
| Lead Radar `startAgent(initialInput)` at launch | Misses a first turn that ends before the watch | `startAgent` → watch → `sendInput` | CR-004 |
| `failureForSignal`, `onStreamSignal` (`search-lifecycle-service.ts:16-29, 98-103`) | Their single rule "fail, then end" is wrong with chat work and idle shutdown (AR-003) | `onTurnEnded`, `onClosed`, `onFollowFailed` and the rule table | Same kinds and texts per cause |
| Monitor signals `turnCompleted`, `turnInterrupted`, `error` | The failure kind must be the turn's | `turnEnded { interrupted, errorMessage }` | — |
| `ModelConfigSection.vue`'s inline rule code (thinking state, toggle, dependent edits, defaults/sanitize watch, read-only reason, validation lookup) | Two presentations need one owner | `useModelConfigEditing` | Desktop behavior unchanged |
| SR-004's planned `AgentRun.isIdle`, team idle, the word "release" | Duplicated the run's quiescent preparation and the word "idle shutdown" (AR-001) | `prepareIdleShutdownAsOwner`, `shutDownIfIdle`, reason `idle_shutdown` | Never built |
| SR-004's planned `application-agent-conversation/` top folder and `agent-chat.css` | Grew the strongly connected set (AR-004); no delivery path (AR-008) | `application-agent-communication/services/`; `agent-chat-styles.ts` | Never built |
| `NOT_RUNNING` gate | `canWork` | `canWork` | — |
| `MAX_TARGET_LENGTH = 300` | DEC-014 | `MAX_REQUEST_LENGTH = 1000` | — |
| Phone `INPUT` inline classes, native `<select>`s | DC-P03 | Sheets | — |
| `ModelConfigSection` use on the phone | DC-P06 | `MobileModelSettingRows` | Desktop keeps it |
| Contract version "6" | Clean cut | "7" | Built-in apps, devkit, fixtures |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Why Considered | Decision | Clean-Cut Plan |
| --- | --- | --- | --- |
| Send tool events only to clients that ask | Old app pages reject unknown events | Rejected (rule 9: no negotiation) | Contract 7; apps rebuild |
| Keep `target` as a DB name, call it request in code | Avoid migration | Rejected (Principle 9) | Rename column |
| Auto-reopen inside `sendInput` | Fewer calls | Rejected | Explicit `reopen` lets the app subscribe before input; no hidden lifecycle change in send |
| A new "PAUSED" binding status | Distinguish an idle shutdown from a stop | Rejected | TERMINATED + reopen; the reason field says `idle_shutdown` |
| The panel shipping a CSS file the app links | Plain CSS | Rejected (AR-008) | The panel adds its own style element |

## Concrete Examples / Shape Guidance (Mandatory When Needed)

| Topic | Good | Avoided | Why |
| --- | --- | --- | --- |
| Chat send order | chat work → reopen → watch → sendInput | sendInput → watch (misses the first turn's end; search stays "Working") | Correct turn-end handling |
| Turn end | `shutDownIfIdle` → only if `shutDown`: the turn's failure rule, clear chat work | terminate at every turn end; or fail first, then shut down | Kills a queued message (UC-008); fails a search whose run keeps working |
| Idle shutdown's echoes | `onRunEnded` ignores reason `idle_shutdown`; `closed BINDING_ENDED` only unwatches | Writing `run_failed` on every RUN_TERMINATED | The failure kind would depend on arrival order |
| Reopen's refusal | restore through the owner that rethrows, then attach | attach and read `false` | Loses "not signed in" |
| Panel settle | re-read the newest page at turn end and replace the live turn | trust live deltas only | Events before connect would be lost |
| New leads | `submit_leads` adds; `rank_leads` orders all | `submit_leads` with the whole list | Keeps old leads and drafts by construction |

## Change / Refactor Sequence

1. **Framework contracts and server:**
   - events and projector;
   - conversation types, service and mapper in `application-agent-communication/`, the runtime contract, the compositions and the routes (Studio and standalone);
   - `GLOSSARY.md`;
   - the operation queue, the continuation service (reopen, idle shutdown), the host entries and interrupt;
   - the observer option; the owner idle shutdown on the agent and team run services and the team root's split; run access and scope;
   - worker protocol;
   - contract 7 across the built-in apps, devkit and fixtures.
2. **Frontend SDK:** client methods, validator, `agent-chat` entry (ported from the mock's `agent-chat.ts`; its `.css` becomes `agent-chat-styles.ts`).
3. **Framework tests and docs.**
4. **Phone:** extract `useModelConfigEditing` (desktop tests green first), then the rows, sheets and Configure screen; New run and Run settings follow.
5. **Lead Radar** (against locally packed SDK tarballs until publication):
   - migration;
   - repositories;
   - gate;
   - result rules and new tools;
   - monitor signals, chat service, lifecycle rule table and queue;
   - Tavily dates and window;
   - launch request;
   - read service;
   - agent.md;
   - page and chat glue;
   - docs.
6. **Base update after autobyteus-810 (SR-012).** autobyteus-810 (TypeScript for applications) landed and was released first: `origin/personal` `c76435dee5`, AutoByteus `v1.5.16-beta.6`, the four `@autobyteus/application-*` packages at `0.3.0` (frontend SDK contract still `6`). It changed the same SDK files, with type-only changes: frontend SDK `application-client.ts` and contracts `src/index.ts`. The next implementation round, before its build, does this:
   - Rebase (or merge) this branch onto `origin/personal` `c76435dee5` or newer.
   - Resolve `application-client.ts` by keeping 810's written-out `ApplicationClient<D>` and adding this ticket's `agentCommunication` members (`readConversation`, `reopen`, `interrupt`) and the agent-chat entry to it. If the agent-chat panel takes a narrower client type than `ApplicationClient`, give it `<D extends ApplicationBackendCalls>` as on `showComputerScreen`. Extend 810's `tests/typed-backend-calls.type-test.ts` with the agent-chat call.
   - The contract versions stay as designed: frontend SDK contract `7` (810 left it at `6`); backend definition `7` and bundle `1` unchanged. Check them in the apps' and the starter template's `application.json` and in the stack-report fixture.
   - Run 810's Step 0 rerun plan (810's API-09, `tickets/done/autobyteus-810-applications-typescript/implementation-handoff.md` "Step 0", item 3). This ticket merges second, so it owns that plan: the contracts, backend SDK, frontend SDK and devkit tests; server and web `typecheck`; `application-framework-boundaries.test.ts`; `application-configuration-worker.integration.test.ts`; the three apps' `typecheck` and `test`; verify-packed. API/E2E then reruns only where the two tickets meet (`shared/reusing-test-results.md`), including 810's typed examples and its starter against this SDK.
7. **Release order** (in scope, DEC-016; each repository's RELEASE.md; Lead Radar's gate needs one real Tavily search, DEC-009):
   - the AutoByteus release with SDK packages published (contracts, frontend SDK, backend SDK, devkit at `0.4.0`: the next minor above 810's published `0.3.0`, as RELEASE.md asks for a contract change while `0.x`; the compatibility table gets the row `0.4.0` → frontend SDK contract `7` → minimum AutoByteus = this release's version);
   - then Lead Radar 1.2.0 on the published packages, its listing entry (`requires` frontend 7);
   - until then Lead Radar's branch builds from packed tarballs, and its merge waits for the published versions (R-001).

## Key Tradeoffs

- **Explicit reopen + idle shutdown vs. a framework that keeps conversations alive.** The explicit form needs two calls from an app that wants to free resources. Keeping runs alive would hold a runtime process per idle search. An automatic idle shutdown at every turn end would hide policy in the framework. Explicit wins; FU-003 notes a possible convenience.
- **Frontend contract 7** forces a rebuild of every packaged app (Lead Radar 1.1.0 stops loading on the new node until 1.2.0). That is accepted by rule 9; the release order above keeps the gap short.
- **Tool arguments in events and history** expose the agent's call inputs to the app's own page. The page is the app's, and the run is the app's.

## Risks

- Restoring a long-ended Codex or Claude run might not bring back its memory. Mitigation: AC-011 on a real runtime in validation; the escalation trigger above.
- Codex reports app tools under an MCP-qualified name. Mitigation: the projector and mapper use the declared name (`normalizeCodexAgentToolsToolNameForEvent` exists); the prototype checks it on native; validation checks Codex.
- The model may ignore ranking and age rules. Mitigation: AC-003/AC-004 judged on a live run; instructions are the only lever (DEC-003, DEC-004).
- Tavily date coverage is unknown (U-001, DEC-009).
- A restored run's instructions (CRR-003 CR-005, decided in SR-008, confirmed by the founder in SR-009): the native runtime kept the snapshot's old system message. Fixed at its owner: the native restore puts the current system prompt into the restored working context, as Codex and Claude already do; the tools were already current. It is one replacement at restore, no wider refactor. The other option, a fresh run seeded from the search's data for Lead Radar only, was rejected: it loses the agent's memory of the conversation, needs a second binding per search, and leaves the runtime difference in place for every other app. Remaining risk: Codex honouring `baseInstructions` on `thread/resume`; API/E2E checks AC-011 on Codex live.
- The team root's split (`tryPrepareShutdownIfQuiet`) touches the delegated team idle path. Mitigation: `shutDownIfQuiet` is rewritten on the split, and its existing tests must stay green.

## Design Walk (Mandatory)

| Walk | Result | What Changed |
| --- | --- | --- |
| UC-001..UC-003 through DS-L1 | Pass | — |
| UC-004/010 open chat: ended vs open | Fixed | Added `ended` to the conversation page so the panel knows whether to connect |
| UC-005 send on a finished search | Fixed | First draft auto-reopened inside `sendInput`; the watch came too late. Changed to explicit reopen → watch → send |
| UC-008 message during work, turn ends | Fixed | Terminate at turn end would cancel it; changed to idle shutdown (quiet only) |
| UC-008 during the first search, the runtime queues the message as a new turn | Pass | The run is not quiet → `shutDown:false` → no failure rule; chat work set → tools accepted in the next turn |
| UC-008 idle shutdown races a send (round 2) | Pass | Lead Radar: send and turn end share the per-search queue. Node: send and idle shutdown share the per-binding queue; the quiet check is the run's, atomic with input admission |
| UC-005 reopen while Codex is signed out (round 2) | Fixed | SR-004's path lost the reason (`resolveAgentRun` swallows it). Now: `restoreAgentRun` rethrows → `RUN_NOT_RESTORED` with the text → Lead Radar clears chat work → the panel shows the text |
| UC-005 a turn fails (round 2) | Fixed | Live `ERROR` line; at settle the history's `TURN_FAILURE` keeps it; after a reload too |
| UC-016 first search ends without results (round 2) | Fixed | SR-004: the idle shutdown's RUN_TERMINATED and `closed` raced the `incomplete` rule. Now: the turn end writes `incomplete` after `shutDown:true`; `onRunEnded` ignores `idle_shutdown`; `closed BINDING_ENDED` only unwatches |
| UC-016 a failed first-search turn (round 2; SR-009) | Pass | `ERROR` (the turn's end) → `turnEnded {errorMessage}` → `run_failed` with that text, as today |
| UC-009/UC-016 a stop from Agent activity during chat work (round 2) | Pass | RUN_TERMINATED `user_stopped` → chat work cleared (and the first search fails `run_failed` if running, as today) |
| UC-015 a developer mounts the panel (round 2) | Fixed | No stylesheet to link; the panel adds its style element |
| UC-017 Run settings of a live run and of a stopped run (round 2) | Pass | Disabled rows; saved values, edit, Save; rules from `useModelConfigEditing` |
| Idle shutdown when a step after the preparation fails (round 2) | Pass | Before `finish`: `cancel`, re-attach, rethrow. After: owner Stop, transition written |
| UC-011 a 1.1.0 search on native, then on Codex (SR-008) | Fixed | Native restore: current system prompt; Codex/Claude: already current; tools current |
| UC-005 a native turn fails (SR-008) | Fixed | `TURN_FAILED` → one app `ERROR` → panel line → `turnEnded {errorMessage}` → `run_failed` for a first search; a Codex failure gives one `ERROR`, not three |
| UC-001 the agent gives up in its first turn (SR-008) | Fixed | Watch before the first input: `turnEnded` is seen; the rule table writes `incomplete` after `shutDown: true` |
| UC-005/UC-016 a Codex turn fails (SR-009, AR-009) | Fixed | Codex: one terminal `ERROR`, no `TURN_COMPLETED` → `TURN_FAILED` → app `ERROR` = the turn's end → panel settles; monitor `turnEnded {errorMessage}` → `shutDownIfIdle` → `run_failed` for a first search, chat work cleared, the run ended (no live run left) |
| A runtime-global failure during a turn (SR-009) | Fixed | The active turn's `TURN_FAILED` → app `ERROR` = its end, as Codex. If the binding goes FAILED: RUN_FAILED → writes → `shutDownIfIdle` (quiet → ended; not quiet → the next turn end retries) |
| A native turn fails (SR-009) | Pass | `TURN_FAILED` → app `ERROR`; the trailing `TURN_COMPLETED` of that turn dropped by the subscription: one end |
| UC-009 Stop in chat work, then a new message | Pass | Terminate → TERMINATED → reopen on next send |
| UC-011 1.1.0 search | Pass | Reopen; `request` = old target; first message shown as the request |
| UC-013 delete after chatting | Pass | One binding |
| Refusals: duplicate lead, rank missing, rewrite without draft, reopen ORPHANED, send to ended without reopen | Pass | — |
| Overlap check settled | Pass | — |
| Every dependency used by a spine step | Pass | — |
| Change inventory covers the area; removals have replacements | Pass | — |

## Review Response (ARCH-REV-001)

| Finding | Answer | Where |
| --- | --- | --- |
| AR-001 idle owner | No new idle read. The app operation is the existing idle shutdown (`shutDownIfIdle`, reason `idle_shutdown`) over the run's quiescent preparation: agent `tryPrepareAgentRunTerminationIfQuiescent`; team root split into `tryPrepareShutdownIfQuiet` + finish, `shutDownIfQuiet` rewritten on it. Order: prepare → detach → finish (catalog write) → transition; cancel before `finish`, owner Stop after. Glossary: Conversation, Reopen, Idle shutdown | Terminology; C; DS-F2; Ownership Map; File Mapping (`GLOSSARY.md`) |
| AR-002 reopen | Observer option `awaitInitialAttached`. The restore error is carried by restoring explicitly first through the owners that report it (`restoreAgentRun` rethrows; `restoreForInput` answers its refusal) → `RUN_NOT_RESTORED` with the text. UC-005's refusal walked | C; DS-F2 reopen; Design Walk |
| AR-003 run-end signals | Rule table: signal × {R, C, both, neither}, who writes and when; the idle shutdown's echoes write nothing; ERROR paired with its turn; every unexpected end clears chat work; `failureForSignal`/`onStreamSignal` removed | "Lead Radar run-end rules"; DS-L6; Removal Plan |
| AR-004 placement and wiring | The conversation read lives in `application-agent-communication/services/` (the set stays at 77). History through the scope's `history` port over `ApplicationRunAccess.runViews` (built in `process-run-supervisor.ts`, AFB-004); routes through `ApplicationPlatformRestContracts.agentConversations` (AFB-001); wiring files named | DS-F3; Dependency Rules; File Mapping |
| AR-005 phone Run settings | Inside the approved direction: DC-P06 says the model's settings use the same rows, and Run settings shows them through the same component. UC-017 and AC-015 now name it (requirements SR-005, a clarification); walk added | UC table; DS-P1; requirements UC-017, AC-015 |
| AR-006 phone model rows | `useModelConfigEditing` extracted from `ModelConfigSection.vue`; the phone rows are presentation over it; keeps and drops listed | Ownership Map; File Mapping |
| AR-007 failed turn in history | `TURN_FAILURE { message }` from `turn_failure`; the panel's turn error line survives the settle and a reload | B; DS-F4 |
| AR-008 panel styles | The panel adds its own style element from `agent-chat-styles.ts`; no CSS file, no build or devkit change; `exports["./agent-chat"]` only | D; File Mapping |
| Residual: 1.1.0 instructions/tools | Escalation trigger and AC-011 (re-rank on a 1.1.0 search) | Task Size; Risks; requirements AC-011 |
| Residual: host size | Continuation service and queue in their own files; the host keeps entries | Ownership Map |
| Residual: history arguments size | One shared size function for events and history, tested on both | B; File Mapping |
| Residual: reopen during an app Stop | Reopen keeps `requireApplicationActive` | C; DS-F2 |

## Failure-Origin Response (CRR-003)

| Item | Classification | Answer | Where |
| --- | --- | --- | --- |
| CR-005 (AC-011): a reopened 1.1.0 run kept its 1.1.0 system prompt | Design Impact (the escalation trigger fired) | The native restore takes the current system prompt, as Codex and Claude already do (confirmed by the founder in SR-009); a fresh seeded run was rejected (memory lost, a second binding, the runtime gap left for other apps). AC-011 runs again, on native and on Codex live | Evidence; Ownership Map (`WorkingContextSnapshotBootstrapper`); File Mapping; Risks; Task Size escalation trigger |
| CR-006 (AC-014, AC-005): a failed turn sent no app `ERROR`; SR-005's event order was wrong | Design Impact | The app's `ERROR` is projected from `TURN_FAILED`, one per failed turn, agent and team; the raw `ERROR` case is removed; Lead Radar's pairing then always sees the turn's error before its end, so a failed turn never reads as `incomplete`. The settle's `TURN_FAILURE` stays (history after a reload) | Evidence (corrected); A; DS-F1; "Lead Radar run-end rules"; Removal Plan |
| CR-004 (Local Fix, carried): first turn missed at launch | Implementation, written into the design | DS-L1 launch order: `startAgent` (no input) → watch → `sendInput`, in the per-search queue; refused first send = launch failure | DS-L1; Ownership Map; File Mapping |
| CR-003 (Local Fix, carried): earlier pages expire | Implementation | No design change: the cursor's `beforeTurnId` is the replay turn ID (unwrapped with `turnIdOfReplayTurnGroup`), as contract B's "opaque cursor that wraps the history cursor and the page's first turn ID" intends | — |

## Review Response (ARCH-REV-003)

| Finding | Answer | Where |
| --- | --- | --- |
| AR-009 a failed turn has no app turn end on Codex or for runtime-global failures | Option (b): the app's `ERROR` is the failed turn's end on every runtime; the subscription drops native's trailing `TURN_COMPLETED` of that turn, so every turn has exactly one end (`TURN_COMPLETED`, `TURN_INTERRUPTED` or `ERROR`). The panel settles on `ERROR`; Lead Radar's monitor maps each end to `turnEnded` without pairing state; the rule table runs the idle shutdown after RUN_FAILED too, and worker start ends FAILED bindings' runs, so no failed run stays live (U-003). Walk: Codex failed turn, runtime-global failure, native failed turn. API/E2E adds a Codex failed-turn case | A ("Turn ends"); DS-F1 off-spine "One end per turn"; DS-F4; "Lead Radar run-end rules"; File Mapping; Design Walk |

## Delivery Response (DR-001): Folder Cycles

Delivery ran the new strict `pnpm check:module-cycles` (TESTING.md) on the integrated commit `22179edc85` (this branch + `origin/personal` `ef4ec629c4`). It exited 1 with four new reciprocal folder pairs, all caused by two placements this design made (`evidence/delivery/dr-001/check-module-cycles.log`):

| # | Pair | Cause in the design | Repair (SR-013) |
| --- | --- | --- | --- |
| 1 | Frontend SDK depths 1, 2, 3: `.` ↔ `agent-chat` | The subpath entry `src/agent-chat.ts` at the root re-exports `agent-chat/agent-chat.ts`, which imports the root's client files | The entry moves into the folder, `src/agent-chat/index.ts`. The export `./agent-chat` → `dist/agent-chat/index.js` and `.d.ts`, so the public subpath is unchanged. The typed test imports `../dist/agent-chat/index.js` |
| 2 | Server depth 1: `application-agent-communication` ↔ `application-platform` | The history port the conversation service asks was declared beside its implementer, in `application-execution-scope-contracts.ts` (`ApplicationExecutionHistory`), while the platform's composition builds the service: the Case 45 pattern | The port moves to its asker, `application-agent-communication/domain/application-agent-conversation-history.ts` (`ApplicationAgentConversationHistory`, same two methods). The scope's `history` implements it over `ApplicationRunAccess` as before (AFB-004 unchanged); `application-platform` imports the type. Communication imports nothing from the platform |

Behavior, the page routes, the SDK's public surface and the contract versions do not change.

**Review items (seven), with their dispositions:**

| Item | Disposition |
| --- | --- |
| SDK folder groups at depths 1, 2, 3 (`agent-chat` joins `.`) | Removed by repair 1 |
| Server folders depth 1, new edge `application-agent-communication → application-platform` | Removed by repair 2 |
| Server folders depth 1, `application-agent-communication → run-history` (the mapper reads `history-window` types and values); depths 2, 3: `api/rest → run-history/projection`, `application-agent-communication/services → run-history/projection`, `application-platform/execution → run-history/projection` | Kept. They are the planned history read (DS-F3): the windows and cursors are run-history's, and no reverse edge exists, so no pair. After repair the measured groups have 77 / 241 / 274 members: depth 1 is unchanged; at depths 2 and 3, `application-agent-communication/domain` joins the existing group through the history read (FU-010, FU-011), without a new reciprocal pair. At depths 2 and 3, the edge `application-agent-communication/services → application-platform/execution` is removed by repair 2; after the repair the platform's edge goes to `application-agent-communication/domain`, which imports nothing from the platform |
| Server file group 397 → 400 (`application-run-binding-continuation-service.ts`, `run-file-change-projection-service.ts`, `team-member-run-view-projection-service.ts` join) | Kept as code review C-07 recorded it, with the closing paths named. The files join through long cycles that existing type edges close: (a) continuation service → scope contracts → profile builder → `application-agent-tools` capability → gateway → worker invoker → `application-engine` launcher → host → continuation service (8 edges; the new ones are the continuation service's own type imports and the host's); (b) `application-run-access` → team-member run-view projection → run-file-change projection → agent run manager → execution profile → MCP session → `application-agent-tools` → run ownership → scope contracts → `application-run-access` (11 edges; the new one is `application-run-access` → the run-view projections, the planned `runViews`, AFB-004). Breaking them means cutting existing chains (`application-agent-tools` ↔ `application-orchestration`/`application-engine`, `agent-execution` ↔ `application-platform` types), which is not this ticket's change: follow-up FU-010 (Case 45: "longer cycles closed by edges that already existed are recorded with those edges and go to a follow-up") |

**Checks for the repair** (implementation, then code review and API/E2E by impact):
- `pnpm check:module-cycles --ticket` on the clean implementation commit, and strict `pnpm check:module-cycles` on the integrated commit (target `origin/personal` as fetched): exit 0, no new pair; the remaining review items match the table above, with no other new edges.
- Frontend SDK `build`, `test`, the type tests, and `verify-packed` (the subpath resolves from the packed tarball); devkit `test`; a page import of `@autobyteus/application-frontend-sdk/agent-chat` builds (Lead Radar from the packed tarballs).
- Server `typecheck`, `application-framework-boundaries.test.ts`, the conversation service and route tests.
- No behavior change, so API/E2E reruns only where the files meet: the panel's entry import and the conversation read (CONV cases reading history).

## Guidance For Implementation

- Reproduction to start from: none for the features. The phone Configure "before" is the founder's screenshot and `autobyteus-web/components/mobile/applications/MobileApplicationSettingRow.vue` as it is.
- Start from the contract: types first, then the projector and conversation mapper with unit tests on recorded replay events (native and Codex tool names).
- The prototype in `evidence/prototype/` shows the minimal reopen and projector shape; production code adds the queue, the continuation service (with the restore that reports its reason and the observer's `awaitInitialAttached` in place of the prototype's wait), idle shutdown, team paths and the page routes.
- Machine load: one heavy run at a time, none above load 20, no wait loops (TESTING.md). Use isolated nodes and test data only. Read real keys only from the test vault.
