# API/E2E Revision Record — small-reds-725

| Revision ID | Trigger | Prior | Current |
| --- | --- | --- | --- |
| API-REV-001 | Implementation engineer IR-001 (Round A) | N/A | **Fail** / 83.1% |

## API-REV-001

- Cases:
  - API-R1: A2, A3, A1b, A4 and the typecheck reused.
  - API-01: A3 screenshots read (727's banner confirmed in RSM-02).
  - **API-02: RC-13 review, Fail (F-01).**
  - API-03: the A1 run, Next Round.
- **F-01:** RC-13's launch counts moved before `alpha.start()` accept a launch by 638's boot restore, so the reply wake and the 247 AC-304 Team-link wake can pass unexercised.
- Owner: `/code_reviewer` for failure origin. Preliminary: `Local Fix` (or `Design Impact` if RC-13 must model running roots).
