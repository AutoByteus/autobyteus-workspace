# Implementation Revision Record

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | architecture reviewer, `design-review-report.md`, round 4 (pass) | `N/A` | Initial Baseline | SR-006, ARCH-REV-004 | Implemented; ready for code review |

## Revision Entries

### IR-001 — Opening an application asks no agent runtime

- Triggering role, report path, and round: architecture reviewer, `tickets/in-progress/application-open-runtime-status-68/design-review-report.md`, ARCH-REV-004
- Triggering finding IDs: `N/A` (AR-011, Low: nothing to build)
- Classification: Initial Baseline; task size Medium, architectural risk High
- Prior authoritative result: `N/A`
- Current authoritative result: implemented as designed; `implementation-handoff.md`
- Related solution revision IDs: `SR-006`
- Related architecture-review revision IDs: `ARCH-REV-004`
- Related code-review / API/E2E / delivery revision IDs: `N/A`
- Why recorded: baseline of the first implementation handoff
- Approved behavior or requirement IDs affected: REQ-001 to REQ-008
- Implementation delta: the launch view reads the disk only; the standalone host's start asks the runtime check; `cause`, `missing`, the sign-in fix, "Check again" and the runtime notice lines are removed; Codex not installed reads as one sentence and an ended `codex` no longer ends the server.
- Changed files or areas: `autobyteus-server-ts/src/application-platform/`, `…/runtime-management/codex/client/`, `autobyteus-application-sdk-contracts/src/`, the web applications area, their tests, five documents and `TEST-CATALOG.md`. Commits `eca3f6b7fe`, `1c83ab3471`, `e1d5853cd0`.
- Local validation and result: IMP-01 to IMP-19 in the handoff's Checks Run; all pass except IMP-01, which is the expected failure on the base client.
- Next recipient or routing: by `get_handoff_rules` (Medium / High)
- Remaining limitations or risks: AC-001, AC-002, AC-003 (the answer after signing in), AC-005, AC-006's server test, AC-009 and AC-011 are not proven here.
