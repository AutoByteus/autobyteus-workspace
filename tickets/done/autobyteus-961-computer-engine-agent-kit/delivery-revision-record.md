# Delivery Revision Record: autobyteus-961

## Revision Index

| Revision ID | Entry Point / Trigger | Prior Result | Current Result | Affected Canonical Artifacts |
| --- | --- | --- | --- | --- |
| DR-001 | Code Reviewer's handoff after CRR-002 | N/A | Blocked: six conflicts with `personal` `611f31392b` | `release-deployment-report.md`, `evidence/DEL-commit-id-map.txt` |
| DR-002 | Code Reviewer's handoff of the merged state (CRR-003, API-REV-002, CRR-004) | Blocked | Evidence sufficient; finalizing | `docs-sync-report.md`, `handoff-summary.md`, `release-deployment-report.md`, `release-notes.md` |

## Revision Entries

### DR-001 — Evidence sufficient, blocked at the base merge

- Delivery round and trigger: 1; `api-e2e-test-review-report.md` (`Not Applicable`), source review CRR-001/002
- Prior authoritative result: `N/A`
- Current authoritative result: `Blocked`, routed to `/implementation_engineer`
- Docs sync report / Handoff summary: not written yet
- Release/publication/deployment report: `release-deployment-report.md`
- Integration: extensions `27a54b9` and agents `211cbe3` hold their current `main`; the server branch is not merged
- Verification: evidence sufficient for the validated trees; Linux accepted unverified (DEC-010)
- Terminal return to the Solution Designer: `Blocked`
- Next recipient/action: implementation merges and reruns the plan; delivery then syncs docs and releases
- Held for delivery's next round:
  - CR-001: add the `run` argument in `autobyteus-server-ts/docs/modules/agent_execution.md` and `skills.md` (five lines).
  - `release-notes.md` (AC-013): under "What you need to do", one node item first (a node on another computer or in
    Docker: update it together with the desktop app; a newer app cannot load Agent Teams from an older node, from
    autobyteus-965, read from the code and not run; an older app cannot switch accounts on an updated node, from
    autobyteus-959), then: update the Computer Engine in Settings → Extensions, then tick it on the agents that use
    computers. Take the other entries of `tickets/done/autobyteus-965-team-tools/release-notes.md` and
    `tickets/done/switch-continues-agents-959/release-notes.md` into the beta's notes too.
  - autobyteus-965 FU-001 (Solution Designer, 2026-12-26): in autobyteus-agents `docs/agent-package-authoring.md`,
    the `team-config.json` row names the optional `toolNames` (tools every member gets on top of its own). On our
    agents branch, published after the beta. List it in the receipt.
  - After the beta: send `linux-check-request.md` to the Task Manager with version and tag (DEC-010).
  - FU-961-01 stays open.

### DR-002 — Merged state accepted, finalizing

- Delivery round and trigger: 2; the Code Reviewer's handoff after CRR-003, API-REV-002, CRR-004. DR-001's blocker is resolved (IR-002).
- Prior authoritative result: DR-001, `Blocked`
- Current authoritative result: evidence sufficient on the merged state; docs synced (CR-001); release notes written (AC-013); finalizing
- Docs sync report: `docs-sync-report.md`
- Handoff summary: `handoff-summary.md`
- Release/publication/deployment report: `release-deployment-report.md`
- Terminal return to the Solution Designer: `Not yet eligible`
- Next recipient/action: delivery merges, runs the pre-tag checks and releases
- Remaining blockers, rollback concerns, or untested scope: none blocking; untested scope as in `handoff-summary.md`
