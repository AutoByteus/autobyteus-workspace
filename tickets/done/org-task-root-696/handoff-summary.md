# Handoff Summary — autobyteus-696 (org-task-root-696)

## Summary Meta

- Ticket: `org-task-root-696` (Project Task `autobyteus-696`, requested by `/project_task_manager`: autobyteus-688's urgent FU-003, "SDV-06 (Org) red on the base"; the founder's rule: a failure no ticket caused is its own ticket the same day).
- Date: `2026-12-02`
- Classification: `task_size: Small`, `architectural_risk: Low`; route: direct low-risk (no architecture, source or test-code review; the review documents are `N/A — not applicable`). API/E2E `API-REV-001` `Pass`, confidence 95 %.
- Current Status: `Verified from evidence; the merge's rerun plan run; archived; finalized on personal; no release` (the finalization record is in `release-deployment-report.md`).
- Branch: `codex/org-task-root-696`, base `b624aea78f` at bootstrap. Commits: design `86e773a2ba`, the PM's audit `acdacfedcc` (FU-001), implementation `e17fe407b7`, API/E2E's report `ac1ba2ef13`, the Solution Designer's `16b0cf472f` (FU-002 and FU-003 marked sent; documents only). `origin/personal` had moved to `81e5c8139f` (autobyteus-623's delivery); delivery merged it into a delivery branch (`1b1d6aed5e`, clean) and ran the rerun plan on that committed tree in its own checkout.
- Delivery rounds: `DR-001` (`delivery-revision-record.md`).

## Delivery Summary

- **The defect:** a user could not open, from the Projects panel on the Workspace page or from the Projects page, the worker of a Task that an Org (through one of its agent units or Team units) delegated: the Task card showed no chevron and nothing opened. Agent and Team delegators were fine. SDV-06 (autobyteus-461) caught it.
- **The cause** (`investigation-notes.md`, proven by AC-003): since autobyteus-29's merge `dc9df13941` an Org unit is a run of its own and the delegating run of what it delegates (Collaboration Model CM-3). The Task root's `topRun` came from `DelegationIndex.topOf`, which stops at that unit run; the web looks for that top among standalone runs, but unit runs are listed inside their Org, so the card was never openable. Before autobyteus-29 the delegating run was the Org run itself, which is why 461's run was green.
- **The fix** (5 product files, `+149 −41` with the specs): `listedTopRunOf(tree, containers)` (new, `src/agent-collaboration/delegation/listed-top-run.ts`) answers the Org run when the tree's top is an Org's unit run. It reads the unit's own file through the container directory (read once, kept), so it holds after a restart. The Project Task service's `topRun` resolver (`collaboration-composition.ts`) uses it, and the resolver is async through `buildTaskRootView`, `ProjectTaskViews` and the service's two Temp-task reads. `DelegationIndex.topOf` and its other readers are unchanged; no route, contract shape or stored data changed; the web is unchanged.
- Docs synced (`docs-sync-report.md`): `autobyteus-server-ts/docs/modules/projects.md` ("Task roots") now says what `topRun` is and the Org case; `autobyteus-web/docs/projects.md` says what the hosting run is for an Org's unit. No project rule file changed.

## Verification Summary

- Verified from evidence by delivery. Every acceptance criterion (AC-001 to AC-004) is proven; nothing needs the user's check. No evidence decision (`DEC-*`) accepted an unverified risk.
- Final confidence 95 % (the 95 % default target met; no category below 90 %).
- What I opened or ran myself, and what it showed (`evidence/delivery/`, `DEL-J01` to `DEL-J07`):
  - **AC-001** (SDV-06, 12 openings: Agent, Team and Org delegator × agent and Team worker × Workspace panel and Projects page): API/E2E's run on `e17fe407b7` passed all 12; **my own run on the merged tree, on a fresh server build, passed all 12** (`failures: []`). I looked at the pictures: on the regressing commit the Org's two Task cards have no chevron and nothing opens; with the fix the card has a chevron and the worker opens selected under its Org in the left tree, with the "New task" conversation (API/E2E's two Org pictures and my own).
  - **AC-002**: the new unit spec and the projects unit folder pass (mine: 32 files / 308 tests); the change-feed e2e passes 8 of 8 with its two Org cases (mine under `env -i`), whose `settledTask` requires the feed to equal the snapshot; with only the resolver line set back to `tree.topOf` the two Org cases fail with `expected { kind: 'agent', … } to deeply equal { kind: 'agent_org', … }` and the other six pass (API/E2E's red run).
  - **AC-003**: SDV-06 passes on `cb5e1c80f3` (before autobyteus-29's merge) and fails on `dc9df13941` on the Org only ("never openable … data-openable"; agent and Team delegators 8 of 8): the regression is `dc9df13941`, as the investigation read it (`IMP-03`, reused by API/E2E; those commits do not change).
  - **AC-004**: API/E2E's whole suites once per ticket: server E2E 1029 passed and 2 failed, unit 9537, integration 550, typecheck at baseline. The two failures fail on the base `b624aea78f` too and are not this ticket's (FU-002, FU-003, below). The web's Projects panel and Task-root unit specs pass on the merged tree (mine: 35 files / 284 tests).
- **The merge's rerun plan** (TESTING.md "Rerun by impact", RELEASE.md's audit rule; the plan table is in `release-deployment-report.md`): the base brought 24 commits, all autobyteus-623's (test and launcher data isolation; 211 non-ticket files; three server source files; the server test setup; the SDV probe's own server start), no file in common with the ticket's nine. Delivery ran the cheap gates (both typechecks at baseline), the ticket's own tests the base reaches (unit, feed e2e, SDV-06), and the web specs; everything else stands with API/E2E's results.
- Not tested here: the desktop app's own window (the change is in the server's Task view and the web is unchanged); a built-server restart case for an Org top (it holds by the unit's stored `containedIn`, read from its file); real-model runs (the probe uses the scripted AGY runtime); the web's other lookups of an Org member's run (FU-001).

## Residual Risks For The User

- A Task list now waits on one read of a unit run's file the first time its top is asked (then it is kept): a small added latency on the first Task-list read of a root whose top has not been asked yet (the implementer's known risk; nothing in the evidence measured it).
- Reverting the finalization merge restores the old resolver; nothing stored changes.

## Follow-ups

`follow-ups.md`: **FU-001** (the PM's audit: three web lookups that match a run id only against standalone Agent and Team runs; not urgent; open, the Solution Designer's to send), **FU-004** (new, from delivery's docs sync: the `topRun` comment in `models.ts` is stale for the Org case and `projects.md`'s root field list omits `displayName` and `openTarget`; not urgent; open). **FU-002 and FU-003** (urgent whole-suite failures on the base: `message-sender-upgrade`'s gate opens without its variable, `episodic-catalog` EC-06 and once EC-05) are **sent** to the PM at once (2026-12-02); they are not open for delivery. autobyteus-623's delivery touched those two test files only in how they pass the database location, so API/E2E's evidence on them still describes their failing lines.

## Release

- No release: no release was asked for (the requirements' Scope Guardrail lists "any release" as out of scope) and `RELEASE.md` makes none the default. The fix is user-visible, so `release-notes.md` is written for the release that carries it.
