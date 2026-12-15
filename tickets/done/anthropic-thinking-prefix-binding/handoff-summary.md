# Handoff Summary

Ticket `anthropic-thinking-prefix-binding` (Project Task autobyteus-102). Requested by `/project_task_manager` for the founder. `task_size` `Medium`, `architectural_risk` `High`, route `Reviewed`. Delivery round `DR-001`, 2026-12-14.

## What changed, for a reader who was not there

- **The problem.** The native runtime kept images in its history as file paths and re-read them on every model request. When a file changed after the model saw it (a computer-use agent saves each screenshot to the same path), later requests sent the new picture in place of the old one. On Claude a kept thinking block after that message then no longer matched its history, and Anthropic refused every following request (`400 Invalid signature in thinking block ... bound to a different conversation`), Continue included. The run stayed stuck.
- **The fix, two parts.**
  1. *Pinned media* (REQ-001): when a message with a local image, audio or video file enters a native run's history, the run keeps a copy (`working_context_media/<sha256><extension>` in the run's folder) and the message names the copy. Later requests, also after a restart, send the first bytes. Files over 25 MB or unreadable keep today's handling (not copied). Copies are removed when no message of the history names them (compaction, rollback) and with the run, and Memory Sync never exports them. Histories written before the upgrade load unchanged.
  2. *Refusal recovery* (REQ-003, REQ-004): when Anthropic refuses a request because kept thinking no longer matches its history, the loop restores the request, discards all prefix-bound reasoning once (persisted), records a `llm_request_recovery` trace (`LlmPhase.reasoningRefused`) and resends in the same turn. A refusal with nothing left to discard ends the turn with the provider's error. A run already stuck this way continues on Continue after the upgrade.
- **Code.** `autobyteus-ts` (memory: `WorkingContextSnapshotStore`, `retained-reasoning-prefix-binding.ts`, `memory-manager*.ts`, `accepted-compaction-committer.ts`; llm: the four prompt renderers, `media-payload-formatter.ts`, `media-input-sanitizer.ts`, `prefix-bound-reasoning-refusal.ts`; agent loop: `llm-phase.ts`, `llm-phase-outcome.ts`, `agent-turn-runner.ts`) and one server path policy (`memory-sync-path-policy.ts`). Code commit `4f386fb71d`. One durable built-server test file (`autobyteus-pinned-media-built-server.e2e.test.ts`, commits `3c05fa1a95`, `480a142e40`).
- **No UI change, no app-data migration.** Nothing to do for users.

## Delivery state

- Integration: `origin/personal` `5b7bc71aea` (89 commits ahead of the bootstrap base `2a697882e3`) merged into the ticket branch as `98c9fdcead`, no conflict. Post-integration checks and the rerun plan: `release-deployment-report.md`, "Initial Delivery Integration Refresh" (all passed; one sandbox-only failure of the codegen runner recorded as `FU-005`).
- Verification: from the evidence (API/E2E `API-REV-002`, 95.2%, plus delivery's own integrated rerun with live Anthropic on a server built from the merged tree); every critical criterion directly proven except the accepted risk below. No user check was needed.
- Accepted unverified risk: `DEC-007` (AC-009, no real non-Anthropic provider request; emulation on the built server proves the bytes on the wire).
- Review findings: source review `CRR-001` Pass (9.95/10); CR-001 (Low, wording on the discard path) **closed by delivery's docs sync** (one design-document sentence and two doc comments in `memory-manager.ts`; emitted JavaScript proven identical, 497 non-empty lines); test-code review `CRR-003` Pass (TR-001 resolved).
- Docs: `autobyteus-ts/docs/agent_memory_design.md` (§ 8.3 corrected), the five documents the ticket updated checked and standing (`docs-sync-report.md`).
- Release decision: `Beta` (the user, 2026-12-14; SR-004, REQ-009, AC-010, DEC-006). Released as **`v1.5.17-beta.6`**, tag commit `6e736a7a8a46b0cfc46c1b70c39ab576dc129f17` (it contains the merge `3cf1b29c90`). All four pipelines succeeded (Desktop after one rerun of a platform job, a macOS runner that was never acquired); 30 assets; Docker `1.5.17-beta.6` and `:beta` on one multi-arch digest. The release smoke's three Codex rows failed on the test account's usage limit; the user waived Codex for this release only ("Waive all because Claude works right?", 2026-12-15, relayed by the Solution Designer) and the beta's notes list it as a known gap. Details: `release-deployment-report.md`.

## Known gaps and follow-ups

- `FU-001` done in this ticket (dead snapshot writer removed).
- `FU-002`, `FU-003`, `FU-004`: three live neighbour cases that fail the same way on the base commit (`autobyteus-claude-5-5-live` C55-E2E-002 and -006; `autobyteus-native-output-limit-live` cleanup ENOTEMPTY; `OLR-E2E-008` hangs). Urgent follow-ups the Solution Designer already has.
- `FU-005` (non-urgent): the codegen runner test cannot start the web package's pinned pnpm in a corepack-only container with no network.
- Residual risks: compaction pruning with media is proven in-process only; the Sonnet 5.5 overwrite itself was not reproduced live on the synthetic workload (that model kept no thinking there; the founder's own run was exercised in API-04).
- Merge note: `autobyteus-92` (the Anthropic renderer repeats the assistant's text in the tool-result turn) touches `anthropic-prompt-renderer.ts` in one line the ticket also changed; the base has not merged it yet, so there was no conflict now. Whoever merges second resolves one line.

## Where everything is

- Archived ticket folder: `tickets/done/anthropic-thinking-prefix-binding/` (requirements, design, reviews, implementation and API/E2E records, evidence in `evidence/`, delivery documents and `evidence/DEL-*` logs).
- Delivery documents: `docs-sync-report.md`, `release-deployment-report.md`, `delivery-coverage-investigation.md`, `delivery-revision-record.md`, this file. No `release-notes.md`: a beta uses generated notes and this ticket needs no user action (RELEASE.md).
