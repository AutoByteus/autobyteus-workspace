# Implementation Revision Record

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture review pass, `design-review-report.md`, round 2 | N/A | `Initial Baseline` | SR-004, ARCH-REV-001, ARCH-REV-002 | Implemented; not run on Windows |

## Revision Entries

### IR-001 — Program in `App`, data beside it

- Triggering role, report path, and round: `architecture_reviewer`, `design-review-report.md`, round 2 (pass)
- Triggering finding IDs: `N/A` (the open Low finding F-003 is corrected in passing)
- Classification: `Initial Baseline`
- Prior authoritative result: `N/A`
- Current authoritative result: implementation complete against SR-004; `Medium` / `High` confirmed
- Related solution revision IDs: `SR-004`
- Related architecture-review revision IDs: `ARCH-REV-001`, `ARCH-REV-002`
- Related code-review, API/E2E and delivery revision IDs: `N/A`
- Why recorded: the initial implementation handoff
- Approved behavior or requirement IDs affected: REQ-001 to REQ-013; UC-001 to UC-007, UC-010, UC-012
- Implementation delta: the installer puts the program into `App` and takes old copies' uninstaller away; the app puts
  the data beside the program, accepts it in any folder, guards it from sharing and names it at first start
- Changed files or areas: see "Key Files Or Areas" in `implementation-handoff.md`
- Local validation and result: IMP-01 to IMP-06, all pass
- Next recipient or routing: code review
- Remaining limitations or risks: no installer behaviour run on Windows; U-1 untested
