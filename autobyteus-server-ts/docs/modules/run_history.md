# Run History (TypeScript)

## Scope

`src/run-history` owns persisted execution history, resume metadata, workspace
history listing, and read-model projection for standalone Agent runs, Team runs,
and AgentOrg roots.

## Responsibilities

- Persist standalone agent run resume metadata and the V2 standalone history catalog index.
- Persist the current V2 TeamRun state package and the V2 team history catalog
  index.
- Persist the current AgentOrg V1 package family and AgentOrg history catalog
  index without converting either root family into a generic on-disk schema.
- Keep standalone index mutation behind `AgentRunHistoryCatalogService`; normal runtime, GraphQL, and lifecycle code must not rewrite `run_history_index.json` directly.
- Keep team index mutation behind `TeamRunHistoryCatalogService`; normal runtime, GraphQL, and lifecycle code must not rewrite `team_run_history_index.json` directly.
- Keep normal AgentOrg index mutation behind
  `AgentOrgRunHistoryCatalogService`, whose shared catalog core owns the strict
  first-non-empty summary policy. `AgentOrgRunHistorySummaryWriter` remains a
  historical migration owner, not a current runtime query/write path.
- Keep legacy/partial standalone and team index repair explicit and bounded to startup app-data migrations, plus the standalone manual migration script; normal history listing must not perform metadata-directory repair scans.
- Expose resume configuration for stored runs:
  - agent: `agent-run-resume-config-service.ts`
  - team: `team-run-history-service.ts#getTeamRunResumeConfig(...)`
- Keep resume configuration and model-setting editability truthful about General
  Process activity, archive/catalog state, and live Application ownership.
- Validate stopped-run model/settings selections within the fixed runtime:
  external runtimes require fresh catalog membership and target-schema validity,
  while AutoByteus additionally requires verified non-decreasing context for
  replacements. Persist only the coherent `llmModelIdentifier` + `llmConfig` pair.
- For standalone agent runs, frontend follow-up sends should not restore
  directly; the backend `SEND_MESSAGE` command coordinator owns
  restore/start/send lifecycle. WebSocket connection can attach to a durable
  run identity and surface status projection without restoring the runtime.
  Team follow-up sends remain owned by the team restore/resolve boundary.
- Project standalone visible status through `AgentRunStatusProjectionService`, with precedence `COMMAND_OVERLAY` first, active runtime second, prepared/historical metadata fallback third.
- Read a run's stored history from its local memory traces, normalized into historical replay events and sent as history frames (History Read below):
  - agent: `agent-run-view-projection-service.ts`
  - team member: `team-member-run-view-projection-service.ts`
- Group agent and team history by workspace:
  - `workspace-run-history-service.ts`
- List the runs of one Project, grouped like a workspace's
  (`project-run-history-service.ts`; see [Project Run History](#project-run-history)).

## GraphQL Surface

- Agent/workspace history resolver: `src/api/graphql/types/run-history.ts`
- Team history resolver: `src/api/graphql/types/team-run-history.ts`

Workspace + agent operations:

- `listWorkspaceRunHistory(limitPerAgent)` for global/default history grouping, such as recent-history style surfaces. It is not the authority for desktop top-level workspace rows. `limitPerAgent` keeps the newest runs of each agent in each folder (default 6); an explicit `null` keeps every run (the desktop's Runs view).
- `workspaceRunHistory(workspaceId, limitPerAgent)` for history under one visible workspace (`null` as above). The resolver resolves registered filesystem workspace ids through the workspace registry, resolves the fixed default temp workspace id through the temp workspace lifecycle, and rejects missing, unregistered, removed filesystem, or unrelated transient workspace ids.
- `agentRunHistoryPage(agentRunId, root, before, beforeTurnId)`, the one read of a run's stored history
  (autobyteus-688 C-4; see [History Read](#history-read))
- `getAgentRunResumeConfig`
- `agentRunModelOptions(agentRunId)`
- `updateStoppedAgentRunSelection(input)`
- `archiveStoredRun`
- `archiveStoredAgentRunGroup(workspaceRootPath, agentDefinitionId)`, which
  archives one standalone agent group in one workspace (see
  [group archive](#group-archive-from-a-history-header))
- `deleteStoredRun`
- `projectRunHistory(projectId, limitPerAgent = 6)` (`src/api/graphql/types/project-run-history.ts`), the runs listed
  under one Project (see [Project Run History](#project-run-history))

Team operations:

- `getTeamRunResumeConfig`
- `teamRunModelOptions(teamRunId)`
- `updateTeamRunSelections(input)`
- `archiveStoredTeamRun`
- `deleteStoredTeamRun`

Collaboration-root operations:

- `listCollaborationRootHistory`, which returns explicit `agent_team` or
  `agent_org` roots through family-specific strict loaders.
- `getAgentOrgRootHistory(orgRunId)`, a nullable, subject-explicit read of one
  current Org history row. It shares the collection's family projection:
  an active root supplies its native snapshot, otherwise the stored tree is
  read. Blank IDs and invalid/unreadable packages are errors, not empty success;
  an absent row or inactive archived root is null.

### Scoped Org Publication And Full Resynchronization

After launch or an Org context/execution-tree/accepted-external-message update,
the renderer reads the affected Org through `getAgentOrgRootHistory` instead
of requesting a complete mixed history snapshot for that publication. Accepted
results replace/remove only that row; unrelated rows and their identity remain.
Per-root request sequences, store-state identity and the accepted full-snapshot
revision prevent superseded scoped results from overwriting newer full state.
Accepted scoped publication also invalidates older overlapping full reads.
Scoped read errors remain attached to that root and do not erase good history.

Initial loading and full resynchronization remain authoritative. Scoped
publication does not remove global strict package readiness/structural
admission, introduce a persistent index, or promise zero global history I/O.
Navigation compares the displayed fields and Org row references rather than
serializing complete workspace/Org subtrees for equality; it preserves normal
selection, expansion and mounted-Team/task hierarchy.

AgentOrg stored-run operations (owned by the AgentOrg run resolver rather than
the mixed collaboration-root reader):

- `archiveStoredAgentOrgRun(orgRunId)`
- `deleteStoredAgentOrgRun(orgRunId)`

## Last Activity Of A Run

Every Agent history item (`RunHistoryItem`), the workspace Team run item and the Team and Org collaboration root items
(`last_activity_at`) carry `lastActivityAt: String!`: when the run was last active, its delegated work included. The
desktop's Runs view orders by it. `RunLastActivityReader` (`src/run-history/services/run-last-activity-reader.ts`)
derives it at read time and stores nothing:

- an Agent run: the newest memory file of its own folder (`MemoryRunSummaryBuilder`), and, when it collaborates, of
  every run delegated from it (`DelegationIndex.subtreeOf`, each run's own folders);
- a Team or Org run: the newest over every agent its execution tree locates (`TeamRunExecutionTreeLocationService`,
  `AgentOrgExecutionTreeLocationService`), merged with `mergeMemoryAvailability`;
- no memory file anywhere: its `createdAt`.

A tree that cannot be read is logged (`RUN_LAST_ACTIVITY_TREE_UNREADABLE`) and keeps the run's own time; a folder whose
memory cannot be read is logged (`RUN_LAST_ACTIVITY_MEMORY_UNREADABLE`) and skipped. Neither fails the history read. The
default location services are built at first use, because they read the process run managers. The reader depends only
on `memory-run-summary-builder.ts`, `memory-file-store.ts` and the three location services.

## Collaboration Root Package Readiness

Team and AgentOrg history packages share one process-local strict readiness
generation. Normal server startup explicitly rebuilds that generation before
the HTTP server listens. Family history readers and the AgentOrg history
catalog then call the shared `awaitReady()` contract: they reuse the current or
in-flight generation, or lazily start one strict generation when startup has
not established it. A first AgentOrg history read must not force a second full
Team-and-AgentOrg package scan after startup readiness has already completed.

The shared generation is structural: it enforces exact Team/AgentOrg family
placement, required and retired package manifests, execution trees and task
sidecars, and that a message log exists. It reads no message log (autobyteus-358):
a run's log is validated with its tree where it is read — the participant
messages query, reference content and resume — and a damaged log fails those
reads with the reason while the run is still listed and its view still opens
(DESIGN.md rule 7). It does not enumerate or read member
`raw_traces_active.jsonl`, rotated `raw_traces_*.jsonl`, or context-file bytes.
A new Team or AgentOrg run is admitted by checking its own package
(`RootRunPackageReadinessIndex.admitCurrent` → `RootRunPackageCurrentValidator.scanOne`);
the history is not rescanned.
Whole-history attachment-locator conversion and validation belongs to the
one-time migration; exact file availability is checked when that file is
requested.

Readiness failure rejects the history operation; it is not converted into a
successful empty result and cannot publish unvalidated index rows. After
readiness succeeds, Team and AgentOrg catalog queries read their strict current
indexes without scanning trees to derive rows or writing indexes. Readiness
state is reconstructed in memory for each process and changes no history
package or index format, so no persisted-data migration is required.

## Stopped Run Model Configuration

Studio exposes one revision-free edit contract for persisted standalone Agent
and Team runs. `getAgentRunResumeConfig` and `getTeamRunResumeConfig` return the
canonical stored configuration together with `modelConfigEditability`. The
mutable selection is the coherent `llmModelIdentifier` + `llmConfig` pair;
runtime kind, run identity, workspace, automatic-tool policy, provider binding,
Team topology, and all other launch facts remain fixed. Both Save commands
require a nonblank model identifier and an explicitly present, nullable
`llmConfig`; omission is not an implicit request to reuse old settings. Agent
results return `canonicalSelection` (replacing `canonicalLlmConfig`); Team
results retain `canonicalExecutionTree`.

The GraphQL resolvers use `StudioRunModelConfigService` rather than calling the
General history owners directly. That service first reads the canonical
General resume configuration and then asks the read-only
`ApplicationRunOwnershipService` whether the exact identity has a live
Application lease. A General-managed run or a binding in `ATTACHED`,
`TERMINATING`, or `FAILED` state is locked. Application ownership lookup waits
for startup recovery and cross-checks global lookup state, persisted
`applicationId`/`bindingId` provenance, the referenced binding, and contained
Agent/Team identity. Missing or inconsistent ownership evidence fails closed;
it never produces a false editable state or a General write.

`updateStoppedAgentRunSelection` edits the run's **selection**: agent runtime, model and model settings. Its input
carries `runtimeKind`. The run's own agent runtime is a model-only edit in the same session, except when
the validated result's `continuation` is `hand_over` (an AutoByteus model with a smaller
or unknown context window, or a saved model that is no longer offered): then it is a
**model hand-over**, stored as a pending switch whose two sides have the same agent runtime
and made real by the next message like a switch, with the marker "Model changed from … to …";
another agent runtime is an **agent runtime
switch** (below); the previous agent runtime again, while a switch is pending, is its undo. The Team family
(`updateTeamRunSelections`), the Org family (`updateStoppedAgentOrgRunConfig`) and a delegated run's row in its
delegator's Settings (that run's own Save, through the same mutations) edit the same selection with the same rule
(`applyRuntimeSelection`, `run-history/domain/runtime-selection-rule.ts`); see
[Agent Team Execution](./agent_team_execution.md#agent-runtime-switch-of-a-member) and
[User Model Choice And Stop Of A Delegated Run](./agent_communication.md#user-model-choice-and-stop-of-a-delegated-run).
A saved edit of a standalone Agent run also reaches the registered root of that run, so runs it delegates to
afterwards inherit the saved selection ([Standalone Agent Run Root](./standalone_agent_run_root.md#ownership)).

When no Application lease exists, stopped updates delegate to the existing
General lifecycle owners:

- `StandaloneAgentRunLifecycleService.updateStoppedSelection(...)` shares one
  per-run transition lane with restore/activation and commits the validated
  pair to `run_metadata.json` through `AgentRunHistoryCatalogService`.
- `StandaloneStoppedRunSelectionUpdater` (inside that lane) decides model-only edit, switch or undo. A switch is
  allowed only for a started standalone Agent run that is not application-owned or system-owned (`canSwitchRuntime`),
  whoever delegated it: a run delegated on this node or by a peer node switches like any run (CM-10). It validates
  the pair as a fresh selection of the new agent runtime
  (`selectionContextFor`: the stored model counts as the current one only on the run's own agent runtime and while no
  switch is pending). It commits through `AgentRunHistoryCatalogService.commitRunRuntimeSwitch`: the new binding,
  `platformAgentRunId: null` and `pendingRuntimeSwitch { switchId, from }` in `run_metadata.json` (`switchId` is a UUID
  made at the first pending save, kept by later saves of the same switch, new after an undo; it is part of the switch key
  `runtime_switch:<runId>:<switchId>`). A second save before the first message keeps the first `from`. No memory file is
  touched by the save.
- **Whose standing a run has** (`AgentRunHistoryCatalogService.standingOf(runId)`, autobyteus-83: `present`, `archived` or
  `absent`; it reads only and never enters the write queue). A standalone run answers from its own catalog row. A unit run
  of an Org container has no row of its own (`recordPreparedUnit`): its metadata's `containedIn` names its Org and it answers
  from the Org's row, so an Org's agent unit switches like any run (Model Routing's automatic switch, and the person's
  "Switch model" on a failed turn's card, both through `StandaloneInPlaceRuntimeSwitch`), and an archived Org's unit is
  refused as "the run was archived", not found-and-switched. `commitRunRuntimeSwitch` asks the same answer inside its queue.
- The first message makes the switch real in `StandaloneAgentRunLifecycleService.activateSwitched` (the pending field
  decides, inside the same transition lane), through the one `RuntimeSwitchMemory` port (`begin`, `record`, `discard`) in
  this order: `begin` takes a ticket (the switch and the watermark: the ID of the last record the previous agent wrote;
  nothing is written); a fresh session of the new agent runtime is prepared and validated (its candidate may write records
  of its own while it prepares: a native agent's system instruction, Grok's captured instructions); `record` archives the
  records through the watermark as one `runtime_switch` segment (`runtime_kind` of the archived records) and starts the active
  file with the marker (a platform notice record, sender `system.runtime_handover`, correlation id = the switch key, ID derived
  from the key), followed by the candidate's own records, idempotent by key; the activation commit (`recordRunStarted` with
  `clearPendingRuntimeSwitch`) sets the session and removes the pending field in one write. A failure before `record` succeeded
  aborts the candidate, and only when its release is confirmed `discard` removes the records written after the watermark, so a
  failed attempt leaves the previous agent's file as it was. A failure after the marker leaves the metadata pending; sending
  again finds the marker and the segment (the watermark is then ignored) and completes with one marker and one segment.
  A lifecycle built without the port fails closed on a pending switch.
- Every composition that runs external-runtime agents gives both parts of a switch or renewal (autobyteus-599, DEC-007): the
  switch memory, and a `RuntimeHandoverNoticeService` first in the run manager's input preface, so the fresh session's first
  input carries the notice. The studio (`build-studio-server.ts`) uses them for switches and renewals. The Application execution
  profile (`application-execution-profile-builder.ts`, the notice as its only platform notice) and the standalone application
  host (`start-standalone-application-host.ts`, `runtimeSwitching` to the supervisor) use them for renewals and for the
  switches of the application's own conversations: a pick in a chat, or a saved runtime or model
  ([Application orchestration](application_orchestration.md#a-save-reaches-the-conversations-already-there-autobyteus-98)).
  Studio's run-selection surface can't switch an application's run (`canSwitchRuntime`), and the standalone host serves none.
- A started run nobody has spoken in has nothing to resume: AutoByteus's own runtime keeps no snapshot before the first
  message and Codex no session (autobyteus-98). `StandaloneAgentRunLifecycleService.activateStarted` asks
  `AgentConversationActivityInspector` ([Agent memory](agent_memory.md#conversation-activity-classification-for-restore))
  before it restores or switches: `none` is a plain start on the runtime and model stored now, which keeps the run's first
  start time and stores the new session, with no marker and no hand-over, and clears a switch still pending in the same
  write; `present` and `indeterminate` make the pending switch, or restore the saved session.
- A session renewal (autobyteus-599; GLOSSARY "Lost runtime session", "Session renewal") takes the same steps without a
  pending field. When the restore of the saved session fails with that runtime's own not-found answer
  or a [Codex provider refusal or mismatch](codex_integration.md#authentication-and-environment-boundary)
  (`SavedRuntimeSessionMissingError` for exactly the saved session) and the failed restore's release is confirmed,
  `StandaloneAgentRunLifecycleService.restoreStarted` logs `RUNTIME_SESSION_LOST` and calls `activateInFreshSession` with
  `buildSessionRenewal`: same runtime and model on both sides, key `session_renewal:<runId>:<lost session ID>`, marker
  "The saved <runtime> session of this run was no longer available, so a new session continues from the work journal." The
  commit replaces the lost session ID. Any other restore error, a quarantined cleanup (an `AggregateError`), an unconfirmed
  release or a lifecycle without the port fails as before, with nothing written. Team and Org members take the same steps in
  `ConfiguredAgentExecutionHandle` (`configured-agent-session-renewal.ts`, `ConfiguredAgentActivationPlanner.beginSessionRenewal`)
  and commit `replace_lost_session`, a compare-and-set of the lost ID in the root's execution tree (shared with
  `replace_without_conversation`); a delegated run is renewed by the standalone lifecycle. The stored boundary type and marker
  sender stay those of a switch, so the chat, the journal and the notice read a renewal as a switch.
- A change of the runtime's account is the same renewal (autobyteus-498, [Runtime accounts](agent_runtimes.md#runtime-accounts)).
  The run's `conversation_account.json` says on which account and identity its saved conversation was begun. For another
  one, the backend refuses before any program starts (`ConversationOnAnotherAccountError`, a
  `SavedRuntimeSessionMissingError`), the owner logs `RUNTIME_ACCOUNT_CHANGED` and renews with the marker
  "<runtime> account changed, so a new session continues from the work journal." A run without the file began on the
  user's own sign-in. A run that the platform continues after the change (autobyteus-959,
  [After an account change](restart_resume.md#after-an-account-change)) gets that hand-over in front of its account change
  notice.
- The hand-over notice is derived, not registered: `RuntimeHandoverNoticeService` (a platform notice source, first in the
  notice slot) finds from the run's raw traces once per publication that a hand-over is pending (the active file's first record
  is the hand-over marker and no `user` record, or notice record with a `preface`, follows; a bounded, read-only scan) and hands the notice over with the next input
  before the user's text (journals made current first). It survives a restart; if the first input was forwarded without a turn
  id and the process restarted, the notice is carried once more. Its text (`buildRuntimeHandoverNoticeText`) names the newest
  closed journal file with work entries (`WorkJournalFileSummary.workEntryCount > 0`), where the previous agent's most recent
  work is, and asks the agent to read it completely, in parts if long, before replying or continuing; the open file starts with
  the hand-over and is never named as the recent work. Every file stays listed, oldest first; with no such file there is no read
  instruction (autobyteus-583). It then says "An interrupted step in the journal was cut off before it finished; the user did not
  refuse it.", the same after every kind of hand-over (autobyteus-498), and ends with "Background tasks started before this
  hand-over may have been stopped, and you will not be told when they finish; check any you still need." (autobyteus-959).
- The chat of a switched run is read by `AgentMemoryService.getChatRawTraceSnapshot` (both projection methods): the run's
  `runtime_switch` segments in index order, then the active file; compaction segments stay unread.
- `AgentTeamRunManager.updateSelections(...)` shares the root
  transition lane with Team restore. A stopped member can change while its Team runs. Settings never stops a run on Save. Each patch names the root Team `/` or one exact direct Agent address, can
  change only that scope's `runtimeKind`/`llmModelIdentifier`/`llmConfig`, and commits the
  resulting current V2 execution tree. Task nodes and fixed launch identity are
  not mutation targets.

`RunModelSelectionService` resolves the selected model in the fixed runtime's
current catalog. Claude Agent SDK, Codex App Server, Antigravity CLI,
Grok Build and DeepSeek Harness replacements require fresh **offered** catalog membership and valid target settings, without
a platform context-capacity comparison. AutoByteus replacements additionally
require verified positive saved and target capacities, with the target at least
as large as the freshly saved baseline for that scope. Smaller or unknown
AutoByteus capacity fails validation. Picker options are advisory and never
substitute for fresh Save-time validation. There is no additional input-budget,
output-reservation, tokenizer, or compaction-threshold matching rule. Keeping
the same model bypasses the native replacement-capacity comparison, but still
requires exact-current model availability and valid settings. For Claude, a
proven redundant `default` alias is omitted from new offers, but a run already
saved as exact `default` retains its current descriptor/schema and can edit
same-model settings while the raw SDK still reports it. Options return that
nullable current descriptor separately from replacement descriptors; a current
ID is never rewritten merely because a recommended sibling is offered.

The server validates submitted values against the selected model's current
schema and saves only the canonical config it returns. Top-level keys the
schema does not declare (for example a setting a model no longer offers, kept
in saved runs) are left out of the saved config instead of refused; a model
without a schema saves `null`. Invalid types/ranges/enums of declared keys,
undeclared nested keys, missing required values, unavailable models, and
unavailable schemas produce explicit non-success outcomes without persistence.
Successful responses are `UPDATED` or `UNCHANGED`; other outcomes include
`RUN_ACTIVE`, `RUN_ARCHIVED`, `NOT_FOUND`, `MODEL_UNAVAILABLE` (the runtime does
not offer the model now), `MODEL_LIST_UNAVAILABLE` (the runtime's model list could
not be read), `SCHEMA_UNAVAILABLE`, `VALIDATION_FAILED`, `PERSISTENCE_FAILED`,
`PERSISTENCE_INDETERMINATE`, and `INTERNAL_ERROR`. Every result carries the
best canonical state, current editability, and field errors when available so
the client can relock or reconcile instead of assuming success. If a Team write
may have committed but canonical readback fails, the outcome is indeterminate
with the last known tree, not a claimed rollback. The client verifies canonical
state and locks duplicate Save until refresh/Retry succeeds; verification does
not retry the write.

A successful save does not hot-mutate a live backend. The next eligible
General restore of the same Agent/Team/provider identity consumes the persisted
model/settings pair. Save does not compact, convert, reset, or rewrite history
or retained compaction state, and it does not create a new provider conversation.
Ordinary later execution retains the existing runtime compaction algorithm;
future budgets and timing need not be identical across models. There is no
configuration revision, optimistic rebase, or
multi-writer compatibility field. Current metadata and Team V2 packages are
updated in place, so no persisted-data migration is required. Frontend/backend
must use the complete-pair API together; there is no old-client fallback.
See [LLM Management](./llm_management.md#persisted-run-model-selection-validation)
for runtime-specific catalog/schema validation and the AutoByteus capacity limit.

## Project Run History

`ProjectRunHistoryService` (GraphQL `projectRunHistory(projectId, limitPerAgent = 6)`) lists the top-level Agent and
Team runs of one Project for the web's Projects mode. It reads Projects only through the `ProjectRunLinks` port
(`src/run-history/domain/project-run-links.ts`, one method: `startedRunsOf`), bound in
`compositions/project-run-links-composition.ts`; run history never imports Projects. It reads run history rows, never
conversations.

- **Which runs.** Exactly the runs started under the Project: the Project's
  [`project_runs.json`](./projects.md#runs-started-under-a-project), joined with the catalog rows, so an entry whose
  run was never created or was deleted lists nothing. A run is listed under at most one Project. A run that only
  hands out Tasks of a Project (for example a Project Task Manager started in a workspace) is not listed under any
  Project; it stays in Workspaces with its delegated runs. No Org run is listed (Orgs are not started under a
  Project).
- **Grouping and the cap.** Agent runs are grouped by definition like a workspace's
  (`AgentRunHistoryService.listAgentGroupsOf`): each group keeps its `limitPerAgent` newest runs, as in Workspaces,
  with no exceptions. Team runs are uncapped, as in Workspaces. Archived runs and runs of hidden definitions are left
  out, as in Workspaces.
- **Delegated work.** The read returns no delegated rows. The web shows a listed run's delegated runs exactly as in
  Workspaces, whatever Project their Tasks belong to.
- **Shape.** `{projectId, agentDefinitions, teamDefinitions}`; the groups reuse the workspace history objects.
- **Errors.** An unknown or blank Project is `PROJECT_NOT_FOUND`; a server without the composed links answers
  `PROJECT_RUN_LINKS_UNAVAILABLE` (`extensions.code`).
- **Run records unchanged.** Starting a run under a Project changes no file this module owns: metadata, index rows
  and Team trees keep their keys, so older builds read them unchanged
  (`tests/unit/run-history/store/run-records-rollback-shape.test.ts`; the listing: `tests/unit/run-history/services/project-run-history-service.test.ts`).

## Default History Visibility, Archive, And Delete Semantics

The default `listWorkspaceRunHistory` response is intentionally a visible
history tree, not a complete retention inventory. It excludes inactive
standalone agent runs whose V2 catalog row contains `archivedAt` and inactive
team runs whose V2 catalog row contains `archivedAt` before workspace grouping
and count projection. If an archived run or team is active again through a
restore/resume path, it remains visible while active so live work is not hidden.
It also leaves out the standalone runs of internal agents while "Show internal
agents" is off, active or not; they are still recorded and open by run ID (see
[Agent Definition: Internal Agents](./agent_definition.md#internal-agents)).

Archive is a non-destructive visibility action:

- `archiveStoredRun(runId)` writes `archivedAt` on the V2 standalone
  catalog row in `memory/run_history_index.json` through
  `AgentRunHistoryCatalogService`; it does not add standalone archive state to
  `memory/agents/<runId>/run_metadata.json`.
- `archiveStoredTeamRun(teamRunId)` first writes `archivedAt` into the V2
  `team_run_execution_tree.json`, then projects that fact into
  `memory/team_run_history_index.json` through
  `TeamRunHistoryCatalogService`.
- `archiveStoredAgentOrgRun(orgRunId)` writes one canonical `archivedAt` into
  the AgentOrg V1 execution tree and projects it into
  `memory/agent_org_run_history_index.json` through
  `AgentOrgRunHistoryCatalogService`.
- Archive keeps the run metadata/Team or AgentOrg package, raw traces,
  projections, member directories, and catalog/index rows on disk.
- Archive rejects active roots and invalid or path-unsafe ids before catalog or
  package mutation. AgentOrg admission is serialized in the manager's exact-root
  lifecycle lane, so a stale stopped client cannot race a restore.
- Existing standalone, Team, or AgentOrg catalog rows with no `archivedAt` are
  visible by default.

### Group Archive From A History Header

`AgentRunHistoryService.archiveStoredAgentRunGroup({ workspaceRootPath,
agentDefinitionId })` backs the `archiveStoredAgentRunGroup` mutation. It
selects every unarchived standalone catalog row of that `agentDefinitionId`
whose canonicalized workspace root matches the canonicalized input. This
includes runs beyond the `limitPerAgent` listing cap, which the client never
sees. The server, not the client, owns that selection.

- Blank `workspaceRootPath` or `agentDefinitionId` is an error; nothing is
  written.
- All or nothing for running runs: if any selected run is active according to
  the catalog status projection, the call archives nothing and returns those
  ids in `activeRunIds`.
- Otherwise each run is archived in turn through the same per-run
  `catalogService.archiveRun`, so the per-run archive semantics above apply. A
  run that fails, for example because it became active after the check, is
  returned in `failedRunIds`; the others are still archived.
- The result is `{ archivedRunIds, activeRunIds, failedRunIds }`. Archived rows
  and run folders stay on disk. A repeated call on an already archived group
  is a no-op.

Team and AgentOrg listings are not capped, so their group archive needs no
server mutation. The web client archives the listed root ids one at a time
through `archiveStoredTeamRun` / `archiveStoredAgentOrgRun`.

Permanent delete remains a separate destructive action. `deleteStoredRun` and
`deleteStoredTeamRun` remove the persisted run/team storage and corresponding
history index entries instead of only hiding the row.
`deleteStoredAgentOrgRun(orgRunId)` likewise removes only the confirmed exact
stopped AgentOrg package and its AgentOrg index row. It does not delete the
AgentOrg definition, referenced Agent/Team definitions, workspace registration,
providers, or sibling histories. The current product slice does not expose an
archived-list or unarchive GraphQL/UI path; archived data remains retained on
disk for future recovery tooling. No migration is introduced.

After a committed permanent delete, the three delete owners (`AgentRunHistoryService`,
`TeamRunHistoryService` and `AgentOrgRunService`) tell the episodic catalog
(`runDeleted(root)`), so the run's entries leave its agents' catalogs; a refused or
failed delete tells it nothing, and archive never does
([agent_episodic_catalog.md](agent_episodic_catalog.md)).

## Workspace Registry Interaction

Run history is retained independently of workspace-list visibility. Removing a workspace from Workspaces deletes the workspace registry entry only; it does not delete `memory/run_history_index.json`, `memory/team_run_history_index.json`, standalone metadata or Team package directories, raw traces, artifacts, or generated files.

Top-level desktop workspace rows should come from the visible workspace list via
the `workspaces()` query. Historical run/team records for an unregistered or
removed root must not recreate a top-level workspace row. When a visible
workspace row is expanded, the frontend calls
`workspaceRunHistory(workspaceId, limitPerAgent)` so history is loaded for that
resolved root. Registered filesystem rows resolve through the registry; the
fixed default temp workspace row resolves through the temp workspace lifecycle
and is intentionally non-removable. Re-adding the same filesystem root restores
the deterministic workspace id and allows the preserved history for that root to
be shown again.

`listWorkspaceRunHistory(limitPerAgent)` still returns grouped history across roots for global/recent-history consumers that intentionally need that broader view. Those consumers should not be treated as workspace-list authorities.

## Standalone Status Projection And Prepared Identities

Standalone workspace history rows separate durable catalog facts from live
runtime projection. The standalone GraphQL history item exposes these catalog
facts from the V2 index:

- `runId`
- `summary`
- `createdAt`
- `archivedAt`
- `terminatedAt`

It also exposes list-time status projection fields:

- `status`: public UI status (`offline`, `initializing`, `idle`, `running`, or
  `error`).
- `isActive`: whether the row currently represents active/current work for
  visibility and archive filtering.
- `shouldConnectStream`: whether the frontend should connect to
  `/ws/agent/:runId` even when there is not yet an active runtime subject, for
  example while a command overlay is initializing.
- `statusSource`: `COMMAND_OVERLAY`, `ACTIVE_RUNTIME`, `PREPARED_IDENTITY`,
  `HISTORICAL_METADATA`, `TERMINATED_METADATA`, or `MISSING`.

Standalone history rows no longer expose or persist `lastKnownStatus`,
`lastActivityAt`, or `activationState`. Live status is runtime/command-overlay
state; the history catalog is not a durable status log. Projection precedence is
command overlay first, active runtime second, and prepared/historical metadata
fallback third. A command overlay `initializing` projects as active and stream
connectable with `statusSource=COMMAND_OVERLAY`; a command overlay `error`
projects as non-interruptible `error`. If a row has `terminatedAt` and no active
projection, the list response reports `status=offline` and
`statusSource=TERMINATED_METADATA`.

## Team Live Projection And V2 Catalog Rows

Team workspace history rows separate durable package/catalog facts from live
runtime projection. The team GraphQL history item exposes catalog facts from
`memory/team_run_history_index.json`:

- `teamRunId`, `teamDefinitionId`, and `teamDefinitionName`;
- root `workspaceRootPath`;
- `summary`, `createdAt`, `archivedAt`, and `terminatedAt`.

It also exposes:

- `isActive`: the manager-owned binary fact for the root TeamRun;
- `members`: flat configured-Agent status snapshots derived from the V2 tree and
  current runtime state; and
- `rootTeam`: the flat V2 execution-tree projection used for direct-Agent and
  task-execution display and reopen.

`TeamRunHistoryService` starts from admitted catalog rows, reads the matching
current execution tree, and skips rows whose tree is missing or invalid. It does not read
`team_run_metadata.json` or reconstruct a tree from flat members. The tree owns
coordinator identity, complete Team defaults, complete Agent launch snapshots,
application binding, handoffs, and delegated child executions. The index owns the
list-oriented summary and `terminatedAt` while projecting identity, creation,
root workspace, and archive facts from the tree.

`TeamRunLiveProjectionService` derives root `isActive` and exact configured-Agent
status snapshots from the active manager at list time. If a Team has no active
runtime, `isActive` is false and its Agents default to `offline`; no five-state
root status is calculated or persisted. Catalog rows do not persist
`lastKnownStatus`, `lastActivityAt`, or `deleteLifecycle`.

AgentOrg history is a separate current package family. The unified
`listCollaborationRootHistory` query returns an explicit `root_subject_kind`
(`agent_team` or `agent_org`) plus the family projection. AgentOrg rows start at
`memory/agent_org_run_history_index.json`; `AgentOrgRunHistoryCatalogService`
and `AgentOrgRunPackageCatalog` require the matching V1 execution tree and both
V1 sidecars. The coordinator-free `rootOrg` contains direct Org Agents and
direct mounted Teams with their direct Agents. Family-specific loaders remain
authoritative; the unified list does not convert either persisted root into a
generic on-disk schema.

A run's title is the content of its first message, whoever sends it. For a run the owner starts, that is the
first accepted message from the window (`AgentRunService.recordRunActivity`, `TeamRunService.recordRunActivity`).
For an Agent or Team run a peer node starts by delegation (see [Remote Collaboration](remote_collaboration.md)),
it is the delegated task description: once the run's root accepts the peer's work packet,
`RemoteMessageReceiver` records the packet's content (the description, not the task notification built on this
node) through `AgentRunService.recordRunTitle` / `TeamRunService.recordRunTitle`, which the window paths also go
through (autobyteus-269). For a run an application starts, it is the first input the application sent the run (a
launch's initial input included): the application execution scope records it through the same `recordRunTitle` once
the run accepts it (autobyteus-732, SR-010); Agent activity shows it as the run's request. The catalogs apply the same
rule to all of them: compacted to one line of at most 100
characters, and the first non-empty value wins, so a later owner message does not replace it. Runs stored before
this rule keep their empty title (no migration).

AgentOrg summaries follow the established Team first-message rule. Only a
successfully accepted external `SEND_MESSAGE` with non-empty compacted content
to an exact configured direct or mounted-Team Agent qualifies. The shared
compactor collapses whitespace, trims, and caps the title at 100 characters
(97 plus `...` when truncated). The first non-empty summary wins; later,
task-scoped, inter-Agent, task/system, approval/interrupt, rejected, and failed
inputs cannot replace it. Before any qualifying input, an empty summary remains
valid and clients display `New - <AgentOrg name>`.

The AgentOrg catalog serializes normal-runtime attempts and supplies a strict
row snapshot to `AgentOrgRunHistorySummaryWriter`. A successful first write is
atomically replaced and strictly reread before the catalog adopts it. The
shared `atomicWriteJsonFile` returns the original operation to its caller while
storing a distinct handled settlement tail for per-path ordering and cleanup.
Consequently, a caller can observe one deterministic write failure without an
unhandled-rejection escape, later queued same-path writes remain ordered, and
the failed write does not poison the process or queue.

Startup migration `20260905_agent_org_history_first_message_summary_v1`
preserves existing non-empty values and considers configured-member complete
trace corpora only for empty rows. Root communication/task sidecars can
disqualify internal provenance but never qualify it. The migration writes only
one uniquely earliest qualifying external user trace; absent or ambiguous
evidence retains the valid empty fallback with `SUCCEEDED_WITH_WARNINGS`, while
required structure or selected-value persistence/reread failures are
`FAILED`. Normal list/read paths never scan traces to repair summaries.

Prepared-new run identities are explicit metadata facts, not inferred from a
missing `platformAgentRunId` and not represented by a persisted
`activationState`. Prepared metadata stores `preparedAt`, `preparedExpiresAt`,
`platformAgentRunId: null`, resume configuration, and the memory directory. A
prepared identity has a memory directory and V2 catalog row, but no runtime
until the first backend-owned `SEND_MESSAGE` activates it. Activation records
`startedAt` and the exact external provider ID when applicable while preserving
the catalog row. Native AutoByteus activation keeps `platformAgentRunId: null`.
GraphQL `prepareAgentRun` may return `activationState: "PREPARED"`
as a launch API response field, but that value is not a stored standalone
history or metadata field. Explicit cancellation, the undo of a failed one-call
creation and the startup removal of empty never-started runs remove only
unactivated prepared identities (see `agent_execution.md`). There is no
age-based cleanup: `preparedExpiresAt` is written but not enforced.

## Recorded Antigravity Native Tool Inputs

For newly recorded `antigravity_cli` native calls, the backend selects reliable
call-specific typed inputs before the first canonical tool STARTED event. The
ordinary recorder stores that first snapshot; saved projections and Activity
consume the recorded arguments without reading AGY's local transcript. Removing
the provider source does not remove inputs already captured in AutoByteus history.

The same rule applies to future calls after normal run restoration with its
exact saved provider conversation binding. Previously recorded summary-only
calls remain readable and unchanged; neither reopen nor restore backfills them.
No history schema migration, alternate archive or tool replay is introduced.
If the producer cannot safely associate detailed evidence, the verified stream
summary is the recorded result, not a claim of complete inputs. Result/output
or edit-diff recovery is separate and is not performed by this path.

Source guards, association, bounded reads and lifecycle cancellation belong to
the [Antigravity runtime](./antigravity_cli_runtime.md), not history readers or
frontend hydration.

## Persistence Files

Memory root:

- `memory/run_history_index.json`
- `memory/team_run_history_index.json`
- `memory/agent_org_run_history_index.json`
- `memory/agents/<runId>/...`
- `memory/agent_teams/<teamRunId>/...`
- `memory/agent_orgs/<orgRunId>/...`

Standalone agent persisted files:

- V2 catalog index: `memory/run_history_index.json`, with rows containing only
  `runId`, `agentDefinitionId`, `agentName`, `workspaceRootPath`, `summary`,
  `createdAt`, `archivedAt`, `terminatedAt`, and the optional
  `hasCollaboration: true` (written by the run's first delegation; it
  tells the last-activity read to include the run's delegated work)
- metadata: `memory/agents/<runId>/run_metadata.json`, containing resume/config
  and prepared/start facts such as `runId`, `agentDefinitionId`,
  `workspaceRootPath`, `memoryDir`, `runtimeKind`, `llmModelIdentifier`,
  `llmConfig`, `autoExecuteTools`, `platformAgentRunId`,
  `preparedAt`, `preparedExpiresAt`, `startedAt`, optional `address` and
  `launchSource` (written when it first collaborates, or by its delegation),
  optional `delegatedFrom` `{delegatingRun, delegatorAgentRunId, nodeId?}` (a
  delegated run, written once), and optional `applicationExecutionContext` (an
  application-owned run never delegates)
- the run's own message log `memory/agents/<runId>/communication_messages_*.jsonl`
  (see Message logs below). A delegated run is a run of its own with the same
  files, listed in history as its own row (autobyteus-461); there is no
  `collaboration/` folder and no tree file. See
  [Standalone Agent Run Root](./standalone_agent_run_root.md).
- deleting a run from history removes only its own folder: the runs it delegated
  to keep theirs and stay runs of their own.
- startup migration `20261111_delegated_runs_own_runs_v1` (autobyteus-461) converted
  the earlier shapes once: `taskAgent` became `delegatedFrom` (with `address` and
  `launchSource` moved up), the standalone `collaboration_tree.json` and the trees'
  `taskExecutions` lists were removed (peer links moved to their Task entries), a
  delegated team was rebased to `/`, and a user-started run's log moved up out of
  `collaboration/`. A Settings edit a user had saved on a delegated run
  (`userLaunchSelection`; a team-level edit reaches each member that followed the
  team) became that run's own launch as one unit: the edit's agent runtime when it
  names one (else the runtime the run started with), its model and its model
  settings. An edited run or member records the Settings source
  (`{ origin: "settings", fallbacks: [] }`), the source a live Settings save
  records, so it is not shown as inherited from the run; an unedited member keeps
  its recorded source (autobyteus-508 corrected the first version of this
  conversion, which dropped the runtime). A run it cannot convert is left intact
  and reported.
- runtime memory artifacts: all runtimes can have `memory/agents/<runId>/raw_traces_active.jsonl`; native AutoByteus runs additionally own `working_context_snapshot.json`, while new Codex/Claude recording does not create or update that snapshot
- rotated raw-trace segments after native compaction or provider-boundary rotation: `memory/agents/<runId>/raw_traces_manifest.json` plus direct `memory/agents/<runId>/raw_traces_<zero-padded-index>.jsonl` files

Team persisted files:

- V2 team catalog index: `memory/team_run_history_index.json`, with rows
  containing only `teamRunId`, `teamDefinitionId`, `teamDefinitionName`,
  `workspaceRootPath`, `summary`, `createdAt`, `archivedAt`, and
  `terminatedAt`
- current execution tree:
  `memory/agent_teams/<rootTeamRunId>/team_run_execution_tree.json`, containing
  creation/archive facts, application binding, handoffs, one flat configured
  root with direct Agents. It holds nothing of the runs the team delegated to
  (autobyteus-461): an older file's `taskExecutions` list is read as an unknown
  field and never written. The root carries a complete
  `defaultLaunchConfiguration` (and `defaultLaunchSource` when the team was
  started by a delegation); every direct configured Agent carries a complete
  `launchConfiguration` (and its own `launchSource`). A delegated team run's tree
  is rooted at `/` and carries `delegatedFrom`. The tree has no `collaborators`
  list (startup migration `20261015_collaborators_to_delegated_runs_v1`).

  Per-agent launch records (see
  [Launch configuration of a delegated run](./agent_communication.md#launch-configuration-of-a-delegated-run)):
  - `launchSource` (an Agent, or a Team member) and `defaultLaunchSource` (a
    Team) are `{origin, fallbacks}`. `origin` is `agent_default`,
    `team_default`, `inherited`, or `configured` ("As configured in this run").
    Each fallback is `{layer, runtimeKind, llmModelIdentifier, reason, detail}`
    for a configured layer that was skipped. Note text is rendered from it and
    never stored. A member without its own `launchSource` shares the Team's.
    The source is provenance only: it never decides the launch.

  The tree is read tolerantly
  (known required fields and invariants; `schemaVersion`, `settledAt`, and
  unknown keys ignored) and written exactly with no `schemaVersion`.
- member runtime memory artifacts: direct members use
  `memory/agent_teams/<rootTeamRunId>/<agentRunId>/...`. Every supported runtime
  can persist `raw_traces_active.jsonl`; only native AutoByteus continuation
  owns new `working_context_snapshot.json` writes.
- optional member rotated raw-trace segments: stored beside the member memory artifacts in that root-hierarchical Team/Agent directory, for example `memory/agent_teams/<rootTeamRunId>/<...ancestorTeamRunIds>/<agentRunId>/raw_traces_manifest.json` plus direct `raw_traces_<zero-padded-index>.jsonl` files
- message log: `memory/agent_teams/<rootTeamRunId>/team_communication_messages_active.jsonl`
  plus sealed `team_communication_messages_<6 digits>.jsonl` files (see Message logs below)
- older packages may still contain a released
  `task_delegation_records.json`; it is neither required nor read, and it stays
  untouched on disk

AgentOrg persisted files:

- V1 Org catalog index: `memory/agent_org_run_history_index.json`, with rows
  containing `orgRunId`, definition identity, workspace, summary,
  creation/archive facts, and termination fact
- current execution tree:
  `memory/agent_orgs/<orgRunId>/agent_org_run_execution_tree.json`, containing
  `subjectKind: "agent_org"`, a coordinator-free `rootOrg`, direct Org Agents,
  direct mounted Teams with their direct Agents, handoffs, effective launch
  configurations, concrete identities and application binding (nothing of the runs
  the org delegated to); read tolerantly and written exactly like the Team tree
- message log: `memory/agent_orgs/<orgRunId>/agent_org_communication_messages_active.jsonl`
  plus sealed `agent_org_communication_messages_<6 digits>.jsonl` files

Message logs (append-only, since `append-only-message-logs`):

- Each run's message log is a set of JSON Lines files in the run's folder, named by family:
  `communication_messages` (an agent run's log in `agents/<id>/`, user-started or
  delegated, TC-13), `team_communication_messages` (a team run),
  `agent_org_communication_messages` (an org run). `MessageLog`
  (`src/run-history/store/message-log.ts`) is the only owner of these files.
- A message is appended to `<base>_active.jsonl` as one line (exactly the seven message fields,
  compact JSON) and synced. When the active file has reached 4 MiB, it is renamed to the next sealed
  file `<base>_<6-digit index>.jsonl`; appends and rotation never write a sealed file again (the one
  exception: the released locator migration's one-time startup repair, DEC-008). A message larger
  than the limit is stored whole.
- Reading takes the sealed files in index order, then the active file; a line counts only when its
  `\n` is present (an unfinished last line is an append that never returned success, and the next
  append cuts it off); any other invalid line fails the read; each message ID is kept once; the
  result is sorted by `createdAt`. A log file has no header or version: the folder names its run.
- Startup migration `20261018_append_only_message_logs_v1` converted the earlier JSON logs
  (`<base>.json`) and removed each after it read back equal. A JSON message log left in a team or
  org package is retired residue: readiness does not admit that run.
- older packages may still contain a released
  `agent_org_task_delegation_records.json`; it is neither required nor read
- rooted member runtime artifacts below `memory/agent_orgs/<orgRunId>/...`,
  resolved by root identity and concrete configured/task ancestry

Important identity/storage rules:

- Delete, archive and prepared-run cancel of a standalone run go through
  `StandaloneRunLiveness.releaseForHistory`: refused while the host runtime is active; when the host
  is down but the run still has a `StandaloneAgentRunRoot` (a root outlives a crashed host), the
  manager's `endRoot` ends the root and its children first, then history changes. Only a root that cannot be ended
  refuses the change. See [Standalone Agent Run Root](./standalone_agent_run_root.md#root-lifetime).
- `AgentRunHistoryCatalogService` is the normal semantic owner for standalone
  catalog mutations: prepare/create, first/explicit summary update,
  archive/unarchive, terminate, delete/cancel, and catalog flush
- Run-history owns standalone metadata/catalog semantics, but it must not own
  duplicate memory-directory composition. Standalone storage paths resolve
  through `src/agent-memory/store/agent-memory-layout.ts` and already-persisted
  `memoryDir` values; team/member storage paths resolve through the shared
  `AgentMemoryLocationService`.
- `TeamRunHistoryCatalogService` is the normal semantic owner for Team catalog
  mutations: create/restore, first/explicit summary update,
  archive/unarchive, terminate, delete/cancel, and catalog flush
- `AgentOrgRunHistoryCatalogService` is the normal semantic owner for AgentOrg
  catalog mutations; `AgentOrgRunPackageCatalog` admits only complete current
  V1 packages
- Team and AgentOrg catalogs share the narrow
  `CollaborationRunHistoryCatalogCore` policy: state and write queues are keyed
  by resolved memory directory **and family**, initialization strictly reads
  the existing index once per process-local state, and queries expose only
  admitted rows with normalized summaries. The index decides history-row
  membership and index-only summary/termination facts. Execution trees remain
  authoritative for package details and tree-owned archive facts at lifecycle
  mutation or explicit repair, not an implicit source of missing rows.
- A missing Team or AgentOrg index reads as an empty catalog; a corrupt index
  fails visibly and is not overwritten. A valid tree without an index row stays
  unlisted until an explicit local repair. First and subsequent catalog queries
  do not reconcile trees, write an index, or infer lost index-only facts.
- ordinary message activity and live status transitions must not rewrite any
  standalone, Team, or AgentOrg history index
- normal standalone history listing reads the V2 index/in-memory catalog; it
  does not scan every `memory/agents/*/run_metadata.json` to repair missing rows
- normal Team history listing starts from admitted index rows and reads each
  row's current `team_run_execution_tree.json`; it does not read predecessor
  `team_run_metadata.json`, reconstruct topology from flat members, or admit an
  incomplete package
- normal AgentOrg history listing starts from the AgentOrg index and reads each
  current execution tree and sidecar set; it never falls back to a Team package
- Team archive, unarchive, and delete acquire the family catalog queue before
  the manager's exact-root `withInactiveHistoryMutation` lane. The managed-root
  check happens inside that lane, so restore cannot race a stale precheck;
  determinate archive failure compensates and verifies prior tree/index state.
  AgentOrg archive/delete retain the same queue-before-manager-lane order.
- Missing-row recovery is the explicit offline, local-only
  [`repair-collaboration-run-history-index`](../../scripts/repair-collaboration-run-history-index.md)
  command: dry-run by default, backup and strict readback on apply, never a
  normal query/startup or imported-memory operation. Existing valid current
  Team/Org index arrays are directly usable without a data migration.
- `TeamRunPackageCatalog` and `AgentOrgRunPackageCatalog` perform bounded family-
  specific admission and exclude predecessor, incomplete, malformed, or
  unsupported roots from runtime/history
- `TeamRunMetadataMemberTreeMigration` and
  `TeamRunHistoryIndexV2AppDataMigration` remain legacy migration boundaries;
  current runtime code does not depend on schema-v3 Team metadata
- `20260814_team_run_execution_tree_v1` owns predecessor interpretation and
  promotion to a complete migration-owned V1 package
- `20260823_repair_team_agent_memory_layout` uses that V1 intermediate to repair
  unambiguous nested-member directory layout
- `20260824_team_run_execution_tree_v2` is the required current-schema cutover:
  it preserves the existing execution facts, adds `/` at the root, maps runtime
  labels, and materializes every Team default from its unique direct coordinator
  launch snapshot before current readers operate
- `20260901_agent_org_flat_team_families_v1` is the required startup-only
  fixed-depth family cutover. Current flat Team V2 packages remain native with
  zero writes; supported former multi-Team packages become AgentOrg V1 packages
  and index rows. Preflight, atomic replacement/rename, reread validation, and
  deterministic restart Retry precede target-only admission. Two exact
  root-local outcomes remain failed item details, contribute to `failedCount`,
  and produce terminal `SUCCEEDED_WITH_WARNINGS` only when no fatal outcome is
  present: a missing required legacy `team_run_execution_tree.json` before a
  candidate plan exists (the source is unchanged), and a repository-typed
  malformed/conflicting legacy token-attribution-data rejection (the root SQL
  transaction rolls back and the affected Org remains locally guarded). The
  shared runner skips that terminal warning on later startups. Root/family/tree
  structural faults, SQL/query/update faults, changed preconditions, strict
  reread or dependency failures, and every other sidecar, locator, writer,
  commit, index, cleanup, postcondition or unknown failure remain `FAILED` and
  retryable; global token discovery and any other fatal outcome dominate
  warnings.
- `20261015_collaborators_to_delegated_runs_v1` is the required startup-only
  conversion of the removed collaborator concept (registered last). For every Agent-root
  `collaboration_tree.json`, Team `team_run_execution_tree.json` and Org
  `agent_org_run_execution_tree.json` that still holds a `collaborators` list it
  (1) validates each entry with a migration-owned frozen schema
  (`migrations/collaborators-to-delegated-runs-v1/released-collaborator-entry-v1.ts`),
  (2) stamps `source` on stored copies that had none at a collaborator's (or collaborator
  Team member's) address, at any depth, so they keep restoring, (3) appends each entry to the
  root-level `taskExecutions` as an **unowned** delegated run in `addedAt` order (delegator =
  `addedViaAgentRunId`, `startedAt` = `addedAt`, catalog `source` from the entry's snapshot,
  `userLaunchSelection`/`userTeamLaunchSelection` carried over, a Team entry's members, handoffs,
  defaults and stored copies mapped), removes `collaborators`, (4) validates the result with the
  current reader and writes the one tree file atomically, then re-reads it with the current
  store. Only that file changes: memory folders, messages, context files and token records stay
  where they are, because a collaborator's memory already sits where a root-level copy's memory
  sits in every family. Per-tree dispositions: `MIGRATED`, `SKIPPED_ALREADY_CURRENT` (no or an
  empty `collaborators` list; re-runs change nothing), `PRESERVED_TREE_UNREADABLE_WARNING`
  (missing or unparseable tree, left untouched), `FAILED_INVALID_COLLABORATOR` (an entry fails
  the frozen schema, tree untouched), `FAILED_CONVERTED_TREE_INVALID` (the current reader rejects
  the result, original kept) and `FAILED_OPERATION` (I/O). Any failure makes the migration
  `FAILED` (startup continues and the conversion retries on the next start); warnings alone give
  `SUCCEEDED_WITH_WARNINGS`. A converted collaborator Team that never started has no
  conversation; waking it by run ID reports `TASK_EXECUTION_CONTEXT_UNAVAILABLE`.
- required startup app-data migration
  `20260706_remove_global_skill_discovery_mode` rewrites persisted
  `skillAccessMode: "GLOBAL_DISCOVERY"` values in standalone run metadata and
  recursive team metadata to `PRELOADED_ONLY`, creates per-file backups for changed files, and reports
  migrated/skipped/failed item counts. That run-level field has
  since been removed: current readers ignore a stored value, current writers do
  not emit it, and an old record loses the key on its next ordinary save. Only
  released migrations still read or write it, through frozen shapes under
  `app-data-migrations/frozen/`.
- required startup app-data migration
  `20260731_remove_external_runtime_working_context_snapshots` discards only
  exact current-metadata-classified Codex/Claude standalone and recursive
  team-member snapshot copies. It preserves native, imported, unclassified,
  invalid-metadata, and task-like locations plus every raw trace, archive,
  metadata record, provider resume id, and artifact. Partial cleanup is
  reported and retryable without blocking later startup migrations; retained
  files can remain generically inspectable until retry.
- manual fallback repair belongs to
  `scripts/migrate-agent-run-history-index-v2.mjs`; see
  `scripts/run-history-index-migration.md` before running cleanup against old
  memory directories
- Required startup app-data migration `20260623_remove_self_evolution_run_metadata`
  removes obsolete `skillImprovementEffective` fields from standalone
  `run_metadata.json` files and recursive team member metadata entries, creates
  per-file backups for changed metadata, and reports migrated/skipped/failed item
  counts.
- Startup-only app-data migration `20261020_remove_skill_improvement_data` deletes
  the removed Skill Improvement feature's data once: its records
  (`memory/skill_improvement/`, `memory/self_evolution/`), the per-run session
  folders, its helper runs (runs of the built-in improver, runs that stored the
  former `launchPurpose: "server_helper"`, and runs the records name) with their
  `run_history_index.json` rows, and the built-in improver's installed definition.
  A helper run folder goes only after its row; a records folder goes only after
  every run it names. A source that cannot be read is kept and reported; a failed
  step retries on the next start; Memory Sync mirrors under `memory/imports/` are
  not touched. Its three settings are retired by `retiredSettingNames`, which
  deletes them from `.env` at config initialization.
- standalone runs persist an explicit `memoryDir` in agent metadata
- new concrete agent runtime ids are allocated by `AgentRunIdentityAllocator` before backend creation and use `<agent_definition_name_slug>_<uuid-without-dashes>`; the slug is readability-only and the entire id is treated as opaque
- standalone, team-member, and task-agent `AgentRun` ids use the same allocator-backed identity policy; new production paths do not derive ids from runtime kind, route key, team run id, or task id
- new Team runs use `<team_definition_name_slug>_<uuid-without-dashes>` generated
  by `TeamRunService`; a standalone configured Team has one opaque root
  `teamRunId`, while delegated task Teams receive separate task-scoped run IDs
- new AgentOrg runs receive one opaque `orgRunId`; each direct mounted Team has
  its own concrete `teamRunId` inside the Org V1 tree
- historical persisted run ids remain stored literally under their existing memory directories and are not rewritten or validated against the new generated shape
- Team member logical identity is one canonical rooted `memberAddress`; bare
  names, paths, and route keys are not current runtime/history selectors
- Team-member memory identity is root-hierarchical: direct configured members
  use `rootTeamRunId + agentRunId`; task-Team members add concrete task TeamRun
  IDs to `ancestorTeamRunIds`; task Agents use the same physical scope plus
  their generated `taskAgentRunId`
- AgentOrg member memory uses the AgentOrg root identity and the concrete
  mounted-Team/task ancestry stored in the V1 package; logical addresses remain
  distinct from physical storage ancestry
- `AgentMemoryLocationService`, `TeamRunExecutionTreeLocationService`, and
  `AgentOrgExecutionTreeLocationService` are the family-aware
  read/write/projection owners for `rootTeamRunId`, physical
  `ancestorTeamRunIds`, logical `memberAddress`, concrete Agent/task identity,
  exact task execution address, and resolved `memoryDir`
- persisted execution/history coordinates are not the Agent collaboration tool
  context. The live message/task collaboration boundary carries
  `{rootTeamRunId, memberAddress}` and derives its immediate Team and address
  segments from the canonical logical address. The V2 tree stores the rooted
  logical address; physical memory ancestry remains a distinct ordered array of
  TeamRun IDs
- Team execution-tree/location services must bind to the configured application
  memory root; restore, context-file resolution, and memory readback must not
  reuse a default-root singleton after a test or deployment selects another
  memory directory
- Codex and Claude standalone/team-member/task-Agent runs write raw-trace-only
  local memory through the same resolved directories as native AutoByteus runs;
  they do not load or persist WorkingContext snapshots
- runtime-native identifiers remain separate from domain identifiers:
  - AutoByteus native Agent identity
  - Codex thread id
  - Claude session id
- V2 `platformAgentRunId` is non-null only for an exact external Codex/Claude
  provider binding. Native Team Agents keep it null and restore from local
  AgentRun identity plus native memory state.

The Team execution tree is the standalone Team restore and projection
authority. It stores one root Team at `/`, direct configured Agents, complete
launch/default configurations, concrete identities, application binding,
handoffs, and delegated child executions. Direct-Agent lists are projections, not an
alternative restore contract. Task-Team IDs remain in the root package for
exact task addressing and physical ancestry but are not configured Team members
or independent workspace-history rows.

The AgentOrg execution tree is the separate AgentOrg restore and projection
authority. It stores `rootOrg`, direct Org Agents, direct mounted Teams and their
direct Agents, exact identities/configuration, handoffs, and delegated children. Restore in
both families uses stored snapshots and never recompiles current definitions.

## History Read

A run's stored history reaches every view one way (autobyteus-688 C-2, C-4, C-5): its replay events become the run's
own events (`historyRunEvents`), and the node's one live mapper turns them into frames (`historyFrames`), which the web
folds as it folds live frames. There is no separate conversation or Activity projection.

- **The window (C-5).** A view's window is its newest whole turns holding at least 100 rows (`readHistoryByTurns`,
  `HISTORY_WINDOW_ROWS`); a row with no turn is its own unit; a run's system instructions are always in it. A runtime
  switch's marker is a row of no turn (its recorder's `runtime_switch` turn id names none): each marker is its own unit
  in its stored place, an active run's snapshot keeps it as a stored row, and a page never anchors at it. The agent
  stream snapshot's `frames` start with it, and its `earlier` is the cursor of what lies before (`null`: nothing).
- **Earlier pages (C-4, DEC-014, DEC-015).** `agentRunHistoryPage(agentRunId, root, before, beforeTurnId)` returns
  `{ frames, earlier }`. Without `before` it reads the window (the read a test or a tool uses for what a run stored).
  With `before` and `beforeTurnId` (the view's first shown turn, since the view trims itself live) it reads the whole
  turns before that turn holding at least 100 rows. `root` names the run's Team or Org for a member. The cursor binds
  its subject (the run, with its root) and the trace it was made on (its file and generation): it expires when the trace
  was rewritten or compacted (`HISTORY_PAGE_EXPIRED`), and one of another subject is refused.
- **Owners.** `LocalMemoryRunViewProjectionProvider.readHistory` reads the active trace; `AgentRunViewProjectionService`
  (a standalone or delegated run), `TeamMemberRunViewProjectionService` and `AgentOrgMemberRunViewProjectionService`
  (a member, found at its location) give it its source and subject. A stored tool outcome's frame carries what its live
  frame carried: the call's arguments, its result (a failed or denied call's too) and the provider's state where the
  result holds one. A run a peer started keeps its trace on its node:
  the peer's view gets its window, with no earlier pages.

The replay rules below decide the stored rows; the history frames follow them. Runtime-native history providers are
not selected, merged, or used as fallback. If local replay history is absent or incomplete, the view may be empty or
incomplete.

The `agent-memory` subsystem supplies raw traces and memory-inspector views only; run-history is the only subsystem
that normalizes those raw traces into historical replay events.

Local replay normalization model:

```text
standalone run metadata -> memoryDir/runId -> chat raw traces -> historical replay events -> history frames
team member metadata -> member memoryDir -> chat raw traces -> historical replay events -> history frames
```

- A `user` or `system_task_notification` trace's optional `preface` (autobyteus-83 REQ-011, the hand-over the agent read in front of
  that input) is carried into the same row's frame (`USER_MESSAGE`, `INTER_AGENT_MESSAGE`, `SYSTEM_TASK_NOTIFICATION`) as `preface`;
  a trace without one gives a row without it.
- `AgentRunViewProjectionService` owns the normal UI source policy and always
  delegates to `LocalMemoryRunViewProjectionProvider` for the history read,
  regardless of `runtimeKind` (`autobyteus`, `codex_app_server`,
  `claude_agent_sdk`, or future runtimes).
- `TeamMemberRunViewProjectionService` resolves team/member metadata, including
  the member memory directory, then delegates to `AgentRunViewProjectionService`
  so team members use the same local replay display path as standalone runs.
- `LocalMemoryRunViewProjectionProvider` reads the chat's records from the
  declared run or team-member memory directory: the run's runtime-switch
  segments, then `raw_traces_active.jsonl` (`MemoryFileStore.readChatRawTraces`;
  compaction segments are not read). Explicit `memoryDir`
  basenames keep local run
  ids aligned with storage, so a team-member replay reads `<agentRunId>` inside
  the resolved root-hierarchical team directory, such as
  `memory/agent_teams/<rootTeamRunId>/<...ancestorTeamRunIds>/...`, rather than
  confusing runtime-native ids with local storage ids. Provider-boundary marker traces are provenance and
  are ignored as conversation/activity content by the historical replay
  transformer.
- Agent-to-agent deliveries (RD-004): a `user` raw trace with `senderId` (the
  sender AgentRun of an `inter_agent_delivery` input, recorded by native
  AutoByteus memory and by the external-runtime recorder) replays as an
  `INTER_AGENT_MESSAGE` history frame (`interAgentMessageRowPayload`:
  `sender_agent_id`, the sender's name from the delivery's header, the receiving
  run, and the text without its header), which the web folds into the same
  inter-agent row as the live delivery; the frame carries no sender address (the
  Team tab's messages do, from their own log). A `user` trace without `senderId`
  (a user message, or an older inter-agent message recorded before this field)
  stays a user message.
- A strict run-scoped `system_instruction` row is a `SYSTEM_INSTRUCTIONS_SUPPLIED`
  history frame with its raw trace ID, exact content, and timestamp, and the web
  folds it into a `system_instruction` Activity entry. It is run-scoped, so it is
  always in the window (History Read above). No separate prompt pin or archive
  scan is performed.
- Tool projection first builds physical lifecycle groups across that active
  corpus using compound `(turn_id, tool_call_id)` identity. A current call row
  owns canonical name/arguments; its separate minimal result row repeats the
  verified canonical name, owns terminal result/error, and omits arguments. The
  transformer emits one conversation tool item and one Activity per lifecycle,
  anchored to the call even when call and result are in different raw-trace
  files. A result-local name supports partial evidence, but does not replace
  call correlation for arguments, anchoring, ordering, or lifecycle integrity.
- A platform notice delivered in front of a user's input reads back right after that input,
  as it showed live (autobyteus-628 D-2). The replay builder
  (`raw-trace-to-historical-replay-events.ts`, `orderPrefaceNoticesAfterTheirInput`) moves
  a stored `system_task_notification` behind the `user` trace that immediately follows it in the same
  turn when (a) the user trace's `ts` is not later than the notice's (an external runtime's user
  trace is stored at the input's admission time, which is earlier than the notice's delivery),
  or (b) both were written by the native input processor (`LLMUserMessageReadyEvent` source, which writes a
  notice there only as a preface). A notice that opened its own turn (a restart or task notice) with an input appended to
  that turn later, and any other notice, keep their stored place. The stored traces are not changed, so old and new runs read alike, and the
  earlier pages (`agentRunHistoryPage`, the same history frames) follow the same order.
- The hand-over preface of a runtime switch to the native AutoByteus runtime is not a row of its own: the switch's marker is that
  notice's row (autobyteus-654 I1). Native ingest keeps only the input trace for a notice tagged not to be recorded, and the replay
  leaves out a `system_task_notification` trace with sender `system.runtime_handover` and the native input source event that an
  older run stored (`isStoredNativeHandoverPreface`); stored files are not changed.
- A stored tool result that is an interruption reads back as `interrupted`, the
  status the web shows as "Stopped" (autobyteus-609). One rule decides it,
  `isInterruptedToolResult` (`src/agent-memory/domain/tool-result-interruption.ts`),
  from what each writer already stores, with no writer change and no migration:
  the result's source event (`TOOL_EXECUTION_INTERRUPTED`, `TURN_INTERRUPTED`, or
  the native memory manager's `AgentTurnInterruptedEvent`, which the rule takes
  from core's [`AGENT_TURN_INTERRUPTED_SOURCE_EVENT`](../../../autobyteus-ts/src/memory/turn-interruption-trace.ts))
  or, for a record that carries only an error, the interruption texts (`user_interrupt`,
  `Tool execution interrupted.`). A failed call writes neither and stays a
  failure; a denial is decided before this rule. The replay builder
  (`raw-trace-to-historical-replay-events.ts`) and the work journal read it, and
  every projection derives from the replay event, so the Activity entry's
  `status`, the conversation tool entry's `toolStatus` and the earlier-trace page
  card's `statusKey` agree for the same call, on every runtime and for runs
  recorded before this rule.
- The projection carries no `contextText` (autobyteus-609): an Activity entry
  holds a call's name, status, arguments, logs, result and error, and each client
  summarizes the arguments itself. The earlier-trace page card's `summaryArgs` is a
  JSON object holding only the summary argument keys the call has, taken from the
  one list `TOOL_SUMMARY_ARGUMENT_KEYS` in `@autobyteus/agent-presentation-contracts`
  that the web's `getToolDisplaySummary` also reads, so a page card and a live card
  show the same summary.
- Existing historical results may omit a name or may contain duplicated or
  late/effective name/arguments. `buildToolInteractions(...)` reads both shapes
  normally and may use result-side fields as a read-only historical override,
  but run-history projection never feeds that overlay back into recorder/writer
  state or creates a compatibility write.
- `RuntimeMemoryEventAccumulator` owns the live event-to-raw-trace write
  boundary for runtime streams. A new ordered tool card flushes preceding
  same-turn reasoning at its first normalized call observation, even when the
  physical call waits for authoritative arguments. Matching lifecycle updates,
  including a terminal that later materializes that call and its result,
  preserve reasoning written after the card. A genuinely result-first terminal
  flushes before inferring the missing call. Assistant text and
  assistant-complete output also flush preceding open reasoning.
  `TURN_COMPLETED` still flushes pending reasoning, but a run that ends with
  open reasoning and no later visible write or turn completion can still have
  incomplete local replay by design.
- Segment recording consumes only canonical post-pipeline lifecycle events.
  Text/reasoning identity is exact turn plus segment ID, and content already
  carries the start-owned finite type. Recording never creates a fallback turn,
  derives a segment ID/type, synthesizes a missing start, or recovers text from
  a segment end.
- No runtime-native projection provider exists: missing local display rows are
  never recovered from a runtime's own session store. (The Codex one, with
  Codex's `thread/read` reader and normalizer, was removed in autobyteus-609,
  and the Claude one in autobyteus-654: nothing but their own tests called
  them.)
- Local replay is the only display source, so there is no local/native
  transcript reconciliation for focused history reload.

Team rows keep their existing opening/coordinator-title behavior. Team
follow-up activity should refresh live status and selected-context activity in
memory without rewriting durable team catalog activity/status fields or
changing a stable non-empty title.

Produced-file Artifacts are not part of a run's history frames, but their historical
read path must resolve the same run identity. Every read names its owner.
`getRunFileChanges(runId)` and `/runs/:runId/file-change-content` serve
standalone runs only, decided by `AgentRunMetadataService` (standalone run
metadata, running or saved). A team member is read through
`getTeamMemberFileChanges(teamRunId, agentRunId)` and
`/team-runs/:teamRunId/agent-runs/:agentRunId/file-change-content`:
`TeamMemberRunViewProjectionService` locates the member inside that team run
only and the file-change service reads its
`agent_teams/<rootTeamRunId>/<...ancestorTeamRunIds>/<agentRunId>/file_changes.json`
(live while the team runs), including nested child-team members and task-agent
memory directories. Org members use the org-scoped equivalents (see
[Agent Artifacts](./agent_artifacts.md)). No file-change read searches all saved
team, org or standalone trees, and produced files are not message-reference rows.

`TeamMemberRunViewProjectionService.requireLocation` locates a team member by
`{ rootTeamRunId, agentRunId }`, so a member's history read (its own stream's window, `agentRunHistoryPage` with its
Team as `root`) also reads only the named team run's tree. A run
id that is not in that team gives the same not-found error as before.

Team Communication messages are also outside a member's history frames. The Team
root's persistence coordinator appends each committed message (prepared by
`RootCommunicationEngine`, `root-message-append.ts`) to the logs it belongs to,
the team run's own log
(`agent_teams/<teamRunId>/team_communication_messages_*.jsonl`) among them, and
`RunMessagesFeed` publishes it once to the open views as the Team stream's
`TEAM_COMMUNICATION_MESSAGE` (autobyteus-461 SR-072). The Team tab
reads one participant's messages when it is shown, through
`collaborationParticipantMessages(rootKind: "agent_team", rootRunId, agentRunId)` (autobyteus-358),
and referenced content opens through the one route
`/rest/collaboration-messages/agent_team/:teamRunId/messages/:messageId/references/:referenceId/content`
(autobyteus-615), by the identity the list was read with: the server reads the same view
(`RunViewMessagesReader`) the page reads and serves only a file that a message of it names, whichever run's log
holds the message.
The projection stores `teamRunId` once at the projection level and each message
stores `senderAgentRunId` and `receiverAgentRunId`. Messages to configured
Agents, task-Team Agents, and delegated task Agents remain attributable to
their exact AgentRun (its placement is read from the execution tree) without
paths, route keys, represented-Team fields, or instance wrappers. Old flat Team Communication files are converted by
the app-data migration path before current runtime/API/store hydration. The
member Artifacts tab must not hydrate those reference files as Sent/Received
artifact rows.

There is no task-delegation records projection. Delegated children are
recorded only in the execution tree, and everything exchanged with them is
ordinary conversation and Team Communication history. The former
`getTaskDelegationRecords(teamRunId)` query, the task REST reference routes,
and the frontend Task Delegation store are removed. Released
`task_delegation_records.json` files stay on disk untouched and unread; old
task notifications and task tool calls inside conversations still render as
history.

The `agent-memory` subsystem no longer owns the canonical replay DTO. It supplies
raw traces and memory-inspector views only; run-history is the only subsystem
that may normalize those raw traces into the historical replay events that the history read
sends as history frames (reopen, the agent stream snapshot and earlier pages).

Local replay is the display authority for normal run-history UI. The Claude
runtime-native replay provider may still be useful for diagnostics and provider
protocol investigation, but it is not
reachable from the history read (`agentRunHistoryPage`, the agent stream snapshot) and must not be used to recover
missing display rows. Missing Codex,
Claude, or AutoByteus display rows should be fixed by ensuring live normalized
events and local raw traces are written correctly, not by merging native runtime
history into the history read.

### Accepted Input Presentation Identity

A stored input's row keeps its identity on the way back: `messageId` when present, otherwise `dedupeKey`, through the
raw normalizer, the typed replay event and its history frame (`USER_MESSAGE` / `INTER_AGENT_MESSAGE` `message_id` and
`dedupe_key`; a row without its own id is named by its stored row's id). The web's fold matches a row it already shows
by that identity (the same primary-key policy as live rows), so a page or a snapshot never shows an input twice. Keyless
history stays unknown; no migration/backfill or old-row repair is performed. Reading saved history must not imply
admission, a retry permit, parent dispatch or a new summary.

Local memory resolves the local run id from the basename of the explicit `memoryDir`, so a team-member replay reads
`<agentRunId>` inside the resolved root-hierarchical team directory, for example
`memory/agent_teams/<rootTeamRunId>/<...ancestorTeamRunIds>/...`, rather than confusing runtime-native ids with local
storage ids. Provider-boundary marker traces are provenance and are ignored as rows by the historical replay
transformer.

The web folds a snapshot's frames and every earlier page's frames with the same handlers as live frames: the
conversation and the Activity come from one fold, never from two sibling hydrations. The Team pane reads the focused
member's messages from `collaborationParticipantMessages(rootKind, rootRunId, agentRunId, before)`, loaded when the
Team (or, for a standalone run, Messages) tab is shown, a page of 50 at a time, newest first (autobyteus-565), with
their reference files.

History read files:

- `src/run-history/projection/history-window.ts` (the whole-turn window, pages and the cursor)
- `src/run-history/projection/history-run-events.ts`, `src/services/agent-streaming/history-frames.ts`
- `src/api/graphql/types/agent-run-history-page.ts`
- `src/run-history/projection/providers/local-memory-run-view-projection-provider.ts`
- `src/run-history/projection/transformers/raw-trace-to-historical-replay-events.ts`
- `src/run-history/services/agent-run-view-projection-service.ts`
- `src/run-history/services/team-member-run-view-projection-service.ts`

## Archive / Rotation / Retention Boundaries

This section describes raw-trace rotation segments and is separate from the
history-row visibility archive flag documented above.

Native AutoByteus compaction rotates compacted raw traces into complete `native_compaction` entries. Codex, Claude, Antigravity (AGY), Grok Build and DeepSeek Harness provider-boundary handling may rotate settled active raw traces before a normalized, rotation-eligible provider boundary marker into complete `provider_compaction_boundary` entries. New rotated segments are direct run-directory files named `raw_traces_<zero-padded-index>.jsonl` and indexed by `raw_traces_manifest.json`. Normal run-history and Event Monitor projection remain active-file-only. Explicit complete-corpus memory/evidence reads include only complete rotated segments plus active records, dedupe by raw trace id, and ignore pending manifest entries. Memory Inspector file-selector reads list only active plus complete segment files and return records from the selected file instead of an implicit merged corpus.

Cross-file tool pairs are expected: a call can be rotated before its result is
written. Explicit complete-corpus logical inspection/evidence can correlate that
pair without copying the call into the active file. Normal run-history honestly
projects only the evidence still active and never merges an archive to recover a
missing Activity. Native compaction
eligibility/pruning remains active-only; archive-only raw ids must not leak into
active removal decisions.

The prior `raw_traces_archive_manifest.json` plus `raw_traces_archive/` layout is migration/fallback input only. Startup app-data migration `20260617_raw_trace_rotation_layout` converts old complete entries to the direct rotated layout and decommissions old authoritative files after verification. The old monolithic `raw_traces_archive.jsonl` path is intentionally not a current read/write target and historical monolithic archive files are not read under the approved no-compatibility policy.

Rotated raw-trace segments are not compression or retention. There is still no
total-storage retention policy or archive compression. Native WorkingContext
snapshot behavior is unchanged; Codex and Claude have no current snapshot
write/reconstruction path, and their old metadata-classified duplicates are a
startup-cleanup concern rather than a retention window.

## Retained Non-Media Context-File Associations

The existing user raw trace stores optional immutable `file_attachments`
(URI, type and recorded name), distinct from media fields. Accepted original
external/native input is recorded before provider working-context transformations.
Initial, cold and typed earlier-active-page projections retain these associations
and exact owner identity, including file-only messages and complete archived
segments. UI hydration uses recognized-upload friendly naming without changing
raw facts or custom filenames. Reads do not fabricate associations missing from
historical traces or replay a migration to backfill them.

Org attachments resolve stored root plus exact AgentRun ownership and physical
file membership, not the currently selected logical address. Root package
readiness admits current structural authorities without scanning saved
attachment references or historical traces. Only the existing initial family
migration may transform and validate proven prior locators. Normal history,
projection and Open do not perform repairs, runtime activation or legacy route
fallback; an exact attachment request resolves its current owner, safe stored
filename/path, and file existence, returning a request-scoped error if the bytes
are unavailable. Final Team attachment access returns `400` for a malformed
member address or unsafe stored filename and `404` for a shaped but absent or
mis-correlated exact member/file. Unexpected access failures remain server
errors rather than being hidden as client outcomes. See
[AgentOrg](agent_orgs.md#exact-context-files-and-saved-references)
for cutover inventory and saved-locator preservation constraints.

## Collaboration Root Restore / Projection Contract

For standalone Team runs:

1. The exact V2 `team_run_execution_tree.json` is the source of truth for the
   flat configured Agent topology, coordinator address, root/member identities,
   provider bindings, tasks, and complete launch/default configuration.
2. `getTeamRunResumeConfig(teamRunId)` returns `{ teamRunId, isActive,
   executionTree }`; GraphQL projects that tree without rebuilding it from
   current definitions or history-index rows.
3. Canonical `memberAddress` selects one direct configured Agent placement;
   `agentRunId` identifies its opaque persisted AgentRun/storage subtree.
4. Task Agents and task Teams retain exact task execution identities beneath
   the flat root. They do not become configured membership. After restore they
   are shut down and wake on the next same-root message, unless their Project
   Task's `agent_run_resources.json` records them as closed. Those stay fenced.
5. The stored effective `handoffs` array is the collaboration-guidance source;
   restore does not recompile handoffs from the current definition.
6. `TeamRunStatePackageLoader` reads the execution tree with the communication
   records. There is no restart repair; delegated children are not recreated
   until a message wakes them.

For AgentOrg runs:

1. The exact `agent_org_run_execution_tree.json` is the source of truth for
   the coordinator-free Org root, direct Org Agents, direct mounted Teams and
   their direct Agents, exact configuration/identity, handoffs, and delegated
   children.
2. `AgentOrgStatePackageLoader` reads that tree with
   the org's message log (`agent_org_communication_messages_*.jsonl`); a Team package is never a fallback.
3. Restore rematerializes the stored Org scope and provider identities. Team
   focus resolves to that mounted Team's stored direct coordinator; the Org has
   no coordinator or first-member fallback.
4. `listCollaborationRootHistory` exposes explicit Team/Org root kinds while
   family loaders and indexes retain on-disk authority.

### Task-linked history and public projection

Execution trees (Team and Org) carry **no Task information** and nothing of the
runs they delegated to (autobyteus-461). Which runs belong to a Project Task, and
which run delegated each, is recorded only in that Task's
`<appData>/projects/<projectId>/tasks/<taskId>/agent_run_resources.json`. That
file survives Task and Project Delete. See
[Projects](projects.md#agent-run-resources).

Neither Delete nor DONE removes conversations, concrete child identities or
retained execution history. Reading inactive history does not authorize waking
closed work.

Agent-root and Org public tree facades use the shared
`services/agent-streaming/collaboration-execution-tree-dto-projection.ts` mapper.
Live, inspection and resume views project the run's own parts and its children
(the runs it delegated to, from their Task entries, each read from its own file)
through the strict public DTO. They must not pass private
fields through, and must not drop children to make schema parsing succeed. Run
IDs, source/configuration and delegator identities are kept. This is a
visibility/projection contract, not a standalone privacy certification.

For both families, `platformAgentRunId` identifies only the exact external
Codex thread or Claude session. Native nodes keep it null and restore from local
AgentRun identity plus native memory. A member's history read resolves the exact
configured/task Agent and rooted memory location, then delegates to
`AgentRunViewProjectionService` for the same local history read used by
standalone runs. Codex and Claude do not merge provider-native display history.

Predecessor metadata, exact Team V1 packages, and the formerly released fixed-
depth multi-Team shape are migration inputs only. If required startup conversion
cannot validate a complete current Team V2 or AgentOrg V1 package, that root is
excluded and restore fails clearly instead of guessing identity or ownership.
Termination updates catalog activity only after backend termination succeeds; a
failed termination preserves the active local state.

## Listed Runs' Trees

A listed run that is not open has no view stream. Its delegated rows, at every depth, are its tree
(autobyteus-461 SR-084; see
[Run trees](../design/agent_websocket_streaming_protocol.md#run-trees-autobyteus-461)): the GraphQL
query `runTree(kind, runId)` (`api/graphql/types/run-tree.ts`) answers the same rows an open view's
`RUN_TREE_SNAPSHOT` carries, built by `RunTreeView`. It never reads a view and never restores or starts
a run. A client reads it when it shows the run and again on `/ws/run-status`'s `RUN_TREE_CHANGED` for
it; each row's status is its own run's, on `/ws/run-status`. A peer's run is a row from its Task entry
with its node's last answer; nothing is asked of a peer per read. A listed run's rows and its open view
therefore agree. This replaced the history poll `runCollaborationStatuses` and its child identities
(`RunViewChildren.listed`).
