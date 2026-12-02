# API/E2E Revision Record — agy-background-gate-701

The latest coverage investigation and execution coverage report are authoritative.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Implementation engineer, `implementation-handoff.md` (IR-002), round 1 | SR-001..SR-003, IR-001, IR-002 | N/A | **Fail** / 86.3% |
| API-REV-002 | Implementation engineer IR-003 (Local Fix for CRR-001 F-01/CR-002) | CRR-001, IR-003 | Fail / 86.3% | Pass / 94.5% |

## Revision Entries

### API-REV-001 — Claude gate green again; AGY gate fails its full-time check with the rule intact

- Triggering role, report path, and round: implementation engineer, `tickets/in-progress/agy-background-gate-701/implementation-handoff.md` (IR-002).
- Cases:
  - API-01: Claude gate, Pass.
  - API-02: AGY gate, Fail (F-01).
  - API-R1: reused IMP-01, IMP-02, IMP-09, IMP-10 and IMP-12.
  - API-03: review, Pass.
- Coverage changed by API/E2E: none.
- New failure ID: **F-01**. The AGY gate's "daemon ran its full time" check measures from the copy's idle, not from the daemon's start, so it fails when AGY takes more than 15 s after starting the daemon to end its turn (164 124 < 165 000; the daemon ran 180 s, per AGY's own record).
- Recommended owner: `/code_reviewer` for failure origin. Preliminary: `Local Fix` (test).
- Verdict on the rule: it works on live AGY and live Claude.

### API-REV-002 — the AGY gate's full-time check measured from the launch; green twice

- Trigger: IR-003 (code `833f8040bb`).
- Cases:
  - API-02 round 2: Pass, `launchToTaskEndMs` 186 917.
  - API-02b: Pass, 184 552.
  - Reused: API-01 (only the Claude header changed), and IMP-02/09/10/12/13 (the reds fail before the changed assertion).
- Prior failure resolution: F-01 is resolved. Both runs show the old idle anchor would have failed again (160 118 and 162 125), and the launch anchor passes with a margin of about 20 s.
- Coverage changed by API/E2E: none.
- Result: Pass, 94.5%. Owner: delivery engineer.
