# Design Spec — autobyteus-654 Small follow-ups

## Solution And Approval Basis

- Current solution revision ID: `SR-003` (§ SR-003 and § SR-002 Revisions govern where earlier text conflicts)
- Requirements: [requirements-doc.md](requirements-doc.md) SR-001 (approved within the direction; P gated on the founder, DEC-002)
- User approval of the design: not required, except item P's arrangement (Round 3)
- Design status: `Ready`
- Investigation notes: [investigation-notes.md](investigation-notes.md)
- Authorities read (2026-11-30): `references/architecture-design.md`, `references/design-principles.md`, `DESIGN.md`, `TESTING.md`, `GLOSSARY.md` (delegated run, task agent), lessons L1–L5

## Task Size And Architectural Risk (Mandatory)

- task_size: `Large`. About 30 independent items across web, server, autobyteus-ts, probes and docs. Each item is local to an existing owner.
- architectural_risk: `High`, for three items:
  - **I1** changes what native AutoByteus stores for the hand-over preface, and how stored runs read back (persisted traces);
  - **K1** changes a core agent tool's refusal behavior;
  - **H2–H4** change the Team stream recovery state machine.

  The rest is Low.
- Escalation trigger: any item needing a new stored field, a migration, or a change of a public tool's parameters.

## Change Scope (Mandatory)

- **In:** the REQ rows of the requirements, in three rounds (Round 1, Round 2, Round 3 = P after DEC-002).
- **Deliberately left alone:**
  - F and G;
  - 547's visible wording;
  - 656;
  - 661's Manage Nodes redesign (P keeps today's functions and texts);
  - any stored names.
- **Follow-ups:** recorded in `follow-ups.md` when found.

## Data and persisted state

- **J1:** the ETag value changes form. It is an opaque HTTP validator, so clients only compare it. No stored data.
- **I1:** the stored traces of runs on native AutoByteus. Decision: `Directly Usable — No Migration`.
  - New runs no longer store the hand-over preface as a visible notice.
  - Existing runs that hold one are read back through the same rule that already hides the marker echo (below), so they also show one row.
  - No file is rewritten.
- **K2:** web localization keys only.
- Nothing else touches stored data.

## Per-item design (owner, delta, check)

### Round 1

- **A.** `ContextFilePathInputArea.vue`:
  - the two spinners become `<Icon icon="svg-spinners:180-ring" …>` and the trash `<Icon icon="heroicons:trash" …>` (local Iconify, as the rest of the web);
  - `scripts/guard-web-boundary.mjs` fails on `class="fa` / `class="fas` in `.vue` files.
- **B.** Localization keys for:
  - the paging texts ("Previous", "Next", "Page {page} / {total}") in `AgentMemoryPage.vue` and `CollaborationMemoryDetail.vue`;
  - the raw-trace labels in `RawTracesTab.vue`.

  `localizationLiteralAudit.mjs` gains `components/memory/` in the template scope, so these literals are flagged.
- **E.** The `VUE_SCRIPT_AUDIT_FILE_PATTERN` changes:
  - remove `settings/VoiceInputExtensionCard`;
  - add `settings/extensions/(ExtensionCard|ExtensionDialogs|VoiceMicrophonePanel)`.

  Fix any literal the audit then finds.
- **I2.** MRD-04 selects members by the tree's current address form (`/writer`, `/lead`).
- **I3.** The test's `afterAll` stops the studio server fully (the runtime server's own stop, including remote-access writers) and awaits it before removing `dataDir` and `folder`.
- **J1.** `user-file-reply.ts` `versionOf`: `"<size>-<mtimeMs>-<ctimeMs>-<ino>"`, using the full millisecond times. A same-size rewrite in the same second changes `ctimeMs`/`ino` (atomic replace). `If-Range` and `If-None-Match` compare the same string. The avatar route keeps its hash-based address.
- **K3.** `project-task-context-store.ts`:
  - an `ENOSPC` during the copy throws the same unavailable-source error with "could not be copied: the node has no free disk space";
  - other failures keep "could not be copied."
- **L1.** `ToolCallIndicator.vue` takes each status's icon and tone from `toolActivityStatusPresentation(status)`. The hard-coded icons at lines 15–22 are removed (one owner).
- **L2.** `services/runStatus/agentRuntimeStatusState.ts`, when a run's live status becomes Offline, calls `agentBackgroundTaskStore.endRunningTasksForRunEnd(runId)` (one owner of "run ended"). The panel's own stop branch (`useBackgroundTaskPanelView.ts:104-106`) is removed; its restart refresh stays.
- **L3.** `MarkdownPreviewer.vue` `openRelativeLink`: on the phone (`useMobileNavigation` available), `openFile(workspaceId, resolvedPath)`; the desktop path is unchanged. MSP-44's phone part is asserted.
- **L4.** MSP-61 waits for the Grok model row to leave "Loading…" (or the fake CLI emits the models-update notification). The implementer chooses with the cause.
- **L5.** `skill-improvement-data-fixtures.ts` `snapshot()` skips anything that is not a regular file or directory (`lstat`: sockets, FIFOs, devices).
- **L6.** Delete `claude-run-view-projection-provider.ts`, its unit test and its `run_history.md` mention. Evidence: a search showing no other reference (the handoff quotes it).
- **L8.** `useMarkdownSegments.ts:95,126`: `typographer: false` (DEC-001). The anchor workaround at :52 is simplified if it only existed for the typographer. Spec: "(c) (r) (tm) -- 'x' \"y\"" render unchanged.
- **L10.** The reference viewer starts in its loading state on the first render, desktop and phone. MSP-92 records the viewer's texts with a `MutationObserver`.
- **L11.** The comment at `CollaborationMessageReferenceViewer.vue:200-202` says only the dev window's `http://` origin cannot read `Content-Range`; the packaged `file://` window can.
- **D.** Reproduce PT-E2E-017 under load (a stress helper or `stress-ng`), and log when the live badge update arrives against the 10 s wait. Then fix the product (late update) or the wait, and state which with the measured times.

### Round 2

- **C.** `stores/voiceInputStore.ts` stays the one public store. Recording (capture, worklet, watchdog) moves to `stores/voiceInput/voiceRecording.ts`, and this computer's Voice Input (availability read, microphone choice, transcription) to `stores/voiceInput/localVoiceInput.ts`. Both are plain modules the store composes, with no new Pinia store. No behavior change; the existing voice specs prove it.
- **H2.** The in-app link focus (`runHistorySelectionActions.ts` / the Team context) retries the member inspection once on the context that recovery committed, instead of rejecting the click.
- **H3.** `TeamStreamingService`: an invalid in-band snapshot enters `reopen_required`, the same path as a gap. Spec.
- **H4.** Recovery treats `TEAM_STREAM_RECOVERY_WAIT` as waiting: no failure count, no "could not recover" notice while waiting. A long-turn spec covers 15 s+.
- **I1.** Native ingest (`autobyteus-ts` `MemoryIngestInputProcessor`) no longer records the `system.runtime_handover` **preface** as a notice trace, as `RuntimeMemoryEventAccumulator` doesn't for external runtimes. The marker trace stays the one row.

  Stored runs that already hold such a preface trace are left out at read-back by the projection's rule for the marker echo. Extend the server's projection, or reuse `isStoredMarkerEcho` (`agent-stream-sequence.ts:47`) in one shared predicate used by the live stream and the projection. Tests: a native switch shows one row live and after a reload; an existing stored run with the old trace shows one row.
- **K1.** `read_file` (`autobyteus-ts/src/tools/file/read-file.ts`):
  - **Size first:** it `stat`s before reading (the size is known today, :29).
  - **Whole-file text reads over 2 MiB** are refused: "'<path>' is <size>; read it in parts with start_line and end_line." (DEC-004).
  - **Line-range reads** of any size stream the file line by line (`readline` over a read stream) and stop after `end_line`.
  - **Unchanged:** media files and binary detection. The binary check reads a bounded prefix for big files.
- **K2.**
  - Keys `settings.server.description.<SETTING_KEY>` (en and zh-CN) for every server setting with a description.
  - `ServerSettingsManager.vue` shows the localized text when the key exists, else the server's `description`.
  - The audit is unchanged; the descriptions are data.
- **L7.** The interrupted status's presentation (one owner, `toolActivityPresentation.ts`) renders "Tool execution interrupted." as a neutral note, not the error section, in:
  - the desktop conversation card;
  - the phone detail screen;
  - live and after a reload.
- **L9.** Run the whole phone probe on the branch. For MSP-17, -58, -61, -65, -82 and -87, record the cause (product defect or stale case) with evidence, then fix the product or the case. The probe ends green. A product defect too large for this Task becomes a follow-up, named.
- **M.** Desktop components only (the phone has its own scale, 525):
  - `text-[11px]` → `text-[0.6875rem]`, `text-[10px]` → `text-[0.625rem]`, `text-[13px]` → `text-[0.8125rem]` (as 670 did); others by the same rule (px/16).
  - At the default size this is pixel-identical (16 px root).
  - Screenshots at Default, Large and Extra large of the conversation, Activity, the token panel, Settings and the left panel, with invented data.
- **Q.** Server comments that mean a delegated run say "delegated run" (or "task agent" where the agent is meant, GLOSSARY). Comments about real copies (files, clipboard, snapshots, `structuredClone`) stay. No code identifiers or behavior change; the grep before and after is in the handoff.

### Round 3

- **P.** Two runnable variants of `NodeRow.vue`, built on today's current page:
  - (a) three columns: identity and status / details / actions;
  - (b) a compact two-column grid.

  Both stack below the `md` width. The implementer gives screenshots: smallest and very wide window, the three Display sizes, zh-CN, invented nodes. The Solution Designer shows them to the founder (DEC-002); the chosen one is kept and the other removed. No behavior or text change.

## Decisions added in design

| ID | Question | Reasoning and decision |
| --- | --- | --- |
| DEC-004 | K1's size threshold for a whole-file text read | 2 MiB of text is far beyond any model's context window: loading it only fills the context or fails late, while line ranges read any size. Whole-file text reads refuse above **2 MiB** with the line-range hint. Media keeps its own limits. Decided by the Solution Designer (the item asks for "refuse with a clear message"); recorded for review |

## Removal / Decommission Plan

- L6: the provider, its test and its doc line.
- L1: the hard-coded icons.
- L2: the panel's duplicate stop branch.
- A: Font Awesome `<i>` usage. The `plugins/fontawesome.ts` SVG components stay for their other users.

## Guidance For Implementation

- Work in round order; one commit per item, named by its letter.
- Every item gets its check from the REQ table.
- After Round 2 the handoff lists each item as **fixed**, **verified already fixed** (O, H1, and anything found already fixed during work, with evidence) or **left** (with the reason).
- Round 3 stops after the screenshots, for the founder's choice.
- Screenshots: invented data only. No release.

## SR-002 Revisions (ARCH-REV-001)

### R-1 I1: the replay projection owns the old-preface rule; ingest skips only that preface (AR-001)

**The two stored records differ only by their source event:**

```json
{ "traceType": "system_task_notification", "senderId": "system.runtime_handover", "sourceEvent": "runtime_switch",
  "content": "Agent runtime changed from Codex (gpt-6.1-terra) to AutoByteus (…)" }                  // the marker: kept, the one row
{ "traceType": "system_task_notification", "senderId": "system.runtime_handover", "sourceEvent": "<NATIVE_INPUT_TRACE_SOURCE_EVENT>",
  "content": "[System: runtime hand-over] Another agent worked on this run before you…" }            // native preface: never written again; hidden when stored
```

- **Writer for new runs:** `MemoryIngestInputProcessor` (autobyteus-ts, :70-90) does not write a preface notice trace whose sender is `system.runtime_handover`. The preface text still reaches the model in the input and stays in the working context; only the trace row is skipped. Other preface senders are unchanged.
- **Reader for old stored runs:** the run replay projection (`raw-trace-to-historical-replay-events.ts`, which already matches native prefaces by `sourceEvent` in `isPrefaceOfInput`, :138-152) drops a trace when all three hold:
  - `traceType` = `system_task_notification`;
  - `senderId` = `system.runtime_handover`;
  - `sourceEvent` = `NATIVE_INPUT_TRACE_SOURCE_EVENT`.

  The marker (`sourceEvent: "runtime_switch"`) is never dropped. Stored files are not changed.
- **The live echo rule** (`isStoredMarkerEcho`, `agent-stream-sequence.ts:47`, sender only) stays as it is and separate: it decides the live stream, not stored runs.
- **Tests:**
  1. A new native switch shows one "Runtime changed" row live and after a reload, and the model received the preface.
  2. An existing stored native run holding the old preface trace shows exactly one row (the marker) after a reload.
  3. An external-runtime switch is unchanged.

### R-2 K1: one cap on every read, an explicit binary rule, exact line terminators (AR-002)

- **Size first (corrects the citation):** today nothing calls `stat` (:29 is a parameter definition). `read_file` now calls `fs.stat` before reading.
- **The cap is on the text returned, for every read: 2 MiB (DEC-004).**
  - **No `start_line`/`end_line`, file larger than 2 MiB:** refused, with "'<path>' is <size>, too large to read whole. Read it in parts with start_line and end_line (for example start_line=1, end_line=2000)."
  - **A range** (including `start_line: 1` with no `end_line`): returns the selected lines until the returned text would pass 2 MiB. If it stops early, the result ends with "[read_file stopped after line N at 2 MiB; continue with start_line=N+1]". A partial result with a continuation is returned, not a refusal.
  - Files of 2 MiB or less read exactly as today.
- **Binary rule, stated:**
  - **Files of 2 MiB or less:** today's rule, unchanged: a NUL byte and not valid UTF-8 over the whole file.
  - **Larger files:** the rule is applied to the first 64 KiB. Before the UTF-8 check, an incomplete multi-byte character at the 64 KiB boundary (up to 3 trailing bytes) is excluded.
  - **Accepted difference:** a big file whose first non-UTF-8 NUL byte lies beyond 64 KiB reads as text (invalid bytes become U+FFFD).
- **Streaming keeps the terminators exactly:**
  - no `readline`;
  - chunks decoded with `StringDecoder('utf8')` (multi-byte characters across chunk boundaries kept);
  - lines split with the same rule as today's `/.*(?:\n|$)/g` (:118), so `\r\n` stays `\r\n`, `\n` stays `\n` and a last line without a newline stays without one.
- **Parity tests:** an LF file, a CRLF file, a file without a final newline, and multi-byte characters across a chunk boundary each give identical results through the whole-file path and the streamed range path.

### R-3 H2–H4: transitions (AR-003)

| Item | Current (owner, line) | Target | Owner of the change | Notify / signal |
| --- | --- | --- | --- | --- |
| H3 | An invalid message on a `ready`, non-candidate stream is only logged (`TeamStreamingService.handleMessage`, :255-262); `dispatchMessage` throws for a snapshot in a wrong phase or with a base mismatch (:313-318) | **Only an invalid in-band `TEAM_EXECUTION_VIEW_SNAPSHOT`** (parse failure of a snapshot, wrong phase, or `TEAM_STREAM_SNAPSHOT_BASE_MISMATCH`) on a non-candidate stream → `enterReopenRequired(true)` (:431). Other invalid messages stay logged and dropped, as today | `TeamStreamingService.handleMessage` (classifies the failed message by its `type`) | `notify: true`, so `onStreamRecoveryRequired` publishes `team_stream_recovery_required`, as a gap does (:376) |
| H4 | `getTeamStreamRecoverySelectionFeedback` maps `TEAM_STREAM_RECOVERY_WAIT` to `wait` for the person's selection (`runHistorySelectionActions.ts:55`). But **`teamStreamAutoRecovery.attempt`** (`services/runOpen/teamStreamAutoRecovery.ts:42-47`) catches every error the same way and calls `scheduler.connectionLost()`, which counts a failure. The fifth in a row → `exhausted` → "could not recover automatically" | In `attempt`'s catch: when the error's feedback is `wait` (`TEAM_STREAM_RECOVERY_WAIT`, thrown by `teamRunContextHydrationService.ts:350`), schedule the next attempt **without counting a failure** (a scheduler call that retries on the cadence without incrementing; add it to `LiveStreamReconnectScheduler` if missing) and keep the progress `recovering` | `teamStreamAutoRecovery` | none; the notice shows only after 5 real failures |
| H2 | An in-app execution link opens a member through `openTeamMemberRunFromHistory` (`runHistorySelectionActions.ts`). During a recovery commit the inspection fails with `TEAM_STREAM_RECOVERY_CHECKPOINT_CHANGED` / `…_SNAPSHOT_BASE_MISMATCH` (feedback `retry`); the click is rejected and the earlier member stays focused | On feedback `retry`, the open action retries **once**. If a recovery is in progress for that Team (`teamStreamRecoveryStore` holds a state), it waits for the recovery's end (the store's `clear(rootTeamRunId)`, the commit signal), then retries, still under the same selection intent (a superseded intent stops it). A second failure shows today's message | `openTeamMemberRunFromHistory` (one retry) | the commit signal is `teamStreamRecoveryStore.clear` |

Specs: one per row, plus the 15 s+ long-turn spec for H4.

### R-4 L2: which Offline paths end a run's running tasks (AR-004)

One helper in `agentRuntimeStatusState.ts` (`endRunTasksOnOffline(context, previousStatus)`) calls `agentBackgroundTaskStore.endRunningTasksForRunEnd(runId)`:

| Path | Ends tasks? | Why |
| --- | --- | --- |
| `applyLiveAgentStatusEvent` (:29) → Offline from a non-Offline status | **Yes** | the live run's runtime stopped; no task can still run |
| `applyOfflineOrTerminalCleanup` (:59; stop/terminate and its five callers) | **Yes, always** | the run ended by a Stop, a terminate or a failed submission |
| `applyMemberOrHistoryStatusSnapshot` (:45) → Offline | **Yes, only on a change from a non-Offline status** | a snapshot that moves a live member to Offline means it stopped. A snapshot that only confirms Offline (a stored run opened, a member not started) changes nothing, and the store has no live tasks for it then |

The panel's duplicate stop branch (`useBackgroundTaskPanelView.ts:104-106`) is removed; its restart refresh stays. Specs: one per path, plus "the panel opened after the stop shows no running task".

### R-5 L6 removal, complete (AR-005)

Remove:

- `claude-run-view-projection-provider.ts`;
- `tests/unit/run-history/projection/claude-run-view-projection-provider.test.ts`;
- its entry in `autobyteus-server-ts/typecheck-baseline.json:259`;
- both mentions in `docs/modules/run_history.md` (:1036, :1174).

The handoff quotes a search showing no other reference.

## SR-003 Revisions (ARCH-REV-002)

### R-6 I1 ingest keys on a generic tag field, not the server's sender (AR-006; completes R-1's writer part)

- **The tag field:** `PlatformInputPreface` (`platform-input-preface-metadata.ts`) gains `recordAsNotice` (wire `record_as_notice`), absent = `true`. It stays generic: it says only "do not keep this preface as its own notice row".
- **Server side:** the server sets `recordAsNotice: false` for the runtime hand-over preface. That preface's presentation is the marker itself (`runtime-handover-notice-service.ts:78`), passed through `AgentRunPreface.presentation` and `combinePreface` (`agent-run-input-preface-dispatch.ts:33-38`).
- **Native ingest:** `MemoryIngestInputProcessor` skips the notice trace when the field is `false`, and links the working-context entry to the input trace only. It no longer checks any sender.
- **External accumulator** (`runtime-memory-event-accumulator.ts:83`): **no change needed**. It already leaves `system.runtime_handover` out through its recorded-sender set. Moving it to the tag field is not required for this item and is left as it is.

### R-7 K1: a single line longer than the cap (AR-007)

- **When the line is the first selected one:** a selected line whose own text is longer than 2 MiB is **refused**: "line N of '<path>' is <size>, longer than the 2 MiB read limit; read_file cannot return it." A cut line could hand the agent broken JSON or code as if it were whole.
- **When an earlier line was already returned:** the result stops before the long line and says "continue with start_line=N". That next call then gets the refusal above, so N never repeats with an empty result.
- **Tests:** a one-line 3 MiB file read with `start_line: 1` is refused with the line's size, and a file whose line 2 is 3 MiB returns line 1, then refuses line 2.
- The regex in R-2 is corrected to `/.*(?:\n|$)/g`.

### R-8 L2: the cleanup path ends tasks only when it applies Offline (AR-008; replaces R-4's "always" row)

`applyOfflineOrTerminalCleanup` ends a run's running tasks **only when it applies Offline**: a Stop, a terminate, or a list sweep finding the run Offline. With `AgentStatus.Error` it does not end them. Each Error caller:

- **The list sweep** (`runHistoryLoadActions.ts:317, :361`): the stored run is not live. When the sweep applies Offline, its tasks end. When it applies Error, they are left: the sweep disconnects the stream first (`:311-313`), so no later live Offline arrives. This matches today's panel and REQ-L2, which covers a live Offline. Ending the tasks of an inactive Error run would be a follow-up, if wanted (ARCH-REV-003 N-2).
- **A failed send** (`agentTeamRunStore.ts:348`, `localUserSubmission.ts:240`): the node never saw the send and the member may still be running tasks, so its tasks stay.

Spec: a failed send to a member with a running task leaves the task running, and a Stop ends it.

### R-9 H4's wait cadence, H2's end of waiting (AR-009)

- **H4:** `LiveStreamReconnectScheduler` gains `waitAndAttemptAgain()`. It schedules the next attempt after a **fixed 10 s**, without touching the failure count or the step. Before that, a wait reached the 1 s step with failures at 0. `teamStreamAutoRecovery.attempt` calls it on feedback `wait`. During a long turn the checkpoint is asked every 10 s, not every second.
- **H2:** the one retry waits for the recovery's end (`teamStreamRecoveryStore.clear`) **at most 30 s**, and stops waiting at once when the recovery becomes `exhausted`. Either way it shows today's message (no endless loading). Spec: an exhausted recovery during a click shows the message within one tick; a commit within 30 s focuses the member.

### R-10 H3 classification details (N-1, taken in)

- **Parse failure:** when `parseTeamStreamServerMessage` throws, `handleMessage` reads `type` from the raw JSON (a guarded `JSON.parse`). If it is `TEAM_EXECUTION_VIEW_SNAPSHOT`, that is an invalid snapshot; otherwise the message is logged and dropped.
- **Rejected apply:** an `applySnapshot` rejection (:321) also counts as an invalid snapshot, leading to `enterReopenRequired(true)`.
