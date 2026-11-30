# Design Spec — autobyteus-654 Small follow-ups

## Solution And Approval Basis

- Current solution revision ID: `SR-001`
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
