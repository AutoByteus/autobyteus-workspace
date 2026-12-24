# API/E2E Revision Record

The coverage investigation and execution coverage report are the current truth.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code reviewer / `code-review-report.md` / round 1 | `SR-008`, `IR-002`, `CRR-001` | N/A | Fail / 76% |
| API-REV-002 | Code reviewer / `code-review-report.md` / round 2; Solution Designer / `DEC-011` | `SR-009`, `IR-003`, `CRR-003` | Fail / 76% | Blocked (`DEC-009`) / 84% |

## Revision Entries

### API-REV-001 — First validation of messages to a busy agent

- Triggering role, report path, and round: code reviewer, `code-review-report.md` (Pass), round 1
- Triggering finding or case IDs: `CR-001` (the three groups it names were run, `E-01`, `E-02`)
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: `SR-008`
  (`SR-007`, `SR-008` were added during the round), `IR-002`, `CRR-001`
- Why this baseline or coverage/execution revision was recorded: first completed result
- Coverage decisions or durable test paths changed: two new suites (AutoByteus, Claude loopback), Grok busy-message
  cases, updates to the busy-teammate test and `LT90-E2E-002`/`004`; commits `8b759795cb`, `53ca4096da`
- Cases added, changed, removed, or rechecked: baseline; see the report's Cases
- Commands, environment, fixture, or broader-validation delta: repository suites, live suites, one isolated desktop
  build with four runtimes, one phone-size page

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: investigation, report, progress log, `follow-ups.md` (`FU-006` to
  `FU-012`), this record
- Prior result and confidence (`N/A` for `API-REV-001`): N/A
- Current result and confidence: `Fail`, 76%
- New or remaining failure IDs: `BAM-03` (also `BAM-03Q`, `J-AB-04`): REQ-005 on AutoByteus
- Recommended owner: `implementation_engineer` (`Local Fix`)
- Remaining risks, blocked evidence, or untested scope: the user's send from the message box (`DEC-009`); `G-04` and
  the `L-02` `AC-022` case (next round, release-gating); AutoByteus on the phone's Activity page; WSL, Linux, Windows,
  live Antigravity; `LT90` with its live model and the Claude streaming-lifecycle suite (vault key limit)

### API-REV-002 — The stop defect is fixed; blocked only on the message box

- Triggering role, report path, and round: code reviewer, `code-review-report.md` (Pass, `CRR-003`), round 2; Solution
  Designer's evidence decision `DEC-011` (`solution-handoff.md`, first section)
- Triggering finding or case IDs: `BAM-03`, `BAM-03Q`, `J-AB-04` (failed in `API-REV-001`; `CR-002`)
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: `SR-009`,
  `IR-003`, `CRR-002`, `CRR-003`
- Why this baseline or coverage/execution revision was recorded: second completed result
- Coverage decisions or durable test paths changed: `e2e/helpers/grok-provider-turns.ts` (four 2.x cases) and
  `e2e/runtime/grok-runtime/grok-build-live-runtime.e2e.test.ts` (`AC-022` case); commit `fb3e8c34fd`
- Cases added, changed, removed, or rechecked: rechecked `BAM-01` to `10`, `BAM-03P`, `BAM-03Q`, `J-AB-04`, `G-04`,
  `L-02`, `L-03`, `TYPECHECK`, `R-07`; added `J-AB-05`; every other round 1 result is reused (investigation, Round 2)
- Commands, environment, fixture, or broader-validation delta: server rebuilt; a second isolated app build; the phone's
  Activity page on AutoByteus

#### Prior Failure Resolution

| Failure | Resolution | Evidence |
| --- | --- | --- |
| `BAM-03`: the stop's result lacked the command's end (REQ-005) | Resolved by `IR-003` | 9 of 9 rounds; `BAM-03P` 0 of 100 |
| `BAM-03Q`: a second turn after the answer | Resolved | 8 of 8 rounds, one turn, no notice |
| `J-AB-04`: the same with a real model in the app | Resolved | 3 of 3 runs |
| `G-04` (mine, next round): four stale Grok expectations | Rewritten | versions suite 59 of 59 |

- Canonical artifacts and sections updated: investigation (Round 2, `DEC-011`), report, progress log, this record
- Prior result and confidence (`N/A` for `API-REV-001`): `Fail`, 76%
- Current result and confidence: `Blocked` (user prerequisite `DEC-009`), 84%
- New or remaining failure IDs: none
- Recommended owner: `N/A`; `solution_designer` holds `DEC-009`
- Remaining risks, blocked evidence, or untested scope: the user's send from the message box (AC-001, AC-003); WSL,
  Linux, Windows, live Antigravity; `LT90` with its live model and the Claude streaming-lifecycle suite (vault key limit)
