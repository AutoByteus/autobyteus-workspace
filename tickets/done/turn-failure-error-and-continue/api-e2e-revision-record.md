# API/E2E Revision Record

One canonical file across rounds. The latest coverage investigation and execution coverage report remain authoritative; this file records the baseline and each round's delta.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code Reviewer, `code-review-report.md` CRR-002 (`Pass`, 10/10, Targeted Delta Review), API/E2E round 1 | design SR-001..SR-012; ARCH-REV-001..ARCH-REV-009; implementation IR-003; code review CRR-001, CRR-002 | N/A | `Fail` / 74% |
| API-REV-002 | Code Reviewer, `code-review-report.md` CRR-006 (`Pass`, 10/10), API/E2E round 2 | design SR-013, SR-014 (stopped Org units, CR-006..CR-008); implementation IR-004, IR-005; code review CRR-003..CRR-006 | `Fail` / 74% (API-REV-001) | `Fail` / 86% |
| API-REV-003 | Code Reviewer, `code-review-report.md` CRR-008 (`Pass`, 10/10), API/E2E round 3 | design SR-015, DEC-021 (B), ARCH-REV-013; implementation IR-006; code review CRR-007, CRR-008 | `Fail` / 86% (API-REV-002) | `Pass` / 95% |

## Revision Entries

### API-REV-001 — Baseline: the real-stack proof of Continue and Switch and continue, with a failing stopped Org

- Triggering role, report path, and round: Code Reviewer, `tickets/in-progress/turn-failure-error-and-continue/code-review-report.md` (CRR-002), API/E2E round 1.
- Triggering finding or case IDs: the review's residual risks, asked for on a real stack: Team member and Org unit Continue and Switch and continue after a stop and after a server restart (PRB-002, AC-012 (b), AC-013, AC-016 (b)); two-client races (AC-008, AC-015); the refused-switch form; ARCH-REV-009's named residual; and what implementation did not run (real Codex and Claude, a native run through a built server, UL-16, `test:electron`, the phone probe, a real phone, a large-Team read measurement).
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: design SR-012 (authoritative for dependencies), ARCH-REV-009, IR-003 (implementation checks IMP-33..IMP-45), CRR-002 (C-14).
- Why this baseline or coverage/execution revision was recorded: first API/E2E round of the ticket.
- Coverage decisions or durable test paths changed: added `autobyteus-server-ts/tests/e2e/run-events/turn-failure-continue-built-server.e2e.test.ts` (18 tests, gate `RUN_TURN_FAILURE_CONTINUE_E2E=1`): Team member live, stopped and restarted, Switch and continue; a stopped and a running Org; two-client Continue and Continue-vs-Switch races; a typed message after a failure; the refused switch; native AutoByteus failures; ARCH-REV-009's residual; QR-001 text; no usable model. Stale-assertion search found nothing to rewrite (API-47). The existing gated `agy-failure-transport.e2e.test.ts` is stale for its Team and Org scope cases (pre-existing, `FU-007`); not edited.
- Cases added, changed, removed, or rechecked: API-01, API-10, API-11, API-12, API-13 (Fail), API-13b (Fail), API-13c/13d (controls, Pass), API-14, API-15, API-16, API-17, API-17b, API-18, API-19, API-20, API-21 (out of scope), API-46 (UL-16, Pass), API-47; reused IMP checks (API-02). `Next Round`: API-30..33, API-40, API-41, API-42, API-44, API-48.
- Commands, environment, fixture, or broader-validation delta: built-server suite on a built `dist/app.js` per test with scripted Codex / LM Studio / AGY, `env -i`; whole file run 20: `Tests 5 failed | 13 passed (18)`; the five Org tests rerun alone in run 21 with the node's log in the failure message (no thrown error was logged: the refusals are returned outcomes); UL-16 with the test vault's Anthropic key only. The fix-dependent whole-suite and browser runs were not started against code that must change.

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md` (case ID mapping, inventory rows, ambiguities), `api-e2e-execution-coverage-report.md` (all sections), `api-e2e-test-progress.md`, `follow-ups.md` (FU-007), `evidence/API-*`.
- Prior result and confidence (`N/A` for `API-REV-001`): N/A
- Current result and confidence: `Fail`, overall 74% (no category at or above 90%).
- New or remaining failure IDs: API-13 (`TFC-04`, `04d`, `04e`, `04f`), API-13b (`TFC-04b`). API-21 is out of scope (`FU-007`).
- Recommended owner: API-13 implementation engineer (`Local Fix`); API-13b Solution Designer (`Design Impact`); both through the Code Reviewer's failure-origin review.
- Remaining risks, blocked evidence, or untested scope: phone bundle on a real node, the whole phone probe, whole server E2E, the fresh-start build, real Claude and Codex, the large-Team read (all `Next Round`); AC-016 (b) on a real stack; ARCH-REV-009's exact window (agreement observed in 6 of 6 reachable runs); a real phone (user only); macOS / Docker release steps (not testable here).

### API-REV-002 — Round 2: the stopped-Org fixes proven, the phone and a real Claude added, two product failures remain

- Triggering role, report path, and round: Code Reviewer, `tickets/in-progress/turn-failure-error-and-continue/code-review-report.md` (CRR-006, `Pass`, 10/10), API/E2E round 2. The request: rerun the API-REV-001 cases and the rest of the plan on head `db5d6c7a56` (product source `5515538c62`). Tested at worktree HEAD `5ada810fc6` (documents on top of that source); the round's tests are committed in `8001605b71`.
- Triggering finding or case IDs: the round-1 failures API-13 (`TFC-04`, `04d`, `04e`, `04f`) and API-13b (`TFC-04b`), fixed by IR-004 (CR-006..CR-008) and IR-005; the round-1 `Next Round` list (API-30..API-33, API-40, API-41, API-42, API-44, API-48).
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-013 and SR-014, IR-004, IR-005, CRR-003..CRR-006.
- Why this revision was recorded: the round-1 failures were fixed upstream and review passed; the round proves the fixes on a real stack and runs what round 1 deferred.
- Coverage decisions or durable test paths changed:
  - `autobyteus-server-ts/tests/e2e/run-events/turn-failure-continue-built-server.e2e.test.ts`: 18 → 25 tests (`TFC-04h`, `04i`, `04j`, `04k`, `TFC-13`, `TFC-14` live Claude, `TFC-15` large Team).
  - New `autobyteus-web/tests/e2e/mobile-turn-failure-cases.mjs` (`MSP-83-1..6`), wired into `mobile-shell-probe.mjs`.
  - Three existing tests this ticket made untrue were rewritten: `autobyteus-native-long-turn-live-built-server.e2e.test.ts` LT90-E2E-003, `native-model-handover-built-server.e2e.test.ts` MH-01, `runtime-switch-native-built-server.e2e.test.ts` RS-10.
  - The scripted Codex fixture `tests/fixtures/codex-usage-limit-app-server.mjs` made turn ids unique across processes.
  - Project document `TESTING.md` (Fresh-start build section): the Linux desktop job's steps and the setup a local clone needs.
- Cases added, changed, removed, or rechecked:
  - Rechecked, now `Pass`: API-13 (`TFC-04`, `04d`), API-13a (`04e`, `04f`), API-13b (`04b`).
  - Added: API-12b (`TFC-13`), API-13e (`04i`, `04j`), **API-13f (`04h`, `04k`, `Fail`)**, API-30 (`MSP-83-1`), **API-30b (`MSP-83-2`, `Fail`)**, API-30c (`MSP-83-3`), API-31 (`MSP-83-4`), API-32 (`MSP-83-5`), API-33 (`MSP-83-6`), API-44 (`TFC-14`), API-48 (`TFC-15`), API-45 (the gated scripted family), API-54 (desktop probe rerun), API-40 and API-41 (whole suites, judged by cause), API-42 (fresh-start build).
  - Rerun: API-01, API-02 (own typecheck; the rest reused), API-21 (rerun on the changed Team and Org handlers: the same 10 pass, 14 fail as round 1, FU-007), API-46 (scripted UL; UL-16 live router).
  - Removed: none.
- Commands, environment, fixture, or broader-validation delta:
  - Built-server suite `CMD-TFC` (final whole-file run at HEAD: 25 tests, 22 pass and 2 fail, with `TFC-14` on; `TFC-15` run alone and passed).
  - The phone probe: the six-case run and the whole probe (134 `Pass`).
  - Whole server E2E (`Tests 5 failed | 679 passed | 961 skipped`).
  - The gated scripted family on HEAD and the clean base `5fb7eccc55`.
  - A real Claude through the test vault (`TFC-14`, UL-16).
  - Fresh clone build (API-42: every step of the Linux ARM64 job that can run here passes; three setup omissions of mine were fixed on the way; the node units need a non-root user; the Docker clean-image step is `Not Tested`).
  - Environment: Linux aarch64 container as root, no `ffmpeg`, no `sqlite3`, no Docker; the vault holds an Anthropic key only.

#### Prior Failure Resolution

| Prior Failure | Resolution |
| --- | --- |
| API-13 `TFC-04`, `04d` (a stopped Org's direct unit Continue, with and without restart) | `Resolved`: `Pass` on `5515538c62` (IR-004) |
| API-13 `TFC-04e`, `04f` (a stopped Org's Team-unit member Switch and continue) | `Resolved`: `Pass` |
| API-13b `TFC-04b` (a stopped Org's rows read Error from the server) | `Resolved`: `Pass`; the phone shows the unit's row `error` too (API-30c) |
| API-21 (the stale `agy-failure-transport` suite, FU-007) | `Not resolved, out of scope`: the same 14 Team and Org cases fail with the same message after the Team and Org handlers changed; `FU-007` stays open, it is older than this ticket |

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md` (meta, inventory, case ID mapping, durable coverage, Not Tested, ambiguities), `api-e2e-execution-coverage-report.md` (rewritten for the round), `api-e2e-test-progress.md`, `follow-ups.md` (FU-016, FU-017), `evidence/API-*`.
- Prior result and confidence: `Fail`, 74% (API-REV-001).
- Current result and confidence: `Fail`, overall 86% (final categories: proof 82, directness 92, realism 87, environment 85, failure and recovery 85, user surface 80, durable coverage 90).
- New or remaining failure IDs: API-13f (`TFC-04h`, `TFC-04k`: AC-012 and AC-013 for an Org's direct unit's Switch and continue) and API-30b (`MSP-83-2`: the phone's collapsed Team row, REQ-004, SR-008 walk 1, VIS-016).
- Recommended owner: both `Local Fix` (implementation engineer), API-13f `Design Impact` if the switch was designed standalone-only, API-30b with the Solution Designer for the premise; the Org's own row (API-30c) is an ambiguity for the Solution Designer. All through the Code Reviewer's failure-origin review.
- Remaining risks, blocked evidence, or untested scope: a real phone and a real Codex (user-only); macOS, Docker, signing and clean-image steps (`Not Tested`); the media cases that need `ffmpeg` (MSP-89..92, 114) and the other container-bound reds (FU-017); eight gated scripted reds on the clean base (FU-016); ARCH-REV-009's exact window.

### API-REV-003 — Round 3: the two round-2 product failures resolved, the Org row proven on three surfaces, an Org unit's switch and an archived Org's unit added

- Triggering role, report path, and round: Code Reviewer, `tickets/in-progress/turn-failure-error-and-continue/code-review-report.md` (CRR-008, `Pass`, 10/10 on IR-006), API/E2E round 3. The request: run round 3 on head `392a0f1877` (product source `84c86ccc0f`; my tests in `8001605b71` untouched). Tested at worktree HEAD `e5e34eff72` / `6f7564f13e` (documents only on top of the product source).
- Triggering finding or case IDs: the round-2 failures API-13f (`TFC-04h`, `TFC-04k`: Switch and continue for an Org's direct unit) and API-30b (`MSP-83-2`: the phone's collapsed Team row), and the Org-row ambiguity (API-30c), fixed or settled by SR-015: `CR-010` (an Org unit's standing comes from its Org), `CR-011` (the phone holds every shown run's state), `DEC-021` (B) (the Org's own row reads Error). The reviewer asked for a built-server case for Model Routing's automatic switch of an Org agent unit, and named the missing browser check of the desktop's Org row as a residual risk.
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-015, ARCH-REV-013, IR-006 (checks IMP-63..IMP-75), CRR-007, CRR-008.
- Why this revision was recorded: the failures were fixed upstream and review passed; the round proves the fixes on a real stack, adds the cases SR-015 makes possible, and reruns every check the SR-015 files reach.
- Coverage decisions or durable test paths changed:
  - `autobyteus-server-ts/tests/e2e/run-events/turn-failure-continue-built-server.e2e.test.ts`: 25 → 28 tests (`TFC-16` Model Routing switches an Org's direct unit; `TFC-17` an archived Org's unit is refused; `TFC-18` the feed's Org entry while one unit works and another has failed); `TFC-13` now reads `availableAgentRuntimes` before its Settings save (a race found by a whole-file run).
  - `autobyteus-web/tests/e2e/mobile-turn-failure-cases.mjs`: `MSP-83-3` asserts the Org row (five states plus after Continue); `MSP-83-2`'s collapsed-row assertion is unchanged and now passes.
  - `autobyteus-web/tests/e2e/turn-failure-desktop-probe.mjs`: `TF-D-07` (the Org row on the desktop).
  - Project document `TESTING.md`: the Server E2E rows say `pnpm test:e2e` is a repository-root script. No fixture changed this round.
- Cases added, changed, removed, or rechecked:
  - Rechecked first, now `Pass`: API-13f (`TFC-04h`, `TFC-04k`), API-30b (`MSP-83-2`).
  - Added: API-13g (`TFC-16`), API-13h (`TFC-17`), API-13i (`TFC-18`), API-54b (`TF-D-07`); extended: API-30c (`MSP-83-3`).
  - Rerun on the round-3 head: API-01, API-02 (own typechecks; the implementation's unit, integration, web, guard, mutation and module-graph rows reused), API-10..API-20 (the whole TFC file), API-21, API-30..API-33, API-44, API-45, API-46, API-54, API-40, API-41.
  - Reused: API-42 (no build input changed), API-48 (`TFC-15`, the read path is unchanged), API-47 (the whole-suite runs are the check).
  - Removed: none.
- Commands, environment, fixture, or broader-validation delta:
  - Built-server file: final whole-file run `Tests 27 passed | 1 skipped (28)` with the live-Claude gate (TFC-15 gate off). Before it: a first whole run 26 passed, 1 skipped, 1 failed (`TFC-18`, my own over-strict assertion, corrected); a second whole run 26 passed, 1 skipped, 1 failed (`TFC-13`, the catalog race, fixed in the test); `TFC-13` three alone-runs pass.
  - Phone cases: six-case run Pass; desktop probe TF-D-01..TF-D-07 Pass; UL scripted 17 passed + 1 skipped, UL-16 live router passed alone.
  - The gated scripted family on this head (21 files): the same eight FU-016 tests red as on the clean base, all else green (MH-01 and RS-10 pass).
  - Whole server E2E from the repository root: `Test Files 3 failed | 149 passed | 196 skipped (348)`, `Tests 4 failed | 680 passed`: the five container reds of FU-017 and nothing else (LT90-E2E-003 passes). Whole phone probe: 141 cases, 136 `Pass`; the five `ffmpeg` cases fail (FU-017); `MSP-83-1..6` and `unknownBrowserErrors 0`.
  - Environment: Linux aarch64 container as root, no `ffmpeg`, no `sqlite3`, no Docker; the vault holds an Anthropic key only.
  - One slip of mine: the first API-40 attempt used `pnpm test:e2e` inside `autobyteus-server-ts`; the script is the repository root's. Round 2's evidence header (`API-40-server-e2e-whole.log`) also gives `cd autobyteus-server-ts` as the working directory, which is imprecise for the same reason; the round-3 evidence header gives the repository root.

#### Prior Failure Resolution

| Prior Failure | Resolution |
| --- | --- |
| API-13f `TFC-04h`, `TFC-04k` (an Org's direct unit's Switch and continue, stopped and running: `switch_refused`, "the run's record was not found") | `Resolved`: `Pass` on `84c86ccc0f` (`CR-010`, `standingOf`); `TFC-16` adds the automatic switch and `TFC-17` the archived Org |
| API-30b `MSP-83-2` (the phone's collapsed Team row read `offline`) | `Resolved`: `Pass` (`CR-011`); `collapsedLive` and `collapsedStopped` read `error` |
| API-30c (the phone's Org row read `offline`; ambiguity) | `Resolved` by `DEC-021` (B): the Org row reads Error on the feed (`TFC-18`), on the phone (`MSP-83-3`) and on the desktop (`TF-D-07`) |
| API-21 (the stale `agy-failure-transport` suite, FU-007) | `Not resolved, out of scope`: the same 14 Team and Org cases fail with the same message; none of the three files changed this round is on that path; `FU-007` stays open |
| API-45's eight tests red on the clean base (FU-016) | `Not resolved, out of scope`: the same eight, with the same messages |
| API-40 / API-41 container-bound reds (FU-017) | `Not resolved, out of scope`: the same five server E2E tests and five `ffmpeg` phone cases fail in this container; the clean base fails the same server tests (round 2) |

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md` (meta, changed behavior, inventory, planned cases, mapping, durable coverage, ambiguities), `api-e2e-execution-coverage-report.md` (rewritten for the round), `api-e2e-test-progress.md`, `evidence/API-*round3*`.
- Prior result and confidence: `Fail`, 86% (API-REV-002).
- Current result and confidence: `Pass`, overall 95% (final categories: proof 97, directness 97, realism 95, environment 93, failure and recovery 95, user surface 95, durable coverage 95; post-repository 91%)
- New or remaining failure IDs: none in scope. Out of scope and unchanged: FU-007 (API-21's 14 cases), FU-016 (API-45's eight), FU-017 (API-40's five and API-41's five).
- Recommended owner: `N/A` (`Pass`: proportional test-code review of the durable test code by the Code Reviewer)
- Remaining risks, blocked evidence, or untested scope: a real phone and a real Codex (user-only); macOS, Docker, signing and clean-image steps (`Not Tested`); the media cases that need `ffmpeg` (MSP-89..92, 114) and the other container-bound reds (FU-017); eight gated scripted reds on the clean base (FU-016); the stale `agy-failure-transport` suite (FU-007); ARCH-REV-009's exact window; the Definitions view's Org dot (FU-018) is not covered by DEC-021 and was not asserted.
