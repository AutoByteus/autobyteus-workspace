# Design Spec: a run gets every waiting notice with its first input

Paths: `S/` = `autobyteus-server-ts/src/`, `C/` = `autobyteus-ts/src/agent/`.

## Solution And Approval Basis

- Current solution revision ID: `SR-003` (the design is that of SR-002)
- Approved requirements baseline: `requirements-doc.md` at SR-003. The intended behavior is that of SR-001, approved by the Solution Designer within the direction (user informed, 2027-01-01)
- Behavior-defining supplements: none. User approval of the design: `Not required`
- Design status: `Ready`
- Investigation notes: `investigation-notes.md`
- Authorities read (2027-01-01): `design-principles.md`, project `DESIGN.md`
- Design-principle conflicts: none

## Current-State Read

Every input passes `AgentRun.executeInputDispatch`. It asks the port `AgentRunInputPreface` for a pending notice and combines its text in front of the input. The port is always the composite `AgentRunPlatformNotices`, which returns the first notice any source gives; the rest wait for a later input. The combined message carries the in-memory tag `platform_input_preface`, from which native memory records the notice and the input apart.

A notice that is itself an input exists in two forms:

1. **Notice-only:** the same tag with `original_content: null`. `canCarryPreface` refuses it, so nothing else rides along. Five writers: wake after an update or restart, background tasks, skill notice, tool notice, Model Router request.
2. **Shown as a notice:** the tag `present_as_notice` plus a `message_id`. An ordinary input that carries a notice in front. Writers: account change, continue, runtime change, Task packets.

Both show and record as one notice. The first form is the second gap of this ticket.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Medium`. 18 production files and 3 with a comment only, in two packages, mostly small; about 20 test files and 6 documents. Existing owners stay.
- Architectural risk: `High`. It changes the shared message contract between `autobyteus-ts` and the server, and the path every input of every runtime takes. Nothing stored changes shape.
- Escalation trigger: a runtime that treats the longer combined text differently; any need for a stored-shape change or a per-runtime branch.

## Architecture Investigation Evidence

| Source | Observation | Decision Supported | Uncertainty |
| --- | --- | --- | --- |
| Notes, Source Log: composite, `canCarryPreface` | The two causes | D-1, D-3 | none |
| Notes: sources give nothing while their notice is in flight | A source's own notice as input is not repeated | D-3 | none |
| Notes: `member_input` has one reader, the adapter, which already drops `present_as_notice` | The handle's own check can go | D-3 | none |
| Notes: trace links are sets; readers of `source_event` listed | Native may store in shown order with its own source event | D-4 | none |
| Prototype: reproduction green, production typecheck 0 errors, history order equal to live | The contract works through both packages | all | Real runtimes not run (R-1) |

## Intended Change

- **D-1** The composite hands over every source's pending notice; an input carries a list.
- **D-2** The tag `platform_input_preface` holds a list of notices and the input's own content, which is always there.
- **D-3** The five notice-only writers use the existing `present_as_notice` form, so their inputs carry the others. The notice-only form and its branches disappear.
- **D-4** Native stores what the conversation shows: the input, then each notice. Every recorder now does, so replay reorders only the records of the two writers that once stored the notice first.

## Change Scope (Mandatory)

- In scope: UC-001 to UC-006; the area below.
- Derived consumers of the changed tag and list (Principle 14): provider text, native ingest, `canCarryPreface`, input row ledger, `inputRowEvents`, member input handle, replay rule: changed. External recorder, streams, web, Org container, adapter: read published events or `present_as_notice`, no change.
- Deliberately left alone: the sources' own rules and texts; the order of sources in the compositions; observers in the composite that never give a notice; the web.
- Project documents: `DESIGN.md`, `TESTING.md`, `RELEASE.md` not changed. `docs/design-cases.md`: Case 103 added with this design.
- Follow-ups: `None`.

## Terminology

- **Notice:** a platform notice, as today. **Preface:** the notices in front of an input.

## Use Cases And Production Paths (Mandatory)

| UC | Status | Current Path | Target Path | Spines |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | Restored run → `postUserMessage` → dispatch → composite returns the first notice → backend | The composite returns all → backend | DS-001 |
| UC-002 | Changed | `RunWaker` → `buildRestartNotice` (notice-only) → dispatch → no question asked | Same poster, shown-as-notice form → DS-001 | DS-001 |
| UC-003 | Changed | Background, skill, tool service or `ModelRouter` → notice-only input → no question asked | Same posters, shown-as-notice form → DS-001 | DS-001 |
| UC-004 | Changed | Append → first notice whose source allows an append | All whose source allows it | DS-001 |
| UC-005 | Changed | `settlePreface` → composite → the one source | Each notice settled with its own source | DS-002 |
| UC-006 | Changed | `inputRowEvents`: row, then one notice; native ingest: notice, then input | Row, then each notice; native ingest the same | DS-003 |
| UC-007, UC-008 | Passing through | As today | A list of one or none; `canCarryPreface` | DS-001 |
| UC-009 | Passing through | `orderPrefaceNoticesAfterTheirInput` | The same rule, asked only of old records | DS-003 |

## Relevant Supplemental Task Artifacts

`probes/` and `evidence/`, described in the investigation notes.

## Task Design Health Assessment (Mandatory)

- Change posture: `Bug Fix`. Design issue found: `Yes`.
- Triggers that fire: duplicated representation. Two forms say "this input is a notice", with two display branches, two recording branches and two filters for a member's row; the forms differ in whether other notices may ride, which is the second gap. Response: one form (D-3).
- Triggers ruled out: too large an owner (`agent-run.ts` stays at 499 of 500 lines in the prototype, no responsibility added); new coordinator (none needed).
- Deliberate deviations: `None`.
- Root cause: `Missing Invariant` (an input carries everything that waits) and `Shared Structure Looseness` (the tag's `null` case).
- Refactor needed now: `Yes`, D-3, bounded to the five writers; all five must change with the new tag shape anyway.
- Deferrals: none.

## Data Contract (Mandatory)

Nothing stored changes shape. The exchanged record is the in-memory message tag.

- Contract location: this section; in code `C/message/platform-input-preface-metadata.ts`.
- Shown to the user: in the message "Notices together: what I decided"; no answer needed.

| Record | Boundary | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- |
| `platform_input_preface` | server → autobyteus-ts, on the message given to the runtime | `notices[]` | The notices in front of the input, in reading order; at least one | `combinePrefaces` only | native ingest, `canCarryPreface` |
| | | `notices[].content` | The notice text as it stands in the message | same | native ingest |
| | | `notices[].sender_id` | Who sent it | same | native ingest |
| | | `notices[].notice_id` | Its one id; always there | same | native ingest |
| | | `notices[].record_as_notice` | `false` only when the conversation shows the notice another way (the hand-over); else absent | same | native ingest |
| | | `original_content` | The input's own content; always a string | same | native ingest |
| `present_as_notice` + `message_id` | same | unchanged | The input itself is a notice from this sender, with this id | existing writers and the five of D-3 | unchanged |
| Native raw trace | the run's stored records | `source_event` | `PlatformNotice` on every notice native ingest writes; `LLMUserMessageReadyEvent` stays on user records | native ingest | the replay rule, see Which Stored Order |

**Which Stored Order.** Two writers once stored a notice before the input it came with. The stored `source_event` names them, and only they are reordered:

| Input record's `source_event` | Written By | Stored Order | Replay |
| --- | --- | --- | --- |
| `AgentRun.postUserMessage` | external recorder until autobyteus-688 | notice, input (input stamped at admission) | moves the notice behind it when `input.ts <= notice.ts`, as today |
| `LLMUserMessageReadyEvent`, and the notice has it too | native ingest until this ticket | notice, input | moves the notice behind it, as today |
| `LLMUserMessageReadyEvent`, and the notice has `PlatformNotice` | native ingest from this ticket | as shown | stays |
| `USER_MESSAGE`, `INTER_AGENT_MESSAGE` | external recorder since autobyteus-688 | as shown | stays |

These are all values ever written for a user record (notes: git history and 12,177 stored files). Time alone cannot tell the orders apart, because a run takes inputs that waited together back to back, in one millisecond.

- Identities: one `notice_id` per notice, equal to its stored and published `message_id`. For an input that is a notice it is the input's `message_id`.
- Invariants: the provider text is the notices, then the input, joined by one blank line; the one function that joins is also what the strip uses. A tag with an empty list, a malformed notice or no string `original_content` reads as no tag.

Example, a woken run with two other notices:

```json
{ "content": "[…tools updated]…\n\n[…skill updated]…\n\n[…application restarted]…",
  "metadata": {
    "message_id": "restart-resume:2027-01-01T07:00:00.000Z:run_1",
    "present_as_notice": { "sender_id": "system.restart_resume" },
    "platform_input_preface": {
      "notices": [
        { "content": "[…tools updated]…", "sender_id": "system.tool_list_update_notifier", "notice_id": "a1" },
        { "content": "[…skill updated]…", "sender_id": "system.skill_update_notifier", "notice_id": "b2" } ],
      "original_content": "[…application restarted]…" } } }
```

With one notice the list has one entry. With none there is no tag. Sender ids are the existing constants.

### Data Contract Validation

| UC | Step | Reads | Writes | Served |
| --- | --- | --- | --- | --- |
| UC-001, UC-004 | Combine, run, record | sources' notices | tag, text | Yes (prototype) |
| UC-002, UC-003 | A notice input with others | `present_as_notice`, `message_id` | tag added | Yes (prototype for the wake) |
| UC-005 | Returned | in-flight id per source | none | Yes; ids are per notice |
| UC-006 | Live row, native record, reopen | tag; published events | records in shown order | Yes (prototype: both orders equal) |
| UC-008 | Tool result, repeated turn | tag | none | Yes |
| UC-006 | Reopen: notice, then the next message of the same turn in one millisecond | `source_event` | none | No with SR-001: the rule moved the notice. Yes now (reviewer's probes: 40 of 40, 200 of 200, 100 of 100) |
| UC-009 | Reopen an old conversation | `source_event`, `ts` of old records | none | Yes (the 11 tests of old shapes pass) |

- Checks run: prototype through both packages, reproduction green, production typecheck 0 errors.
- Contract changes the validation caused: native's own `source_event` for notices. Without it, a notice stored after its input would be moved behind a later message added to the same turn. SR-002: the replay rule asks who wrote the input, for native and external (AR-001).

## Persisted Data / State Transition Decision

- Subject: native raw traces (JSONL per run). Change: the order of writing and the value of a free-text field on new notice records; no key or type changes.
- Decision: `Directly Usable — No Migration`. Old records are read by the rule made for them; records in shown order are left in place. AC-008 covers it.

## Data-Flow Spine Inventory

| Spine | Scope | UC | Attached At | Start | End | Governing Owner | Why |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary End-to-End | UC-001 to UC-004, UC-007, UC-008 | - | an input is posted | the runtime | `AgentRun` | Delivery |
| DS-002 | Return-Event | UC-005 | DS-001 at `AgentRun` (dispatch result) | result | each source | `AgentRun` → composite | Nothing lost |
| DS-003 | Return-Event | UC-006, UC-009 | DS-001 at the turn start or forward | the input's row | live and reopened conversation | `inputRowEvents`; native ingest | What the user sees |

**Area:** the files in Target File Mapping.

## Primary Execution Spine

`poster → AgentRun.postUserMessage → executeInputDispatch → AgentRunInputPrefaceDispatch.take → AgentRunPlatformNotices.takePrefaces → each source.takePreface → combinePrefaces → backend.dispatchUserInput → runtime`

## Return Or Event Spines

- DS-002: `dispatch result → AgentRun.settlePrefaces → AgentRunInputPrefaceDispatch.settle → composite.prefaceDelivered | prefaceReturned (per notice) → its source`
- DS-003 live: `turn start or forward → AgentRunInputRowLedger → inputRowEvents → the input's row, then one SYSTEM_TASK_NOTIFICATION per notice → streams, external recorder`
- DS-003 native record: `MemoryIngestInputProcessor → input trace → one trace per notice → replay`

## Spine Narratives

| Spine | Narrative | Owner | Off-Spine |
| --- | --- | --- | --- |
| DS-001 | Before the input goes to the runtime, `AgentRun` takes the waiting notices. The composite asks each source once, in order, and remembers who gave which. The message becomes the notices and then the input, one dispatch and one turn | `AgentRun` | text joining (core) |
| DS-002 | When the result is known, each notice is settled by its id with its source | composite | – |
| DS-003 | The input's row is published in its turn, then each notice. Native writes the same order | `inputRowEvents` / native ingest | the shown hand-over text |

## Ownership Map

```text
AgentRunPlatformNotices (S/agent-execution/domain/agent-run-platform-notices.ts; existing, modified)
- Decides: Now: that one notice goes per input. After: nothing about how many; only the asking order it was given
- Holds: notice id -> source while in flight
- Used by: DS-001, DS-002
- Does not own: whether a source has a notice (the source), the text form (core)

AgentRun + AgentRunInputPrefaceDispatch (existing, modified)
- Decides: which inputs carry notices (canCarryPreface)
- Holds: the claim's prefaces until the result (a list)

platform-input-preface-metadata.ts (C/message; existing, modified)
- Decides: the tag's shape, how notices and input are joined and taken apart, which notices an input's row shows itself

inputRowEvents / AgentRunInputRowLedger (existing, modified)
- Publishes: the input's row, then each notice. One form of "the input is a notice"

MemoryIngestInputProcessor (existing, modified)
- Writes: native's input record, then each notice's record

The sources and the five writers
- Decide as today. A source gives at most one notice per input
```

## Thin Entry Facades

N/A, none added.

## Off-Spine Concerns Around The Spine

None new.

## Existing Capability / Subsystem Reuse Check

| Need | Searched | Found | Decision |
| --- | --- | --- | --- |
| An input that is a notice and carries others | `present_as_notice`, `original_content: null`, both packages | `present_as_notice`, used by the account change, continue, runtime change, Task and delegation notices | Reuse |
| Order of stored notices | `NATIVE_INPUT_TRACE_SOURCE_EVENT`, `orderPrefaceNotices…` | The replay rule and the stored `source_event` | Extend the rule's condition |

## Main Domain Subject Naming Check

`takePrefaces`, `combinePrefaces`, `holdPrefaces`, `dropPrefaces`, `settlePrefaces`, `prefaces`: the plural of today's names. `PlatformNotice` (core type) is the glossary's "platform notice". No drift.

## Ownership Overlap Check (Mandatory)

| Pass | Item | Owners | Verdict | Owner / Reason | What Changes |
| --- | --- | --- | --- | --- | --- |
| 1 | "This input is a notice" | `platform_input_preface` with `null`; `present_as_notice` | One owner | `present_as_notice` | D-3 removes the other |
| 1 | No member input row for a notice | `configured-agent-execution-handle.ts:152,168`; the presentation adapter :61; Org container :178 | One owner per stream | The adapter for a member's events; the Org container publishes its own stream | The handle's check goes |
| 1 | The joined text | `combinePreface`; `stripPlatformInputPreface` | One owner | `combineNoticesWithInput` in core | Both use it |
| 1 | Shown hand-over text | `inputRowEvents`; native ingest | One owner | `noticeTextShownWithInput` in core | Replaces `prefaceShownWithInput` |
| 1 | How many notices go | composite; `canCarryPreface`; a source's turn-start rule | Separate owners | Which inputs carry any / what a source lets go now | – |
| 2 | Nothing new | – | – | – | – |

## Ownership Boundaries And Encapsulation

`AgentRun` talks only to the port. Sources are reached only through the composite, in production and in tests that exercise a real `AgentRun`. No bypass exists today.

## Dependency Rules

| From | To | Used By | Rule |
| --- | --- | --- | --- |
| The tool list, skill and background services | `AgentRunPlatformNoticeSource` (type, in `agent-run-platform-notices.ts`) | DS-001 | Allowed; the restart reminder and team change sources do so already |
| `agent-run-input-preface-dispatch.ts`, `agent-run-input-rows.ts` | core `platform-input-preface-metadata` | DS-001, DS-003 | Allowed, exists |
| The five writers | core `present-as-notice-metadata` | UC-002, UC-003 | Allowed; replaces the preface import |
| `configured-agent-execution-handle.ts` | `platform-input-preface-metadata` | – | Forbidden now; removed |

Runtime contracts: `None` new. Collaborators reach their owners as today, from the compositions.

## Interface Boundary Mapping

| Interface | Subject | Responsibility | Identity |
| --- | --- | --- | --- |
| `AgentRunInputPreface.takePrefaces(run, { dispatchKind }): Promise<readonly AgentRunPreface[]>` | a run's next input | Every notice that may go with it, now in flight | run object |
| `AgentRunInputPreface.prefaceDelivered` / `prefaceReturned` | one notice | unchanged | notice id |
| `AgentRunPlatformNoticeSource.takePreface(run, context): Promise<AgentRunPreface \| null>` | one source | Its one pending notice | run object |

`AgentRunPlatformNoticeSource` is declared as `Omit<AgentRunInputPreface, "takePrefaces"> & AgentRunLifecycleObserver` plus `takePreface`. The port and the source differ in one real point, many against at most one, and the types say so. All interfaces are singular with explicit identities; no corrective action.

## Subsystem Allocation, Draft Files, Shared Structures

All extend existing files; see the mapping. Shared structure: `PlatformNotice` and `PlatformInputPreface` in core. `originalContent` and `noticeId` are no longer nullable. No parallel shape: the server's `AgentRunPreface` keeps `presentation`, because the hand-over's shown text differs from the text the model reads; it becomes a `PlatformNotice` in `combinePrefaces` only.

## Applied Patterns

None.

## Target Subsystem / Folder / File Mapping

| Path | Change | Responsibility |
| --- | --- | --- |
| `C/message/platform-input-preface-metadata.ts` | Modify | The tag with `notices[]`; writer, reader, `combineNoticesWithInput`, `stripPlatformInputPreface` (always a string), `noticeTextShownWithInput` |
| `C/input-processor/memory-ingest-input-processor.ts` | Modify | One path: input record, then one record per recorded notice; `NATIVE_NOTICE_TRACE_SOURCE_EVENT = 'PlatformNotice'` |
| `S/run-history/projection/transformers/raw-trace-to-historical-replay-events.ts` | Modify | `isPrefaceOfInput`: `(input.sourceEvent === "AgentRun.postUserMessage" && input.ts <= notice.ts) \|\| both records have NATIVE_INPUT_TRACE_SOURCE_EVENT`, the old external value as a named constant in this file. Comment: who stored the notice first, and until when |
| `S/compositions/build-studio-server.ts`, `S/compositions/platform-notice-sources.ts`, `S/standalone-application-host/start-standalone-application-host.ts` | Modify, comment only | Their comments state one notice per input |
| `C/message/present-as-notice-metadata.ts` | Keep | |
| `S/agent-execution/domain/agent-run-input-preface.ts` | Modify | Port: `takePrefaces` |
| `S/agent-execution/domain/agent-run-platform-notices.ts` | Modify | Source type; composite asks all |
| `S/agent-execution/domain/agent-run-input-preface-dispatch.ts` | Modify | `combinePrefaces`, `take`, `settle` for a list, each settlement guarded |
| `S/agent-execution/domain/agent-run.ts` | Modify | Holds and settles the list; at most 500 non-blank lines |
| `S/agent-execution/input/agent-run-input-row-ledger.ts`, `…/agent-run-input-rows.ts` | Modify | A list per claim; one event per notice; the notice-only branch goes |
| `S/restart-resume/restart-notice.ts` | Modify | `presentAsNoticeMetadata`; keeps its `message_id` and `dedupe_key` |
| `S/background-task-notices/services/background-task-notice-builder.ts`, `S/skill-update-notices/services/skill-update-notice-builder.ts`, `S/tool-list-updates/services/tool-list-update-notice-builder.ts`, `S/model-routing/services/model-router.ts` | Modify | `presentAsNoticeMetadata` and `message_id` = the notice id |
| The three services beside those builders (`background-task-notice-service.ts`, `skill-update-notice-service.ts`, `tool-list-update-service.ts`) | Modify | `implements AgentRunPlatformNoticeSource` |
| `S/agent-collaboration/execution/backends/configured-agent-execution-handle.ts` | Modify | Always publishes `member_input`; the adapter decides |
| `S/restart-resume/restart-reminder-service.ts`, `S/agent-team-execution/membership/team-change-notice-source.ts`, `S/runtime-handover-notices/services/runtime-handover-notice-service.ts`, `application-execution-profile-builder.ts`, recorder, adapter, Org container, web | Keep | |
| `autobyteus-server-ts/docs/modules/agent_execution.md`, `skill_update_notices.md`, `tool_list_updates.md`, `restart_resume.md`, `run_history.md`, `autobyteus-ts/docs/agent_memory_design.md`, `TEST-CATALOG.md` (`running-agent-updates`: "one notice per message") | Modify | State the new rule. `restart_resume.md` also names `restartNoticeLifecycleObserver`, which no longer exists |

## Folder Boundary Check And Layering

No folder changes. N/A.

## Legacy Removal And Decommission Plan (Mandatory)

| Remove | Why | Replaced By |
| --- | --- | --- |
| The tag's single `content`, `sender_id`, `notice_id`, `record_as_notice` and `original_content: null` | One notice only; second form of "input is a notice" | `notices[]`; `present_as_notice` |
| `combinePreface`, `takePreface` on the port, `holdPreface`, `dropPreface`, `settlePreface`, `AgentRunInputRow.preface` | One notice only | The list forms |
| `prefaceShownWithInput` | Judged one notice and a nullable content | `noticeTextShownWithInput` |
| The notice-only branches in `inputRowEvents` and native ingest; the handle's check | Only served that form | The shown-as-notice branch; the adapter |
| Comments and tests saying "notice-only", "one notice per input (DEC-006)" | No longer true | The new rule |

Compatibility wrappers kept: `None`. The replay rule is not a wrapper: it reads conversations stored before, as autobyteus-628 decided. SR-002 limits it to them.

## Backward-Compatibility Rejection Log

| Candidate | Decision | Why |
| --- | --- | --- |
| Read both tag shapes | Rejected | The tag is never stored, and both packages ship together |
| Keep the notice-only form and allow prefaces on it | Rejected | Two meanings of one tag on one message |

## Concrete Examples

| Topic | Good | Avoided |
| --- | --- | --- |
| Asking | One pass: `for source: notice = await source.takePreface(); if (notice) keep` inside one guard each | Calling `takePreface` until it gives `null`: hidden protocol, no natural end |
| A test with a real `AgentRun` and one service | `inputPreface: new AgentRunPlatformNotices([service])` | Making a service implement the port for the test |

## Change Sequence

1. Put the reproduction into the suites; it fails.
2. Core tag and ingest, with the replay rule in the same step; build `autobyteus-ts`. 3. Port, composite, dispatch, run, ledger, rows. 4. Five writers, handle. 5. Tests, documents.

## Key Tradeoffs

- A first input can be longer: each notice is short, and the same text was paid one message later.
- The five writers change although a smaller patch could let the wake alone through. All five have the same gap, and one form costs less to keep than two.

## Risks

- R-1: only a fake backend ran in the prototype. A real run per AC-001 and AC-003 settles it.
- The reminder and the wake: the wake claims the reminder first, so it is never told twice (`restart-reminder-service.ts` gives nothing unless `pending`). Keep a test on it.

## Design Walk (Mandatory)

| Walk | Result | What Failed And Changed |
| --- | --- | --- |
| UC-001 | `Pass` | Prototype |
| UC-002, restart | `Pass` | Prototype. Claimed reminder gives nothing |
| UC-002, account change | `Pass` | Already the kept form; now several |
| UC-003, background, skill, tool | `Pass` | Own source is in flight, others asked; a busy Codex or ACP run keeps its tool notice for a turn start. `postUserMessage` returns at admission, so a service that posts under its own state never waits for its own answer |
| UC-003, Model Router | `Pass` | The request text stays last; the answer is matched by request id |
| UC-004 | `Pass` | Claude, native, Codex and Grok Build 2 or later take the message into the turn. DeepSeek, Antigravity and Grok Build 1 (outside a turn it started itself) do not: the message is the next turn start and carries all. No code depends on the runtime here (SR-003) |
| UC-005, undelivered; source throws; Stop before delivery | `Pass` | Settled per notice, each guarded |
| UC-006, external live and reopened | `Fixed` | The recorder follows the published order, but replay moved a notice behind the next message of the same millisecond (AR-001). The rule now asks who wrote the input |
| UC-006, UC-007, native: two messages in a row during one tool call, the first with a notice | `Fixed` | Same cause; SR-001 would have made it worse than today |
| UC-006, native reopened | `Fixed` | The first idea kept native's notice-first order and widened replay. It still put a wake behind a message added to its turn. D-4 stores the shown order |
| UC-006, member, Team, Org | `Fixed` | Two filters for a notice's member row; the handle's goes |
| UC-007, UC-008, UC-009 | `Pass` | |
| Overlap, dependencies, inventory, removals | `Pass` | |

## Guidance For Implementation

- Reproduction to start from: `probes/all-notices-first-input.probe.integration.test.ts` (command in the investigation notes). Its place is the existing describe "AgentRunPlatformNotices…" in `tool-list-update-service.integration.test.ts`, whose DEC-006 and AC-010 cases it replaces. `probes/native-several-notices.probe.integration.test.ts` uses the new names and belongs with `native-skill-notice-history.integration.test.ts`. Tests of an added message fix the clock (all records at one time) or do not wait, for native and for the external recorder; the reviewer's probes in `evidence/arch-rev-001/` show both paths, the real native loop included. The probe with the fixed clock was not run on the prototype, which is gone.
- Tests known to read the old shape: in `tests/unit/agent-execution/agent-runs/` `agent-run-input-preface`, `input-shown-preface`, `agent-run-input-row-order`, `platform-notice-identity`, `agent-run-manager`; `restart-notice`, `restart-resumer`, `account-change-notice`; `model-router`; `configured-agent-execution-handle`; `runtime-handover-notice-service`; `skill-update-notice-parts`; in `agent-memory/` the accumulator, sender and notification tests; the integration suites of skills, tools, background tasks and restart; the fixture `agent-run-execution-profile-fixtures.ts`; and in autobyteus-ts `platform-input-preface-memory`, `present-as-notice-memory`. `typecheck` lists the rest.
- The handle test for "no `member_input` for a platform notice" moves to what the person sees: the adapter presents nothing.
