# Design Spec — the router's pick at a usage limit (autobyteus-771)

- Revision `SR-001` (draft: data contract first; the rest of the design follows the founder's review of this contract and DEC-002/003)
- Base `origin/personal` `a3492e07f0`; evidence `investigation-notes.md` G-01…G-05 and below (G-06…G-09).

## Use cases

- UC-001 A run the person is in, or any run, hits its usage limit with Model Routing **on**: its card proposes the router's pick, preselected; the person taps Switch (or picks another, or Continue).
- UC-002 The same with Model Routing **off**: the card proposes today's history pick (unchanged behaviour).
- UC-003 Any other failed turn: Switch model preselects today's history pick (unchanged).

## Data Contract

| Record / Message | Stored Where / Boundary | Field | Change | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- | --- |
| **Switch proposal** (new) | `<appData>/model-routing/proposals_*.jsonl` (append-only, sealed like the switch records, kept 90 days) | `at`, `agentRunId`, `turnId`, `agentDefinitionId` | new | which failed turn it is for | proposal listener (replaces the automatic switch listener), only while Model Routing is on | `switchProposal` query |
| same | same | `from {runtimeKind, llmModelIdentifier}` | new | the launch that hit the limit | same | the card, the router's later requests |
| same | same | `proposal {runtimeKind, llmModelIdentifier, llmConfig \| null} \| null` | new | what the card preselects; null when nothing is usable | same | the card |
| same | same | `proposedBy` (`model_router` \| `agent_history` \| `node_fallback` \| null), `reason`, `routerFailure` | new | who proposed and why; why the router could not | same | the card (shows who and why) |
| **`switchProposal(agentRunId, turnId)`** query (new) | server → web (desktop and phone) | `status` (`asking` \| `ready` \| `none`), `proposal`, `proposedBy`, `reason`, `routerFailure` | new; **replaces `fallbackLaunchSuggestion`** (clean cut) | `asking` while the router is being asked (≤ 40 s); `ready` with the stored proposal, or, while Model Routing is off and for other failures, today's history pick computed on demand (not stored) | `SwitchProposals` service | `TurnFailureSwitchPicker` (polls every 3 s while `asking`, up to 45 s) |
| `submit_runtime_switch` (router → server) | tool | `requestId`, `runtime`, `model`, `reason` | **+ optional `settings`** (DEC-002) | the model settings to propose (e.g. thinking level), checked like any launch | the router | proposal |
| **Switch record** (646 C-2) | `<appData>/model-routing/switches_*.jsonl` | `chosenBy` | **+ `person`** | the person's tap switched | `FailedTurnContinuation` after a switch on a usage-limit card, while Model Routing is on | the router's next switch requests ("earlier switches") |
| same | same | **`proposedBy`, `accepted`** (new, optional) | new | who proposed; whether the person took the proposal unchanged | same | the router's requests ("you proposed X; the person chose Y") |
| Run switch | — | the automatic switch on `usage_limit_reached` | **removed** (DEC-001) | nothing switches without the person's tap | — | — |
| Router instructions | built-in template | "Switch requests" section | **reworded** | the answer is a proposal the person confirms | template | router |

- Identities: a proposal is keyed by (agentRunId, turnId); the latest line wins. A switch record is written once per tap that switched.
- Lifecycle: `usage_limit_reached` (on) → asking (in memory) → proposal written (router answer, or history after 40 s / router failure) → the person taps (switch record) or Continues or ignores it. A restart while asking leaves no record: the card shows today's history pick (`ready`, computed), no re-ask.
- Model Routing off: nothing is written (675: off = before 646); the card's pick is computed on demand.

### Examples

```json
{"at":"2026-12-14T10:00:30Z","agentRunId":"run_a","turnId":"turn_7","agentDefinitionId":"computer-use-operator","from":{"runtimeKind":"codex_app_server","llmModelIdentifier":"gpt-6.1-terra"},"proposal":{"runtimeKind":"claude_agent_sdk","llmModelIdentifier":"claude-sonnet-5","llmConfig":{"reasoning_effort":"high"}},"proposedBy":"model_router","reason":"This agent ran well on Sonnet before and Claude has limit left.","routerFailure":null}
```
Query while asking: `{"status":"asking","proposal":{"runtimeKind":"claude_agent_sdk","llmModelIdentifier":"claude-opus-5","llmConfig":null},"proposedBy":"agent_history","reason":"most used by this agent in the last 30 days","routerFailure":null}` (today's pick shown meanwhile).
Switch record after the tap: `{…,"chosenBy":"person","proposedBy":"model_router","accepted":true,"to":{"runtimeKind":"claude_agent_sdk","llmModelIdentifier":"claude-sonnet-5"},"outcome":"switched"}`

### Data Contract Validation

| Case | Walk | Served? |
| --- | --- | --- |
| V1 on, router answers in 12 s | card opens `asking` (history preselected, "Asking the Model Router…") → proposal written → poll gets `ready` → router's pick preselected with its reason → tap → switch record `chosenBy: person, proposedBy: model_router, accepted: true` | Yes |
| V2 on, router silent 40 s | proposal `proposedBy: agent_history`, `routerFailure` → card shows history pick and "The Model Router didn't answer" | Yes |
| V3 on, the person picks another model | switch record `accepted: false`; the next switch request tells the router | Yes |
| V4 on, router proposes settings (thinking high) | settings checked like any launch; preselected with the model; switched with them | Yes (DEC-002) |
| V5 on, a delegated copy hits its limit while the person is away | it waits at its card (no automatic switch); proposal is ready when he opens it | Yes (DEC-001) |
| V6 desktop and phone open the same card | both read the stored proposal; the first tap claims; the second gets "already continued" (existing claim) | Yes |
| V7 server restarts while asking | no record, nothing pending → `ready` with the computed history pick | Yes |
| V8 off | nothing stored; Switch model preselects the history pick (today) | Yes |
| V9 a failure that is not a usage limit | history pick (today), no router call | Yes |
| V10 on, router not set / its own model exhausted | proposal `agent_history` with `routerFailure` | Yes |

- Checks against the code: G-02/G-03 (picker and suggestion), G-06 (`ContinueSwitchTo` already carries `llmConfig`), G-07 (the continuation claims the failure, shared with the automatic switch today), G-08 (switch record fields), G-09 (`ModelRouter.requestSwitch` exists).
- Contract changes the validation caused: the proposal is stored (V6: phone and desktop must show the same pick without asking the router twice); `accepted` added so the router learns from the person's choice (V3).
