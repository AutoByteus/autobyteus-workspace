# API/E2E Revision Record — autobyteus-840

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | implementation engineer / `implementation-handoff.md` / 1 | SR-001, IR-001 | N/A | Pass / 95.7% |
| API-REV-002 | code reviewer / `code-review-report.md` / 2 | SR-002…SR-007, IR-005, CRR-001 | Pass / 95.7% (part 1) | Pass / 94.6% (parts 2–4) |

## Revision Entries

### API-REV-001 — Part 1 "Restart now": baseline, proven on a real PC

- Triggering role, report path, and round: implementation engineer, `implementation-handoff.md`, round 1
- Triggering finding or case IDs: FU-792-14
- Related revision IDs: SR-001, IR-001
- Why recorded: first completed result
- Coverage decisions or durable test paths changed: none added or changed by API/E2E
- Cases added: API-840-01…06
- Commands, environment, fixture, or broader-validation delta: probes on the founder's PC (approved by him 2026-12-14) and in Electron on the Mac; one real restart

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: investigation, execution report, test progress log, evidence
- Prior result and confidence: N/A
- Current result and confidence: Pass, 95.7%
- New or remaining failure IDs: none
- Recommended owner: delivery engineer
- Remaining risks or untested scope: the button and failure line on an installed build with the fix (next beta, FU-792-11 step 2)

### API-REV-002 — Parts 2, 3 and 4: build runs and the real Windows PC

- Triggering role, report path, and round: code reviewer, `code-review-report.md`, round 2
- Triggering finding or case IDs: CRR-001 Pass (CR-1 Low, open); 840-F3, 840-F4
- Related revision IDs: SR-002…SR-007, IR-005, CRR-001
- Why recorded: first result for parts 2–4; closes API-REV-001's residual
- Coverage decisions or durable test paths changed: none added or changed by API/E2E
- Cases added: API-840-07…15
- Commands, environment, fixture, or broader-validation delta: Desktop Release run 49274491169 and Server Docker run 49274497012 on `51c036ad56`; the built installer on the founder's PC (with his clicks: install, "Restart now", two permission prompts); the WSL tests on real Linux

#### Prior Failure Resolution

None. API-REV-001's residual ("Restart now" not pressed on a build with the fix) is closed by API-840-15.

- Canonical artifacts and sections updated: investigation (rewritten for round 2), execution report (rewritten for round 2), test progress log, evidence, `follow-ups.md` (FU-840-04)
- Prior result and confidence: Pass, 95.7% (part 1)
- Current result and confidence: Pass, 94.6%
- New or remaining failure IDs: none
- Recommended owner: code reviewer (proportional test-code review), then delivery
- Remaining risks or untested scope: the server update following an app update (next published beta); the WSL image tests are run by no script (FU-840-03)
- Cleanup: temporary remote branch `e2e/840-parts-2-4-build` and worktree `/private/tmp/ab840-build` removed
