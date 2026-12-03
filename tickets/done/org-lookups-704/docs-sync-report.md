# Docs Sync Report — autobyteus-704 (org-lookups-704)

## Scope

- Ticket: `org-lookups-704` (Project Task `autobyteus-704`, requested by `/project_task_manager`): the three lookups autobyteus-696's FU-001 left to check for an Org's members and workers (L-1 the Projects view after an Org stops or is removed, L-2 a stray top-level run row, L-3 "Show Task in Projects" from an Org-delegated worker) and FU-004's two doc spots (the `topRun` comment and `projects.md`'s root fields).
- Trigger: API/E2E's handoff, `API-REV-001` `Pass` (95 %), direct route (`task_size` Medium, `architectural_risk` Low; the architecture-review, source-review and test-code-review documents are `N/A — not applicable`). Implementation `IR-001` (`b30d982f43`); design `12ee8f0e34` (SR-001); API/E2E's report `4509b5c3ad`.
- Bootstrap base reference: `origin/personal` `8b912c1ee4` (autobyteus-707's record).
- Integrated base reference used for docs sync: `origin/personal` `8b912c1ee4`; nothing newer had arrived, and the branch contains it.
- Post-integration verification reference: none needed (no base commit came in); delivery's audit is `evidence/delivery/DEL-M01-audit.txt`.

## Why Docs Were Updated

- Summary: the ticket makes an Org's delegated workers show their Task and locate it, which `autobyteus-web/docs/projects.md` said was out of scope ("Agent Org rows are unchanged (not in scope)"). The same paragraph said Task summaries exist only where the Projects tab does, which the code contradicts (summaries show on the phone too; only locating needs Projects). The ticket's own doc work (REQ-004) fixed the server doc and a comment; delivery fixed the web doc.
- Why this should live in long-lived project docs: the section "Task summaries in the Workspaces tree" is where a reader learns which trees show a Task line and what clicking it does.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result (`Updated`/`No change`/`Needs follow-up`) | Notes |
| --- | --- | --- | --- |
| `autobyteus-web/docs/projects.md` ("Task summaries in the Workspaces tree") | Describes which trees show the Task line and what it does | `Updated` by delivery | Three statements: (1) the trees listed now include Agent Org runs (`AgentOrgRunMemberTree`, autobyteus-704), and "Agent Org rows are unchanged (not in scope)" is replaced by "An Org's own units keep one line too" (the Org's agent and Team units are not delegated rows: the template gives only its delegated rows a Task, and `taskWorkerRefOf` answers a worker only for a task Agent or task Team row); (2) "Summaries exist only where the Projects tab does" now says they show wherever these trees do, the phone included (autobyteus-277 DEC-010), and only locating a Task needs Projects (`useTaskWorkerTasks.ts` header and `canLocate`, its spec's DEC-010 comment); (3) the "Pages without a right panel" bullet gains the Org host (the row's own inspect, `onInspectAgentOrgExecution`, which `openDelegated` calls) |
| `autobyteus-server-ts/docs/modules/projects.md` ("Task roots") | The ticket's own edit (REQ-004) | `No change` by delivery (the ticket's own edit, kept) | Now lists `displayName` and `openTarget {runKind, runId, agentRunId, nodeId?}`; checked against the GraphQL `TaskRoot` and `TaskRootOpenTarget` (`api/graphql/types/project-tasks.ts`): `displayName` and `openTarget` nullable, the four open-target fields as named |
| `autobyteus-server-ts/src/projects/domain/models.ts` (the `topRun` comment) | The ticket's own edit (REQ-004; a comment, in a product file) | `No change` by delivery (kept) | Names the Org case (`listedTopRunOf`) and drops the "null when the tree is not known" clause; `buildTaskRootView` always sets `topRun`, so no producer returns null |
| `autobyteus-web/docs/agent_orgs.md`, `agent_execution_architecture.md` | They name `AgentOrgRunMemberTree` | `No change` | They describe the row's leaving tag and the tree's place among the hosts, not its Task lines |
| `TESTING.md`, `RELEASE.md`, `DESIGN.md`, `AGENTS.md` (project rule files) | The skill's list of project documents | `No change` | The ticket changes none (`git diff --name-only origin/personal HEAD -- . ':!tickets'` lists none); delivery changed none |
| `docs/design-cases.md` | Delivery checks it for a design miss found during the round | `No change` | None for delivery to add |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-web/docs/projects.md` | Three statements corrected (+10 −6 lines) | the trees that show a Task line, where summaries show, the Org host of a locate | the ticket's behavior contradicted them |
| (the ticket's own edits, kept) `autobyteus-server-ts/docs/modules/projects.md`, `models.ts` | The root's fields; a comment | as above | REQ-004 |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Which trees show a Task line | Agent runs, Team runs and Agent Org runs show a delegated Task worker's current Task under its name, through the one composable `useTaskWorkerTasks`; an Org's own units and Team members keep one line; the phone shows the line but cannot locate | `implementation-handoff.md` (L-3), `evidence/implementation/IMP-05-sdv08-head/` | `autobyteus-web/docs/projects.md` |
| An Org is never listed under a Project | No Org run input has ever had a `projectId`; a Project's run list lists Agent and Team runs only (the founder's product question, FU-001) | `follow-ups.md` FU-001, SDV-08 L-1 | not a doc change (a recorded fact and a question) |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| "Agent Org rows are unchanged (not in scope)" in the web doc | Org rows show the Task line and locate it | `autobyteus-web/docs/projects.md` |
| The `topRun` comment's "null when the tree is not known" | The Org case | `models.ts`, `projects.md` |

## Follow-ups from docs sync

- **FU-002** (not urgent, `follow-ups.md`): the comment on the GraphQL `TaskRoot.topRun` field (`project-tasks.ts`) still says "the top of its tree; null when not known", the same two statements REQ-004 fixed in `models.ts` and `projects.md`; the ticket's requirement named only those two spots, so this third one is recorded, not fixed (a product-source comment; and a change of the field's nullability would be a schema change).
- **FU-001** (not urgent): an Org was never startable under a Project; the founder's product question, raised by the implementation.

## Delivery Continuation

- Result: `Pass`
- Next delivery action: the handoff summary, the release/deployment report and the delivery revision record, then finalization.
- Notes: the change is user-visible (an Org's workers show and locate their Task), so delivery wrote `release-notes.md`; no release was asked for.
