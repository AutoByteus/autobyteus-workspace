# API/E2E Test Progress

Ticket autobyteus-681 (response-blocks-681), round 1, head `c00f45d3e8`. Working root `/tmp/api681` (mine). Every server
under `env -i` with an allowlist (S-5).

| Time (2026-12-01) | Case | Event | Note |
| --- | --- | --- | --- |
| 02:23 | API-001 | Started | server `prebuild` and `build`, `build:mobile-web`: exit 0; probe with RB-004, RB-005 |
| 02:26 | API-001 | Checkpoint | RB-004 stopped before the Workspaces tree loaded (my harness); RB-005's assertion counted a one-call turn as a one-call block (my harness); both fixed |
| 02:28 | API-001 | Completed: Pass | 5/5 |
| 02:28 | API-002 | Started | base `1131b41003`: fresh clone, frozen install, server and phone builds; the branch's probe file |
| 02:32 | API-002 | Completed: Pass (base fails as required) | RB-002 10 blocks, RB-004 10 blocks (9 of one call), RB-005 2 blocks after the approval |
| 02:32 | API-003 | Started | web and server typecheck, guards, audit, web suite |
| 02:40 | API-003 | Completed: Pass | web 835 files, 6498 tests; typechecks at baseline; guards and audit pass |
