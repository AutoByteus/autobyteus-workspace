# Docs Sync Report — autobyteus-696 (org-task-root-696)

## Scope

- Ticket: `org-task-root-696` (Project Task `autobyteus-696`, requested by `/project_task_manager` for autobyteus-688's urgent FU-003): a Task that an Org (or one of its units) delegated could not be opened from its card, in the Workspace page's Projects panel or on the Projects page, because the Task root's `topRun` named the unit run, which no run list shows on its own, instead of the Org run.
- Trigger: API/E2E's handoff, `API-REV-001` `Pass` (95 %), direct route (`task_size` Small, `architectural_risk` Low; the architecture-review, source-review and test-code-review documents are `N/A — not applicable`). Implementation `IR-001` (`e17fe407b7`); API/E2E's report `ac1ba2ef13`; the Solution Designer's follow-up commit `16b0cf472f` (documents only).
- Bootstrap base reference: `origin/personal` `b624aea78f` (my autobyteus-698 record).
- Integrated base reference used for docs sync: `origin/personal` `81e5c8139f` (autobyteus-623's delivery and its records), merged into the delivery branch as `1b1d6aed5e`.
- Post-integration verification reference: `evidence/delivery/` (`DEL-J01` to `DEL-J06`) and the rerun plan in `release-deployment-report.md`.

## Why Docs Were Updated

- Summary: the fix changes what the Task root's `topRun` is for a worker an Org's unit delegated: the Org run, not the unit run. No long-lived doc said what `topRun` is. The server's "Task roots" section listed the root's fields without it, and the web doc said a root opens when "its hosting run is listed in the left panel's run history" without saying what the hosting run is for an Org's unit. A reader debugging "the card does not open" had no way to find this rule.
- Why this should live in long-lived project docs: the rule is the contract between the server's Task view and the web's run list (SR-080 with CM-3), and it is the one this ticket's regression broke.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result (`Updated`/`No change`/`Needs follow-up`) | Notes |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/projects.md` ("Task roots") | Describes the Task root's fields | `Updated` | Added a paragraph on `topRun`: the run whose view lists the worker's row; the top of its delegation tree (`DelegationIndex.topOf`), replaced by the Org run when that top is an Org's unit run (agent unit or Team unit; CM-3; `listedTopRunOf` in `src/agent-collaboration/delegation/listed-top-run.ts`); the Org read from the unit run's own file (`containedInOf`, read once and kept, so the value holds after a restart); computed on each read, never stored; the change feed carries the same value. Checked against `listed-top-run.ts`, `org-container-directory.ts` (`containedInOf` caches the unit file's `containedIn`), the composition's `topRun` resolver and `project-change-messages.ts:75` (`topRun` is carried in the feed) |
| `autobyteus-web/docs/projects.md` ("Task root line") | Says when a root is openable | `Updated` | Added three lines after the host list: the hosting run is the root's `topRun` from the server; for a worker an Org's unit delegated it is the Org run, because the Org's view lists its units' rows (autobyteus-696). The existing bullet "Agent Org run host: the existing Org inspect action for that execution" is what the fix lets this case reach |
| `autobyteus-server-ts/docs/design/collaboration_model.md` (CM-3) | The rule the fix applies | `No change` | CM-3 already says the view, rows and history compose the units into today's Org; the fix makes the Task side agree with it |
| `autobyteus-server-ts/docs/modules/agent_orgs.md` | Org runs and units | `No change` | Does not describe the Task card |
| `TESTING.md`, `RELEASE.md`, `DESIGN.md`, `AGENTS.md` (project rule files) | The skill's list of project documents | `No change` | The ticket changes none (`git diff --name-only origin/personal HEAD -- . ':!tickets'` lists no rule file) and delivery changed none |
| `docs/design-cases.md` | Delivery checks it for a design miss found during the round | `No change` | None for delivery to add |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/projects.md` | Added a paragraph | `topRun` and the Org case (+10 lines) | the ticket's changed rule had no doc |
| `autobyteus-web/docs/projects.md` | Added three lines | what the hosting run is for an Org's unit (+4 lines with a blank) | the same |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Where a delegated run's row is listed | The Task card opens a worker at its `topRun`. Under CM-3 an Org's unit is a run of its own and the delegating run of what it delegates, so `DelegationIndex.topOf` stops at the unit, which no run list shows on its own. The listed top is therefore the unit's Org run. Before autobyteus-29 (`dc9df13941`) the delegating run was the Org run itself | `investigation-notes.md`, `solution-revision-record.md` (SR-001), `evidence/implementation/IMP-03-sdv06/` | `autobyteus-server-ts/docs/modules/projects.md`, `autobyteus-web/docs/projects.md` |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| The composition's `topRun` resolver `tree.topOf(...)` alone | `listedTopRunOf(tree, containers)` (async), awaited through `buildTaskRootView`, `ProjectTaskViews` and the Task service's two Temp-task reads | `projects.md` ("Task roots") |

## Follow-ups from docs sync

- **FU-004** (not urgent, `follow-ups.md`): the doc comment on `TaskRootView.topRun` in `models.ts` is stale for the Org case, and `projects.md`'s root field list omits `displayName` and `openTarget`. Delivery edits no product source after validation, and the field list drifted before this ticket, so both are recorded, not fixed.
- FU-001 (the PM's audit of other Org-member lookups; not urgent, with the Solution Designer) and FU-002, FU-003 (urgent whole-suite failures on the base, already sent to the PM at once) are the ticket's other rows; FU-002 and FU-003 are **sent**, not open for delivery.

## Delivery Continuation

- Result: `Pass`
- Next delivery action: the handoff summary, the release/deployment report and the delivery revision record, then finalization.
- Notes: the fix is user-visible, so delivery wrote `release-notes.md` (no release was asked for; the notes are for the release that carries it).
