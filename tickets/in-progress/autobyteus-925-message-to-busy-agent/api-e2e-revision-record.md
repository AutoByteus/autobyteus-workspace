# API/E2E Revision Record

The coverage investigation and execution coverage report are the current truth.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code reviewer / `code-review-report.md` / round 1 | `SR-008`, `IR-002`, `CRR-001` | N/A | Fail / 76% |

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
