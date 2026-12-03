# Implementation handoff: autobyteus-725 Round A (small-reds-725)

- Ticket: autobyteus-725, Round A only. Classification kept: **Medium / Low, direct route** (test code; no product change).
- Worktree `autobyteus-worktrees/small-reds-725`, branch `codex/small-reds-725`: one commit on `origin/personal` @ `cea3d26c5b` (work done on `4a8c53c0f4`, rebased at commit time).
- Revision record: [implementation-revision-record.md](implementation-revision-record.md) (IR-001).
- Evidence: `evidence/` (every log headered: tree, changed files, env, date, uptime before and after, exit).

## Scope of this commit (DEC-A5 / SR-003, the PM's decision after the A3 stop)

- **Test code only. No product source changed:** `git diff origin/personal -- '*/src/**'` is empty. The files are listed under "Changed files" below.
- **In:** A4, A2, A3's probe fix (Org members through `units`, turns by status), A1b, and RC-13 (A1's launch count).
- **Moved out to Round C (with C1):** RC-12, the remote Team that never idle-stops. Its temporary log-only diagnostics are kept as a patch for Round C (`evidence/A1-apply-diagnostics.py`). They were reverted from `src` (no diff) and removed from `dist` (the build output, which held them, was deleted). They are in no commit.
- **Not in 725:** the Org send banner (FU-001), which is **autobyteus-727** (product). The `origin` hardening (FU-002) becomes a Round C design note.
- **Refresh:** the work was done on `4a8c53c0f4`. At commit time `origin/personal` had moved to `cea3d26c5b` (autobyteus-710: `mcp-server-management` and `persistence/file/store-utils.ts`), so the commit was rebased onto it, cleanly (no shared file).
  - **688 Part B has not landed**, so nothing touching the probes needed resolving.
  - Rerun where the two sides meet: my 16 changed non-gated test files plus 710's `file-provider.preserve.test.ts`, 17/17 files and 141 tests (`evidence/IMP-99-after-refresh-meeting-point.log`); the server typecheck at baseline again (`evidence/IMP-99-server-typecheck-after-refresh.log`).
  - Runs before the refresh carry tree `4a8c53c0f4` in their headers.

## Result summary

| Item | Cause | Fix (test code) | Evidence |
|---|---|---|---|
| A4 N1 | 695 made `origin` required; test-built `TURN_STARTED` events had none | `origin` on 51 sites in 15 files | N1 6/6; whole unit suite green |
| A2 Team cells | sent on `/ws/agent-team` before `CONNECTED` (refused `SESSION_NOT_READY`) | `openTeamStream` awaits `waitConnected` | 7 pass / 6 gated skip; control without the wait: both Team cells red |
| A3 probe | stale Org reads (members are `units` now) and turn waits | Org members through `units`; turns by `/ws/run-status` | RSM-01..07 Pass |
| A1b probe test | real OS event against the 5 s test limit, and a single sentinel write racing a new FSEvents stream | shared wait and timeout; sentinel rewritten every 500 ms | 4/4 |
| A1b DCF-E2E-007 | the raw watch was not up before the write | `osFileEvents` awaits the watch through its sentinel (rewritten every 500 ms) | suite 10/10 at load 38 |
| RC-13 | 638's boot restore relaunches the person-started delegator before the count taken after `start()` | count launches before `alpha.start()` (two places) | code reading; A1 run not possible (load) |

**New base reds found: none** beyond the items of this round. The whole server unit suite is green (1163 files, 9690 tests); no other red was seen in any run here.

**Product findings (not fixed here):** FU-001 = autobyteus-727, the Org send "connection lost" banner after a switched member's delivered message (A3 section). FU-002: the `origin` hardening proposal (A4 section), now a Round C design note.

## A4 — `TURN_STARTED` without `origin` (REQ-A4, DEC-A4, AC-A4)

### Cause and fix
- N1 (`tests/agent-work-journal/services/work-journal-run-updater.test.ts`) published `TURN_STARTED` with no `origin`. 695 (`4ee91427f6`) made `origin` required, so `resolveAgentRunTurnStartOrigin` throws in the run's input lifecycle.
- I fixed every test that builds a canonical `TURN_STARTED` run event without `origin`, gated e2e/integration files included. That is 51 sites in 15 files.
  - I used `"input"` for a turn opened by a forwarded message.
  - I used `"provider"` for the two notice turns no input opened: `runtime-memory-system-task-notification.test.ts` (the Claude/Grok notice turn, and "other producers").
  - `lifecycle-status-event-transformer.test.ts`'s `turnEvent` helper now adds `origin` for `TURN_STARTED`.
- Left as they are, because they do not build a run event:
  - expected-type lists and mapping tables (`agent-run.test.ts:1094`, `agent-run-event-pipeline.test.ts:34`, `lifecycle-status-event-transformer.test.ts:79`, `codex-reasoning-block-converter.test.ts:218`, `acp-provider-started-turns.test.ts:132`, `autobyteus-stream-event-converter.test.ts:8/205`, `application-agent-stream-event-projector.test.ts:64/131`, `agent-status-websocket.integration.test.ts:311`);
  - Team/presentation events, whose `TURN_STARTED` details type is `{ turnId }` with no `origin` (`run-agent-access`, `agent-team-stream-handler`, `team-execution-view-projector`, `application-agent-runtime-source`, `application-agent-communication-ws`);
  - provider-native notifications (Codex, Claude, native stream), which go through the converters;
  - `helpers/session-renewal-wiring.ts`, which already sets `origin`.
- Scanner and fix scripts: `evidence/A4-scan-turn-started.py`, `evidence/A4-fix-turn-started-origin.py`.

### Producers (DEC-A4 confirmed by reading; no real producer lacks `origin`)
- `TURN_STARTED` run events are built only by the backend converters:
  - AutoByteus: `autobyteus-stream-event-converter.ts:185-187`. The ternary is keyed on `eventType === TURN_STARTED`, so every one gets `"input"`.
  - Codex: `codex-turn-event-converter.ts:56`.
  - AGY: `agy-stream-event-converter.ts:64`.
  - Claude: `claude-session-event-converter.ts:233-235`, using the tracker's typed origin.
  - ACP: `acp-session-update-converter.ts:88`, through `openTurn(turnId, { origin })`. Grok Build and DeepSeek harness are ACP profiles.
- Nothing else in `src` builds one. The presentation and Team `TURN_STARTED` are other types.

### Results
- N1 alone: 6/6 (`evidence/IMP-A4-01-work-journal-N1.log`).
- **Whole server unit suite, once** (`pnpm test:unit`, load 24 at start): **1163 files passed, 5 skipped (the gated live/perf files); 9690 tests passed, 9 skipped; exit 0** (`evidence/IMP-A4-02-server-unit-whole.log`). No same-cause failure remains, and "no valid turn origin" appears nowhere in the log. **Other reds in the unit suite: none.**

### What the throw does (`agent-run.ts:337-351` → `dispatch-processed-agent-run-events.ts:41-42` → `agent-run-input-lifecycle.ts:16`)
From reading:
- **Is the event delivered?** Yes. The pipeline runs and every event of the batch reaches the run's listeners first (`dispatch-processed-agent-run-events.ts:41`): stream, memory recorder, journal, statuses. Only then is `onCanonicalEventsDispatched` called (`:42`), and it throws at that `TURN_STARTED`.
- **Does dispatch stop?** Only for the rest of that batch's bookkeeping. The throw skips:
  - the input observation of every later event in the same batch (a `TURN_COMPLETED`, `TURN_INTERRUPTED` or `ERROR` behind it is not observed);
  - `reconcileUncertainDispatch()`, `reconcileAndPublishInputState()` and `termination.scheduleRootShutdownEvaluation()`;
  - `drainInputAfterLifecycleChange()` (`agent-run.ts:353`).

  The queue itself recovers: `AgentRunEventDispatchQueue` catches the tail, so later batches dispatch.
  - From a backend batch, the error is caught and logged as `[AgentRun] failed to publish runtime events for run …` (`agent-run.ts:131-139`).
  - From `publishEvent()`, the caller's promise rejects. That is N1's path.
- **Does the run turn to error?** No. Nothing publishes an `ERROR` or an error status. The statuses the pipeline built (`running`) were already delivered.
- **The real cost is silent input-state damage:**
  - The forwarded input is never tied to its turn: no `turn_associated` notice, and the active `start_turn` claim gets no `observedTurnId` (`agent-run-input-admission-state.ts:294-316`).
  - If the turn's end is in the same batch, that end is never observed. The input can stay unfinished, the next queued input may not be claimed, and the root's quiet-shutdown evaluation (the delegated idle schedule's input) is skipped for that batch.
  - Worst case: a run whose next messages wait until some later batch happens to reconcile.
**Confirmed by a temporary unit probe.** It was never committed; its source is `evidence/A4-turn-origin-throw.probe.test.ts` and its log `evidence/IMP-A4-03-throw-probe.log`. The steps: post "first", then one backend batch [`TURN_STARTED`, `TURN_COMPLETED`], then post "second".

| | with `origin: "input"` | without `origin` |
|---|---|---|
| Events delivered to listeners | `TURN_STARTED`, `TURN_COMPLETED` (and statuses) | the same: delivered |
| "first" input | forwarded, then finished (entries empty, rev 4) | **stays `forwarded` (turn-1) forever** |
| "second" input | dispatched (turn-2) | **stays `queued`: never dispatched** |
| Backend dispatches | 2 | **1** |
| `publishEvent(TURN_STARTED)` | resolves | **rejects** "TURN_STARTED has no valid turn origin (origin: null)." |
| Log | — | `[AgentRun] failed to publish runtime events for run '…': Error: TURN_STARTED has no valid turn origin` |
| Error status / ERROR event | none | **none** (the run does not turn to error) |

So one producer omitting `origin` would **silently stall the run's input queue**: messages accepted, never sent, no error shown. No producer omits it today (DEC-A4). This is why the proposal makes the omission impossible by type and harmless at runtime.

### Proposal (no product change this round)
1. **One typed constructor all producers use**, e.g. `turnStartedEvent({ runId, turnId, origin, statusHint })` in `agent-execution/domain`, with `origin: AgentRunTurnStartOrigin` required by type.
   - The five converters (AutoByteus, Codex, AGY, Claude, ACP) call it instead of building the payload.
   - Then a producer without `origin` does not compile, and tests can use the same constructor (fixtures cannot drift again, which is what happened here).
2. **Never throw inside `onCanonicalEventsDispatched`.**
   - Validate `origin` where the batch enters the run, before delivery. On a missing or unknown value, log one warning naming the run and runtime, and treat the turn as `"provider"`.
   - Why `"provider"`: a turn treated as provider never claims a message, so a wrong guess cannot attach the wrong input to a turn. The backend's own dispatch result still settles an input it forwarded.
   - Also make the post-delivery steps run in a `finally`, so one observer's error can no longer skip reconcile, drain and the shutdown evaluation.
3. A unit case for the boundary: a batch [`TURN_STARTED` without origin, `TURN_COMPLETED`] leaves the input finished and the next input dispatched.

## A2 (715) — credential-proxy Team cells

- **Cause (first hypothesis confirmed):** both Team cells opened `/ws/agent-team/<id>` and sent the member messages before `CONNECTED`. Since 461 a command before `CONNECTED` is refused `SESSION_NOT_READY`, so the lead's turn never ran, and its probe `result.json` was never written within 90 s (219's base run, `evidence/source/219-api-e2e/base-github-fake.log`).
- **Fix:** `openTeamStream(teamRunId)` opens the socket, collects frames and awaits `waitConnected(frames)` (the shared helper in `tests/e2e/helpers/agent-stream-frames.ts`). Both Team cells use it.
- **Runs:** the fake-GitHub copy of the suite (219's approach: a local fake GitHub and a made-up token). The **vault was not set or read**. The copy was generated by `evidence/A2-make-github-fake.py`, run, and deleted by exact name.
  - With the fix: **7 passed, 6 skipped** (the live-runtime cells). Both Team cells pass: lead with variables, helper/no-skill member without (`evidence/IMP-A2-01-credential-proxy-fake-github.log`).
  - **Control, same tree and gates, the suite at HEAD (no wait):** both Team cells fail after 90 s, 5 others pass (`evidence/IMP-A2-02-control-without-connected-wait.log`).
- **Product:** with the wait, the lead's turn runs with the variables and the helper's does not. No product defect. The second hypothesis (the per-run probe folder) was not needed.

## A1b — `os-file-event-probe.test.ts:33` and DCF-E2E-007

Both have the same root: a **fresh FSEvents stream starts asynchronously** on its own thread, seconds late on a busy Mac. A write made before it is up is **never** delivered (TESTING.md rule 12), and a delivered event can arrive after 5 s.

- **`os-file-event-probe.test.ts`** (the unit cases that need a real OS event):
  1. They waited the helper's 10 s default against vitest's 5 s test limit. They now use `probeMs: OS_FILE_EVENT_WAIT_MS` and the test timeout `FILE_EVENT_TEST_TIMEOUT_MS` (`tests/helpers/os-latency-under-load.ts`).
  2. The shared helper `osDeliversFileEvents` (`tests/helpers/os-file-event-probe.ts`) wrote its sentinel **once** right after `fs.watch`. A write before the stream was up meant a false `ENVIRONMENT` label. It now rewrites the sentinel every 500 ms until the watch reports it or `probeMs` ends, and awaits any write still in flight before removing it (so no sentinel is left behind; the test checks this).
- **DCF-E2E-007** (`agent-package-definitions-live-refresh.e2e.test.ts`): 708's whole run at load 54 failed with "ENVIRONMENT: the OS delivered no file event for agents/apar-fresh-scout within 30000 ms" (708 `evidence/api-e2e/R2/API-R2-07-server-e2e.txt:172`). The test's raw watch started right before the write, without waiting for the stream.
  - `osFileEvents()` is now async. It returns only once its own raw watch has reported its sentinel (`.raw-watch-up-<id>` at the package root, which the package watcher does not watch). The sentinel is rewritten every 500 ms until then, within `OS_FILE_EVENT_WAIT_MS`, and is removed afterwards.
  - The three callers `await` it. In (a), `writtenAt` is taken after the watch is up.
- **Runs:**
  - `os-file-event-probe.test.ts` 4/4 (`evidence/IMP-A1b-01-os-file-event-probe.log`).
  - The helper's other unit user (`chokidar-watcher-runtime-links`) passes (`evidence/IMP-A4-04-…`).
  - The live-refresh suite, whole and gated: see below. (An earlier pass with a single sentinel write is kept as `…-single-sentinel-write`.)
  - **Final live-refresh run (sentinel rewritten):** 10/10, DCF-E2E-007 included, at load 38 (`evidence/IMP-A1b-02-live-refresh-suite.log`, receipt `evidence/A1b-live-refresh-receipt/`).

## A3 (711) — `runtime-switch-members-probe.mjs`

- **Probe changes:**
  - Org members are read through the Org file's `rootOrg.units`. An agent unit comes from its own `run_metadata.json`. A Team unit's members come from its Team file, with the address `unit.address + member.address`.
  - Turns are waited for by status: `/ws/run-status`, `running` then `idle`, and `running` then `error` throws. The seeding sends (`talkTeam`, `talkOrg`) use this.
  - RSM-07 reads the answer from the member's own folder under `memory/`.
- **Run** (all cases, load 37): **RSM-01..07 Pass**, no browser errors, clean teardown (`evidence/IMP-A3-01-runtime-switch-members.log`, screenshots and `runtime-switch-members-evidence.json` in `evidence/A3-runtime-switch-members-out/`). 688 Part B has not landed on `personal`, so this ran on the base.
- **Does switching work?**
  - Org direct agent (RSM-02, `/direct`): **yes**. The pending switch is held on that member only; the first message switched it (one committed segment, one marker); the row shows Antigravity CLI.
  - Org Team member (RSM-03, `/crew/worker`): **yes**, the same.
  - Org undo (RSM-07): the original binding and session return, with no pending field.
  - Team (RSM-01) and delegated copy (RSM-04/06): yes.
- **PRODUCT FINDING (round stopped; reported to the Solution Designer at once):**
  - In RSM-02 and RSM-03 the switched Org member's first composer message is delivered and answered, yet the page shows "The connection to the node was lost while sending. Your message is back in the message box…" and the composer still holds the text.
  - RSM-01 (Team) has no warning.
  - The source is `MessageNotDeliveredError('unknown')`, raised when the Org stream socket closes during the send (`agentOrgStreamingService.ts:371`).
  - The probe asserts segments and markers, not this warning, which is why it reports Pass.
  - Screenshots: `rsm02-direct-after-switch-live.png`, `rsm03-nested-after-switch-live.png`, and `RSM-01-after-switch-live.png` for comparison.

## A1 (714) — `remote-delegation-two-server.e2e.test.ts`

- **Not run.** It needs load ≤ 20; the load was 20-82 all afternoon (the host's virtualization VM, `fseventsd`, `mediaanalysisd`). Two attempts were refused by the guard (22.4, 29.7).
- **RC-13, cause found by reading, fixed in the test:**
  - Since 638, a restarted node brings back the runs a person started, in the background after it listens (`server-runtime.ts:255`, `RunningRunRestorer`). Alpha's solo delegator and its Team have no `delegatedFrom` or `containedIn`, so they are restored.
  - RC-13 counted `alpha.launches()` after `alpha.start()` returned. When the restore's `--conversation` launch came first (likelier under load), the slice was empty: "standalone delegator woken: expected [] to have a length of 1" (219's base run, 7.9 s against 12.6 s green).
  - Both counts (the reply wake and the cold wake) are now taken **before** `alpha.start()`, so either path is counted and "launched once" still catches a double launch.
  - Note for the design: with 638, the cold case's "the Team link alone wakes the lead" holds only when the reply arrives before the boot restore.
- **RC-12: moved OUT to Round C with C1 (DEC-A5 / SR-003).** What Round C inherits:
  - In 219's control and rerun, the remote Team was still up at the full bound, 346 s after `busyFrom` (the expected stop is about 150 s). So the Team never stopped; this is not slowness.
  - Candidate: `DelegatedTeamIdleShutdown` does nothing when a fire finds the Team not quiet and waits for a later quiet signal. If none comes (for example, the background task's end is not seen as a Team event after a member was restored alone), it never re-arms.
  - The log-only diagnostics patch, never run: `evidence/A1-apply-diagnostics.py`. It logs every status and background event the schedule sees, and each fire with its quiet answer and the leaf statuses. Apply it to `src`, build, run the whole file with `REMOTE_E2E_EVIDENCE_DIR`, and read beta's log for `[725-DIAG]`. It is reverted from `src` and absent from `dist` here, and is in no commit.
- **Load-sensitivity:** the A1 file was not run in this round, so whether RC-13's fix holds a whole run at load ≤ 20 is for the next run of the file (API/E2E or Round C).
- **Same idle rule, local and remote?** Yes: one owner, `DelegatedTeamIdleShutdown` (its doc: "local or started by a peer"). It arms on idle, offline or error, or on a background task's end, and once at open; it cancels on running or initializing; on fire, `shutDownIfQuiet()`. The standalone `DelegatedRunIdleShutdown` follows the same "not quiet: wait for the next quiet signal" rule.

## Changed files (test code only; 21 files)

- **A4 (origin on test-built `TURN_STARTED`):**
  - `tests/agent-work-journal/services/work-journal-run-updater.test.ts`
  - `tests/e2e/run-history/run-projection-toolcalls-graphql.e2e.test.ts`
  - `tests/integration/run-history/codex-mcp-tool-args-projection.integration.test.ts`
  - `tests/unit/agent-execution/{agent-run-background-task-status,agent-run-event-time,agent-run-input-preface}.test.ts`
  - `tests/unit/agent-execution/events/{agent-run-event-pipeline,agent-segment-lifecycle-event-transformer,lifecycle-status-event-transformer}.test.ts`
  - `tests/unit/agent-memory/{runtime-memory-event-accumulator,runtime-memory-system-task-notification}.test.ts`
  - `tests/unit/application-agent-streaming/application-agent-stream-subscription.test.ts`
  - `tests/unit/restart-resume/restart-notice.test.ts`
  - `tests/unit/run-history/projection/stopped-tool-call-read-back.test.ts`
  - `tests/unit/services/agent-streaming/agent-stream-handler.test.ts`

  All paths above are under `autobyteus-server-ts/`.
- **A2:** `autobyteus-server-ts/tests/e2e/credential-proxy/github-credential-proxy-runtime-shells.e2e.test.ts`
- **A1b:**
  - `autobyteus-server-ts/tests/helpers/os-file-event-probe.ts`
  - `autobyteus-server-ts/tests/unit/e2e-helpers/os-file-event-probe.test.ts`
  - `autobyteus-server-ts/tests/e2e/agent-definitions/agent-package-definitions-live-refresh.e2e.test.ts`
- **RC-13:** `autobyteus-server-ts/tests/e2e/remote-collaboration/remote-delegation-two-server.e2e.test.ts`
- **A3:** `autobyteus-web/tests/e2e/runtime-switch-members-probe.mjs`
- **Ticket:** `tickets/in-progress/small-reds-725/` (this handoff, `implementation-revision-record.md`, `evidence/`)

## Checks

- **Whole server unit suite:** green (`evidence/IMP-A4-02-server-unit-whole.log`). It ran before the A1b helper change and the RC-13 edit. The helper's unit users (`os-file-event-probe.test.ts`, `chokidar-watcher-runtime-links.test.ts`) were rerun after it and pass. RC-13 is an e2e file, outside the unit suite.
- **Server typecheck against the baseline:** PASS. Production 0 errors; test files 965 errors in 296 files = the baseline, 965 in 296 (`evidence/IMP-99-server-typecheck.log`, on the final tree).
- **Builds the runs used:** A1b, A2 and A3 ran on a server build that also held the temporary RC-12 log lines. They only print `[725-DIAG]` lines from a delegated Team's idle schedule; no product behavior changed. That build is deleted.
- **Not run:** the whole A1 file (load), so RC-13's fix is unproven by a run. The unit suite after the last edits was also not rerun (one heavy run per round; the edits since touch only e2e files and one helper's timeout path, whose unit users were rerun).

## For API/E2E

- **Builds needed:** a fresh `pnpm -C autobyteus-server-ts build` (the worktree has no `dist` now) and `test:integration:prepare` before the A1 file.
- **A1:** `remote-delegation-two-server.e2e.test.ts` whole, at load ≤ 20. RC-13 should pass. RC-12 is expected red until Round C (it moved out).
- **A2:** the suite's command is in its header. Without vault keys the live-runtime cells skip. The fake-GitHub copy (`evidence/A2-make-github-fake.py`) is how the scripted Team cells were proven without the expired token.
- **A3:** `pnpm -C autobyteus-web test:e2e:runtime-switch-members`. It reports Pass while autobyteus-727's banner shows: check the screenshots, not only the verdicts.

## Cleanup

My `/tmp/t725` files were deleted by exact name (see the IR record). The untracked `dist/` folders of the SDK packages and `applications/brief-studio/` came from the prebuild and `test:integration:prepare`. They are not committed and are left for the next stage's builds.

## IR-002 — Local Fix CR-001 (CRR-001, F-01 of API-REV-001): RC-13 wakes only by the reply or the Team link

- **What CR-001 found:** IR-001 moved RC-13's launch counts before `alpha.start()`. That let 638's boot restore of the running roots satisfy the reply-wake and Team-link-wake assertions, which accepted the race instead of removing its cause.
- **Fix (test code only, `remote-delegation-two-server.e2e.test.ts`, RC-13):**
  - **Counts back after `alpha.start()`** (both places), so they again mean "launched by the reply / the Team link".
  - **The race removed at its cause.** Before the first `alpha.stop()`, the owner stops the solo delegator and alpha's Team, through the standard `terminateAgentRun` / `terminateAgentTeamRun`, waiting until the entry agent has no process. Before the cold restart, the owner stops the Team again, because the studio reply had woken it. They are then not running at the stop, so 638 does not bring them back, and only the reply or the Team link can relaunch them.
  - **Proven at each restart:** while alpha is stopped, the test reads alpha's running-run record (`<data>/restart-resume/running-runs.json`, what the next start brings back) and asserts it holds neither root (the Team, for the cold restart).
  - **The Org root needs no Stop:** an Org is never recorded (638 DEC-004, `RECORDED_KINDS` = agent and agent_team), so the Org assertion already depends on the reply alone.
  - **Every existing assertion is kept unchanged:**
    - "standalone delegator woken" toHaveLength(1);
    - the Team and Org `delegatorRelaunched`;
    - links and back-links unchanged;
    - the cold `some(coldWoken)` and "woken once".
- **No Design Impact:** stopping the roots did not change the delegation links or back-links. Those assertions pass, and the replies restore the owner-stopped roots (the inbound path restores any stored root, `collaboration-root-resolver.ts`).
- **Run:** the whole file at load 11 (clean build, no diagnostics; `test:integration:prepare` done earlier): **61/61 passed**, exit 0, 822 s (`evidence/IMP-CR001-02-remote-delegation-whole.log`; receipt and all five servers' logs in `evidence/CR001-remote-e2e/`).
  - RC-13 passed in 14.4 s, with its two new record assertions.
  - Alpha's log shows the boot restore working on the other person-started roots ("Running runs after the restart: 7 / 7 / 9 / 18 brought back"). Neither delegator root was among them, by the record assertion.
  - **RC-12 also passed** in this run (152 s; the load was 11 at the start and 60 by the end). It stays a Round C item (DEC-A5): one green run at normal load does not explain 219's two reds at 346 s.
- **Optional (not done):** a separate case for 638's boot restore of running roots in the two-server file. The restore is covered elsewhere (`restart-resume`, `context-file-storage-runtime.e2e`), and here it was seen working in alpha's log. Not folded into RC-13.
- **Typecheck:** PASS. Production 0; test files 965 in 296 = the baseline (`evidence/IMP-CR001-03-server-typecheck.log`). Build: `evidence/IMP-CR001-01-build.log`.
- **Changed in IR-002:** only `autobyteus-server-ts/tests/e2e/remote-collaboration/remote-delegation-two-server.e2e.test.ts` (RC-13), plus this ticket's documents and evidence. Test code only; no product source.
