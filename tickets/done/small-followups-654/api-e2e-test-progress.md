# API/E2E Test Progress — small-followups-654 (autobyteus-654)

- Execution coverage report: `api-e2e-execution-coverage-report.md`. Planned cases: `api-e2e-coverage-investigation.md`.
- Written at the end of round 1 from the run logs (the record).

| Order | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 1 | API-01 | Checkpoint | Fail (test) | `read_file` refuses a relative path without an absolute `base_dir`; the script now passes absolute paths |
| 2 | API-01 | Checkpoint | Pass | RF-01 with a temporary diagnostic, which was then removed |
| 3 | API-02 | Checkpoint | Pass | RSW-01, RSW-02 |
| 4 | API-03, API-04 | Checkpoint | Fail (setup) | MSP-121 was already taken (the definition-avatar case); renumbered to MSP-124 |
| 5 | API-03, API-04 | Completed | Pass | MSP-39 (J1), MSP-124 (H4) alone |
| 6 | API-05 | Completed | 116/119 | MSP-82, MSP-87 (FU-003, known); MSP-105 failed once at load ~100 |
| 7 | API-05 | Checkpoint | MSP-105 alone Pass | cause read from the phone's stack: an open race at the base → FU-007 |
| 8 | API-02 | Completed | Pass | RSW-02 rerun with the new check: the native model receives the hand-over preface |
| 9 | API-06 | Completed | Pass | SDV-03 |
| 10 | API-01 | Completed | Pass | RF-01 on the final file, `env -i` |
| 11 | API-07 | Checkpoint | Setup | `pnpm test:e2e` is a root script; rerun from the root |
| 12 | API-07 | Completed | Pass after the rewrite | 576 passed, 2 failed: node-files (stale ETag form, rewritten; control fails on the base form), terminal (my HOME under the `/tmp` symlink; real-path HOME 4 passed) |
| 13 | API-08 | Completed | Pass except FU-008 | server unit 9299 passed; web 6386 passed, `languageDetector.spec.ts` hook timeout at load ~100 (alone too; 120 s hook: 38 passed) |
| 14 | API-10 | Completed | Pass | hygiene; server typecheck at baseline |
| 15 | API-09 | Completed | Pass | fresh clone `41baa7e362`: install, desktop build, verify steps |
| 16 | API-01 | Completed (round 2, CRR-003) | Pass | CR-654-T01: RF-01 with the exact 2 MiB cap, `Tests 1 passed` |
| 17 | API-04 | Completed (round 2, CRR-003) | Syntax OK | CR-654-T02: MSP-124's temp prefix `msp124-` |
| 18 | API-13 | Checkpoint (round 3, P) | Fail (test) | Nodes probe run 1 stopped at NP-02: the `text()` helper's 30 s read of a "Checking…" line removed after its count |
| 19 | API-13 | Completed (round 3) | Pass | helper fixed (`1f643962da`); whole probe 14/14, NP-P 12/12 measurements ok |
| 20 | API-14 | Completed (round 3) | Pass | node specs 69, guards, literal audit, web typecheck at baseline; no removed names left |
| 21 | API-15 | Completed (round 4, merged branch) | Pass | MSP-119, MSP-120, MSP-654-1 (H4, formerly MSP-124) on the merge; H4 specs 60 passed; CR-654-T03 case-list line |
