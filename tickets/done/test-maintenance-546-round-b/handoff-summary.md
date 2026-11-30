# Handoff Summary

## Summary Meta

- Ticket: `test-maintenance-546-round-b` (Project Task `autobyteus-546`, **Round B** of three: REQ-009 and REQ-015; requested by `/project_task_manager`, 2026-11-30). Round A is finalized; Round C (the product items and the live restart probes) is separate.
- Date: `2026-11-30`
- Classification: `task_size: Medium`, `architectural_risk: Low`; route: direct low-risk (no architecture review, no code review); test-code review `Not Required` by policy (API/E2E changed one durable test by two lines).
- Current Status: `Verified from evidence; Round B finalized on personal; no release` (the finalization record is in `release-deployment-report.md`).
- Branch: `codex/test-maintenance-546-round-b`, base `origin/personal` `445f5f2c9f` (Round A merged), unchanged from bootstrap to the push; nothing was integrated.
- Delivery rounds: `DR-001` delivered (`delivery-revision-record.md`).

## Delivery Summary

- Delivered scope:
  - **REQ-009: two test-only GraphQL fields are gone** from the server: the mutation `restoreAgentRun` and the query `agentRunCollaborationMemberProjection`, their types, the `StandaloneRootMemberViewProjectionService` behind the query and its wiring. `AgentRunService.restoreAgentRun` stays (the product restores a stopped run through it when the user's message arrives). The web's generated client was regenerated (`codegen:check` current).
  - **Callers moved, one rule:** a suite whose server runs in the test's process restores through the service (`restoreStoppedAgentRun`); a suite that starts a built server process restores as the app does, by the user's message on `/ws/agent/<id>` (`restoreAgentRunByMessage`); reads of a child's conversation go by the child's own identity, and a peer child's through `/ws/peer-run` as the web reads it. One shared helper, `tests/e2e/helpers/restore-agent-run.ts`. About 50 test and probe files changed, mechanically; the implementation's handoff has the per-file table, and API/E2E reviewed that the moved assertions are the same strength or stricter (RC-37 is stricter).
  - **REQ-015: the file-preview probe** opens the delegated copy as its own Team run (resume config and member hydration, since autobyteus-461), keeping Round A's fixture and stop-on-every-exit repairs: N-001..N-009 pass on a packaged build, twice.
  - **A stale live test (API/E2E, two lines):** `claude-agent-effort-only-live` waited for `SEGMENT_CONTENT`, but the server sends `SEGMENT_CONTENT_BATCH` since autobyteus-461; it now reads frames through the shared `agentStreamFramesOf` (2 of 2 live on both Claude CLIs, no assertion changed).
- **Shipped clients unaffected (delivery's check):** no client of any released version called either field: in the tags `v1.5.14` and `v1.5.15-beta.4` they appear, outside tests, only as types in the generated web client, never in an operation, store, component, demo list, or the iOS and Android sources. DESIGN.md rule 9 (no compatibility between versions) makes the schema change a clean cut.
- Docs synced (`docs-sync-report.md`): the two server docs (by the ticket), and three lines of two web docs that still said clients "do not call `RestoreAgentRun`" (by delivery).
- Durable coverage: the shared restore helper; the stricter RC-37; the repaired file-preview probe.

## Delivery's round

- **DR-001** found the base unchanged and confirmed that the schema removal reaches no shipped client. It ran independent checks on the head: both typechecks, `codegen:check`, the resolver unit test, and the whole two-server suite (the one suite API/E2E could not clear: 62/62). It scanned the other open worktrees for tests that still use the removed fields, searched every doc for the removed names and fixed three lines, read the evidence, and finalized. It found no defect in Round B.

## Verification Summary

- Verified from evidence by delivery. Every critical acceptance criterion (REQ-009 removal, REQ-009 callers, REQ-015) is directly proven; nothing needs the user's check. No evidence decision (`DEC-*`) accepted an unverified risk.
- Final confidence 94.3 % (API/E2E; the 95 % default target is **not** met, as API/E2E states: the Grok, Codex and LM Studio live suites and four more live suites were not run, each changed only by the same helper call; load up to 160 in its runs). No category is below 90 %. Delivery accepts that as bounded by what this machine can reach, not as a gap Round B can close.
- Key evidence opened by delivery (details in `release-deployment-report.md`):
  - REQ-009 removal: `B00-codegen-check.log`, `B01-resolver-unit.log`; delivery's `dr001-checks.txt` (typechecks at baseline, `codegen:check` current, resolver unit 2/2) and its release-tag search.
  - REQ-009 callers: `B02`..`B05b`, `B08` logs: built-server 24/24, restart-reminder 8 passed and 4 skipped as before, 11 in-process users green, DeepSeek scripted 6/6 including the no-key refusal, Anthropic stored-config live 4/4; the two-server suite 62/62 on delivery's whole-file rerun (`dr001-two-server-rerun.log`; API/E2E's 61/62 failed RC-57 with `write ECONNRESET`, FU-B07).
  - REQ-015: `B09-file-preview-{1,2}.log`: N-001..N-009 Pass, no page errors, instance and data removed.

## Residual Risks For The User

- **Test cases that still fail**, each recorded as a follow-up and each failing on the base too: the two projects cases (FU-B02, FU-B03), the task-closure probe's stale rows (FU-B04, BR-015 also hides an unexplained "browser errors after the second restart" that the implementation saw once and API/E2E never reached), the phone probe's eight cases (FU-B05), two architecture/startup tests that exceed vitest's 5 s at load ~100 (FU-B06), RC-57 under load (FU-B07), and the DeepSeek AC-015 with the installed `dsh` 0.2.2-rc.5 (FU-B08). None is part of Round B; none runs in a pipeline.
- **Other open branches that call the removed fields.** After Round B, a branch whose tests call `restoreAgentRun` or `agentRunCollaborationMemberProjection` over GraphQL fails until it uses the shared helper. The scan (`evidence/delivery/other-worktrees-using-removed-fields.txt`) lists the worktrees whose tests still mention them (mostly usage inherited from the base, which a base refresh replaces). The active ones among them: 661 private-network, 678 memory-across-nodes, 677 message-sender, 681 response-blocks, 641 runtime-sandboxing, 498 runtime-accounts, 654 small-followups.
- **Not run:** the live suites listed above; the uid-0 and pre-526 cases of Round A are unchanged.
- **Environment note:** a first web typecheck in this worktree failed on two unresolved packages and passed after a lockfile-neutral reinstall; unexplained, not Round B (see the report).

## Follow-ups

`follow-ups.md` lists, for the Solution Designer to send (none sent by delivery; none urgent): **FU-B01** (`pnpm test:native-input-history` cannot load: its harness imports modules the web no longer has and mocks the removed query), **FU-B02**, **FU-B03**, **FU-B04**, **FU-B05**, **FU-B06**, **FU-B07** (RC-57 under load: the server refuses an 8 MiB upload with 413 and closes, the client's write sees `ECONNRESET`), **FU-B08** (DeepSeek AC-015 with `dsh` 0.2.2-rc.5), and **FU-B09** (new, found by delivery: the default-collapse probe's `roleRevealRequests` metric counts the removed operation and is always 0).

## Release

- No release: no release was asked for and `RELEASE.md` makes none the default. No `release-notes.md`: no shipped client used the two removed fields, so nothing a user can see changes.
