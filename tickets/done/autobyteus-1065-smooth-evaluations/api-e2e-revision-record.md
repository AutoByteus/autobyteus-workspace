# API/E2E Revision Record

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | `/implementation_engineer`, `implementation-handoff.md`, 1 | IR-001; SR-001 to SR-005 | N/A | Fail / 86% |
| API-REV-002 | The user, 2027-01-01, on which runtimes and models count (`SR-006`, `DEC-007`) | IR-001; SR-001 to SR-006 | Fail / 86% | Pass / 94% |
| API-REV-003 | `/implementation_engineer`, IR-002, round 2 | IR-002; SR-007, SR-008 (`DEC-008`) | Pass / 94% | Pass / 94% |

## Revision Entries

### API-REV-001 — Baseline: AC-008 fails on Grok

- Triggering role, report path, and round: `/implementation_engineer`, `implementation-handoff.md`, round 1
- Triggering finding or case IDs: RT-03
- Related revision IDs: IR-001; SR-001 to SR-005
- Why recorded: first completed validation result
- Coverage decisions or durable test paths changed: none; existing tests judged still valid, IMP results reused
- Cases added: API-01, E2E-01 to E2E-04, RT-01 to RT-04, R-01 to R-07 (reused)
- Commands, environment, fixture: see the execution report's environment rows and Cases

#### Prior Failure Resolution

None.

- Canonical artifacts: `api-e2e-coverage-investigation.md`, `api-e2e-execution-coverage-report.md`,
  `api-e2e-test-progress.md`, `follow-ups.md` (FU-002, FU-003), `evidence/api-e2e/`
- Prior result and confidence: N/A
- Current result and confidence: Fail, 86%
- New or remaining failure IDs: RT-03 (AC-008)
- Recommended owner: Solution Designer (`Design Impact`), after failure-origin review
- Remaining risks, blocked evidence, or untested scope: DeepSeek runtime; BS-L1 and BS-D1 (test vault); Linux,
  Windows, Intel Mac, Docker node

### API-REV-002 — The user's decision, and the real evaluation on Opus 5.6 high

- Triggering role, report path, and round: the user, directly to API/E2E after the `API-REV-001` result, round 1
- Triggering finding or case IDs: RT-03 / AC-008; AC-010
- Related revision IDs: IR-001; SR-001 to SR-006 (`DEC-007`); CRR-001
- Why recorded: the user changed what this ticket has to prove and on what. Claude, Codex and Gemini are the runtimes
  that have to work, not Grok. A real test of agent package creation or evaluation runs on Claude Opus 5.6 with high
  effort, and when it passes the requirement is fulfilled. His words are in the execution report.
- Coverage decisions or durable test paths changed: none
- Cases added, changed, removed, or rechecked: E2E-03 rerun on Opus 5.6 high (evaluator and tested agents): `Pass`,
  without intervention. The first run on Sonnet 5 and Haiku no longer counts as proof for this team. RT-03 keeps its
  observed `Fail` and no longer counts
- Commands, environment, fixture: `probes/evaluation-run.mjs` now starts the evaluator on `claude-opus-5-6` with
  `reasoning_effort: high`; the request names the same for the tested agent; app built again from `a0a21bff85`, skill
  from `cb108ce`

#### Prior Failure Resolution

| Prior Case / Failure Reference | Previous Classification | Current Resolution | Case IDs Now Proving It |
| --- | --- | --- | --- |
| RT-03 / AC-008 on Grok | `Design Impact` | Not required (`DEC-007`); no software change; the late record is FU-004 | AC-008 on the required runtimes: RT-01, RT-02, RT-04, R-07 |

- Canonical artifacts: execution report, investigation, `follow-ups.md` (FU-003 withdrawn), `evidence/api-e2e/E2E-03-opus-*`
- Prior result and confidence: Fail, 86%
- Current result and confidence: Pass, 94%
- New or remaining failure IDs: none
- Recommended owner: none
- Remaining risks, blocked evidence, or untested scope: Grok gap and DeepSeek unchecked (both not required); BS-L1 and
  BS-D1 (test vault); Linux, Windows, Intel Mac, Docker node; no durable test of the two scripts

### API-REV-003 — AC-013: a Grok call is recorded when it starts

- Triggering role, report path, and round: `/implementation_engineer`, `implementation-handoff.md` (IR-002), round 2
- Triggering finding or case IDs: REQ-012 / AC-013, the user's decision to close the RT-03 gap in this ticket
- Related revision IDs: IR-002; SR-007, SR-008; CRR-001
- Why recorded: a second implementation round added a criterion; AC-001 to AC-012 stand on `API-REV-002`
- Coverage decisions or durable test paths changed: none; IR-002's unit tests are valid
- Cases added, changed, removed, or rechecked: R-08 (reused), GK-01 to GK-06 added, RT-03 rerun: all `Pass`
- Commands, environment, fixture: new probes `converter-diff.mjs`, `grok-start.mjs`, `run-grok-start.sh`; built server
  of `a9c5fef298`; real Grok 2.0.31, `grok-4.7`, the user's sign-in under a throwaway `HOME`

#### Prior Failure Resolution

| Prior Case / Failure Reference | Previous Classification | Current Resolution | Case IDs Now Proving It |
| --- | --- | --- | --- |
| RT-03 / AC-008 on Grok | `Design Impact`; then not required (`DEC-007`) | Fixed (IR-002) for runs without approval | RT-03 rerun, GK-02 to GK-04 |

- Canonical artifacts: execution report, investigation, progress log, `evidence/api-e2e/GK-*`,
  `RT-03-round2-grok-instance.txt`
- Prior result and confidence: Pass, 94%
- Current result and confidence: Pass, 94%
- New or remaining failure IDs: none
- Recommended owner: none
- Remaining risks, blocked evidence, or untested scope: Grok's message order with a later CLI; a refusal by Grok's own
  rules or hooks; the Grok card not looked at in the window; DeepSeek not run live; BS-L1 and BS-D1 (test vault); Linux,
  Windows, Intel Mac, Docker node; no durable test of the two scripts

