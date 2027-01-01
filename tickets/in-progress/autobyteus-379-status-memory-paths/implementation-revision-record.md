# Implementation Revision Record: autobyteus-379

The code and `implementation-handoff.md` are the authority. This record holds the baseline and later deltas.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | N/A | N/A | `Initial Baseline` | `SR-001` | Implemented; ready for direct API/E2E |

## Revision Entries

### IR-001 — memory paths in `get_agent_status`

- Triggering role, report path, and round: `N/A` (initial handoff)
- Triggering finding IDs: `N/A`
- Classification: `Initial Baseline`
- Prior authoritative result: `N/A`
- Current authoritative result: implemented as `SR-001` describes; ready for direct API/E2E (`Small` + `Low`)
- Related solution revision IDs: `SR-001`
- Related architecture-review revision IDs: `N/A`
- Related code-review revision IDs: `N/A`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Why this baseline is recorded: first implementation handoff of the ticket.
- Approved behavior or requirement IDs affected: REQ-001 to REQ-005; UC-001 to UC-004 and UC-006; UC-005 preserved.
- Implementation delta: each single agent and each Team member in a `get_agent_status` answer holds
  `episodic_catalog`, `semantic_memory_folder` and `work_journal_folder` when that place is there; the tool's
  description ends with the fixed added text.
- Changed files or areas (under `autobyteus-server-ts/`): `delegated-agent-status.ts`,
  `agent-memory-location-service.ts` (`listTeamMemberLocations`, `memoryPathsOf`), `agent-memory-location.ts`
  (`AgentMemoryPaths`; the unread `AgentMemoryLocation` union removed), `agent-status-contract.ts`, three module
  documents, two unit test files and the built-server suite (renamed `delegated-agent-status-built-server`).
- Local validation and result: Checks Run in `implementation-handoff.md`; IMP-05 to IMP-18 ran on the final runtime
  code.
- Next recipient or routing: the recipient `get_handoff_rules` returns for the direct route.
- Remaining limitations or risks: no live runtime, Windows, Linux or built-server application run; a failed turn on
  an external runtime leaves no Work Journal, so the field is left out then (pre-existing, FU-001).
