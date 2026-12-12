# Handoff: Architecture Design Complete (SR-015, answers to CRR-007)

- Package: `turn-failure-error-and-continue`, Project Task `autobyteus-83`. `task_size` Large, `architectural_risk` High. Route: `/architecture_reviewer`; then implementation, the code reviewer's targeted review (the switch traced into `plan()` and the commit per root kind, no double of the root's switch), and the API/E2E rerun of TFC-04h, TFC-04k, MSP-83-2 and MSP-83-3, plus Model Routing on an Org agent unit.
- Worktree: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue`, branch `codex/turn-failure-error-and-continue`. Code review documents at `d3fdd59586`.
- Reviewed basis: ARCH-REV-012 Pass on SR-014. CRR-007 (failure-origin of API-REV-002): CR-010 (High, Design Impact), CR-011 (High, Local Fix, web), and the Org row question API/E2E raised.
- Where: design-spec.md, section "SR-015 revision"; requirements-doc.md DEC-021; solution-revision-record.md SR-015.

## Summary

- **CR-010:** `AgentRunHistoryCatalogService.standingOf` is the one answer to "exists, not archived". A contained unit gets its Org's catalog row. `plan()` and the commit use it. The Settings updater keeps its own plan check (unchanged). This turns on Model Routing for Org agent units, which is 646 DEC-003's scope (decided within the direction).
- **The recurring cause:** a table of every source on the Continue, Switch and Status paths, with each one's contained-unit answer, read in source. The switch's catalog was the last top-level-only source.
- **CR-011:** the phone holds each listed top-level entry's run, as the desktop does.
- **DEC-021 (B):** the Org row shows Error by the Team rule over its feed `RunState` (`displayedTeamStatus(status, lastTurnFailed)`), desktop and phone. No server change. The user handed this decision to the Solution Designer on 2026-12-11.
