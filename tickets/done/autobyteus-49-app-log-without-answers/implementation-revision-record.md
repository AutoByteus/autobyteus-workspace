# Implementation Revision Record: autobyteus-49

The current code and [implementation-handoff.md](implementation-handoff.md) are authoritative.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture reviewer, ARCH-REV-002 pass; Solution Designer, SR-004 | `N/A` | `Initial Baseline` | `SR-001` to `SR-004`, `ARCH-REV-001`, `ARCH-REV-002` | Implemented; to API/E2E |

## Revision Entries

### IR-001: application messages get their own pipe

- Triggering role, report path, and round: architecture reviewer, design-review-report.md (ARCH-REV-002, Pass); then
  SR-004 (no migration), which arrived while the ticket was paused for autobyteus-42, before any source change.
- Triggering finding IDs: `N/A`
- Classification: `Initial Baseline`
- Prior authoritative result: `N/A`
- Current authoritative result: implemented and checked; Medium / Low confirmed
- Related solution revision IDs: `SR-001` to `SR-004`
- Related architecture-review revision IDs: `ARCH-REV-001`, `ARCH-REV-002`
- Related code-review revision IDs: `N/A`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Why this baseline is recorded: first implementation handoff.
- Approved behavior or requirement IDs affected: UC-001, 002, 004, 005; REQ-001, 002, 004, 005; AC-001, 002, 005, 006,
  007.
- Implementation delta: the worker writes its messages to descriptor 3; the client reads them there with a streaming
  UTF-8 decoder; stdout is left to the log; the redactor owns an `error` listener on stdout and stderr; the frame
  writer's `writeLine` parameter is gone; unused members of the touched files are removed.
- Changed files or areas: `autobyteus-server-ts/src/application-engine/` (six files), their tests, a new real-worker test
  with its fixtures, `docs/modules/application_engine.md` and `application_storage.md`.
- Local validation and result: IMP-01 (red on the base) to IMP-07; see the handoff's Checks Run.
- Next recipient or routing: API/E2E (direct low-risk route).
- Remaining limitations or risks: Windows, macOS and an installed desktop app not run; `server.log` and the standalone
  host not run; merge held for the Project Task Manager's clearance.
