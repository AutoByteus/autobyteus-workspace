# Investigation Notes — switch runtime and model from an app's chat (autobyteus-844)

## Investigation Meta

- Package identifier: `autobyteus-844-app-runtime-switch`
- Request / ticket: Project Task `autobyteus-844`, Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`
- Workspace root: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-844-app-runtime-switch`
- Repository mode: `Git`, three repositories:
  - AutoByteus workspace. Worktree above, branch `codex/autobyteus-844-app-runtime-switch`.
  - Lead Radar (`AutoByteus/autobyteus-lead-radar`). Read at `origin/main` `20900be` through `git show`. Its worktree is created at design time.
  - Proofline. Read only: it has no agent and does not use the chat panel (I-15).
- Resolved base: `origin/personal` `9d476b17ddaa53c3f2742e2cd65380ae2fbaa6c2` (2026-12-14). Lead Radar `origin/main` `20900be`.
- Finalization target: `origin/personal` (AutoByteus); `main` (Lead Radar).
- Bootstrap result: worktree created from the refreshed `origin/personal`. No blocker.
- Current solution revision ID: `SR-001`
- Authorities read: `references/requirements-engineering.md` (2026-12-14); `DESIGN.md` rule 9 (2026-12-14, for the compatibility question).
- Lessons applied: L14 (UI design goes to the Product Team), L19 (no app logic where the agent decides), L22 (ask the founder only what he must decide), L15 (I decide technical mechanisms), L21 (behaviour stated from code read, not memory).
- Investigation status: requirements-level investigation done. Architecture investigation continues after approval.

## Initial Request And Clarifications

- Original request, the founder, 2026-12-14, with three phone screenshots of Lead Radar: "I'm running the vertical app, does vertical app support runtime switch, create one ticket to software engineering agent team, if it supports that will be super cool".
- What he saw:
  - A follow-up question in Lead Radar's chat failed: "The agent couldn't finish. You've hit your usage limit … try again at Dec 19th, 2026 11:26 AM".
  - The only action offered was "Try again".
- What the Task wants:
  - The same switch as the main product, made part of the application framework (the SDK chat panel and its contract). Lead Radar first.
  - Design first, and show him before building.
  - Settle with him two things: whether the pick also becomes the app's setting for new searches, and what Model Routing does here.
- Constraints:
  - Coordinate the card's model pick with autobyteus-771.
  - Installed applications must keep working (autobyteus-816).
  - The app repositories are public, so the screenshots and anything private stay out of them.
  - No release, publication or listing change without his word.

## Answer To His Question (Today)

No. Today an application's chat cannot switch the runtime, and the platform refuses it on purpose:

- The app chat shows a failed turn with "Try again" only (I-01).
- The main product's Continue and Switch model are hidden for an app's run (I-04).
- On the server, an app-owned run can switch neither in Settings nor in place: it has no run root, and the roots are what switch (I-07, I-08).
- Model Routing never acts on an app's run (I-09).

## Source Log And Facts

| ID | Source | Finding |
| --- | --- | --- |
| I-01 | `autobyteus-application-frontend-sdk/src/agent-chat/agent-chat-model.ts` (`historyToItems`, `apply` `ERROR`) | A stored `TURN_FAILURE`, or a live `ERROR`, becomes an error item whose `retry` is the last user message's text. "Try again" sends that text again as a new message (`agent-chat.ts` `onRetry` → `sendText`). The default title is "The agent couldn't finish", with the node's message as the reason. |
| I-02 | `autobyteus-application-sdk-contracts/src/application-agent-communication.ts` | A `TURN_FAILURE` entry carries `entryId`, `turnId`, `at` and `message` only: no error kind, runtime, model or "continued" mark. The live event is `{type: "ERROR", message}`. |
| I-03 | `autobyteus-application-frontend-sdk/src/application-agent-conversation-client.ts`, `application-agent-event-validator.ts` `exact` | The SDK in an installed app checks a page and its entries field by field (`exact`: the same number of keys). An added field makes the whole page invalid: "This AutoByteus has no conversation service, or it could not be reached". **So the existing page and entry shapes cannot grow without breaking the chat of every installed app (Lead Radar 1.2.2, SDK 0.4.2).** |
| I-04 | `autobyteus-web/stores/activeContextStore.ts:237-242` `canContinueFailedTurn` | The main product hides Continue and Switch on an application's run (`applicationOwnerOfRun`). |
| I-05 | `tickets/done/turn-failure-error-and-continue/requirements-doc.md` (autobyteus-83), Rejected scenarios | "An application-owned run's failure: Unclear: the user cannot message these runs (read-only); the application's stream already gets `{type: ERROR, message}`". So apps were left out on purpose, before apps had a chat panel (autobyteus-789 came later). |
| I-06 | `autobyteus-web/localization/messages/en/turnFailure.ts`; `TurnFailureSegment.vue`; `TurnFailureSwitchPicker.vue` | The main product's wording and behaviour: title "`<Runtime>` usage limit reached" / "An Error Occurred"; "Resets at `<time>`"; guidance; "Continue" / "Switch model"; the picker ("Looking for models that can run now…", "Suggested", "No other model can run now; continue after the reset.", "Cancel", "Switch and continue"); the refusal lines; the "Continued after an error" notice row. The picker lists only the models that can run now (the failed one excluded), preselects the suggestion, and shows the model setting (Thinking): `RunSettingsCard` `['model','thinking']` on desktop, `MobileRuntimeModelRows` on the phone. |
| I-07 | `autobyteus-server-ts/src/agent-collaboration/execution/services/failed-turn-continuation.ts`; `services/agent-streaming/continue-turn-command.ts`; `compositions/failed-turn-continuation-composition.ts`; `compositions/live-agent-root-of.ts` | The main product's one mechanism: `FailedTurnContinuation.continueTurn({target, turnId, switchTo})`. It claims the failure (one continue per failure), then either posts the continue notice or calls the root's `switchAgentRuntime`: a quiet stop, the commit with the hand-over, then the notice. Outcomes: `accepted` / `already_continued` / `not_continuable` / `already_switched` / `switch_refused` / `not_accepted` / `switched_not_continued`. The `AgentInputTarget` it acts on is built only from a **standalone run root** or a **Team root** (`agentInputTargetOf`). |
| I-08 | `standalone-agent-run-root/services/standalone-agent-run-root-manager.ts:140,161`; `agent-execution/services/standalone-agent-run-eligibility.ts` | Only collaboration-eligible runs get a root: an application-owned (or system-owned) run gets none (`resolveRoot` → null). `canSwitchRuntime` (the Settings rule) excludes app-owned runs. The in-place switch itself (`StandaloneInPlaceRuntimeSwitch`, `lifecycleService.switchRuntimeInPlace`) "does not read `canSwitchRuntime`", and the process's lifecycle has the switch ports (`runtimeSwitching`, in both the Studio server and the standalone application host). So the switch primitive exists for every run; what an app-owned run lacks is the root that sequences it. |
| I-09 | `model-routing/domain/model-routing-types.ts:105`; `LiveAgentRoots` | Model Routing finds runs through their roots, and app runs have none. So today Model Routing never switches an app's run, with or without the setting. |
| I-10 | `application-platform/execution/application-execution-scope-contracts.ts:62-104`; `application-execution-scope.ts` | `ApplicationAgentExecution` / `ApplicationTeamExecution` (the app backend's platform port): create, post input, terminate, restore, idle shutdown, interrupt, observe. Nothing switches or continues. App agent runs are plain `AgentRun`s through `AgentRunService`; app team runs go through `TeamRunService`. |
| I-11 | `api/rest/application-page-agent-conversations.ts`; `application-agent-communication/services/application-agent-conversation-service.ts`, `…-mapper.ts` | The page's conversation routes are `GET …/agent-conversations/:bindingId?member=&before=`, `POST …/reopen` and `POST …/interrupt`. They are behind the page token and used by Studio, the phone and the standalone host. The read maps the stored replay; its `turn_failure` event has `turnId`, `code`, `message`, `errorKind` (`usage_limit` or null), `runtimeKind`, `llmModelIdentifier` and `ts` (`run-history/projection/historical-replay-event-types.ts:106-117`). The mapper exposes only `message`. |
| I-12 | Lead Radar `origin/main` `src/frontend/search-chat.ts`; `src/backend/services/search-chat-service.ts`; `search-lifecycle-service.ts`; `tool-call.ts` `canWork` | Lead Radar sends through its own backend (`send` → command `sendChatMessage`), so its work rules hold: in the search's queue it opens chat work, reopens a terminated binding, follows the run, then calls `sendInput`. At each turn end it shuts the run down if idle and ends the work. So **after the failed turn the binding is TERMINATED**: a continue must reopen it, as a message does. Its tools accept results while the search runs or chat work is open (`canWork`). |
| I-13 | Lead Radar `src/frontend/lead-radar-renderer.ts:94` (worktree 789) | "New searches use: …" summarises the app's Configure settings (runtime and model among them). It applies to new searches only. |
| I-14 | `autobyteus-application-sdk-contracts/src/execution-resources.ts`; `autobyteus-application-backend-sdk/src/launch-profile.ts` | The app already receives its launch's `runtimeKind` / `llmModelIdentifier` / `llmConfig` (the effective launch configuration). So the runtime and model names are not new to an app. |
| I-15 | Proofline `origin/main` `application.json` | Proofline has `executionResourceSlots: []` and no agent chat: it calls its own model with its own key. Only Lead Radar uses the SDK chat panel today. |
| I-16 | `autobyteus-server-ts/src/application-bundles/utils/application-manifest.ts:228-235` | The server accepts exactly one `ui.frontendSdkContractVersion` ("7"). Raising it would refuse every installed app built on 7. So the change must be additive within contract 7 (I-03). |
| I-17 | autobyteus-771 draft (`/Users/normy/autobyteus_org/autobyteus-worktrees/router-pick-at-usage-limit/tickets/in-progress/router-pick-at-usage-limit/`, other team's Solution Designer run `solution_designer_ab383b2a28394f6ba52dde1f7083f5bd`) | DEC-001, decided by the founder on 2026-12-14: no automatic switch at a usage limit. With Model Routing on, the router proposes the runtime, model and settings, the proposal is preselected on the card, and the person's tap switches. Its draft contract replaces `fallbackLaunchSuggestion` with `switchProposal(agentRunId, turnId)` (`asking`/`ready`/`none`, `proposal`, `proposedBy`, `reason`) and records the person's switch. Not merged. |
| I-18 | `DESIGN.md` rule 9 and its exceptions | Running software is a clean cut, except frozen contracts. The application package format is a clean cut, but application releases are separate (the listing contract exception). The SDK packages are published separately. |
| I-19 | Message from 771's Solution Designer (2026-12-14) | 771's pick service (`SwitchProposals.proposalFor(agentRunId, turnId)`) answers for any run, an app-owned run included; a second caller (this ticket's route) may use it; the GraphQL query is only its facade. With Model Routing on it returns the stored router proposal, otherwise the history pick. 771 plans to extend its usage-limit listener to app-owned runs keyed by `agentRunId`, pending the founder; if he declines they tell this ticket, which records the gap. 771's modes are still being discussed (possibly an optional "Switch automatically"). Not merged: today the pick is `FallbackChooser.fallbackLaunch` (`model-routing/services/fallback-chooser.ts:140`, behind GraphQL `fallbackLaunchSuggestion`). |
| I-20 | `application-agent-streaming/services/application-agent-stream-runtime-source.ts`; `application-orchestration/services/application-run-binding-continuation-service.ts`; SDK contracts `index.ts:246-263` | An app's subscription to an **agent** binding attaches to the live `AgentRun` instance (`getActiveRun`, else `RUNTIME_NOT_ACTIVE`); when the binding ends the stream closes (`BINDING_ENDED`) and the contract says "subscribe again after reopening, before sending input". A **team** binding's subscription attaches to the team run, which keeps running when one member stops. Idle shutdown and reopen run in the binding's operation queue (`ApplicationBindingOperationQueue`); idle shutdown detaches the observer before the run ends so the end is reported as `idle_shutdown`, not `runtime_terminated`. So an agent run's quiet stop for a switch must go through the binding's idle shutdown, or the binding reads as ended by the runtime. |
| I-21 | `agent-execution/services/standalone-in-place-runtime-switch.ts`; `run-history/services/agent-run-history-catalog-service.ts:128,224`; `agent-execution/services/agent-run-provisioning-service.ts:136` | The in-place switch commits only on a stopped run (`its agent is still running` otherwise), checks R-12 (still on `from`, no pending switch), the run's standing, and validates the pick as a fresh selection. App-owned agent runs have their own history row (`recordPreparedRun`), so `standingOf` and `commitRunRuntimeSwitch` work for them. |
| I-22 | `agent-team-execution/services/team-member-runtime-switch.ts`; `compositions/live-agent-root-of.ts` `agentInputTargetOf`; `compositions/failed-turn-continuation-composition.ts` `teamInputTarget` | A Team member switches while the Team runs: the member's quiet stop, the commit of only that member, then the notice post. The notice is always posted (no notice-less switch today). `composeFailedTurnContinuation` already offers `teamInputTarget(root, agentRunId)` for any `RootTeamRun`; app team runs are `RootTeamRun`s (`TeamRunService.resolveActiveTeamRun`). |
| I-23 | `agent-execution/domain/runtime-switch.ts:43-60`; `agent-memory/services/runtime-switch-recorder.ts`; `run-history/projection/transformers/raw-trace-to-historical-replay-events.ts:250-265` | The switch's row ("Model changed from X to Y." / "Agent runtime changed from … to ….") is written into the run's traces when the switched run is next activated (the hand-over), not at the commit. It replays as `system_task_notification` with its own turn group. The app mapper drops it today (`default: return null`), as it drops the continue notice (a user message with a sender id). |
| I-24 | `autobyteus-server-ts/src/application-engine/worker/application-handler-context-factory.ts:106`; `runtime/protocol.ts:117`; frontend SDK `application-agent-conversation-client.ts` | The app backend's `context.agentExecution` object is built by the **server** (worker context factory → capability protocol), so a method the server does not have is simply absent there. The page client (`agentCommunication`) is built by the **SDK** inside the app bundle and calls the page routes; an old server answers a new route with 404. |
| I-25 | Message from 771's Solution Designer (2026-12-15); 771 `design-spec.md` (SR-004, in architecture review) DS-A, DS-B, V14, G-10 | 771 now covers application-owned runs: the usage-limit detector publishes for them and a proposal is stored; `SwitchProposals.proposalFor(agentRunId, turnId)` returns the stored proposal, `asking` (with the history pick as interim proposal) for up to 40 s, or the computed history pick. It replaces `fallbackLaunchSuggestion` as a clean cut. With auto-approve on, DS-A switches through `RunRuntimeSwitcher` (a root switch), which app agent runs do not have (I-08), and which would stop the run under the app's binding (I-20). 771 asks that the card's tap go through `FailedTurnContinuation` with `switchTo` so it writes the switch record (`chosenBy: person`, `proposedBy`, `accepted`). The app's switch cannot be that one call (I-12, I-20, design "Why two calls"). |

## Use Cases Today (Product Level)

| UC | Today | Evidence |
| --- | --- | --- |
| A chat turn of an app fails on a usage limit | Error box, "Try again" resends the same text to the same runtime; stuck until the reset | I-01, screenshots |
| The first search of Lead Radar fails on a usage limit | The search shows failed; its chat shows the same error box | I-12 |
| Model Routing on, app run hits the limit | Nothing happens (no root) | I-09 |
| Main product run hits the limit | Card, Continue, Switch model (one flow) | I-06, I-07 |

## Constraints For Architecture (Facts)

- The existing page, entries and event shapes cannot change (I-03, I-16). New information reaches a new SDK through a new route or a new field the old SDK never reads.
- The continue must go through the app when the app sends through its own backend (Lead Radar, I-12). The SDK's default path is used when the app has no handler.
- The switch for an app-owned run has no root to sequence it (I-08). The design must give it one sequencer without a second switching mechanism.

## Open Technical Questions (For Design)

- App team-run switching: answered by I-22. A member switches through `RootTeamRun.switchAgentRuntime` while the Team runs; the notice-less variant (header switch) is new.
- The hand-over for an app-owned run: supported by the code (I-08, I-21; the preface is combined inside `AgentRun`); proved by the design prototype (design-spec, Prototype).
- 771's listener for app-owned runs: I-19 (pending the founder, on 771's side).

## Supplement Inventory

| Path | Purpose | Status |
| --- | --- | --- |
| Task context screenshots (`…/tasks/project_task_2b6acbab…/context/*.jpg`) | The founder's report | External; **never copied into a public repository** |
| `product-design-request.md` | The Product Team's brief (card, picker, header; phone and desktop) | Sent 2026-12-14; result approved (SR-005) |
| Product Team final design (external: `/Users/normy/autobyteus_org/lead-radar-design/tickets/done/app-chat-runtime-switch-844/ui-ux-spec.md`, `visual-references/`) | Normative UI for the panel's visible part: strings, states, layout, phone sizes, VIS-001..VIS-023 | Approved by the Solution Designer 2026-12-14 (SR-005); design revision `9132df7` |
| `prototype-844.patch` | The data-contract prototype (rule 13): throwaway server code and its built-server test | Ran 5/5 on 2026-12-14; removed from the branch; reproduction for the implementation |
