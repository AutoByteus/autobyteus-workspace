# Design Spec

## Solution And Approval Basis

- Current solution revision ID: `SR-017` (SR-016, whose name rule and notes passed ARCH-REV-006, plus: a message joins Grok's own turn)
- Approved requirements baseline: SR-010 (approval in the requirements' Document Status)
- This spec is the second part, Grok 2.x agent runs. The first part (channel status, Switch button) is built and merged;
  its design is this file at commit `d82f742a4e`, under `tickets/done/grok-update-channels-882/`
- Behavior-defining supplements: none
- User approval of the design: `Not required`
- Design status: `Ready`
- Investigation notes: [Grok 2.x Agent Runs](investigation-notes.md#grok-2x-agent-runs), [The Official SDK](investigation-notes.md#the-official-sdk)
- Authorities read (2026-12-20): `references/design-principles.md`, root `DESIGN.md`, `docs/design-cases.md` (titles; Cases 3, 4, 21, 45)
- Conflicts or discrepancies: none

## Current-State Read

Grok and DeepSeek Harness share one ACP layer. `AcpSessionLauncher` starts the process, opens the session and waits for
readiness; `AcpAgentSession` holds the open session; a profile per agent says what is special. The shared layer names no
agent (`acp-layer-neutrality.test.ts`). AutoByteus runs its own MCP tool server, with one session per run.

The structure is right. Three facts are taken from the wrong place: "Grok has our tools" from a Grok message, the model and
effort from launch arguments, the tokens only from per-call reports.

Paths are under `autobyteus-server-ts/src/`. `ACP/` = `agent-execution/backends/acp/`, `GROK/` = `agent-execution/backends/grok/`,
`MCP/` = `agent-tools/mcp/`, `RM/` = `runtime-management/`.

## Task Size And Architectural Risk

- Task size: `Medium`. About 23 source files in existing owners (four of them in the app) and two small new ones, plus tests, fixtures and documents.
- Architectural risk: `High`. Every Grok run starts through the changed step, on 1.x too; the shared layer also serves
  DeepSeek Harness; the tool server gets a new port; usage records get a new source. A mistake stops all Grok agents or
  miscounts tokens.
- Escalation trigger: a need to choose by Grok version, to store something new, or to start a run without the tool check.

## Intended Change

1. A Grok run is ready when AutoByteus's own tool server has answered that run's tool list request.
2. The session meta (instructions, approval setting) goes with every open, not only the first.
3. The model and the effort are set through the session options Grok offers, at every open.
4. A Grok turn's total is recorded when Grok gives no per-call numbers, and the usage pages can show a run without counted calls.
5. Usage limits ask the question the installed Grok knows.
6. Real Grok 1.x and 2.x run AutoByteus agents in a test before the merge.
7. The oldest accepted Grok is 1.0.48.
8. Every turn Grok starts itself begins, shows why, and ends; a message sent meanwhile joins it and is answered next.

Nothing in the run path asks which version runs; the existing version gate only gets a new number.

## Change Scope

- In scope: UC-013 to UC-022, UC-024.
- Derived consumers: the fake Groks (both), every test that sets `FAKE_ACP_REPORT_MCP_READY`, the two E2E tests that find Grok's runs or
  their model by `--model` (`model-routing-delegation`, also in its shell wrapper, and `delegated-launch-config-defaults`), the MCP run-session stub, the
  readers of token usage (decided one by one under Data Contract), the two readers of Grok's usage limits (Settings, Model Routing).
- Deliberately left alone: 1.x per-call usage; tool projection, compaction mapping, sign-in and
  missing-session rules (all proven on 2.x); DeepSeek Harness behavior; the price calculator; Claude, Codex, Antigravity.
- Follow-ups: FU-001, FU-003, FU-004, FU-005.

## Terminology

**Tool list read**: the moment AutoByteus's MCP tool server has answered a run's `tools/list`. Code only, no glossary entry.

## Use Cases And Production Paths

| UC ID | Status | Current Path | Target Path | Spine |
| --- | --- | --- | --- | --- |
| UC-013, 014 | New | Factory → launcher `open(new)` → wait for a Grok message → fails | The same, waiting for the tool list read | DS-001 |
| UC-015, 016 | Changed | Restore or reopen → launcher `open(restore)` without meta | The same with the session meta, the model option and the effort option | DS-001 |
| UC-017 | Changed | 15 s, then an error | The same limit; process end ends the wait at once | DS-001, DS-002 |
| UC-018 | Changed | Profile's projections; a turn Grok starts itself never ends on 2.x and has no note | Projections unchanged. The prompt signals speak one name per prompt, and the note reaches its turn | DS-005 |
| UC-019 | Changed | `response_completed` → record | Plus `turn_completed` total when no per-call numbers exist, shown in Settings and the Token Meter | DS-003 |
| UC-020 | Changed | Strategy → `_x.ai/billing` | Strategy → the first question Grok knows → its parser | DS-004 |
| UC-021 | Changed | As UC-013, launch through the relay | The same | DS-001 |
| UC-022, 023 | Passing through | The same path | Same results; DeepSeek Harness asks for no tool list read and has no meta | DS-001 |
| UC-024 | New | - | Real-Grok suite; `TESTING.md`, `RELEASE.md` | Testing below |

## Task Design Health Assessment

- Change posture: `Bug Fix`
- Current design issue found: `Yes`
- Structural triggers: *a fact taken from a neighbour of its owner* (Design Case 59): whether the tools were read is known by
  our tool server. *Duplicated control*: model and effort have two ways (launch argument, session option), and on a restored
  session the argument loses. Both resolved here.
- Root cause classification: `Wrong Owner` for the readiness fact
- Refactor needed now: `No` beyond the replacement itself. `acp-agent-session.ts` gets smaller.

## Data Contract

In memory, plus one new value in stored token records.

**Model and effort (`ACP/acp-agent-session-profile.ts`):**

```ts
/** The agent's answer to a session open (new, load or resume). Fields outside ACP are the agent's own; only its profile reads them. */
export type AcpSessionOpenAnswer = Readonly<{ configOptions?: readonly SessionConfigOption[] | null; [agentField: string]: unknown }>;

/** The config options that select the run's model and effort, in the order to set them. */
configSelection(selection: AcpConfigSelection, opened: AcpSessionOpenAnswer): AcpConfigOptionValue[];
```

Only the second parameter changes: the whole answer instead of its `configOptions`. DeepSeek Harness reads `opened.configOptions ?? []` and
returns what it returns today. `applyConfigSelection` still sends the list in order.

Grok names every model's efforts and default in each open's answer, `models.availableModels[]._meta`, for new, loaded and resumed sessions
on 1.0.48, 1.0.116 and 2.0.25, and the ACP library passes it on (`model-state-sources.txt`). It is the same data AutoByteus's model list
is made from. So `grok-build-launch-profile.ts` gets one function, `grokBuildModelEfforts(modelState, model)`, that returns the values and
the default (the first value when none is marked), and `buildReasoningSchema` uses it too. What the app shows and what is sent can't differ.

Grok's `configSelection` is then one rule for new and restored runs: **the model, and the effort the run names if the model offers it,
otherwise the model's default.**

| Case (all on the three real versions) | Sent |
| --- | --- |
| The run names an effort the model offers | Model, that effort |
| The run names none. The app saves this when the user picks another model, and shows the new model's default | Model, the model's default. Without it Grok keeps the old model's effort (AR-006) |
| The run names one the model does not offer | Model, the model's default |
| The model has no efforts | Model only |
| The model is not in the answer | Model only. Grok refuses it (`-32602`) and the start fails with its message. Before, 1.x ran silently on another model |

The instructions, our tools and the approval setting stay (from 1.0.48).

**Tool list read (MCP port, `MCP/agent-tool-mcp-session-authority.ts`):**

```ts
export interface AgentToolMcpRunToolListReads {
  /**
   * Resolves when the run's agent has next been given its tool list. Never rejects: the caller bounds the wait.
   * Take it before the agent process starts, so the read of an earlier process never counts.
   */
  nextToolListRead(runId: string): Promise<void>;
}
```

**Profile (`ACP/acp-agent-session-profile.ts`):**

```ts
/** The `_meta` of every session open (new, load, resume); undefined when the agent takes none. */
sessionMeta(input: Readonly<{ composedPrompt: string; autoExecuteTools: boolean }>): Record<string, unknown> | undefined;
/** How long the agent may take to read its AutoByteus tools, once the session is open and model and effort are set; null: it reads them while opening. */
toolListReadTimeoutMs: number | null;   // Grok 15_000, DeepSeek Harness null
```

`AcpSessionEffectContext` gains `hasCallUsage: boolean`: an earlier usage effect of this session reported a model call.

**Grok turn record** (`TOKEN_USAGE_UPDATED`), from `turn_completed.usage`:

| Field | Value |
| --- | --- |
| `idempotency_key` | `grok_build:<sessionId>:<turnId>:turn:<prompt_id>` |
| `ingestion_kind`, `usage_scope` | `grok_acp_turn` (new value), `per_turn` (exists) |
| `reports_model_call`, `call_sequence` | `false`, `null`: no call count, no speed |
| `input_token_semantic` | `gross_includes_cache` (exists) |
| `reported_input_tokens`, `reported_output_tokens`, `reported_total_tokens` | `inputTokens`, `outputTokens`, `totalTokens` |
| `cache_read_input_tokens`, `cache_creation_input_tokens`, `reasoning_output_tokens` | `cachedReadTokens`, `cacheCreationTokens`, `reasoningTokens` |
| `latest_prompt_tokens` and the context fields | `null`: the total is not one prompt |
| other identity fields, `raw_usage_json` | As the per-call record |

Rules: a `response_completed` whose input, output and cache counts are all zero creates no record. A turn total creates one only
when `hasCallUsage` is false and it has a positive token count. This rule rests on what was measured: 1.x reports every call with
numbers, 2.x reports none. If a signed-in 2.x reports numbers only for calls with a tool, the rule would lose the last call of each
turn. The first signed-in run therefore compares the recorded tokens of a turn with a tool call with Grok's total (Testing).
A difference comes back to design; nobody patches it on the way.

**What the readers do with a turn record.** It is the first usage without any counted call. `agent-run-token-usage.ts` gets one
predicate, `isUncountedCallsTurn(payload)` (`ingestion_kind === "grok_acp_turn"`): the turn's calls are in it, but not counted.
Claude's turn-end result also has `reports_model_call: false`, but only completes calls that were counted, so it stays as it is.

| Reader | Run or period with only 2.x | Run moved from 1.x to 2.x | Change |
| --- | --- | --- | --- |
| `applyTokenUsageContribution`, latest runtime and model | From the turn record | The same: the new ones | `latestCall` is also true for the predicate |
| The same, latest prompt and context fields | None | Cleared: the 1.x prompt is no longer the latest | `latestReading` is also true for the predicate; its values are `null` |
| Settings → token usage, empty page | Shows the usage | Shows the usage | Asks `selectedCostQuality.kind === 'NO_USAGE'`, the server's rule, not the report count |
| Token Meter "Usage reports"; Settings "N usage reports" | Line left out when the count is 0 | Counts only the reported calls, which the tooltip already says | `v-if` on the count |
| Token Meter, latest prompt section | Left out (existing `null` rule) | Left out | None |
| Live Team total, cost status and currency | "Something came before" also when only tokens came before | The same | One test in the store: report count or total tokens above 0 |
| Daily analytics, run aggregates, cache state, team rows, TPS | Right today: they use the tokens, or need a counted call to say anything | The same | None |

**Usage limits:** `runAcpExtensionRequest(profile, methods, …)` takes the methods in order and returns `{ method, answer }` of the
first the agent knows (JSON-RPC `-32601` → next one, same process; any other failure → as today).

| `_x.ai/account/usage` `kind` | Reading |
| --- | --- |
| `apiKey`, `modelEndpoint`, `noBillingData`, `managedByTeam` | `not_reported` |
| `planUsage` | One limit for the whole runtime. Name: `weekly` → "Weekly", `monthly` → "Monthly" (the words of the other runtimes). Remaining: 100 − `usedPercent`, with `wholeRemainingPercent`. Reset: `resetsAtMs`, which is in **milliseconds** (`toIsoTime` takes seconds). Exhausted: `usedPercent` ≥ 100 |
| `planUsage` with another `period`, without a number in `usedPercent` or `resetsAtMs`, or with `partialFailure` not `null` | `unexpectedUsageAnswer()`: an incomplete answer may carry a placeholder 0, which would read as "100% left" |
| anything else | `unexpectedUsageAnswer()` |

The recorded form is in `evidence/grok-2-agent-runs/usage-limits-signed-in-2x.txt`. `plan` and `onDemand` (pay-as-you-go) are dropped. A used-up
plan counts as exhausted also when pay-as-you-go is on, as on 1.x: Model Routing must not start spending money by itself. Codex differs
(DEC-007) because its credits are already paid.

That `usedPercent` runs to 100 is taken from its name and from 1.x's `creditUsagePercent`; the read showed only 0. It is proven before the
tag: after the signed-in turns, the value is compared with what `grok usage` shows. A difference comes back to design.

**Turns Grok starts itself (CR-004, AR-009).** One such prompt has two names on 2.x, and its text comes in another frame:

| Fact | 1.x (1.0.116) | 2.x (2.0.25) |
| --- | --- | --- |
| It runs: `_x.ai/queue/changed` `runningPromptId` | `<kind>-<uuid>` | `remote-turn-<uuid>` |
| It ended: `turn_completed` `prompt_id` | The same | `<kind>…<uuid>`, the same uuid |
| Its text | `runningText` in the first frame | `session/update` `user_message_chunk`, 7-50 ms later; its `params._meta.promptId` is the name of the end |
| A command ends during the user's turn | Announced before that turn's response: handed over in one batch | Announced 35-55 ms **after** the response; a goal's next turn sometimes in the same millisecond before it |
| The prompt the client sent | A bare uuid | A bare uuid |

What starts one, and the names seen:

| Reason | 1.x | End on 2.x |
| --- | --- | --- |
| A background command ended | `task-completed-<task>` | `task-completed-<call>#<uuid>` |
| A background command printed watched text (`/loop` works this way) | `notifications-<uuid>` (monitor) | `task-completed-<task>#<uuid>` |
| A goal goes on | None seen | `notifications-goal-<uuid>`; `remote-turn-<uuid>` when the turn was empty |
| A scheduled task reported | `subagent-completed-<uuid>` | Switched off in our runs |

The 2.0.25 program contains more kinds. So the kinds are not listed in our code.

*One name.* `grok-build-prompt-signals.ts` gives every prompt one identity, and all its signals use it: **the uuid the name ends with, otherwise the whole
name**. Grok started the prompt itself when its name is not exactly a bare uuid. The shared session keeps comparing for equality, so an unrelated end
closes nothing. Checked on every prompt of the 28 recorded cases: each start finds its end, and no end is left over. A future name without a uuid at its end, different at start and end, fails the real-Grok suite.

*Two effects* of `AcpSessionEffect`:

| Effect | Change |
| --- | --- |
| `prompt_running` | New field `startedByAgent: boolean` |
| `prompt_notice` `{ promptId, notice: AcpPromptNotice }` | New. The note of a running prompt, when it comes apart from `prompt_running` |

*The note.* New optional profile hook `interpretSessionUpdate?(notification): AcpSessionEffect[]`. Grok's answers `prompt_notice` only for a text
`user_message_chunk` whose `_meta.promptId` is one of Grok's own prompts. Every other frame gives nothing, so a user message never becomes a
note. The session calls the hook where it already accepts a frame (in a turn, not during `session/load`'s replay), and shows the note when the
active turn runs that prompt. A note of the next prompt, announced already, is kept for its turn. The converter keeps dropping the frame itself.

*What the note shows.* Grok writes these texts for its model. The note tells the user why the agent woke, so it never shows instructions to the model:

| Grok's text | The note |
| --- | --- |
| `<system-reminder>…</system-reminder>` | Its content, as today |
| `<system_notification source="goal">` with `<objective>` | `Continuing the goal: <objective>` |
| `<system_notification>` with a `<task>` (a `<user_query>` may follow it) | `Background task: <its title line>`. Grok itself shows its users only this title |
| Anything else | The text as it is, as today |

Each turn of a goal has this note. No length limit: the objective is what the user or the agent set.

*A message joins Grok's own turn (AR-010).* Grok takes a `session/prompt` while its own prompt runs, queues it and runs it directly after, before anything it
would start itself. So AutoByteus sends a message into Grok's own turn at once, as it does with Claude and Codex, through the same existing dispatch `append_to_active_turn`.
Holding the message until that turn ends, as today, is wrong: Grok starts a goal's next turn 4-7 ms later and we need 6-21 ms.

| Step | Who |
| --- | --- |
| Says whether the running turn takes a message | `AcpAgentRunBackend.inputCapabilities`, now a getter: `activeTurnAppend` is `supported` exactly while the session's active turn is the agent's own |
| Claims the message for that turn | `AgentRun`, unchanged |
| Sends it | `AcpAgentSession.joinTurn(turnId, prompt): boolean`. False when that turn is no longer active or is being stopped. Then nothing was sent, and the backend answers `undeliveredRetryAsStart`: the message keeps its place and goes into the next turn |
| Shows it | `AgentRunInputRowLedger`, unchanged: in the running turn, at its forward |

While a turn runs that a message started, a further message is held until it ends, as today. If Grok then starts a turn of its own first, the message joins that one, so it
waits for one turn at most. DeepSeek Harness has no turns of its own, so its capability stays `unsupported`.

*What one turn holds, and when it ends.* One rule for both kinds of turn, in a small class of its own, `AcpTurnPrompts`:

- A turn holds its messages and every prompt Grok starts itself before the last of them has run. The note of each such prompt is shown in that turn.
- **The turn is over when every message is answered and no prompt of Grok's own runs in it.** Claude's turns end by the same rule.
- A prompt Grok starts after the last message has run belongs to the next turn. When it is announced before that message's answer (1.x always, 2.x sometimes), it waits with its
  note and opens its turn in the same batch, as today.
- The turn ends with the outcome of its last answer, or as failed when one of its messages failed.

This covers the case of SR-015 too: on 2.x a message sent into the 35-55 ms gap runs after Grok's own prompt, and its turn holds both.

**Stop** means the whole turn, with the messages that joined it, as with Claude and Codex. Grok cancels only the prompt that runs. When the turn is being stopped and moves on to its
next prompt, the session sends `session/cancel` again, for each of them. Without it the message runs on, and a second Stop joins the first and does nothing.

*A goal* makes turns of Grok's own one after the other, 4-18 ms apart, until the model ends the goal. Each is a turn. A message joins the one that runs: Grok answers it next, then the
goal goes on in a new turn. After Stop Grok doesn't go on by itself, but the goal stays open: after the next message Grok answers, it goes on. All of it seen on 2.0.25.

*New tools of a run* still come at the next turn a message starts, because that is where the session reopens. A message that joins a turn doesn't bring them, as with Codex; the
notice about them waits with them.

### Data Contract Validation

| UC ID | Step | Served? |
| --- | --- | --- |
| UC-013 to 016, 021 | The read arrives before or after the session answer: the promise is taken before the process starts, so both work | Yes |
| UC-015 reopen | The old process is gone before the new promise is taken | Yes |
| UC-017 | Nothing resolves → the session's limit or the process end rejects | Yes |
| UC-019, 1.x | Per-call numbers come first in each turn, so `hasCallUsage` is true at `turn_completed` | Yes |
| UC-019, 1.x after a restore, first turn a stopped `/compact` | 1.0.116 sends no usage there | Yes |
| UC-019, 2.x | Zero report ignored, total recorded; stopped turn has no usage → no record | Yes |
| UC-019, what the user sees | Every reader above, for both kinds of run | Yes |
| UC-015, 016, model changed while stopped | Set after the open, then the effort against the new model's list | Yes |
| UC-018, a command ends after the turn, or during it; two close together; one during Grok's own turn | 2.x: each prompt has its own uuid in all three frames, in the same order in every case (`self-started-turns-2x.txt`) | Yes |
| UC-018, Stop of Grok's own turn | The end comes with the same uuid and `cancelled` | Yes |
| UC-018, a message sent into the gap | One turn: the note, Grok's reaction, the answer. The response comes after both | Yes |
| UC-018, a message during Grok's own turn, through the real server | Sent at once, answered next, the turn ends with the answer: both versions (`join-own-turn`) | Yes |
| UC-018, 36 messages at random moments of a long goal, through the real server | No turn of Grok's came before any of them; before, 10 of 17 were overtaken (ARCH-REV-006) | Yes |
| UC-018, a message claimed as that turn ends | `joinTurn` refuses, or Grok runs it next or after one more turn of its own; the turn stays open until the answer in each case | Yes |
| UC-018, the same, with Stop | Cancel, then cancel again when the message's prompt runs: ended both in 4 of 4 runs, on both versions (`next-stop-twice`) | Yes |
| UC-018, a goal: turns in a row, an empty one, a message meanwhile, Stop | Start and end share the uuid in every case (`goal*`); the walk has the steps | Yes |
| UC-018, watched output | Its end has the form of a finished command, its text another; the note table covers it (`output`) | Yes |
| UC-015 after such a turn | `session/load` replays the reminder; the session drops all replayed frames | Yes |
| UC-023 | DeepSeek Harness: no timeout, no meta, no turn total, no prompt signals, no new hook | Yes |

Checked against both real Groks with a local stand-in model (notes). The plan answer was read from a signed-in 2.0.25; its scale is open (U-3).

## Persisted Data / State Transition Decision

`No Transition Needed`: one new text value in `ingestion_kind`, whose type is an open string in every reader; `per_turn` and
`gross_includes_cache` are in use. Old rows are read unchanged. An older AutoByteus reads the new rows through the same general
path. Grok's own session files are Grok's.

## Data-Flow Spine Inventory

| Spine | Scope | Use Cases | Start | End | Governing Owner |
| --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | UC-013 to 017, 021 to 023 | Create, restore or reopen a run | Session ready, or a clear start error | `AcpSessionLauncher` |
| DS-002 | Bounded local, in DS-001 | UC-017 | Grok's `tools/list` | The launcher's wait ends | `AgentToolsMcpToolListReads` |
| DS-003 | Return/Event | UC-019 | `turn_completed` | Token record | `AcpAgentSession` (when), Grok profile (what) |
| DS-004 | Primary | UC-020 | Usage limits read | Row or routing facts | Grok runtime strategy |
| DS-006 | Primary | UC-018 | A message during Grok's own turn | Its answer, and the turn's end | `AcpAgentSession` (`AcpTurnPrompts`) |
| DS-005 | Return/Event | UC-018 | `queue/changed`, `user_message_chunk`, `turn_completed` | Turn start, note, turn end | `AcpAgentSession` (turns), Grok profile (names, text) |

**DS-001:** `AcpAgentRunBackendFactory -> AcpSessionLauncher.open -> [nextToolListRead taken] -> AcpAgentProcess -> session/new|load|resume with sessionMeta -> applyConfigSelection (model, then effort) -> session.awaitToolListRead -> ready`

**DS-002:** `Grok -> MCP route -> AgentToolsMcpMethodDispatcher.dispatchToolsList (answered) -> AgentToolsMcpToolListReads.recordRead -> promise`

**DS-003:** `Grok -> AcpAgentSession.onExtNotification -> Grok profile [usage?, prompt_completed] -> applyEffects -> usage record -> run fold and daily facets -> Token Meter, Settings`. The usage
effect stands before `prompt_completed` in the same list, so it lands in its turn, for input turns and for turns Grok starts itself.

**DS-004:** `AvailableAgentRuntimes / Agent Runtimes -> Grok strategy.readUsageLimits -> runAcpExtensionRequest([billing, account/usage]) -> the method's parser`

**DS-005:** `Grok -> AcpAgentSession.onExtNotification / onSessionUpdate -> Grok prompt signals [prompt_running | prompt_notice | prompt_completed, one identity] -> AcpAgentSession turn rules -> converter -> run events`

**DS-006:** `AgentRun.postUserMessage -> claimNext [append_to_active_turn, by the backend's capability] -> AcpAgentRunBackend.dispatchUserInput -> AcpAgentSession.joinTurn -> session/prompt -> Grok's queue -> answer -> AcpTurnPrompts.isOver -> turn end -> the message is completed`

The wait, in full:

```ts
// launcher, before the process starts
const readLimitMs = sessionProfile.toolListReadTimeoutMs;
const toolListRead = readLimitMs === null ? null : this.deps.toolListReads.nextToolListRead(request.runId);
// … process, session open, applyConfigSelection …
if (toolListRead && readLimitMs !== null) await session.awaitToolListRead(toolListRead, readLimitMs);
```

`awaitToolListRead` ends with the first of: the read; the limit, counted from now (`ACP_MCP_SERVER_NOT_READY: <agent> did not load its
AutoByteus tools within 15 seconds.`); the session's teardown with its own reason (an early end keeps today's text, "… stopped
unexpectedly", which says more). It clears its timer in all three.

## Ownership Map

```text
AgentToolsMcpToolListReads (MCP/agent-tools-mcp-tool-list-reads.ts; new, one per host)
- Decides: nothing; it knows the next read of a session's tool list
- Holds: at most one pending promise per MCP session
- Creates: the promise in `next(sessionId)` (an already pending one is returned again)
- Told by: the dispatcher, after a successful `tools/list` answer; the ledger, when the session is closed (drops it)
- Does not own: time limits, agents, streams

AcpSessionLauncher (existing, modified)
- Decides: the order of a start. After: the wait is taken before the process exists
- Does not own: what a read is (tool server), how long is allowed (profile)

AcpAgentSession (existing, modified)
- Holds: after, one pending wait it rejects at teardown, instead of the status map and waiter set; and `hasCallUsage`
- Does not own: any agent's message about tools

AcpTurnPrompts (ACP/session/acp-turn-prompts.ts; new, one per active turn, created by the session)
- Decides: whether a prompt belongs to this turn or the next, and when the turn is over
- Holds: messages sent, run and answered; the prompt that runs; the agent's next prompt with its note
- Does not own: sending, cancelling, events, the turn's ID

Grok profile and call usage (GROK/; existing, modified)
- Decides: session meta, the model and effort options, which numbers become a record
- After: no reading of `_x.ai/mcp/server_status`

Grok runtime strategy (RM/agent-runtimes/strategies/; existing, modified)
- Decides: which questions Grok may know, and the parser of each
```

## Off-Spine Concerns And Reuse Check

| Need | Existing holder | Decision |
| --- | --- | --- |
| Per-session state of the tool server, dropped with the session | `agent-tools-mcp-session-streams.ts` | Same pattern in a file of its own: streams answer "who listens", this answers "who has read". Nothing is shared but the key |
| Seeing tool calls | `AgentToolMcpToolExecutionObserver` | Not usable: it reports calls, and an agent may never call |
| Setting a session option | `configSelection`, used by DeepSeek Harness | Reuse the hook; it gets the whole open answer |
| The efforts and default of a Grok model | `buildReasoningSchema` (model list) | One function for both, beside it |
| "Is there any usage?" for a period | The server's `NO_USAGE` | Reuse; the page stops deciding it itself |
| Getting a message into a running turn | `append_to_active_turn`, used by Claude, Codex and native AutoByteus | Reuse; `AgentRun` and the input rows unchanged |
| Turn-scoped token records | `per_turn` (Claude) | Reuse the general path, not Claude's reconciler |

## Ownership Overlap Check

| Pass | Item | Owners | Verdict | What Changes |
| --- | --- | --- | --- | --- |
| 1 | "The agent has its tools" | Grok message, tool server | One owner: the tool server | The Grok message is no longer read |
| 1 | The model and the effort | Launch arguments, session options | One owner: the session options, for new and restored sessions. `--model` is ignored on a restored session, `--reasoning-effort` on 2.x | Both arguments go, and with them `model` and `reasoningEffort` of `AcpRunLaunchRequest` (only Grok read them) |
| 1 | Turn tokens | Per call, turn total | Never both in one session: `hasCallUsage` decides in one place | - |
| 1 | Which prompts a turn holds and when it ends | Two prompt kinds with their own end rules, and the pending prompt, in the session | One rule in `AcpTurnPrompts` | `ActivePrompt`, `PendingProviderPrompt` and `finishTurn` go |
| 2 | Fake Grok for server tests and for the smoke script's tests | Two files, two languages of use | Separate, as today; both learn to read the tool list | - |
| 3 | Nothing new | - | - | Settled |

## Dependency Rules

| From | To | Kind |
| --- | --- | --- |
| `MCP/agent-tools-mcp-method-dispatcher.ts`, `agent-tool-mcp-session-service.ts`, `scoped-agent-tool-mcp-session-authority.ts`, `agent-tools-mcp-host.ts` | `MCP/agent-tools-mcp-tool-list-reads.ts` | Same folder |
| `ACP/session/acp-session-launcher.ts`, `ACP/backend/acp-agent-run-backend-factory.ts`, the Grok and DeepSeek Harness factories | `AgentToolMcpRunToolListReads` from `MCP/agent-tool-mcp-session-authority.ts` | Type; the folder edge exists |
| Grok strategy | `grok-account-usage` parser in `RM/agent-runtimes/usage-limits/grok-usage-limits.ts` | Exists |

Check: `pnpm check:module-cycles`. Forbidden: a Grok name or version in `ACP/` or `MCP/`; the tool server importing agent execution for
this; a version comparison anywhere in the Grok run path.

## Interface Boundaries

| Interface | Change |
| --- | --- |
| `AgentToolMcpRunSessionAuthority` | Also extends `AgentToolMcpRunToolListReads`. Codex and Antigravity keep their narrower ports and see nothing |
| Scoped authority's `nextToolListRead` | Same guards as `describeForRun`: open authority, and the run belongs to the scope |
| `AcpAgentSessionProfile` | `newSessionMeta` → `sessionMeta`; `mcpReadiness` → `toolListReadTimeoutMs` |
| `configSelection` | Second parameter: the open's answer instead of its `configOptions` |
| `AcpAgentSessionProfile` | New optional `interpretSessionUpdate`; `AcpSessionEffect` as under Data Contract |
| `AgentRunBackend.inputCapabilities` | Type unchanged. The ACP backend answers by the turn that runs; `AgentRun` already asks at each claim |
| `AcpRunLaunchRequest` | Loses `model` and `reasoningEffort` |
| `runAcpExtensionRequest` | One method → an ordered, non-empty list; returns the method too. One production caller |

## Target File Mapping

| Path | Change | Responsibility |
| --- | --- | --- |
| `MCP/agent-tools-mcp-tool-list-reads.ts` | Create | The owner above, about 30 lines |
| `MCP/agent-tool-mcp-session-authority.ts`, `agent-tool-mcp-session-service.ts`, `scoped-agent-tool-mcp-session-authority.ts` | Modify | The port; run ID → session ID; drop on close (both close paths of the ledger) |
| `MCP/agent-tools-mcp-method-dispatcher.ts`, `agent-tools-mcp-host.ts` | Modify | Record the read after a successful answer; compose |
| `ACP/acp-agent-session-profile.ts` | Modify | The contract; `AcpMcpServerStatus`, `mcp_status`, `AcpMcpReadinessRequirement` go |
| `ACP/session/acp-agent-session.ts` | Modify | One bounded wait; `hasCallUsage`, set when a usage effect with `reports_model_call` is applied; `applyConfigSelection` takes the open's answer. `joinTurn`, the note, the repeated cancel; the turn's end from `AcpTurnPrompts`. Gets smaller (484 to about 475 lines) |
| `ACP/session/acp-turn-prompts.ts` | Create | The owner above, about 50 lines |
| `ACP/backend/acp-agent-run-backend.ts` | Modify | The capability getter; the append dispatch. The refusal of a start during the agent's own turn stays, for the race: the message then joins that turn |
| `ACP/session/acp-session-launcher.ts` | Modify | Take the read first; meta on new, load and resume; no model or effort in the launch |
| `ACP/backend/acp-agent-run-backend-factory.ts`, `GROK/grok-build-agent-run-backend-factory.ts`, `agent-execution/backends/deepseek-harness/deepseek-harness-agent-run-backend-factory.ts` | Modify | The port's type; hand it to the launcher |
| `GROK/grok-build-session-profile.ts` | Modify | Meta, limit, model and effort options, turn total |
| `GROK/grok-build-prompt-signals.ts` | Modify | One identity per prompt, who started it, the note of a session update and what a note shows |
| `GROK/grok-build-call-usage.ts` | Modify | Ignore an empty call report; build the turn record. Rename to `grok-build-usage.ts`, as it is no longer only calls |
| `GROK/grok-build-mcp-readiness.ts` | Delete | - |
| `agent-execution/backends/deepseek-harness/deepseek-harness-session-profile.ts` | Modify | The two renamed members; `configSelection` reads the options from the answer |
| `RM/acp/acp-agent-launch-profile.ts`, `RM/grok/grok-build-launch-profile.ts` | Modify | No model or effort in the launch; the latter: `grokBuildModelEfforts` |
| `RM/grok/grok-build-capability.ts` | Modify | Minimum `1.0.48`; the help check asks only for what AutoByteus uses: `stdio`, `--no-leader` |
| `RM/acp/acp-discovery-handshake.ts` | Modify | The ordered methods |
| `RM/agent-runtimes/strategies/grok-agent-runtime-strategy.ts`, `usage-limits/grok-usage-limits.ts` | Modify | Both questions; the second parser |
| `agent-execution/domain/agent-run-token-usage.ts` | Modify | `"grok_acp_turn"` in the named kinds; `isUncountedCallsTurn` |
| `token-usage/projections/token-usage-run-record-state.ts` | Modify | Latest runtime, model and reading, as decided above |
| `autobyteus-web/components/settings/token-usage/analytics/TokenUsageAnalyticsView.vue`, `…/token-usage/TokenUsageCostBreakdown.vue`, `components/workspace/usage/TokenUsageMeterPanel.vue`, `stores/tokenUsageMeterStore.ts` | Modify | As decided above; no new text |
| `docs/modules/grok_build_runtime.md`, `agent_tools_mcp_server.md`, `token_usage.md`, `agent_runtimes.md` | Modify | Readiness, restore, model and effort, usage, limits, the two versions, the new minimum |
| `TESTING.md`, test catalog | Modify | The rule of REQ-015; API/E2E owns the wording |
| `RELEASE.md`, `scripts/release_smoke.py` and its tests | Modify | REQ-016; delivery owns the wording of the guide |
| `docs/design-cases.md` | Modify (done) | Case 61; "again" in Case 29 (readers of a new record kind) |

## Legacy Removal Policy And Removal Plan

| Item To Remove | Why | Replaced By |
| --- | --- | --- |
| Holding a message until Grok's own turn has ended (autobyteus-695 for ACP), its two unit tests' expectations and its text in `agent_execution.md` and `grok_build_runtime.md` | Its reason, "cannot take a message into a running turn", is not true of Grok, and a goal can hold a message without end | The message joins the turn |
| `ActivePrompt`, `PendingProviderPrompt`, `finishTurn` in the session | Two rules for one question | `AcpTurnPrompts` |
| Reading `_x.ai/mcp/server_status`, its file, effect, status type, map, waiters and tests | Missing on 2.x; a second source for one fact | The tool list read |
| `ACP_MCP_SERVER_UNAVAILABLE` | Came from that message. The tool server is ours and local, so this early answer was rare; the 15 s failure covers it | `ACP_MCP_SERVER_NOT_READY` with a clearer text |
| `--model` and `--reasoning-effort` in the launch, the two request fields, both words in the help check, the two fakes' help texts (`fake-grok-cli.mjs:11`, `agent-runtimes-fake-cli.mjs:270`, `scripts/tests/fixtures/fake-grok-acp.mjs:15`) and the documented launch line | Ignored on restored sessions, or on 2.x | The session options |
| Accepting Grok 1.0.41 to 1.0.47 | They drop the instructions when the model changes (DEC-015; proven broken on 1.0.41 and 1.0.44, right on 1.0.48) | The existing "update to … or later" message. The fake's default version becomes 1.0.48; recordings keep the version they came from |
| `FAKE_ACP_REPORT_MCP_READY` | The fake claimed what the real Grok does not say | The fake reads the tool list |

Kept compatibility paths: none. `_x.ai/billing` and `_x.ai/account/usage` are two supported vendor versions, not a legacy path.

## Testing

**The real-Grok suite (REQ-015).** New `autobyteus-server-ts/tests/e2e/runtime/grok-runtime/grok-build-real-versions.e2e.test.ts`, gate
`RUN_GROK_VERSIONS_E2E=1`. No account, no quota:

- It installs the newest `stable` and the newest `unified` Grok with the vendor's scripts into two throwaway homes, as
  `probes/grok-channels-probe.sh` does, and prints both versions. A failed download fails the suite; it never skips a version.
- The server under test runs under `env -i` with `GROK_BUILD_COMMAND` at that Grok, `XAI_API_KEY` set to an invented value and
  `GROK_XAI_API_BASE_URL` at the stand-in.
- The stand-in (`tests/support/`) plays `/v1/models` with effort levels, `/v1/chat/completions` (1.x) and `/v1/responses` (2.x) from a list of
  scripted answers, and keeps the requests. `probes/grok-2-agent-runs/agent-session-local-model.mjs` and `model-and-effort.mjs` are working starts.
- Cases: AC-017 to AC-024, AC-026, AC-031 (with the model changed between stop and restore: effort named; effort left alone, once with a new model that offers
  the old effort and once with one that does not), each on both versions; AC-020 goes from one to the other. The team case uses one
  Grok member; a second scripted runtime is not needed.
- It is the proof before the merge, required in this ticket's validation, and again before each tag through the smoke check.

**The fakes.** Both fake Groks answer `session/set_config_option`, which every Grok run now sends; the replaying one
(`fake-acp-agent.mjs`) answers only recorded requests today. The two E2E tests that read `--model` read the model from the recorded
`session/set_config_option` instead; an agent run differs from discovery by its `session/new`, `load` or `resume`. Both fake Groks read the MCP tool list of the session they open, as the real one does, and by default send no
`server_status`. They get a 2.x form: no `server_status`, zero call report, turn totals. The fixtures' README says from which
real version each form was taken.

**Unit, named because they are easy to miss:** a read that comes before the session answer; a reopen while an old promise is
pending; a session closed while waited for; DeepSeek Harness never asks; the usage effect stands before the turn end in a
turn Grok started itself; `hasCallUsage` survives turns and starts false after a restore; the five cases of model and effort; a run fold of 1.x calls followed by a 2.x turn (model, runtime, cleared prompt) and of 2.x turns only;
a Claude result still leaves the latest model and prompt alone. **Pages:** each reader of the table, for a count of 0 with tokens.

**`AcpTurnPrompts` by itself:** a message answered before Grok's own prompt ended; a refused message (error answer) while Grok's prompt runs: the turn ends with that prompt, as failed; two messages;
the next prompt announced before the last answer, with its note coming before and after that answer; a repeat of the same announcement; an agent without prompt signals (DeepSeek Harness).
`acp-self-started-turn-input.test.ts`: the refused start joins the running turn; a later message doesn't overtake it; the turn that ended in between.

**Turns Grok starts itself.** Session replays with the real frames and names of 2.x, taken from `self-started-turns-2x.txt`: after the turn; during the turn;
two close together; stopped; a message that waited; the same with Stop (two `session/cancel`, the turn ends interrupted). **A goal:** three turns in a row, each with its note and end;
a message that joins, after which the goal goes on; Stop alone; Stop with one and with two joined messages; an empty turn. **Watched output:** its note. Each ends `ready`, with the note shown once,
the next message running, and the total of every prompt recorded. The name rule by itself: every name in both evidence files, and an invented kind (`new-kind-<uuid>`), which must work too.
The note texts: each row of the table, also an objective of several lines. Controls: another uuid closes nothing; a `user_message_chunk` of the client's prompt
gives no note; on 1.x the hand-over of one batch stays, and a Stop there doesn't cancel the prompt handed over. Both real Groks in the suite: the
command after the turn, with its note, its end and a next message; a message that waited. On 2.x also a goal (the local model calls `CreateGoal`): note, end, a next message, Stop;
and watched output with its note. **A message during Grok's own turn, through the server:** on both versions in the middle of its reaction to a command, with and without Stop; on 2.x in the middle of
a goal of several turns, then two messages, each answered before Grok's next own turn, and the goal goes on. Working cases: `join-own-turn-prototype.patch`. The suite also fails when any turn stays open at its end, whatever its name. The fakes get the 2.x form of these frames.

**The release smoke check (REQ-016).** Today's signed-in Grok rows stay and print the version. Added: the real-Grok suite's two
versions as rows of their own. They cost no quota.

**The first signed-in 2.x run** (DEC-013 before the merge, otherwise the smoke check's signed-in row; `RELEASE.md` names it): a turn with one
tool call. Passed when the agent follows a marker in its instructions, the tool ran, and the recorded tokens equal Grok's
`turn_completed` total.

## Concrete Examples

```json
{"ingestion_kind":"grok_acp_turn","usage_scope":"per_turn","reports_model_call":false,"input_token_semantic":"gross_includes_cache",
 "reported_input_tokens":200,"cache_read_input_tokens":80,"reported_output_tokens":40,"reported_total_tokens":240,"latest_prompt_tokens":null}
```

Avoid: `if (version.major >= 2) skipReadiness()`. The agent would start without its tools when the server can't be reached, and the next
Grok version would need another branch.

## Change Sequence

1. The stand-in and the suite's first case, run against the unchanged code: 1.x passes, 2.x fails (AC-028).
2. Tool list read, launcher, session, profiles, removal. 3. Meta on restore. 4. Effort. 5. Usage. 6. Limits.
7. The rest of the suite, fakes, documents, smoke check.

## Key Tradeoffs

- The tool list read proves that Grok got the list, not that it keeps it. In the probes the first request always offered the
  tools. The suite checks exactly that on each new version.
- On 2.x a long turn's estimated cost can be too high, because its price step comes from the whole turn (FU-004).
- The suite downloads two Groks (about a minute). It needs the network, so it is gated and not in the quick checks.

## Risks

- **Signed-in 2.x and instructions.** The vendor refuses an agent's instructions in its SDK for outside accounts. For ACP it documents
  them, without a condition, and with an API key they work. With a signed-in account nobody has seen it. The first signed-in run
  shows it; a refusal stops the beta.
- **2.x plan usage limits:** the scale of `usedPercent` is proven only before the tag (U-3). On a scale to 1, the page would show about 99% left.
- The vendor changes 2.x often. The suite always takes the newest, so a change shows there first, at the latest before a tag.
- 2.x starts a background service and is slower to start. The 15 s count only after the session has opened, whose own limit is
  unchanged.
- A run whose stored model Grok no longer offers now fails to start, with Grok's message, where 1.x ran on silently with another
  model. The user picks another model for the stopped run.

## Design Walk

Walked again for SR-017, only for UC-018's turns that Grok starts itself: with frames from the real versions (seventeen cases on 2.0.25, eleven on 1.0.116), and the message during such a turn
through the real server with a prototype of this design. The walk for SR-016 took the probe's own sending for AutoByteus's and missed that `AgentRun` holds the message (AR-010).
The walk for SR-015 knew only background commands and so missed goals (AR-009). The one before it had called these signals proven from a recording in which
every ID was replaced by the same `<id>`.

| UC-018, a goal on 2.x | Frames | Result |
| --- | --- | --- |
| Starts after the user's turn | `remote-turn-U2`, not a bare uuid, state `ready` → a provider turn with identity U2 | Opens |
| Note | `user_message_chunk` for `notifications-goal-U2` → identity U2, the active prompt → `Continuing the goal: finish the job` | Shown once |
| End, then the next one 6-18 ms later | `turn_completed notifications-goal-U2` → equal → `ready` at once; `remote-turn-U4` opens the next | Two turns |
| Empty turn | Starts and ends as `remote-turn-U11`, no text, no total | Opens and ends, no note, no tokens |
| A message in the middle of a goal's turn, through the server | `claimNext` → append → `joinTurn` → `session/prompt`; U5 (Grok's) ends, one message unanswered, so the turn stays; U7 (the message) runs, is answered → over; `remote-turn-U8` opens the next turn | Answered next in 36 of 36; the goal goes on |
| Two messages in one turn | Both queued; run one after the other; the turn ends with the second answer | Pass |
| The message arrives as the turn ends | `joinTurn` false → back to its place → the next turn, or a start Grok runs after its own prompt | Pass |
| A message sent at the goal's start | Input turn takes U2 (Grok's), shows its note; U2 ends; takes U4 (bare uuid); response ends it; `remote-turn-U5` opens a new turn | The message is answered, the goal goes on |
| Stop, nothing waiting | `session/cancel` → U2 ends `cancelled` → interrupted, `ready` | No further goal turn in 6.6 s |
| Stop with messages in the turn | `session/cancel` → U2 ends → U4 runs while `cancelling` → `session/cancel` again → answered `cancelled`; the same for a second message | Interrupted, `ready`; no further goal turn. One message on both versions, two on 2.x |

The whole design, walked earlier:

| Walk | Result | What Changed |
| --- | --- | --- |
| UC-013, 014, 021 on both versions | Pass | - |
| UC-015 reopen after a tool change | Fixed | The promise is taken before the new process; a pending one from a failed attempt is reused, so none piles up |
| UC-016 | Fixed | The meta goes with load and resume too |
| UC-017: unreachable, slow, early end, run ended while waiting | Pass | Teardown rejects the wait; the promise itself never rejects, so nothing is left unhandled |
| UC-015 to 018, effort and model | Fixed | 2.x ignores the effort argument; restored sessions ignore the model argument (AR-002); the old model's effort must not survive a model change (AR-006) |
| UC-015 on the oldest accepted Grok | Fixed | 1.0.41 lost the instructions on a model change; the minimum is 1.0.48 |
| UC-019 on 1.x, 2.x, after restore, stopped, self-started turn, up to the pages | Fixed | The readers (AR-001) |
| UC-020 | Pass; scale open (U-3) | Weekly and monthly plans read; incomplete and unknown answers give no number |
| UC-022, 023 | Pass | DeepSeek Harness: `null` and `undefined` as today, and its option list unchanged |
| Overlap, dependencies, inventory, claims | Pass | The second way for model and effort removed, with its help check (AR-004) |

## Guidance For Implementation

- Reproductions: the probes under `probes/grok-2-agent-runs/`, for example
  `env -i PATH=/usr/bin:/bin HOME=<new folder> XAI_API_KEY=fake-key NOAUTH=1 node agent-session-local-model.mjs <grok> <folder> 25`.
- Never use `~/.grok`, the installed `grok` or the shell's real `GROK_API_KEY`: always `env -i` and a throwaway home.
- `probes/grok-2-agent-runs/session-options.mjs` shows every model and effort case against a real Grok.
- `probes/grok-2-agent-runs/model-state-sources.mjs` shows where each answer names the efforts and defaults.
- Discovery keeps its own launch; it names no model and no effort today.
- Keep `acp-agent-session.ts` and the other touched files under 500 lines.
- `planUsage`: the parser follows the recorded answer. The fixture uses invented numbers (for example 37.5 used), never the user's. Test: weekly,
  monthly, used up with pay-as-you-go on, `partialFailure` set, each missing field, unknown period. Update the Grok row in
  `docs/modules/agent_runtimes.md`.
- SR-017: `probes/grok-2-agent-runs/join-own-turn-prototype.patch` is a working prototype of the turn rule, the join and the server cases. It is a probe, not finished code: it lacks the 2.x note
  (`prompt_notice`), the documentation and the changed unit tests. Change `docs/modules/agent_execution.md` (the paragraph "A runtime that cannot take a message …") and `grok_build_runtime.md` ("Held input").
- SR-016: `probes/grok-2-agent-runs/self-started-turns.mjs` shows every case against a real Grok; its first lines name the cases. No list of name kinds in the code. Keep the `session/cancel` repeat in the session, not in the
  profile; a failed repeat must not raise an unhandled rejection. Correct `docs/modules/grok_build_runtime.md`, "Turns Grok starts itself": the names, the note, the gap,
  and the first half of its "Not covered".
