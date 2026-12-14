# API/E2E Test Progress

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: the coverage investigation's Planned Cases

| Time | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 2026-12-14 15:22 | API-01/02/03 | Started | | push ticket branch; dispatch server docker build-only, desktop build-only, windows launcher |
| 2026-12-14 15:23 | API-05 | Started | | build server package linux/arm64 (background) |
| 2026-12-14 15:33 | API-05 | Checkpoint | | package built; container e2e run 1 started (background) |
| 2026-12-14 15:33 | API-03b | Started | | pwsh revision notice probe |
| 2026-12-14 15:37 | API-03b | Completed | Pass | pwsh 7.4.6 arm64: newer -> 1 line; same/bad/unreachable -> 0 |
| 2026-12-14 | API-01 | Completed | Pass | run 49308052601, all jobs success; arm64 digest pulled as `ab344-built-image:arm64` |
| 2026-12-14 | API-03 | Completed | Pass | run 49308060122: parse test, smoke 55 PASS / 0 FAIL |
| 2026-12-14 | API-05 | Checkpoint | Fail (test) | run 1: NI-01 PATH read from `/proc/<pid>/environ` (in-process change not visible there); NI-02 cascade (dsh not yet installed); NI-03/05 test versions never offered: node mode reads newest from registry.npmjs.org directly; NI-06 Pass. Test reworked to real versions |
| 2026-12-14 | API-05b | Completed | Pass | unreachable npm registry: dsh INSTALL FAILED with npm's ECONNREFUSED reason on the row |
| 2026-12-14 | API-10 | Completed | Fail | fresh beta+package node, first pass: codex and agy UPDATE FAILED `ENOTEMPTY … .npm-cache/_cacache/content-v2/sha512`, 712 MB left in `.staging`; manual codex+agy retry together: codex 0.177.4 `did not start`, skipped FAILED_CHECK; the same version installs and runs alone |
| 2026-12-14 | API-05 | Checkpoint | | dsh availability after DS-009 install: enabled without restart (no product issue) |
| 2026-12-14 | API-04 | Checkpoint | Pass | built image smoke PASS (five offline versions); login PATH starts with the store bin for root and vncuser; dsh Node v24.24.0 |
| 2026-12-14 | API-05 | Started | | reworked container e2e run 2 (background) |
| 2026-12-14 | API-05 | Checkpoint | Pass | reworked run 2: 6/6 (NI-02's three updates did not overlap at the critical moment) |
| 2026-12-14 | API-05 | Checkpoint | | NI-02 holds Grok's tarball download 120 s so the other updates finish first (deterministic overlap); run 3 started |
| 2026-12-14 | API-07 | Completed | Pass | server as uid 1000: claude, agy, codex, grok updated one at a time; dsh installed; store owned by 1000 |
| 2026-12-14 | API-05 | Completed | Fail | run 3: NI-02 grok `ENOENT … rename …/.npm-cache/_cacache/tmp/*** -> content-v2/…`; 5 others pass |
| 2026-12-14 | API-06 | Completed | Pass | beta+package volumes recreated on the built image: newer image copies win, claude store 2.1.346 kept, markers kept |
| 2026-12-14 | API-08 | Completed | Pass | temporary: switches off, five from image, nothing downloaded; kept: switches on, same |
| 2026-12-14 | API-04b | Completed | Pass | rendered Agent Runtimes page in node mode; Use previous through the UI |
| 2026-12-14 | API-02 | Completed | Pass | run 49308090787 success incl. Windows Linux archive |
| 2026-12-14 | API-04 | Completed | Pass | smoke, login PATH, dsh Node; GraphQL five installed via API-06/API-08 |
| 2026-12-14 | — | Completed | Fail | round result Fail (API-10, API-05 NI-02); evidence decisions AC-001 (U-02), AC-003 sent to the Solution Designer |
| 2026-12-14 | — | Started | | round 2 (CRR-004, CR-002 fix `6405ebe65a`); server package rebuilt from `101dad6637` |
| 2026-12-14 | API-10 | Completed | Pass | fresh default node: five operations SUCCEEDED, AUTO_UPDATED, `.staging` empty, no `.npm-cache` |
| 2026-12-14 | API-10b | Completed | Pass | killed during two npm installs (351 MB staging and caches); empty after start; all five SUCCEEDED next pass |
| 2026-12-14 | API-07 | Completed | Pass | uid 1000, default settings: concurrent first pass, five SUCCEEDED, store owned by 1000 |
| 2026-12-14 | API-05 | Completed | Pass | run 4: 6/6; NI-02 grok RUNNING when the others finished, all three SUCCEEDED |
| 2026-12-14 | — | Completed | Blocked | waiting for evidence decisions AC-001 (U-02), AC-003 |
| 2026-12-14 | — | Checkpoint | | evidence decisions DEC-010 (one real dsh turn) and DEC-011 (Computer Engine, temporary and kept) received (`f22c4c0b49`) |
| 2026-12-14 | API-11 | Completed | Pass | node from the built image; vault DeepSeek key saved through GraphQL (never printed); deepseek-v4-flash turn TURN_COMPLETED "AB344-DSH-OK"; the image's dsh on its Node |
| 2026-12-14 | API-12 | Started | | host built from `f22c4c0b49`; test engine started; built image loaded into it; computer-live with CMP-01 AC-003 assertions and new CMP-09 (kept) |
| 2026-12-14 | API-12 | Completed | Pass | computer-live 9/9 (160 s); CMP-01 temporary: flag 1, switches off, five image copies, store [bin, state.json]; CMP-09 kept: switches on, the same copies, deleted (204), container gone; engine removed |
| 2026-12-14 | — | Completed | Pass | round 3: AC-001 and AC-003 proven; final confidence 94%; next `/code_reviewer` |
