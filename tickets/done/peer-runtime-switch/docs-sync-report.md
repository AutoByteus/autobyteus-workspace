# Docs Sync Report — peer-runtime-switch (autobyteus-18)

## Scope

- Ticket: `peer-runtime-switch` (Project Task `autobyteus-18`): runs a peer node delegated switch their agent runtime like local runs.
- Trigger: API/E2E pass API-REV-001 (direct route, `task_size: Small`, `architectural_risk: Low`; review gates `Not Applicable`).
- Bootstrap base reference: `origin/personal` @ `393eb49593`.
- Integrated base reference used for docs sync: `origin/personal` @ `812221a828` (76 commits), merged into the ticket branch as `d2a6d13485`.
- Post-integration verification reference: `evidence/DEL-post-integration/` (two-node E2E PRS-01/PRS-02, unit folders, both typechecks on `d2a6d13485`).

## Why Docs Were Updated

- Summary: implementation already synced the three module docs that stated the removed peer exclusion (`run_history.md`, `llm_management.md`, `run_events.md`). Delivery added the switch rule to the module that owns peer-started standalone runs and listed the new durable two-node E2E with the other runtime-switch tests.
- Why this should live in long-lived project docs: a reader of `standalone_agent_run_root.md` "Runs started by a peer node" should learn that such a run switches from Settings and that `delegatedFrom` survives the switch; the gated E2E is the regression guard for that path and must be discoverable next to the other switch suites.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result (`Updated`/`No change`/`Needs follow-up`) | Notes |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/run_history.md` | Owns `canSwitchRuntime` and the Settings Save rules | No change (updated by implementation) | "Stopped Run Model Configuration" states the rule without the peer clause, CM-10 |
| `autobyteus-server-ts/docs/modules/llm_management.md` | Owns hand-over capability `available`/`unavailable`/`no_session` | No change (updated by implementation) | `unavailable` now names application/system-owned runs only |
| `autobyteus-server-ts/docs/modules/run_events.md` | Owns the automatic switch and the switch tests list | Updated | Implementation fixed the CM-10 paragraph; delivery added the new E2E to "Tests" |
| `autobyteus-server-ts/docs/modules/standalone_agent_run_root.md` | Owns peer-started standalone runs | Updated | Added the Settings switch and `delegatedFrom` continuity |
| `autobyteus-server-ts/docs/modules/remote_collaboration.md` | Peer message by run ID, back-links | No change | Wire and inbound path unchanged (QR-001) |
| `autobyteus-server-ts/docs/design/collaboration_model.md` | CM-10 (hosting node owns runtime) | No change | The change implements CM-10; nothing contradicts it |
| `autobyteus-server-ts/docs/modules/agent_team_execution.md` | Peer-started Team member switch (REQ-004) | No change | Team Save never had a peer check (ASM-001 validated) |
| `DESIGN.md` | Project design rules | No change | No new principle; the change removes a special case |
| `TESTING.md` | Gated E2E and scripted AGY CLI | No change | The new suite uses the documented `RUN_AGY_FAILURE_E2E` gate and AGY fixture; no command changed |
| `RELEASE.md` | Finalization rules | No change | See the release/deployment report for the one environment note (gitleaks fetched, branch name) |
| Server/web grep for the old refusal text and "peer-started … cannot switch" | Stale statements | No change | None remain outside `tickets/` |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/standalone_agent_run_root.md` | Behavior | "Runs started by a peer node": once stopped, the run changes runtime and model from Settings like any started run; the next message (this node's user or the delegator by run ID) makes the switch; `delegatedFrom` is kept; link to Run History | REQ-001 … REQ-003 |
| `autobyteus-server-ts/docs/modules/run_events.md` | Tests | Added `tests/e2e/remote-collaboration/peer-runtime-switch-two-server.e2e.test.ts` (PRS-01, PRS-02, gate) | Durable regression coverage of the path |
| `autobyteus-server-ts/docs/modules/run_history.md`, `llm_management.md`, `run_events.md` (implementation, commit `1b82e85896`) | Behavior | Peer exclusion removed from the rule statements | Verified against final code |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Who may switch from Settings | Any started standalone Agent run not owned by an application or system feature, whoever delegated it (CM-10) | requirements REQ-001, REQ-005; design-spec | `run_history.md`, `standalone_agent_run_root.md` |
| Hand-over capability of a peer run | `available` like a local started run | REQ-001, AC-002 | `llm_management.md` |
| Peer-started run after a switch | The delegator's message by run ID makes the pending switch; replies still reach it; `delegatedFrom` unchanged | AC-003, AC-004 | `standalone_agent_run_root.md` |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| `!isPeerStarted(metadata)` clause in `canSwitchRuntime` | Removed (no replacement) | `run_history.md` "Stopped Run Model Configuration" |
| Refusal "Only a started standalone Agent run that no peer node started can." | "Only a started Agent run that no application or system feature owns can." (DEC-002) | Code; release notes |

## No-Impact Decision (Use Only If Truly No Docs Changes Are Needed)

- Docs impact: not applicable (docs updated).

## Delivery Continuation

- Result: `Pass`
- Next delivery action: handoff summary, release/deployment report, finalization on `personal`.
- Notes: none.
