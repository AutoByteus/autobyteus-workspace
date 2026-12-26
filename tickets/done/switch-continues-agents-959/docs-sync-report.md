# Docs Sync Report: autobyteus-959

## Scope

- Ticket: autobyteus-959, after an account switch or a new sign-in, agents that were working or had stopped at the usage limit continue by themselves
- Trigger: `code_reviewer` handoff after the test-code review (CRR-004, Pass)
- Task size / architectural risk / route: Medium / High / independent reviews
- Bootstrap base reference: `e1f0d68ee4` (merge base of the ticket branch)
- Integrated base reference used for docs sync: `origin/personal` at `402992cdf6`, merged as `bd830ed263`
- Post-integration verification reference: `release-deployment-report.md`, rerun plan

## Why Docs Were Updated

- Summary: the ticket changes what happens to agents at a change of account. The implementation updated the module documents and `GLOSSARY.md` with the code; delivery checked them on the merged state and corrected two short summaries.
- Why this should live in long-lived project docs: which runs are continued, which are left alone and what a person's Stop means at an account change are product rules that later tickets have to keep.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `GLOSSARY.md` | New term and changed wording; changed on both sides | Updated | Merged cleanly; read once. One sentence corrected by delivery |
| `autobyteus-web/docs/settings.md` | Switch behaviour; changed on both sides | Updated | Merged cleanly; read once. One sentence made precise by delivery |
| `autobyteus-server-ts/docs/modules/restart_resume.md` | Owns "After an account change" | No change | Matches the code, including who records a person's Stop. Design step 7 differs on one point (an Org's Team is noted by the Org's Stop); the document describes the code |
| `autobyteus-server-ts/docs/modules/agent_runtimes.md` | Runtime accounts | No change | Updated by implementation |
| `autobyteus-server-ts/docs/modules/agent_memory.md` | New `stopped_turn_failure.json` | No change | Updated by implementation |
| `autobyteus-server-ts/docs/modules/run_events.md` | Failure claims and continue senders | No change | Updated by implementation |
| `autobyteus-server-ts/docs/modules/run_history.md` | Hand-over in front of the notice | No change | Updated by implementation |
| `autobyteus-web/docs/remote_access.md` | Phone account switch | No change | Updated by implementation |
| `docs/design-cases.md` | Case 80 added by this ticket | No change | |
| `DESIGN.md` | Project design rules | No change | No new project-wide rule |
| `TESTING.md` | New test files and commands used | No change | Test catalog check passes on the merged tree |
| `RELEASE.md` | Finalization and release rules | No change | Followed as written |

## Docs Updated

Delivery's own corrections (commit `daae037e37`); the rest came with the implementation.

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `GLOSSARY.md`, "Account change notice" | Correction | It goes to a run that was working (in a turn, or with a background task of its own) or had stopped at the usage limit, never to an application's run | It said the notice is never sent to a run that was idle; a run stopped at the usage limit, or waiting for a background task, gets it (AC-002, AC-006) |
| `autobyteus-web/docs/settings.md`, Switch | Precision | Names what "working" covers; "An idle agent" became "Any other agent" | An agent waiting for a background task looks idle and is continued |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Who is continued after an account change | Working runs and runs stopped at the usage limit, found in the history; a person's Stop holds; applications' runs are left | requirements-doc.md, design-spec.md | `restart_resume.md` |
| "Not loaded" is not "stopped by the user" | Walk such a search right after a restart, for each kind of run | design-review-report.md, code-review-revision-record.md | `docs/design-cases.md`, case 80 |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| `RuntimeAccountRunStopper` | `RuntimeAccountRestart` (stops, then continues) | `agent_runtimes.md`, `restart_resume.md` |
| GraphQL field `workingAgentsStopped` on the switch answer | Removed; the switch answers only `agentsNotStopped` | `agent_runtimes.md`; `release-notes.md` for users with a node on another computer |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: finish the rerun plan, then finalize
- Notes: no follow-up added by docs sync.
