# Docs Sync Report — autobyteus-80 (application runs: delete and live status)

## Scope

- Ticket: Project Task `autobyteus-80`, package `application-runs-delete-and-status-80`
- Trigger: delivery round DR-001, after code review CRR-005 (implementation, Pass), API/E2E API-REV-002 (Pass, 94.6%) and test-code review CRR-007 (Pass)
- Bootstrap base reference: `origin/personal` at `dc9113da0e` (merge base of the ticket branch before delivery)
- Integrated base reference used for docs sync: `origin/personal` at `4c02f94631`, merged into the ticket branch as `9fe7feff81`
- Post-integration verification reference: `release-deployment-report.md`, "Initial Delivery Integration Refresh" (evidence `evidence/DEL-01-*.log` … `DEL-08-*.log`)

## Why Docs Were Updated

- Summary: implementation and review already brought the server module docs, `DESIGN.md`, `GLOSSARY.md` and the developer guide up to date (23 docs, listed below as reviewed). Delivery found two places that were still wrong or silent about the final behavior: the web applications doc described an application's run view only as read-only, without the live status and the deletion boundary; and a design case named a file this ticket removed.
- Why this should live in long-lived project docs: the web doc is where a reader of the studio's application screens looks first; without the change it says nothing about where an application run is deleted or why its Agent activity re-reads. The design case is cited as a lesson; it should not send readers to a file that no longer exists.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result (`Updated`/`No change`/`Needs follow-up`) | Notes |
| --- | --- | --- | --- |
| `DESIGN.md` | project design rules; the ticket added the one-run-machinery rule | No change | updated by the ticket (+29 lines); matches the final code (boundary test IMP-03, AC-018) |
| `TESTING.md` | project testing guide | No change | no discrepancy recorded by any stage; the commands the reports used still work |
| `RELEASE.md` | release guide; SDK publication order (DEC-004) | No change | the SDK section's order (AutoByteus release first, then `application-sdk-v*`) is the order DEC-004 follows |
| `GLOSSARY.md` | terms | No change | updated by the ticket (+8 lines) |
| `docs/custom-application-development.md` | developer guide, REQ-009 | No change | the new section "Delete the runs your application started" matches the contract (`agentExecution.delete`), the refusals (API-80-06) and the older-node behavior; the 0.1.3 row of the versions table is added at the SDK release (DEC-004, later round) |
| `autobyteus-server-ts/docs/modules/*.md` (18 files), `docs/design/collaboration_model.md`, `docs/features/artifact_file_serving_design.md` | the run machinery, run history, application orchestration and collaboration exclusion | No change | updated by the ticket; spot-checked `applications.md:356` (refusal text equals `application-run-visibility.ts:53`) |
| `autobyteus-web/docs/applications.md` | the studio's application run view and Agent activity | Updated | see Docs Updated |
| `docs/design-cases.md` | lessons that name source files | Updated | see Docs Updated |
| `README.md` | product overview (changed by the base, autobyteus-757) | No change | nothing about application runs |
| Lead Radar `README.md`, `DESIGN.md`, `TESTING.md`, `RELEASE.md` (branch `autobyteus-80-delete-searches`) | the app's user and developer docs | No change in this round | Delete documented (`README.md:65-67`). Its "AutoByteus v1.5.15-beta.14 or later" (`README.md:18`) must name the beta that carries this ticket: done in the Lead Radar round with `^0.1.3` and version 1.1.0 (DEC-004), when that beta exists |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-web/docs/applications.md` (section "Runs An Application Started") | Behavior added | A paragraph: app runs live on the one run machinery, so the view and the run-list row show the real status live (agent, team, members) and stay read-only; the row offers no delete and the node refuses one with the message naming the app; the application deletes its runs (`context.agentExecution.delete`), and Agent activity loses the row without reopening through the running feed's `agentActivityRevision` in the store's `revisionOf` key | REQ-005…REQ-008, AC-005; source `runningApplicationsStore.ts`, `runningApplications.ts`, `run-history.ts` resolver |
| `docs/design-cases.md` (autobyteus-732 case) | Pointer corrected | `application-execution-scope-kernel-builder.ts` now says it was removed in autobyteus-80 | the file was deleted by this ticket |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Deletion boundary (DEC-001) | the application deletes its runs; the run list refuses and names the app | requirements-doc.md DEC-001, design-spec.md | developer guide (ticket), `autobyteus-server-ts/docs/modules/applications.md` (ticket), `autobyteus-web/docs/applications.md` (delivery) |
| One run machinery (DEC-007, DEC-008) | every run on one manager per kind, each with its starter's rules | design-spec.md, use-case-spines.md | `DESIGN.md`, server module docs (ticket) |
| Agent activity refresh after a delete | `agentActivityRevision` in the running feed | design-spec.md (UNK-002) | `autobyteus-web/docs/applications.md` (delivery) |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| `application-platform/execution/application-execution-scope-kernel-builder.ts` (the application scope's own copy of the run machinery) | the studio's one agent and team run managers, with per-run execution profiles | `DESIGN.md`, `autobyteus-server-ts/docs/modules/application_orchestration.md`, `agent_execution.md` (ticket); `docs/design-cases.md` pointer (delivery) |
| `general-process-run-supervisor(.ts, -input.ts)` | `process-run-supervisor(.ts, -input.ts)` | server module docs (ticket) |
| `application-orchestration/domain/application-execution-producer-projector.ts` | `agent-execution/domain/application-execution-context.ts` | design-spec.md SR-011; server module docs (ticket) |
| `application-platform/execution/application-execution-run-rows.ts` | `run-history/services/application-run-rows.ts` | server module docs (ticket) |

## No-Impact Decision (Use Only If Truly No Docs Changes Are Needed)

- Docs impact: not applicable (docs were updated)
- Rationale: —

## Delivery Continuation

- Result: `Pass`
- Next delivery action: Secret Gate, ticket-branch push with the SDK workflow's `verify` dry run, finalization into `personal`
- Notes: a search for stale statements (`git grep` for the removed file names and for app runs shown offline or undeletable) found only the two places above.
