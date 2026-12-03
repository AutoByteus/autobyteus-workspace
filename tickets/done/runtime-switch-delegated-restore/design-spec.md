# Design Spec

## Solution And Approval Basis

- Current solution revision ID: `SR-002`
- Approved requirements baseline / revision, who approved, and approval reference: `requirements-doc.md` at SR-001, approved by the Solution Designer within the direction (user informed in the Solution Designer's conversation, 2026-12-03).
- Behavior-defining supplements and their approval references: None.
- User approval of the design, when the direction requires it: `Not required` (the Task does not ask for design approval).
- Design status: `Ready`
- Canonical investigation-notes path: `/Users/normy/autobyteus-org/autobyteus-task-worktrees/runtime-switch-delegated-restore/tickets/in-progress/runtime-switch-delegated-restore/investigation-notes.md`
- Authorities read (2026-12-03): `references/architecture-design.md`, `references/design-principles.md`, `DESIGN.md` (repository root), `autobyteus-server-ts/AGENTS.md`, `autobyteus-server-ts/docs/modules/agent_memory.md` (Conversation Activity Classification For Restore), `autobyteus-server-ts/docs/modules/agent_work_journal.md` (Rendering, Changing The Wording), `GLOSSARY.md` (searched: "work packet", "New task"), `tickets/done/message-sender-677/design-spec.md` (S-1…S-6), `tickets/done/task-delegation-resource-lifecycle/design-review-report.md` (P-02), `tickets/done/runtime-switch-members/design-spec.md` (D-6, D-7), `TESTING.md` (Choosing the path). `references/design-examples.md`: not used.
- Project design-principle conflicts or discrepancies: None. Note for the docs: `agent_memory.md` says the inspector reports `present` for "canonical prior activity" without naming the records; this change names them there.

## Current-State Read

- The one owner of "does this run have a saved conversation" is `AgentConversationActivityInspector.inspect` (`src/agent-memory/services/agent-conversation-activity-inspector.ts:63-64`, `hasConversationTrace`: `user` or `assistant` only). Two callers decide from it:
  - the delegated-run refusal, asked before any restore on the user's message (`standalone-agent-run-root-manager.ts:173-176`, `inputRefusal`) and the delegator's message/re-task (`cross-run-message-delivery.ts:166,315`), through `run-conversation-availability.ts:28-37` and `delegated-run-restorability.ts:36-45`;
  - the activation planner of configured members and task agents (`configured-agent-activation-planner.ts:96-110` switch, `:152-178` restore).
- A delegated Agent run (the user's case) is a collaboration-eligible standalone run (`standalone-agent-run-eligibility.ts:8-9`); when not refused, `StandaloneAgentRunLifecycleService.activateOnce` (`:241`) switches a pending run (`activateSwitched` → `activateInFreshSession`, `:283-327`: fresh session, `RuntimeSwitchRecorder.record` archives behind the marker, metadata commit) or restores (`restoreStarted`, `:356-399`: `platform_restore` of the saved session). It never asks the inspector.
- **Root cause (regression, autobyteus-677, merged 2026-11-30, `2364d6ca8f`):** the delegation work packet used to be recorded as a `user` record, so the inspector counted it. 677 re-kinded it to a `system_task_notification` from `system.task_delegation` (live: `task-execution-input.ts:89-95`, `runtime-memory-event-accumulator.ts:36-48`; stored: startup migration `message-sender-marks`, `message-sender-trace-conversion.ts:21-36`) and did not update the inspector, nor the Work Journal, which renders every notice as `Notice:` (`non-tool-record-lines.ts:61-62`) and does not count notices as work (`journal-entry-reader.ts:57`, `work-journal-service.ts:115`). So since 2026-11-30 a delegated run that stopped before its first reply is refused, and the migration turned such runs stored earlier (e.g. `data_engineer_031efedb…`, 2026-11-25) from restorable to refused. The runtime switch is incidental: a switch is the user's response to a provider usage limit on the first turn.
- The hand-over notice names a closed journal file to "read completely" only if it has work entries (`runtime-handover-notice-builder.ts:34`), so after the fix of the inspector alone a switched work-packet-only run would get a file list without the read instruction (BEH-003).

## Task Size And Architectural Risk (Mandatory)

- Task size: `Medium`
- Size rationale and supporting evidence: three small production edits in two subsystems (`agent-memory`: the inspector's record rule; `agent-work-journal`: one label, one reader kind, the renderer revision), two module docs, unit tests in four areas and one built-server E2E case with a scripted-CLI fixture case. No new owner, type, API, route or stored shape.
- Architectural risk: `Low`
- Risk rationale and supporting evidence: the existing owners stay; the classification change reaches only runs whose saved records hold a work packet and no `user`/`assistant` record (9 of 241 local runs, all currently refused), and returns them to the rule they had before autobyteus-677 (a work packet counted). Runs with `user`/`assistant` records classify as today. The journal change uses the documented revision mechanism (bumped 5 times since 2026-10-19; `agent_work_journal.md` "Changing The Wording"): journals are derived and rebuilt, raw traces untouched; memory search re-embeds only changed cards in the background. No persisted-format, API, security or concurrency change.
- Escalation trigger: implementation finds a `fresh`-mode activation (`assertNoPriorConversationActivity`) that can run after a work packet was recorded, a work-packet sender other than `system.task_delegation`, or a test layer that needs a real provider to prove AC-003/AC-005 → return `Design Impact`.

## Architecture Investigation Evidence

| Source / Command / Probe | Exact Path / Reference | Observation | Design Decision Supported | Remaining Uncertainty |
| --- | --- | --- | --- | --- |
| PRB-01 (Reproduced) | `probes/task-only-delegated-run-refusal.probe.test.ts`, `evidence/PRB-01-*.log` | Real inspector `none`, real refusal = the user's text, on a copy of the user's run | D-1 | None |
| Population (Measured) | `probes/population.py`, `probes/codex_outcome.py` | 9 refused delegated runs; all hold a work packet; 2 have tool work | D-1 scope | None |
| Code (Read) | `git log` of `message-sender-marks` and the inspector; `tickets/done/message-sender-677/design-spec.md` S-1, S-3, S-6 | 677 re-kinded the packet; inspector untouched since 2026-10-19 | Root cause; D-1, D-2 | None |
| Code (Read) | `task-execution-input.ts:89-95`; `runtime-memory-event-accumulator.ts:36-48`; `message-sender-trace-conversion.ts:4,34` | One live writer and one migration give every packet `sender_id: "system.task_delegation"` (ASM-001 confirmed for Agent and Team deliveries: one builder `buildTaskAssigneeWorkPacket`) | D-1 recognizes the packet by its sender constant | None |
| Code (Read) | `standalone-agent-run-root-manager.ts:173-176`; `standalone-agent-run-eligibility.ts:8-9`; `standalone-agent-run-lifecycle-service.ts:241,283-327,356-399` | U-001 resolved: a delegated Agent run is refused or activated through the standalone root and lifecycle; the switch always archives; no inspector call | No change in the lifecycle | Proven by the E2E case |
| Code (Read) | `configured-agent-activation-planner.ts:96-110,152-195` | Member path: `present` → switch with marker / `restore_external` / `restore_native`; `present` without binding → `BINDING_MISSING` (R-001: the pre-677 behavior for packets) | No change in the planner | None |
| Code (Read) | `autobyteus-ts/src/memory/restore/working-context-snapshot-bootstrapper.ts:24-58` | U-002: native restore needs a working-context snapshot; with a work packet counted, native members plan `restore_native` exactly as before 677 | No change | No native run affected locally |
| Code (Read) | `runtime-handover-notice-builder.ts:32-55`; `work-journal-service.ts:100-120`; `journal-entry-reader.ts:54-60`; `journal-card-builder.ts:53` | Hand-over and search cards read journal entry kinds; a `request` counts as work and appears in cards | D-2 | None |
| Doc (Read) | `docs/modules/agent_work_journal.md:100-130,157-163,264-279` | Labels are documented; a wording change = revision bump, journals rebuilt, changed cards re-embedded | D-2, D-3 | None |
| Test fixture (Read) | `tests/fixtures/agy-failure-cli.mjs:356-389` (`runtime_error`: partial reply, then `quota` error); `tests/e2e/runtime/runtime-switch-native-built-server.e2e.test.ts` RS-03 (a delegated copy switches its own runtime) | A scripted provider-limit failure and a delegated-copy switch already exist in the built-server suite | Verification plan | The fixture's failure case replies before failing: a "fail before any reply" variant is needed |

## Intended Change

Count a run's delegation work packet as saved conversation where the run's history is classified (inspector) and where it is journaled (a request, "New task:"), so a delegated run that stopped before its first reply continues on its own runtime or, after a switch, in the new runtime with a hand-over pointing to its Task.

## Change Scope (Mandatory)

- In scope: UC-001…UC-004. Areas: the inspector's record rule; the Work Journal's line for the work packet and its entry kind; the renderer revision; their two module docs; tests.
- Derived consumers (Principle 11): the journal text feeds (1) `listJournalFiles` → `workEntryCount` → the hand-over's read instruction: now counts the packet (intended, REQ-004); (2) the memory-search card builder (`journal-card-builder.ts:53`): the packet becomes the first `Request:` line of a delegated run's card (the pre-677 content; cards re-embedded in the background by the documented pass); (3) the entry reader's `days`/line counts: unchanged (one entry stays one entry); (4) agents reading journals (hand-over, `read_journal` style reads): see "New task:" instead of "Notice:". The inspector's result feeds the refusal and the planner: both unchanged code, new input for work-packet-only runs.
- Deliberately left alone: the refusal texts and code; the planner and the standalone lifecycle; the hand-over builder and service; the UI; raw traces and metadata (no migration); other notice kinds (still `Notice:` and not conversation); Model Routing and usage-limit handling.
- Follow-ups: None found.

## Relevant Behavior And Production-Path Map (Mandatory)

| Behavior ID | Kind | Approved Requirement / AC IDs | Approved Trigger Or Governing Contract | Relevant Existing Behavior And Evidence Reference | Approved Change Or Preserved Outcome | Target Production Path / Spine ID(s) |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | User / System | REQ-001, 002, 006, 007; AC-001, 002, 007 | User's message on the run's chat; delegator's `send_message_to` / `delegate_task` by run ID | Refused (`none`) — PRB-01 | Not refused when a work packet is saved; refused as today when nothing is | DS-001 |
| BEH-002 | System | REQ-003; AC-003, 004 | First input after a saved switch | Standalone always archives; planner archives only for `present` | Work-packet-only runs switch with marker and hand-over on both paths | DS-002 |
| BEH-003 | System | REQ-004; AC-003, 006 | Hand-over notice with the first input after a switch | No read instruction for a packet-only file | Read instruction names the file holding "New task:" | DS-003 |
| BEH-004 | System | REQ-005; AC-004, 005 | Input to a stopped run, no switch | Standalone resumes; planner would replace | Both resume the saved session / memory | DS-001 |
| BEH-005 | System | REQ-006; AC-002 | Input to a delegated run with nothing saved | Refused | Unchanged | DS-001 |

## Relevant Supplemental Task Artifacts

| Artifact Path | Purpose | Related Requirement / AC IDs | Relationship To This Design | Status / Approval Applicability |
| --- | --- | --- | --- | --- |
| `probes/task-only-delegated-run-refusal.probe.test.ts` | PRB-01 | AC-001, 002, 007 | Implementation starts from it (assertions inverted) | Evidence only |

## Task Design Health Assessment (Mandatory)

- Change posture: `Bug Fix` (regression).
- Current design issue found: `Yes`, narrow.
- Structural triggers that fire:
  - *Derived data / Several kinds or forms* (Principles 11, 1): autobyteus-677 re-kinded a stored record (packet `user` → notice) and the list of its readers missed two (the inspector and the journal's kind). Response: this design lists every reader of the packet record kind (Change Scope, Derived consumers) and fixes each in its owner.
  - *Vocabulary drift* (15): the journal calls the work packet "Notice" while the UI calls it "New task" (`workspace.ts:14`, `SystemTaskNotificationSegment.newTask`). Response: the journal uses "New task".
  - Ruled out: *Behavior by absence* (13): the refusal stays an explicit rule; *Data contract* (17): no stored or exchanged record changes (the journal line is derived text, handled as its documented wording change); *Persisted-data transition* (5): raw traces unchanged; *Hidden dependency* (16): the inspector keeps its existing process default (`getAgentConversationActivityInspector`), no new lookup; *Empty indirection*: no new type.
- Deliberate deviations: None.
- Root cause classification: `Missing Invariant` — the right owners exist (the inspector, the journal renderer/reader) but did not follow a re-kinded record.
- Refactor needed now: `No`.
- Evidence: Current-State Read; investigation notes Source Log.
- Design response: D-1…D-3 below in the existing owners.
- Refactor rationale: ownership and boundaries are healthy; each fact has one owner already.
- Intentional deferrals and residual risk: none. Case 35 of `docs/design-cases.md` (the autobyteus-677 fix) is extended with this ticket by the Solution Designer (Principle 11's reader inventory on a re-kinded record; the file's rule: a repeated mistake joins its case).

## Terminology

- **Work packet:** a delegation's Task text delivered as the delegated run's first input (and as a follow-up Task's input), recorded as `system_task_notification` with `sender_id: "system.task_delegation"` (`TASK_DELEGATION_NOTICE_SENDER_ID`). Shown in the chat as the "New task" notice.
- **Saved conversation (of a run):** its readable complete records include a `user` record, an `assistant` record or a work packet.
- Glossary: `GLOSSARY.md` has no entry for either; this design adds "Work packet" to it (one line, the definition above), since the term is used across the collaboration model and now names a restore rule.

## Section Fill Order

Followed.

## Legacy Removal Policy (Mandatory)

- Obsolete legacy paths and files in this scope: None.
- Compatibility wrappers, dual paths, or legacy fallbacks this design keeps: `None`. The inspector recognizes only the current packet shape: stored pre-677 packets were converted by the `message-sender-marks` migration, so no `user`-shaped packet recognizer is added.

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

`Not Affected`: no stored record or boundary payload changes. Raw traces, metadata and manifests keep their shapes. The Work Journal's line wording is derived output governed by `agent_work_journal.md` (updated there, D-2/D-3).

## Persisted Data / State Transition Decision (Mandatory When Persisted Data May Be Affected)

- Stored subject: raw traces (read only) — `Not Affected`. Work Journal files and memory-search cards — derived.
- Decision: raw traces `Not Affected`; journals and cards `Discard or Rebuild` through the existing renderer-revision rebuild (authoritative source: raw traces; `agent_work_journal.md` "Changing The Wording").
- Rationale: the documented mechanism; no migration. Cost: one rebuild pass at the first memory-search catch-up after the upgrade; only cards whose entries changed (delegated runs' packet entries) are re-embedded in the background.
- Supports: REQ-004, REQ-007.

## Data-Flow Spine Inventory

| Spine ID | Scope | Related Behavior ID(s) | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary End-to-End | BEH-001, 004, 005 | User's message on a stopped delegated run (or the delegator's message) | Run restored and the input delivered, or refused | `StandaloneAgentRunRootManager` (Agent run) / `CrossRunMessageDelivery` (delegator); classification by the inspector | The reported refusal |
| DS-002 | Primary End-to-End | BEH-002 | First input after a saved switch | New runtime's fresh session running with marker and archive | `StandaloneAgentRunLifecycleService` (Agent run); `ConfiguredAgentActivationPlanner` + handle (members) | Continuity across the switch |
| DS-003 | Return-Event | BEH-003 | Hand-over preface taken with the first input | New agent receives the hand-over text naming the Task's journal file | `RuntimeHandoverNoticeService` | The new agent learns its Task |
| DS-004 | Bounded Local | BEH-001 | Inspector reads a run's records | `present` / `none` / `indeterminate` | `AgentConversationActivityInspector` | The one rule changed |

## Primary Execution Spine(s)

- DS-001: `Chat input (agent stream) -> StandaloneAgentRunRootManager.inputRefusal -> DelegatedRunRestorability.refusal -> RunConversationAvailability -> AgentConversationActivityInspector.inspect [D-1] -> (present) resolveRoot -> StandaloneAgentRunLifecycleService.activateOnce -> restoreStarted (platform_restore) -> input delivered`
- DS-002: `Chat input -> (DS-001 refusal: present) -> activateOnce -> activateSwitched -> activateInFreshSession: memory.begin -> new candidate.prepare -> RuntimeSwitchRecorder.record (archive + marker) -> persistAndPublish (pending cleared) -> input dispatch`
- DS-003: `input dispatch -> AgentRunPlatformNotices -> RuntimeHandoverNoticeService.takePreface -> WorkJournalService.ensureCurrent (renders "New task:" [D-2]) -> listJournalFiles (workEntryCount counts the request [D-3]) -> buildRuntimeHandoverNoticeText (read instruction) -> preface + "Continue" to the new runtime`

## Spine Narratives (Mandatory)

| Spine ID | Short Narrative | Main Domain Subject Nodes | Governing Owner | Key Off-Spine Concerns |
| --- | --- | --- | --- | --- |
| DS-001 | The input asks first whether the delegated run can continue; with its work packet counted, it can, and the run's root restores it on its own runtime | Run root, refusal, inspector, lifecycle | Root manager | Closed-Task fence (unchanged) |
| DS-002 | A pending switch starts the new runtime fresh and archives the packet behind the marker | Lifecycle, recorder | Lifecycle service | Metadata commit |
| DS-003 | The hand-over is built from the journal; the packet is a request, so its file gets the read instruction | Hand-over service, journal | Hand-over service | Journal rebuild |
| DS-004 | The inspector scans active then complete archived records and stops at the first conversation record | Inspector | Inspector | Damaged-end rule |

## Spine Actors / Main-Line Nodes

Run root manager, delegated-run refusal, inspector, standalone lifecycle, runtime switch recorder, hand-over service, Work Journal service. Only the inspector and the journal's renderer/reader change.

## Ownership Map

- `AgentConversationActivityInspector`: owns which records make a saved conversation (D-1).
- Work Journal renderer (`non-tool-record-lines.ts`): owns the line of each record kind (D-2). Entry reader (`journal-entry-reader.ts`): owns the entry kind of each line head (D-3). `work-journal-models.ts`: owns the renderer revision.
- Everything else unchanged.

## Thin Entry Facades / Public Wrappers (If Applicable)

N/A — none added or changed.

## Removal / Decommission Plan (Mandatory)

| Item To Remove / Decommission | Why It Becomes Unnecessary | Replaced By Which Owner / File / Structure | Notes |
| --- | --- | --- | --- |
| None | — | — | No dead code found in the touched files (`agent-conversation-activity-inspector.ts`, `non-tool-record-lines.ts`, `journal-entry-reader.ts`, `work-journal-models.ts`); the implementation confirms with the unused-export check |

## Return Or Event Spine(s) (If Applicable)

DS-003 above.

## Bounded Local / Internal Spines (If Applicable)

DS-004: `active records -> hasConversationRecord -> (none) manifest -> each complete segment -> hasConversationRecord -> present | none`, parent owner the inspector. Only `hasConversationTrace`'s predicate changes.

## Off-Spine Concerns Around The Spine

| Off-Spine Concern | Related Spine ID(s) | Serves Which Owner | Responsibility | Why It Exists | Risk If Misplaced On Main Line |
| --- | --- | --- | --- | --- | --- |
| `TASK_DELEGATION_NOTICE_SENDER_ID` (`agent-execution/domain/system-task-notification-senders.ts:70`) | DS-001, DS-003 | Inspector, journal renderer | The one name of the packet's sender | Already shared by the writer and the recorder | A second copy drifts |

## Ownership Boundaries

The refusal and the planner depend on the inspector's result only; neither learns which records count. The hand-over depends on the journal summaries only; it does not learn about packets.

## Boundary Encapsulation Map

| Authoritative Boundary | Internal Owned Mechanism(s) It Encapsulates | Upstream Callers That Must Use The Boundary | Forbidden Bypass Shape | If Boundary API Is Too Thin, Fix By |
| --- | --- | --- | --- | --- |
| `AgentConversationActivityInspector.inspect` | record predicate, manifest walk | refusal (`run-conversation-availability.ts`), planner | A caller re-checking records for a packet itself | Extend the predicate |
| `WorkJournalService.listJournalFiles` | entry reader kinds | hand-over service, search | The hand-over scanning journal text for "You have a new task" | Extend the reader kind |

## Dependency Rules

- `agent-memory` → `agent-execution/domain/system-task-notification-senders.js`: existing edge (`runtime-switch-recorder.ts:3`, `runtime-handover-reader.ts:2`, `runtime-memory-event-accumulator.ts:24`).
- `agent-work-journal/rendering` → the same senders module: new import edge, same direction as `agent-memory`'s (a domain constants module, no owner). Acceptable.
- No process-wide binding added or newly used. The inspector keeps its existing `getAgentConversationActivityInspector()` default (unchanged).

## Interface Boundary Mapping

| Interface / API / Query / Command / Method | Subject Owned | Responsibility | Accepted Identity Shape(s) | Notes |
| --- | --- | --- | --- | --- |
| `AgentConversationActivityInspector.inspect({agentRunId, memoryDir})` | One run's memory | Classify saved conversation | run ID + memory folder | Unchanged signature |
| `nonToolRecordLine(record, translation)` | One record's journal line | Label by kind and sender | `MemoryTraceEvent` (has `senderId`, `models.ts:18`) | Unchanged signature |
| `readJournalEntries(markdown)` | One journal file | Entry kinds | markdown | Unchanged signature |

## Interface Boundary Check

| Interface | Responsibility Is Singular? | Identity Shape Is Explicit? | Ambiguous Selector Risk | Corrective Action |
| --- | --- | --- | --- | --- |
| all three | Yes | Yes | Low | None |

## Main Domain Subject Naming Check

| Node / Subject | Current / Proposed Name | Name Is Natural And Self-Descriptive? | Same Meaning And Name Everywhere? | Naming Drift Risk | Corrective Action |
| --- | --- | --- | --- | --- | --- |
| Journal line of a work packet | `Notice:` → `New task:` | Yes | Yes: UI "New task" (`workspace.ts:14`) | Low | D-2 |
| Inspector predicate | `hasConversationTrace` → `hasConversationRecord` (optional rename only if the implementation touches the name; "trace" here means record) | Yes | Yes | Low | Implementation's choice; no stored name |
| Work packet | GLOSSARY entry added | Yes | Yes | Low | D-4 |

## Existing Capability / Subsystem Reuse Check

| Need / Concern | Existing Capability Area / Subsystem | Decision | Why | If New, Why Existing Areas Are Not Right |
| --- | --- | --- | --- | --- |
| Which records are conversation | Inspector | Extend | Its own rule | — |
| Packet as the agent's request in the journal | Work Journal renderer/reader | Extend | Its own labels and kinds | — |
| Rebuild of journals/cards | Renderer revision + memory-search catch-up | Reuse | Documented | — |

## Subsystem / Capability-Area Allocation

| Subsystem / Capability Area | Owns Which Concerns | Related Spine ID(s) | Governing Owner(s) Served | Decision | Notes |
| --- | --- | --- | --- | --- | --- |
| `src/agent-memory` | D-1 | DS-001, DS-002, DS-004 | Refusal, planner | Extend | — |
| `src/agent-work-journal` | D-2, D-3 | DS-003 | Hand-over, search | Extend | — |

## Draft File Responsibility Mapping

Same as the final mapping; no shared structure extracted.

## Reusable Owned Structures Check

| Repeated Structure / Logic | Candidate Shared File | Owning Subsystem | Why Shared | Redundant Attributes Removed? | Overlapping Representations Removed? | Must Not Become |
| --- | --- | --- | --- | --- | --- | --- |
| Packet sender id | `system-task-notification-senders.ts` (exists) | agent-execution/domain | Writer, recorder, inspector, renderer | Yes | Yes | A packet-recognizer helper (the sender equality is one line) |

## Shared Structure Tightness Check

| Shared Structure / Type / Schema | One Clear Meaning Per Field? | Redundant Attributes Removed? | Parallel / Overlapping Representation Risk | Corrective Action |
| --- | --- | --- | --- | --- |
| N/A (no structure changes) | — | — | Low | — |

## Final File Responsibility Mapping

| File | Owning Subsystem | Owner / Boundary | Concrete Concern | Why This Is One File | Reuses Shared Structure? |
| --- | --- | --- | --- | --- | --- |
| `autobyteus-server-ts/src/agent-memory/services/agent-conversation-activity-inspector.ts` | agent-memory | Inspector | D-1: a record is conversation when `trace_type` is `user` or `assistant`, or `system_task_notification` with `sender_id === TASK_DELEGATION_NOTICE_SENDER_ID`; class doc names the rule | Existing owner | Sender constant |
| `autobyteus-server-ts/src/agent-work-journal/rendering/non-tool-record-lines.ts` | agent-work-journal | Renderer | D-2: a `system_task_notification` from `TASK_DELEGATION_NOTICE_SENDER_ID` → `{kind:"message", label:"New task", …}`; other notices stay `Notice` | Existing owner | Sender constant |
| `autobyteus-server-ts/src/agent-work-journal/reading/journal-entry-reader.ts` | agent-work-journal | Reader | D-3: head `New task:` → `request` | Existing owner | — |
| `autobyteus-server-ts/src/agent-work-journal/domain/work-journal-models.ts` | agent-work-journal | Revision | `WORK_JOURNAL_RENDERER_REVISION` 5 → 6 | Existing | — |
| `autobyteus-server-ts/docs/modules/agent_memory.md` | docs | — | Name the records that make a saved conversation; restore/refusal consequence | Existing doc | — |
| `autobyteus-server-ts/docs/modules/agent_work_journal.md` | docs | — | `New task:` in "Other records" (a request), manifest example revision 6, a revision note | Existing doc | — |
| `GLOSSARY.md` | docs | — | D-4: "Work packet" | Existing | — |
| `docs/design-cases.md` | docs | — | Case 35 extended with this ticket (re-kinded record, missed readers). **Done by the Solution Designer in this branch** | Existing | — |

## Applied Patterns (If Any)

None.

## Target Subsystem / Folder / File Mapping

As the final mapping; tests:

| Path | Kind | Owner / Boundary | Responsibility | Why It Belongs Here | Must Not Contain |
| --- | --- | --- | --- | --- | --- |
| `autobyteus-server-ts/tests/unit/agent-memory/agent-conversation-activity-inspector.test.ts` | File | Inspector | AC-001 (a)–(d), byte-unchanged files, legacy notice without sender → not a packet (QR-002) | Existing | — |
| `autobyteus-server-ts/tests/unit/agent-collaboration/execution/task/run-conversation-availability.test.ts` (or `delegated-run-restorability.test.ts`) | File | Refusal | AC-002 with the real inspector on fixtures (packet-only Agent run and Team coordinator: not refused; nothing saved: refused with the unchanged text) — PRB-01 inverted | Existing | — |
| `autobyteus-server-ts/tests/unit/agent-collaboration/configured-agent-activation-planner.test.ts` | File | Planner | AC-004: real inspector on a packet-only fixture → `switch` with a `RuntimeSwitch` (marker), and `restore_external` with a binding | Existing | — |
| `autobyteus-server-ts/tests/agent-work-journal/rendering/work-journal-file-renderer.test.ts`, `…/services/work-journal-reading.test.ts` | Files | Journal | D-2/D-3: packet → `New task:` and `request`; other notices unchanged; `workEntryCount` 1 for a packet-only file | Existing | — |
| `autobyteus-server-ts/tests/unit/runtime-handover-notices/runtime-handover-notice-builder.test.ts` (and `…-service.test.ts` when it builds from real journals) | File | Hand-over | AC-006: packet-only closed file → read instruction names it; a file with work entries → today's text | Existing | — |
| `autobyteus-server-ts/tests/e2e/runtime/runtime-switch-native-built-server.e2e.test.ts` (new case, e.g. RS-10) + `tests/fixtures/agy-failure-cli.mjs` | Files | Built server | AC-003/AC-005: a delegated copy on the scripted CLI whose first turn fails before any reply (new scripted case: error result with no reply step); (a) same runtime: "Continue" accepted, the saved conversation restored (the CLI receives the turn on the same conversation id); (b) switch to native in the copy's settings, "Continue": accepted, archive segment holds the packet, marker first, pending cleared, the hand-over text the native model receives names the closed journal file and its read instruction, then "Continue" | Existing suite already covers delegated-copy switch (RS-03) | Real provider calls |

## Folder Boundary Check

| Path / Folder | Intended Structural Depth | Ownership Boundary Is Clear? | Mixed-Layer Or Over-Split Risk | Justification / Corrective Action |
| --- | --- | --- | --- | --- |
| Existing folders only | — | Yes | Low | No new files in `src` |

## Concrete Examples / Shape Guidance (Mandatory When Needed)

| Topic | Good Example | Bad / Avoided Shape | Why The Example Matters |
| --- | --- | --- | --- |
| D-1 predicate | `r.trace_type === "user" \|\| r.trace_type === "assistant" \|\| (r.trace_type === "system_task_notification" && r.sender_id === TASK_DELEGATION_NOTICE_SENDER_ID)` | Any `system_task_notification` counts (a skill-update notice alone would make a run "continuable"); or matching the text "You have a new task" | The packet is known by its sender, owned by one constant |
| D-2 journal | `[16:55:05] New task:\n           You have a new task from the agent with sender address "/project_task_manager" …` | `[16:55:05] Notice:\n …` for the packet | Hand-over and search see the Task as the run's request |
| Refusal | Packet-only run → not refused; folder with only `system_instruction` → "…has no saved conversation to continue…" (unchanged) | Changing the text for every case | The text stays accurate where it applies |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate Compatibility Mechanism | Why It Was Considered | Rejection Decision | Clean-Cut Replacement / Removal Plan |
| --- | --- | --- | --- |
| Recognizing pre-677 packets stored as `user` records by their text | Old runs | Rejected | Already `user` records (counted), or converted by `message-sender-marks` |
| A second, packet-aware check inside the refusal only | Narrow fix | Rejected | One owner (inspector) serves the refusal and the planner |
| Hand-over fallback "read the newest closed file with any entry" | Avoid a journal change | Rejected | Would name notice-only files as "work" and keep the vocabulary drift |

## Derived Layering (If Useful)

N/A.

## Change / Refactor Sequence

1. Copy PRB-01 into the restorability/availability unit test and invert it (fails first).
2. D-1 inspector predicate + unit tests; run the refusal and planner unit tests.
3. D-2/D-3 renderer label, reader kind, revision 6 + journal unit tests; hand-over unit test (AC-006).
4. Search every test in every layer that asserts a work packet's journal line `Notice:`, the inspector's `none` for a packet, the journal renderer revision `5`, or the refusal for a packet-only run (TESTING.md "A behavior removed or replaced"): `rg -n "renderer_revision\": 5|RENDERER_REVISION|Notice:|system.task_delegation|no saved conversation" autobyteus-server-ts/tests autobyteus-web` and update each.
5. Scripted-CLI case + built-server E2E case (AC-003, AC-005, AC-007 on a fixture shaped like the user's run).
6. Docs: `agent_memory.md`, `agent_work_journal.md`, `GLOSSARY.md` (`docs/design-cases.md` is already updated on the branch).

## Key Tradeoffs

- Counting the packet in the inspector (one owner) vs. special-casing the refusal: one owner keeps the refusal and the planner consistent, as before 677.
- Journal label change (revision bump, background re-embedding of changed cards) vs. a hand-over-only fallback: the label fixes the vocabulary drift and the search cards too, with the documented rebuild cost.

## Risks

- R-1: the revision bump re-renders every journal at the first memory-search pass after the upgrade (documented; earlier measured ~22 min of background card embedding when 82% of files changed; here only files with a packet entry change). Low.
- R-2: `fresh`-mode activation after a packet was recorded would now throw `BINDING_MISSING` for external members. Read: packets are recorded only by a running run, after its activation; the same rule held before 677. Implementation confirms (escalation trigger).

## Guidance For Implementation

- Reproduction to start from: `tickets/in-progress/runtime-switch-delegated-restore/probes/task-only-delegated-run-refusal.probe.test.ts` (copy into `autobyteus-server-ts/tests/unit/`, run `pnpm exec vitest run <file> --no-watch`; today it passes by asserting the refusal; the fix makes the refusal `null`, so move its scenario into the regular unit test with inverted assertions; do not commit the probe file itself).
- Never use the user's real run folders in tests; fixtures only (QR-001). A copy for an evidence probe is fine (`COPYFILE_EXCL` into a temp root, as PRB-01 does).
- Run both typechecks (TESTING.md), the server unit suite, `tests/agent-work-journal`, and the E2E file with its gate (`RUN_AGY_FAILURE_E2E=1`, scripted CLI, `pnpm -C autobyteus-server-ts build` first). Node 22.
- Environment note: `pnpm` here is reached through corepack (`/opt/homebrew/opt/node@22/bin/corepack pnpm`); a shim on `PATH` is needed for scripts that call `pnpm` (TESTING.md mentions the shim).
