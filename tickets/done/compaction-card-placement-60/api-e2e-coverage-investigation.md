# API/E2E Coverage Investigation — compaction-card-placement-60 (autobyteus-60)

`T` below is `/home/autobyteus/workspace/autobyteus-60/tickets/in-progress/compaction-card-placement-60/`.

## Investigation Meta

- Requirements Doc: `T/requirements-doc.md` (Approved, SR-002)
- Investigation Notes: `T/investigation-notes.md`
- Solution Revision Record: `T/solution-revision-record.md` (SR-001, SR-002)
- Design Spec: `T/design-spec.md` (D-1..D-4)
- Supplemental Task Artifacts: `T/probes/*.probe.spec.ts.txt`, `T/follow-ups.md`
- Design Review Report: `T/design-review-report.md`
- Architecture Review Revision Record: `T/architecture-review-revision-record.md` (ARCH-REV-002 Pass)
- Implementation Handoff: `T/implementation-handoff.md`
- Implementation Revision Record: `T/implementation-revision-record.md` (IR-001)
- Code Review Report: `T/code-review-report.md`
- Code Review Revision Record: `T/code-review-revision-record.md` (CRR-001 Pass)
- Delivery Revision Record: `N/A`
- Relevant Delivery Revision IDs: `N/A`
- API/E2E Revision Record: `T/api-e2e-revision-record.md` (created with the first result)
- Current API/E2E Revision ID: `API-REV-002`
- Current Investigation Round: 2
- Trigger: test-code review CRR-002 Fail, `TR-001` (`/code_reviewer`, `T/api-e2e-test-review-report.md`); round 1: CRR-001 Pass
- Prior Investigation Reviewed: round 1 of this document
- Latest Authoritative Investigation: this document

## Current Requirement And Design Basis

A provider compaction in the middle of a turn ends the agent's block. The rest of the turn opens a new block, so the
compaction card sits between the output before and after it: live, after a reload (first open or a reconnect of an open
view), and for live output or a live compaction after a reload of a running turn. One response stays one block across a
load without a compaction (681). Codex (new turn id) is unchanged; old runs replay. The change is web view-model only:
`AIMessage.endedAtCompaction` (D-1), `endBlockAtCompaction` (D-2), the continue condition (D-3), and a
`compactionStatus` reset before a snapshot fold (D-4). No wire, server or stored-data change. The card's look is out of
scope (FU-001).

## Supported Scenarios And Real Usage

- Designer scenarios covered: SCN-001 (live, one compaction), SCN-002 (two in one turn), SCN-003 (opened from history),
  SCN-004 (running run opened, then compacts), SCN-005 (Codex, preserved), SCN-006 (681's one block, preserved),
  SCN-007 (reconnect: connection lost, page hidden 30 s or more).
- Real-use scenarios added from investigating the implemented behavior:
  - The connection is lost, and the node's turn goes on while the view is disconnected (output and a second compaction
    happen before it reconnects). Trigger: any network drop during a long turn.
  - The connection is lost while a compaction is still `compacting` (a Claude compaction runs 12 to 23 s in the
    recorded frames, so a drop inside it is ordinary use).
  - A Team member and an Org member view of a Claude member (the same snapshot application through the member stream).
  - The phone bundle (`/mobile`), which shows the same feed.
  - Grok, DeepSeek Harness and Antigravity compactions (same turn id), with the node's own payload builders.
- Designer scenarios recorded as `Technically Possible but Unsupported/Contrived`: none.

## Changed Behavior Summary

| Behavior ID / Boundary | Change Type | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| BEH-001 live same-turn compaction | Changed | E-1, AC-001, AC-002 | Rendered live proof on a real node; durable cross-boundary case |
| BEH-002 reload / reconnect | Changed | E-3, E-11, E-12, AC-003, AC-009 | Rendered reload and reconnect on a real node; durable reconnect case |
| BEH-003 opened mid-turn, then live compaction | Changed | E-7, AC-004 | Rendered journey and durable opened-at-every-step case |
| BEH-004 Codex | Preserved | E-2, AC-005 | Reuse P3 and `AgentCompactionLiveFlow.spec.ts` |
| BEH-005 one block across a load (681) | Preserved | E-4, AC-006 | Reuse `turnBlockContinuation.spec.ts` |
| BEH-006 old runs replay | Preserved | E-5, AC-008 | `pnpm test:conversation-order`, whole web suite |

## Finding During Execution: What The Node Stores After A Compaction (added while writing API-05)

The requirements and the design describe a reload as the stored frames holding the output before and after a compaction.
On a real node that is true only while the turn runs, or when the compaction failed. A successful provider compaction
moves the records before it into an archive segment, and the chat reads the active file and runtime-switch segments only
(`memory-file-store.ts` `readChatRawTraces`; `run_history.md`, Archive / Rotation / Retention Boundaries: "remain
active-file-only"). So a view that connects after the compacted turn is stored shows, from the last successful
compaction on: its card, then the output after it.

- The server is not changed by this ticket, and the history projection is out of its scope: not a failure of this
  change and not a change of the requirements' intent. Recorded as FU-003.
- Consequence for the plan: after-reload expectations are the node's stored rows. API-07 runs a second journey whose two
  compactions fail (real recorded failed frames), where the stored history keeps everything, so a reload of a finished
  run is also shown with each card between its parts.

## Finding During Execution: Whole-Probe Failures This Change Did Not Cause (added after API-16)

The whole phone probe failed `MSP-08` and `MSP-80`..`MSP-84`. `TESTING.md` Rule 9 asks for each cause.

- `MSP-80`..`MSP-84` (cause in the test): the recorder in `fixtures/stop-generation-wire.mjs` read the button on a 10 ms
  timer. Right after a press the page is busy and that timer fires up to 40 ms late, while the node answers within 25 ms,
  so a whole "Stopping…" fell between two ticks. The product renders it every time. Fixed on this branch as its own
  baseline commit (`ce3a8c3963`): the recorder also samples on every change of the button. This updates an existing
  test fixture that the desktop `test:e2e:stop-generation` probe shares, so that probe ran too.
- `MSP-08` (product defect, not this ticket): on the phone's Files screen a folder read that is still in flight when the
  open-time refresh replaces the tree fills a node the screen no longer checks. Reproduced by forcing that order, on this
  branch and on the base. Urgent follow-up `FU-005`; the case is left as it is, because it taps as a user does.

## Round 2: What Tells That A Turn Is Stored (TR-001)

`agentRunHistoryPage` cannot: `history-run-events.ts` closes every stored turn with `TURN_COMPLETED`, running or not.
The connect snapshot of an active run takes a turn from storage only after its end is seen and its records are written
(`agent-stream-sequence.ts`); until then the turn's frames are numbered. So `MSP-60-1` waits until the snapshot holds
the closing text and no numbered frame. Plan: API-15 only; prove the old and the suggested wait fail, and the new one
passes, with the turn end held on purpose.

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | No | none | n/a | n/a | n/a |
| API / transport / contract | No | none (frames read as they are) | implementation spec hand-writes the stored frames | the node's real frames, times and snapshot could differ from the hand-written shape | real node with a scripted Claude CLI; conversation-order |
| Frontend component / state | Yes | agent-block rule and snapshot fold | `compactionCardPlacement.spec.ts`, handler specs | rendered rows, real stores and streams | browser journeys |
| Browser integration / user journey | Yes | conversation feed, reconnect | fixture page (IMP-07) with synthesized frames | real streams, real reconnect, Team/Org member views | browser journeys |
| Authentication / session / permissions | No | | | | |
| Desktop renderer / web-equivalent UI | Yes | the feed the desktop renders | as above | as above | browser journeys (web-equivalent) |
| Desktop shell / Electron | No | no main, preload or packaging change | n/a | n/a | not needed |
| Process / lifecycle | No | | | | |
| Persisted-data transition | No (`Not Affected`) | in-memory field only | | | |
| Worker / queue / distributed | No | | | | |
| External integration (runtimes) | Preserved | Claude/Grok/DeepSeek/AGY compaction frames | payload builders have server unit tests | web placement for the non-Claude shapes | durable conversation-order case per runtime shape |

## Project Execution Discovery

- Assigned task worktree: `/home/autobyteus/workspace/autobyteus-60` (branch `autobyteus-60-compaction-card-placement`,
  no push remote), base `origin/personal` `db4d07c775` (still the tip of `personal` at the start of this round).
- Project type: pnpm monorepo; Nuxt web app, Node server, Electron shell; Node 22.
- Project testing guideline: `/home/autobyteus/workspace/autobyteus-60/TESTING.md`.
- Conflicting, missing, or unclear project instructions: one. `TESTING.md` Rule 9 allows a small local fix of a failure
  in the same branch; for the product defect behind `MSP-08`, production source stays with the implementation engineer
  and the ticket's scope, so it is recorded as an urgent follow-up and not fixed here. The test-side cause was fixed.
- Changed build-input paths: `None` (web source, specs, `docs/design-cases.md`, ticket files; the test files added by
  this round are not build inputs and import no new workspace package). No fresh-start build.
- Base moved during the round: `origin/personal` `e649c44e69` (autobyteus-55) was merged into the branch as
  `89a7a07962` for AC-008; the rerun plan is in `evidence/API-18-ac008-after-merge.log`.
- Required environment variables or secrets available: `N/A` (no real provider is used).

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` Test layers, Whole suites | layers and placement | renderer code in the phone bundle changed, so the whole phone probe runs once; phone behavior is proven by a case there with ID `MSP-<ticket>-<n>`; `pnpm test:conversation-order` under `env -i` |
| `TESTING.md` Forcing compaction early | provider cost rule | no live compaction against a real model unless the user asks: use deterministic layers and scripted runtimes |
| `TESTING.md` Browser probes | probe stack | probe-owned ports, node, data root; node accepts the probe's frontend origin; owner credential by `probe-node-access.mjs`; never record it |
| `TESTING.md` Machine load | one heavy run at a time | cap web workers at 2; load checked before each heavy run |
| `autobyteus-web/AGENTS.md` | git | never `git add -A` |
| `autobyteus-server-ts/tests/fixtures/claude-compaction/claude-compaction-frames.ts` | real SDK 0.3.280 / CLI 2.1.283 compaction frames | the scripted CLI emits these shapes |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Server build | worktree | `pnpm -C autobyteus-server-ts build` | `env -u NODE_ENV` (shell has `NODE_ENV=production`) | `dist/app.js` | untracked `dist/` |
| Phone bundle | worktree | `pnpm -C autobyteus-web build:mobile-web` | | `autobyteus-web/dist/public/index.html` | untracked |
| Test node | probe temp root | `node dist/app.js --host 127.0.0.1 --port <free>` with temp HOME and data dir, `CLAUDE_CODE_EXECUTABLE_PATH=<scripted CLI>` | explicit env allowlist | `/rest/health` | SIGTERM to its own process group; temp root removed |
| Desktop web | `autobyteus-web` | `nuxi dev` against the node through a probe TCP proxy | the proxy is how the probe loses the connection | `waitForDevServerReady` | SIGTERM to its own process group |
| Browser | probe | headless `/usr/bin/chromium` via `playwright-core` | | | closed by the probe |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Claude runtime without a model | new fixture `autobyteus-server-ts/tests/fixtures/claude-compaction/claude-scripted-turn-cli.mjs` (the SDK starts it as `claude`) | no account, no network; temp HOME | durable fixture |
| Agent, Team, Org definitions and runs | public GraphQL on the probe node | probe-owned data root | removed with the temp root |

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related Requirement / AC | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `autobyteus-web/services/eventMonitor/__tests__/compactionCardPlacement.spec.ts` (new in this ticket) | exact rows for P1–P3, R1–R3, S1 | AC-001..AC-005, AC-009 | Still Valid | IMP-02, IMP-01 red on base | reuse |
| `.../handlers/__tests__/turnBlockContinuation.spec.ts`, `agentStatusHandler.spec.ts` | 681's cases; compaction close | AC-006 | Still Valid | IMP-02 | reuse |
| `components/workspace/agent/__tests__/AgentCompactionLiveFlow.spec.ts` | Codex-shape split | AC-005 | Still Valid | IMP-02 | reuse |
| `test-support/conversation-order/` (H-mixed) | every way of opening shows the same rows; its one compaction is a boundary after a turn ended | BEH-006 | Still Valid, but incomplete: it has no compaction inside a turn and asserts only equality, which a bug common to every way of opening passes | read `syntheticRunHistory.ts`, `conversation-order.integration.test.ts` | add a compaction suite (below) |
| `autobyteus-web/tests/e2e/mobile-shell-probe.mjs` | phone journeys | all phone behavior | Still Valid; no compaction case | read | add `MSP-60-1`; run the whole probe |
| `autobyteus-web/tests/e2e/fixtures/stop-generation-wire.mjs` (its button recorder; `MSP-80`..`MSP-84`, `SGD-01`..`SGD-08`) | records the composer button's states | not this ticket (autobyteus-533 behavior) | Needs Update (added after API-16): it skipped states | `evidence/API-16-stop-cases-cause.log` | baseline fix |

No existing test asserts the removed behavior (a same-turn compaction continuing the block): IMP-01/IMP-02 show no
expected output changed outside the new cases, and the whole web suite passed apart from the known flaky spec.

## Planned Cases

| Case ID | Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-01 | AC-001..AC-006, AC-009 | web stream handlers and feed builder | Reused | IMP-02 | `f089860e40` is the reviewed code; no code changed since |
| API-02 | AC-001..AC-004, AC-009 | the three production decisions | Reused | IMP-03 | same |
| API-03 | — | web guards | Reused | IMP-06 | after `cd09098aec` only a doc comment and three unreferenced type fields changed |
| API-04 | AC-008 | whole web suite, script tests | Reused | IMP-08, IMP-08b, IMP-11 | same; base unchanged |
| API-05 | AC-001..AC-004, AC-007, AC-009, REQ-004 | node recorder, stored window, stream snapshot, Team/Org adapters → web handlers, feed builder | Durable | `pnpm test:conversation-order` under `env -i` | cross-boundary regression guard with the node's own frames and payload builders |
| API-06 | same | negative control of API-05 | Temporary Probe | API-05 with the four production files at `db4d07c775` | shows the new cases detect the bug |
| API-07 | AC-007, AC-001..AC-003 | real node → desktop web | Journey | live from the start with text and tool calls around two compactions; page reloaded; run stopped and reopened. Run A: both succeed; run B: both fail | rendered proof |
| API-08 | AC-009 | real node → desktop web, lost connection | Journey | drop the connection after compaction 1 while the turn runs; the turn goes on while disconnected; reconnect | rendered proof |
| API-09 | AC-009 | lost connection while `compacting` | Journey | drop while the compaction runs; reconnect; finish | rendered proof |
| API-10 | AC-009 | page hidden 30 s or more | Journey | hide the page 31 s while the node compacts and writes; show it | SCN-007's other trigger |
| API-11 | AC-003, AC-004 | opened mid-turn | Journey | open a running run before a compaction and watch it compact; reload after a compaction while it runs | rendered proof |
| API-12 | AC-007, AC-009 | Team member and Org member views | Journey | Claude member: live, lost connection, reload | reviewer's request |
| API-13 | AC-007 | negative control of the journeys | Temporary Probe | API-07 with the four production files at `db4d07c775` | the real frames reproduce the bug without the fix |
| API-14 | ASM-001 | card time against next output time | Temporary Probe | equal-millisecond rows through the live handlers; time gaps measured on the node runs, also with all frames written at once | decides whether the assumption can fail |
| API-15 | AC-007 | phone bundle | Durable | `test:e2e:mobile-shell -- --cases=MSP-60-1` | guideline: phone behavior is proven on the phone bundle |
| API-16 | AC-008 | whole phone probe | Existing Test | `pnpm -C autobyteus-web test:e2e:mobile-shell` | guideline: once per ticket |
| API-17 | — | typechecks and architecture rules for the added test files | Existing Test | both typechecks; `tests/architecture` | new test files |
| API-18 | AC-008 | merged state | Existing Test | `git fetch`; merge `origin/personal` if it moved, plan by impact | AC-008 "after the final merge" |

- Test progress log needed: `Yes`

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| API-05 | `test-support/conversation-order/compaction-card.integration.test.ts` with its histories | the regression (681) passed every existing guard because none had a same-turn compaction inside a turn across the node-to-view boundary |
| API-15 | `autobyteus-web/tests/e2e/mobile-compaction-card-cases.mjs` (`MSP-60-1`) and the scripted Claude CLI fixture | phone behavior is proven on the phone bundle |

## Durable Coverage To Update

| Case ID | Existing Path / Test | Required Update | Notes |
| --- | --- | --- | --- |
| API-05 | `test-support/conversation-order/conversationEntryPoints.ts`, `syntheticRunHistory.ts`, `README.md` | a reconnect option for the live entry point; compaction steps from the runtimes' own builders | existing cases unchanged |
| API-15 | `autobyteus-web/tests/e2e/mobile-shell-probe.mjs` | import and call the new case module | |
| API-16 | `autobyteus-web/tests/e2e/fixtures/stop-generation-wire.mjs` | sample the button on every change, not only on the timer | baseline fix, own commit |

## Durable Coverage To Remove

None.

## Desktop Application Validation Plan

- Desktop framework / shell: Electron.
- Instructions used: `TESTING.md` "Choosing the path", "Browser probes".
- Web-equivalent behavior: everything this change does (renderer view model).
- Shell-specific or lifecycle behavior: none changed.
- Chosen approach: browser journeys against a built node of this worktree. A packaged desktop run would exercise no
  further changed code.
- How the run avoids disturbing an already-running desktop application: own ports, data root and HOME; the node of the
  machine's own AutoByteus (port 8000) is never touched.

## Live Environment And Fixture Plan

- Startup order: server build, node, frontend, browser.
- Environment choices that matter: `CLAUDE_CODE_EXECUTABLE_PATH` = scripted CLI; `autoExecuteTools: true`.
- Health checks: `/rest/health`; dev-server ready probe.
- Seed data: one workspace folder, agent/team/org definitions created through GraphQL.
- Identities: the probe's launch owner credential; the phone's own pairing credential.
- Journeys: API-07..API-13, API-15.
- Evidence: screenshots, drawn rows as JSON, the node's stored history frames, node log excerpts.
- Cleanup: processes and temp roots the probes created.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| A compaction by a real Claude model | `TESTING.md`: not required proof and not run unless the user asks (paid, outcome depends on the model) | low: the frames used are recorded from the real SDK and CLI | `No` | none |
| Packaged desktop app | renderer-only change | negligible | `No` | none |

## Ambiguities Or Reroute Triggers

None that stops validation. The stored-history rule above (FU-003) is stated in the result and its handoff, so the
reader of AC-007 "after a reload" knows what a finished run shows.

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `Yes`
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: `N/A`
- Notes: —
