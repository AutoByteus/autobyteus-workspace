# API/E2E Test Progress — conversation-order-688 (autobyteus-688), Part A

- Execution coverage report: `api-e2e-execution-coverage-report.md`. Planned cases: `api-e2e-coverage-investigation.md`.
- Written at the end of round 1 from the run logs (the record).

| Order | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 1 | API-03 | Checkpoint | Pass | MS-E2E-005 with a native receiver |
| 2 | API-03 | Checkpoint | Control Pass (not discriminating) | native ingest keeps the sender either way; the check also read the text, tightened to `sender_id` |
| 3 | API-03 | Checkpoint | Pass; control Pass | AGY receiver; the base name still stores the sender: the send goes through the cross-run delivery, not the direct post (cause read in the router); the case's header says so |
| 4 | API-03 | Completed | Pass | the whole suite, 5/5 |
| 5 | API-01 | Completed | Pass | 33/33 |
| 6 | API-02 | Completed | Pass | 7/7 |
| 7 | API-04 | Completed | Pass | doc matches `readChatRawTraces` |
| 8 | API-05 | Completed | Pass | whole phone probe 122/122 (load waited below 40 before) |
| 9 | API-06 | Completed | Pass | 809 unit tests; started at load 53 (rule slip); hygiene |

## Part B round 1 (API-REV-002)

| Order | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 1 | — | Setup | Done | server dist rebuilt at `6819358de4`; codemod over 76+ suites (aliased history read, entries via helpers); hand rewrites |
| 2 | APIB-01 | Checkpoint | 51/71 files | 76 non-live suites; failures classified one by one |
| 3 | APIB-07 | Completed | 9/9 | recent-run history read rewritten |
| 4 | APIB-02 | Checkpoints | stale fixed; F-API-2/3/4/5 found | see the report |
| 5 | APIB-03 | Completed | Pass | test typecheck 929 (baseline 932) |
| 6 | APIB-04 | Completed | Pass | MSP-119 on the phone |
| 7 | APIB-05 | Completed | 132/133 → stale rewritten 4/4 | whole ungated server E2E |
| 8 | APIB-06 | Completed | 45/62 → 61/62 → 62/62 | two-server suite (`511d082d47`) |
| 9 | APIB-03 | Recheck | Pass (929) | peer-runtime-switch evidence values restored |


## Part B round 2 (API-REV-003)

| Order | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 1 | — | Setup | Done | server `dist` rebuilt at `dc76ec37c6` |
| 2 | APIB-R2-01 | Completed | 2/2 | DTL-003 on the member's own stream (DEC-018) |
| 3 | APIB-R2-02..04 | Completed | 9/9, 5/5, 6/6 | F-API-2 (started at loads 63/50/47: rule slip) |
| 4 | APIB-R2-05..06 | Completed | 4/4, 3/3 | F-API-3 |
| 5 | APIB-R2-07 | Checkpoint → Completed | Fail → Pass | F-API-4: the helpers read failed outcomes' results |
| 6 | APIB-R2-08 | Completed | 2/2 | PRS-01/02 (F-API-2) |
| 7 | — | Checkpoint | F-API-6 | sidebar probe: DEC-016 not met |
| 8 | APIB-R2-09 | Completed | 132/133 → walker fix → 5/5 | whole ungated server E2E |
| 9 | APIB-R2-10 | Stopped (90-min limit) | 26/71 files | `dist` rebuilt under it by my `test-vault status` (a slip); RC-12 hung |
| 10 | APIB-R2-11 | Completed | 62/62 | two-server alone: RC-12 152 s |
| 11 | APIB-R2-12 | Completed | A 14/14, B 12+3 skipped, C 5+5 skipped | the rest of the 71, below load 40 each |
| 12 | APIB-R2-W01…W07 | Checkpoints | see the report | web probes; F-API-7 found; SDV-06 fails on the base: FU-003 (urgent, told to the Solution Designer) |

## Part B round 3 (API-REV-004), my worktree on `c9572600a4`

| Order | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 1 | — | Setup | Done | own worktree, install, server build, nuxt prepare, integration prerequisites, phone bundle |
| 2 | APIB-R3-W01 … W03 | Completed | Pass | fixture probes; F-API-6/7 fixed |
| 3 | APIB-R3-W04 … W13 | Completed | Pass except F-API-8 (DCR-002, LRL-002), F-API-9 (MSP-32), SDV-06 (696) | each start load in `APIB-R3-run-summary.txt` |
| 4 | APIB-R3-T01 … T03 | Completed (quiet window) | Pass | read-budget, large-hub timed, task-closure timed |
| 5 | APIB-R3-L01 … L04 | Completed | L01, L02, L04 Pass; L03 FU-004 | DEC-017 |

## Part B round 4 (API-REV-005), my worktree on `605a13ff9d`

| Order | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 1 | — | Setup | Done | branch reset to `605a13ff9d`; `nuxt prepare`, phone bundle rebuilt; install and server dist stand (no lockfile, manifest or server change) |
| 2 | APIB-R4-01 … 06 | Completed | Pass (SDV-06: 696) | F-API-8 |
| 3 | APIB-R4-07 | Completed | Pass 5/5 | F-API-9; the whole phone run stopped at the user's word, its other cases reused from round 3 |

## Part B round 5 (API-REV-006), my worktree on `012a434a38`

| Order | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 1 | — | Setup | Done | reset, AGY proof cherry-picked, frozen install, builds, phone bundle |
| 2 | APIB-R5-01 | Completed | 81/81 | merge-resolved server suites |
| 3 | APIB-R5-02 … 07 | Completed | Pass except F-API-10, F-API-11 (intermittent) | tray, forwarded, Org, phone, large-hub, sidebar |
| 4 | DEC-009 | Decision | DEC-020 | the spec is the evidence |

## Part B round 6 (API-REV-007), my worktree on `012a434a38`

| Order | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 1 | APIB-R6-01 | Completed | Pass 17/17 | SDD-15 with its bounded wait |
| 2 | APIB-R6-02 | Completed | DCR-002 Fail (run 1 of up to 4) | the path recorded |

## Part B round 7 (API-REV-008), my worktree on `20e6791725`

| Order | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 1 | — | Setup | Done | branch reset; server rebuilt |
| 2 | APIB-R7-01 … 04 | Completed | Pass | F-API-10 fixed; membership and Team-stream cases |

## Part B round 8 (API-REV-009), my worktree on `649ed9c482`

| Order | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 1 | — | Setup | Done | reset; round 7 report cherry-picked; frozen install; builds; integration prerequisites |
| 2 | APIB-R8-01 … 03 | Completed | Pass | LRL-001; upgrade UP-001/002; AGY delegated gate (701) |

## Part B round 9 (API-REV-010), my worktree on `649ed9c482`

| Order | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 1 | APIB-R9-01 … 07 | Completed | Pass except RSM-02/03/07 (FU-006) | RSM-01/05 fixed (C-6) |

## Part B round 10 (API-REV-011), my worktree on `7542ae019b` (code `93c0f97868`)

| Order | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 1 | — | Setup | Done | reset; round 7–9 commits cherry-picked; frozen install; server build |
| 2 | APIB-R10-01 | Failed | Fail (test) | Team cases read the Team stream (stale since C-6) |
| 3 | APIB-R10-02, 03 | Completed | Pass | own-stream fix; the row check; 9/9 |
| 4 | APIB-R10-04, 05 | Completed | Pass | AGY background (3/3), AGY native image (1/1) |

## Part B round 11 (API-REV-012), my worktree on `d7df8e720e` (merge `41dc2ade92`)

| Order | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 1 | — | Setup | Done | reset; my commits re-applied but the superseded RSM change; frozen install |
| 2 | APIB-R11 | Completed | Pass | reach: no Part B source changed; typecheck PASS; IMP-30 reused |

## Part B round 12 (API-REV-013), my worktree on `c6065e8c64` (merge `b730f7fbdf`)

| Order | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 1 | — | Setup | Done | reset; my commits re-applied; frozen install; server build |
| 2 | APIB-R12-01 | Completed | Pass | Claude self-started lifecycle 4/4, test vault (`0b95f30d00`) |
| 3 | APIB-R12-02, 03 | Completed | As intended / FU-007 | AGY probes to the preflight |
