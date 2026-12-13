# Solution Revision Record — autobyteus-823

## Revision Index

| Revision ID | Phase | Trigger / Report / Round | Finding IDs | Prior Status | Current Status | Affected Behavior / Requirement IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Initial coherent baseline: investigation, replay experiments, coverage pilot, journal reading, founder report | R1–R7 | N/A | Ready for Approval | UC-001–003, REQ-001–005, DEC-001–004 | Report ready; option choice `Needs user` |
| SR-002 | Requirements | Founder's answer to the report, 2026-12-13 | DEC-001, DEC-002, DEC-005 | Ready for Approval | Ready for Approval (DEC-005 open) | UC-003 dropped, REQ-004 changed | CI rejected; local, investigation-driven complete set adopted |
| SR-003 | Requirements | Founder adopts the goal: test groups + catalog + "others" | DEC-006 | Ready for Approval | Direction decided | UC-001, UC-002 | Next: catalog group list draft, then build Tasks |
| SR-004 | Evidence | Catalog built and tested blind (DEC-007, DEC-008) | R9–R13 | Direction decided | Ready for the founder's review | UC-001, UC-002 | 94.6% / 94.4% held out with two pickers; ~96–97% with the search step; 653 moves; next Tasks proposed |
| SR-005 | Mixed (requirements + design) | Founder: "you're the solution engineer why are you asking me … the requirement is already clear" | DEC-005, DEC-009, DEC-010; R14 | Ready for the founder's review | Requirements Approved (Solution Designer within the founder's direction); design Ready | UC-001–009, REQ-001–010, AC-001–011 | Build scope: TEST-CATALOG.md, moves, check and files commands, shared builder, TESTING.md, skills, final replay; Large / High → architecture review |
| SR-006 | Mixed (requirements + design) | ARCH-REV-001 Fail (AR-001 to AR-008) | DEC-005 superseded; DEC-009 revised; DEC-011, DEC-012, DEC-013; R15 | Approved (SR-005) | Approved (SR-006, Solution Designer within the founder's direction); design Ready | UC-001–009, REQ-002, 004–009, AC-001, 003, 004, 006, 008–010, new AC-012 | Catalog is the map of TESTING.md's impact investigation (`de78c96233`); lines never nest (1,155 moves); refreshed to `2da2ce0824`; plan records in three templates; one services owner; layer keys; probes proved mechanically. Back to `/architecture_reviewer` |
| SR-007 | Mixed (evidence + design; AC sharpened) | ARCH-REV-002 Fail (AR-009 to AR-011) | DEC-014; R16 | Approved (SR-006) | Approved (SR-007, Solution Designer within the founder's direction); design Ready | REQ-002, REQ-006, AC-006, AC-012 | Snapshots move with tests, after-run writes none; phone case-ID guard reads sub-paths; 4 library modules to `helpers/`; one layer-key list; reviewed search step. Back to `/architecture_reviewer` |

## Revision Entries

### SR-003 — Goal: organized test groups, a test catalog and an "others" group

- Trigger: the founder's messages of 2026-12-13 after R8 ("Let's work on this goal … Let's go with the perfect way").
- Affected: DEC-006 decided by the founder; UC-001 and UC-002 now pick test groups from the catalog, with the map as a check. DEC-005 (local safety net) stays open and goes into the build plan.
- Evidence: R8 (`evidence/group-replay-feature.txt`): 91.4% inside feature groups at a median 28% of test files; 52 distinct cross-cutting files over 25 tickets, mostly under `tests/e2e/runtime`; `tests/architecture` has 17 files.
- Next action: draft the group list from the code for the founder; then send the build Tasks to `/project_task_manager`.

### SR-002 — Founder rejects CI; local, investigation-driven complete set

- Trigger: the founder's message of 2026-12-13. CI rejected (worse machines, missing API keys); the engineers discover the full set (remove, change, add) from the ticket and run it locally.
- Affected: DEC-001 decided (option A direction plus local speed-ups), DEC-002 rejected, UC-003 and REQ-004 (CI net) no longer apply. DEC-005 opened: the local safety net.
- Intended behavior changed: Yes. Approval: the founder's own words, recorded in DEC-001.
- Next action: the founder answers DEC-005; then the result goes to `/project_task_manager` with the build Task(s).


### SR-001 — Measured completeness of a test map, and three options

- Phase and classification: Requirements, Initial Baseline
- Triggering input: Task autobyteus-823 and the PM comment of 2026-12-13; the founder's two messages in this conversation (average the API/E2E time over 25 tickets and find a "nothing more, nothing less" approach; read the last five teams' journals)
- Triggering finding IDs: N/A
- Prior status: N/A
- Current status: requirements `Ready for Approval`; no design (deferred until the founder chooses)
- IDs affected: UC-001–003, REQ-001–005, AC-001–002, DEC-001–004
- Scenario-basis changes: N/A
- Why recorded: first coherent baseline, presented to the founder
- Canonical sections: all of `requirements-doc.md` and `investigation-notes.md`; [test-selection-report.md](test-selection-report.md)
- Supplemental artifacts: `test-selection-report.md`; `probes/` (replay and measurement tools); `evidence/` (timings, replays, coverage pilot)
- Product design: N/A
- Intended behavior changed: No (investigation only; no project rule, test or skill changed)
- Approval impact: pending, from the founder (DEC-001 to DEC-003)
- Design/review basis: N/A
- Task-size/risk classification: N/A before design
- Handoff: none. The decision is the founder's and is asked in this conversation
- Remaining gaps: U-1 (Linux runs of the suites), U-2 (coverage sample of 9 E2E files)
- Next action: the founder chooses; SR-002 records his answer and starts the first ticket of the chosen option

### SR-004 — The catalog, built and tested blind

- Trigger: DEC-007 ("in this ticket … organize … use the historical tickets") and DEC-008 (engineers as librarians).
- Evidence: R9–R13 in `investigation-notes.md`; report sections 8 and 9.
- Changed: `catalog/` (catalog source, assignment, reviewed corrections, move list), `testing-md-proposal.md`, the report.
- Intended behavior changed: No beyond DEC-006 to DEC-008. TESTING.md, the skills and the tests are unchanged.
- Next action: the founder reads the catalog descriptions and the TESTING.md proposal; on his word, the four Tasks in report section 9 go to `/project_task_manager`.

### SR-005 — Build requirements approved and design complete

- Trigger: the founder's direction to build the organized library in this ticket (DEC-007's later words, DEC-008) and his message of 2026-12-13 that the requirement is clear and the Solution Designer decides.
- Evidence: R9–R14; `probes/catalog_folder_lines.py` (new); `catalog/move_list.py` corrected (collisions; a server home is a whole single-group folder); `catalog/move-list.tsv` and `catalog/folder-lines.tsv` regenerated.
- Prior status: requirements Ready for Approval (investigation scope, DEC-005 open). Current: requirements rewritten for the build and Approved by the Solution Designer within the founder's direction; no `Needs user` decision left.
- Decisions made: DEC-005 (no scheduled whole run; the method's own nets plus a layer's whole suite when a change alters how that layer runs), DEC-009 (move now, pure renames per area), DEC-010 (folder lines map existing folders; only mixed folders move).
- Changed: `requirements-doc.md` (UC-001–009, REQ-001–010, AC-001–011, Scope Guardrail), `testing-md-proposal.md` (final command names, independent pick, limits), `design-spec.md` (new), `investigation-notes.md` (R14).
- Design: folder-line `TEST-CATALOG.md`; `scripts/test-catalog/` with `check:test-catalog` and `test-catalog:files`; runtime group ids renamed to `<name>-runtime`; one commit per moved area; before/after suite comparison; DESIGN.md rule 12 proof.
- Classification: task_size Large, architectural_risk High → `/architecture_reviewer` by the handoff rules.
- Remaining gaps: none known; escalation triggers in the design spec.

### SR-006 — Revision after ARCH-REV-001

- Trigger: ARCH-REV-001 (Fail, 8.9/10): AR-001 to AR-008, in `design-review-report.md`.
- Evidence: R15; the worktree branch was fast-forwarded to `origin/personal` at `2da2ce0824` and the catalog rebuilt there.
- AR-002 (Requirement Gap): TESTING.md on `personal` (`de78c96233`) had already replaced the once-per-ticket whole suites with the founder's impact-based procedure. Decided within his direction (DEC-011): his rule governs unchanged; the catalog becomes the map of its steps 2–3; DEC-005 is superseded. The founder is told; no new decision from him is needed, because both of his directions agree.
- AR-001: lines never nest (DEC-013); every folder whose subtree mixes groups gives up its own tests to `<folder>/<group>/`. 1,155 moves, 706 lines, 0 nested, 0 stranded.
- AR-003: refresh step (design sequence 1 and 12); assignment refreshed (10 new JS tests assigned).
- AR-004: one plan shape in three named template sections, with the existing validity words.
- AR-005: one services owner (`studio-services.ts`, a typed name list and one throwing fill), the E2E helper built through it, 8 tests named, `runViewChildren` removed.
- AR-006: ordered layer-key rule in `catalog.mjs`; TESTING.md owns the commands; exit codes stated.
- AR-007: probes proved by target equality, resolution and sample runs (DEC-012, AC-012); AC-006 narrowed to Vitest and node-test suites.
- AR-008: `scripts/test-catalog/` under `others`; comparison normalization by the move tool's log; trailing `/` in `folder-lines.tsv`.
- Also: test-file definition widened to Python and Go tests (the reviewer's residual risk); runtime group ids renamed.
- Changed: `requirements-doc.md`, `design-spec.md`, `testing-md-proposal.md`, `investigation-notes.md` (R15), `catalog/` (`test_catalog.py`, `build_catalog.py`, `move_list.py`, `reviewed-overrides.tsv`, `assignment.tsv`, `move-list.tsv`, `folder-lines.tsv`, `test-catalog.md`), `probes/catalog_folder_lines.py`.
- Routing: Large / High → `/architecture_reviewer` for ARCH-REV-002.

### SR-007 — Revision after ARCH-REV-002

- Trigger: ARCH-REV-002 (Fail, 9.6/10; AR-001 to AR-008 resolved, DEC-011 accepted): AR-009 (snapshots; phone case-ID guard), AR-010 (library modules counted as probes), AR-011 (two layer-key lists).
- Evidence: R16.
- AR-009: the move tool moves each test's snapshot file; the after-run runs with `CI=true` and requires Vitest's snapshot `added` and `unchecked` to be 0; `caseModulesOf` reads relative sub-paths and both callers resolve them, with a spec case; a reviewed search step for pattern-based path use (design sequence 4), done once now with its result recorded.
- AR-010: DEC-014, the 4 modules move to `autobyteus-web/tests/e2e/helpers/` (`catalog/helper-moves.tsv`); `build_catalog.py` leaves them out. Counts now 3,498 test files and 1,151 moves.
- AR-011: the proposal lists `layerOf`'s 14 keys in order.
- Intended behavior: unchanged; AC-006 and AC-012 sharpened, and DEC-014 is within the founder's direction (approved by the Solution Designer, SR-007).
- Routing: Large / High → `/architecture_reviewer` for ARCH-REV-003.
- Review result (2026-12-13): ARCH-REV-003 passed SR-007 at 10.0/10 with no open finding. The reviewer sent the package to `/implementation_engineer`; no Solution Designer handoff is needed.

### SR-008 — Revision after code review CRR-001 (CR-001 Requirement Gap)

- Trigger: `/code_reviewer` CRR-001 (Fail, 9.5/10) on `0c5c22e231..c699a1095a`, in `code-review-report.md`. CR-001 (High, Requirement Gap): 45 test files of three kinds lie outside REQ-002's definition, so the check cannot see them and "every test belongs to one group" was false. CR-002 and CR-003 are Local Fixes the reviewer holds for the same implementation round.
- Prior status: requirements Approved at SR-007, design Ready (ARCH-REV-003 Pass), implementation round 1 done.
- Evidence: R17 (on `3598dd15a9`): 28 iOS `*Tests.swift`, 4 `*.type-test.ts` (already under `app-sdks` lines), 13 `*.node-test.mjs`; 6 uncovered folders, none with a line above or below; the 13 `node-test` files' 78 tests pass with `node --test` in 0.55 s.
- Decision: DEC-015, widen the definition rather than state exclusions (the founder asked for every test in a feature group). iOS → new group `ios-app` and key `ios`; type tests → `app-sdks` under `package:<dir>`; `node-test` files → `build-release` and key `node-test` (first `layerOf` row).
- Affected: UC-001, UC-005, UC-006; REQ-002 (definition), REQ-005; AC-001 (64 groups), AC-004 (adds `node-test`, type tests and iOS). No change to the moves, the services owner, the plan record or TESTING.md's procedure.
- Changed: `requirements-doc.md` (REQ-002, AC-001, AC-004, DEC-015, Approval, Traceability), `investigation-notes.md` (R17), `design-spec.md` (basis, Terminology, Change Scope, `layerOf` table renumbered to 16 rows, "SR-008 delta", file mapping, Design Walk), `testing-md-proposal.md` (section 2 keys), `follow-ups.md` (the three Sent cells had an extra empty column).
- Approval: by the Solution Designer within the founder's direction (DEC-006, DEC-007); no `Needs user` decision; the founder is told in the conversation.
- Classification: the ticket stays task_size Large, architectural_risk High; the SR-008 delta itself is small and local (one definition, two rows, one group, six lines, no move). Routing per the handoff rules (recorded in `handoff-sr-008.md`).
- Remaining gaps: FU-009 (no script runs the `node-test` files); no iOS run in this ticket (macOS + Xcode simulator; the catalog only places the files).
- Review result (2026-12-13): ARCH-REV-004 failed SR-008 at 9.7/10, Design Impact: AR-012 (28 Android tests still outside the definition), AR-013 (DEC-015 named the key `web-node-test`). Addressed in SR-009.

### SR-009 — Revision after ARCH-REV-004

- Trigger: ARCH-REV-004 (Fail, 9.7/10; category 1 at 7) in `design-review-report.md`: AR-012 (High), AR-013 (Low).
- Evidence: R18. A search of every tracked file by test-framework marker, not by name, finds 28 Android `*Test.kt` files (19 JVM in `app/src/test/`, 9 instrumented in `app/src/androidTest/`; 2 helpers there) and no other missing kind. Totals: 3,573 test files, 715 lines, 0 problems.
- AR-012: DEC-015 applied to Android. The definition gains `*Test.kt` under `autobyteus-android/app/src/{test,androidTest}/`; a new group `android-app` with 2 lines; `layerOf` rows `android-unit` and `android-device` before `ios` and the `package:` walk (18 rows); `isTestFile` and `layerOf` cases include both source sets and both helpers; AC-001 is now 65 groups; the proposal lists the two keys.
- AR-013: DEC-015 now names `node-test`, the first `layerOf` row, as the design and proposal do.
- Affected: REQ-002, REQ-005; AC-001, AC-004; DEC-015. Changed: `requirements-doc.md`, `investigation-notes.md` (R18), `design-spec.md` (basis, Terminology, Change Scope, `layerOf` table, "SR-008 delta", file mapping, Design Walk), `testing-md-proposal.md`.
- Approval: by the Solution Designer within the founder's direction (DEC-006, DEC-007); the same decision applied to more files, no new policy and no `Needs user` decision. The founder is told in the conversation.
- Classification: still Large / High for the ticket; the delta is small and local. Routing per the handoff rules → `/architecture_reviewer` for ARCH-REV-005 (`handoff-sr-008.md`, updated for SR-009).
- Remaining gaps: FU-009; no iOS or Android run in this ticket.
- Review result (2026-12-13): ARCH-REV-005 passed SR-009 at 10.0/10 with no open finding (3,573 test files, 0 uncovered, 0 nested; 18 keys equal across `layerOf`, DEC-015 and the proposal). The reviewer sent the SR-008/SR-009 delta with CR-002 and CR-003 to `/implementation_engineer`; no Solution Designer handoff is needed.

### SR-010 — Revision after code review CRR-003 (CR-004 Design Impact)

- Trigger: API/E2E API-REV-001 (Fail; reports in `b5733333c7`, validated at `ebd6b9df3a`) and the code reviewer's failure-origin review CRR-003 (`843d3ec180`): CR-004 (High, Design Impact) — 18 files get a layer key whose TESTING.md command does not run them; CR-005 to CR-007 are Local Fixes for the same implementation round; the code reviewer withdrew CRR-002's 10/10.
- Prior status: requirements Approved and design Ready at SR-009 (ARCH-REV-005 Pass); implementation round 2 done; CRR-002 Pass.
- Evidence: R19. 13 desktop case modules (each imported by exactly one desktop probe), 4 devkit `application-config-*` files (named only by `test:engine-config`), the devkit template's test (runs only in a starter made by `verify-packed`), plus a 19th the review did not list: the server's release recording tool (`tests/release/`, not selected by `test:unit`, run only by `migrations:record-released`). A prototype of the new script-naming rule changes no other package key.
- Decision: DEC-016. A key's command must run each file listed under it; the rule reads the path first and the runner where the path does not decide it. Case modules → `web-phone-case` or `web-probe-case:<probe>` by their importing probe; a package file named only by a non-`test` script → `package-script:<dir>#<script>`; new rows `server-release-record` and `devkit-template`; the check refuses a case module no probe imports.
- Affected: UC-006; REQ-005 and AC-004 sharpened to REQ-005's stated intent; DEC-016. Changed: `requirements-doc.md`, `investigation-notes.md` (R19), `design-spec.md` (basis, Terminology, DS-002/DS-003, `layerOf` table now 20 rows with the `runners` input, "SR-010 delta", interfaces, file mapping, Design Walk), `testing-md-proposal.md` section 2, `follow-ups.md` (FU-010: the phone probe's silent pass on an unknown case id).
- Approval: by the Solution Designer within the founder's direction; no new scope, no `Needs user` decision. The founder is told in the conversation.
- Classification: still Large / High for the ticket; the delta is local to `scripts/test-catalog/` and TESTING.md's key list. Routing per the handoff rules → `/architecture_reviewer` for ARCH-REV-006, then implementation (with CR-005 to CR-007), source review and API/E2E again.
- Remaining gaps: FU-009, FU-010; no iOS or Android run in this ticket.
- Review result (2026-12-13): ARCH-REV-006 failed SR-010 at 9.8/10, Design Impact: AR-014 (`web-probe-case`'s command does not run modules a probe gates behind `--settings`, `--voice-input` or `--cases`; AC-004 checked an import, not a run). Addressed in SR-011.

### SR-011 — Revision after ARCH-REV-006

- Trigger: ARCH-REV-006 (Fail, 9.8/10; category 7 at 8) in `design-review-report.md`: AR-014 (Medium, Design Impact).
- Evidence: R19 extended: the three gates (`turn-failure-desktop-probe.mjs:52-53,242-245`, `projects-feature-probe.mjs:41,816-817`, `delegated-launch-defaults-probe.mjs:1720,1753,1756`), the two probes that run all cases by default, and case ids defined in forms no single pattern reads.
- AR-014: each non-phone case module declares one `// test-catalog-run: <arguments>` line; `runnersIn` reads it; the key is `web-probe-case:<probe> <arguments>` with the command `node <probe> <arguments>` exactly (the "`test:e2e:<name>` runs the same" alternative is dropped); the check refuses a non-phone case module with zero or two lines; the design lists the 13 values known at `843d3ec180`; AC-004's case proof is a run (case ids in the probe's results) or a read gate the declared arguments satisfy.
- Affected: REQ-005 (unchanged text), AC-004, DEC-016. Changed: `requirements-doc.md`, `investigation-notes.md` (R19), `design-spec.md` (row 9, runners, "SR-010 delta", interfaces, Design Walk), `testing-md-proposal.md` section 2.
- Approval: by the Solution Designer within the founder's direction; no `Needs user` decision; the founder is told.
- Classification: still Large / High; routing → `/architecture_reviewer` for ARCH-REV-007 (`handoff-sr-010.md`, updated for SR-011).
- Review result (2026-12-13): ARCH-REV-007 passed SR-011 at 10.0/10 with no open finding (all 13 declared run arguments satisfy their probes' parsers; the phone probe has no gated modules). The reviewer sent the SR-010/SR-011 delta with CR-005 to CR-007 to `/implementation_engineer`; no Solution Designer handoff is needed.
