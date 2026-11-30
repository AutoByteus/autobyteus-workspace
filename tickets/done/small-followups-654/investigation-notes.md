# Investigation Notes — autobyteus-654 Small follow-ups

- Worktree `autobyteus-worktrees/small-followups-654`, branch `codex/small-followups-654`, base `origin/personal` `0fdf69b620` (2026-11-30).
- Method: each item checked by reading the named file or a grep at the base. Commands are summarized per item. The verdicts are in requirements-doc.md "Item verdicts".

## 1. Per item (command → finding)

- **A:** `grep -rn '<i class="fa' --include=*.vue autobyteus-web` → 3 hits, `ContextFilePathInputArea.vue:97,136,173`.
- **B:** grep "Prev|Next|Page" → `AgentMemoryPage.vue:46-48`, `CollaborationMemoryDetail.vue:65-67`. `RawTracesTab.vue:52,66,69-71` → "(no content)", "Error:", "Images:", "Audio:", "Video:".
- **C:** `grep -c . stores/voiceInputStore.ts` → 496 non-empty lines (562 physical).
- **D:** `projects-feature-probe.mjs:757` → `waitFor('live badge clear', …, 10000)` (now 10 s).
- **E:** `localizationLiteralAudit.mjs:14` still names `settings/VoiceInputExtensionCard`.
- **H2–H4:** the code paths exist:
  - `TeamStreamingService.ts:46,310-315` (`awaiting_snapshot`);
  - `TEAM_STREAM_RECOVERY_WAIT` in `runHistorySelectionActions.ts`.
- **I1:** autobyteus-646 UL-01 row 4. Native ingest now reads `presentAsNotice` (646), but still records the hand-over preface as a notice. The live stream hides the marker echo with `isStoredMarkerEcho` (`agent-stream-sequence.ts:47`).
- **I2:** MRD-04 `pickAgent(/\/studio\/writer$/)`.
- **I3:** `afterAll` closes fastify, then removes `dataDir` (`:51-55`).
- **J1:** `user-file-reply.ts` `versionOf` → size + whole-second mtime.
- **J2 / N:** `grep -c .` (non-empty lines, the team's measure per the code-reviewer skill and the deliveries' quotes):
  - `AgentDefinitionForm.vue` 495, `AgentTeamDefinitionForm.vue` 499;
  - `agentRunStore.ts` 420, `agentOrgStreamingService.ts` 415, `standalone-agent-run-root-manager.ts` 387, `teamExecutionViewState.ts` 383, `standalone-agent-run-root.ts` 365;
  - `root-task-execution-lifecycle.ts` no longer exists.
  - A scan of `autobyteus-server-ts/src` and the web stores, services, components, composables and pages finds no file over 500 (max 499).
- **K1:** `read-file.ts:104` `fs.readFile(finalPath)` (whole file); no size limit.
- **K2:** `ServerSettingsManager.vue:86` shows `setting.description`.
- **K3:** `project-task-context-store.ts:158` "could not be copied.".
- **L1:** `ToolCallIndicator.vue:15-22` hard-codes the icons; only the stopped one comes from the presentation (:87).
- **L2:** `useBackgroundTaskPanelView.ts:101-108` ends tasks only while the panel watches (995b8ff6c2).
- **L3:** `MarkdownPreviewer.vue:51` has no phone branch.
- **L5:** the snapshot has no socket skip.
- **L6:** the provider is referenced only by its own test and `run_history.md`.
- **L8:** `useMarkdownSegments.ts:95,126` `typographer: true`.
- **L11:** the comment at :200-202.
- **L4, L7, L9, L10:** per the Task's evidence; the implementer confirms on screen or by probe run.
- **M:** 28 desktop component files with `text-[Npx]`: 11px ×25, 10px ×11, 13px ×9.
- **O:** `docs/settings.md` holds real Settings sections (headings listed); it differs from `agent_execution_architecture.md`.
- **P:** `components/settings/nodes/NodeRow.vue` and its siblings; autobyteus-661 is not built (no done ticket).
- **Q:** 112 comment lines with "copy/copies" in `agent-collaboration`, `agent-team-execution` and `standalone-agent-run-root` (some are real copies).

## 2. Supplements

None.
