# API/E2E Test Progress

Ticket autobyteus-677 (message-sender-677), round 1, code `4e8f1d9fbf` (review docs `7d3ee046d5`). Working root
`/tmp/api677` (mine).

| Time (2026-11-30) | Case | Event | Note |
| --- | --- | --- | --- |
| 14:10 | API-001 | Started | released base `a6fbab07eb`: fresh `--no-local` clone, frozen install, server build |
| 14:13 | API-001 | Checkpoint | base build exit 0 |
| 14:15 | API-001 | Checkpoint | this build: `prebuild`, `build` exit 0; upgrade E2E first run: the released `app.js` did not start (my harness: `/tmp` vs `/private/tmp`); real paths used |
| 14:17 | API-001 | Checkpoint | the base phase wrote every shape; UP-001's comparison flagged the notice's dropped empty `media` (by design; allowed for empty values); UP-002 met UP-001's still-running node (start now stops a previous child); my orphaned node stopped |
| 14:20 | API-001 | Checkpoint | standalone runs read back from the original root: `run_metadata.json` keeps an absolute `memoryDir` (my copies); the upgrade now runs in place with pristine copies |
| 14:23 | API-001 | Completed: Pass | UP-001 and UP-002 |
| 14:25 | API-002 | Started | `build:mobile-web` exit 0; probe with O-001, O-002, D-004 |
| 14:28 | API-002 | Checkpoint | the Org send's stored check matched a JSON text (escaped quotes); fixed |
| 14:29 | API-002 | Completed: Pass | probe 7/7 |
| 14:30 | API-003, API-004 | Started | specs, E2E, gates, autobyteus-ts, server unit, web |
| 14:31 | API-003 | Completed: Pass | architecture and migration specs 9/9; E2E 6/6 |
| 14:42 | API-004 | Checkpoint | autobyteus-ts: `agent-loop-event-sequence.test.ts` 12 failed (golden snapshots: `peerOwnerNode: null`); 12/12 on the base (F-1) |
| 15:08 | API-004 | Completed: Fail (F-1) | server unit 9323, web 6409 pass; typechecks, contract dist, guards pass |
| 15:10 | API-005 | Started | fresh clone of `f05efb973a` |
| 15:19 | API-005 | Completed: Pass | install, build, both verify steps 0; no tracked change |

## Round 2 — IR-002 (fix `ff9d725104`), CRR-003 Pass (`42dcff37e1`)

| Time (2026-11-30) | Case | Event | Note |
| --- | --- | --- | --- |
| 15:39 | API-006 | Started | whole autobyteus-ts suite, `env -i`; load 224 |
| 15:42 | API-006 | Checkpoint | autobyteus-ts: 403 files passed, 28 skipped (live provider files), 2511 tests; the golden file 12/12 |
| 15:44 | API-006 | Completed: Pass | server rebuilt; upgrade E2E, MS-E2E-001…004, PA-E2E-001/002: 8/8 |
