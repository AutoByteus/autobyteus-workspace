# Design Spec

## Solution And Approval Basis

- Current solution revision ID: SR-007
- Approved requirements baseline: SR-007. REQ-001 (SR-004), REQ-009 (SR-006) and the removal of everything about tokens (SR-007) come from the user (conversation, 2026-12-19); the rest was approved by the Solution Designer within the direction
- Behavior-defining supplements: None
- User approval of the design: `Not required`
- Design status: `Ready`
- Canonical investigation notes: `investigation-notes.md`
- Authorities read: `references/design-principles.md`, root `DESIGN.md`, 2026-12-19
- Project design-principle conflicts: None
- Earlier version: SR-005 of this file (`16a4ea661c`) also held D-4 to D-6, the Token Meter part. They are removed; the IDs are not reused

## Current-State Read

`autobyteus-ts`: `CompactionThresholdGate` decides when, `WorkingContextMessageWindowPlanner` what to keep, `CompactionSummarizer` writes the summary, `WorkingContextCompactionOutputValidator` accepts, `MemoryManagerCompactionCoordinator` settles a failure, `PendingCompactionExecutor` runs it and words the message. The owners are right; one limit in the validator is wrong, and the failure's wait is not told.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Medium`
- Size rationale: seven source files in one package, within existing owners, with their tests and two docs; one web test of the failure text
- Architectural risk: `Low`
- Risk rationale: no stored data, migration, stream or GraphQL contract, security, concurrency, deployment or ownership change. The acceptance rule for replacing an agent's history changes, with bounded impact: `normal` results take the rule `partial` results already use, and a rejected result still changes nothing. The earlier `High` came from the stored column and the two strict contracts, now removed, together with this rule
- Uncertainty: low. D-1 to D-3 passed the architecture review (ARCH-REV-003) and the code review (CRR-002), and neither their design nor their code changes in SR-007
- Escalation trigger: a need to change the trigger, target, reserve or growth formulas, or any token usage, schema or contract file that does not return to the base revision

## Architecture Investigation Evidence

| Source | Reference | Observation | Decision Supported | Uncertainty |
| --- | --- | --- | --- | --- |
| Probe | `probes/README.md` | Failing cases compact once the target is no limit | D-1 | - |
| Code | `compaction-threshold-gate.ts` `evaluate` | After a success, a first reading at or above the trigger suppresses further proactive attempts; one just below it makes the gate ready again | D-1 is guarded: no repeat without a reading below the trigger in between, or the hard input limit | With a low configured trigger, compactions can come close together (Key Tradeoffs) |
| Code | `working-context-compaction-output-validator.ts` (base revision, lines 124-131) | `partial` results are already accepted when they are smaller than before | D-1 uses that rule for `normal` too | - |
| Diff | `git diff 90da83f64f HEAD` | Outside `autobyteus-ts` and the ticket folder, only `AgentCompactionLiveFlow.spec.ts` belongs to D-1 to D-3 | The removal below | - |

## Intended Change

| ID | Decision |
| --- | --- |
| D-1 | The summary's size rejects nothing. `normal` and `partial` share one check: the new context is smaller than the one before; code `compaction_no_progress`, message with both sizes. The target check is removed |
| D-2 | The failed episode stores the prompt size of the next attempt; the settled outcome carries it and the executor's message states it |
| D-3 | A failed summary attempt logs the validation message of `invalid_summary` |

## Change Scope (Mandatory)

- In scope: UC-001, UC-002, UC-008 in native compaction: acceptance, failure text and log. UC-009 is the release.
- Deliberately left alone: the Token Meter, token usage, its contracts and the database (DEC-006); planning formulas, summary prompts and attempt counts; the `no_recent` limit (the model's input budget); the held and `cannot_fit` messages; the compaction card and its contract.
- Follow-ups: F-001, F-002, F-004

## Terminology

- **Reading**: the prompt size a model call reported.

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Path (Evidence) | Target Path | Spines |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | observation → gate → executor → plan → summarize → validate (`> target` rejects) → commit | Same; validate rejects only a context that did not get smaller | DS-001 |
| UC-002 | Changed | validate fails → `settleFailedAttempt` → episode with the failed size → message with a code | Episode and outcome carry the next attempt's size; the message says it | DS-002 |
| UC-003 | Passing through | `held` → user message → retry | Same | DS-002 |
| UC-008 | Changed | attempt fails → code in the log | code and the failed check | DS-006 |
| UC-009 | New | - | `RELEASE.md`, after the merge | No software path |

## Relevant Supplemental Task Artifacts

| Artifact | Purpose | Related IDs | Relationship | Status |
| --- | --- | --- | --- | --- |
| `probes/` | Reproductions | AC-001, AC-003, AC-004; the meter probe: F-004 | Start of the regression tests | Current |

## Task Design Health Assessment (Mandatory)

- Change posture: `Bug Fix` with a small `Behavior Change`
- Current design issue found: `No`
- Structural triggers that fire: None
- Deliberate deviations: None
- Root cause classification: `Local Implementation Defect` (the limit checks the planner's goal instead of the purpose)
- Refactor needed now: `No`
- Evidence: `investigation-notes.md`
- Design response: D-1 to D-3
- Intentional deferrals and residual risk: the reason of the invalid cached replies stays unknown until the next case is logged

## Data Contract (Mandatory)

`N/A`: no stored data and no data across a process boundary changes. The failure text travels in the existing `error_message` field. The in-process outcome is under Interface Boundary Mapping.

## Persisted Data / State Transition Decision (Mandatory)

- Decision: `No Migration`. The threshold episode is process memory. Stored history keeps old failure texts; nothing parses them.

## Data-Flow Spine Inventory

| Spine | Scope | UC | Attached At | Start | End | Governing Owner | Why |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | UC-001 | - | Prompt observation | Committed history | `PendingCompactionExecutor` | The acceptance rule |
| DS-002 | Return-Event | UC-002, UC-003 | DS-001 at validate/settle | Failed attempt | Card, error text, next attempt | `MemoryManagerCompactionCoordinator` | Next attempt known and told |
| DS-006 | Bounded Local | UC-008 | DS-001 at summarize | Invalid reply | Log line | `CompactionSummarizer` | Cause visible |

- DS-001: `LlmPhase → PendingCompactionExecutor → Planner → CompactionSummarizer → AcceptedCompactionBuilder → OutputValidator → Committer`
- DS-002: `OutputValidator throws → Executor.settleFailure → Coordinator.settleFailedAttempt (episode + outcome) → Executor message → status event and diagnostic → card`; later `observation → Gate (retry size reached?) → new operation`
- DS-006, at `CompactionSummarizer.attempt`: `parse fails → observation with the check's message → reporter log`

## Spine Narratives (Mandatory)

| Spine | Narrative | Subjects | Owner | Off-Spine |
| --- | --- | --- | --- | --- |
| DS-001 | The plan still aims at the target. The target and the reserve only choose how much recent history to keep. The summary is then used whatever its size, as long as the context gets smaller | plan, summary, accepted context | Executor | size estimate |
| DS-002 | The gate owns "when again": it computes `min(observed + ceil(0.10·T), input budget)`. The coordinator stores it and returns it; the executor only words it | episode, outcome | Coordinator | - |
| DS-006 | The fixed text of the failed check goes to the log | attempt | Summarizer | privacy |

## Ownership Map

```text
CompactionThresholdGate (autobyteus-ts/src/memory/compaction/compaction-threshold-gate.ts; existing, modified)
- Decides: when an automatic attempt starts. Now: compares growth since the failed size. After: also computes the next size, and compares with it
- Holds or writes: nothing (episode in, episode out)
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
- Decides: whether a result may replace the history. After: `normal` follows the `partial` rule: smaller than before

CompactionSummarizer, CompactionRuntimeReporter (existing, modified)
- After: the attempt observation and its log line carry `reason` for `invalid_summary`
```

Facade: `MemoryManager.settleFailedCompactionAttempt` forwards to the coordinator, as today.

## Existing Capability / Subsystem Reuse Check

| Need | Found | Decision |
| --- | --- | --- |
| Number format | Private one-liner in `agent/loop/turn-failure-messages.ts` | Inline `toLocaleString('en-US')` in the executor and validator; importing it would point from memory to the loop |

## Main Domain Subject Naming Check

| Subject | Name | Action |
| --- | --- | --- |
| Error code | `compaction_no_progress` | Replaces `post_compaction_target_exceeded` and `partial_compaction_no_progress` everywhere |
| Episode field | `retryAtObservedPromptTokens` | Replaces `failedAtObservedPromptTokens` |

## Ownership Overlap Check (Mandatory)

| Item | Owners | Verdict | What Changes |
| --- | --- | --- | --- |
| Next attempt's size | gate; message | `One owner`: the gate computes, the message receives it | Outcome carries it |
| Upper limit of a result | planner target; validator | `One owner`: the target is only the planner's goal for recent history | The validator no longer reads it |

## Ownership Boundaries And Dependencies

- The executor reaches the coordinator and gate only through `MemoryManager` and does not read the episode.
- No new import between modules except `compaction-summarizer.ts → compaction-summary-parser.ts` for the error class (already imported for the parser). `autobyteus-ts/src/memory/**` must not import `agent/loop/**`. Check: `pnpm check:module-cycles`.

## Interface Boundary Mapping

| Interface | Subject | Responsibility | Identity | Notes |
| --- | --- | --- | --- | --- |
| `settleFailedAttempt(...)` | failed operation | settle and say what is next | operation + execution turn | Returns an object, not a string. `nextAttempt` is `{ kind: 'at_prompt_tokens', tokens }`, `{ kind: 'before_next_request' }` or null |

## Target Subsystem / Folder / File Mapping

Native core (`autobyteus-ts/`), already implemented and unchanged by SR-007:

| Path | Change | Responsibility / What Changes |
| --- | --- | --- |
| `src/memory/compaction/working-context-compaction-output-validator.ts` | Modify | D-1: target check removed; one no-progress check for `normal` and `partial`; message: `The compacted context is estimated at N tokens, not smaller than the M tokens before.` |
| `src/memory/compaction/compaction-threshold-gate.ts` | Modify | D-2: next size, episode field, comparison; unread episode fields removed |
| `src/memory/memory-manager-compaction-coordinator.ts` | Modify | D-2: outcome object and its type |
| `src/memory/compaction/pending-compaction-executor.ts` | Modify | D-2 text; D-3 pass the reason on |
| `src/memory/compaction/compaction-execution.ts`, `compaction-summarizer.ts` | Modify | D-3: `reason` on a failed observation, only from `CompactionSummaryValidationError` |
| `src/agent/compaction/compaction-runtime-reporter.ts` | Modify | D-3: `reason` in the log line |
| `docs/agent_memory_design.md`, `docs/agent_memory_design_nodejs.md` | Modify | Acceptance limit, next-attempt text |
| Their tests | Modify / Add | AC-001 to AC-005 |

Web: `autobyteus-web/components/workspace/agent/__tests__/compaction/AgentCompactionLiveFlow.spec.ts` (Modify): the card shows the new failure text. No web source changes.

## Legacy Removal Policy (Mandatory)

- Compatibility wrappers kept: `None`

## Removal / Decommission Plan (Mandatory)

| Item | Why Unnecessary | Replaced By |
| --- | --- | --- |
| The target check and `post_compaction_target_exceeded` | The target is no limit | D-1 |
| `partial_compaction_no_progress`, `failedAtObservedPromptTokens` | Renamed with their meaning | D-1, D-2 |

### Removing The Token Part From The Branch (SR-007)

Every file outside `autobyteus-ts/`, the ticket folder and `AgentCompactionLiveFlow.spec.ts` returns to the base revision `90da83f64f`, and the files the branch added there are deleted:

- `autobyteus-server-ts/`: everything, with the migration `20261219120000_token_usage_compacted_since_latest_prompt`, `prisma/schema.prisma`, `compaction-completed-observation.ts`, and the test and fixture changes of IR-002
- the three contract packages: everything, `dist` included
- `autobyteus-web/`: everything except `AgentCompactionLiveFlow.spec.ts`. `tokenUsageCompactionMarks.ts` comes back; `tokenUsageReconnectRead.ts` and its spec go
- the dead code the earlier plan removed from token files comes back too: those files are not part of this ticket
- `docs/design-cases.md`: already restored

Proof: `git diff --name-only 90da83f64f HEAD -- . ':!tickets' ':!autobyteus-ts'` lists only `AgentCompactionLiveFlow.spec.ts`.

## Backward-Compatibility Rejection Log (Mandatory)

None considered.

## Concrete Examples / Shape Guidance (Mandatory When Needed)

| Topic | Good | Avoided | Why |
| --- | --- | --- | --- |
| Failure text, turn continues | `Compaction failed, so the agent continues with its full history. It will try again when the prompt reaches about 769,427 tokens. [invalid_summary] Summary requires the 9 exact headings in the approved order.` | `Memory compaction failed [post_compaction_target_exceeded]: …` | The user learns what happens now |
| Next attempt when the observed size is already at the input budget (after a final answer) | `It will try again before the next request.` | a size that is already passed | Without a budget (`null`) the sentence is left out |

## Change / Refactor Sequence

1. Native core: D-1, D-2, D-3 with their specs and docs (done: `d042e86f25`, and the native files of `391f5440c9` and `631b7989f7`).
2. Remove the token part as above, in one commit.
3. Run the native checks again only where the removal could matter: the web failure-text spec, typechecks, `pnpm check:module-cycles`, `pnpm check:contract-dist`.

## Key Tradeoffs

- A very long summary can leave little room. Then one of two things follows. A first reading at or above the trigger suppresses further proactive attempts (and is reported). A first reading just below it makes the gate ready, so the next compaction can come soon. At the default trigger the planned size is far below the trigger. With a low configured trigger the target is only 10 % below it, so long summaries can bring compactions close together. Each one still replaces history, which is better than rejecting the result and keeping everything.
- The Team member's card can still show an old "Latest prompt" after a compaction until the token statistics ticket fixes it (F-004).

## Risks

- R-001: an accepted context whose provider count is still at or above the trigger. The existing post-success rule then suppresses further proactive attempts until the prompt falls or the hard limit is reached, and reports it.

## Design Walk (Mandatory)

| Walk | Result | What Failed And What Changed |
| --- | --- | --- |
| UC-001, three compactions in a row | `Pass` | Each success waits for a reading below the trigger, then rearms |
| UC-002, failure, growth, retry; failure after a final answer | `Fixed` | At or above the input budget a size makes no sense: `before_next_request` added |
| UC-003 | `Pass` | - |
| UC-008 | `Pass` | Check texts hold only fixed words and heading names |
| SR-007: do D-1 to D-3 need anything from the removed part? | `Pass` | No native file imports or names it, and the failure text uses the existing field |

## Guidance For Implementation

- The regression over successive turns uses a scripted model whose reported prompt follows the real request, at the default and at a low configured trigger.
- No paid provider call, no live data.
