# Docs Sync Report: autobyteus-69

## Scope

- Ticket: `application-run-offline-in-workspace-69` (autobyteus-69)
- Trigger: API/E2E pass, round 1 (`API-REV-001`), direct low-risk route (`task_size=Small`, `architectural_risk=Low`); no independent review was selected (`N/A — not applicable`)
- Bootstrap base reference: `origin/personal` `6a569d8bd7`
- Integrated base reference used for docs sync: `origin/personal` `5e77d09f71`, merged into the ticket branch as `3c80635002`
- Post-integration verification reference: the rerun plan in `release-deployment-report.md`

## Why Docs Were Updated

- Summary: the run list's refresh now acts only on the runs and Teams it holds; an open run it does not hold keeps its status and stream. The ticket's two web docs and design case 70 describe this. Delivery corrected one sentence: it said that standalone runs **and Teams** drop out beyond the newest runs. The server limits only agent runs (six per agent and folder, `AgentRunHistoryService.listRunHistory`); `listTeamRunHistory` has no limit.
- Why this should live in long-lived project docs: the next change to what the list holds, or to the refresh, must know that a missing row says nothing about a run.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `autobyteus-web/docs/agent_execution_architecture.md` | owns the refresh rule | `Updated` | ticket's paragraph, corrected in delivery (above) |
| `autobyteus-web/docs/applications.md` | "Runs An Application Started" promises the real status | `Updated` | ticket's sentence; the incoming autobyteus-72 text in the same file merged cleanly and is about another section |
| `docs/design-cases.md` | design case of this fault | `Updated` | Case 70. The unmerged branch `codex/extension-tools-and-skills` also uses "Case 70"; whichever merges second renumbers |
| `autobyteus-web/docs/projects.md`, `autobyteus-server-ts/docs/modules/run_history.md` | state which runs a list holds | `No change` | already say "6 newest" for agent runs; server behavior unchanged |
| `DESIGN.md` | architecture and conventions | `No change` | no new convention beyond design case 70 |
| `TESTING.md`, `TEST-CATALOG.md` | new browser probe | `No change` | probes are listed generically as `test:e2e:<name>`; the probe sits in the `run-history` group's folder, `check:test-catalog` passes |
| `RELEASE.md` | finalization and beta release | `No change` | used as written |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-web/docs/agent_execution_architecture.md` | New paragraph, one correction | The list speaks only about rows it holds; what it leaves out; the Team-run limit claim removed | Matches the integrated code |
| `autobyteus-web/docs/applications.md` | One sentence | True status also while the list does not hold the run | Same |
| `docs/design-cases.md` | New case 70 | Missing from a list read as stopped | Written by the Solution Designer |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Run list and open runs | An open run's own stream tells its state; the list decides only about rows it holds | `design-spec.md` | `autobyteus-web/docs/agent_execution_architecture.md` |
| Behavior by absence | A new filter or limit on a list needs every reader of "not in the list" checked | `design-spec.md` | `docs/design-cases.md`, case 70 |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| "Not listed as active means stopped" | The list decides only about the rows it holds | `agent_execution_architecture.md` |
| Private `listActiveAgentRuns` / `listActiveTeamRuns` and the `temp-` check | `flattenWorkspaceAgentRuns` / `flattenWorkspaceTeamRuns`; a draft is never listed | Code; no doc named them |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: verification from evidence, finalization, beta release
- Notes: none
