# Design Spec — autobyteus-888: changing a runtime's account works in every conversation

## Solution And Approval Basis

- Solution revision `SR-005` (SR-004 corrected for ARCH-REV-001: AR-001 to AR-004). Requirements baseline SR-003, approved by the founder. Design status: `Ready`. User approval of the design: `Not required`.
- Investigation: `investigation-notes.md` (E-1 to E-29). Authorities read 2026-12-21: `references/design-principles.md`, `ticket-scope.md`, `finding-the-cause.md`, project `DESIGN.md`. Conflicts: none.
- Paths are in `autobyteus-server-ts/src/` unless they start with `autobyteus-web/`.

## Current-State Read

- The handover exists. When a runtime says that a saved session does not exist, its backend throws `SavedRuntimeSessionMissingError`; the run's owner then releases the failed start and goes on in a new session behind a marker line, with the notice from the work journal (autobyteus-599, on the steps of the runtime switch, 316). Standalone and application runs: `renewLostSession`. Team, Org and delegated members: `beginMemberSessionRenewal`.
- Codex's refusal does not reach it: `isUnresumableCodexThread` compares the start of the text, and the real text has a prefix (E-8, P-1).
- Grok never refuses, because it never uses the key while it is signed in (E-22).
- The account is read from the setting whenever a session or process opens (E-6). An open one keeps the old account for as long as it lives, and nothing ends it. Claude can open its next process inside one live run on the other account.

## Task Size And Architectural Risk

- `Medium`: no new subsystem, about 20 server files and the page. `High`: both owners of a run's start change, and a mistake bills the user silently.
- Escalation trigger: a way to a ready agent that is not in "Every Way To A Ready Agent"; or anything that needs to be stored.

## Intended Change

1. **One account per started agent.** The run manager reads the choice once at each start and puts it into the run's configuration. The four backends use that value and no longer read the setting.
2. **The next message changes it.** A running agent is handed out directly only while it is on the chosen account. Otherwise the request goes to the owner of the start, which retires the agent if it is idle and starts it again, as it does for a stopped one. A busy agent is handed out as it is.
   - An application follows its agent across this replacement (AR-002).
3. **The runtime decides between continuing and handing over.** Claude and Antigravity open the saved session. Codex refuses and Grok does not find it: both become `SavedRuntimeSessionMissingError`, and the existing handover runs.
4. **Grok on a key** runs with its own `GROK_HOME`.
5. **The page** asks first and re-reads the row.

## Change Scope

- In scope: UC-001 to UC-007.
- Left alone: the handover (steps, stored records, marker text, notice); `RunKeys` and the relay's request path; the saved-model check and the model lists, which read the current choice and are now right for a run, because the run starts on that choice (UC-008); Codex's shared app-server; memory and history formats.
- The meaning of an application's idle shutdown, reopen and binding states; `RUN_TERMINATED` still means that the run ended.
- Follow-ups: none. FU-001 is withdrawn: the picker now lists the models of the account the conversation will use.

## Data Contract And Persisted Data

No data is added or changed, and nothing is migrated. The setting keeps its name and values. The handover writes its existing marker and archive segment. `<app data>/runtime-homes/grok-build-api-key/` is Grok's own folder (sessions, caches); AutoByteus creates it and never reads or writes inside. Grok gets a run's pass through its environment, so no key is in it.

Existing conversations need nothing: whichever account they are on, their next start follows the choice.

**One exception, on Grok (AR-003):** a computer where Grok has no sign-in already works on the key today, with its sessions in `~/.grok`. After the update these conversations hand over once at their next message, although nobody changed the account. Nothing is lost; the release text says it.

## Use Cases And Production Paths

| UC ID | Path After The Change | Spines |
| --- | --- | --- |
| UC-001, 007 | Account cell -> `AgentRuntimeAccountChange` -> confirm -> `updateServerSetting` -> `readAgentRuntimeAccount` -> row | DS-003 |
| UC-002 | Owner -> `AgentRunManager.beginActivation` (reads the choice) -> backend -> `prepareRunProviderRelay(…, auth)` | DS-001 |
| UC-003 | The same with the saved session; refused or not found -> handover -> new session | DS-001, 002 |
| UC-004, 006 | The live agent is not on the chosen account -> owner -> `retireIfAccountChanged` -> `retired` -> as UC-003 | DS-001 |
| UC-006, application's agent | The same; the application's observer and stream move to the new agent | DS-001, 004 |
| UC-005 | The same -> `busy` -> the message joins the running agent | DS-001 |
| UC-008 | Owner -> saved-model check (current choice) -> refusal | – |
| UC-009, 010 | `runtimeAuth` is `null` or unchanged: nothing is retired | DS-001 |

## Data-Flow Spines

- **DS-001, primary, UC-002 to 006.** `Message -> root's gate, or the application's scope -> agent handle / AgentRunService -> lifecycle (standalone, application) or member handle -> retireIfAccountChanged (only for a live agent on another account) -> beginActivation -> backend -> relay or sign-in -> provider`
- **DS-002, return, UC-003.** `Codex: resume refused / Grok: FS_NOT_FOUND -> SavedRuntimeSessionMissingError -> renewLostSession | beginMemberSessionRenewal -> beginActivation(new) -> marker line -> message with the handover notice`
- **DS-004, return, UC-006 of an application, attached to DS-001 at the manager.** `agent retired -> AgentRunReplacements (followers let go, waiting) -> new agent published -> followers attached -> message posted -> answer -> application's stream and binding`
- **DS-003, primary, UC-001 and 007.** `Account cell -> question -> setting saved -> this runtime's account read again -> row`

DS-001 in words: the owner is inside its lane (`withTransition`, or `ensureReady`'s single attempt), so two messages cannot retire or start the agent twice. A quiet stop is the one of the idle shutdown (autobyteus-461): it is refused while a turn, queued input, an interrupt or a background task is open, and it does not mark the run as terminated.

## Every Way To A Ready Agent (AR-001)

`StandaloneAgentRunLifecycleService.getReadyRun(runId)` is the one question "is there a live agent that may take work now": the live run if `manager.isOnChosenAccount(run)`, else `null`. It is synchronous and changes nothing. `null` leads to the start in the lane, where the agent is retired or, if busy, handed out as it is.

| Caller | Today | After |
| --- | --- | --- |
| `StandaloneRunAgentHandle.ensureReady` (user, other runs, work packets, delegated runs) | `getActiveRun` returns first | `backend.getReadyRun`; else its one activation attempt, as for a stopped agent |
| `resolveCommandReadyAgentRun` (Model Router's own run, helpers) | The same | `getReadyRun`; else `activateRunAgent` |
| `AgentRunService.resolveAgentRun` (application input, an application's Continue) | The same | `getReadyRun`; else `restoreAgentRun` |
| `AgentRunService.observeAgentRunLifecycle` | Through `resolveAgentRun` | `getAgentRun` first, `resolveAgentRun` only when none is live: watching a run never replaces its agent |
| `acceptPeerRunMessage` (a peer's message to a running agent, never woken) | Checks "active", then posts | Checks "active", then `whenReady`, as the linked messages do. It still refuses a stopped agent |
| `ConfiguredAgentExecutionHandle.ensureReady` (every member path) | `agentRun.isActive()` returns first | The same question to the manager; else its one readiness attempt |
| `GlobalAgentRunMessageRouter`'s direct post (from an agent without a collaboration run, that is an application's, to a running agent) | Posts to the live agent | Unchanged: the router owns no start. The agent answers that one message on its account and changes at the next one from anywhere else (DEC-006) |
| Reads (`getActiveRun`, `activeAgentRun`: status, streams, interrupt, files) | – | Unchanged: they give no work to the agent |

`ensureAgentReady` without a message (restore, restart) may replace an idle agent too. That costs no provider call.

## Following An Application's Agent (AR-002)

An application's observer (`observeAgentRunLifecycle`) and its event stream (`ApplicationAgentStreamRuntimeSource.attach`) hold the agent object. Both now follow the run through `AgentRunReplacements`, owned by the manager. Order at a replacement, all inside the lifecycle's lane:

1. The quiet stop is prepared: the agent is idle and takes no more input.
2. `begin(run)`: the followers let go of the old agent and wait. They report nothing: the old agent's end is not the run's end.
3. The old agent stops; the new one starts, with a handover where needed.
4. Published -> `published(run)`: the followers are attached to the new agent, in the same call, before the message is posted. The binding stays `ATTACHED`, and the answer reaches the stream.
5. If the stop or the start fails: `failed(runId)`. Now the run has ended for the application: the observer reports `TERMINATED` as today, and the application's reopen shows the reason (`RUN_NOT_RESTORED`).

Rejected: ending the binding as idle and reopening it. The application would have to follow again, and a message in between would be refused. Rejected: applications change only when they next start: an open one could go on billing the key, which is this ticket's incident.

Standalone and delegated runs already follow a new agent (`onAgentReady`), and Team bindings follow the Team root.

## Ownership Map

```text
AgentRunManager (agent-execution/services/agent-run-manager.ts; modified)
- Owns: the account of a started agent. beginActivation reads it and gives the backend config.withRuntimeAuth(auth)
- New: isOnChosenAccount(run): run.config.runtimeAuth equals the choice now, or there is no choice
- New: retireIfAccountChanged(run): "current" | "busy" | "retired"
    current: isOnChosenAccount
    otherwise tryPrepareAgentRunTerminationIfQuiescent(run); null -> "busy"; finished -> "retired"
    a stop that is not accepted throws, as today's release failures do: the message can be sent again, nothing starts beside it
- Does not own: whether a session can continue (the backend), the handover (the owners)

currentRuntimeAuth(runtimeKind) (credential-proxy/provider-relays/runtime-auth-setting.ts; new function)
- The choice now, or null: no choice for this runtime, or a relayed node

AgentRunReplacements (agent-execution/runtime/agent-run-replacements.ts; new)
- Owns: who follows a run across the replacement of its agent. follow(run, { attach(run): release, ended() }) -> stop
- Used by: the manager (begin, published), the lifecycle (failed), the application's observer and stream
- Does not own: when an agent is replaced; what an end means for an application

StandaloneAgentRunLifecycleService (modified)
- Owns getReadyRun and, in its lane (resolveInsideTransition), the replacement: retireIfAccountChanged; "retired" goes on to the
  start it already has; a start that fails after "retired" is told to AgentRunReplacements

ConfiguredAgentExecutionHandle (modified)
- The same for a member, inside its readiness attempt

ProviderRelayAccess (credential-proxy/provider-relays/provider-relay-access.ts; modified)
- One rule route(runtimeKind, auth). routeFor (page, node) uses the setting; routeForRun and prepareForRun use the given account.
  It stays the only owner of what an account means.

grokBuildLaunchProfile (runtime-management/grok/grok-build-launch-profile.ts; modified)
- On this node's own key: also GROK_HOME = the folder above, for runs and for the model list
```

## Interface Boundary Mapping

| Interface | Notes |
| --- | --- |
| `AgentRunConfig.runtimeAuth: RuntimeAuthChoice \| null`, `withRuntimeAuth(auth)` | Set only by the manager. A backend whose runtime has a choice on a node that is not relayed, but gets `null`, throws: a programming error never picks an account |
| `prepareRunProviderRelay(access, kind, run, auth)` | `api-key` without an access: `PROVIDER_RELAY_UNAVAILABLE` |
| `AgentRunManager.retireIfAccountChanged(run)` | Called only inside the owner's lane |
| `StandaloneAgentRunLifecycleService.getReadyRun(runId): AgentRun \| null` | The only shortcut to a live standalone or application agent for work |
| `AgentRunReplacements.follow(run, follower)` | By run ID across agents; `ended` at most once, never for a replacement |
| GraphQL `readAgentRuntimeAccount(runtimeKind): Boolean` | Sets the row to "checking" and reads that account once; the latest read of a row wins |

## Existing Capability Reuse

| Need | Found | Decision |
| --- | --- | --- |
| Handover | Session renewal, 599 | Reused unchanged |
| End an idle agent without marking it stopped | `tryPrepareAgentRunTerminationIfQuiescent` (idle shutdown, in-place switch) | Reused |
| Know that a session belongs to the other account | The runtimes' own answers (P-1, E-24, E-26) | Reused; storing the account (SR-002) is not needed |
| React to the saved setting | – | Not needed: asking at the next message needs no watcher, and an idle agent makes no calls |

## Ownership Overlap Check

| Item | Owners | Verdict |
| --- | --- | --- |
| "Which account does this agent use" | `runtimeAuthChoice` in `routeFor`, `prepareForRun`, `prepareRunProviderRelay` | One owner after the change: the manager, once per start. Two reads could differ within one start |
| "Can the session continue" | Codex thread manager, Grok's session profile | Separate: each runtime's own answer |
| "Is the agent idle" | The run's termination | One owner; the manager only asks |

## Dependency Rules

Backends do not read the setting. The owners do not compare accounts. The manager does not know which runtime can continue. No new process-wide binding.

## Target File Mapping

| Path | Change |
| --- | --- |
| `agent-execution/services/agent-run-manager.ts` | Read the choice at a start; `retireIfAccountChanged` |
| `agent-execution/domain/agent-run-config.ts` | `runtimeAuth`, `withRuntimeAuth` |
| `agent-execution/runtime/agent-run-replacements.ts` | Add |
| `agent-execution/services/standalone-agent-run-lifecycle-service.ts` | `getReadyRun`; the replacement in `resolveInsideTransition`; `resolveCommandReadyAgentRun` |
| `standalone-agent-run-root/domain/standalone-run-agent-handle.ts`, `standalone-agent-run-root/services/standalone-agent-run-root-manager.ts` | `ensureReady` asks `getReadyRun`; the backend type and its wiring |
| `standalone-agent-run-root/services/standalone-root-message-delivery.ts` | `acceptPeerRunMessage` makes a running agent ready |
| `agent-execution/services/agent-run-service.ts` | `resolveAgentRun`; `observeAgentRunLifecycle` follows the run |
| `application-agent-streaming/services/application-agent-stream-runtime-source.ts` | The agent stream follows the run |
| `docs/modules/application_orchestration.md` | An account change does not end a binding |
| `agent-collaboration/execution/backends/configured-agent-execution-handle.ts` | The same in `ensureReady`, as part of the readiness attempt |
| `credential-proxy/provider-relays/{runtime-auth-setting,provider-relay-access}.ts`, `agent-execution/backends/shared/run-provider-relay.ts` | `currentRuntimeAuth`; one rule with a given account; the setting's description: "Applies from each conversation's next message." |
| `agent-execution/backends/claude/session/claude-session-query-options.ts`, `backends/codex/backend/codex-thread-bootstrapper.ts`, `backends/antigravity/backend/agy-agent-run-backend-factory.ts`, `backends/acp/session/acp-session-launcher.ts` | Pass `config.runtimeAuth` |
| `agent-execution/backends/codex/thread/codex-unresumable-thread.ts` | `includes` instead of `startsWith`; the comment names the recorded answers |
| `runtime-management/grok/grok-build-launch-profile.ts` | `GROK_HOME` on this node's own key: `relay && relayedNodeSettings() === null` (the grant itself does not say whose key it is) |
| `runtime-management/agent-runtimes/agent-runtime-status-service.ts`, `api/graphql/types/agent-runtimes.ts` | `readAccount` |
| `autobyteus-web/components/settings/agent-runtimes/{AgentRuntimeRow,AgentRuntimeAccountChange,AgentRuntimesManager}.vue`, `autobyteus-web/composables/settings/useAgentRuntimes.ts` and its GraphQL document, `autobyteus-web/localization/messages/{en,zh-CN}/agentRuntimesSettings.ts` | The page, from the reference (only what the 888 spec describes; the files also hold unshipped parts of 498) |
| `docs/modules/{agent_runtimes,credential_proxy,codex_integration,agent_execution}.md` | The rule, Grok's folder, the refusal |

`standalone-agent-run-lifecycle-service`, `configured-agent-execution-handle` and `agent-runtime-status-service` already have more than 500 lines and must not grow: make room in the touched lines or move a whole responsibility out.

## Removal Plan

The two-part control with `chooseAuth`, `savingAuth`, `authFailed` and its texts; the setting read inside a run's route; the shortened refusal text in `codex-thread-manager.test.ts:472`. No compatibility path is kept.

## Change Sequence

1. Failing tests: Codex's recorded answers (AC-009), Grok's ignored key (AC-005), an open, ordinary standalone conversation that stays on the old account (AC-003, AC-004); an application's binding and answer across a change (AC-013).
2. Codex's refusal; Grok's folder.
3. The account in the configuration; the backends; the relay's rule.
4. `getReadyRun`, `retireIfAccountChanged` and `AgentRunReplacements`, with their callers.
5. The page and `readAccount`. 6. Docs.

## Key Tradeoffs And Risks

- **Grok's user settings** (`~/.grok/config.toml`, its MCP servers and hooks) do not apply on a key. AutoByteus gives its agents their tools and skills itself. Documented, not copied: copying would carry the sign-in's settings along.
- **Grok may start its helper process (`agent-host`) per folder.** The implementation checks that none is left when the run ends.
- **After a handover** the agent works from the journal and may reread files. This is the founder's accepted cost.
- **Claude and Antigravity** depend on the provider accepting a history made on the other account. Seen live for Claude; for Antigravity only up to Google's door (E-20). If Google refuses, the user sees its error and can change back.
- **An agent with a background task that never ends** stays on its account until the task ends or the user stops the agent.

## Design Walk

| Walk | Result | What Changed |
| --- | --- | --- |
| Codex stopped, both directions | Pass | – |
| Codex open, others open in the same process | Pass: the resume unsubscribes first (F-43 of 779), then refuses or names the other provider | – |
| Change there and back, idle agent never messaged | Pass: `current` | – |
| Change during a start | Fixed | One read per start instead of two |
| Claude opens a new process inside a live agent after a change | Fixed | The account is in the configuration; before, one agent could mix accounts unseen |
| Two messages at once on an idle agent | Pass: one lane, one attempt | – |
| Open ordinary standalone conversation | Fixed (AR-001) | The handle's own shortcut asks `getReadyRun` |
| Open application agent: change, message, answer | Fixed (AR-002) | The followers move to the new agent; the binding stays `ATTACHED` |
| Open application agent: change to a key that is not usable, message | Fixed | `failed` -> `TERMINATED`; the reopen shows the reason |
| The application stops its run while its agent is replaced | Pass: the binding's detach stops the follower; the stop waits for the lane | – |
| Relayed node with Grok | Fixed | An explicit condition; its folder stays |
| Pending tool approval, queued input, background task | Pass: `busy` | – |
| Usage limit reached, user changes to the key, presses Continue | Pass: a failed turn leaves the agent idle; Continue is a message | – |
| Handover, then back before anything else | Pass: Grok and Codex hand over again; the key of each handover is the lost session's ID | – |
| No usable key after the quiet stop | Pass: refused with the reason; changing back continues the old session | – |
| Team member, delegated agent | Pass: the member handle; the standalone handle | – |

## Guidance For Implementation

- Probes to start from: P-1 (Codex), P-3 and P-4 (Claude, Antigravity, Grok) in `probes/`. For the providers use local stand-ins; Grok also with the test key.
- No live data, settings or runs of this machine; the founder's app is not to be stopped or restarted.
