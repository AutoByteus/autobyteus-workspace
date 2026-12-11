# API/E2E Revision Record

One canonical file across rounds. The latest coverage investigation and execution coverage report remain authoritative; this file records the baseline and each round's delta.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code Reviewer, `code-review-report.md` CRR-002 (`Pass`, 10/10, Targeted Delta Review), API/E2E round 1 | design SR-001..SR-012; ARCH-REV-001..ARCH-REV-009; implementation IR-003; code review CRR-001, CRR-002 | N/A | `Fail` / 74% |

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
