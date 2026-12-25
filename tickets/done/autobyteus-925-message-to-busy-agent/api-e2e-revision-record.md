# API/E2E Revision Record

The coverage investigation and execution coverage report are the current truth.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code reviewer / `code-review-report.md` / round 1 | `SR-008`, `IR-002`, `CRR-001` | N/A | Fail / 76% |
| API-REV-002 | Code reviewer / `code-review-report.md` / round 2; Solution Designer / `DEC-011` | `SR-009`, `IR-003`, `CRR-003` | Fail / 76% | Blocked (`DEC-009`) / 84% |
| API-REV-003 | Code reviewer / `code-review-report.md` / round 3 (message box) | `SR-010`, `SR-011`, `IR-004`, `CRR-004` | Blocked (`DEC-009`) / 84% | Fail / 78% |
| API-REV-004 | Code reviewer / `code-review-report.md` / round 6 (Stop on Antigravity) | `SR-012`, `SR-013`, `IR-005`, `CRR-006` | Fail / 78% | Pass / 94% |
| API-REV-005 | Code reviewer / `code-review-report.md` / round 8 (no error at Terminate; a cut-off notice stays pending) | `IR-006`, `IR-007`, `CRR-007`, `CRR-009` | Pass / 94% | Pass / 94% |
| API-REV-006 | Code reviewer / `code-review-report.md` / round 10 (base merge; Grok 2 call count) | `SR-015`, `SR-016`, `IR-008`, `IR-009`, `IR-010`, `CRR-010`, `CRR-012` | Pass / 94% | Pass / 94% |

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

### API-REV-003 — The message box works; Stop loses a waiting message on Antigravity

- Triggering role, report path, and round: code reviewer, `code-review-report.md` (Pass, `CRR-004`), round 3
- Triggering finding or case IDs: `IR-004` / `UC-016` / `AC-015`
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: `SR-010`,
  `SR-011`, `IR-004`, `CRR-004`
- Why this baseline or coverage/execution revision was recorded: third completed result
- Coverage decisions or durable test paths changed: `autobyteus-web/tests/e2e/composer/send-delivery-probe.mjs`, three
  cases added (`SDD-18`, `SDD-19`, `SDD-20`); ticket probes `probes/api-box-journeys.mjs`,
  `probes/api-stop-queued-node.mjs`
- Cases added, changed, removed, or rechecked: added `J3-*`, `SDD-18` to `20`; round 1 and 2 runtime results reused
  (no server or `autobyteus-ts` source changed). `J-CL-01` (round 1, `Not Tested`) is done by `J3-CL-A`
- Commands, environment, fixture, or broader-validation delta: two isolated apps with typed input, a phone-size page,
  built nodes of this commit and of the base

#### Prior Failure Resolution

| Failure | Resolution | Evidence |
| --- | --- | --- |
| Round 2's `Blocked`: no send from the message box (`AC-001`, `AC-003`) | Resolved by `DEC-009` and `IR-004` | `J3-*-A`, `J3-*-B` on four runtimes |

#### Superseded Runs

First attempts that failed because of my own script, kept in `evidence/api-e2e/R3/superseded/`; none was a product
failure. What was wrong: `CL-A` counted the turn end that arrives with the answer as a turn before it; `AB-A` read the
last line before the reply to the end notice; `CX-A` pressed the empty-box Enter after the run had gone idle, and in the
second attempt attached the picture after Codex had answered and ended its turn; `GK-B` looked for tool cards in rows cut
at 300 characters; `GK-C` and `CX-C` counted the Codex run's leftover `job.sh`; `REFUSE` recorded the mention run's
frames with its own.

- Canonical artifacts and sections updated: investigation (Round 3), report, progress log, `follow-ups.md` (`FU-016`),
  this record
- Prior result and confidence (`N/A` for `API-REV-001`): `Blocked`, 84%
- Current result and confidence: `Fail`, 78%
- New or remaining failure IDs: `J3-STOPQ-AGY`, `SDD-20` (`J3-STOPQ-NODE`): `REQ-010` "never lost" at Stop
- Recommended owner: `solution_designer` (`Design Impact` with a `Requirement Gap` part), after failure-origin review
- Remaining risks, blocked evidence, or untested scope: a send from the box to a run on another node (`FU-014`); Grok
  1.x from the box at Stop; Codex's command goes on after Stop (`FU-016`); WSL, Linux, Windows; `LT90` with its live
  model and the Claude streaming-lifecycle suite (vault key limit)

### API-REV-004 — A Stop on Antigravity keeps the run and what waits for it

- Triggering role, report path, and round: code reviewer, `code-review-report.md` (Pass, `CRR-006`), round 4
- Triggering finding or case IDs: `IR-005` / `AC-016` / `DEC-013`; `CR-003` resolved; `CR-004` (test texts)
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: `SR-012`,
  `SR-013`, `IR-005`, `CRR-006`
- Why this baseline or coverage/execution revision was recorded: fourth completed result
- Coverage decisions or durable test paths changed: new suite `agy-stop-waiting-messages.e2e.test.ts` (four cases); two
  additions to `tests/fixtures/agy-failure-cli.mjs`; the three `CR-004` texts; ticket probes `api-stop-journeys.mjs`,
  `api-signout-probe.e2e.test.ts.txt`, `api-signout-agy-wrapper.sh`. `agy-runtime-stop-recovery-live.e2e.test.ts` is
  `Needs Update`, not this ticket's (`FU-018`)
- Cases added, changed, removed, or rechecked: added `E4-STOP-*`, `R4-*`, `L4-*`, `L5-SIGNOUT`, `J4-*`; rechecked
  `J3-STOPQ-AGY` (rerun), `SDD-20` and `J3-STOPQ-NODE` (implementer's runs reused)
- Commands, environment, fixture, or broader-validation delta: one isolated app with real `agy` (standalone, Team member,
  Terminate, quit, Settings), the two gated Antigravity live suites, a signed-out real `agy` through an empty HOME

#### Prior Failure Resolution

| Failure | Resolution | Evidence |
| --- | --- | --- |
| `J3-STOPQ-AGY`: the waiting message lost at Stop on real Antigravity | Resolved by `IR-005` | `R4/R4-J3-STOPQ-AGY.md` |
| `SDD-20`: two waiting messages lost at Stop (desktop renderer) | Resolved | `IMP-42` |
| `J3-STOPQ-NODE`: the same on the built node | Resolved | `IMP-37` |

#### Superseded Runs

Not counted. `J4-SETTINGS` did not complete: my driver filtered out the member's stream and pressed "Stop lead" when the
case meant the Team (`R4/superseded/`); it was split into `-MEMBER` and `-TEAM`. The first `L5-SIGNOUT` run passed
without proving anything: its empty HOME held no conversation, so `agy` reported the saved session missing, and the
assertion matched the word "signout" inside the run ID; the second run keeps the conversation and reads only the error
message.

- Canonical artifacts and sections updated: investigation (Round 4), report, progress log, `follow-ups.md` (`FU-018`,
  `FU-019`, `FU-020`), this record
- Prior result and confidence (`N/A` for `API-REV-001`): `Fail`, 78%
- Current result and confidence: `Pass`, 94%
- New or remaining failure IDs: none in scope; `L4-RECOVERY` fails for the base's reasons (`FU-018`)
- Recommended owner: `code_reviewer` for the proportional test-code review
- Remaining risks, blocked evidence, or untested scope: WSL, Linux, Windows; an Org member's Stop in the app; `FU-019`,
  `FU-020`; `LT90` with its live model and the Claude streaming-lifecycle suite (vault key limit)

### API-REV-005 — No error when the run is ended while it reopens; a cut-off notice is still told

- Triggering role, report path, and round: code reviewer, `code-review-report.md` (Pass, `CRR-009`), round 5
- Triggering finding or case IDs: `TR-001` (fixed by `IR-006`), `CR-005` (fixed by `IR-007`), `TR-002`, `TR-003`
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: `IR-006`,
  `IR-007`, `CRR-007`, `CRR-009`
- Why this baseline or coverage/execution revision was recorded: fifth completed result
- Coverage decisions or durable test paths changed: `agy-stop-waiting-messages.e2e.test.ts` (terminate after Stop shows
  no error); `send-delivery-probe.mjs` `SDD-20` rewritten; a header line of `autobyteus-busy-agent-message.e2e.test.ts`;
  ticket probe `api-stop-journeys.mjs` (round setting, no-error checks, two notice journeys)
- Cases added, changed, removed, or rechecked: added `E4-STOP-TERM-CTL`, `SDD-20-CTL`, `R5-*`, `J5-NOTICE`,
  `J5-NOTICE-TOOLS`; rechecked `E4-STOP-*`, `SDD-18` to `20`, `BAM-*`, `L4-BG`, `L4-RECOVERY-M`, `L5-SIGNOUT`,
  `J3-STOPQ-AGY`, `J4-TEAM-STOPQ`, `J4-TERM`, `J4-QUIT`, `J4-SETTINGS-MEMBER`; reused `IMP-55` to `61` and the other
  runtimes' rounds
- Commands, environment, fixture, or broader-validation delta: one isolated app with real `agy`; the two Antigravity live
  suites; the signed-out real `agy`; the notice journeys read the `agy` files of their own two conversations

#### Prior Failure Resolution

| Failure | Resolution | Evidence |
| --- | --- | --- |
| `TR-001` (`FU-019`): "Provider rejected input…" on the waiting message when the run is ended while it reopens | Resolved by `IR-006` | `R5/R5-E4-STOP.log` (with control), `R5/R5-J4-TERM.md` |
| `TR-002`: `SDD-20` accepted a message still waiting | Resolved: rewritten, and it fails with the Stop left out | `R5/R5-SDD.log`, `R5/R5-SDD-CTL.log` |
| `TR-003`: a literal `\n *` in a header comment | Resolved | `R5/R5-BAM.log` |

#### Superseded Runs

Not counted. `J5-NOTICE-TOOLS` attempt 1 did not complete: after "continue" the agent took up the stopped 94 s job, and my
driver waited only 180 s. `J3-STOPQ-AGY` attempt 1 counted the programs of the two notice runs that were still open
(3 checks failed on them, 14 passed). Both records are in `R5/superseded/`.

- Canonical artifacts and sections updated: investigation (Round 5), report, progress log, this record
- Prior result and confidence (`N/A` for `API-REV-001`): `Pass`, 94%
- Current result and confidence: `Pass`, 94%
- New or remaining failure IDs: none in scope; `L4-RECOVERY` stays red for the base's reasons (`FU-018`)
- Recommended owner: `code_reviewer` for the proportional test-code review
- Remaining risks, blocked evidence, or untested scope: WSL, Linux, Windows; an Org member's Stop in the app; `FU-020`;
  `LT90` with its live model and the Claude streaming-lifecycle suite (vault key limit)

### API-REV-006 — The merged tree; a Grok 2 turn that took a message keeps its price

- Triggering role, report path, and round: code reviewer, `code-review-report.md` (Pass, `CRR-012`), round 6
- Triggering finding or case IDs: `IR-009`, `IR-010` (`REQ-012`, `AC-017`); the base merge `IR-008`; `IMP-69` (my case
  failed once in 11 runs)
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: `SR-015`,
  `SR-016`, `IR-008`, `IR-009`, `IR-010`, `CRR-010`, `CRR-012`
- Why this baseline or coverage/execution revision was recorded: sixth completed result
- Coverage decisions or durable test paths changed: `agy-stop-waiting-messages.e2e.test.ts`, `sendWaiting` waits for
  each acknowledgment; ticket probes `api-r6-journeys.mjs`, `api-r6-grok-failed-call.e2e.test.ts.txt`
- Cases added, changed, removed, or rechecked: added `E6-STOPWAIT`, `E6-STOPWAIT-CTL`, `R6-*`, `J6-GK-PRICE`,
  `J6-GK-STOP`, `J6-CL`, `G6-FAILED`; on the merged tree `L6-CL`, `L6-TEAM`, `L6-GK`, `L6-BAM`, `L6-LT90`, `L6-TPS`,
  `SDD6`; `L6-CL-TEAMBG` and `L6-CL-LIFECYCLE` `Not Tested`
- Commands, environment, fixture, or broader-validation delta: one isolated app from the merged tree with real Grok and
  Claude; the live Claude, Codex and Grok suites; real Grok 2.0.25 with a scripted model for the failed call

#### Prior Failure Resolution

| Failure | Resolution | Evidence |
| --- | --- | --- |
| `IMP-69`: the first `E4-STOP` case stored two waiting messages in reverse order | My test sent the second before the first was acknowledged, which no sender of the product does; it now waits. The server's order is `FU-021` | `R6/E6-stopwait-ten.log`, `R6/E6-stopwait-ctl-*.log` |

#### Superseded Runs

Not counted. `J6-GK-PRICE` attempt 1 did not complete: Grok put the one 440,000 character document aside, and my driver
clicked a hidden control for the Token tab. Attempt 2 read the first attempt's Grok session (2 checks failed on that).
Both records are `R6/J6-GK-PRICE-try1.md` and `-try2.md`.

- Canonical artifacts and sections updated: investigation (Round 6), report, progress log, `follow-ups.md` (a sighting
  added to `FU-011`), this record
- Prior result and confidence (`N/A` for `API-REV-001`): `Pass`, 94%
- Current result and confidence: `Pass`, 94%
- New or remaining failure IDs: none in the behavior validated; `R6-SECRETS` (secret gate blocked by a false positive in
  the implementer's `IMP-70` log, to be cleared before a push); known and out of scope: `FU-007`, `FU-008` (`L6-GK`),
  `FU-011` (`L6-TEAM`, one of three Codex runs), `FU-018`
- Recommended owner: `code_reviewer` for the proportional test-code review
- Remaining risks, blocked evidence, or untested scope: WSL, Linux, Windows; an Org member's Stop in the app; `FU-020`,
  `FU-021`; `LT90` with its live model and the Claude streaming-lifecycle suite (vault key limit)
