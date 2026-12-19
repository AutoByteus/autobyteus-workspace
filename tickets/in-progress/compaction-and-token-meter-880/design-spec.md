# Design Spec

## Solution And Approval Basis

- Current solution revision ID: SR-002
- Approved requirements baseline: SR-001, approved by the Solution Designer within the direction (user informed, 2026-12-19)
- Behavior-defining supplements: None
- User approval of the design: `Not required`
- Design status: `Ready`
- Canonical investigation notes: `investigation-notes.md`
- Authorities read: `references/design-principles.md`, root `DESIGN.md`, `autobyteus-server-ts/docs/design/data_migration_guideline.md` (sections 1 to 4), 2026-12-19
- Project design-principle conflicts: None

## Current-State Read

Compaction and the meter are two independent problems that share only the moment "a compaction completed".

- **Compaction** (`autobyteus-ts`): `CompactionThresholdGate` decides when, `WorkingContextMessageWindowPlanner` what to keep, `CompactionSummarizer` writes the summary, `WorkingContextCompactionOutputValidator` accepts, `MemoryManagerCompactionCoordinator` settles a failure, `PendingCompactionExecutor` runs it and words the message. The owners are right; one limit in the validator is wrong, and the failure's wait is not told.
- **Meter**: the server folds usage events into one record per run and sends the saved summary inside the event. The page keeps two projections of it: run summaries (agent and Org streams) and Team member summaries plus the Team total (Team stream). One shared seen-set filters both.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Large`
- Size rationale: four areas (native core, server, two stream contracts, web) and about 45 files with tests and docs; each single change is small
- Architectural risk: `High`
- Risk rationale: a new stored column and a required field in two strict stream contracts; a changed acceptance rule for replacing an agent's history
- Escalation trigger: a need to change the trigger, target, reserve or growth formulas, or a total or cost that changes with the compaction fact

## Architecture Investigation Evidence

| Source | Reference | Observation | Decision Supported | Uncertainty |
| --- | --- | --- | --- | --- |
| Probe | `probes/README.md` | Failing cases compact with the limit at the trigger | D-1 | Real provider count may differ (R-001) |
| Probe | `probes/README.md` | One seen-set per stream makes both orders right | D-4 | - |
| Code | `compaction-threshold-gate.ts:62-100` | After a success, a first reading at or above the trigger suppresses further proactive attempts | D-1 cannot loop | - |
| Code | `token-usage-run-record-state.ts` `applyTokenUsageContribution` | It merges runtime, model and quality identity of every observation it applies | D-5: the compaction fact does not go through it | - |
| Code | `autobyteus-stream-event-converter.ts:180` | Native `observed_at` is the emission time, not the pipeline time | D-5: the fact does not move `latestObservation` | - |
| Code | `claude-session-token-usage.ts:80` | Claude's turn-end result carries no reading | D-5: "cleared by the next reading" | - |
| Code | `team-run-event.ts:58`, `agent-org-run-event.ts:20` | Root streams carry status and usage, not compactions | D-5: the fact travels as a usage event | - |

## Intended Change

| ID | Decision |
| --- | --- |
| D-1 | Accept a `normal` result when its calibrated request is **below the trigger**; code `post_compaction_not_below_trigger`, message with both sizes |
| D-2 | The failed episode stores the prompt size of the next attempt; the settled outcome carries it and the executor's message states it |
| D-3 | A failed summary attempt logs the validation message of `invalid_summary` |
| D-4 | One seen-set per stream entry point; TPS recorded on the first delivery only; a Team event that adds nothing leaves the Team total alone |
| D-5 | "Compacted since the latest reading" is a stored fact of the run's usage record, written by the server |
| D-6 | The stream that feeds a card reads its loaded summaries again after a (re)connect |

## Change Scope (Mandatory)

- In scope: UC-001, UC-002, UC-004, UC-006, UC-007, UC-008. Areas: native compaction acceptance, failure text and log; the server's usage record and its summary contracts; the web meter's store, panel and reconnect read.
- Derived consumers of the run summary: the two stream contracts, GraphQL, the web mapper and types, the empty Team summary, the panel (each gets the field); statistics, analytics and task trees (no field: they show totals); the frozen migration copies (unchanged by rule; the column has a default).
- Deliberately left alone: planning formulas, summary prompts and attempt counts; `no_recent` and `partial` limits; the held and `cannot_fit` messages; the compaction card and its contract; `peerRun` reads; the other runtimes' notes.
- Follow-ups: F-001

## Terminology

- **Reading**: the prompt size a model call reported, with its window and threshold.
- **Compaction fact**: `compacted_since_latest_prompt`.

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Path (Evidence) | Target Path | Spines |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | observation → gate → executor → plan → summarize → validate (`> target` rejects) → commit | Same; validate rejects only `≥ trigger` | DS-001 |
| UC-002 | Changed | validate fails → `settleFailedAttempt` → episode with the failed size → message with a code | Episode and outcome carry the next attempt's size; the message says it | DS-002 |
| UC-003 | Passing through | `held` → user message → retry | Same | DS-002 |
| UC-004 | Changed | call → fold → agent and Team stream → one seen-set → first projection only | Each entry point updates its own projection | DS-003 |
| UC-005 | Passing through | call → fold → agent/Org stream → run summary → (standalone) roll-up fetch | Same | DS-003 |
| UC-006 | Changed | compaction status on the member's stream → page mark | compaction status → usage record → summary → every card | DS-004 |
| UC-007 | Changed | reconnect → snapshot → file changes only | reconnect → snapshot → also the loaded summaries | DS-005 |
| UC-008 | Changed | attempt fails → code in the log | code and the failed check | DS-006 |

## Relevant Supplemental Task Artifacts

| Artifact | Purpose | Related IDs | Relationship | Status |
| --- | --- | --- | --- | --- |
| `probes/` | Reproductions | AC-001, AC-003, AC-004, AC-006 | Start of the regression tests | Current |

## Task Design Health Assessment (Mandatory)

- Change posture: `Bug Fix` with a small `Behavior Change`
- Current design issue found: `Yes`
- Structural triggers that fire:
  - One fact with several holders (Principle 10): "the compaction is newer than the reading" lives in a page mark, although the reading's owner is the server's usage record. Response: move it to that record and remove the mark.
  - A shared structure with a second consumer (Principle 14): `seenUsageKeys` was written for one delivery per event and now serves two projections. Response: one set per entry point.
- Deliberate deviations: None
- Root cause classification: compaction `Local Implementation Defect` (the limit checks the planner's goal instead of the purpose); meter `Shared Structure Looseness` and `Boundary Or Ownership Issue`
- Refactor needed now: `No`, apart from the removal of the mark
- Evidence: `investigation-notes.md`
- Design response: D-1 to D-6
- Intentional deferrals and residual risk: the reason of the invalid cached replies stays unknown until the next case is logged

## Data Contract (Mandatory)

- Contract location: this section; `autobyteus-server-ts/docs/modules/token_usage.md` after implementation
- Shown to the user: my message of 2026-12-19, for information; no answer needed

| Record / Message | Stored Where, Or Boundary | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- |
| Usage record of an agent run | `token_usage_run_records` | `compacted_since_latest_prompt` BOOLEAN NOT NULL DEFAULT false | A compaction completed after the latest reading, so the reading is from before it | The usage fold | Summary builder |
| Run summary | Agent presentation and Team stream contracts; GraphQL `TokenUsageRunSummary` (`compactedSinceLatestPrompt`) | `compacted_since_latest_prompt`, required boolean | Same | Summary builder | Web mapper, panel |
| Usage observation | Inside the server; on the wire an ordinary `TOKEN_USAGE_UPDATED` | `ingestion_kind: "compaction_completed"` | A compaction of this run completed. `reports_model_call: false`, no tokens, no reading, `output_throughput: null` | Enrichment transformer | Usage fold |

- Identities: one record per `run_id`. The observation's `idempotency_key` and `usage_event_id` are `<run_id>:compaction_completed:<operation>`; the operation is `compaction_operation_id` (native) or `provider_event_id`, else `boundary_key` (Claude). Without any, no observation is made.
- Invariants and lifecycle: false for a new record. True only when the record has a reading. An applied non-null reading sets it false. Nothing else changes it. Setting it changes only `revision`, `persistedAt`, the digests and the field itself: not totals, cost, counts, quality flags, identities, `latestObservation` or the reading.
- A roll-up shows the fact of the run's own record, like the reading.
- Examples:

```json
{"latest_prompt_tokens": 245776, "compacted_since_latest_prompt": false, "revision": 41}
{"latest_prompt_tokens": 700080, "compacted_since_latest_prompt": true,  "revision": 58}
{"latest_prompt_tokens": null,   "compacted_since_latest_prompt": false, "revision": 3}
```

### Data Contract Validation

| UC ID | Flow Step | Reads | Writes | Served? |
| --- | --- | --- | --- | --- |
| UC-006 | Compaction completes, reading exists | the record | true, revision + 1 | `Yes` |
| UC-006 | Same event again | digests | nothing | `Yes` |
| UC-006 | No record or no reading yet | the record | nothing | `Yes`: suppressed |
| UC-006 | Reload; a window that did not show the member | GraphQL summary; Team stream event | nothing | `Yes` |
| UC-004 | Next call | the record | reading, false | `Yes` |
| UC-004 | Next call's `observed_at` is before the pipeline handled the compaction | `latestObservation` | reading, false | `Yes`: the fact does not move `latestObservation` (changed during validation) |
| UC-004 | A native summary call, or Claude's turn-end result | the record | tokens, no reading | `Yes`: the fact stays |
| UC-007 | Read after a reconnect | GraphQL summary | nothing | `Yes` |
| UC-005 | Roll-up with delegated copies | own record | nothing | `Yes` |

- Checks run: code reading against the fold, the adapters and the strict schemas. Codex's reading-only save already takes this way (no tokens, no model call).
- Contract changes the validation caused: `latestObservation` is not moved; the fact is applied by its own function, because the general one merges model and quality identities.

## Persisted Data / State Transition Decision (Mandatory)

- Stored subject: `token_usage_run_records`, one row per agent run
- Change: one added column with a constant default
- Normal reader/writer: Prisma through `token-usage-run-record-codec.ts`
- Decision: `Migration Required`, an additive schema migration only
- Rationale: the fact cannot be computed from stored data, and false is right for rows that never learned of it. No row is rewritten.
- Supports: REQ-006, REQ-008, AC-010

### Migration Plan

- Trigger and owner: startup, Prisma migrations: `prisma/migrations/<next timestamp>_token_usage_compacted_since_latest_prompt/migration.sql`:
  `ALTER TABLE "token_usage_run_records" ADD COLUMN "compacted_since_latest_prompt" BOOLEAN NOT NULL DEFAULT false;`
- Completion marker, restart safety, recovery: Prisma's own ledger and the existing startup handling
- Validation before runtime: the new column is added to `RUN_COLUMNS` in `token-usage-current-schema-readiness.ts`

| Guideline question | Answer |
| --- | --- |
| 1 Need | A new fact needs a place; no old data can supply it |
| 2 Availability | Same as every schema migration at startup; constant time |
| 3 Source and target | One source shape: the table as the current migrations leave it. No JSON shape changes |
| 4 Disposition | Every row kept, value false |
| 5 Commit and retry | One statement, Prisma's ledger |
| 6 Current-only boundary | No old-shape reader. The frozen copies under `app-data-migrations/frozen` stay as they are and rely on the default |
| 7 Cost | No row rewrite, no trace read |
| 8 References | None |
| 9 Evidence | A migration spec in the form of `token-meter-context-readings-migration.test.ts`: released rows keep every value, the new column is false, the repository reads them |
| 10 Lessons | Precedent `20261009120000_token_meter_context_readings`; reviewed by the architecture reviewer |

## Data-Flow Spine Inventory

| Spine | Scope | UC | Attached At | Start | End | Governing Owner | Why |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | UC-001 | - | Prompt observation | Committed history | `PendingCompactionExecutor` | The acceptance rule |
| DS-002 | Return-Event | UC-002, UC-003 | DS-001 at validate/settle | Failed attempt | Card, error text, next attempt | `MemoryManagerCompactionCoordinator` | Next attempt known and told |
| DS-003 | Primary | UC-004, UC-005 | - | Model call usage | Card and Team total | Server: `TokenUsageRunAccumulator`; page: `tokenUsageMeterStore` | Every delivery counts where it belongs |
| DS-004 | Return-Event | UC-006 | DS-001 at commit (native); Claude's boundary | Completed compaction | Note on every card | `TokenUsageRunAccumulator` | The fact belongs to the record |
| DS-005 | Bounded Local | UC-007 | DS-003 at each stream service | Snapshot applied | Summaries read again | The stream service | Missed events |
| DS-006 | Bounded Local | UC-008 | DS-001 at summarize | Invalid reply | Log line | `CompactionSummarizer` | Cause visible |

## Primary Execution Spine(s)

- DS-001: `LlmPhase → PendingCompactionExecutor → Planner → CompactionSummarizer → AcceptedCompactionBuilder → OutputValidator → Committer`
- DS-003: `runtime backend → AgentRunEventPipeline (enrichment → persistence/fold) → agent stream | Team stream | Org stream → tokenUsageMeterStore → useTokenUsageWorkspaceScope → TokenUsageMeterPanel`

## Return Or Event Spine(s)

- DS-002: `OutputValidator throws → Executor.settleFailure → Coordinator.settleFailedAttempt (episode + outcome) → Executor message → status event and diagnostic → card`; later `observation → Gate (retry size reached?) → new operation`
- DS-004: `COMPACTION_STATUS completed → enrichment transformer appends the observation → fold → summary in TOKEN_USAGE_UPDATED → DS-003's streams → panel note`

## Bounded Local / Internal Spines

- DS-005, at `AgentStreamingService` (standalone run), `TeamStreamingService` (its members and total), `agentOrgStreamingService` (its members): `snapshot applied → rereadLoadedTokenUsage → GraphQL → store (higher revision wins)`
- DS-006, at `CompactionSummarizer.attempt`: `parse fails → observation with the check's message → reporter log`

## Spine Narratives (Mandatory)

| Spine | Narrative | Subjects | Owner | Off-Spine |
| --- | --- | --- | --- | --- |
| DS-001 | The plan still aims at the target. The result is measured once more and kept when it is below the trigger, because then the next prompt really leaves the compaction range | plan, summary, accepted context | Executor | size estimate |
| DS-002 | The gate owns "when again": it computes `min(observed + ceil(0.10·T), input budget)`. The coordinator stores it and returns it; the executor only words it | episode, outcome | Coordinator | - |
| DS-003 | The server saves and numbers every summary. Each page entry point drops only its own repeats and feeds its own projection; the revision keeps order | summary, revision | Accumulator, store | TPS |
| DS-004 | A completed native or Claude compaction becomes one observation in the usage stream, right after the status event. The fold sets the fact; the next reading clears it | record | Accumulator | - |
| DS-005 | After a snapshot, summaries already loaded are read again; what is not loaded is read when a card needs it, as today | summary | Stream service | - |
| DS-006 | The fixed text of the failed check goes to the log | attempt | Summarizer | privacy |

## Spine Actors / Main-Line Nodes

Gate, coordinator, executor, planner, summarizer, validator, committer; enrichment transformer, accumulator, fold; stream services, meter store, panel.

## Ownership Map

```text
CompactionThresholdGate (autobyteus-ts/src/memory/compaction/compaction-threshold-gate.ts; existing, modified)
- Decides: when an automatic attempt starts. Now: compares growth since the failed size. After: also computes the next size, and compares with it
- Holds or writes: nothing (episode in, episode out)
- Used by: DS-001 start, DS-002
- Does not own: what a failure means for the turn (coordinator)

MemoryManagerCompactionCoordinator (autobyteus-ts/src/memory/memory-manager-compaction-coordinator.ts; existing, modified)
- Decides: continue, hold or end after a failure
- Holds: the pending operation, the latest budget, the episode. Now `failedAtObservedPromptTokens`; after `retryAtObservedPromptTokens`
- Returns: after: `{ kind: 'failed_continue', nextAttempt }`, `{ kind: 'held' }`, `{ kind: 'cannot_fit' }`
- Does not own: wording

PendingCompactionExecutor (.../pending-compaction-executor.ts; existing, modified)
- Decides: the order of one attempt and the text of its failure
- Publishes to: status reporter, the turn loop (outcome)

WorkingContextCompactionOutputValidator (existing, modified)
- Decides: whether a result may replace the history. After: `normal` must be below the trigger

CompactionSummarizer, CompactionRuntimeReporter (existing, modified)
- After: the attempt observation and its log line carry `reason` for `invalid_summary`

TokenUsageEventEnrichmentTransformer (autobyteus-server-ts/.../token-usage-event-enrichment-transformer.ts; existing, modified)
- Creates: after: the compaction observation, through `compaction-completed-observation.ts`
- Does not own: the fact (fold)

foldTokenUsageObservation and token-usage-run-record-state.ts (existing, modified)
- Decides: what an observation changes. After: sets and clears the compaction fact
- Holds or writes: the record, through the accumulator's transaction

tokenUsageMeterStore (autobyteus-web/stores/tokenUsageMeterStore.ts; existing, modified)
- Holds: run summaries, Team member summaries, Team totals, TPS. After: two seen-sets; no compaction marks
- Does not own: when to read again after a reconnect (stream services), the compaction fact (server)

tokenUsageReconnectRead.ts (autobyteus-web/services/agentStreaming/; planned)
- Decides: which loaded summaries one connected stream reads again
- Holds: nothing
- Used by: the three stream services, DS-005
```

## Thin Entry Facades / Public Wrappers (If Applicable)

`MemoryManager.settleFailedCompactionAttempt` forwards to the coordinator, as today.

## Off-Spine Concerns Around The Spine

| Concern | Spine | Serves | Responsibility | Why | Risk On Main Line |
| --- | --- | --- | --- | --- | --- |
| Compaction observation builder | DS-004 | Enrichment transformer | Maps a completed status of the two runtimes to the observation | Two payload shapes | Runtime details in the transformer loop |
| TPS | DS-003 | Meter store | Latest TPS | Recorded once | A late copy of an older event shows an old speed |

## Existing Capability / Subsystem Reuse Check

| Need | Search Terms | Places | Found | Decision | If New, Why |
| --- | --- | --- | --- | --- | --- |
| Store the compaction fact | `latest_prompt_tokens`, `compaction` | server, contracts, web | `token_usage_run_records`; page mark `tokenUsageCompactionMarks.ts` | `Extend` the record, remove the mark | - |
| Re-read after a reconnect | `applyAgentStreamSnapshot`, `AgentRunReadSubject` | web services | file changes re-read in `agentStreamSnapshotApplication.ts` | `Create New` beside it | That function serves one agent's view; Team and Org roots need the same read |
| Number format | `toLocaleString('en-US')` | autobyteus-ts | private one-liner in `agent/loop/turn-failure-messages.ts` | Inline in the executor | Importing it would point from memory to the loop |

## Main Domain Subject Naming Check

| Subject | Name | Natural? | Same Everywhere? | Drift Risk | Action |
| --- | --- | --- | --- | --- | --- |
| The fact | `compacted_since_latest_prompt` / `compactedSinceLatestPrompt` | `Yes` | `Yes` | Low | Follows `latest_prompt_tokens` |
| Error code | `post_compaction_not_below_trigger` | `Yes` | `Yes` | Low | Replaces `post_compaction_target_exceeded` everywhere |
| Episode field | `retryAtObservedPromptTokens` | `Yes` | `Yes` | Low | Replaces `failedAtObservedPromptTokens` |

## Ownership Overlap Check (Mandatory)

| Pass | Item | Owners | Verdict | Reason | What Changes |
| --- | --- | --- | --- | --- | --- |
| 1 | "The reading is from before a compaction" | page mark; usage record | `One owner` | The record owns the reading | Mark removed |
| 1 | Runtimes that get the note | panel (`TokenUsageMeterPanel.vue:279`); observation builder | `One owner` | The builder | Panel condition removed |
| 1 | Next attempt's size | gate; message | `One owner` | Gate computes, the message receives it | Outcome carries it |
| 1 | "This event was seen" | one set, two projections | `Separate owners` | Each stream can repeat its own events; a change to Team delivery touches only the Team set | Two sets |
| 1 | "The event adds nothing to totals" | server `tokenUsageObservationContributes`; Team total in the store | `Separate owners` | The page decides only about its provisional sum, from the event's own zero delta | Condition in `applyTeamTokenUsage` |
| 2 | Upper limit of a result | planner target; validator | `Separate owners` | A goal for what to keep, and a limit for what is useful; the target formula can change alone | Validator uses the trigger |
| 2 | None new | - | - | - | - |

## Ownership Boundaries

The fold is the only writer of the record. The page never derives the compaction fact from a compaction card. Stream services read summaries only through the meter store.

## Boundary Encapsulation Map

| Boundary | Encapsulates | Callers | Forbidden Bypass | If Too Thin |
| --- | --- | --- | --- | --- |
| `MemoryManager` | coordinator, gate | executor | executor reading the episode | Extend the outcome |
| `TokenUsageRunStore.recordObservation` | accumulator, fold, repository | persistence transformer | another writer setting the column | Add an observation kind |
| `tokenUsageMeterStore` | summaries, seen-sets | handlers, services, scope | writing summaries from a service | Add a store action |

## Dependency Rules

| From | To | Used By | Rule |
| --- | --- | --- | --- |
| `pending-compaction-executor.ts` | `memory-manager.ts` (type) | DS-002 | `Allowed` (exists) |
| `memory-manager-compaction-coordinator.ts` | `compaction-threshold-gate.ts` | DS-002, next size | `Allowed` (exists) |
| `compaction-summarizer.ts` | `compaction-summary-parser.ts` | DS-006, error class | `Allowed` (exists) |
| `token-usage-event-enrichment-transformer.ts` | `compaction-completed-observation.ts` | DS-004 | `Allowed` (new) |
| `compaction-completed-observation.ts` | `domain/agent-run-event.ts`, `runtime-management/runtime-kind-enum.ts` | DS-004 | `Allowed` (new) |
| `agentStreamSnapshotApplication.ts`, `TeamStreamingService.ts`, `agentOrgStreamingService.ts` | `tokenUsageReconnectRead.ts` | DS-005 | `Allowed` (new) |
| `tokenUsageReconnectRead.ts` | `stores/tokenUsageMeterStore.ts`, `types/agent/agentRunReadSubject.ts` (type) | DS-005 | `Allowed` (new) |
| `agentStatusHandler.ts` | `stores/tokenUsageMeterStore.ts` | - | `Forbidden` (removed) |
| `autobyteus-ts/src/memory/**` | `agent/loop/**` | - | `Forbidden` (back edge) |

| Contract | Owner | Importers | Spine |
| --- | --- | --- | --- |
| Run summary in usage events | `autobyteus-agent-presentation-contracts`, `autobyteus-team-stream-contracts` | server projectors, web | DS-003, DS-004 |

Collaborators arrive as today. New process-wide bindings: `None`. Check: `pnpm check:module-cycles`.

## Interface Boundary Mapping

| Interface | Subject | Responsibility | Identity | Notes |
| --- | --- | --- | --- | --- |
| `settleFailedAttempt(...)` | failed operation | settle and say what is next | operation + execution turn | Returns an object, not a string |
| `compactionCompletedObservationOf(event, runtimeKind)` | one compaction event | observation payload or null | run + operation | Null for other runtimes and phases |
| `recordCompactionSinceLatestPrompt(record)` | usage record | sets the fact, revision + 1 | run | In `token-usage-run-record-state.ts` |
| `requireTeamRunSummaryRefresh(teamRunId)` | Team total | marks a loaded total for a new read | team run | Store action |
| `rereadLoadedTokenUsage(subjects)` | loaded summaries | reads them again | `AgentRunReadSubject[]` | Skips what is not loaded and `peerRun` |

## Interface Boundary Check

| Interface | Singular? | Identity Explicit? | Ambiguity | Action |
| --- | --- | --- | --- | --- |
| All above | `Yes` | `Yes` | Low | None |

## Subsystem / Capability-Area Allocation

| Area | Owns | Spines | Decision |
| --- | --- | --- | --- |
| `autobyteus-ts/src/memory` | acceptance, next attempt, text, log | DS-001, DS-002, DS-006 | `Extend` |
| server `token-usage` and its event processors | the fact | DS-003, DS-004 | `Extend` |
| contracts | the field | DS-003 | `Extend` |
| web store, stream services, panel | projections, re-read, note | DS-003, DS-004, DS-005 | `Extend` |

## Draft File Responsibility Mapping

Same as the final mapping: no shared structure was extracted.

## Reusable Owned Structures Check

`N/A`: the two summary contracts already exist as two packages; each gets the one field.

## Shared Structure Tightness Check

| Structure | One Meaning? | Redundant? | Overlap Risk | Action |
| --- | --- | --- | --- | --- |
| Run summary | `Yes` | No: the fact cannot be computed from other fields | Low | None |

## Final File Responsibility Mapping

See the change inventory below; it names each file's owner and concern once.

## Applied Patterns (If Any)

None new.

## Target Subsystem / Folder / File Mapping

Native core (`autobyteus-ts/`)

| Path | Change | Responsibility / What Changes |
| --- | --- | --- |
| `src/memory/compaction/working-context-compaction-output-validator.ts` | Modify | D-1: limit, code, message: `The compacted context is estimated at N tokens, not below the compaction trigger of T.` |
| `src/memory/compaction/compaction-threshold-gate.ts` | Modify | D-2: next size, episode field, comparison |
| `src/memory/memory-manager-compaction-coordinator.ts`, `src/memory/memory-manager.ts` | Modify | D-2: outcome object and its type |
| `src/memory/compaction/pending-compaction-executor.ts` | Modify | D-2 text; D-3 pass the reason on |
| `src/memory/compaction/compaction-execution.ts`, `compaction-summarizer.ts` | Modify | D-3: `reason` on a failed observation, only from `CompactionSummaryValidationError` |
| `src/agent/compaction/compaction-runtime-reporter.ts` | Modify | D-3: `reason` in the log line |
| `src/memory/compaction/{compaction-planning-budget,message-budget-strategy,working-context-message-window-planner,accepted-compaction-builder,compaction-summary-parser}.ts`, `src/agent/loop/{llm-phase,llm-phase-compaction}.ts` | Keep | - |
| `docs/agent_memory_design.md`, `docs/agent_memory_design_nodejs.md` | Modify | Acceptance limit, next-attempt text |

Server (`autobyteus-server-ts/`)

| Path | Change | Responsibility / What Changes |
| --- | --- | --- |
| `src/agent-execution/events/processors/token-usage/compaction-completed-observation.ts` | Add | D-5: payload from a completed native or Claude compaction |
| `.../token-usage-event-enrichment-transformer.ts` | Modify | Pushes it after the status event, with run context, without pricing or deltas |
| `.../token-usage-context-enricher.ts`, `token-usage-run-persistence-transformer.ts`, `src/token-usage/services/token-usage-run-accumulator.ts` | Keep | - |
| `src/agent-execution/domain/agent-run-token-usage.ts` | Modify | Ingestion kind; summary field |
| `src/token-usage/domain/token-usage-run-record.ts` | Modify | Record field |
| `src/token-usage/projections/token-usage-run-fold.ts` | Modify | Branch after the digest check: no reading → `SUPPRESSED`; else set the fact, zero contribution, no quality flags |
| `src/token-usage/projections/token-usage-run-record-state.ts` | Modify | Default, set function, clear on an applied reading |
| `src/token-usage/projections/token-usage-run-aggregate.ts` | Modify | Field in the summary; roll-up takes the own record's |
| `src/token-usage/repositories/sql/token-usage-run-record-codec.ts`, `src/startup/token-usage-current-schema-readiness.ts`, `prisma/schema.prisma`, the new migration | Modify / Add | Column |
| `src/api/graphql/types/token-usage-stats.ts` | Modify | `compactedSinceLatestPrompt: Boolean!` |
| `src/app-data-migrations/frozen/**` | Keep | - |
| `docs/modules/token_usage.md` | Modify | The fact and its rules |

Contracts

| Path | Change | What Changes |
| --- | --- | --- |
| `autobyteus-agent-presentation-contracts/src/token-usage-presentation-dto.ts`, `autobyteus-team-stream-contracts/src/token-usage-run-summary-dto.ts` | Modify | Required boolean |
| `dist/` of both, and of `autobyteus-collaboration-stream-contracts` | Modify | Rebuilt |

Web (`autobyteus-web/`)

| Path | Change | Responsibility / What Changes |
| --- | --- | --- |
| `stores/tokenUsageMeterStore.ts` | Modify | D-4; `requireTeamRunSummaryRefresh`; marks API removed |
| `stores/tokenUsageCompactionMarks.ts` | Remove | Replaced by the summary field |
| `services/agentStreaming/handlers/agentStatusHandler.ts` | Modify | Mark call removed |
| `services/agentStreaming/tokenUsageReconnectRead.ts` | Add | D-6 |
| `services/agentStreaming/agentStreamSnapshotApplication.ts` | Modify | Re-read for a `run` subject |
| `services/agentStreaming/TeamStreamingService.ts`, `services/agentOrgExecution/agentOrgStreamingService.ts` | Modify | Re-read of the root's members after its snapshot; Team total refresh |
| `components/workspace/usage/TokenUsageMeterPanel.vue` | Modify | Note from the summary |
| `types/tokenUsageMeter.ts`, `services/agentStreaming/tokenUsageRunSummaryMapper.ts`, `stores/tokenUsageTeamAggregate.ts`, `graphql/queries/token_usage_meter_queries.ts`, `generated/graphql.ts`, `tests/e2e/fixtures/token-meter-tps.page.vue` | Modify | The field |
| `stores/tokenUsageThroughput.ts`, `composables/useTokenUsageWorkspaceScope.ts`, `services/agentStreaming/handlers/tokenUsageHandler.ts`, localization | Keep | - |
| `docs/agent_execution_architecture.md`, `docs/token_meter.md` | Modify | Seen-sets, note, reconnect |

Project: `docs/design-cases.md` gets Case 61 (written with this design).

## Folder Boundary Check

Existing folders, unchanged depth. The two new files sit beside the files that use them.

## Legacy Removal Policy (Mandatory)

- Obsolete paths removed: below
- Compatibility wrappers kept: `None`

## Removal / Decommission Plan (Mandatory)

| Item | Why Unnecessary | Replaced By | Notes |
| --- | --- | --- | --- |
| `tokenUsageCompactionMarks.ts`, `markCompactionCompleted`, `isAwaitingPostCompactionReading`, `clearOnLiveModelCall` | The server owns the fact | `compactedSinceLatestPrompt` | Their specs change to the summary field |
| The panel's runtime check for the note | One owner for "which runtimes" | Observation builder | - |
| `post_compaction_target_exceeded`, `failedAtObservedPromptTokens` | Renamed with their meaning | D-1, D-2 | Stored history keeps old texts; nothing parses them |

## Backward-Compatibility Rejection Log (Mandatory)

| Mechanism | Why Considered | Decision | Replacement |
| --- | --- | --- | --- |
| Optional summary field in the contracts | An older app with a newer server | `Rejected` | App and server versions match (`DESIGN.md` rule 9): required field |
| Keep the page mark as a fallback | Runs compacted before the update | `Rejected` | They show the note after their next compaction |

## Concrete Examples / Shape Guidance (Mandatory When Needed)

| Topic | Good | Avoided | Why |
| --- | --- | --- | --- |
| Failure text, turn continues | `Compaction failed, so the agent continues with its full history. It will try again when the prompt reaches about 769,427 tokens. [post_compaction_not_below_trigger] The compacted context is estimated at 701,200 tokens, not below the compaction trigger of 697,395.` | `Memory compaction failed [post_compaction_target_exceeded]: …` | The user learns what happens now |
| Next attempt when the observed size is already at the input budget (after a final answer) | `It will try again before the next request.` | a size that is already passed | `nextAttempt` is `{ kind: 'at_prompt_tokens', tokens }` or `{ kind: 'before_next_request' }`; null without a budget, then the sentence is left out |
| Claude and native status | native `phase: "completed"`; Claude `status: "compacted"`; runtime from the run's config | Any `status: "compacted"` (Grok and Codex send it too) | Note scope unchanged |
| Team total | `!reports_model_call && meter_delta_total_tokens === 0` leaves the total alone | Adding an empty event | An empty event would turn the provisional cost status into "mixed" |

## Change / Refactor Sequence

1. Native core: D-1, D-2, D-3 with their specs and snapshots.
2. Server: column, record, fold, summary, contracts with `dist`, GraphQL, web generated types. These land together.
3. Web: store, panel, removal of the marks, reconnect read.
4. Regression over successive turns, docs, `pnpm check:module-cycles`.

## Key Tradeoffs

- The limit at the trigger can accept a result that leaves little room. Keeping such a result is better than keeping the full history, and the gate stops a loop.
- The fact is a stored column instead of page state: one small migration, and the note is right in every window.
- After a reconnect of a Team stream, one small read per loaded member.

## Risks

- R-001: an estimate below the trigger and a provider count above it. The existing post-success rule then suppresses further proactive attempts until the prompt falls or the hard limit is reached, and reports it.

## Design Walk (Mandatory)

| Walk | Result | What Failed And What Changed |
| --- | --- | --- |
| UC-001, three compactions in a row | `Pass` | Each success waits for a reading below the trigger, then rearms |
| UC-002, failure, growth, retry; failure after a final answer | `Fixed` | At or above the input budget a size makes no sense: `before_next_request` added |
| UC-003 | `Pass` | - |
| UC-004, both orders, a repeat, a late older event | `Fixed` | A late copy would have set an old TPS: recorded on the first delivery only |
| UC-005, standalone roll-up, Org member | `Pass` | The revision moves, the roll-up is fetched again |
| UC-006, native, Claude, reload, no reading, repeat, member not shown | `Fixed` | The provisional Team total would have become "mixed": empty events leave it alone |
| UC-007, standalone, Team, Org; failed read | `Fixed` | Only the shown member was covered first: the root streams read all their loaded members |
| UC-008 | `Pass` | Check texts hold only fixed words and heading names |
| Overlap check | `Pass` | Settled in pass 2 |
| Dependencies, inventory, removals | `Pass` | - |

## Guidance For Implementation

- Reproduction to start from: `probes/README.md` (both probes; the fixes must turn them right).
- The regression over successive turns must lower the observed size after a success (the probe does not), so use a scripted model whose reported prompt follows the real request.
- Report the refresh time of AC-008 from the running app: from the next call's completion to the card's change, for a Team member and a standalone run.
- No paid provider call, no live data.
