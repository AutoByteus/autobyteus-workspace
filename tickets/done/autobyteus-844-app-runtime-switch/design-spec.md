# Design Spec: switch the runtime and model of an app's chat (autobyteus-844)

## Solution And Approval Basis

- Current solution revision ID: `SR-006` (DI-1 from implementation: a second switch before the next message; see `solution-revision-record.md`)
- Approved requirements baseline: `requirements-doc.md` at SR-002, approved by the Solution Designer within the founder's direction (DEC-008), the founder informed. SR-003 clarifies REQ-004's mechanism wording (no behaviour change; see Data Contract, "Why two calls").
- Behaviour-defining supplements: the Product Team's final design, approved by the Solution Designer (SR-005): `ui-ux-spec.md` and `visual-references/` VIS-001..VIS-023 under `/Users/normy/autobyteus_org/lead-radar-design/tickets/done/app-chat-runtime-switch-844/` (Lead Radar design repository, main at `fe06d54`; design revision `9132df7`). Brief: `product-design-request.md`.
- User approval of the design: `Approved` by the architecture-review Pass ARCH-REV-002 (founder rule 2026-12-08); the founder was shown the design on 2026-12-14. SR-006 is a design-only correction under re-review. The Task says "design first and show him before building"; an architecture-review Pass counts as his design approval (founder rule 2026-12-08), and he is shown the result.
- Design status: `Ready` for review of SR-006 (ARCH-REV-002 passed SR-004). The Product Team's drawing does not change this contract or the owners below.
- Canonical investigation notes: `investigation-notes.md` (I-01..I-24).
- Authorities read (design reading gate): `.claude/skills/solution-designer/references/design-principles.md` (2026-12-14), `DESIGN.md` (2026-12-14, worktree copy at `origin/personal` `9d476b17dd`).
- Project design-principle conflicts: none found.

## Data Contract

Contract location: this section. Everything is additive within frontend SDK contract 7 (I-16): no existing page, entry, event or method changes shape (I-03).

### A. The conversation read, with switching facts (page route, read by the new frontend SDK)

`GET <page base>/agent-conversations/:bindingId?member=&before=&version=2`

Without `version=2` the server answers exactly today's page (the SDK in an installed app never sends it: REQ-008). With it, the page is today's page plus the fields below. An AutoByteus without this change ignores the unknown query and answers today's page, which has no `version`: the new SDK then shows the chat without switching (REQ-009).

| Record / Message | Boundary | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- |
| Page (version 2) | server → page (SDK) | `version` | `2`: this page carries the switching facts | conversation service | SDK client: which validator applies, and whether switching is offered |
| | | `model` | The conversation's launch now (a team conversation: that member's), or `null` when the run has no record | conversation service, from the run's metadata or the member's launch | header (UC-013), header picker's preselection, the header switch's `from` |
| `model` | | `runtimeKind`, `llmModelIdentifier`, `llmConfig` | The launch as stored (`llmConfig` may be `null`) | same | header picker preselection; switch `from` |
| | | `runtimeName` | The runtime's name in the product's words ("Codex", "Claude", "AutoByteus"): `agentRuntimeName` | same | header |
| | | `modelName` | The model's display name from the node's model catalog, else the identifier | same | header |
| `TURN_FAILURE` entry (version 2) | | `failure` | Added to today's entry (`entryId`, `turnId`, `at`, `message`) | mapper, from the replay's `turn_failure` (I-11) and the run's failure records | card |
| `failure` | | `runtimeKind`, `llmModelIdentifier` | The launch the turn failed on | replay event | card switch `from`; switch options' exclusion |
| | | `runtimeName` | That runtime's product name | mapper | card title "Codex App Server usage limit reached" (the main product's `{{runtime}} usage limit reached`) |
| | | `usageLimit` | `true` when the failure is a usage limit (`errorKind: usage_limit`) | replay event | card title and guidance |
| | | `resetsAt` | ISO time the failed model's limit resets, only for the newest page's open usage-limit failure and only when the node knows it; else `null` | the failed model's block in the node's runtime reading (`AvailableAgentRuntimesService`, the report's `blocked.until`: the main product card's source, `resetOf`) | card "Resets at …" |
| | | `continuable` | `true` while the failure is open: not continued, and no later turn (`turnFailureStateOf` = `open`) | failure records | card buttons (only the latest entry's, REQ-002) |
| `NOTICE` entry (new kind, version 2 only) | | `entryId`, `turnId`, `at` | As every entry | mapper | panel list |
| | | `notice` | `MODEL_CHANGED` (the runtime-switch marker, sender `system.runtime_handover`, I-23) or `CONTINUED` (a continue notice, sender `system.failed_turn_continue` or Model Routing's continue sender: the continue senders `turn-failure-records.ts` already names). Other system notices stay out | mapper, by the replay event's `senderId` (prototype: both arrive as `system_task_notification`) | panel row: "Agent runtime changed" / "Continued after an error" |
| | | `text` | `MODEL_CHANGED`: the marker's text ("Agent runtime changed from Codex App Server (gpt-5.5) to AutoByteus (qwen3)." or "Model changed from … to …."); `CONTINUED`: `""` (the agent-facing sentence is not shown) | mapper | panel row detail |

### B. Switch options (page route, read only when a picker opens: QR-002)

`GET <page base>/agent-conversations/:bindingId/switch-options?member=[&turn=<turnId>]`

| Field | Meaning | Written By | Read By |
| --- | --- | --- | --- |
| `models[]` | The models this conversation can switch to now: the node's runtimes and models that can run now, blocked ones and unknown pools left out (the main product's `switchableModels` rule). With `turn`: the failed model left out. Without `turn` (header): the current model included | switch-options service | picker list |
| `models[].runtimeKind`, `llmModelIdentifier` | The pick | same | switch `to` |
| `models[].runtimeName`, `providerName`, `modelName` | Group and row labels | same | picker |
| `models[].settings` | The model's settings view (`modelSettingsView`: `[{name, type, values?, minimum?, maximum?, default?, description?}]`), or `null` when it has none | same | picker's model setting (Thinking) |
| `suggested` | With `turn`: the main product card's pick for that failure (`{runtimeKind, llmModelIdentifier, llmConfig}`, 771's proposal once merged, today `FallbackChooser.fallbackLaunch`), or `null`. Without `turn`: `null` (the current model is preselected) | same | picker preselection (DEC-002) |

### C. Switch the conversation's model (page route and app backend)

Page: `POST <page base>/agent-conversations/:bindingId/model?member=`. Backend: `context.agentExecution.switchModel({address, from, to, turnId})`.

| Field | Meaning | Read By |
| --- | --- | --- |
| request `from` `{runtimeKind, llmModelIdentifier}` | The launch the user saw (the failure's, or the header's) | switch: acts only while the run's current launch is `from` (R-12's launch check). A switch still pending from an earlier app switch does not refuse it: the app's switch re-edits it (SR-006, "Pending switch" below) |
| request `to` `{runtimeKind, llmModelIdentifier, llmConfig}` | The pick and its setting (`llmConfig` may be `null`) | in-place switch |
| request `turnId` | The failed turn the switch is for, as the page's entries name it (the entry's `turnId`), or `null` (the header) | switch: refuses when that failure is no longer open. The server translates it to the run's turn id (`turnIdOfReplayTurnGroup`): prototype finding |
| response `outcome` | `SWITCHED` / `ALREADY_SWITCHED` (the run's current launch is not `from`) / `ALREADY_CONTINUED` (that failure was continued or a later turn ran) / `WORKING` (the agent is working: nothing changed) / `REFUSED` | SDK card and header lines; Lead Radar's handler |
| response `reason` | `REFUSED`: the node's reason ("qwen3 can't run now: …"); else `null` | "Couldn't switch: {{reason}} Nothing changed." |

### D. Continue a failed turn (page route and app backend)

Page: `POST <page base>/agent-conversations/:bindingId/continue?member=`. Backend: `context.agentExecution.continueTurn({address, turnId})`.

| Field | Meaning | Read By |
| --- | --- | --- |
| request `turnId` | The failed turn, as the page's entries name it (the entry's `turnId`); the server translates it to the run's turn id (`turnIdOfReplayTurnGroup`) | the continuation's claim |
| response `outcome` | `ACCEPTED` / `ALREADY_CONTINUED` / `NOT_CONTINUABLE` / `NOT_ACCEPTED` (the main product's outcomes, I-07, without the switch ones) | SDK card lines; Lead Radar's handler |
| response `reason` | `NOT_ACCEPTED`: the node's words; else `null` | card line |

A TERMINATED binding is reopened first, in the binding's queue, as a message does (I-12).

### E. Frontend SDK: the panel's handler (app code → SDK)

`AgentChatConversation.continueTurn?: (input: {turnId, from, switchTo: {runtimeKind, llmModelIdentifier, llmConfig} | null}) => Promise<{switched: SwitchOutcome | null, continued: ContinueOutcome | null}>`

An app that sends through its own backend (Lead Radar) provides it. Without it the panel does C (when `switchTo`), then reopens and connects as its default `send` does, then D.

**When the panel offers switching (AR-002).** The panel offers Continue and Switch model on the card, and the switch in the header, only when **both** hold:
- the page is version 2 (the AutoByteus has the switch);
- the conversation either has **no custom `send`** (the panel's default path sends, so the default continue goes the same way, REQ-006), or **provides `continueTurn`** (the app's own path).

Otherwise the card is today's failure display with "Try again" (UC-011, UC-012), and the header shows the model without a switch. An app that sends through its own backend therefore never gets a continue that bypasses that backend (I-12). It gets switching when it adds `continueTurn`, as Lead Radar does. The rule is one function in the SDK (`switchingOffered(conversation, page)`), read by the card and the header.

### Why two calls (switch, then continue), not one

The main product's Continue is one call that claims, switches and posts (I-07). An app's agent binding cannot keep its subscriptions across the run's stop (I-20), and Lead Radar must follow the run before the continue turn starts (I-12). So the switch commits while the binding is ended, the app reopens and follows, then continues. The guarantees stay: the switch acts only on the launch the user saw (R-12), only while that failure is open (`ALREADY_CONTINUED`), and the continue keeps one claim per failure, so two devices give exactly one continue turn (AC-005). A switch that was committed and a continue that was then refused leave the run on the new model, and the card says what happened (the main product's `switched_not_continued` line, "Use Continue").

### Identities and lifecycle

- A conversation is `{bindingId, memberAddress}` (today's address). The run behind it is the binding's agent run, or the member's run in the binding's team run.
- Nothing new is stored. The switch writes the run's launch with its pending switch (the existing commit, I-21, I-22); the continue writes the existing failure claim (I-07). The marker and the continue notice are the existing traces (I-23).

### Examples

Page, version 2, after a Codex usage limit (Lead Radar):

```json
{ "version": 2,
  "address": { "bindingId": "b-1", "memberAddress": null },
  "entries": [
    { "entryId": "e1", "turnId": "t1", "at": "2026-12-14T10:00:00Z", "kind": "USER_MESSAGE", "text": "Find 5 more leads in Berlin" },
    { "entryId": "e2", "turnId": "t1", "at": "2026-12-14T10:00:04Z", "kind": "TURN_FAILURE",
      "message": "You've hit your usage limit …",
      "failure": { "runtimeKind": "codex_app_server", "llmModelIdentifier": "gpt-5.5", "runtimeName": "Codex",
                   "usageLimit": true, "resetsAt": "2026-12-19T11:26:00Z", "continuable": true } } ],
  "earlier": null, "working": false, "ended": true,
  "model": { "runtimeKind": "codex_app_server", "runtimeName": "Codex", "llmModelIdentifier": "gpt-5.5", "modelName": "GPT-5.5", "llmConfig": { "reasoning_effort": "medium" } } }
```

After "Switch and continue" to AutoByteus `qwen3`: the failure's `continuable` is `false`; then `NOTICE` `MODEL_CHANGED` "Model changed …" (written at the hand-over), `NOTICE` `CONTINUED`, the agent's answer; `model` is the AutoByteus launch.

Refusals: `{ "outcome": "WORKING", "reason": null }`; `{ "outcome": "REFUSED", "reason": "qwen3 can't run now: its runtime does not offer it" }`; `{ "outcome": "ALREADY_CONTINUED", "reason": null }`.

### Data Contract Validation

The prototype (`prototype-844.patch` in this folder; throwaway code, removed from the branch) ran on the built server with a scripted Codex usage limit (`tests/fixtures/codex-usage-limit-app-server.mjs`), a scripted LM Studio-like AutoByteus model, and the probe application (`buildConfigurationProbePackage`, agent on Codex). Isolated node, temporary home and data root, no provider key. 5 of 5 passed (2026-12-14, 14 s after the server start).

| UC ID | Flow Step (Refusals Included) | Reads | Writes | Served By The Contract? |
| --- | --- | --- | --- | --- |
| UC-001 | The app's first turn fails on the usage limit; the page reads version 1 and version 2 | A (v1, v2) | — | Yes. v1 is today's page exactly (5 keys on `TURN_FAILURE`); v2 has `version: 2` and `failure {runtimeKind, llmModelIdentifier, usageLimit: true}` (P-1) |
| UC-006 | Switch from a launch the run is not on | C | — | Yes: `ALREADY_SWITCHED`, and the binding stays FAILED (P-2). Changed: the switch now runs its checks **before** it ends the binding |
| UC-002, UC-008 | Switch (FAILED binding ended by idle shutdown, switch committed), switch again, reopen, follow, continue, continue again | C, D | the run's launch with its pending switch; the failure claim | Yes: `SWITCHED`, binding TERMINATED, launch AutoByteus with `pendingRuntimeSwitch`; again `ALREADY_SWITCHED`; reopen ATTACHED; continue `ACCEPTED`; AutoByteus's one request starts "[System: runtime hand-over]" and ends with "Continue the task where it was left off."; the first question is not resent; events `TURN_STARTED, TEXT_DELTA, TURN_COMPLETED`; continue again `ALREADY_CONTINUED` (P-3). Changed: `turnId` is the page's entry `turnId`, which the server translates (the first run passed it straight through and got `NOT_CONTINUABLE`) |
| UC-002 | The reads after the continue | A | — | Yes: v1 `USER_MESSAGE, TURN_FAILURE, AGENT_TEXT` (today's); v2 adds the `MODEL_CHANGED` notice ("Agent runtime changed from Codex App Server (gpt-e2e) to AutoByteus (…)") and the `CONTINUED` notice, in that order, before the answer (P-3) |
| UC-013 (while working) | Switch while a turn runs | C | — | Yes: `WORKING`; binding ATTACHED; launch unchanged (P-4) |
| UC-013 (SR-006, implementation tests) | Header switch Codex → AutoByteus, then before any message: → Claude; → Thinking only; → back to Codex; a second device with `from` Codex after the first switch | C | the launch and its pending switch | `SWITCHED` each time; the pending `from` stays Codex; back to Codex clears the pending switch and the next turn shows no row; Claude's next turn shows one row "from Codex … to Claude …"; the second device gets `ALREADY_SWITCHED`. Agent and Team member |
| UC-013 | Header switch of an ATTACHED, quiet conversation back to Codex; reopen; next message | C, then today's send | the launch | Yes: `SWITCHED`, binding TERMINATED (`idle_shutdown`), reopened; Codex's turn text starts with the hand-over and ends with the message (P-5) |

- Not covered by the prototype, covered by the code read and left to the implementation's tests: a Team member's switch (I-22; the notice-less variant is new), `continuable`, `resetsAt`, `model`, switch options, `ALREADY_CONTINUED` on a switch for a continued failure, the shared claims instance, the standalone host.
- Contract changes the validation caused: the translation of `turnId`; the checks before the binding ends.

## Persisted Data / State Transition Decision

- Decision: `Not Affected`. Nothing new is stored. The switch writes the existing launch and pending switch (`commitRunRuntimeSwitch`, the Team tree commit), the continue writes the existing traces, the binding writes its existing TERMINATED transition with reason `idle_shutdown`.

## Current-State Read

An app's chat panel (frontend SDK `agent-chat`) reads the conversation through the page routes and sends through the app (Lead Radar's backend) or the SDK default. A failed turn shows an error box with "Try again", which resends the text to the same runtime (I-01). The main product's Continue and Switch are hidden for app runs (I-04). App-owned runs have no root, so `FailedTurnContinuation` and the root's switch sequence cannot act on them (I-07, I-08). The pieces under the root do work for them: the in-place switch (I-21) and the continuation with a target (I-07). The binding owns its run's lifecycle through its queue (idle shutdown, reopen; I-20). Existing page and entry shapes are frozen by the installed SDK's exact validation (I-03, I-16).

## Task Size And Architectural Risk

- Task size: `Large`. Four packages change: the server, the frontend SDK, the backend SDK contract and the agent-presentation contracts. Lead Radar changes too, and the web adopts a shared rule. New page routes and backend operations, a panel card, a picker and a header.
- Architectural risk: `High`. It changes a public contract that installed apps depend on (additive, but a mistake hides every installed app's chat, I-03). A run's lifecycle is ended and switched inside an app's binding. The shared continuation type is split.
- Escalation trigger: any need to change an existing page, entry, event or method shape, or to raise contract 7; a hand-over that does not reach an app-owned Team member; 771 merging a different pick service shape.

## Architecture Investigation Evidence

| Source | Reference | Observation | Design Decision Supported | Remaining Uncertainty |
| --- | --- | --- | --- | --- |
| Code | I-03, I-16 | Exact validation; one contract version | Additive routes; `version=2` by request | — |
| Code | I-07, I-21, I-22 | The continuation and the switch work below the root | Reuse both; the binding sequences them | — |
| Code | I-20 | Agent subscriptions die with the run; Team subscriptions survive a member stop | Agent: switch while the binding is ended. Team: switch the member in the running Team | — |
| Code | I-12 | Lead Radar must follow the run before input | Two calls; app handler | — |
| Code | I-23 | The marker is written at the hand-over | `NOTICE` mapping; the row appears when the conversation next runs | — |
| Prototype | Data Contract Validation | Flow works end to end on the built server | Contract as written, with two changes | Team path, see above |
| Message | I-19 (771) | The pick service answers any run | Suggestion source | 771 not merged |

## Intended Change

Give an app's chat the main product's failed-turn card, model picker and Continue, plus a header switch. Do it by letting the app's binding sequence the platform's existing in-place switch and continuation, and by exposing them through additive page routes and optional backend operations. Lead Radar uses its own handler.

## Change Scope

- In scope: UC-001..UC-014 (the requirements doc's Scope Guardrail). Areas:
  - the binding's continuation service (switch, continue);
  - the app execution scope (switch and continue ports);
  - the run access (the lifecycle's switch, the process's claims);
  - the shared continuation type (notice target split);
  - the Team member switch (notice-less);
  - the conversation read (version 2) and its mapper;
  - new page routes in Studio and the standalone host;
  - the switch-options read;
  - the capability protocol and the worker context;
  - the SDK contracts (optional backend methods, page types);
  - the frontend SDK (client, validator, panel card, picker, header, handler);
  - the shared `switchableModels` rule (agent-presentation-contracts) and the web's use of it;
  - Lead Radar's chat (handler, backend command, SDK bump).
- Derived consumers:
  - the page's entries are read by the SDK's validator. The v1 validator is unchanged; a v2 validator is added. Old SDKs never request v2.
  - The web's picker reads `switchableModels`: it moves to the shared package, and the web imports it (same rule, one owner).
- Deliberately left alone:
  - the main product's card and flow (unchanged, except the shared rule's import);
  - Model Routing for app runs (771's ticket; I-19);
  - Proofline (no chat, I-15);
  - the existing live `ERROR` event (the panel re-reads the history at the turn end, I-01);
  - the app's own settings (DEC-001).
- Follow-ups: `follow-ups.md` FU-001 (desktop picker shows Thinking as unavailable while the phone shows it), FU-002 (Model Routing for app runs, if 771's listener does not cover them).

## Use Cases And Production Paths

| UC ID | Status | Current Path | Target Path | Spine IDs |
| --- | --- | --- | --- | --- |
| UC-001, UC-004 | New | Panel reads `TURN_FAILURE {message}` → error box with "Try again" (I-01) | Panel reads v2 → card from `failure` | DS-001 |
| UC-002 | New | none | Card → picker (DS-002) → app handler or default: switch (DS-003) → reopen, follow → continue (DS-004) | DS-002, DS-003, DS-004 |
| UC-003 | New | "Try again" resends | Continue (DS-004) | DS-004 |
| UC-005, UC-006 | New | — | Picker shows the empty line; outcomes shown on the card | DS-002..DS-004 |
| UC-007 | New | — | `continuable` false or not the newest entry: no buttons | DS-001 |
| UC-008 | New | Lead Radar `sendChatMessage` (I-12) | Lead Radar `continueChat`: switch → `beginChatWork` (reopen, watch) → continue | DS-005 |
| UC-009 | New | — | Team member: DS-003 team branch, DS-004 team target | DS-003, DS-004 |
| UC-010 | Preserved | Old SDK reads v1, uses the old routes | Unchanged (v1 served as today) | — |
| UC-011 | New | — | New SDK on old server: no `version` → no switching UI; new routes 404 → treated as unavailable; backend methods absent → handler reports unavailable | DS-001 |
| UC-012 | Preserved | Refused send keeps "Try again" | Unchanged (`during: "send"`) | — |
| UC-013 | New | — | Header (v2 `model`) → picker (no `turn`) → switch (DS-003, `turnId: null`) → header re-reads | DS-002, DS-003 |
| UC-014 | New | — | No address → no model, no switch | — |

## Relevant Supplemental Task Artifacts

| Artifact Path | Purpose | Related IDs | Relationship | Status |
| --- | --- | --- | --- | --- |
| `product-design-request.md` | The Product Team's brief (card, picker, header) | REQ-001..003, REQ-012 | Draws what this contract feeds | Pending their result |
| `prototype-844.patch` | The contract prototype | All C/D/A rows | Evidence; throwaway | Done |

## Task Design Health Assessment

- Change posture: `Feature`.
- Current design issue found: `Yes`, a narrow one. The continuation's target type requires a switch even when none is asked (`AgentInputTarget.switchAgentRuntime`, `failed-turn-continuation.ts:9-18`). So a run without a root cannot be a target without a stub. The Team member switch always posts a notice (I-22), so a switch without a continue is not expressible.
- Structural triggers:
  - "a second implementation of a mechanism": the design reuses the in-place switch and the continuation rather than writing an app version.
  - "one rule in two places": `switchableModels` would be needed by the server; it moves to the shared package instead of being copied.
  - "a guard on the main line": the binding's queue already serialises reopen and idle shutdown; the switch and continue join it rather than adding a lock.
- Deliberate deviations: none.
- Root cause classification: `Shared Structure Looseness` (the target type).
- Refactor needed now: `Yes`, small:
  - split the target type into `AgentNoticeTarget` (agent run, memory directory, post notice) and `AgentInputTarget` (adds the switch); `continueTurn` takes a notice target when `switchTo` is null;
  - make `AgentRuntimeSwitchRequest.notice` nullable (a switch without a continue), honoured by both roots.
- Intentional deferrals: none.

## Data-Flow Spine Inventory

| Spine ID | Scope | Use Case(s) | Attached At | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary End-to-End | UC-001, 004, 007, 011, 013 | - | Panel opens a conversation | Card and header drawn | `ApplicationAgentConversationService` (server), `AgentChat` (SDK) | The facts the card needs |
| DS-002 | Primary End-to-End | UC-002, 005, 013 | - | Picker opens | Options listed, pick preselected | `ConversationSwitchOptions` (new) | Only runnable models, same pick as the main card |
| DS-003 | Primary End-to-End | UC-002, 006, 009, 013 | - | Switch requested (route or backend) | Outcome returned | `ApplicationRunBindingContinuationService` | The run's lifecycle inside the binding |
| DS-004 | Primary End-to-End | UC-002, 003, 006, 009 | - | Continue requested | Outcome; the run works | `ApplicationRunBindingContinuationService` → `FailedTurnContinuation` | One continue per failure |
| DS-005 | Bounded Local | UC-008 | DS-003, DS-004 at Lead Radar's backend | `continueChat` command | Outcome; chat work ends at the turn end | Lead Radar `SearchChatService` | The app's work rules |

Area:
- server: the continuation service, orchestration host service, execution scope and its contracts, run access, process run supervisor, `FailedTurnContinuation`, the two roots' switch, the Team member switch, the conversation service and mapper, the page routes, the capability protocol, handler and worker context, the new switch-options service, and the build compositions (Studio and standalone host);
- packages: the SDK contracts, the frontend SDK client and agent-chat, the agent-presentation contracts;
- web: `nodeReadingCatalog.ts`;
- Lead Radar: chat frontend and backend.

## Primary Execution Spine(s)

- DS-001: `AgentChat.open → ConversationClient.read(version=2) → page route → ApplicationAgentConversationService.read → history read + ApplicationAgentConversationMapper.toEntries(version 2) → failure facts (turn-failure-records, runtime reading for resetsAt) + model (run metadata / member launch) → page v2 → validator(v2 | v1) → AgentChatModel → card / header`
- DS-002: `picker opens → ConversationClient.switchOptions(turn?) → page route → ApplicationOrchestrationHostService (target authorization; the run and, with `turn`, its failed launch) → model-routing ConversationSwitchOptions.read({agentRunId, exclude}) → AvailableAgentRuntimesService reading → switchableModels(reading, exclude) (shared rule) → rows + settings (llm-management `modelSettingsView`) + suggestion (FallbackChooser.fallbackLaunch today; 771's SwitchProposals.proposalFor once merged) → contract B`
- DS-003: `switch request (page route C or backend capability switchModel) → ApplicationOrchestrationHostService.switchConversationModel → ApplicationRunBindingContinuationService.switchModel [binding queue] → agent: ApplicationAgentExecution.checkRuntimeSwitch → (turnId: failure still open) → binding ATTACHED/FAILED: quiet end (prepareIdleShutdown → detach observer → finish → TERMINATED idle_shutdown) | not quiet: WORKING → ApplicationAgentExecution.switchRuntimeInPlace → StandaloneAgentRunLifecycleService.switchRuntimeInPlace → StandaloneInPlaceRuntimeSwitch.commit` ; `team: restore the Team when ended → ApplicationTeamExecution.switchMemberRuntime → RootTeamRun.switchAgentRuntime(member, notice: null) → TeamMemberRuntimeSwitch.run (checks, member quiet stop, commit; no post)`
- DS-004: `continue request (page route D or backend continueTurn) → ApplicationOrchestrationHostService.continueConversationTurn → ApplicationRunBindingContinuationService.continueTurn [binding queue] → reopen when TERMINATED → translate turnId → ApplicationAgentExecution.continueFailedTurn | ApplicationTeamExecution.continueMemberTurn → FailedTurnContinuation.continueTurn({target: notice target, switchTo: null}) → TurnFailureClaims.claim → target.postNotice (live run post, present as notice) → markContinued / release`

## Return Or Event Spine(s)

- The continue turn's events reach the app on its subscription as for any turn (DS-004 at the run): `TURN_STARTED … TURN_COMPLETED` or `ERROR`. A failure again re-reads the history and draws a new card.
- The binding's TERMINATED (`idle_shutdown`) after a switch is published as today (`RUN_TERMINATED`, DS-003 at the quiet end). Apps already treat it as benign (I-12).

## Bounded Local / Internal Spines

- DS-005, attached at DS-003 and DS-004 at Lead Radar's backend: `continueChat({turnId, from, switchTo}) → [search queue] → switchTo ? agentExecution.switchModel : skip → outcome not SWITCHED: return → beginChatWork (reopen if TERMINATED, watchSearchRun) → agentExecution.continueTurn → not ACCEPTED: endWork → return outcomes`. Its turn end runs the existing `shutDownIfIdle` + `endWork`. It matters because Lead Radar's tools accept results only while chat work is open (`canWork`, I-12).

## Spine Narratives

| Spine ID | Short Narrative | Main Domain Subject Nodes | Governing Owner | Key Off-Spine Concerns |
| --- | --- | --- | --- | --- |
| DS-001 | The new SDK asks for version 2. The server adds, for each failure, the launch it failed on, whether it was a usage limit, its reset (newest open one only) and whether it is still open, plus the conversation's model and the platform's two notices. The old SDK never asks and reads today's page | page, entry, failure, model | conversation service | the runtime reading's cost (only for the newest open usage-limit failure) |
| DS-002 | When the picker opens, the server lists what can run now with each model's settings. It also gives the pick the main card would give for that failure | options, suggestion | switch-options service | 771's pick service |
| DS-003 | In the binding's queue: check the switch, end a quiet agent binding as idle (or refuse WORKING), commit the switch on the stopped run. A Team keeps running and only the member stops and is switched | binding, run launch, pending switch | continuation service | quiet end shared with idle shutdown |
| DS-004 | In the binding's queue: reopen if ended (the hand-over applies at the restore), then the main product's continuation claims the failure and posts the continue notice to the live run | failure claim, notice | continuation service, `FailedTurnContinuation` | turn id translation |

## Spine Actors / Main-Line Nodes

Panel (`AgentChat`), page client, page routes, capability handler, orchestration host service, binding continuation service, execution scope, lifecycle in-place switch, `RootTeamRun`, `FailedTurnContinuation`, conversation service and mapper, switch-options service, Lead Radar's `SearchChatService`.

## Ownership Map

```text
ApplicationRunBindingContinuationService (application-orchestration/services/application-run-binding-continuation-service.ts; existing, modified)
- Now: reopen and idle shutdown of a binding, each in the binding's operation queue (I-20).
- After: also switchModel and continueTurn, in the same queue. One private quiet-end sequence is shared by idle shutdown and the switch.
- Decides: whether the binding is quiet enough to switch (its owner's prepare); WORKING; the order check → end → commit; reopen before continue.
- Holds or writes: the binding's TERMINATED transition (through the terminal transition service).
- Does not own: the switch's checks and commit (the lifecycle / the Team root), the claim (TurnFailureClaims), the notice text (continue-notice.ts).

ApplicationExecutionScope (application-platform/execution/application-execution-scope.ts; existing, modified)
- After: agentExecution.checkRuntimeSwitch / switchRuntimeInPlace / continueFailedTurn; teamExecution.switchMemberRuntime / continueMemberTurn. Forwards to the run access, with the scope's admission.

ApplicationRunAccess (agent-execution/runtime/application-run-access.ts; existing, modified)
- After: agentRuntimeSwitch (the lifecycle's check and switch) and turnContinuation (the app's two continue ports, built over the process's one TurnFailureClaims).

FailedTurnContinuation (agent-collaboration/execution/services/failed-turn-continuation.ts; existing, modified)
- After: takes an AgentNoticeTarget when switchTo is null. Behaviour unchanged.

StandaloneAgentRunRoot / TeamMemberRuntimeSwitch (existing, modified)
- After: a request with notice: null switches without posting; the outcome is switched.

ApplicationAgentConversationService + Mapper (application-agent-communication/services; existing, modified)
- After: read(version 2): failure facts, NOTICE entries, model. Version 1 unchanged.

ConversationSwitchOptions (model-routing/services/conversation-switch-options.ts; planned. In model-routing because it composes the node reading, a lower module that model-routing already imports, with the pick, which is model-routing's: FallbackChooser now, 771's pick service later. Placed in available-agent-runtimes it would close a module cycle: AR-001)
- Decides: the options for one run (failed launch excluded or current included) and the suggestion.
- Used by: DS-002 (the page route).
- Does not own: the switchable rule (shared package) or the pick (FallbackChooser / 771).

switchableModels (autobyteus-agent-presentation-contracts/src/switchable-models.ts; planned, moved from the web; signature under "Reusable Owned Structures Check")
- Decides: which models can run now (not blocked, not the failed one, no unknown pools).
- Used by: the web's picker, ConversationSwitchOptions.

AgentChat / AgentChatModel / ConversationClient (frontend SDK; existing, modified)
- After: version-2 read and validator; card; picker; header; continueTurn handler or the default (switch, reopen + connect, continue).

Lead Radar SearchChatService (autobyteus-lead-radar repository, src/backend/services/search-chat-service.ts; existing, modified)
- After: continueChat (DS-005).
```

## Thin Entry Facades / Public Wrappers

| Facade | Governing Owner Behind It | Why It Exists | Must Not Secretly Own |
| --- | --- | --- | --- |
| Page routes C, D, B (`api/rest/application-page-agent-conversations.ts`, standalone host's registration) | Orchestration host service → continuation service; switch-options service | The page's HTTP boundary | Any outcome mapping beyond HTTP status |
| Capability `switchModel` / `continueTurn` (protocol, handler, worker context) | Same | The app backend's boundary | Same |
| Orchestration host service methods | Continuation service | Startup gate, app-active check, target authorization, public binding projection | The sequence |

## Off-Spine Concerns Around The Spine

| Off-Spine Concern | Related Spine ID(s) | Serves Which Owner | Responsibility | Why It Exists | Risk If Misplaced On Main Line |
| --- | --- | --- | --- | --- | --- |
| Turn id translation | DS-003, DS-004 | continuation service | `turnIdOfReplayTurnGroup` | The page names turns by replay group | A wrong id reads as `NOT_CONTINUABLE` (prototype) |
| Failure still open (switch with `turnId`) | DS-003 | continuation service | `turnFailureStateOf` = open and not claimed | A switch must not follow a continue from another device | Switch after another device continued |
| Reset time | DS-001 | conversation service | the failed model's block from the runtime reading, newest open usage-limit failure only | The card's "Resets at" | A runtime read on every page |
| Model display name | DS-001 | conversation service | model catalog lookup, else the identifier | Header | — |

## Existing Capability / Subsystem Reuse Check

| Need | Search Terms | Places Searched | Existing Holder(s) Found | Decision | If New, Why |
| --- | --- | --- | --- | --- | --- |
| Continue a failure once | continueTurn, claim | agent-collaboration, agent-execution | `failed-turn-continuation.ts`, `turn-failure-claims.ts` | Reuse (type split) | — |
| Switch a stopped run | switchRuntimeInPlace | agent-execution | `standalone-in-place-runtime-switch.ts`, lifecycle `:163` | Reuse | — |
| Switch a Team member | switchAgentRuntime | agent-team-execution | `team-member-runtime-switch.ts` | Extend (notice-less) | — |
| Quiet end of an app run | shutDownIfIdle, prepareIdleShutdown | application-orchestration | continuation service `:71` | Reuse (shared private step) | — |
| Runnable models | switchableModels, blocked | web, server | `nodeReadingCatalog.ts:29` | Move to shared package | The server needs the same rule |
| Pick for a failure | fallbackLaunch, proposalFor | model-routing, 771 | `fallback-chooser.ts:140`; 771's `SwitchProposals` | Reuse | — |
| Model settings view | modelSettingsView | llm-management | `model-config-schema-validation.ts:63` | Reuse | — |
| Runtime names | agentRuntimeName | agent-presentation-contracts | `agent-runtime-names.ts` | Reuse | — |
| Turn failure facts | turnFailureStateOf, turnFailureOf | agent-execution/turn-failures | `turn-failure-records.ts` | Reuse | — |
| Switch options service (in model-routing, AR-001) | switch options, available models for a run | available-agent-runtimes, model-routing, api/graphql | none for one run's options | Create New | Nothing lists options for one run's conversation |

## Main Domain Subject Naming Check

| Node / Subject | Name | Natural? | Same Meaning Everywhere? | Drift Risk | Action |
| --- | --- | --- | --- | --- | --- |
| Backend operation | `switchModel` | Yes | Yes (the card's "Switch model") | "runtime" vs "model": the user picks a model of a runtime | Doc comment says both |
| Backend operation | `continueTurn` | Yes | Yes (83's `continueTurn`) | — | — |
| Entry kind | `NOTICE` (`MODEL_CHANGED`, `CONTINUED`) | Yes | Yes | — | — |
| Page field | `model` | Yes | Yes | — | — |

## Ownership Overlap Check

| Pass | Item | Owners | Verdict | Owner Chosen | What Changes |
| --- | --- | --- | --- | --- | --- |
| 1 | Which models can run now | web `nodeReadingCatalog.ts:29`; planned server options | One owner | shared `switchableModels` | Web imports it |
| 1 | Quiet stop of an app agent run | continuation service idle shutdown; root's quiet stop (`standalone-agent-run-root.ts:200-207`) | Separate owners | Code-backed: the root's stop is for root-held runs; an app run's stop must go through its binding or the binding reads it as ended by the runtime (I-20) | None |
| 1 | The switch's checks | lifecycle `check`; prototype had a second check | One owner | lifecycle `checkInPlaceRuntimeSwitch` | Continuation service calls it, holds no rule |
| 1 | Continue outcome words | web `turnFailure.ts`; SDK card | Separate owners | Code-backed: the SDK ships in apps and cannot import the web's localisation; the English strings are copied as the main product's (REQ-001) | Recorded as a known copy; the SDK's strings carry a comment naming the web file |
| 2 | — | — | — | Nothing new | — |

## Ownership Boundaries

- The page and the app backend reach switch and continue only through the orchestration host service. The continuation service owns the sequence. The scope forwards to the run machinery. The run machinery owns the checks, the commit and the claim.
- The SDK owns the card, picker and header drawing and the default handler. An app owns its handler.

## Boundary Encapsulation Map

| Authoritative Boundary | Internal Owned Mechanism(s) | Upstream Callers | Forbidden Bypass | If Too Thin, Fix By |
| --- | --- | --- | --- | --- |
| `ApplicationRunBindingContinuationService.switchModel / continueTurn` | queue, quiet end, reopen, translation | host service | Routes calling the scope or lifecycle directly | Extend the service |
| `ApplicationExecutionScope` ports | run access | continuation service | Orchestration importing the lifecycle or roots | Add a port |
| `FailedTurnContinuation` | claims | scope's continue ports, the three view streams | Posting a continue notice without a claim | — |

## Dependency Rules

| From | To | Used By | Rule |
| --- | --- | --- | --- |
| application-orchestration (continuation service) | application-platform/execution contracts | DS-003, DS-004 | Allowed |
| application-orchestration | agent-execution lifecycle, agent-team-execution roots | — | Forbidden (through the scope) |
| application-platform/execution scope | agent-execution/runtime `ApplicationRunAccess` | DS-003, DS-004 | Allowed |
| agent-execution/runtime supervisor | agent-collaboration `FailedTurnContinuation`, agent-execution `TurnFailureClaims` | builds turnContinuation | Allowed |
| model-routing `ConversationSwitchOptions` (`model-routing/services/conversation-switch-options.ts`) | available-agent-runtimes (the node reading: existing direction, as `fallback-chooser.ts:1`), llm-management `modelSettingsView` (existing direction), model-routing `FallbackChooser` (same module), agent-presentation-contracts `switchableModels` | DS-002 | Allowed |
| available-agent-runtimes | model-routing | — | Forbidden (back edge: model-routing imports available-agent-runtimes, `model-routing-types.ts:1`; AR-001) |
| api/rest page routes, application-orchestration/services | model-routing `ConversationSwitchOptions` | DS-002 | Allowed (no reverse at any depth, checked by the reviewer) |
| autobyteus-web | agent-presentation-contracts `switchableModels` | the main picker | Allowed |
| frontend SDK | agent-presentation-contracts | — | Forbidden (the SDK ships alone; server sends names) |

Contracts shared at runtime: the page routes (owner: `application-page-agent-conversations.ts`; read by the SDK client); the capability operations (owner: `application-engine/runtime/protocol.ts`; built by the worker context factory, read by the handler). Collaborators: constructor arguments from the composition roots. The process's one `TurnFailureClaims` is passed into the supervisor by both composition roots (Studio: `build-studio-server.ts:232`; the standalone host builds its own over its memory recorder). No new singleton.

## Interface Boundary Mapping

| Interface | Subject Owned | Responsibility | Accepted Identity Shape(s) | Notes |
| --- | --- | --- | --- | --- |
| `GET …/:bindingId?version=2` | conversation | read with switching facts | `{bindingId, member}` | — |
| `GET …/:bindingId/switch-options` | conversation's run | options + suggestion | `{bindingId, member}`, `turn?` | — |
| `POST …/:bindingId/model` | conversation's run | switch | `{bindingId, member}` + `{from, to, turnId}` | — |
| `POST …/:bindingId/continue` | conversation's failed turn | continue | `{bindingId, member}` + `{turnId}` | — |
| `agentExecution.switchModel?` | same as C | backend | `{address, from, to, turnId}` | optional: absent on older AutoByteus |
| `agentExecution.continueTurn?` | same as D | backend | `{address, turnId}` | optional |
| `AgentChatConversation.continueTurn?` | panel → app | app's whole action | `{turnId, from, switchTo}` | — |
| `ApplicationTeamExecution.switchMemberRuntime` | a Team member | adds a real translation (member's run in the Team root) | `teamRunId, memberRunId` | — |

## Interface Boundary Check

| Interface | Singular? | Identity Explicit? | Selector Risk | Action |
| --- | --- | --- | --- | --- |
| All of the above | Yes | Yes (binding + member; turn as the page names it) | Low | — |

## Subsystem / Capability-Area Allocation

| Area | Owns | Spines | Decision |
| --- | --- | --- | --- |
| application-orchestration | sequence in the binding | DS-003, DS-004 | Extend |
| application-platform/execution | ports | DS-003, DS-004 | Extend |
| agent-execution, agent-collaboration, agent-team-execution | switch, claim | DS-003, DS-004 | Extend (small) |
| application-agent-communication | read | DS-001 | Extend |
| model-routing | options for one conversation (reading + pick) | DS-002 | Create New file |
| agent-presentation-contracts | shared rule | DS-002 | Extend |
| frontend SDK, SDK contracts | panel, client, types | all | Extend |
| Lead Radar | handler | DS-005 | Extend |

## Reusable Owned Structures Check

| Repeated Structure / Logic | Candidate Shared File | Owning Subsystem | Why Shared | Redundant Attributes Removed? | Overlapping Representations Removed? | Must Not Become |
| --- | --- | --- | --- | --- | --- | --- |
| "Which models can run now" (today `nodeReadingCatalog.ts:29`, needed by the server's options) | `autobyteus-agent-presentation-contracts/src/switchable-models.ts` | agent-presentation-contracts | One rule for the main picker and the app picker (REQ-003: the same list) | Yes | Yes | A third report type, or a home for picker labels |

The rule's shape (AR-003):

```ts
/** The part of a node's runtime reading the rule reads; both report types already satisfy it structurally. */
export type RuntimeModelsReading = Readonly<{
  agentRuntimes: readonly (
    | Readonly<{ runtime: string; models: readonly ReadingModel[] | string }>
    | Readonly<{ runtime: string; providers: readonly Readonly<{ provider: string; models: readonly ReadingModel[] | string }>[] }>
  )[];
}>;
type ReadingModel = Readonly<{ id: string; name: string; blocked?: unknown }>;

/** One model that can run now, neutral: each side maps it to its own row. */
export type SwitchableModel = Readonly<{ runtimeKind: string; providerName: string; llmModelIdentifier: string; name: string }>;

/** Not blocked, in a known pool (a pool given as text, "unknown: …", holds none); `exclude` (the failed launch) left out, or nothing left out when `null` (the header: the current model stays). */
export const switchableModels = (
  reading: RuntimeModelsReading,
  exclude: Readonly<{ runtimeKind: string; llmModelIdentifier: string }> | null,
): SwitchableModel[];
```

- **Owner of the reading shape:** `RuntimeModelsReading` in the shared package, the narrow input of this rule only. The server's report type (`available-agent-runtimes-report.ts:15-76`, the producer) and the web's (`autobyteus-web/types/availableAgentRuntimes.ts`, its GraphQL mirror) stay as they are. Both satisfy it structurally (`runtime`, `models` or `providers[].provider/models`, model `id`/`name`/`blocked`, the unknown pool as text). A type test in each package asserts that, so a change to either report that breaks the rule fails to compile.
- **Provider name:** `providerName` is the AutoByteus provider for a provider pool, else `agentRuntimeName(runtime)` (today's behaviour, `nodeReadingCatalog.ts:34`).
- **Mapping on each side:** the web maps `SwitchableModel` to its `ChatModelOption` with `toChatModelOption` (labels and `recommended` stay in the web). The server maps it to contract B's rows, adding `runtimeName` and `settings`.
- **Header case:** `exclude: null`. Blocked models are still left out, so a blocked current model is not offered (nothing is preselected then).

## Shared Structure Tightness Check

| Shared Structure | One Clear Meaning Per Field? | Redundant Attributes Removed? | Overlap Risk | Corrective Action |
| --- | --- | --- | --- | --- |
| `RuntimeModelsReading` | Yes: only the fields the rule reads | Yes | Low: a structural input, not a third report; the two reports remain the producers | Type tests in server and web |
| `SwitchableModel` | Yes | Yes (no labels, no settings) | Low | — |

## Final File Responsibility Mapping / Target Subsystem / Folder / File Mapping

| Path | Change | Responsibility |
| --- | --- | --- |
| `autobyteus-server-ts/src/application-orchestration/services/application-run-binding-continuation-service.ts` | Modify | `switchModel`, `continueTurn`; shared quiet-end step |
| `…/application-orchestration/services/application-orchestration-host-service.ts` | Modify | `switchConversationModel`, `continueConversationTurn`, `readSwitchOptions` (gate, app check, target authorization) |
| `…/application-platform/execution/application-execution-scope-contracts.ts`, `application-execution-scope.ts` | Modify | agent: `checkRuntimeSwitch`, `switchRuntimeInPlace`, `continueFailedTurn`; team: `switchMemberRuntime`, `continueMemberTurn` |
| `…/agent-execution/runtime/application-run-access.ts`, `process-run-supervisor.ts` | Modify | `agentRuntimeSwitch`, `turnContinuation` (over the process's claims); supervisor input gains `turnFailureClaims` |
| `…/compositions/build-studio-server.ts`, `…/standalone-application-host/start-standalone-application-host.ts` | Modify | pass the claims |
| `…/agent-collaboration/execution/services/failed-turn-continuation.ts` | Modify | `AgentNoticeTarget` split |
| `…/agent-collaboration/execution/domain/agent-runtime-switch-request.ts`, `…/standalone-agent-run-root/domain/standalone-agent-run-root.ts`, `…/agent-team-execution/services/team-member-runtime-switch.ts` | Modify | `notice: null` |
| `…/application-agent-communication/services/application-agent-conversation-service.ts`, `…-mapper.ts` | Modify | version 2 |
| `…/model-routing/services/conversation-switch-options.ts` | Add | options for one run: the reading, `switchableModels`, settings, the pick |
| `…/api/rest/application-page-agent-conversations.ts`, standalone host's registration | Modify | routes A (`version`), B, C, D |
| `…/application-engine/runtime/protocol.ts`, `…/services/application-engine-context-capability-handler.ts`, `…/worker/application-handler-context-factory.ts` | Modify | two operations |
| `autobyteus-application-sdk-contracts/src/index.ts`, `application-agent-communication.ts` | Modify | optional backend methods; v2 page types, options, outcomes |
| `autobyteus-application-frontend-sdk/src/application-agent-conversation-client.ts` | Modify | v2 read and validator; options; switch; continue |
| `autobyteus-application-frontend-sdk/src/agent-chat/*` | Modify | card, picker, header (Product Team's design), handler and default |
| `autobyteus-agent-presentation-contracts/src/switchable-models.ts` | Add | `RuntimeModelsReading`, `SwitchableModel`, `switchableModels(reading, exclude)` |
| `autobyteus-web/services/runContinuation/nodeReadingCatalog.ts` | Modify | import the rule; local body removed; `SwitchableModel` → `ChatModelOption` with `toChatModelOption`; a type test that its report satisfies `RuntimeModelsReading` |
| Lead Radar `src/frontend/search-chat.ts`, `src/backend/services/search-chat-service.ts`, a backend command, `package.json` | Modify | `continueChat`; SDK bump |
| Tests: unit for each owner; built-server e2e from the prototype (agent and Team); SDK component and old-server tests; the released Lead Radar 1.2.2 package on the new server (AC-008) | Add | — |

## Folder Boundary Check

Every file stays in its existing subsystem folder; one new file in `model-routing/services/` (beside the pick it composes, AR-001). Low risk.

## Legacy Removal Policy

- Obsolete paths: the web's local `switchableModels` body (moved). The SDK's "Try again" for a **failed turn** becomes Continue when the page is version 2. It stays for a refused send, and on an old server, where it is the only action (UC-011, UC-012). That is not a compatibility path inside one version: the SDK talks to separately released AutoByteus versions, an exception rule 9 names (application contracts).
- Compatibility wrappers kept: the version-1 read. It is the frozen contract of installed apps (rule 9's exception; REQ-008).

## Removal / Decommission Plan

| Item To Remove | Why | Replaced By |
| --- | --- | --- |
| Web `switchableModels` implementation | One owner | shared `switchableModels` |
| Prototype code | Throwaway | the implementation |

## Backward-Compatibility Rejection Log

| Candidate | Why Considered | Decision | Replacement |
| --- | --- | --- | --- |
| Add fields to the v1 page | Simplest | Rejected | v2 by request (I-03) |
| Raise contract 7 → 8 | Clean | Rejected | Additive within 7 (I-16) |
| A second app-only switch mechanism | Avoid touching the roots | Rejected | Reuse the lifecycle and roots (DEC-003) |

## Concrete Examples / Shape Guidance

| Topic | Good | Avoided | Why |
| --- | --- | --- | --- |
| Switch then continue | `switchModel` → reopen → follow → `continueTurn` | one `continueTurn(switchTo)` that reopens and posts before the app follows | The app's tools refuse results before it follows (I-12) |
| Ending the run | the binding's idle shutdown | the root's quiet stop on an app run | The binding would read "runtime terminated" (I-20) |

## Change / Refactor Sequence

1. Shared type split and `notice: null` (unit tests).
2. Server: scope ports, run access, continuation service, host service, capability, routes, read v2, switch options, shared rule (unit and built-server e2e from the prototype, agent and Team).
3. SDK contracts and frontend SDK (component tests against a server double; old-server double).
4. Web imports the shared rule.
5. Lead Radar (its own repository), against the new SDK.
6. Release order for the founder: AutoByteus (server) → SDK packages → Lead Radar → listing.
   - SDK version: `0.5.0` for the four packages (decided 2026-12-15). The change is additive and no contract version changes, so it is not breaking under RELEASE.md, but it adds API, so it is a minor version. The minimum AutoByteus version is the first `v*` release (a beta suffices) that carries this branch. Lead Radar is validated on local SDK builds; its `package.json` / lockfile move to `^0.5.0` in delivery, after the SDK is published (no path dependencies, no broken lockfile).

### Pending switch (SR-006, DI-1)

A header switch stays pending until the run is next activated (I-21, I-23), and the header path does not reopen the run. UC-013 lets the user switch again before the next message: to a third model, back to the first, or only Thinking. The app's switch therefore re-edits a pending switch exactly as the main product's run Settings does, with the existing rule and no new one:

- The guard: the app's switch acts when the run's current launch (the binding, which holds the new launch while a switch is pending; for a member, its `launchConfiguration`) equals `from`, pending or not. `from` still protects two devices: a device that shows the old launch gets `ALREADY_SWITCHED`.
- The write: `applyRuntimeSelection` (standalone, through `commitRunRuntimeSwitch`) and `applySelectionToConfiguredMember` (member) already keep the first `from` and the switch ID of a pending switch. The validation context is `selectionContextFor`, whose reference is the pending switch's `from`. So going back to the first launch is `same_session`: the pending switch is cleared, no marker is written, and the old session goes on (the Settings undo). A third model hands over from the first launch: one marker, "from Codex … to Claude …". A Thinking-only re-edit keeps the pending switch.
- The scope: one explicit option on the switch input (`InPlaceRuntimeSwitchInput` and the member's switch expectation), for example `pendingSwitch: "refuse" | "re_edit"`, default `"refuse"`. Only the application binding's switch passes `"re_edit"`. The main product's failed-turn card and Model Routing keep R-12 unchanged (refuse while pending). A person's re-edit drops an automatic cause, as a Settings save does (`withCause`).
- The card's switch passes the failure's launch as `from`. After a header switch that is no longer the current launch, so it gets `ALREADY_SWITCHED`, and the card's Continue continues on the new launch.

## Key Tradeoffs

- Two calls instead of one: they keep the app's work rules (Lead Radar). The cost is a window between switch and continue. It is covered by R-12, the open-failure check on the switch and the continue's claim.
- An agent binding is ended for a switch. The app sees an idle shutdown, which it already handles. A Team stays running.

## Risks

- `resetsAt`'s runtime reading is measured in the built-server e2e (page read time with and without an open usage-limit failure). If it is slow, the field is left `null` on the page and shown in the picker (DESIGN.md rule 3).

- `resetsAt` costs a runtime reading. Limited to the newest open usage-limit failure on the newest page. If it proves slow, drop it from the page and show it in the picker (no contract break: the field is nullable).
- 771 changes the pick service's shape: the switch-options service is its one caller here. Agreed with 771 (its SR-005): `ConversationSwitchOptions` takes `SwitchProposals.proposalFor`'s current proposal; app-owned runs only ever get proposals (no automatic switch); after a committed card switch with a `turnId`, the app binding calls `PersonSwitchRecorder.record`. Whichever ticket merges second adds the two calls. Since 771 SR-009 (AR-007) both take the conversation's root (`RunRootRef`): `proposalFor(root, agentRunId, turnId)` and `PersonSwitchRecorder.record({root, agentRunId, turnId, to})`. An app agent binding passes `{kind: "agent", runId: agentRunId}`; an app Team member passes its binding's Team root, `{kind: "agent_team", runId: binding.runtime.teamRunId}`, never `{kind: "agent"}`, with the member's run id (771 V24, SR-010). `proposalFor` answers `ASKING`, with the history pick as interim proposal, until the failure's time + 40 s; contract B returns the current proposal either way.
- The standalone host must compose the claims; missed, Continue would not be one per failure across Model Routing (771) and the user.

## Design Walk

| Walk | Result | What Failed And What Changed |
| --- | --- | --- |
| UC-002 through DS-003/DS-004 | Fixed | Prototype: turn id translation; checks before the end |
| UC-006 refusals | Pass | — |
| UC-008 Lead Radar | Pass | — |
| UC-009 Team | Pass (by code) | Notice-less member switch added |
| UC-010 / UC-011 | Pass | — |
| UC-013 / UC-014 | Fixed | Row timing and empty header corrected in the requirements (SR-003) |
| UC-008, an app with its own `send` and no `continueTurn` (MP-001) | Fixed (AR-002) | It no longer gets the default continue. `switchingOffered` is false, so the card is today's display with "Try again" and the header has no switch. With `continueTurn` added it gets switching through its own backend. SDK component tests: custom `send` without handler, custom `send` with handler, default `send`, old server |
| UC-013 on a Team conversation: the end state | Pass | The Team is restored if it had ended; the member is switched; the Team stays running and ends through the app's normal idle path. The agent binding is left TERMINATED. The built-server e2e asserts both end states |
| DS-002 dependencies | Fixed (AR-001) | The options service is in model-routing; no new module cycle |
| `switchableModels` shape | Fixed (AR-003) | Input, output, exclusion and owner stated |
| Overlap check settled | Pass | — |
| Every removal has a replacement | Pass | — |

## Guidance For Implementation

- Reproduction to start from: `prototype-844.patch`. Its test `application-agent-switch-prototype-844.e2e.test.ts` becomes the built-server e2e (rename, extend to Team and to `continuable`/`resetsAt`/`model`). Gate it as the repo's built-server e2e tests are gated (TESTING.md).
- Copy the main product's English strings exactly (`autobyteus-web/localization/messages/en/turnFailure.ts`).
- Lead Radar and Proofline repositories are public: no screenshots or private data there.
