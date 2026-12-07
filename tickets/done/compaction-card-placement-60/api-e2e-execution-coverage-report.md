# API/E2E Execution Coverage Report — compaction-card-placement-60 (autobyteus-60)

`T` below is `/home/autobyteus/workspace/autobyteus-60/tickets/in-progress/compaction-card-placement-60/`.

## Round

- Coverage investigation (the plan; it lists the upstream documents): `T/api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `T/api-e2e-revision-record.md`, `API-REV-002`
- Test progress log: `T/api-e2e-test-progress.md`
- Round and trigger: 2; test-code review CRR-002 Fail, `TR-001` (Local Fix: `MSP-60-1` reopened after a fixed 1 s sleep)
- Prior round reviewed: 1 (`API-REV-001`, Pass; triggered by code review CRR-001)
- Round 2 scope: API-15 only. Since `f2841baf45` only the review documents and the phone case file changed, and `origin/personal` is still `e649c44e69`, so every other result still holds. The Cases table is the current record; the round 1 notes below stay as written.
- Base merged since the prior round: `Yes`, during this round. `origin/personal` moved from `db4d07c775` to `e649c44e69` (autobyteus-55) and was merged into the branch as `89a7a07962`, with no conflicts, for AC-008 (API-18 holds the rerun plan).
- Deviations from the investigation's plan, and why:
  - API-07 gained a second run whose compactions fail, after execution showed what the node stores after a successful compaction (see "What A Reload Shows" below).
  - API-12 ran twice: the first run stopped at a wrong selector of the probe for the Org row (its Team checks had passed); the second run passed both.
  - API-16 grew: the whole phone probe failed six cases this change did not cause, so their causes were established (`TESTING.md` Rule 9). One was a test fault, fixed on this branch; one is a product defect, now `FU-005`.
- Evidence folder: `/home/autobyteus/workspace/autobyteus-60/tickets/in-progress/compaction-card-placement-60/evidence/`

## Routing Classification

- Task size: `Small`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: `Required`

## What A Reload Shows (read this with AC-003 and AC-007)

On a real node, a **successful** provider compaction moves the records before it into an archive segment that the chat
does not read. This is deliberate, documented node behaviour, older than this ticket
(`autobyteus-server-ts/docs/modules/run_history.md`, Archive / Rotation / Retention Boundaries). The server is not
changed here.

| When the view connects (first open, reload or reconnect) | What it shows |
| --- | --- |
| While the compacted turn runs | the whole turn, every card between the output before and after it |
| After the turn, both compactions succeeded | the last card, then the output after it. The earlier output and card are not shown |
| After the turn, a compaction failed | a failed compaction moves nothing: those rows and cards are shown, each card between its parts |

The change places every card the node serves correctly. Whether earlier output should stay readable after a reload is
a product question outside this ticket: `FU-003`.

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | `c3be20704b` (code `f089860e40`) + this round's test files | Linux aarch64 container, root | Node 22.23.5, pnpm 10.28.2, Vitest | `env -i` allowlist, temp HOME |
| ENV-2 | same | same | built server `dist/app.js`, `nuxi dev`, headless Chromium 1440×900, Claude Agent SDK 0.3.280 with the scripted CLI | probe-owned data root, HOME, ports and owner credential; a TCP proxy between the page and the node |
| ENV-3 | same | same | production phone bundle served by the node, headless Chromium 390×844 | paired through Phone Access |
| ENV-4 | `89a7a07962` (merged with `origin/personal` `e649c44e69`) | same | Node 22.23.5, pnpm 10.28.2, Vitest, Python unittest | `env -i` for the server and script tests |
| ENV-5 | `dbf7485c9f` + the fixed phone case (round 2) | same | server `dist/app.js` and phone bundle rebuilt from the merged tree, headless Chromium 390×844 | as ENV-3 |

## Cases

| Case ID | Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | AC-001..AC-006, AC-009 | web stream handlers, feed builder | Reused `IMP-02` | | Pass | | | The reviewed code is `f089860e40`; no production file changed since |
| API-02 | AC-001..AC-004, AC-009 | the three production decisions | Reused `IMP-03` | | Pass | | | Same |
| API-03 | — | web guards | Reused `IMP-06`; `node scripts/guard-web-boundary.mjs` again with this round's files | ENV-1 | Pass | | `[guard:web-boundary] Passed.` | The boundary guard also ran inside API-05 |
| API-04 | AC-008 | whole web suite, script tests | Reused `IMP-08`, `IMP-08b`, `IMP-11` | | Pass (the known failures only) | | | Held until the base moved; API-18 ran them again on the merged commit |
| API-05 | AC-001..AC-004, AC-009, REQ-004 | node recorder, stored window, stream snapshot → web handlers, feed builder | `pnpm test:conversation-order` (new `compaction-card.integration.test.ts`) | ENV-1 | Pass | `API-05-conversation-order.log` | `Tests  76 passed (76)` (24 new) | Six compaction shapes: Claude (success, second failed, both failed), Grok, DeepSeek Harness, Antigravity. Opened at every step, reconnected at every step, connection lost around each compaction report |
| API-06 | same | negative control of API-05 | the compaction suite with the four production files at `db4d07c775`, then restored | ENV-1 | Pass (fails as it should) | `API-06-compaction-suite-on-base.log` | `Tests  24 failed (24)` | The base draws both cards after the whole block |
| API-07 | AC-007, AC-001..AC-003 | real node → desktop web | live from the start with text and tool calls around two compactions; reload; terminate; reopen. Run A both succeed, run B both fail | ENV-2 | Pass | `API-07-14-journey-rows.log`; `API-07-completed-2-live-finished.png`, `API-07-completed-3-reloaded.png`, `API-07-failed-4-stopped-reopened.png` | every line `ok`; the screenshots show each card between its parts | Run A's reload shows the node's stored rows (table above) |
| API-08 | AC-009 | lost connection after compaction 1 | the connection is cut, the node compacts again and writes, the connection returns; also a reconnect with nothing new | ENV-2 | Pass | same log; `API-08-2-reconnected.png` | `ok   reconnected while the turn runs` | The page kept its old rows while cut |
| API-09 | AC-009 | lost connection while `compacting` | cut and back while it still compacts; cut and back after it ended | ENV-2 | Pass | same log; `API-09-1-reconnected-while-compacting.png`, `API-09-3-back-after-it-ended.png` | `ok   reconnected while still compacting` | |
| API-10 | AC-009 | page hidden 30 s or more | hidden 32 s while the node compacts and writes, then shown | ENV-2 | Pass | same log; `API-10-1-shown-again.png` | `[newSnapshots=5]`, `ok   shown again after 32 s` | The hidden signal is set in the page (headless has no window to hide) |
| API-11 | AC-003, AC-004 | running run opened and reloaded | opened before a compaction, watched it compact; reloaded after it; reloaded while compacting | ENV-2 | Pass | same log; `API-11-2-reloaded-while-running.png` | `ok   reloaded while compacting` | |
| API-12 | AC-007, AC-009 | Team member and Org member views | Claude member: live, connection lost, reload while running, reload after the turn | ENV-2 | Pass | same log; `API-12-team-1-reconnected.png`, `API-12-org-2-reloaded-while-running.png` | `ok   Org member: reconnected while the turn runs` | |
| API-13 | AC-007 | negative control of the journeys | API-07 and API-11 with the four production web files at `db4d07c775`, then restored | ENV-2 | Pass (shows the defect) | `API-13-journeys-on-base.log`, `API-13-base-live-finished.png` | `DIFF` lines: one merged block, then both cards | The real frames reproduce the reported bug without the fix |
| API-14 | ASM-001 | card time against the next output's time | forced equal and ±1 ms times through the live handlers; on the node, five turns with the compaction frames and the next text in one write | ENV-1, ENV-2 | Pass (see ASM-001 below) | `API-14-asm001-equal-times.log`, `API-07-14-journey-rows.log` | `ASM-001 live Claude, next-card=0ms: … AGENT:[after], CARD(completed)`; `burst 1: as expected=True next-block minus card ms=[6, 6]` or similar | |
| API-15 | AC-007 | phone bundle | `test:e2e:mobile-shell --cases=MSP-60-1`; round 1 control with the base bundle; round 2 with the turn end held 15 s; case-ID spec and boundary guard | ENV-3, ENV-5 | Pass (round 2) | `API-15-r2-MSP-60-1.log`; round 1: `API-15-phone-MSP-60-1.log`, `API-15-phone-turn-ended-live.png`, `API-15-phone-failed-compactions-reopened.png` | round 2: `MSP-60-1 Pass`; held end: original and history-query waits `Fail`, snapshot wait `Pass`. Round 1: `BASE web files: result Fail` | New durable case. The base fails at its first check, before the lines changed in round 2, so the control still holds |
| API-16 | AC-008 | whole phone probe; then each failure's cause | `pnpm -C autobyteus-web test:e2e:mobile-shell`; failed cases rerun at HEAD and on a base bundle; `test:e2e:stop-generation`; fixture specs | ENV-3, ENV-2 | Pass for this ticket: the run was red on six cases, none caused by the change | `API-16-phone-probe-whole.log`, `API-16-stop-cases-cause.log`, `API-16-files-case-cause.log`, `API-16-files-folder-tap-lost.png` | `122 Pass, 6 Fail`; `MSP-60-1 Pass`; with the fixed recorder `MSP-80`..`84 Pass` twice; `docs Folder contents could not be loaded.` on HEAD and base | See "Whole Phone Probe Failures" below |
| API-17 | — | typechecks, architecture rules, case-ID spec, secret and licensing gates for the added files | both typechecks; server `tests/architecture`; `tests/e2e/__tests__/mobile-shell-case-ids.spec.ts` (run with API-16's fixture spec); `scripts/check_secrets.sh`; `check_licensing.py` | ENV-1 | Pass | `API-17-typechecks-and-gates.log`, `API-16-stop-cases-cause.log` (specs) | `production errors: 0` twice; `Tests  77 passed (77)`; `secret gate: PASS` | |
| API-18 | AC-008 | merged state | fetch and merge `origin/personal`; whole web suite, `tests/architecture`, script tests; typechecks, web guards, `check:contract-dist` | ENV-4 | Pass (the known failures only) | `API-18-ac008-after-merge.log` | web `1 failed \| 6716 passed \| 3 skipped`; architecture `77 passed (77)`; scripts `Ran 278 tests`, `failures=1` | The two failures are the ones recorded in autobyteus-16 (`projectRunsStore` flaky spec; a root-user script test). Delivery merges again if the base moves |

### Whole Phone Probe Failures

| Cases | Cause | Caused by this change | Handling |
| --- | --- | --- | --- |
| `MSP-80`..`MSP-84` | Test fault. The button recorder read on a 10 ms timer that fires up to 40 ms late right after a press, while the node answers within 25 ms, so a whole "Stopping…" fell between two ticks. The product renders it every time. | No (21 of 25 case runs failed, on this branch and on a base bundle) | Fixed here as its own baseline commit `ce3a8c3963`; 10 of 10 case runs pass, desktop `SGD-01`..`SGD-08` pass |
| `MSP-08` | Product defect. On the phone's Files screen, a folder tapped while the open-time refresh is in flight does not open and shows "Folder contents could not be loaded." | No (files unchanged; the forced order fails on the base too) | Urgent follow-up `FU-005`, Solution Designer told. The case is unchanged: it taps as a user does, so it can turn red again until the fix |

### TR-001: what `MSP-60-1` waits for before it reopens (round 2)

- The finding is right: a reopen shows the stored view only once the node has stored the turn, and a fixed 1 s sleep
  does not make that so.
- The fix differs from the one suggested. The suggested wait, `agentRunHistoryPage` frames including `TURN_COMPLETED`,
  is true while the turn still runs: the node closes every stored turn with that frame when it builds history
  (`run-history/projection/history-run-events.ts`). With the turn end held 15 s, that wait reopened after 2 ms and
  failed. Case (b) used this wait in round 1; its rows are the same either way, so it passed without proving that the
  turn was stored.
- Both cases now use `turnStored`: the connect snapshot, which is what a reopen reads, holds the turn's closing text and
  no numbered (not yet stored) frame; bounded at 60 s.
- Round 1's temporary desktop journeys also slept 1 s before their idle reloads (API-07, API-12). Their results stand:
  the stored view they expected cannot be drawn before the turn is stored, and the one reload whose rows would be the
  same either way (failed compactions) is followed by a reopen of the stopped run.

### ASM-001: a card whose time equals the next output's time

- **At exactly the same millisecond the card is drawn after the next block**, live and reloaded. One millisecond later
  it is in place. This is the placement rule of autobyteus-628 (equal time: the message first), not changed here.
- **It was not reached on a real node.** Claude's card carries the time of its `compacting` report, which comes before
  the compaction runs (12 to 23 s in the recorded frames). Even with `compacting`, the boundary and the next text in
  one write, the node stamped the next block 5 to 7 ms later (five turns).
- Antigravity reports only the completion, so its card time is nearer to the next output; a model call still lies
  between them. No change is recommended.

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-01, API-05, API-07 | Proven | |
| AC-002 | Yes | API-01, API-05, API-07 | Proven | |
| AC-003 | Yes | API-01, API-05, API-07, API-11 | Proven (for what the node serves; FU-003) | |
| AC-004 | Yes | API-01, API-05, API-11 | Proven | |
| AC-005 | Yes | API-01 | Proven | |
| AC-006 | Yes | API-01 | Proven | |
| AC-007 | Yes | API-07, API-12, API-15 | Proven (for what the node serves; FU-003) | |
| AC-008 | Yes | API-18 (earlier: API-04) | Proven (the failures recorded in autobyteus-16 only) | |
| AC-009 | Yes | API-01, API-05, API-08, API-09, API-10, API-12 | Proven | |

## Validation Confidence Scorecard

| Confidence Category | Post-Repository Score | Final Score | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 85% | 96% | API-01..API-18 | AC-003/AC-007 after a finished turn are bounded by the node's stored history (FU-003) | a product decision on FU-003 |
| Changed-boundary execution directness | 92% | 98% | API-05, API-07..API-12 | none material | — |
| Cross-boundary integration realism and mock gap | 85% | 95% | API-07..API-12, API-15 | the runtime is scripted: recorded frame shapes, not a model compacting | a paid live compaction, which the guideline runs only on request |
| Environment, configuration, identity, and fixture fidelity | 82% | 94% | built node, real SDK, real pairing | dev frontend for the desktop journeys (the phone uses the production bundle) | a packaged desktop run, which would exercise no further changed code |
| Failure, edge-case, lifecycle, and recovery evidence | 92% | 95% | API-05, API-08..API-11, failed compactions in API-07 | the reconnect after an expired history cursor was not driven on its own; it applies the same snapshot | — |
| User-surface, browser, and desktop-shell confidence | 70% | 95% | API-07, API-12, API-15 screenshots | Electron shell not run (renderer-only change) | — |
| Durable regression coverage quality and relevance | 93% | 95% | API-05, API-15; both fail on base | Team and Org member views are durable only through the shared stream path | — |

- Overall post-repository confidence: 86%
- Overall final confidence: 95%
- Calculation method: simple mean of the seven categories, rounded.
- Every critical acceptance criterion directly proven: `Yes` (AC-003 and AC-007 after a finished turn for what the node serves)
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: FU-003 (what a reload shows after a finished turn); no model-driven compaction.

## Broader Validation Decision

- Decision: `Required`
- Execution mode: `Browser` (desktop web and the phone bundle against a built node) with a scripted runtime
- Confidence gap it addresses: the repository tests feed the handlers directly; only a running node gives the real
  frames, times, snapshots, reconnects and drawn rows.
- Browser validation needed: yes, AC-007 is about what is drawn.

## Desktop Application Validation

- Approach executed: browser journeys against a built node of this worktree, as planned.
- Web-equivalent behaviour: API-07..API-12. Shell-specific behaviour: none changed.
- Effect on any already-running desktop application: `None` (own ports, data root and HOME).
- Not directly proven: the Electron window itself; no changed code lives there.

## Persisted-Data Transition Checks

- Approved persisted-data decision: `Not Affected`
- Representative existing data used: stored runs written by the node of this worktree (API-07, API-12, API-15); the
  recorder and stored format are unchanged by the ticket.
- Approved transition followed without an unnecessary migration: `Yes`
- Version-specific runtime branch or compatibility fallback observed: `No`
- Residual untested persisted-data risk: none from this change.

## Compatibility / Legacy Scope Check

- Backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behaviour observed: `No`
- Durable coverage for compatibility-only behaviour: `No`

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `Yes`

| Path / Test | Change | Case IDs | For A Removal |
| --- | --- | --- | --- |
| `test-support/conversation-order/compaction-card.integration.test.ts` | Added | API-05 | |
| `test-support/conversation-order/syntheticRunHistory.ts` | Updated: `HistoryBuilder` exported; a compaction part inside a turn | API-05 | |
| `test-support/conversation-order/conversationEntryPoints.ts` | Updated: the live entry point can lose and regain its connection | API-05 | |
| `test-support/conversation-order/README.md` | Updated | API-05 | |
| `autobyteus-server-ts/tests/fixtures/claude-compaction/claude-scripted-turn-cli.mjs` | Added | API-15 (also the journeys) | |
| `autobyteus-web/tests/e2e/mobile-compaction-card-cases.mjs` (`MSP-60-1`) | Added; round 2: both reopen checks wait for the node to serve the turn from storage (`TR-001`) | API-15 | |
| `autobyteus-web/tests/e2e/mobile-shell-probe.mjs` | Updated: imports and calls the new cases | API-15, API-16 | |
| `autobyteus-web/tests/e2e/fixtures/stop-generation-wire.mjs` | Updated (baseline fix): the button recorder also samples on every change of the button | API-16 | |

- Added or updated paths attached for proportional test-code review: `Yes`
- Commits: `ce3a8c3963` (recorder baseline fix), `15380a6342` (this ticket's coverage), and round 2's test commit (see the handoff). No production file was changed by API/E2E.

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Claude model and CLI | scripted CLI under the real Claude Agent SDK and Claude backend | `TESTING.md`: a live compaction is paid, depends on the model and runs only on the user's request | frame shapes are recorded ones; timing is compressed |
| Grok, DeepSeek Harness, Antigravity | their own payload builders in API-05 | no account needed for placement | their processes did not run |
| Hidden window | `visibilityState` and `visibilitychange` set in the page | headless Chromium | the browser's own throttling of a hidden window is not reproduced |
| Lost connection | the probe's TCP proxy destroys the sockets and refuses new ones | — | none material |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| `probes/api-compaction-card-probe.mjs` | Yes | kept in the ticket folder | kept |
| ASM-001 spec in `services/eventMonitor/__tests__/` | Yes | moved to `probes/zzAsm001.probe.spec.ts.txt` | removed from the suite |
| A debug test and a temporary tsconfig | Yes | deleted | removed |
| Base versions of four web files (API-06, API-13, API-15 control, API-16 controls) | Yes | `git checkout HEAD --` by trap | restored; phone bundle rebuilt at HEAD |
| Temporary instrumentation of the recorder and of `MSP-08` (API-16) | Yes | restored from copy / `git checkout` | removed; the `MSP-08` patch is kept as `probes/msp08-slow-folder-read.py.txt` |
| Probe nodes, dev servers, browsers, temp data roots | Yes | stopped by their probes; roots removed | no process and no probe data root left |
| Temporary HOMEs of the `env -i` runs under `/tmp` | Yes | removed those whose creation time matches this run's logs | 29 removed; three from the same half hour hold only a pnpm download cache, could not be attributed and were left |
| Probe output and full logs under `/root/.autobyteus-e2e/a60/` | Yes | kept for the review; outside the repository | kept |
| Round 2: temporary patch of the phone case | Yes | restored from copy; kept as `probes/tr001-held-turn-end.py.txt` | removed from the case |
| Round 2: probe nodes, browsers, temp data roots and temporary HOMEs | Yes | as above | none left |
| Build outputs (`autobyteus-server-ts/dist`, `autobyteus-web/dist`, the two SDK `dist/` folders) | build outputs | left untracked, not committed | untracked |

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk: none unproven. Bounded: after a finished turn a reload shows what the node serves (`FU-003`); no compaction by a real model was run (`TESTING.md`: only on the user's request).
- Evidence decisions requested: `None`
- Next recipient from `get_handoff_rules`: `/code_reviewer` (proportional test-code review)
- Notes: follow-ups added this round: `FU-003` (reload after a successful compaction shows less than live did), `FU-004`
  (the Activity panel's compaction details run off the panel), `FU-005` (urgent: the phone's Files screen loses a folder
  tap).
