# Handoff SR-001 — autobyteus-22 → Architecture Review

- Classification: `Architecture Design Complete`, task_size `Medium`, architectural_risk `High` (security boundaries: secret setting names in A; four runtime backends' turn handling in B; D.3 admission pending).
- Task: autobyteus-22 in Project `project_de48ed0e-f4a2-43d7-b22a-4c162c9b1dda` (delegated by `/project_task_manager`).
- Worktree: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-22-small-follow-ups`, branch `fix/autobyteus-22-small-follow-ups`, base `origin/personal` `4a8c53c0f4`. Finalization target: `personal`.
- Ticket folder: `tickets/in-progress/autobyteus-22-small-follow-ups/`

## In this round

Items A, B, C, D.1, D.2, E. Requirements approved by the Solution Designer within the Task's direction (user informed, 2026-12-03).

**Not in this round: D.3** (Linux Docker bridge admission). It waits for the user's answer to DEC-005 (recommended: option (a)). It will come as SR-002 with its own design section and review. The design spec's D.3 rows are marked "only after SR-002"; review them as context only.

## Documents (absolute paths)

- Requirements: `…/tickets/in-progress/autobyteus-22-small-follow-ups/requirements-doc.md`
- Investigation notes: `…/investigation-notes.md`
- Design spec: `…/design-spec.md`
- Solution revision record: `…/solution-revision-record.md`
- Follow-ups: `…/follow-ups.md` (FU-001, FU-002)
- Evidence: `…/evidence/` (SD-B1..B4 runtime sign-in reproductions, SD-C1 HDD runs, SD-E1..E4 sandbox reproduction)

(`…` = `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-22-small-follow-ups`)

## Points that most need review

1. A: moving the sensitive-name rule into `server-setting-secret-names.ts` with an exact non-secret set; near-miss names must stay refused/hidden.
2. B: one shared `RUNTIME_NOT_SIGNED_IN` owner; Codex: confirm the 401 via `account/read` on the thread's own client, emit once, interrupt the turn, and drop later errors of that turn; `codex-thread.ts` (561 lines) must not grow. Antigravity: stop agy on the sign-in prompt before `init`, and never forward its OAuth URL. No pre-run check (DEC-002).
3. C: the watcher test waits on asserted conditions or sentinels. No longer fixed waits, no production test hooks. The Claude race test already passes 10/10 on the HDD (fixed by autobyteus-579) and stays unchanged.
4. D.2: the node-kind rule uses this computer's own addresses.
5. E: `CHROME_DEVEL_SANDBOX` added to `isolatedBaselineEnv.json` (also read by `serverRuntimeEnv.ts`; harmless).

## Constraints that carry forward (merge plan)

- **Merge hold:** no merge into or push to `origin/personal` until the Project Task Manager on this node confirms. The Solution Designer sends the planned merge (branch, commits, files, release-note lines) to the PTM and waits.
- **Mac conditions (CON-001..004):**
  - No change under `scripts/public/docker/` is planned; any that becomes necessary must be listed separately and kept in its own commits.
  - No change to `TESTING.md`, `RELEASE.md` or `DESIGN.md` without the founder's yes.
  - Item C uses condition waits.
  - Every file outside `tickets/` and every user-visible text change must be listed.
- **Commits:** one commit per item, as the design's Change Sequence gives.
- **Safety:**
  - Do not touch the user's running desktop app, its data, or docker-8001/8002.
  - Use disposable instances and containers only.
  - Never probe Antigravity on the host.
  - No release.
- **Build outputs:** the untracked `autobyteus-application-backend-sdk/dist/` and `autobyteus-application-sdk-contracts/dist/` come from `pnpm prepare:source` and must not be committed.
