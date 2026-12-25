# Minimal Agent Integration Guide (Streaming Bridge)

This document explains the minimal set of frontend pieces required to integrate with the AutoByteus agent backend. It is intended for apps that want to keep their own UI but reuse the core agent streaming infrastructure.

## What this guide covers

- The minimal files/components you need
- The request + streaming flow
- Required runtime configuration
- A small example call from a feature store

## High-level flow

1) Your UI collects user input (prompt).
2) Your feature store calls the GraphQL mutation `sendAgentUserInput`.
3) The backend returns a new `runId`.
4) Your streaming service opens a WebSocket to `/ws/agent/<runId>`.
5) Incoming stream events build AI segments in the conversation state.
6) The UI renders the latest AI message (streaming text).

## Minimal building blocks

### 1) GraphQL sender
A tiny wrapper that sends `sendAgentUserInput` and returns `runId`.

Required fields to prepare a new agent run identity:
- `agentDefinitionId` (string)
- `llmModelIdentifier` (string)
- `runtimeKind` (string)
- `workspaceRootPath` (string)
- optional `initialSummary` (string)

### 2) Agent run store
Orchestrates:
- creating a temporary context
- calling `PrepareAgentRun` for new runs to get a durable prepared `runId`
  before attachment finalization and streaming
- opening the WebSocket stream for the durable `runId`
- tracking local submit-in-flight state, backend status, interrupt authority, and completion
- beginning the local user submission immediately after validation: append the
  user message, clear the composer/staged files, set `isSending`, and later
  reconcile finalized attachment locators onto that same message rather than
  adding a duplicate
- sending `SEND_MESSAGE` with a stable `message_id` and `dedupe_key`; there is no
  separate restore call before a standalone send (the server has no GraphQL
  restore: the `SEND_MESSAGE` restores a stopped run itself)

### 3) Streaming service + protocol
A WebSocket client that:
- connects to `/ws/agent/<runId>`
- parses server messages
- dispatches to handlers

### 4) Streaming handlers
Minimal handler set:
- `SEGMENT_START`
- `SEGMENT_CONTENT`
- `SEGMENT_END`
- `TURN_STARTED`
- `TURN_COMPLETED`
- `AGENT_STATUS`
- `AGENT_COMMAND_ACK`
- `ASSISTANT_COMPLETE`
- `ERROR`

These handlers update the agent context and mark messages complete. In the current contract:
- `TURN_STARTED` is a turn-scoped lifecycle marker that clients can observe directly.
- `TURN_COMPLETED` / `TURN_INTERRUPTED` settle only their matching `turn_id`;
  a delayed terminal event for an older turn cannot close a newer turn.
- `AGENT_STATUS` is run-level state with payload
  `{ status: "offline" | "initializing" | "idle" | "running" | "error", background_tasks_running: number, agent_id?, agent_name? }`.
  `background_tasks_running` is the run's running background task count; an `idle` run with a count above 0 is
  shown as "Background task running".
  It does not contain legacy transition-field names.
- `ERROR` preserves the safe original source/code/message/details fields and may add
  `{ error_scope: "turn", error_effect: "diagnostic" | "terminal", turn_id: string }`
  or `{ error_scope: "runtime", error_effect: "terminal" }`. A diagnostic or
  unclassified error is visible but does not settle a turn. Runtime-scoped
  terminal evidence has no `turn_id`.
  Provider messages are redacted for secrets before transport; safe provider
  status/code/request identifiers and details are supplemental native evidence,
  not a reason to replace the displayed message with a locally invented
  balance, quota, or authentication category.
- Do not infer `running`, error recovery, or turn reopening from `SEGMENT_*`,
  tool, inter-agent, or system-task activity. Late content for a completed
  turn remains displayable while the member stays `idle`; lifecycle changes
  come from canonical status/boundary/error evidence.
- Standalone `SEND_MESSAGE` payloads must include `message_id` and
  `dedupe_key`. After an accepted command for an inactive or prepared run
  identity, the backend command coordinator publishes non-interruptible
  `initializing` before slow restore/start/activation or first-turn send work.
  Client bridges should display streamed `AGENT_STATUS` and any
  `AGENT_COMMAND_ACK.status`; keep local `isSending` as submit-flight state
  only. Do not treat restored runtime readiness or restored status snapshots
  as visible overlay replacement; wait for command-correlated `TURN_STARTED`,
  `AGENT_STATUS`, terminal/error, or coordinator failure evidence.
- `AGENT_COMMAND_ACK` confirms standalone command state. Same-`message_id`
  retries are idempotent duplicates. Distinct commands may be admitted together
  and are ordered by the server-owned AgentRun FIFO; bridges must not add a
  client-side busy policy or infer provider start/append/wait selection. A rejected
  or failed acknowledgement shows the message and its error as rows of their own; it never ends or marks anything of
  a running turn.
- Startup tokens such as `bootstrapping`, `starting`, `startup`,
  `initializing`, and active `uninitialized` should be treated as
  non-interruptible `initializing`, not as `running` or `offline`.
- The interrupt/stop affordance follows the status word: Stop only for `running`, and only while the composer holds
  nothing to send; with a draft the button is Send, into the running turn, and Enter never stops
  (`resolveAgentPrimaryAction`). `isSending` is only local submit-flight state and
  must not grant interrupt authority by itself; a running background task does not
  either. After a press the run's `interruptPending` flag turns the control into
  the disabled "Stopping…" state until the run's status is no longer `running`.
- Refresh/reopen/recovery should preserve a selected live `initializing` or
  `running` single run or focused team member while that stream remains
  authoritative, but terminal `offline` or `error` projections must always replace
  a stale `running`, and a later live `idle` status should return the composer to
  the send affordance.
- A successful terminate/stop flow should surface a terminal
  `{ status: "offline" }` `AGENT_STATUS` before stream
  teardown. Treat `offline` as the inactive non-error terminal state for live
  and first-load history views.
- `AGENT_STATUS` remains useful as run-level state, but `TURN_COMPLETED` is the
  preferred signal when a client needs to know that one accepted turn has finished.
  Correlate it by `turn_id` rather than treating any terminal event as a global
  completion signal.

### 5) Core types
You need small types for:
- Agent context + run state
- Conversation + message segments
- Agent status enum (`offline` / `initializing` / `idle` / `running` / `error`) plus the running background task count

## Minimal file checklist (frontend)

These are the minimal modules typically required:

- GraphQL
  - `services/agentGraphql.ts`
  - New-run first messages should use `PrepareAgentRun`; `CancelPreparedAgentRun`
    can clean up an abandoned prepared identity before activation.
- Run store
  - `stores/agent/agentRunStore.ts`
- Streaming
  - `services/agentStreaming/GalavionAgentStreamingService.ts`
  - `services/agentStreaming/transport/*`
  - `services/agentStreaming/protocol/*`
  - `services/agentStreaming/handlers/*`
- Types
  - `types/agent/*`
  - `types/segments.ts`
  - `types/conversation.ts`

## Agent Team integration (minimal)

Agent teams use the same streaming protocol but connect to a different WebSocket endpoint and require a team run config. If your app needs multi-agent coordination, you need the additional minimal pieces below.

### Additional building blocks

1) **Team GraphQL creation**
- Mutation: `createAgentTeamRun`
- Required launch input:
  - `teamDefinitionId`
  - `teamConfigs[]` with exactly one root Team configuration (`teamAddress: "/"`);
    Teams are flat
  - complete `memberConfigs[]` for every configured Agent
- The frontend resolves editable root/Team/Agent intent before this boundary;
  GraphQL does not infer missing scoped configuration.

2) **Team run store**
- Reconciles and admits the immutable launch draft
- Prepares each Team-owned New workspace before creation
- Calls `createAgentTeamRun`, hydrates the returned V2 execution tree into an
  `AgentTeamContext`, and focuses the exact Agent address
- Opens `/ws/agent-team/<teamRunId>` and sends the initial message to that exact
  hydrated Agent execution

3) **Team streaming service**
- Routes incoming events to the exact member with path/route/run identity; name
  alone is not sufficient for nested or task-scoped executions.
- Handles core events: `SEGMENT_*`, `TURN_*`, `AGENT_STATUS`,
  `AGENT_COMMAND_ACK`, `ASSISTANT_COMPLETE`, `TEAM_RUN_LIFECYCLE`, `ERROR`.
- Sends every standalone or exact-member `INTERRUPT_GENERATION` with a fresh
  client command id. Register the exact target before sending, match the
  acknowledgement by command id plus target, and intercept a team interrupt
  acknowledgement before generic member/task projection.
- Settles each Stop once as an `InterruptOutcome` (`accepted`, `not_sent`,
  `connection_lost`, `refused`) and presents nothing itself: `runInterrupt` owns
  the "Stopping…" state and the one message a `not_sent` or `refused` Stop shows
  (see Interrupt dispatch in `agent_execution_architecture.md`). `accepted`
  means the node stopped a turn or found nothing to stop; no interrupt result may
  synthesize status, mutate transcript content, retry automatically, or fabricate
  a server acknowledgement.
- Treats member `AGENT_STATUS` as the source for each member's status and
  background task count; root `TEAM_RUN_LIFECYCLE { team_run_id, is_active }` updates
  only team liveness, while connection/subscription state remains separate.
- Expects targeted/offline member sends to surface member-scoped
  `AGENT_STATUS initializing` before backend startup/send waits. True
  team containers do not synthesize a root five-state status.
- Preserves a focused member's live `initializing` startup state or `running`
  interrupt affordance across
  refresh/reconcile until that member receives a terminal projection or a later
  live non-interruptible status.
- Does not fan out root team activity to every member during first load,
  refresh, or recovery. Missing member-scoped status means
  the member is unknown/offline and non-interruptible until a member
  `AGENT_STATUS` arrives.
- Presents the universal Team status on Team rows only as a client-side
  projection, never as a transported or persisted Team status. A team-run row
  shows `resolveTeamStatus(agent statuses of its rows, isActive)`: the highest
  state among its Agents, ranked busy (running or initializing) > error > idle >
  offline, and offline when the run is not alive. A team-definition group row
  shows the highest status among its listed runs. Neither projection changes
  member status, subscription, or Stop/archive/delete availability, which
  stays driven by `isActive`.

### Minimal team file checklist

- Team GraphQL sender
  - `graphql/mutations/agentTeamRunMutations.ts`
- Team run store
  - `stores/agentTeamRunStore.ts`
- Team streaming service
  - `services/agentStreaming/TeamStreamingService.ts`
- Team types
  - `types/agent/AgentTeamContext.ts`
  - `types/agent/TeamLaunchDraft.ts`
  - `types/agent/TeamRunConfig.ts`
- Team hierarchy projection/readiness
  - `utils/teamRunLaunchHierarchy.ts`
  - `utils/teamRunLaunchReadiness.ts`

### Team runtime config

```
BACKEND_TEAM_WS_ENDPOINT=ws://localhost:8000/ws/agent-team
```

## Runtime configuration

Recommended environment variables for a separately running backend:

```
BACKEND_NODE_BASE_URL=http://localhost:8000
BACKEND_GRAPHQL_BASE_URL=http://localhost:8000/graphql
BACKEND_AGENT_WS_ENDPOINT=ws://localhost:8000/ws/agent
```

In local development, Nuxt serves GraphQL and REST through the Vite proxy and derives those proxy targets from `BACKEND_NODE_BASE_URL`. Use explicit `BACKEND_*` endpoint overrides only when a specific deployed or test backend needs fixed URLs.

If you want fixed agents per feature, add:

```
NUXT_PUBLIC_EMAIL_WRITER_AGENT_ID=<agent-definition-id>
NUXT_PUBLIC_EMAIL_WRITER_MODEL=<model-identifier>
```

## Minimal feature store example

This example shows how a feature store can start a run and render streaming output.

```ts
import { defineStore } from 'pinia';
import { useAgentRunStore } from '~/stores/agent/agentRunStore';

export const useMyFeatureStore = defineStore('myFeature', {
  state: () => ({
    prompt: '',
  }),
  getters: {
    streamedText(): string {
      const agentRunStore = useAgentRunStore();
      return agentRunStore.latestAssistantText;
    },
  },
  actions: {
    async runAgent() {
      const agentRunStore = useAgentRunStore();
      await agentRunStore.startRun({
        agentDefinitionId: '<agent-definition-id>',
        llmModelIdentifier: '<model-identifier>',
        content: this.prompt,
        autoExecuteTools: true,
      });
    },
  },
});
```

## Troubleshooting

- Stuck in loading state
  - `isSending` (`submissionPending`) is the send in flight, not the turn. It ends at the next `AGENT_STATUS`, at the standalone `AGENT_COMMAND_ACK`, when a Team or Org root accepts a message for a working agent, or when the send fails. Whether a turn runs is the status word.
  - Do not clear `isSending` merely because a stop/interrupt command was sent; wait for the backend lifecycle/status/error stream event so provider runtimes can finish cancellation cleanup first.
  - If the red stop/interrupt button appears incorrectly, verify the UI reads the selected run's or team member's status (`running`) rather than deriving it from `isSending`.
- "agentDefinitionId and llmModelIdentifier are required"
  - Both must be provided for a new agent run.
- No stream output
  - Verify WebSocket endpoint (`/ws/agent/<runId>`) and backend logs.
- "String cannot represent a non string value"
  - Ensure `agentDefinitionId` is a string, not a number.

## Notes

- Agent run IDs are internal, backend-allocated runtime IDs. New runs use an opaque `<agent_definition_name_slug>_<uuid-without-dashes>` shape; the slug is for human readability only and frontend code must not parse it for routing, task identity, or storage ownership.
- Use the agent **definition ID**, not the display name, when creating a new run. If you want to use agent names, add a lookup layer that resolves name -> id first.
- Team run IDs are likewise backend-owned runtime IDs; team member routing uses emitted member paths/route keys, not parsed `memberRunId` values.
