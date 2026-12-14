# Architecture Review Revision Record — autobyteus-823

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1, Solution Designer handoff 2026-12-13 (Large / High) | SR-005 | N/A | Fail | 8.9; 7 (categories 1, 2) | AR-001 to AR-008 |
| ARCH-REV-002 | Round 2, SR-006 re-review | SR-006 | Fail | Fail | 9.6; 8 (categories 2, 11) | AR-001 to AR-008 resolved; AR-009, AR-010, AR-011 new |
| ARCH-REV-003 | Round 3, SR-007 re-review | SR-007 | Fail | Pass | 10.0; 10 | AR-009, AR-010, AR-011 resolved |
| ARCH-REV-004 | Round 4, SR-008 after code review CRR-001 CR-001 | SR-008 | Pass | Fail | 9.7; 7 (category 1) | AR-012 (High), AR-013 (Low) new |
| ARCH-REV-005 | Round 5, SR-009 re-review | SR-009 | Fail | Pass | 10.0; 10 | AR-012, AR-013 resolved |
| ARCH-REV-006 | Round 6, SR-010 after CRR-003 CR-004 | SR-010 | Pass | Fail | 9.8; 8 (category 7) | AR-014 (Medium) new |
| ARCH-REV-007 | Round 7, SR-011 re-review | SR-011 | Fail | Pass | 10.0; 10 | AR-014 resolved |

## Revision Entries

### ARCH-REV-001 — Initial review: line placement, base drift, the newer TESTING.md, the plan record

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-823-test-selection/tickets/in-progress/autobyteus-823-test-selection/design-review-report.md`
- Review round and trigger: round 1; `handoff-architecture-review.md` (SR-005).
- Triggering role, report path, and finding IDs: Solution Designer; N/A.
- Relevant solution revision IDs: SR-005
- Prior authoritative decision: N/A
- Current authoritative decision: `Fail`
- What changed in the review result or what baseline was established: first baseline. The tool's own architecture passes (categories 3, 4, 6 at 10). The review fails on:
  - catalog line placement that silently absorbs new tests (AR-001);
  - a stale base: TESTING.md changed on `personal` (AR-002), and new and modified tests arrived (AR-003);
  - the undefined plan record (AR-004);
  - the Studio services list's second owner (AR-005);
  - the files command's undefined layer (AR-006);
  - probes left out of the before/after comparison (AR-007).

#### Prior Finding Resolution

None.

- New or remaining finding IDs: AR-001 (High, Design Impact), AR-002 (High, Requirement Gap), AR-003 to AR-007 (Medium, Design Impact), AR-008 (Low).
- Material classification changes: none; Large / High confirmed.
- Score change and the resolved or new findings behind it: baseline 8.9.
- Recommended recipient: Solution Designer.
- Remaining risks or uncertainty: Python and Go tests sit outside the test-file definition (residual risk, not a finding).

### ARCH-REV-002 — SR-006: line placement, base, TESTING.md, plan record and services owner resolved; two move-safety gaps found

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-823-test-selection/tickets/in-progress/autobyteus-823-test-selection/design-review-report.md`
- Review round and trigger: round 2; Solution Designer's SR-006 handoff.
- Relevant solution revision IDs: SR-006 (DEC-011, DEC-012, DEC-013).
- Prior authoritative decision: Fail (ARCH-REV-001).
- Current authoritative decision: Fail.
- What changed: I verified every prior finding against the current artifacts and against the TSVs with my own script (706 non-nested lines, 1,155 one-level moves, 0 uncovered or wrong), and checked the code and template lines. I found two path uses outside the design's proofs (snapshot companions; the phone probe's case-module guard reads specifiers as text), four library modules counted as probes, and a key-name mismatch.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open (High) | Resolved | DEC-013; Contract 1 | Reviewer script: 0 nested, 0 uncovered, 0 wrong, every move one level down; step 2 claim holds |
| AR-002 | Open (High, Requirement Gap) | Resolved | DEC-011; proposal; REQ-008, AC-009 | Proposal only adds; TESTING.md `de78c96233` rules unchanged; decision within the Solution Designer's authority, founder told |
| AR-003 | Open (Medium) | Resolved | Sequence 1, 12; DS-005 | Worktree at `2da2ce0824`; `origin/personal` +1 commit, tickets only; 3,502 tests all assigned |
| AR-004 | Open (Medium) | Resolved | Contract 2; file mapping | Three named sections, one shape, templates mapped |
| AR-005 | Open (Medium) | Resolved | Ownership Map; file mapping | E2E helper builds through `studio-services.ts`; typed name list; 8 sites named; `runViewChildren` removed |
| AR-006 | Open (Medium) | Resolved (key-name mismatch split out as AR-011, Low) | `layerOf` table; exit codes | Rows checked against package scripts and configs |
| AR-007 | Open (Medium) | Resolved | DEC-012; AC-006, AC-012 | Narrowing recorded as a requirement revision |
| AR-008 | Open (Low) | Resolved | Contract 1; sequence 6 | `others` line; rewrite-log normalization; trailing `/` verified |

- New or remaining finding IDs: AR-009 (Medium, category 11), AR-010 (Medium, category 2), AR-011 (Low, category 7).
- Material classification changes: none; Large / High.
- Score change and the findings behind it: 8.9 → 9.6. Category 1 7→10 (AR-002); category 5 8→10 (AR-005); category 9 9.5→10 (AR-008); category 2 7→8 (AR-010 replaces AR-001, AR-004); category 11 stays 8 (AR-009 replaces AR-003, AR-007); category 7 8→9.5 (AR-011).
- Reviewer miss: AR-009's two cases were already present under SR-005's moves, and I did not find them in round 1.
- Recommended recipient: Solution Designer.
- Remaining risks or uncertainty: throwing fill for two former `studio-reads` users (AC-008 verifies); `tests/release` key.

### ARCH-REV-003 — SR-007: move-safety gaps closed; Pass

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-823-test-selection/tickets/in-progress/autobyteus-823-test-selection/design-review-report.md`
- Review round and trigger: round 3; Solution Designer's SR-007 handoff.
- Relevant solution revision IDs: SR-007 (DEC-014; R16).
- Prior authoritative decision: Fail (ARCH-REV-002).
- Current authoritative decision: Pass.
- What changed: I verified SR-007's answers in the design spec, the proposal and the TSVs. Reviewer script with the helper moves applied: 3,498 tests, all assigned; 706 non-nested lines; 1,151 one-level moves; 0 uncovered, 0 wrong, 0 empty lines, 0 stranded folders. I checked the `CI=true` premise (no test reads `CI`, no `.only`) and the references to the four helper modules.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-009 | Open (Medium) | Resolved | Sequence 4, 7, 8; move tool row; file mapping (`.snap`, `caseModulesOf`) | Snapshot moves with its test; after-run `CI=true` with `added`/`unchecked` 0; guard resolves sub-paths, spec case added; reviewed search recorded (R16) |
| AR-010 | Open (Medium) | Resolved | DEC-014; `catalog/helper-moves.tsv` | 4 libraries move to `helpers/`; definition excludes them; recount 3,498 verified |
| AR-011 | Open (Low) | Resolved | `testing-md-proposal.md` section 2 | 14 keys equal to `layerOf`'s, same order |

- New or remaining finding IDs: none.
- Material classification changes: none; Large / High.
- Score change and the findings behind it: 9.6 → 10.0 (category 2 8→10 for AR-010; category 7 9.5→10 for AR-011; category 11 8→10 for AR-009).
- Recommended recipient: implementation engineer; informational notification to the Solution Designer.
- Remaining risks or uncertainty: the throwing fill for two former `studio-reads` users (AC-008 verifies); open branches meet the moves.

### ARCH-REV-004 — SR-008: three test kinds placed; Android tests still outside the definition

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-823-test-selection/tickets/in-progress/autobyteus-823-test-selection/design-review-report.md`
- Review round and trigger: round 4; `handoff-sr-008.md` (CRR-001 CR-001, DEC-015).
- Triggering role, report path, and finding IDs: Code reviewer, `code-review-report.md`, CR-001 (CR-002 and CR-003 are carried as local fixes).
- Relevant solution revision IDs: SR-008 (DEC-015; R17).
- Prior authoritative decision: Pass (ARCH-REV-003).
- Current authoritative decision: Fail.
- What changed: I verified SR-008 on `3598dd15a9`:
  - with the widened definition, 3,545 test files and 0 uncovered;
  - 6 new lines, none nested;
  - the iOS folder names equal the scheme's targets;
  - both SDK `test` scripts compile the type tests;
  - the proposal's 16 keys equal `layerOf`'s, in order.

  A framework-marker search found 28 Android `*Test.kt` files outside the definition (AR-012). DEC-015's key name differs from the design's (AR-013).

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 to AR-011 | Resolved | Still resolved | SR-006, SR-007 | SR-008 leaves the moves, scripts and contracts unchanged |

- New or remaining finding IDs: AR-012 (High, Design Impact, category 1), AR-013 (Low, category 2).
- Material classification changes: none; Large / High.
- Score change and the findings behind it: 10.0 → 9.7. Category 1 10→7 (AR-012). Category 2 10→9.5 (AR-013).
- Recommended recipient: Solution Designer.
- Remaining risks or uncertainty: FU-009 (the node-test files have no script); the iOS tests and the Android instrumented tests are not run in CI.
- Reviewer note: ARCH-REV-001 noted that the definition left out Python and Go tests (residual risk), but neither my rounds 1–3 nor CR-001 searched the repository for test kinds by framework marker. Doing that is what found the Android tests.

### ARCH-REV-005 — SR-009: Android tests placed, key name aligned; Pass

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-823-test-selection/tickets/in-progress/autobyteus-823-test-selection/design-review-report.md`
- Review round and trigger: round 5; the SR-009 section of `handoff-sr-008.md`.
- Relevant solution revision IDs: SR-009 (DEC-015 applied to Android; R18).
- Prior authoritative decision: Fail (ARCH-REV-004).
- Current authoritative decision: Pass.
- What changed: I checked the SR-009 text in the requirements, design, proposal and R18. My reviewer script found 3,573 test files and 0 uncovered; the 8 new lines are not already present and none nest. `autobyteus-android` has no `package.json`, and no `*Test.kt` sits outside the two source sets. `layerOf`, DEC-015 and the proposal name the same 18 keys in the same order.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-012 | Open (High) | Resolved | REQ-002, AC-001, AC-004, DEC-015; design Terminology, `layerOf` 15–16, SR-008 delta; proposal section 2; R18 | Reviewer script: 3,573 files, 0 uncovered, 0 nested; marker search agrees with R18 |
| AR-013 | Open (Low) | Resolved | DEC-015 | Names `node-test`, row 1 |

- New or remaining finding IDs: none.
- Material classification changes: none; Large / High.
- Score change and the findings behind it: 9.7 → 10.0 (category 1 7→10 for AR-012; category 2 9.5→10 for AR-013).
- Recommended recipient: implementation engineer (SR-008/SR-009 delta plus CR-002, CR-003); informational notification to the Solution Designer.
- Remaining risks or uncertainty: no CI runs the node-test, iOS or Android tests (FU-009 covers node-test); `android-device` runs the whole instrumented set.

### ARCH-REV-006 — SR-010: keys read the runner; gated case modules still not run by their key's command

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-823-test-selection/tickets/in-progress/autobyteus-823-test-selection/design-review-report.md`
- Review round and trigger: round 6; `handoff-sr-010.md` (CRR-003 CR-004, DEC-016).
- Triggering role, report path, and finding IDs: Code reviewer (failure origin of API/E2E API-REV-001), `code-review-report.md`, CR-004 (CR-005 to CR-007 carried as local fixes).
- Relevant solution revision IDs: SR-010 (DEC-016; R19).
- Prior authoritative decision: Pass (ARCH-REV-005).
- Current authoritative decision: Fail.
- What changed: I verified R19's case-module map (51 modules, one probe each), row 20 by my own prototype (exactly the 4 devkit files change), and the commands for rows 3 and 19. Reading each desktop probe's use of its case modules found two modules behind flags that the row 9 command omits, and three behind `--cases`, which the stated script alternative omits (AR-014).

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 to AR-013 | Resolved | Still resolved | SR-006 to SR-009 | SR-010 changes only `layerOf`'s inputs and rows, `runnersIn`, one check, and the key list |

- New or remaining finding IDs: AR-014 (Medium, Design Impact, category 7).
- Material classification changes: none; Large / High.
- Score change and the findings behind it: 10.0 → 9.8 (category 7 10→8 for AR-014).
- Recommended recipient: Solution Designer.
- Remaining risks or uncertainty: FU-010; row 20 relies on exact path text; the ARCH-REV-005 residuals.
- Reviewer note: an import shows a module can run, not that it does. For case and fixture modules, read the gate around the import or the call.

### ARCH-REV-007 — SR-011: case modules declare the arguments that run them; Pass

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-823-test-selection/tickets/in-progress/autobyteus-823-test-selection/design-review-report.md`
- Review round and trigger: round 7; the SR-011 section of `handoff-sr-010.md`.
- Relevant solution revision IDs: SR-011.
- Prior authoritative decision: Fail (ARCH-REV-006).
- Current authoritative decision: Pass.
- What changed: I checked each of the 13 declared run arguments against its probe's own parser: `--settings=` uses the `=` form, `--voice-input` is a plain flag, and `--cases <ids>` takes its ids with a space. I confirmed that the phone probe has no gated modules and that a key containing spaces prints safely as a heading. I also confirmed that AC-004, R19 and the proposal match the design.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-014 | Open (Medium) | Resolved | Design "The run declaration", row 9; `check.mjs` refusal; AC-004; R19; proposal section 2 | Gates read at their lines; declared values satisfy each parser; the script alternative is removed; the proof is a run |
| AR-001 to AR-013 | Resolved | Still resolved | — | Unchanged |

- New or remaining finding IDs: none.
- Material classification changes: none; Large / High.
- Score change and the findings behind it: 9.8 → 10.0 (category 7 8→10).
- Recommended recipient: implementation engineer (SR-010/SR-011 delta plus CR-005 to CR-007); informational notification to the Solution Designer.
- Remaining risks or uncertainty: after this ticket, the check enforces only that a run line is present, not that it is true; FU-010; row 20 relies on exact path text.

