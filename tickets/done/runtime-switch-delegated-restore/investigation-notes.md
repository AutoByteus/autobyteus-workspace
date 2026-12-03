# Investigation Notes

## Investigation Meta

- Package identifier: `runtime-switch-delegated-restore` (Project Task `autobyteus-workspace-11`)
- Request / ticket: Delegated agent "cannot be restored" after a runtime switch, even though its prior conversation is visible in the UI
- Workspace root: `/Users/normy/autobyteus-org/autobyteus-task-worktrees/runtime-switch-delegated-restore`
- Repository mode: `Git`
- Task worktree / branch: the path above / `codex/runtime-switch-delegated-restore`
- Resolved base remote / branch / revision: `origin` / `personal` / `4a8c53c0f4ecf2e0f7a03700c53d4c568640ecde` (fetched 2026-12-03)
- Finalization target remote / branch: `origin` / `personal` (RELEASE.md, Finalization Target)
- Bootstrap result: worktree created from `origin/personal`; dependencies installed (`pnpm install --frozen-lockfile --prefer-offline`, pnpm 10.28.2 via corepack on Node 22), `pnpm -C autobyteus-server-ts prebuild` done. The install left untracked `autobyteus-application-backend-sdk/dist/` and `autobyteus-application-sdk-contracts/dist/` (build outputs, not to be committed).
- Bootstrap blocker: None
- Current solution revision ID: `SR-002`
- Authorities read (requirements reading gate; 2026-12-03): `references/requirements-engineering.md`, `references/finding-the-cause.md`, `references/ticket-scope.md`
- Investigation status: Requirements investigation complete; root cause reproduced.

## Initial Request And Clarifications

- Original request: Project Task `autobyteus-workspace-11` (delegated by `/project_task_manager`, run `project_task_manager_b9bdef7e859e4da781c68d8fa4a79061`). The user typed "Continue" on a stopped delegated `/data_engineer` run and got "The delegated Agent at '/data_engineer' cannot be restored: it has no saved conversation to continue. Start a new delegation for this work." The Task's evidence points at a runtime switch (Codex → Claude) on that run and asks to determine whether continuity across a switch should be preserved, or the message made accurate.
- Clarifications received: none needed.
- User-supplied facts and constraints: investigate read-only against copies; follow DESIGN.md / TESTING.md / package AGENTS.md; done = root cause with evidence, then continuity with regression coverage for switch-then-restore, or an accurate message; merged and verified on the base branch.
- Initial ambiguity: whether the "substantial prior exchange" the UI showed is conversation lost across the switch, or something else.

## Product And Domain Understanding

- Product area: task delegation (delegated Agent/Team runs), run restore, agent runtime switch, runtime hand-over.
- Affected actors or systems: the user (continues a stopped delegated run from its chat), a delegating agent (Project Task Manager) that messages or re-tasks a stopped delegated run, the server's restore and switch paths.
- Existing purpose: a stopped delegated run can be continued by new input; a run's agent runtime/model can be changed while stopped, and the next input makes the switch real with a hand-over to the new runtime.
- Terminology: **work packet** = the delegation's Task text delivered to the delegated run as its first input, recorded as a `system_task_notification` with `sender_id: "system.task_delegation"` (`TASK_DELEGATION_NOTICE_SENDER_ID`, autobyteus-677 REQ-002, shown in the chat as the run's first notice "New task").

## Source Log

| Date | Source Type | Exact Source / Command / Query | Why Consulted | Relevant Finding | Follow-Up |
| --- | --- | --- | --- | --- | --- |
| 2026-12-03 | Data | `~/.autobyteus/server-data/memory/agents/data_engineer_c79da3f95f464297a13096539fe7c6fe/{run_metadata.json,raw_traces_active.jsonl}` (read only) | The user's run | Runtime `claude_agent_sdk`/`sonnet`, `platformAgentRunId: null`, `pendingRuntimeSwitch.from` = Codex `gpt-6.2-astra` thread `01a23cd4-c17a-72d1-978d-f8b915930a35`, no `cause` (a settings save, not the automatic usage-limit switch). Traces: `system_instruction` + one `system_task_notification` (sender `system.task_delegation`, Task `deutch-lernproject-439`, 8,491 chars with two PTM comments). | — |
| 2026-12-03 | Data | `~/.codex/sessions/2026/12/03/rollout-2026-12-03T17-55-05-01a23cd4-c17a-72d1-978d-f8b915930a35.jsonl` (read only) | What the previous runtime held | 14 lines: session setup, the developer/AGENTS.md context, the Task as the user message, then `task_complete` at 16:55:07.882Z with `last_agent_message: null` and error `usage_limit_exceeded` ("You've hit your usage limit … try again at 9:25 PM"). **The Codex session never produced a reply.** Nothing of the conversation was lost in the switch. | — |
| 2026-12-03 | Data | Second switched run `data_engineer_a490c796166d495f928700ad083f0f50` and its rollout `…01a23cd4-9d45-7411-ae3f-aa45eb89a452.jsonl` | Same minute, same pattern | Task `deutch-lernproject-443` (the teaching-video script: spoken Chinese, quotations, per-question blocks: likely the screenshot's "subtitle formatting, Chinese" text). Same: Codex `usage_limit_exceeded` on turn one, no reply; switched to Claude `sonnet` at 17:58. Which of the two the screenshot shows is not decidable from the data; both are the same case. | — |
| 2026-12-03 | Data | `probes/population.py`, `probes/codex_outcome.py` over all 241 run folders under `memory/agents` (read only) | How common | 9 delegated runs have no `user`/`assistant` record (so `none`): 7 hold only the work packet, 2 hold the work packet plus real tool work (26 and more tool calls: `data_engineer_5a6a08d31b8c4e8e9722470b4fbc4479`, `software_tutorial_video_maker_7c462a4f193d4fceba9dbf54f3b3d920`). All 9 stopped on Codex `usage_limit_exceeded`. 7 still have their Codex binding, 2 have a pending switch. No run without a delegation is affected (the refusal is only for delegated runs). | — |
| 2026-12-03 | Data | PTM comments in the work packet of run c79da3… | Impact | "the continuation run (data_engineer_16b60fdb…) also died without a report: it could not be restored" — `16b60fdb` is one of the 9 (work packet only, Codex usage limit). The PTM then started fresh delegations repeatedly. | — |
| 2026-12-03 | Code | `autobyteus-server-ts/src/agent-memory/services/agent-conversation-activity-inspector.ts` | The classification | `present` only when a `user` or `assistant` record exists in the active file or a complete archived segment; otherwise `none`; damage → `indeterminate`. A work packet is a `system_task_notification`, so a run whose only input is its Task is `none`. | — |
| 2026-12-03 | Code | `src/agent-collaboration/execution/task/delegated-run-restorability.ts`, `run-conversation-availability.ts` | The refusal | Before restoring a delegated run on the user's message (its own stream) or the delegator's `send_message_to` / `delegate_task` by run ID, `none` → `TASK_EXECUTION_CONTEXT_UNAVAILABLE` with the user's exact text. A live entry agent passes without a read. | — |
| 2026-12-03 | Doc | `tickets/done/task-delegation-resource-lifecycle/design-review-report.md` P-02 / AR-002 | Why `none` is refused | The refusal exists so a child does not "silently start fresh … receive only the follow-up, with no work packet or context". Its purpose is the absence of the work packet/context, which a work-packet-only run does have. | — |
| 2026-12-03 | Code | `src/agent-execution/services/standalone-agent-run-lifecycle-service.ts` (`activateOnce`, `activateSwitched`, `activateInFreshSession`, `restoreStarted`) | What a delegated Agent run does when not refused | Pending switch → fresh session of the new runtime, `RuntimeSwitchRecorder` archives the previous records behind the marker, metadata commit clears the pending switch; no inspector call. No switch, external runtime → `platform_restore` of the saved provider session (Codex thread holds the Task). | Verify the delegated Agent run takes this path (architecture). |
| 2026-12-03 | Code | `src/agent-collaboration/execution/backends/configured-agent-activation-planner.ts` | Members and task agents in Teams/Orgs | Uses the same inspector: restore + `none` → `new` / `replace_external_without_conversation` (a fresh session without the Task); switch + `none` → fresh session with no marker and no hand-over. | Same misclassification affects this path. |
| 2026-12-03 | Code | `src/runtime-handover-notices/services/runtime-handover-notice-builder.ts`, `agent-work-journal/services/work-journal-service.ts:115`, `agent-work-journal/reading/journal-entry-reader.ts:54-60`, `agent-work-journal/rendering/non-tool-record-lines.ts:61` | What a new runtime is told after a switch | The work packet is journaled as `Notice:`; `workEntryCount` excludes notices; the hand-over names a file to "read completely" only when a closed file has work entries. For a work-packet-only history the new agent gets a file list but no instruction to read the file that holds its Task. | Requirement REQ-004. |
| 2026-12-03 | Code | `src/run-history/projection/transformers/raw-trace-to-historical-replay-events.ts:175-250` | What the UI shows | The chat history is projected from the same raw traces and shows `system_task_notification` rows: the long Task text is what the user saw as the "substantial prior exchange". The UI and the inspector read the same source; they disagree on whether the Task counts. | — |
| 2026-12-03 | Code | `src/agent-execution/domain/system-task-notification-senders.ts` | Other notice kinds | Notices from skill update, tool list update, team change, background task, usage limit, restart resume, runtime hand-over, model router, Claude/Grok provider turns: none of them is a run's work by itself. | DEC-002 |
| 2026-12-03 | Code | `src/model-routing/services/model-router.ts:110-114` | Why no automatic switch | Model Routing has an on/off; these switches have no `cause`, so they were manual settings saves. Not a defect. | — |

## Relevant Existing Behavior And Supported Product Paths

| Behavior ID | Kind | Supported Trigger Or Governing Contract | Current Supported Product Behavior Path / Lifecycle | Current Outcome / Invariants | Evidence | Confidence / Unknown |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | User / System | The user's message on a stopped delegated run's chat; the delegator's `send_message_to` or `delegate_task` by run ID | Refusal check → inspector over the entry agent's raw traces | A run whose only saved input is its work packet (with or without tool work, with or without a pending switch) is refused: "…has no saved conversation to continue. Start a new delegation for this work." | PRB-01 (Reproduced), code | High |
| BEH-002 | System | Next input after a stopped run's runtime was changed in its settings | Standalone: fresh session of the new runtime, archive + marker, hand-over notice with the next input. Members (planner): with `none`, a fresh session without marker or hand-over. | Continuity across a switch is a designed product behavior (autobyteus-316, 348, 583): history kept, new runtime told where the journal is. | Code (Read) | High for the standalone path; member path read only |
| BEH-003 | System | Hand-over notice text | Names the newest closed journal file with work entries and asks to read it completely; notices are not work entries | Work-packet-only history: no read instruction | Code (Read) | High |
| BEH-004 | System | Restore with no switch, external runtime with a binding | Standalone: resumes the provider session. Planner: with `none` replaces the session with a new one | A Codex thread holding only the Task would be replaced instead of resumed on the planner path | Code (Read) | Medium (planner path not run) |
| BEH-005 | System | A delegated run with genuinely nothing saved (folder or traces missing, or only setup records) | Refused with the `none` text | Correct and accurate there | Code, earlier tickets (EXC-E2E-007) | High |

## Relevant Codebase And Technical Facts

| Path / Component / Contract | Current Responsibility Or Behavior | Requirement Implication | Architecture Question / Design Implication |
| --- | --- | --- | --- |
| `agent-conversation-activity-inspector.ts` | One owner of "does this run have a saved conversation" for both the refusal and the planner | One definition change fixes both callers | Which records count; recognize the work packet by its sender id (shared constant) |
| `delegated-run-restorability.ts` / `run-conversation-availability.ts` | Refusal on `none` / `indeterminate` | Refusal text for true `none` stays | No change expected |
| `configured-agent-activation-planner.ts` | Plans restore/switch for members and task agents from the same inspector | With the fix, a work-packet-only member restores its session or switches with marker + hand-over | External + `present` + no binding → `COLLABORATION_AGENT_CONTINUATION_BINDING_MISSING` (was `new`): check reachability |
| `standalone-agent-run-lifecycle-service.ts` | Delegated Agent run activation, switch always archives | No change expected | Confirm by an integration test |
| `runtime-handover-notice-builder.ts`, `work-journal-service.ts`, `journal-entry-reader.ts`, `non-tool-record-lines.ts` | Hand-over text from journal summaries; the work packet is a `Notice:` | REQ-004 | Where to recognize the work packet as the run's request (journal label vs. summary count) |

## Structural And Payload Surface Inventory

### Payload Or Content Surfaces

- Files: run `raw_traces_active.jsonl` and archived segments (read only by the inspector); `work_journal/*.md` (derived, regenerated from traces); `run_metadata.json` (unchanged by this ticket).
- Readers/writers: the inspector (read), the journal renderer/reader, the hand-over service.
- Evidence paths: above.

### Structural Surfaces

- No API, GraphQL, schema or persisted-format change expected. Internal classification and the hand-over text.

### Potential Structural Impacts To Investigate

- API or external-contract change: absent (refusal code and text for true `none` unchanged).
- Persistence schema or invariant change: absent.
- Security or privacy boundary change: absent.
- Concurrency or lifecycle change: none expected; the planner's choice for work-packet-only members changes (restore instead of new).
- Deployment / migration: none; derived journals may need re-rendering only if the journal label changes (architecture decides).

## Runtime, Probe, Or Reproduction Findings

| Method / Command | Scenario | Observation | Established | Requirement Implication | Artifact / Evidence Path |
| --- | --- | --- | --- | --- | --- |
| PRB-01: `probes/task-only-delegated-run-refusal.probe.test.ts` copied to `autobyteus-server-ts/tests/unit/`, `PROBE_RUN_DIR=<user's run folder> pnpm exec vitest run tests/unit/task-only-delegated-run-refusal.probe.test.ts` (Node 22.x via `/opt/homebrew/opt/node@22`) | Copy of the user's run (two files copied with `COPYFILE_EXCL` into a temp memory root) through the production inspector and the production refusal builder | Inspector → `{kind:"none"}`; refusal → exactly the user's text; the copy unchanged | Reproduced | BEH-001 confirmed; REQ-001/002 | `evidence/PRB-01-real-copy.log` |
| PRB-01 without `PROBE_RUN_DIR` | Synthesized fixture with the same two records | Same result | Reproduced | Implementation starts from this fixture | `evidence/PRB-01-synth.log` |
| Population scan | All 241 local runs | 9 refused delegated runs, all after a Codex usage-limit failure on their first turn(s) | Measured | Scope and preserved behavior | `probes/population.py`, `probes/codex_outcome.py` |

- Temporary diagnostics: None in source. The probe copy in `autobyteus-server-ts/tests/unit/` was removed after the run (git status clean there).
- Reproduction for implementation to start from: `tickets/in-progress/runtime-switch-delegated-restore/probes/task-only-delegated-run-refusal.probe.test.ts` (its assertions describe today's behavior; the fix inverts them).

## Stakeholder And User Evidence

| Source / Actor | Need, Problem, Or Constraint | Evidence Strength | Requirement Implication | Open Question |
| --- | --- | --- | --- | --- |
| User (phone screenshot via PTM, 2026-12-03) | "Continue" must continue the visible work, not force a new delegation | Strong | REQ-001…003 | None |
| PTM work-packet comments | Three restarts of Task 439 with fresh runs because the stopped ones "could not be restored" | Strong | Cost of BEH-001 | None |

## External Contracts, Standards, And Dependencies

| Contract / Dependency | Version / Authority | Relevant Behavior Or Constraint | Evidence | Unknown / Risk |
| --- | --- | --- | --- | --- |
| Codex app server session store | `~/.codex/sessions` | A failed first turn still leaves a thread holding the Task; it can be resumed by its id | Rollout files | Resuming while the usage limit lasts fails again with the provider's own error (honest) |
| Claude Agent SDK | current | Fresh session after a switch; no binding before it starts | Metadata `platformAgentRunId: null` while pending | None for this ticket |

## Persisted Data And State Facts

- Affected stored subject: none written by the change. Classification reads raw traces; journals are derived.
- Location and shape: `memory/agents/<runId>/raw_traces_active.jsonl` JSONL records with `trace_type`, `sender_id`.
- Volume: 241 local runs; 9 affected.
- Readers/writers: inspector (read only), recorder, journal.
- Must be preserved: every existing trace and metadata file byte for byte until the user continues; the user's real run must not be changed by the investigation (it was not).
- Acceptable loss: none.
- Remaining evidence gap: none for requirements.

## Product Design Request Context

- Product Design request in the current input: `Not stated`. No UI change is needed (DEC-003).

## Product Design Findings

N/A — no Product Design request.

## Supplemental Artifact Inventory

| Artifact Path | Owner | Purpose | Scope | Related Requirement / AC IDs | Status | Approval Applicability / State |
| --- | --- | --- | --- | --- | --- | --- |
| `probes/task-only-delegated-run-refusal.probe.test.ts` | Solution Designer | Reproduction (PRB-01) | Inspector + refusal | REQ-001, AC-001, AC-002 | Current | Evidence only |
| `probes/population.py`, `probes/codex_outcome.py` | Solution Designer | Population measurement | Local data, read only | REQ-001 | Current | Evidence only |
| `evidence/PRB-01-*.log` | Solution Designer | Probe output | — | AC-001 | Current | Evidence only |

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Why It Matters | Resolution / Owner | Status |
| --- | --- | --- | --- | --- | --- |
| U-001 | Unknown | Whether a delegated Agent run (agent root) is activated through `StandaloneAgentRunLifecycleService` for both the switch and the plain restore | Decides whether only the classification must change for AC-003/AC-004 | Architecture: read the agent root's activation; prove with an integration test | Open (architecture) |
| U-002 | Unknown | Whether native (`autobyteus`) restore rebuilds the work packet into the working context | AC-005 | Architecture: read native restore | Open (architecture) |
| R-001 | Risk | Planner: external member, work packet present, no binding → `BINDING_MISSING` instead of a fresh session | A changed error on an edge path | Architecture: reachability check | Open (architecture) |

## Architecture Investigation Findings

Authorities read for this phase (2026-12-03): `references/architecture-design.md`, `references/design-principles.md`, `DESIGN.md`, `autobyteus-server-ts/AGENTS.md`, `docs/modules/agent_memory.md`, `docs/modules/agent_work_journal.md`, `GLOSSARY.md`, `tickets/done/message-sender-677/design-spec.md`.

| ID | Finding | Established | Evidence |
| --- | --- | --- | --- |
| AF-001 | **Regression origin.** autobyteus-677 (`2364d6ca8f`, 2026-11-30) re-kinded the work packet from a `user` record to a `system_task_notification` from `system.task_delegation`, live (`task-execution-input.ts:89-95`, `runtime-memory-event-accumulator.ts:36-48`) and stored (migration `message-sender-marks`, `message-sender-trace-conversion.ts:21-36`). The inspector (last changed `a9b5230505`, 2026-10-19) still counts only `user`/`assistant`. Before 677 a packet-only run was `present`. The migration turned stored packet-only runs (e.g. `data_engineer_031efedb…`, 2026-11-25) into refused ones. | Read (git log, code) | `git log -- …/message-sender-marks`, `git log -- …/agent-conversation-activity-inspector.ts` |
| AF-002 | ASM-001 confirmed: one builder (`buildTaskAssigneeWorkPacket`) tags every packet (Agent and Team, first and follow-up Tasks) with `TASK_DELEGATION_NOTICE_SENDER_ID`. | Read | `task-execution-input.ts:89-95` |
| AF-003 | U-001 resolved: a delegated Agent run is collaboration-eligible (`standalone-agent-run-eligibility.ts:8-9`); its input is refused or restored by `StandaloneAgentRunRootManager.inputRefusal` → `postUserMessage` (`:173-185`) and activated by `StandaloneAgentRunLifecycleService.activateOnce` (`:241`: pending → `activateSwitched`, always archives; else `restoreStarted` → `platform_restore`). | Read | Paths above |
| AF-004 | U-002 resolved: native restore needs a working-context snapshot (`working-context-snapshot-bootstrapper.ts:24-58`); with the packet counted the planner chooses `restore_native` exactly as before 677. No native packet-only run exists locally. | Read | Path above |
| AF-005 | R-001: external member, packet present, no binding → `COLLABORATION_AGENT_CONTINUATION_BINDING_MISSING` (`configured-agent-activation-planner.ts:174-178`), the pre-677 behavior. `fresh` mode asserts no activity (`:197-210`); packets are recorded only by a running run, after its activation. | Read | Path above |
| AF-006 | The Work Journal renders every notice `Notice:` (`non-tool-record-lines.ts:61-62`); the reader makes `Notice:` a `notice` (`journal-entry-reader.ts:57`), excluded from `workEntryCount` (`work-journal-service.ts:115`) and from search cards' `Request:` lines (`journal-card-builder.ts:53`). The UI names the packet notice "New task" (`autobyteus-web/localization/messages/en/workspace.ts:14`). A wording change is a renderer revision (`WORK_JOURNAL_RENDERER_REVISION = 5`, `work-journal-models.ts:7`; `agent_work_journal.md:264-279`). | Read | Paths above |
| AF-007 | Built-server switch E2E exists with scripted runtimes, including a delegated copy switching its own runtime (RS-03) and a scripted provider-quota failure (`agy-failure-cli.mjs:356-389`, which replies before failing). | Read | `tests/e2e/runtime/runtime-switch-native-built-server.e2e.test.ts:15-55` |

## Requirement Implications

- The run's conversation was not lost in the switch: the previous runtime never answered. What the UI shows is the work packet, read from the same file the inspector reads.
- The defect is the classification: the inspector does not count a run's work packet, so "no saved conversation" is false for every delegated run that stopped before its first reply, switched or not. The switch is incidental (the user switched because Codex hit its usage limit).
- The switch path already carries history to the new runtime; it needs the work packet counted, and the hand-over must point the new agent at it.

## Notes For Architecture Design

- Scenarios: SCN-001 (switch then continue), SCN-002 (same runtime continue), SCN-003 (delegator message/re-task), SCN-004 (tool work but no reply), SCN-005 (true `none` still refused).
- Verify U-001, U-002, R-001. Keep the refusal text for true `none` unchanged (EXC-E2E-007 asserts it).
