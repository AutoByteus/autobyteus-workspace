# Implementation Revision Record · autobyteus-101 (Task 98 Round 8)

The current code and `implementation-handoff.md` remain authoritative. This record locates the initial implementation baseline.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture Reviewer, `design-review-report.md` (ARCH-REV-001 Pass, design SR-002), initial implementation | N/A | `Initial Baseline` | SR-001, SR-002, ARCH-REV-001; CRR N/A; API-REV N/A; DR N/A | Implemented; `Small` / `Low` confirmed; ready for direct API/E2E and, by the user's standing rule DEC-004, independent code review |

## Revision Entries

### IR-001 — The close-within-timeout primitive moves to `engine/`

- Triggering role, report path, and round: Architecture Reviewer, `tickets/in-progress/module-dependency-r8-devkit-close-timeout/design-review-report.md`, ARCH-REV-001 (Pass, 10.0/10, no findings), Round 8 of autobyteus-98 (Task autobyteus-101).
- Triggering finding IDs: N/A
- Classification: Initial Baseline
- Prior authoritative result: N/A
- Current authoritative result: Implemented as designed at commit `36959d699f` (tests-first commit `bf1eb1a396`); checks in `implementation-handoff.md` "Checks Run" (IMP-01 to IMP-11b), all pass.
- Related solution revision IDs: SR-001 (requirements), SR-002 (design)
- Related architecture-review revision IDs: ARCH-REV-001
- Related code-review revision IDs: N/A
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Why this baseline or implementation revision is recorded: First implementation of the approved Round 8 design.
- Approved behavior or requirement IDs affected: UC-001 (Changed), UC-002 and UC-003 (Refactored); REQ-001, REQ-002, REQ-003; AC-001 to AC-004.
- Implementation delta: `ProcessShutdownTimeoutError` and `closeWithinTimeout` (lines 1-27 of `development/development-process-lifetime.ts`) move byte for byte to the new import-free `engine/close-within-timeout.ts`. `development-process-lifetime.ts` imports both names from `../engine/close-within-timeout.js` (one line; the rest of the file is the base's lines 29-66 unchanged) and no longer defines them; there is no re-export. The engine controller imports from `./close-within-timeout.js` (its one import path). Four direct cases of the primitive are added to `tests/autobyteus-engine.test.mjs`, first against the module at its old path (commit `bf1eb1a396`), then against the moved module (commit `36959d699f`).
- Changed files or areas: `autobyteus-application-devkit/src/engine/close-within-timeout.ts` (new, 27 lines, sha256 `c39142b0...5633`), `.../src/development/development-process-lifetime.ts` (+1 -27), `.../src/engine/autobyteus-engine-controller.ts` (+1 -1), `.../tests/autobyteus-engine.test.mjs` (+56 -0). Nothing else outside `tickets/`.
- Local validation and result: devkit `test` script 117 of 117 at the base and 121 of 121 after (the four new cases); new cases pass against the old module path (IMP-04) and the moved module (IMP-06b); module cycles devkit 12/29/2 to 12/28/1 at every depth, totals 94/229/263 to 93/228/262, `development <-> engine` removed at D1-D3, 0 new (equal to `evidence/SD-01`); six mutations of the moved text each killed by its named case; verbatim and scope oracles pass; devkit build, web typecheck (0 production errors, 85 test-file errors in 35 files, baseline) and server typecheck (0 production errors, 848 in 275, baseline) pass; SDK verify, test catalog, licensing, hygiene and secret gate pass.
- Next recipient or routing: `/api_e2e_engineer` (Small/Low direct route) and, by DEC-004, `/code_reviewer`.
- Remaining limitations or risks: the real-engine `test:engine-config` gate and `application-sdk:verify-packed` were not run (see the handoff). FU-001 (pre-existing `.tmp-tests/` debris that makes the cycle check refuse to run after the devkit tests) is recorded in `follow-ups.md`, not urgent.
