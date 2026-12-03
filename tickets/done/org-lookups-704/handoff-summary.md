# Handoff Summary — autobyteus-704 (org-lookups-704)

## Summary Meta

- Ticket: `org-lookups-704` (Project Task `autobyteus-704`, requested by `/project_task_manager`): the lookups autobyteus-696's FU-001 left to check for an Org's members and workers, and FU-004's two doc spots. Each lookup was reproduced with a real Org before anything was changed.
- Date: `2026-12-03`
- Classification: `task_size: Medium`, `architectural_risk: Low`; route: direct low-risk (no architecture, source or test-code review; the review documents are `N/A — not applicable`). API/E2E `API-REV-001` `Pass`, confidence 95 %.
- Current Status: `Verified from evidence; archived; finalized on personal; no release` (the finalization record is in `release-deployment-report.md`).
- Branch: `codex/org-lookups-704` from `origin/personal` `8b912c1ee4`, which had **not moved** by delivery (the branch contains it): no merge, no rerun plan. Commits: design `12ee8f0e34` (SR-001); implementation `b30d982f43` (8 non-ticket files); API/E2E's report `4509b5c3ad`.
- Delivery rounds: `DR-001` (`delivery-revision-record.md`).

## Delivery Summary

- **L-3, "Show Task in Projects" from an Org-delegated worker: missing, now built.** An Org's tree (`AgentOrgRunMemberTree.vue`) never passed a Task to its delegated rows, so an Org's delegated worker had no Task summary and no way to locate its Task. This was so since the locator came (`6bd2b694a8`), at `dc9df13941^` and at 461 (`829c46cb22^`): missing wiring, not a regression. The fix uses the composable the Agent and Team trees use (`useTaskWorkerTasks`): about seven lines in the tree's owner, no new model. Selecting the Task line locates the Task in the Projects panel (the board and its highlighted card); on a page without a right panel the worker's row opens first. A red spec came first.
- **L-2, a stray top-level row from an Org member's view: not reproduced; no change.** On the desktop (six openings) and the phone (four reads) no Org member or worker became a top-level row. The path the lead had in mind was most likely the Task card, which before autobyteus-696 opened an Org-delegated worker through its unit run; 696 made it the Org (an inference from the code, not run on a pre-696 commit). Two probe cases keep it proven: SDV-08's L-2 and the phone's MSP-704-1.
- **L-1, the Projects page after an Org stops or is deleted: right.** The Projects view matched the server's `projectRunHistory` before, after the stop and after the deletion (the Project's own Agent run, no Org), and every Task's line still opened its worker. **An Org has never been startable under a Project** (no Org run input has ever had a `projectId`; Project runs came with autobyteus-347 for Agent and Team runs only), so no Project lists an Org. That is the founder's product question (FU-001); nothing was built.
- **FU-004's two spots:** the `TaskRootView.topRun` comment in `models.ts` names the Org case (`listedTopRunOf`) and drops the "null when the tree is not known" clause (no producer returns null); `projects.md` lists `displayName` and `openTarget {runKind, runId, agentRunId, nodeId?}`, checked against the GraphQL type.
- Docs synced (`docs-sync-report.md`): delivery corrected three statements in `autobyteus-web/docs/projects.md` ("Agent Org rows are unchanged (not in scope)"; "Summaries exist only where the Projects tab does", which the code contradicts for the phone; the Org host of a locate). The ticket's own doc edits were checked and kept. No project rule file changed.

## Verification Summary

- Verified from evidence by delivery. Every acceptance criterion (AC-001 to AC-004) is proven; nothing needs the user's check. No evidence decision (`DEC-*`) accepted an unverified risk.
- Final confidence 95 % (the 95 % default target met; no category below 90 %).
- What I opened or ran myself, and what it showed (`evidence/delivery/DEL-M01-audit.txt`):
  - **AC-002 (L-3)** and **AC-001/AC-003 (L-2, L-1)**: the pictures. The base: the Org's `worker` and `squad` rows have no Task line. The final tree: they show "Agent work." and "Team work.", and clicking one shows the Project's board in the Projects panel with that Task's card highlighted. After the Org is deleted: the Project lists its own Agent run and no Org. The implementation's red/green record: SDV-08 `L-3 Fail` on the base and `L-2`, `L-3`, `L-1` and browser `Pass` on the final tree; the Org-tree spec `1 failed` then `10 passed`.
  - **Whole suites on the committed tree** (API/E2E, own checkout): the phone bundle carries the changed tree and its new `locate-task` event (one chunk), so the whole phone probe was due: 126 `Pass` lines and no `Fail` in its log (I counted), including MSP-704-1; `test:nuxt` 848 files / 6618 tests passed; the web typecheck `85 in 35` and the server's `967 in 297` at baseline; the three web guards pass.
  - **AC-004**: the doc fields against the GraphQL `TaskRoot` and `TaskRootOpenTarget`: they match; the `topRun` comment names the Org case, as `listedTopRunOf` does.
  - **What the reused desktop runs rest on:** I read the timeline of the implementation's runs against the changed files' last edit times and the probe file's diff (SDV-01 to 07's code unchanged; SDV-08 ran on the final tree). A reading, not a rerun.
- Delivery's own checks that run code: none. The base did not move and nothing outside the ticket changed after `b30d982f43`, so the plan is `Not needed — already current`. `pnpm test:conversation-order` was not run (TESTING.md asks for it when "conversation, streaming, run-history or hydration code changed"): its harness imports no component and this change adds a Task line to a tree row; the reasoning is in the evidence README.
- Not tested here: the phone's Org tree Task line (the phone shows the summary and cannot locate; no check looks at it); the desktop app's own window (a renderer change); the server's suites (the one server change is a comment); a pre-696 commit for L-2's inferred origin.

## Residual Risks For The User

- **L-2's rule is unchanged.** A future path that opens an Org unit's run as a standalone agent run would show a stray row; SDV-08 and MSP-704-1 would catch it only on the paths they open.
- Reverting the finalization merge removes the Task line and the locate from an Org's workers; nothing stored changes.

## Follow-ups

`follow-ups.md`: **FU-001** (not urgent; open; the founder's product question, the Solution Designer's to send): an Org run can't be started under a Project, so a Project's run list never lists an Org; Agent and Team runs can (autobyteus-347). **FU-002** (new, from delivery's docs sync; not urgent; open): the comment on the GraphQL `TaskRoot.topRun` field (`project-tasks.ts`) still says "the top of its tree; null when not known", the third spot of the statements REQ-004 fixed in `models.ts` and `projects.md`. Autobyteus-696's FU-001 (the three lookups) and FU-004 (the comment and the field list) are answered by this ticket.

## Release

- No release: no release was asked for (the requirements' Scope Guardrail lists "any release" as out of scope) and `RELEASE.md` makes none the default. The change is user-visible (an Org's workers show and locate their Task), so `release-notes.md` is written for the release that carries it.
