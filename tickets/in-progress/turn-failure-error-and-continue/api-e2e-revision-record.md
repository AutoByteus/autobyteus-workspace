# API/E2E Revision Record

One canonical file across rounds. The latest coverage investigation and execution coverage report remain authoritative; this file records the baseline and each round's delta.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code Reviewer, `code-review-report.md` CRR-002 (`Pass`, 10/10, Targeted Delta Review), API/E2E round 1 | design SR-001..SR-012; ARCH-REV-001..ARCH-REV-009; implementation IR-003; code review CRR-001, CRR-002 | N/A | `Fail` / 74% |
| API-REV-002 | Code Reviewer, `code-review-report.md` CRR-006 (`Pass`, 10/10), API/E2E round 2 | design SR-013, SR-014 (stopped Org units, CR-006..CR-008); implementation IR-004, IR-005; code review CRR-003..CRR-006 | `Fail` / 74% (API-REV-001) | `Fail` / 86% |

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
