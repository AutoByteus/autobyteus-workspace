# API/E2E Coverage Investigation — windows-launcher-ports-680

## Investigation Meta

- Requirements Doc: `tickets/in-progress/windows-launcher-ports-680/requirements-doc.md` (SR-001; holds the design and acceptance)
- Investigation Notes / Design Spec / Solution Revision Record: within `requirements-doc.md` (Small/Low ticket)
- Design Review Report / Architecture Review Revision Record: `N/A — not applicable` (direct route, Small/Low)
- Implementation Handoff: `tickets/in-progress/windows-launcher-ports-680/implementation-handoff.md` (IR-001)
- Implementation Revision Record: `tickets/in-progress/windows-launcher-ports-680/implementation-revision-record.md`
- Code Review Report / Revision Record: `N/A — not applicable`
- API/E2E Revision Record: `tickets/in-progress/windows-launcher-ports-680/api-e2e-revision-record.md`
- Current API/E2E Revision ID: `API-REV-001`
- Current Investigation Round: 1
- Trigger: implementation handoff IR-001
- Prior Investigation Reviewed: None
- Latest Authoritative Investigation: this file

## Current Requirement And Design Basis

`Get-UsedPorts` returns its set (`return ,$ports`), so the PowerShell launcher's `new-container` works on Windows with no, one or several used ports (REQ-001). It is byte-identical to the reviewed `17cb3dc5b8` on the 661 branch. A Windows runner proves it: the run fails without the fix and passes with it (REQ-002). The other launcher functions are audited (REQ-003). No 661 change, release or tag (REQ-004). The bug's origin and first release are named (REQ-005).

## Supported Scenarios And Real Usage

- A Windows owner runs `autobyteus-docker.ps1 new-container` with 0, 1 or more nodes already in the launcher state, in Windows PowerShell 5.1 or pwsh 7.
- The real boundary is PowerShell's pipeline on Windows. This Mac has no PowerShell, so the direct proof is the `windows-latest` runner, with both shells against a fake `docker`. Real Docker is excluded by the Task.

## Changed Behavior Summary

| Boundary | Change Type | Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| `DockerRuntime.ps1` `Get-UsedPorts` return | Changed (one line + comment) | IMP-01, IMP-03 | verify cherry-pick identity; verify the Windows runs and that they test exactly this change |
| other launcher functions | Unchanged (audit) | handoff audit table | independent audit |

## Project Execution Discovery

- Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/windows-launcher-ports-680`, branch `codex/windows-launcher-ports-680`, base `origin/personal` `a6fbab07eb`, HEAD `6c1ca63ebd`.
- `TESTING.md`: a check that cannot run here asks for an evidence decision. Here it ran: the proof is on GitHub's Windows runner and readable through `gh`. Changed build inputs: none (the launcher is a served script, not built).
- Secrets: none.

## Existing Durable Coverage Inventory

| Path / Test | Validity Decision | Evidence | Action |
| --- | --- | --- | --- |
| bash launcher tests | Not affected (bash launcher unchanged) | diff: one `.ps1` file | none |
| 661's Windows workflow (on the 661 branch only) | Not on `personal` yet | requirements FU-001 | follow-up, 661 team |
| proof workflow + smoke + fake on `codex/autobyteus-680-windows-proof` | Throwaway proof (kept in `evidence/proof-sources/`) | IMP-02, IMP-03 | verify the runs (API-01) |

## Planned Cases

| Case ID | Criteria | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- |
| API-01a | REQ-001 | Check | `git patch-id --stable` of `8db27ed23a` and `17cb3dc5b8`; branch diff vs base | the cherry-pick must match the reviewed 661 commit exactly |
| API-01b | REQ-002 | Verify external run | `gh run view` of 46386969822 and 46387422751 (jobs, conclusions, log lines) | read the result from GitHub, not only from the handoff |
| API-01c | REQ-002 | Check | DockerRuntime.ps1 blob in each proof head vs base and HEAD; `compare` file lists | a pass/fail pair proves the fix only if the two heads differ by exactly the fix |
| API-01d | REQ-003 | Review | grep every `.Contains/.Add/.Remove/...` call and every pipeline-returned collection's call site in the launcher `.ps1` | independent audit of the handoff's table |
| API-01e | REQ-005 | Check | `git show 517a0bce53`, `git tag --contains`, `v1.3.2` tree | confirm origin and first release |
| API-02 | REQ-004 | Check | 661 branch head unchanged; no new tag | — |

- Test progress log needed: `No` (one short round)

## Durable Coverage To Add / Update / Remove

None. The permanent Windows check belongs to 661's workflow (FU-001).

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Follow-Up |
| --- | --- | --- | --- | --- |
| real Docker on Windows | excluded by the Task; the fake covers every docker call the command makes ("every docker call went to the fake") | Low | No | — |
| a later regression on `personal` | no Windows workflow on `personal` until 661 merges | Low | No | FU-001 |

## Ambiguities Or Reroute Triggers

None.

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `No`
- Reroute Required: `No`
