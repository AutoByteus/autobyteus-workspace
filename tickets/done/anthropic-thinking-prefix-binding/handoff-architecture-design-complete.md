# Handoff: Architecture Design Complete

- Package: `anthropic-thinking-prefix-binding` (Project Task autobyteus-102, Project project_f34a9537-07d7-449a-b78f-16368f1aa619)
- Outcome: `Architecture Design Complete`
- Solution revision: SR-003 (requirements Approved at SR-002 by the Solution Designer within the direction; design revised for ARCH-REV-001 and Ready)
- Classification: task size `Medium`, architectural risk `High` (design-spec, Task Size And Architectural Risk)
- Worktree: `/home/autobyteus/workspace/.codex/worktrees/anthropic-thinking-prefix-binding`, branch `codex/anthropic-thinking-prefix-binding`, base `origin/personal` 2a697882e3 (re-fetch before implementation; merges after it in this area so far were docs only)
- Ticket folder: `/home/autobyteus/workspace/.codex/worktrees/anthropic-thinking-prefix-binding/tickets/in-progress/anthropic-thinking-prefix-binding/`
- Requested by: `/project_task_manager` (run `project_task_manager_5def73d0ea524e15bf96b1b228286a1b`) for the founder.

## Original request (summary)

The founder's Job Application Team `computer_use_operator` (native AutoByteus runtime, claude-sonnet-5-5) stopped with Anthropic 400 "messages.293.content.0: Invalid `signature` in `thinking` block. The block is bound to a different conversation … Content before this block differs from when it was created"; Continue failed the same way. Investigate, fix the whole class ("a long run must never end in a state where every request fails because of a stale thinking block"), include recovery for a run already stuck (proved on a COPY in a scratch node), check the neighbours (compaction, intake, media drop after a failed call, runtime switch, restore, other providers).

Done when: cause explained with evidence; a test red before and green after; verified on a built server with a real Claude request; a stuck run (copy) recovers; merged on `origin/personal` with an independent code review; worktrees and branches cleaned; follow-ups recorded. No release in this Task: the manager is told the commit and the first beta that will carry it.

## Constraints (verbatim from the Task)

- "Do NOT use, message, resume, stop or change the Job Application Team's runs or its browser, and do not read or copy anything of its job-application content: only error text, ids, counts and structure go into tickets, evidence files and commits (the repository is public; the run holds the founder's personal data)."
- "Do not use the founder's other running agents or accounts. Never print, copy or commit a key."
- "Rule-file sentences that your change makes wrong are corrected by you (the founder, 2026-12-07)."
- Real provider keys only through `AUTOBYTEUS_TEST_VAULT=~/.autobyteus-test/vault` (AGENTS.md); never from `.env` or the environment.

## Cause (plain words)

The native runtime keeps images in its history as file paths and reads each file again on every request. The agent saved two screenshots to the same file within one turn and read it each time. When it overwrote the file, the next request sent the new picture in place of the earlier message's picture, so the history before a kept thinking block changed and Anthropic refused that request and every later one. Reproduced live (`evidence/probe-run3-overwrite-red.json`); the control without overwrites is green.

## Design (summary; `design-spec.md` is authoritative)

1. Pin local media at intake: `MemoryManagerWorkingContextController.append` asks `WorkingContextSnapshotStore.pinMedia` for each local media url (≤ 25 MB, readable) and stores the pinned absolute path `<run folder>/working_context_media/<sha256><ext>`. Every persist prunes unreferenced pinned files. Memory sync excludes the folder. No migration: old snapshots keep their paths.
2. One-time recovery: `LlmPhase.settleFailed` recognises the reasoning refusal (`isPrefixBoundReasoningRefusal`), restores the request keeping its media, discards all prefix-bound reasoning (persisted) and returns `reasoning_refused`; the runner sends again in the same turn. When nothing is left to discard, the turn ends with the provider's error as today.
3. Already-stuck runs: the upgrade restart restores them (existing first-request strip); later refusals from their old unpinned paths take the recovery.

## Expected output from the next role

Independent architecture review of `design-spec.md` against the approved requirements (SR-002).

## Open risks

R-001 (Anthropic error wording; classifier pinned by tests, proved live), R-002 (storage; pruning), R-003 (persist during an open request recovery; AF-004 shows none; tested). No evidence decision has accepted any risk.

## Route

- Rule matched (2026-12-14): "Architecture Design Complete with task_size=Large or architectural_risk=High" → `/architecture_reviewer`.

## Round 2 (SR-003, 2026-12-14): revision for ARCH-REV-001

All four findings accepted and fixed in `design-spec.md` (index: `solution-revision-record.md` SR-003):
- AR-001: removal of unused pinned media is part of `WorkingContextSnapshotStore.write(agentId, payload, mediaInUse)` (required argument), called by both writers (controller `persist`, compaction commit); the dead `RunMemoryFileStore` writer is removed (FU-001 taken into scope).
- AR-002: `isValidMediaPath` made synchronous; one local-media test for the readers and the store.
- AR-003: absolute references kept; removal by name under `working_context_media/` (a moved folder never loses bytes); the run-storage contract tells folder-moving migrations to rewrite the strings; Data Migration Guideline § 2 answered.
- AR-004: `GLOSSARY.md` and `collaboration_model.md` § 3 in the inventory.
Requirements unchanged. Classification unchanged: Medium / High.
- Rule matched (2026-12-14, round 2): "Architecture Design Complete with task_size=Large or architectural_risk=High" → `/architecture_reviewer`.
