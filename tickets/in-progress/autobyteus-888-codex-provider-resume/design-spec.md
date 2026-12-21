# Design Spec — autobyteus-888: changing a runtime's account works in every conversation

## Solution And Approval Basis

- Solution revision `SR-004`. Requirements baseline SR-003, approved by the founder. Design status: `Ready`. User approval of the design: `Not required`.
- Investigation: `investigation-notes.md` (E-1 to E-29). Authorities read 2026-12-21: `references/design-principles.md`, `ticket-scope.md`, `finding-the-cause.md`, project `DESIGN.md`. Conflicts: none.
- Paths are in `autobyteus-server-ts/src/` unless they start with `autobyteus-web/`.

## Current-State Read

- The handover exists. When a runtime says that a saved session does not exist, its backend throws `SavedRuntimeSessionMissingError`; the run's owner then releases the failed start and goes on in a new session behind a marker line, with the notice from the work journal (autobyteus-599, on the steps of the runtime switch, 316). Standalone and application runs: `renewLostSession`. Team, Org and delegated members: `beginMemberSessionRenewal`.
- Codex's refusal does not reach it: `isUnresumableCodexThread` compares the start of the text, and the real text has a prefix (E-8, P-1).
- Grok never refuses, because it never uses the key while it is signed in (E-22).
- The account is read from the setting whenever a session or process opens (E-6). An open one keeps the old account for as long as it lives, and nothing ends it. Claude can open its next process inside one live run on the other account.

## Task Size And Architectural Risk

- `Medium`: no new subsystem, about 15 server files and the page. `High`: both owners of a run's start change, and a mistake bills the user silently.
- Escalation trigger: a way to a ready agent that does not pass one of the two owners below; or anything that needs to be stored.

## Intended Change

1. **One account per started agent.** The run manager reads the choice once at each start and puts it into the run's configuration. The four backends use that value and no longer read the setting.
2. **The next message changes it.** Before an owner hands out an agent that is already running, it asks the manager to retire it if its account is no longer the chosen one and it is idle. Then the owner starts it again, as it does for a stopped one.
3. **The runtime decides between continuing and handing over.** Claude and Antigravity open the saved session. Codex refuses and Grok does not find it: both become `SavedRuntimeSessionMissingError`, and the existing handover runs.
4. **Grok on a key** runs with its own `GROK_HOME`.
5. **The page** asks first and re-reads the row.

## Change Scope

- In scope: UC-001 to UC-007.
- Left alone: the handover (steps, stored records, marker text, notice); `RunKeys` and the relay's request path; the saved-model check and the model lists, which read the current choice and are now right for a run, because the run starts on that choice (UC-008); Codex's shared app-server; memory and history formats.
- Follow-ups: none. FU-001 is withdrawn: the picker now lists the models of the account the conversation will use.

## Data Contract And Persisted Data

No data is added or changed, and nothing is migrated. The setting keeps its name and values. The handover writes its existing marker and archive segment. `<app data>/runtime-homes/grok-build-api-key/` is Grok's own folder (sessions, caches); AutoByteus creates it and never reads or writes inside. Grok gets a run's pass through its environment, so no key is in it.

Existing conversations need nothing: whichever account they are on, their next start follows the choice.

## Use Cases And Production Paths

| UC ID | Path After The Change | Spines |
| --- | --- | --- |
| UC-001, 007 | Account cell -> `AgentRuntimeAccountChange` -> confirm -> `updateServerSetting` -> `readAgentRuntimeAccount` -> row | DS-003 |
| UC-002 | Owner -> `AgentRunManager.beginActivation` (reads the choice) -> backend -> `prepareRunProviderRelay(…, auth)` | DS-001 |
| UC-003 | The same with the saved session; refused or not found -> handover -> new session | DS-001, 002 |
| UC-004, 006 | Owner finds a live agent -> `retireIfAccountChanged` -> `retired` -> as UC-003 | DS-001 |
| UC-005 | The same -> `busy` -> the message joins the running agent | DS-001 |
| UC-008 | Owner -> saved-model check (current choice) -> refusal | – |
| UC-009, 010 | `runtimeAuth` is `null` or unchanged: nothing is retired | DS-001 |

## Data-Flow Spines

- **DS-001, primary, UC-002 to 006.** `Message -> root's gate -> lifecycle (standalone, application) or member handle -> retireIfAccountChanged (only for a live agent) -> beginActivation -> backend -> relay or sign-in -> provider`
- **DS-002, return, UC-003.** `Codex: resume refused / Grok: FS_NOT_FOUND -> SavedRuntimeSessionMissingError -> renewLostSession | beginMemberSessionRenewal -> beginActivation(new) -> marker line -> message with the handover notice`
- **DS-003, primary, UC-001 and 007.** `Account cell -> question -> setting saved -> this runtime's account read again -> row`

DS-001 in words: the owner is inside its lane (`withTransition`, or `ensureReady`'s single attempt), so two messages cannot retire or start the agent twice. A quiet stop is the one of the idle shutdown (autobyteus-461): it is refused while a turn, queued input, an interrupt or a background task is open, and it does not mark the run as terminated.

## Ownership Map

```text
AgentRunManager (agent-execution/services/agent-run-manager.ts; modified)
- Owns: the account of a started agent. beginActivation reads it and gives the backend config.withRuntimeAuth(auth)
- New: retireIfAccountChanged(run): "current" | "busy" | "retired"
    current: run.config.runtimeAuth equals the choice now (or there is no choice)
    otherwise tryPrepareAgentRunTerminationIfQuiescent(run); null -> "busy"; finished -> "retired"
    a stop that is not accepted throws, as today's release failures do: the message can be sent again, nothing starts beside it
- Does not own: whether a session can continue (the backend), the handover (the owners)

currentRuntimeAuth(runtimeKind) (credential-proxy/provider-relays/runtime-auth-setting.ts; new function)
- The choice now, or null: no choice for this runtime, or a relayed node

StandaloneAgentRunLifecycleService, ConfiguredAgentExecutionHandle (modified)
- Where they return a live agent today, they ask the manager first; "retired" goes on to the start they already have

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
| `agent-execution/services/standalone-agent-run-lifecycle-service.ts` | Ask before returning a live agent: `resolveInsideTransition`, and `resolveCommandReadyAgentRun`, which moves into the lane |
| `agent-collaboration/execution/backends/configured-agent-execution-handle.ts` | The same in `ensureReady`, as part of the readiness attempt |
| `credential-proxy/provider-relays/{runtime-auth-setting,provider-relay-access}.ts`, `agent-execution/backends/shared/run-provider-relay.ts` | `currentRuntimeAuth`; one rule with a given account; the setting's description: "Applies from each conversation's next message." |
| `agent-execution/backends/claude/session/claude-session-query-options.ts`, `backends/codex/backend/codex-thread-bootstrapper.ts`, `backends/antigravity/backend/agy-agent-run-backend-factory.ts`, `backends/acp/session/acp-session-launcher.ts` | Pass `config.runtimeAuth` |
| `agent-execution/backends/codex/thread/codex-unresumable-thread.ts` | `includes` instead of `startsWith`; the comment names the recorded answers |
| `runtime-management/grok/grok-build-launch-profile.ts` | `GROK_HOME` on this node's own key |
| `runtime-management/agent-runtimes/agent-runtime-status-service.ts`, `api/graphql/types/agent-runtimes.ts` | `readAccount` |
| `autobyteus-web/components/settings/agent-runtimes/{AgentRuntimeRow,AgentRuntimeAccountChange,AgentRuntimesManager}.vue`, `autobyteus-web/composables/settings/useAgentRuntimes.ts` and its GraphQL document, `autobyteus-web/localization/messages/{en,zh-CN}/agentRuntimesSettings.ts` | The page, from the reference (only what the 888 spec describes; the files also hold unshipped parts of 498) |
| `docs/modules/{agent_runtimes,credential_proxy,codex_integration,agent_execution}.md` | The rule, Grok's folder, the refusal |

`standalone-agent-run-lifecycle-service`, `configured-agent-execution-handle` and `agent-runtime-status-service` already have more than 500 lines and must not grow: make room in the touched lines or move a whole responsibility out.

## Removal Plan

The two-part control with `chooseAuth`, `savingAuth`, `authFailed` and its texts; the setting read inside a run's route; the shortened refusal text in `codex-thread-manager.test.ts:472`. No compatibility path is kept.

## Change Sequence

1. Failing tests: Codex's recorded answers (AC-009), Grok's ignored key (AC-005), a live agent that stays on the old account (AC-003, AC-004).
2. Codex's refusal; Grok's folder.
3. The account in the configuration; the backends; the relay's rule.
4. `retireIfAccountChanged` in both owners.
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
| Two messages at once on an idle agent | Fixed | `resolveCommandReadyAgentRun` asks inside the lane |
| Pending tool approval, queued input, background task | Pass: `busy` | – |
| Usage limit reached, user changes to the key, presses Continue | Pass: a failed turn leaves the agent idle; Continue is a message | – |
| Handover, then back before anything else | Pass: Grok and Codex hand over again; the key of each handover is the lost session's ID | – |
| No usable key after the quiet stop | Pass: refused with the reason; changing back continues the old session | – |
| Team member, delegated agent, application run | Pass: the same two owners | – |

## Guidance For Implementation

- Probes to start from: P-1 (Codex), P-3 and P-4 (Claude, Antigravity, Grok) in `probes/`. For the providers use local stand-ins; Grok also with the test key.
- No live data, settings or runs of this machine; the founder's app is not to be stopped or restarted.
