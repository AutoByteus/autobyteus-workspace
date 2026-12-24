# Implementation Revision Record

The current code and `implementation-handoff.md` are the authority.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | architecture reviewer, `design-review-report.md`, round 2 (pass) | N/A (AR-007 done in passing) | `Initial Baseline` | `SR-001` to `SR-003`, `ARCH-REV-001`, `ARCH-REV-002` | Implemented; checks pass |

## Revision Entries

### IR-001 — Pair over the network of the row you click

- Triggering role, report path, and round: architecture reviewer, `design-review-report.md`, round 2.
- Triggering finding IDs: N/A
- Classification: `Initial Baseline`
- Prior authoritative result: `N/A`
- Current authoritative result: implemented as designed (commit `fb94197a58`); `task_size=Medium`, `architectural_risk=High`, both confirmed.
- Related solution revision IDs: `SR-001`, `SR-002`, `SR-003`
- Related architecture-review revision IDs: `ARCH-REV-001`, `ARCH-REV-002`
- Related code-review revision IDs: `N/A`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Why this baseline or implementation revision is recorded: initial implementation handoff.
- Approved behavior or requirement IDs affected: REQ-001 to REQ-011; AC-001 to AC-014; UC-001 to UC-008 (UC-009 to UC-011 preserved).
- Implementation delta: two Found queries; announced local addresses; access code `otherAddresses`; `localNetworkOf` and its owner route; offered-address order; web rows, look, pair and add paths; docs. AR-007 done (the cleared field), and the "code read" line now shows only for an address the code names.
- Changed files or areas: see the handoff's Key Files.
- Local validation and result: handoff Checks Run, all pass.
- Next recipient or routing: code review (High risk).
- Remaining limitations or risks: handoff Known Risks (older nodes are not in the local list until updated; no two-computer, Windows, WSL or packaged run).
