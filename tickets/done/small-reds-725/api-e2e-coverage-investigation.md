# API/E2E Coverage Investigation — small-reds-725, Round A

## Meta

- Requirements: `requirements-doc.md` (Round A; REQ-A1 (RC-13 only), A1b, A2, A3, A4, AX, AY; DEC-A1..A5). Design: `design-spec.md`. Implementation: `implementation-handoff.md` (IR-001), one commit `056f117a23` on `cea3d26c5b` (work on `4a8c53c0f4`, rebased onto 710's merge).
- Design review / code review: `N/A — not applicable` (direct, Medium/Low). API/E2E revision `API-REV-001`, round 1.

## Reuse (reusing-test-results.md)

- The implementation's results ran on `4a8c53c0f4`. After the rebase it reran where the two sides meet: its 16 changed non-gated files plus 710's `file-provider.preserve.test.ts` (17/17) and the typecheck (`IMP-99-*`). 710 changed `mcp-server-management` and `persistence/file/store-utils.ts`, which none of this round's tests exercise.
- So these stand and are reused:
  - A4: N1 6/6, the whole unit suite 1163 files and 9690 tests, the throw probe.
  - A2: the fake-GitHub cells 7 pass / 6 skip, and a control red without the wait.
  - A3: RSM-01..07.
  - A1b: probe test 4/4, live-refresh 10/10 at load 38.
  - Typecheck at baseline.

## Review Findings

- **A2:** `openTeamStream` awaits `waitConnected`; both Team cells use it. Sound (the CM-461 rule).
- **A3:** the screenshots confirm the switch works. RSM-02 and RSM-03 show autobyteus-727's "connection to the node was lost while sending" banner after a delivered and answered message; RSM-01 (Team) has none (`rsm02-direct-after-switch-live.png`, `RSM-01-after-switch-live.png`). That is product, already filed as 727, not this round's.
- **RC-13 (REQ-A1, AC-A1): finding F-01.**
  - The fix moves both launch counts before `alpha.start()`, so a launch from 638's boot restore and a launch from the remote reply both count.
  - Boot restore brings back the runs a person started **that were running when the node stopped** (`running-run-restorer.ts:17-26`).
  - With the counts before the start, both cases pass whichever path wins:
    - "each remote run replies; the reply restores its coordinating root on alpha";
    - 247 AC-304 cold, "the Team link alone restores alpha's Team root and wakes the lead".
  - When the boot restore wins (the case the round saw under load), neither the reply wake nor the Team-link wake is exercised, yet the case passes. The handoff says so itself: "'by the Team link alone' holds only when the reply comes first".
  - The race is kept, and what the case proves now depends on it. It can no longer detect a regression in the reply or Team-link wake (Preserved: "each suite's assertions of current product behavior"; REQ-A1: "make that wait load-safe", not "accept either path").
  - The file was not run at all.

## Planned Cases

| Case | Criteria | Kind | Steps |
| --- | --- | --- | --- |
| API-R1 | AC-A2, AC-A3, AC-A1b, AC-A4, AC-AZ | Reused | IMP-A2-01/02, IMP-A3-01, IMP-A1b-01/02, IMP-A4-01..04, IMP-99-* |
| API-01 | AC-A3 (product answer) | Review | A3 screenshots |
| API-02 | AC-A1 (RC-13) | Review | the RC-13 diff against `running-run-restorer.ts` |
| API-03 | AC-A1 (RC-13 run) | Next Round | the whole two-server file at load ≤ 20, after F-01 is fixed. A run now would exercise the version that cannot fail on the wake path. It also needs a fresh build and `test:integration:prepare`, and the load was 45 at 19:01 |

## Decision

- Proceed: execution of API-03 deferred to the next round; F-01 goes to `/code_reviewer`.
