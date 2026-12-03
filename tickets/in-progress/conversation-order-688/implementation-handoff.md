# Implementation Handoff — autobyteus-688

## Merge of origin/personal 464bda0e9b (IR-016), delivery's seventh base refresh

`origin/personal` `464bda0e9b` is merged as commit `b730f7fbdf` (parents `b900837b57`, `464bda0e9b`; merge base `bade199959`).
- Validated before it: `b900837b57` (code `41dc2ade92`, CRR-023).
- The merge freeze on `origin/personal` started at this commit. The Solution Designer was told its hash at once.
- New on the base: 725 Round B (test code) and `runtime-switch-delegated-restore` (product code, `0f12e06d1a`).
- Evidence: IMP-31, [evidence/IMP-31-merge-personal-464bda0e9b.log](evidence/IMP-31-merge-personal-464bda0e9b.log).
- No push and no release.

**The conflicts:**
- `non-tool-record-lines.ts` (production): Part B's `parseTeammateMessage` from `received-message-envelope` (DEC-013), plus the base's `TASK_DELEGATION_NOTICE_SENDER_ID` import. The journal shows the work packet as "New task:". Nothing else anywhere uses the deleted `teammate-message-envelope`.
- `agy-actual-solution-designer-skill-org-probe.mjs` and `agy-process-restart-focus-continuation-probe.mjs` (live): 725's shared live AGY model import and header, then Part B's `historyEntriesOfFrames` and `memberHistory`. Each file uses both.

**The recorder question: it carries, so there is no Design Impact.** Since `0f12e06d1a`, a run has saved conversation when it holds a `user` or `assistant` record, or a raw `system_task_notification` whose `sender_id` is `system.task_delegation` (a delegated run's work packet). Part B still writes that record on every writer:
- **External runtimes (Claude, Codex, AGY):**
  - The packet is an input presented as a notice. Under C-3 it publishes its `SYSTEM_TASK_NOTIFICATION` row event, with that sender and its turn id, right after its turn's start.
  - `RuntimeMemoryEventAccumulator.recordSystemTaskNotification` writes a `system_task_notification` record with that `senderId`. `TASK_DELEGATION_NOTICE_SENDER_ID` has been a recorded sender since 677 S-3.
- **Native:** `autobyteus-ts`'s `MemoryIngestInputProcessor` writes a presented-as-notice input as `system_task_notification` with its `senderId`. Part B did not change it.
- **Proven end to end:** `runtime-switch-native-built-server.e2e` passes on the merged tree (10/10), including RS-10, the base's own case. A delegated copy whose first turn fails before any reply continues with its Task, on its own runtime and after a switch.
- **The base's unit tests pass:** the inspector, `run-conversation-availability`, `configured-agent-activation-planner`, and the "New task:" journal lines.

**The rerun plan (IMP-31):**
1. **Cheap gates:**
   - frozen install: OK;
   - both typechecks: at their baselines (925 in 291, 85 in 35);
   - `codegen:check` and `check:contract-dist`: PASS;
   - case-ID spec: 4/4;
   - harness: 52/52;
   - server build: OK;
   - fresh-start build of `b730f7fbdf`: PASS.
2. **The files both sides changed:**
   - the resolved journal source: in the server run;
   - the two live probes: compile; their live run is API/E2E's;
   - `work-journal-file-renderer`: in the server run;
   - `runtime-switch-native-built-server`: 10/10;
   - the other live suites (`agent-runtime-graphql`, `codex-single-agent-history-title`, `live-skill-definition-changes`, `skill-update-notice-live`): compile; they are live-gated;
   - the docs `agent_memory.md` and `agent_orgs.md` merged consistently.
3. **The ticket's own tests, and 4. the base's new tests:**
   - server: the ticket's own unit, integration and work-journal tests from its fork, with the base's new and changed unit tests: 202 files, 1942 passed;
   - web specs: 137 files, 1345 tests.
   - `claude-self-started-turn-lifecycle` is live (`RUN_CLAUDE_E2E`) and was not run.
5. **Not triggered:** the scripted CLI's new behavior runs only under `AGY_FAKE_NO_REPLY_FIRST_TURN_MARKER`, and the live-model helpers serve live suites.
6. **Lists:** none involved.

The rule files and `GLOSSARY.md` equal the base's.

**For the next stages:**
- **Code review:** the three hunks and the recorder, as above.
- **API/E2E:** the two resolved live probes. `claude-self-started-turn-lifecycle` and the live suites both sides changed are theirs if they judge them reached.

Classification: still `Large` / `High`, so the route is code review.

## Merge of origin/personal bade199959 (IR-015), delivery's last base refresh

`origin/personal` `bade199959` is merged as commit `41dc2ade92` (parents `dab2ea9243`, `bade199959`; merge base `c91d5ce471`).
- Validated before it: `dab2ea9243` (code `93c0f97868`, CRR-021).
- New on the base: autobyteus-46 and 710, which merged cleanly; delivery's plan for them on `8cf669241c` stands. And 725 Round A, test code only, which this plan reruns.
- Evidence: IMP-30, [evidence/IMP-30-merge-personal-bade199959.log](evidence/IMP-30-merge-personal-bade199959.log).
- No push and no release.

**The conflicts and what they decided:**
- **Four test files (725 A4)** keep Part B's input-row events and add 725's `origin: "input"` to each `TURN_STARTED`. They are `work-journal-run-updater`, `runtime-memory-event-accumulator`, `runtime-memory-system-task-notification` (two hunks) and `restart-notice`.
  - Under C-3 an input's row is a run event right after its turn's start, and the recorder writes the user trace from it.
  - `recordForwardedUserMessage` no longer exists, so the base's forwarded-message calls are not taken.
  - No product behavior changes.
- **`runtime-switch-members-probe.mjs`** did not conflict on this branch. The ticket's CRR-019 change to it is an API/E2E commit (`d1b88c1375`, cherry-picked onto the delivery and API/E2E branches), not on the ticket branch, so the merge took 725's version. I keep it, for C-6 and C-8:
  - It waits for an agent's turn by its own run's statuses on `/ws/run-status` (running, then idle; an error end fails at once), the node's status feed that the window reads.
  - It does so the same way for a Team member and for an Org member through its unit.
  - It does not depend on which stream carries the member's turn frames.
  - API/E2E's version read only the Team root stream's `AGENT_STATUS`, and its Org talk still waited for turn frames that C-6 moved off the Org stream.
  - **For delivery's rebuild:** where API/E2E's commit meets this file again, take it as this merge has it.
- **RSM:** all seven cases pass, including the Org cases RSM-02/03/07 (autobyteus-711, FU-006), now that 725 reads Org members through their units. This is reported as it is; FU-006 is the Solution Designer's to judge.
- **SDV:** 725 does not reach it. Delivery's SDV-01..08 Pass on `8cf669241c` and IMP-29's stand.
- **Docs:** `agent_execution.md` and `agent_memory.md` still named `recordForwardedUserMessage`, stale since C-3. They now say the user trace is written from the input's row event (`recordInputRow`). The message-sender fixtures README keeps it: it records how frozen fixtures were made by a released recorder.
- **gitleaks** on the merge: one finding, in the base's `tickets/done/applications-catalog` evidence. The line is a recorded gitleaks finding whose value is ANSI codes around `REDACTED`, so it is a false positive, and the file is already on `origin/personal`.

**The rerun plan (IMP-30):**
1. **Cheap gates:**
   - frozen install: OK;
   - both typechecks: at their baselines (server 925 in 291, web 85 in 35);
   - `codegen:check` and `check:contract-dist`: PASS;
   - case-ID spec: 4/4;
   - harness: 52/52;
   - server build: OK;
   - fresh-start build of `41dc2ade92`: PASS.
2. **The tests of both:**
   - the 14 files all pass (the e2e three: `remote-delegation-two-server` 61, `agent-package-definitions-live-refresh` 10, `run-projection-toolcalls-graphql` 6);
   - RSM-01..07: Pass.
3. **The ticket's own tests:**
   - server unit, integration and work-journal tests counted from the fork: 90 + 96 files, 813 + 899 passed, with live skips;
   - web specs: 137 files, 1345 tests.
4. **The incoming tests that reach ticket files:** 725's pipeline, segment-lifecycle, lifecycle-status and stream-subscription tests, in the server run above.
5. **Not triggered:** `os-file-event-probe` (its user passes) and 46's helpers; nothing under `tests/setup`.
6. **Lists:** none involved.

The rule files equal the base's.

**For the next stages:**
- **Code review:** the four test hunks, the probe file as merged, and the two doc corrections.
- **API/E2E:** what the merge reached is above. The live suites are not reached by 725.

Classification: still `Large` / `High`, so the route is code review.

## Merge of origin/personal c91d5ce471 (IR-014), delivery's fourth base refresh

`origin/personal` `c91d5ce471`, the head I saw, is merged.
- **Commits:** the merge is `2ee980e082` (parents `7348dc081d`, `c91d5ce471`; merge base `f50a80e57e`). `93c0f97868` follows with the contract `dist/`.
- **Validated before it:** `7348dc081d` (code `e8e815dce2`, CRR-019).
- **The base brings:** 695, 718, 706, 696, 704, 705, 703, 707, 702, 721 round 1, and the Linux node's autobyteus-19.
- `origin/personal` has since moved to `4a8c53c0f4`, which is delivery's to take.
- Evidence: IMP-29, [evidence/IMP-29-merge-personal-c91d5ce471.log](evidence/IMP-29-merge-personal-c91d5ce471.log).
- No push and no release.

**The product behavior conflict 1 decided: autobyteus-695's rule carried into C-3's row step.**
- **Textual:** the admission state keeps both: Part B's `inputStartingTurn`, then 695's `observeTurnStarted(turnId, origin)` with its provider guard.
- **The rule:** a turn the runtime started on its own (`origin: "provider"`) is no message's turn.
  - It gets **no input row**.
  - The message waiting for its dispatch gets its row from the turn the message starts, right after that turn's start.
  - Without this, the row step gave the pending input's row to the provider's turn, because 695 no longer records a provider start on the claim: 695's bug in Part B's new place.
- **A message the runtime joins to its own open turn** (695's case: Claude takes the message into the turn it started) shows its row **at its forward, in that turn**. That follows the turn's earlier output, exactly as an input appended to the running turn always has.
  - Gating on origin alone would have lost that message's row: its turn's start had passed as a provider start, and no other start comes.
- **Where:**
  - `AgentRunInputRowSource.rowForTurnStart(turnId, origin)`: the row step passes each turn start's origin (`resolveAgentRunTurnStartOrigin`, which throws on a missing one, as everywhere since 695).
  - `AgentRunInputRowLedger` remembers the run's latest turn starts; `forwardedRow(claim, turnId)` replaces `appendedRow`. It publishes at the forward when the input's turn has already started (appended, or joined).
  - `AgentRun` calls it at the forward. `agent-run.ts` stays at 498 effective lines.
- **Design:** I judge this carries 695 within C-3 as written. C-3 places an input's row after the start of the turn that input starts, or at its forward for an input entering a running turn; a provider turn is started by no input. So I send no Design Impact. The code review checks it with the row step.
- **Tests:** two cases in the order gate (`agent-run-input-row-order.test.ts`), next to 695's own:
  - a provider turn during the message's dispatch gets no row, and the message's own turn shows it right after its start;
  - a message joined to the runtime's own turn shows its row at its forward, in that turn, after its earlier output.
  - Both fail with the four row-step files at the ticket's versions.
- **Live check:** `claude-self-turn-input.e2e` (live Claude, `RUN_CLAUDE_E2E`) exercises exactly this with a real Claude. It is for API/E2E.

**Conflicts 2 and 3 (live AGY suites):**
- `agy-background-task-live`:
  - 706's shared model source, header and batch form;
  - the ticket's stored-runtime and model assertions kept, now compared against `AGY_LIVE_MODEL`;
  - the merge had imported `agentStreamFramesOf` twice, so one is dropped.
- `agy-native-image-app-chat`: Part B's `historyViewOfFrames` import and 706's model header; it uses the helper throughout.

**Collisions fixed:**
- 695 makes the run's lifecycle refuse a `TURN_STARTED` without `origin`. The ticket's run-event fixtures that model a message's turn now give `origin: "input"`. These are ten own tests, the `accepted-attachment-message` fixture, and the writer gate's hand-built Claude session events (`origin`, as the session's turn tracker sends it).
- History `TURN_STARTED`s without origin reach only the mapper (`historyFrames`). Confirmed.
- **The contract `dist/`:** `check:contract-dist` failed on the merge. Part B step 4b changed `tool-summary-argument-keys`' source comment without its tracked `dist/`, a gap of the ticket's own that predates the merge. The `dist/` is rebuilt (comment only) in `93c0f97868`, and the check now passes.

**The rerun plan, run once (IMP-29):**
1. **Cheap gates:**
   - frozen install: OK
   - both typechecks: PASS (server 925 in 291, web 85 in 35, each at its baseline)
   - `codegen:check`: current
   - `check:contract-dist`: PASS after the `dist/` commit
   - server build and `build:mobile-web`: OK
   - case-ID spec: 4/4
   - harness: 52/52
   - fresh-start build of `93c0f97868`: PASS (clone, frozen install, `build:electron:mac -- --arm64`, both verify steps, server typecheck in the clone). Runner-only steps were not tested.
2. **The tests of both:**
   - the two live suites compile;
   - `delegated-launch-defaults-probe`: 32 Pass, 0 Fail (all cases);
   - `stopped-delegator-views-probe`: SDV-01..08 Pass. SDV-08 is 704's Org lookups.
   - Phone, all Pass:
     - MSP-688-1/2, MSP-21..23, MSP-85..88, MSP-684-1, MSP-685-1;
     - MSP-56..58 and MSP-704-1 (the stopped-delegator file);
     - MSP-124, MSP-685-2, MSP-685-3 (in their group);
     - MSP-13 then MSP-32.
3. **Own tests on incoming files, and 4. incoming tests on ticket files:**
   - Server unit and integration (100 files):
     - The first run failed in the ten fixtures above. After the fix, those ten pass 141/141. The other 90 files passed in the first run.
     - The ticket's own `tests/agent-work-journal` tests (38) also pass, after one more such fixture.
   - The ticket's web specs: 97 files, 1041 tests.
   - Server e2e of both lists, with the scripted AGY CLI and the no-credential gates: 12 passed, plus `restart-reminder-built-server`'s scripted part (8). The live ones were skipped.
   - 718's CLI change adds only a `gone:<id>` case, which no ticket suite or probe writes.
5. **Not triggered:**
   - the test database path is the same `db/test.db`;
   - the context-file fixture keeps `APP_ENV=test` (707, which resolves FU-005: that suite passes 4/4);
   - the other helpers serve live suites only.
6. **Lists:** the phone case IDs (the spec); the migration order is unchanged on both sides.

The rule files equal the base's (`git diff c91d5ce471 2ee980e082 -- DESIGN.md TESTING.md RELEASE.md AGENTS.md` is empty).

**For the next stages:**
- **Code review:** the three hunks, the row step (rule, ledger, forward), the fixture origins and the `dist/` commit.
- **API/E2E, live:** `agy-background-task-live` and `agy-native-image-app-chat` with the host `agy` login, and `claude-self-turn-input` (the decided behavior with a real Claude). What the merge reached is above; everything else stands.

**For the Solution Designer:** FU-005 (urgent, context-file-startup-recovery) is resolved by the base's 707. FU-004 is probably closed by 701, as delivery said.

Classification: still `Large` / `High`, so the route is code review.

## Merge of origin/personal f50a80e57e (IR-013), delivery's second base refresh

The base `origin/personal` `f50a80e57e` is merged into `codex/conversation-order-688`: commit `649ed9c482` (parents `96eb0b381f`, `f50a80e57e`; merge base `9a77fba5bc`). The base brings 46 commits: 701, 45 and 697.
- Evidence: IMP-28, [evidence/IMP-28-merge-personal-f50a80e57e.log](evidence/IMP-28-merge-personal-f50a80e57e.log).
- Not pushed, not merged into personal (DEC-019), not released.

**The three conflicts (test code only):**
- `agy-delegated-background-task.e2e.test.ts`: 701's version, per the merge note for delivery (`2065c5d758`). It equals the base's; the gate is not reworked in 688.
- `message-sender-upgrade.e2e.test.ts`: the base's two lines through `builtFileSetting` (697 I-4). The local `realOrEmpty` is dropped. The import line had merged to the base's, so no `realpathSync` import is left over.
- `large-runs-load-less-cases.mjs`, LRL-001's "going back": the base's `ownTeam` filter, with Part B's C-6 expectation (the focused member's `MemberStream` and `GetTeamMemberFileChanges`, once each).
  - `ownTeam` keeps both entries: a MemberStream entry carries `rootRunId`, and the file-change read carries `teamRunId`.
  - The "another member" count above it already merged in the same form.

**The four-group rerun plan, run once (IMP-28):**
1. **Whole tree:**
   - frozen install: OK
   - server typecheck: PASS. The auto-merged baseline (927 in 292) equals the count, so nothing needs shrinking.
   - web typecheck: PASS (85 in 35)
   - server build and `build:mobile-web`: OK
   - the case-ID guard spec: 4/4
   - `pnpm test:conversation-order`: 52/52
   - **Fresh-start build**, since the lockfile, manifests and server baseline moved, and Part B's generated GraphQL is a build input:
     - a clone (`--no-local`) of `649ed9c482`, then `install --frozen-lockfile` alone;
     - `build:electron:mac -- --arm64`, personal flavor; its web typecheck passed;
     - the job's two arm64 verify steps (bundled Prisma; the packaged terminal runtime with its spawn probe);
     - the server typecheck in the clone: PASS.
     - All pass.
   - Not tested: signing, notarization, other operating systems and the server Docker job (runner only). The SDK workflow is the base's: Part B changes no SDK package.
2. **The resolved files:**
   - the AGY gate compiles; its own run is 701's evidence;
   - `message-sender-upgrade` runs skipped with its gate closed, and compiles; the `released-build-gate` unit test passes 3/3;
   - LRL-001 and LRL-002 (`delegated-launch-defaults-probe`): 2 Pass, 0 Fail.
3. **Part B's tests on fixtures the base changed:** `message-sender-upgrade` (above). No other ticket test uses the changed helpers.
4. **Incoming tests on code Part B changed:** none by import.

**What the resolutions touch, for API/E2E:** LRL-001 (its going-back count), `message-sender-upgrade` (its gate setting) and the AGY delegated gate (now 701's). Everything else stands: IMP-25..27, API/E2E rounds 1–7, CRR-016.

Classification: still `Large` / `High`, so the route is code review of the three hunks.

## Local Fix for CRR-014: F-API-10 (IR-012)

Code review CRR-014 (commit `16253fb806`) classified F-API-10 as an implementation Local Fix: a stopped Org's restore left a gap in the Org root stream's sequence, and the page rejected the restoring send.
- First, API/E2E's five commits were cherry-picked, cleanly and in order (`61e2317c00`, `30cd4287ed`, `3bf14ecfd5`, `ce2d0b4bce`, `220d1853fd`; now `e68aae8e43`..`3ac2830a79`).
- Evidence: IMP-27, [evidence/IMP-27-crr-014-f-api-10.log](evidence/IMP-27-crr-014-f-api-10.log).
- Merge hold: DEC-019.

**The fix: a root view numbers only the events it sends a frame for (C-6).**
- **The view rules:**
  - `isAgentOrgViewEvent` (`agent-org-run-event.ts`) leaves out the Org's `lifecycle` and `composition_changed`.
  - `isTeamRunViewEvent` (`team-run-event.ts`) leaves out `MEMBERSHIP`.
  - None of these has a frame. Numbered, each left a hole in the view's sequence. A stopped Org's restore made the hole visible: the stored-mode subscription still forwarded the manager's status (42) after the dropped `lifecycle` (41).
- **The sessions** learn of these events through the run stream's unnumbered `observe`, subscribed once in their constructor and released in `close()`:
  - `OrgViewSession`: a composition change sets `recompose` and switches mode, as before, through `switchMode`. So `whileRestoring` still defers it.
  - `TeamViewSession`: a membership change while live takes a new live snapshot (`reenterLive`), in the session's order, as before.
  - Their numbered subscriptions no longer special-case these events.
- **Same stream:** it is the run's `streamOf(identity)`, which the live Team root (`team-root-materializer`) and the Org container (`agent-org-containers`) publish into.
- **The projectors' `null` branches for these kinds stay**, for the switch's exhaustiveness, with a note that the view never numbers them.
- **Docs:** `agent_websocket_streaming_protocol.md`, `agent_streaming.md`, `agent_team_execution.md`.

**Specs:**
- `agent-org-stream-handler.test.ts`:
  - a stopped Org restored by a send keeps a contiguous sequence from its stored snapshot to the in-band live snapshot. The restore publishes the Org's `lifecycle`, then its manager's status, while the send runs.
  - a live Org's composition change, observed, gives an in-band snapshot, and the frames around it stay contiguous.
- `agent-team-stream-handler.test.ts`: a membership change followed at once by a member's status keeps the view's sequence contiguous. The live view reads the real stream's base.
- `run-view-stream-shown-events.test.ts`: the rules leave these events unnumbered, and observed.
- With the six production files stashed, all five fail. The Org restore case gives `0 then 2`, the shape of API/E2E's "Expected change sequence 41, received 42".

**Checks (IMP-27):**
- the three specs: 60/60;
- server typecheck: PASS (929, at the baseline);
- the server tests the change reaches: 177 files, 1288 tests passed;
- server build: OK.
- Not run here: DCR-002 + LRL-002 under load, which API/E2E reruns.
- Reused: the web (no web file changed), IMP-26.

Classification: still `Large` / `High`, so the route is code review (a targeted recheck).

## Local Fixes for CRR-011 (IR-011)

Code review CRR-011 (complete review after the merge, commit `d9d81fc629`) found five implementation Local Fixes. All five are done. Evidence: IMP-26, [evidence/IMP-26-crr-011-local-fixes.log](evidence/IMP-26-crr-011-local-fixes.log). Merge hold: DEC-019.

**CR-688-05: the pending tray (the design's ownership map, C-3's readers, the walk "Pending input").**
- Pending input is no longer a row of the conversation. It is `AgentRunState.pendingMessages`, owned by `services/agentStreaming/pendingTray.ts`. Every feed shows it after the rows, through `buildRecentEventMonitorPresentation(conversation, compactions, pending)`, never among them.
  - The tray holds the run's input state: queued, held and forwarded entries, each with its label.
  - It also holds this page's own sends the node has not shown yet.
- **The row.** An input's `USER_MESSAGE` row (`handleUserMessageRow`) takes its entry out of the tray and keeps what only the page knew (mentions). The row goes where the fold reaches it, at its turn's start. So the running turn's next segment joins its own block, and a queued message never splits it.
- **The input state.** `handleAgentInputState` → `applyInputStateToTray` replaces the input state's entries, in the input state's order. An own send it shows merges into its entry (`mergeEntry`, the old merge rules). Own sends it does not show yet stay, after it. An input whose row is shown is not in the tray.
- **Snapshots.**
  - The tray is not the conversation's, so a snapshot keeps it, and the fold's rows take their entries out.
  - With an input state, the snapshot replaces the entries.
  - Either way, an own send the node has not shown leaves the tray. This is the old fold's behavior (it rebuilt the rows and carried only the input state's entries). A send lost with its connection is decided from what the node shows (540 D-3).
  - The first web run found the difference: when this rule applied only to snapshots with an input state, an "unknown" send read as delivered.
- **Removed:** `liesBeforeShownWindow`, `earliestRowTime`, `overlayPendingUserMessages`, `upsertPendingUserMessage`, and the pending flag cleanup on rows.
  - 681 S-6 (a running turn's input never after its output) holds without placing by time. Both windows keep the newest turn whole (web `trimToHistoryWindow`, server `history-window.ts`), and the input's row carries its turn id, so the running turn's input row is always shown.
  - Its spec (`forwardedInputPlacement.spec.ts`), which asserted the placement by time, is replaced by `pendingTray.spec.ts`.
- **The tray's readers:**
  - `AgentConversationFeed` (prop `pendingMessages`, from `AgentEventMonitor`'s context: desktop, Team, Org, phone);
  - the own-send follow (rows, then tray);
  - the presentation witness;
  - the held-send decision (`isInputShown`);
  - the Org rebuild (`showOwnSend`);
  - the run titles (`resolveRunTitleSummary`, `localRunSummary`, `summarizeTeamDraft`: the rows' first message, else the tray's);
  - the terminal cleanups (`clearInputStateEntries`: the input state's entries leave, own sends stay).
- **Own sends** (`localUserSubmission.ts`):
  - shown in the tray (`showOwnSend`);
  - a not-sent send leaves it (`withdrawOwnSend`);
  - a retargeted send moves to the new context's tray;
  - a failed send that no turn takes becomes a row, with its error after it, as before.
- **The A-1 case:** H-queued, a new history in the harness. The next input is queued while turn 2's output streams, and the rows of every way of opening equal the stopped run's.
  - With the production fix stashed, it fails in E1, E3, E4 and E5 opened mid-turn. The received order is the reviewer's: the queued input lands inside turn 2's output.
  - With the fix, it passes 52/52.
- **Rendered:** MSP-685-3 shows the held turn's running tool card, then both queued messages after it, with their writers and "Queued" ([evidence/IMP-26-MSP-685-3-queued.png](evidence/IMP-26-MSP-685-3-queued.png)). MSP-85..88 (own sends lost and returned) and MSP-688-1/2 pass.
- **Specs:** the specs that asserted a pending input or an own send as a row now read the tray. These are `localUserSubmission`, `agentInputStateHandler`, `acceptedInputIdentity` (rewritten: an entry is the tray's, never merged onto a row) and `messageSenderMarks`, plus:
  - `AgentEventMonitor.messageSender`, `serverRowTimes`, `UserMessageFirstSubmission`, `recentEventMonitorWindow.clockOrder`, `agentStreamSendDelivery`;
  - the run, Team and Org store specs.

  About a dozen fake run states gained `pendingMessages: []`.
- **Documented** in `agent_execution_architecture.md`, after the send-delivery paragraph.

**CR-688-06:** `shownMemberOf` and `shownTeamMemberOf` are removed.
- `memberAgentStreams.spec` now observes the streams: which socket is open, and that a same-member show opens no new stream.
- The 13 spec mocks that listed `shownMemberOf` no longer do.
- The sibling-sidebar fixture page dropped its `shown` field, which its probe never read.
- The large-hub probe's `copyLoaded` reads the workspace's shown member (`activeWorkspaceTarget.agentRunId`) and the member stream's snapshot frame.

**CR-688-07:** the mocks of the removed `teamMemberProjectionHydrationService` and their state are removed from `ActivityFeed.spec` and `AgentTeamEventMonitor.spec`.

**CR-688-08:** four doc passages are corrected:
- the agent run's attempt opens the socket, and its snapshot is the catch-up;
- a stopped call reads "Stopped" from its history frame's `TOOL_EXECUTION_INTERRUPTED`, and a member's view is folded from its own stream;
- `agent_artifacts.md`'s flow and the server's `artifact_file_serving_design.md`: the root's communication engine saves the message, and `RunMessagesFeed` publishes `TEAM_COMMUNICATION_MESSAGE` at its commit. No run event carries the delivery.

**CR-688-09:** browser focus on an `open_tab` success follows the shown agent only (DEC-009, as written).
- `applyLiveAgentFrame` focuses only when the frame's context is the workspace's active agent context, comparing raw objects.
- `AgentStreamingService.spec` covers both cases: the shown run focuses; a run working unseen does not. The unseen case fails with the fix stashed.

**Checks (IMP-26):**
- harness: 52/52 (the H-queued cases fail without the fix)
- web typecheck: PASS (85 in 35, at the baseline)
- the web areas this round reaches: 493 files, 4256 tests passed
- `build:mobile-web` and the probe cases above: Pass
- Reused: the server. No server source changed this round (two docs only).

**For API/E2E, what this round touches:**
- every view of a run with a queued, held or forwarded input, or an own send in flight: desktop, Team, Org and phone;
- the probes on own sends (MSP-85..88) and queued messages (MSP-685-3);
- the large-hub probe (`copyLoaded` rewritten);
- run titles of a new run before its first row.

**Known behavior change:** an input-state entry that leaves the input state without a row (a queued input cancelled by a Stop or failed by its runtime) now leaves the view. Before, it stayed as a plain row. The reload never showed it, so the live view now equals the reload.

**Probe note:** MSP-685-3 failed with "Timed out waiting for the peer Team row" when run after MSP-85..88, and passes in its own group (MSP-124, MSP-685-2, MSP-685-3). The case reads the phone's run list as the cases before it left it (as 685's 661 FU-15 found). This round changes no run list row or key.

Classification: still `Large` / `High`, so the route is code review (a targeted recheck).

## Merge of origin/personal 9a77fba5bc (IR-010), the delivery engineer's Local Fix

`origin/personal` `9a77fba5bc` (merge base `fd23fe4326`) is merged into `codex/conversation-order-688`. Validated before it: `0a8228a463`. Not pushed, not merged into personal (DEC-019), not released.

**How the merge commit was made.**
- I staged the resolved merge. At 17:57 the code reviewer's docs commit "docs(688): test review of the AGY proof, Pass (CRR-010)" in this worktree committed it. That made `f0011483bd` the merge commit (parents `0a8228a463`, `9a77fba5bc`), holding my whole resolution plus its two review documents.
- I left it as it is: rewriting it would change a commit another role made and may cite. gitleaks over `0a8228a463..f0011483bd`: no leaks.
- My commit on top adds the MSP-685-1 probe rewrite (it was not yet staged at 17:57) and these documents.
- `origin/personal` has since moved to `55717c7bf0` (autobyteus-697: tests and docs, no server source). I did not merge it, because the request named `9a77fba5bc`.

**The 15 conflicts and what each kept.**
- `AgentConversationFeed.vue`: Part B's feed, with the base's `peerRunNode` passed to `EventMonitorLatestRow` (D2).
- `AgentConversationFeed.spec.ts`: Part B's case, plus a D1 case on the one conversation. A stored `SYSTEM_TASK_NOTIFICATION` on an earlier page folds in as its own row, with its label ("Background tasks finished"), before the agent's answer.
- `runHistoryQueries.ts`: Part B's side (the page queries removed).
- The 7 modify/delete files are taken as Part B's deletions:
  - the server's `event-monitor-active-trace-page` type, projection, types and their unit test;
  - the web's `eventMonitorActiveTraceBrowsePresentation` and its spec.
- `generated/graphql.ts`: regenerated with `codegen:local`. The committed file equals the regenerated one.
- `docs/agent_execution_architecture.md`: Part B's text, plus one D1 sentence.
- `recent-run-projection-graphql.e2e.test.ts`: Part B's, plus the base's D1 case moved to the one read, "reads a stored system notice as its own row, before the agent's answer (autobyteus-685 D1)", through `agentRunHistoryPage` frames.
- `project-change-feed.e2e.test.ts`: Part B's; the unused helper is dropped.
- `list-running-agents-native-and-mcp.e2e.test.ts`: the base's, keeping Part B's `historyEntriesOfFrames` import.
- `remote-delegation-two-server.e2e.test.ts`: the base's path lists without `PATHS.agentProjection` (Part B removed that read), plus `PATHS.unpaired`.
- `earlier-page-notice-cases.mjs` (MSP-685-1): the node read now pages with `agentRunHistoryPage(agentRunId, before, beforeTurnId)`.
  - It adds filler turns until the window has an `earlier` cursor.
  - It then pages before the first shown turn and collects the stored notices.
  - The phone assertions are unchanged.

**D1 and D2 on Part B's rows.**
- D1 is carried: an earlier page's stored notice folds into the one conversation as its own row, with its label. This is covered by:
  - the feed spec;
  - the server e2e D1 case;
  - MSP-685-1 on the phone.
- D2 reaches Part B's rows, so there is no Design Impact:
  - a person's message keeps `sender_peer_node` from its USER_MESSAGE frame, live and in history (relayed unchanged);
  - `peerRunNode` comes from the run id.
  - MSP-685-2 shows it on alpha's view and phone.

**The four-group rerun plan, run once.** Evidence: IMP-25, [evidence/IMP-25-merge-personal-9a77fba5bc.log](evidence/IMP-25-merge-personal-9a77fba5bc.log).
1. **Whole-tree checks:**
   - frozen install: OK
   - `codegen:local`: OK
   - server typecheck: PASS (929, at the baseline)
   - web typecheck: PASS (85 in 35, at the baseline)
   - server build and `build:mobile-web`: OK
   - `pnpm test:conversation-order`: 44/44
2. **Tests of each file resolved by hand:**
   - feed spec: 19/19
   - `runHistoryQueries.spec` and the history store specs: passed
   - the four resolved server e2e suites:
     - `recent-run-projection-graphql`: passed
     - `project-change-feed`: 8 passed
     - `list-running-agents-native-and-mcp`: 2 passed
     - `remote-delegation-two-server`: 61 passed
   - MSP-685-1: Pass
3. **Part B's tests whose foundations the base changed** (`pair-nodes`, `test-runtime-bootstrap`, `explicit-host-collaborators`, `probe-node-access`):
   - Server unit and integration: 132 files passed, 1 skipped (912 tests).
   - Server e2e, the two-server and built-server suites, all passed with the scripted AGY CLI (TESTING.md) and their no-credential gates:
     - `remote-delegation-two-server`, `collaboration-contract-stories`, `peer-runtime-switch-two-server`
     - `peer-background-task-status`, `usage-limit-switch-peer-run`
     - `message-sender-built-server`, `team-run-v1-production-upgrade`
     - `native-model-handover-built-server`, `runtime-switch-members-built-server`
     - `running-runs-external-runtimes` (the scripted cases), `agy-skill-update-notice-roots`
   - Web probes:
     - The base's `pairNodes` is now `{granter, asker}` (autobyteus-661), and every caller uses it.
     - `node --check` and a named-import check of the 36 group-3 probe files: 0 problems.
     - Phone cases, all Pass: MSP-688-1, MSP-688-2 (Part B's own), and MSP-21..23 (live reconnect).
   - `context-file-startup-recovery` fails 4/4, and it fails the same way on the base: **FU-005, urgent**.
     - Its `record()` reads `db/production.db`, but the base's fixture makes the server open `db/test.db`.
     - With only that line changed (temporarily, then reverted), it passes 4/4 on the merged tree, including Part B's two history reads.
4. **The base's incoming tests on code Part B changed:**
   - remote-collaboration, peer and run-history units, `node-access-boundaries`, `node-access-model`: passed (in the runs above).
   - Web specs: 18 files, 215 tests passed:
     - `AgentEventMonitor.messageSender`, `UserMessage`, `UserMessageHistoryFiles`, `UserMessageStoredUploadNames`
     - `ApplicationShell`, `agentOrgContextFiles`, `agentOrgStreamingService`
     - the history stores
   - Probes: MSP-685-1, MSP-685-2 and MSP-124 all Pass. MSP-685-2 and MSP-124 also pair alpha and beta with the base's new pairing.

**Not run** (live providers or an older release):
- `message-sender-upgrade` (needs `MESSAGE_SENDER_UPGRADE_BASE_APP`)
- `agent-runtime-graphql` and `codex-single-agent-history-title` (live Codex, Claude, LM Studio)
- the 6 live cases of `running-runs-external-runtimes`
- the other group-3 web probes, which run live or long stacks. Their imports and pairing are checked above.

**For API/E2E: the suites and probes the resolutions touch.**
- `recent-run-projection-graphql` (new D1 case)
- `remote-delegation-two-server`, `project-change-feed`, `list-running-agents-native-and-mcp`
- `AgentConversationFeed.spec` (D1)
- MSP-685-1 (rewritten read), MSP-685-2 (D2)
- every probe that pairs nodes (the base's new `pairNodes`)

Everything else stands, including API/E2E rounds 1–4 and the review rounds.

**Other:**
- Classification: still `Large` / `High`, so the route is code review.
- A leftover worktree `autobyteus-worktrees/base-688-sdv06-check` (at `fd23fe4326`, detached) is not mine; I left it alone.

## Local Fixes for CRR-007 (IR-009)

Code review CRR-007 (failure-origin review of API-REV-004, commit `e3c49f22dc`) found two implementation Local Fixes. Both are done, on top of the nine API/E2E test commits, cherry-picked first and cleanly (`b7a81a256e`..`610b6647ea`). Merge hold: DEC-019.

- **F-API-8: an Org rebuild keeps what an agent's own stream gave its view.**
  - `adoptLocalContexts` (`agentOrgExecutionContext.ts`) keeps a retained agent's context and its state: its conversation, input projection, history cursor and pages, and its pending send's row. It adopts only what the Org view owns: the configuration and the status (current status, background tasks, recoverable block, from the Org's AGENT_STATUS).
  - So the same-member show after a rebuild keeps folding into a view that still holds its turns.
  - Spec: `agentOrgContextHydration.spec.ts` (an Org rebuild during an agent's live turn keeps the earlier turn and the pending send; an edited, restored Org gives the new config and status). It fails without the fix.
- **F-API-9: a member stream stays closed after a credential refusal and at the session's end.**
  - The socket reports a credential refusal (4401, or a credential-ending 4403) on its `onDisconnect`, and the stream's `lost` event carries it. `AgentRunStreamReconnection` then ignores every later `requestConnect`. Every re-show path (a rebuilt view's focus, a delegated row's `loadMember`, a recovery) ends in the same-member branch's `requestConnect`, so none reopens it. This holds for every agent run stream, as `isCredentialRefusalClose` says for all stream owners.
  - `closeAllLiveStreams` now calls `releaseAllMemberStreams()`. It closes every member stream (Team, Org, delegated Teams' members) and drops a waiting open. No member stream opens until the page pairs again (`MobileRemoteAccessShell` calls `resumeMemberStreams()` when it is paired after a session end).
  - Which caller re-showed the two members about once a second: not pinned. The scheduler's backoff (1 s up to 30 s) rules it out as the steady 1/s source. The unreleased streams plus a same-member `requestConnect` from any re-show path is the mechanism the spec shows, and both doors are now closed whatever the caller. The 26-minute phone probe was not rerun here: it is API/E2E's MSP-32.
  - Specs: `memberAgentStreams.spec.ts` (a 4401 close stays at one open through repeated same-member shows and 60 s of timers, failing without the guard; the session's end closes every member stream, with no open for 120 s or on a re-show until the page pairs again), `closeAllLiveStreams.spec.ts`.
- Specs updated for F-API-8: `nativeOrgCompactionTermination.spec.ts` (the state is kept, its status is offline), `agentOrgComposerSubmission.spec.ts` (an undecided send's row stays until the agent's own stream decides it).
- Docs: `agent_artifacts.md` (member streams).
- Checks: IMP-24 ([evidence/IMP-24-crr-007-local-fixes.log](evidence/IMP-24-crr-007-local-fixes.log)).
  - web typecheck PASS
  - the web areas these fixes reach: 335 of 337 files passed; the 2 failing files are updated for F-API-8 and pass (33 tests)
  - conversation-order harness: 44/44
  - Reused: the server (no server file changed since IMP-22).
- Classification: still `Large` / `High`, so the route is code review (a targeted recheck).

## Local Fixes for CRR-005 (IR-008)

Code review CRR-005 (failure-origin review of API-REV-003, interim, commit `5360c290a9`) found two implementation Local Fixes. Both are done. Merge hold: DEC-019 (no merge into personal until the PM says stable v1.5.15 is released).

- **F-API-6: DEC-016, a member's open succeeds at its first snapshot.**
  - `showMemberStream(subject, context, { commit })` (`memberAgentStreams.ts`) opens the member's stream beside the shown one.
  - At the stream's first applied snapshot, the caller's `commit` runs (its focus), and only then does the member replace the shown one and its stream.
  - A refusal (`AGENT_NOT_FOUND`, close 4004), a stream lost, or a snapshot not applied or refused by the parser before that rejects with `MemberOpenFailedError`, and the shown member stays.
  - Another member's open supersedes a waiting one (`MemberOpenSupersededError`). The same member's open joins it.
  - After the first snapshot, a loss is the stream's own reconnection.
  - The stream service reports `snapshot` and `snapshot_failed` connection events. A snapshot the parser refuses is reported too.
  - Callers:
    - `teamMemberInspectionCoordinator`: the selection waits, with the row's existing loading attempt (`aria-busy`). It focuses and commits at the first snapshot, and on failure is rejected, showing the row's error with Retry, with the earlier focus kept.
    - `teamRunOpenCoordinator`: a reselect joining a recovery focuses at the first snapshot and fails on a failure. The focus kept across a recovery moves only at the first snapshot.
    - `delegatedRunsStore`: a member row's open waits for it, also after a Team open.
    - `agentOrgContextsStore.select`: commits at the first snapshot, answers `committed`/`failed`/`superseded`, and reports a failure on the Org. `useWorkspaceHistorySubjectActions` fails its command on `failed`.
    - A rebuilt view's own focus (`showFocusedTeamMember`, the Org's publish) is not a new selection: a failed open there is reported, not thrown.
- **F-API-7: a member's file changes are read by its kind.**
  - The stream takes a `readSubject`, and `applyAgentStreamSnapshot` reads file changes with it: `teamMember` or `agentOrgMember` for a member, none for a peer's run (`peerRunStreams` names it `peerRun`), `run` for a standalone run.
- Specs:
  - `memberAgentStreams.spec.ts`, on the real stream service with socket doubles: refusal, a held snapshot, superseded and joined opens, a reconnect after success, an unparsable snapshot, and one member-kind read per applied snapshot with no run-kind read.
  - `teamMemberInspectionCoordinator.spec.ts`: a held snapshot keeps the focus, a refusal rejects, a moved selection is superseded.
  - The member-stream mocks in other specs now commit at once, as a first snapshot does.
- Docs: `agent_artifacts.md` (member streams).
- Checks: IMP-23 ([evidence/IMP-23-crr-005-local-fixes.log](evidence/IMP-23-crr-005-local-fixes.log)).
  - web typecheck PASS
  - wide web specs: 760 of 762 files passed; the 2 failing files pass after getting the member-stream mock (19 tests)
  - conversation-order harness: 44/44
  - The server is not rerun: this round changes no server file, so IMP-22 stands (reusing-test-results).
- Limitations (decided within DEC-016's rule, not a new behavior):
  - An Org has no per-agent loading or error surface. Its agent selection waits silently and reports a failure on the Org's row; selecting the agent again retries.
  - A rebuilt view's own focus that fails to open is only reported.
- Classification: still `Large` / `High`, so the route is code review (a targeted recheck).

## Local Fixes for CRR-003, and DEC-018 (IR-007)

Code review CRR-003 (failure-origin review of API-REV-002, commit `22ee898215`) found three implementation Local Fixes, and the Solution Designer decided F-API-5 as DEC-018 (SR-020, ARCH-REV-004 Pass, N-3 and N-4). All four are done:

- **F-API-2: a runtime switch marker is a row of no turn (C-1, C-4, C-5).**
  - Fixed at the source: the replay transformer gives a marker (`sourceEvent: "runtime_switch"`) no turn group (`raw-trace-to-historical-replay-events.ts`).
  - The server window counts each marker as its own unit, in its stored place. The active snapshot's keep rule keeps it, since a row with no turn is always kept. Its history frame carries no `turn_id` and no synthetic turn.
  - On the web, a notice segment keeps its frame's turn (`SystemTaskNotificationSegment.turnId`; none for a marker). The trim and the page anchor read that turn, not the block's, because the next turn's output can join the marker's block.
  - Specs: `runtime-switch-marker-units.test.ts` (two switches give two units in order; the window; an active snapshot after a switch holds the marker). All three fail without the fix. On the web: the marker unit and the anchor (`earlierHistory.spec.ts`).
- **F-API-3: a Team member's stream follows the member through its Team root (UC-3).**
  - `followTeamMember` (`agent-run-follower.ts`) follows the Team root's registration (idle shutdown, restore, end) and its events for the member. On each, it binds the member's published `AgentRun`, once per run.
  - Each located member names its host (`AgentStreamMember.host`): an `agent_team` member, its Team; an `agent_org` member of a Team unit, that unit's Team (`AgentOrgMemberRunViewProjectionService.memberHost`); any other member is followed as a run of its own, as before.
  - `followSessionRun` chooses the follow. `nodeAgentRunFollowSources` composes the node's sources.
  - Specs: `agent-run-follower.test.ts`, `agent-stream-member-stream.test.ts`.
- **F-API-4: a stored outcome's frame carries what its live frame carried (C-2, V-1).**
  - Failed, denied and interrupted history frames carry the call's `arguments`, its stored `result` and `provider_state` where the result holds one (`history-run-events.ts`).
  - Spec: `raw-trace-to-historical-replay-events.test.ts`.
- **DEC-018 (F-API-5): a member's failed start reaches its own stream.**
  - While no run of the member is bound, the Team root's member `ERROR` (the `readiness_failure` card, the only member `ERROR` with no run behind it) is relayed to the member's stream. It is live only and unnumbered (N-3), and mapped by the live mapper as a runtime-wide terminal `ERROR` (`relayFailedStart`, `memberStartFailureMessage`).
  - Once a run is bound, the run is the only source. The card is not stored.
  - It covers every delegator root kind, because readiness-failure cards come only from Team-hosted members (`ConfiguredAgentExecutionHandle`): a delegated Team copy, or an Org's Team unit.
  - Specs (N-4): a failed start then a successful retry, where the card is replaced by the bind's in-band snapshot; and a stopped Team restored, then a failed start, where the card shows. The web folds an unnumbered `ERROR` as before, so it needs no change.
- Docs: `run_history.md` (marker rows, outcome fields), `agent_websocket_streaming_protocol.md` (the member follow and the card).
- Checks: IMP-22 ([evidence/IMP-22-crr-003-local-fixes.log](evidence/IMP-22-crr-003-local-fixes.log)).
  - server typecheck PASS, baseline 932 → 929
  - server units: 890 pass
  - server integration: 188 pass, 38 skipped (live gates)
  - web typecheck PASS
  - web specs: 562 files, 4613 tests pass
  - conversation-order harness: 44/44
- Not run: the e2e cases API/E2E reruns (RS-01, MS-01, PRS-01/02, CF-005, PNI-02, the AGY tool-call suite, the lazy member on every root kind). The lazy-member assertion moves to the member's own stream, which API/E2E owns.
- Limitation: a member of a released (non-container) Org run is followed as a run of its own, as before. Its Org has no Team unit to follow.
- Classification: still `Large` / `High`, so the route is code review (a targeted recheck).

## Local Fixes for CRR-001 (IR-006)

Code review CRR-001 (`code-review-report.md`, commit `73bfe1524c`) found four Local Fixes. All four are done:

- **CR-688-01:** an expired cursor now makes the view take a new snapshot (C-4) instead of stopping without a word.
  - `renewViewSnapshot(context)` (`services/agentStreaming/agentRunStreamReconnection.ts`) resynchronizes the stream that folds into the view: a standalone run's, or the shown member's. It is the same drop-and-reopen as the page-hidden resync; a stream that is reconnecting already gets a snapshot.
  - `useEarlierHistory` drops the dead cursor and sets `renewing`; the feed shows the loading dots (`aria-busy`). The new snapshot replaces the view with its window and a fresh cursor, and the state returns to `idle`.
  - A view with no open stream stays as it is, with no earlier reads; reopening it reads again.
  - Specs: `earlierHistory.spec.ts`, `agentRunStreamReconnection.spec.ts`, `AgentConversationFeed.spec.ts`. Doc: `agent_execution_architecture.md`.
- **CR-688-02:** the dead mocks are removed from `runHistoryStore.spec.ts`. No case asserted them, so every case still tests what it says (64 pass). FU-004 is dropped.
- **CR-688-03:** `runtime/agy-delegated-background-task.e2e.test.ts` is added to `evidence/IMP-18-e2e-suites-for-api-e2e.txt`, with its reason: a live AGY gate that must read the copy's frames from its own stream. FU-003 is dropped.
- **CR-688-04:** the trim comment in `recentEventMonitorMutationCoordinator.ts` now states the rule the code applies: the view trims while no earlier page is loaded, wherever it is scrolled.
- Checks: IMP-21 ([evidence/IMP-21-crr-001-local-fixes.log](evidence/IMP-21-crr-001-local-fixes.log)).
  - web typecheck PASS, test files at their baseline
  - the touched web areas: 243 files, 2343 tests pass
  - the conversation-order harness: 44/44
- Classification: still `Large` / `High`, so the route is code review.

- **Part B, Step 3** (IR-004): members on their own streams; root views without their conversations; C-8.
- **Part B, Step 2** (IR-003): the agent stream snapshot as frames; the pure fold and `applyLiveAgentFrame`; every run opens from its own stream.
- **Part B, Step 1** (IR-002): history frames, the input row step, the recorder from the row, the order gate.
- **Part A** (IR-001): delivered; its handoff follows unchanged.

## Part B, Step 4 (IR-005): the whole-turn window and earlier history; Part B complete

Step 4 of four (design-spec.md, the step table's row 4; C-4 revised by DEC-014 and DEC-015, C-5, DEC-006 as amended). Two commits on `codex/conversation-order-688`: 4a (`5c67c7cab3`, server) and 4b (`15378ad45d`, web). Nothing pushed or merged (beta.7 hold). This is the Part B handoff: steps 1-4 are below.

### Upstream decisions taken during step 4

- **DEC-014** (SR-017, SD commit `1fb1abd65d`): option B. The projection queries (`getRunProjection`'s view use, `getTeamMemberRunProjection`, `getAgentOrgMemberRunProjection`), the three event-monitor page queries, the peer `agentProjection` and their projector go now. `agentRunHistoryPage` with `before` optional is the one read of stored history (DESIGN.md rule 11). I rewrote the shared e2e helpers and my unit and integration tests; the remaining e2e files are listed below for API/E2E within this ticket.
  - Note: `1fb1abd65d` (the SD's docs commit) also carried my staged deletions of the projector files, so that commit alone does not build; 4a (`5c67c7cab3`) completes it. Review 4a and 4b as one change on top of `809acffadb`.
- **DEC-015** (SR-018, SD commit `8f155ac57e`): `agentRunHistoryPage(agentRunId, root, before, beforeTurnId)`. The cursor binds only the subject and the trace generation; `beforeTurnId` is the view's first shown turn, so a page after the view's live trim has no gap. A repeated turnless first row is dropped by its identity on the web.

### What changed

- **4a, server (C-4, C-5).**
  - `run-history/projection/history-window.ts` (new): `HISTORY_WINDOW_ROWS` (100), `readHistoryByTurns({ replay, subject, generation, page })`. Without a page: the newest whole turns holding at least 100 rows, plus the run-scoped system instructions. With one: the whole turns before `beforeTurnId` holding at least as many. `earlier` is the opaque cursor `{version: 3, subject, generation}`; a cursor of another subject is refused; a changed trace, or a turn it no longer holds, is `HistoryCursorExpiredError` (`HISTORY_PAGE_EXPIRED`).
  - `RunHistoryProvider.readHistory` (the local-memory provider) replaces the window, projection and page builders; the three view services expose `getHistory` (agent, Team member with its root, Org member with its root).
  - `AgentRunHistoryPageResolver` (`api/graphql/types/agent-run-history-page.ts`): `before` and `beforeTurnId` together or neither.
  - The snapshot's `earlier` is the cursor; the peer relay's snapshot sends `earlier: null` (a peer's run has no earlier pages here).
  - Removed: the three projection queries and their payloads, the three page queries, the page projector and its dedupe, the peer `agentProjection` chain (remote run channel, peer client and gateway, REST route, provider), `received-sender-addresses`.
  - Tests: `tests/helpers/history-entries.ts` turns frames into the entries the suites assert (`historyEntriesOfFrames`, `storedWindowEntries`, `historyView`); `history-window.test.ts` (5 cases, including no gap after a live trim); the unit and integration tests and the five shared e2e helpers moved to the history read.
- **4b, web (C-4, C-5, DEC-006, DEC-015).**
  - `services/agentStreaming/historyWindow.ts` (new): `trimToHistoryWindow` (the newest whole turns holding at least 100 rows; each row counted by its own turn, a segment by the turn its frames named, so a block that holds several turns is trimmed by its rows), `firstShownTurnId`, `putEarlierPageFirst` (drops a row the view already shows, by its identity).
  - `services/agentStreaming/earlierHistory.ts` (new): `fetchEarlierHistoryPage` (the query with the subject's root), `applyEarlierHistoryPage` (folds the page into a fresh view by the same handlers and puts its rows and Activity first), `returnToLatestHistory`, and `useEarlierHistory` (`idle | loading | error | renewing`, `canLoadEarlier`, `loadEarlier`, `retry`, `backToLatest`). On `HISTORY_PAGE_EXPIRED` (a runtime switch or a compaction changed the stored trace) the view drops the dead cursor and takes a new snapshot (C-4): `renewViewSnapshot` (`agentRunStreamReconnection.ts`) resynchronizes the stream that folds into the view, the feed shows the loading dots, and the snapshot gives the window and a fresh cursor (CR-688-01).
  - `AgentRunState`: `historyCursor`, `historyBeginningShown` and `earlierPagesLoaded` replace `hasEarlierActiveTraceEvents`. The cursor has no position (DEC-015), so the view keeps it across pages; a page with `earlier: null` sets `historyBeginningShown`, which the arrow clears with the pages. The snapshot application trims to the window, sets the cursor and clears `earlierPagesLoaded` (an in-band snapshot gives the window only). The structural commit trims only while no earlier page is loaded; `agentActivityStore` likewise (`putEarlierActivitiesFirst`, `returnActivitiesToWindow`).
  - `AgentEventMonitor` takes `historyContext` (the four surfaces pass their context) and uses `useEarlierHistory`; `AgentConversationFeed` drops the browse view: `historyState`, `canLoadEarlier`, `earlierPagesLoaded`, the events `load-earlier` and `back-to-latest`. The arrow shows for unseen rows and, with pages loaded, while away from the latest edge. Rows are keyed by their identity (a person's message by its id, a segment by its stream or tool identity), so a row keeps its component when rows are put before it or trimmed, and the scroll anchor holds the row being read. `useOwnSendFollow` follows a new last row of your own (a page put first is not one).
  - `UserMessage.turnId` (from `USER_MESSAGE`'s `turn_id`).
  - Removed: `eventMonitorActiveTraceBrowse.ts`, `eventMonitorActiveTraceBrowsePresentation.ts`, `eventMonitorActiveTracePageService.ts`, `EventMonitorBrowseAssistantRow.vue`, `runProjectionConversation.ts`, `runProjectionActivityHydration.ts`, `utils/collaboration/interAgentDelivery.ts` (the node separates the delivery header: `interAgentMessageRowPayload`), `enforceRecentConversationWindow` and the per-row selection, `replaceProjectionActivitiesIfRevisions`, `retainTerminalNativeActivities`, the runtime projection types, the demo's projection handlers and its unread Activity store; `GetRunProjection`, the member projection queries and the page queries (codegen regenerated).
  - Demo: its stored rows have their own type (`DemoStoredEntry`); `AgentRunHistoryPage` is listed as unreachable (its snapshots have `earlier: null`); the measured phone inventory drops the three removed operations.
  - Harness (A-1): every window is cut by the one rule, so A-1 is full equality; E6 scrolls the stopped run up to its beginning through `applyEarlierHistoryPage` and must hold every input, tool call and notice. F-3 is fixed: H-handover E6 and H-mixed E6 are ordinary cases. Input steps carry the text a view shows (an agent's message without its delivery header).
  - Phone probe: the shared stack's stored reads (`projection`, `leadProjection`, `storedHas`) and MSP-688-1 read the history (`tests/e2e/history-entries.mjs`); MSP-688-1 adds the earlier-page journey.
  - Docs: `agent_execution_architecture.md` ("Event Monitor Window And Earlier History"), `chat.md`, `agent_teams.md`, `agent_management.md`; server `run_history.md` "History Read", `codex_integration.md`; the summary keys contract comment.

### Decided inside the design (no SD stop)

- The web counts a row by its own turn (a segment's frame turn, else its block's), not by its block: a block can hold several turns when no turn end came between them, and the node counts rows by turn.
- With earlier pages loaded, scrolling back to the bottom keeps them; only the arrow, a reopen or an in-band snapshot drops them (DEC-006 as written). The memory cap on very long scrolls stays phase 2.

### Checks Run (Step 4)

| Check ID | Command Or Steps | Commit | Result | Evidence |
| --- | --- | --- | --- | --- |
| IMP-18 | 4a: server unit (run-history, agent-memory, remote-collaboration, api, services/agent-streaming, agent-execution, agent-team-execution, agent-org-execution, agent-collaboration); server integration (run-history, agent-memory, skill-update-notices, api, agent-team-execution, agent, application agent communication, remote-collaboration); server typecheck | `5c67c7cab3` | unit 4179 pass; integration 284 pass (38 skipped: live gates); typecheck PASS, baseline 949 → 932 | IMP-18-step4a-server.log |
| IMP-19 | 4b: `codegen:local`; web typecheck; wide web specs (services, stores, composables, components, demo, graphql, utils, types) and the rerun of every area changed after it; demo specs; `pnpm test:conversation-order --maxWorkers=2` | 4b tree (committed as `15378ad45d`) | typecheck PASS (0 production errors, tests at baseline 85 in 35); 760/761 files, then the one rewritten file and every area changed since: 70 files 615 pass; harness 44/44, A-1 full equality, F-3 ordinary | IMP-19-step4b-web.log |
| IMP-20 | Rendered: `mobile-shell-probe.mjs --cases=MSP-688-1,MSP-688-2` (phone bundle, nuxt dev desktop, scripted runtime) | 4b tree (committed as `15378ad45d`) | Pass: phone and desktop scroll up into earlier turns in order, the reading position holds, the arrow returns the window | IMP-20-rendered-check.log, IMP-20-rendered-check/ |

- Not run: the whole server e2e set and the web probes listed below (API/E2E's, DEC-014); the live provider-backed journeys; a peer node's member (no earlier pages by design).

### Frontend Rendered-Result Check (Step 4)

- Surfaces: the phone bundle (a Team member's view) and the desktop window (`nuxt dev`, a standalone run), each through the probe's own nodes with synthesized data.
- States exercised: the window at open (the run longer than it), loading an earlier page by the wheel at the top, the reading position after the page, the arrow while away with pages loaded, the return to the window. Not exercised in a browser: the retry control after a failed page and the renewal after an expired cursor (specs cover them: `earlierHistory.spec.ts`, `agentRunStreamReconnection.spec.ts`, `AgentConversationFeed.spec.ts`).
- Observed: the earlier rows go above the row being read, which stays in place; the arrow is the existing centered overlay; back at the window the newest rows show with the summary last. No layout change beyond the removed browse view.

### Routing classification (Part B)

- Task size `Large`, architectural risk `High` (design-spec.md Part B), confirmed by step 4: a GraphQL contract change (three projection queries and three page queries removed, `agentRunHistoryPage` added), the snapshot's cursor, the web's window and paging, and the peer `agentProjection` route removed.
- Route: `get_handoff_rules` for Large / High (code review), for all of Part B (steps 1-4, commits `f35b649a9a`..`15378ad45d`).
- Design impact open: none. DEC-014 and DEC-015 were raised and decided during step 4.

### For API/E2E within this ticket (DEC-014)

- Server e2e suites that still use the removed queries: [evidence/IMP-18-e2e-suites-for-api-e2e.txt](evidence/IMP-18-e2e-suites-for-api-e2e.txt) (93 files). The shared helpers they use are moved; six suites were made to compile.
- Web e2e probes that still use them: [evidence/IMP-19-web-e2e-probes-for-api-e2e.txt](evidence/IMP-19-web-e2e-probes-for-api-e2e.txt) (43 files). The phone probe's shared stack and MSP-688-1 are moved.
- Not covered by my checks: a live earlier-page journey against a real runtime (the probe uses the scripted runtime), a peer node's member page (the peer relay sends `earlier: null` by design).

## Part B, Step 3 (IR-004)

Step 3 of four (design-spec.md, the step table's row 3; C-6, C-8). Three commits on `codex/conversation-order-688`: 3a (`7d562acff6`, the server's member stream), 3b (`4deb95fa7e`, the web shows members from their own streams), 3c (the root streams drop members' conversations; C-8). Nothing pushed (beta.7 hold).

### What changed

- **3a, a member's own stream (server).** `/ws/agent/:agentRunId?root_kind=agent_team|agent_org&root_run_id=…` (`memberRootOf`). The node finds the member through its root (`AgentStreamMembers.locate`: the Team's `hasMember`, the Org's unit or location), reads its status and stored window at its location (`getHistoryWindow`), and answers commands with `ERROR COMMAND_NOT_ON_MEMBER_STREAM`. A wrong or partial root is `AGENT_NOT_FOUND`, close 4004.
- **3b, members shown from their own streams (web).** `memberAgentStreams` (one shown member per root) opens the member's stream with its root (`AgentStreamingService` option `memberRoot`); Team and Org focus call `showTeamMember` / `showMember`. Team and Org hydration build empty member contexts and read no member. Removed: the member projection hydration, loader, tool-state reconciliation, unstored tool placement, the approval target tracker, `isFocusedProjectionAuthoritative`. Tool decisions name their target.
- **3c, the root streams drop members' conversations (server).**
  - `RunViewStream` takes a per-kind view rule (`isViewEvent`): it numbers only the events its view shows, so a view's sequence has no gap; `observe` gives the node's own readers every event, shown or not. Rules: `isTeamRunViewEvent` (a member's `AGENT_STATUS` and `TOKEN_USAGE_UPDATED`, and every Team event that is not a member's), `isAgentOrgViewEvent` (an agent's status and token usage). The composition passes them (`RunViewStreams`' third argument; the test helper mirrors it).
  - The Team root's readers move to `observe` (`RootTeamRun.subscribeToEvents` now gives the event itself): its lifecycle's ERROR watch, delegated idle shutdown (BACKGROUND_TASK_UPDATED), the workers' status notice, `TeamRunAgentAccess`, an Org's Team unit, an application's agent stream. The unused `AgentTeamRunManager.subscribeToEvents` is removed.
  - `teamMemberPresentationOf` presents a member's status and token usage only (its MEMBER_INPUT branch had no reader left). The peer relay (`RemoteRunViewProvider.observe`) sends `AGENT_STATUS` frames only: its one reader is the starter's run status.
  - Contracts: the Team stream keeps `AGENT_STATUS`, `TOKEN_USAGE_UPDATED` and `ERROR` as member frames (no `SEGMENT_CONTENT_BATCH`); the Org's `agent_presentation` carries `agentOrgAgentFrameSchema` (status, token usage), and `agent_presentation_batch` and `change_sequence_through` are gone. `projectTeamAgentEventMessage` projects the two frames and refuses any other.
  - Root view egress is pass-through (`createRootViewStreamEgressControlComposition`); `team-stream-sequenced-shape.ts` and `root-execution-event-sequenced-shape.ts` are removed (no content to coalesce). The agent stream keeps its cadence.
- **3c, C-8 (server).** `AgentRunActivity`, a run-lifecycle observer in both hosts' notice slot, follows every agent run's events by `occurredAt`. `RunStatusService` subscribes once; a held run's entry tells `lastActivityAt` when one of its own agents (its entry's answers) has an event in a later minute; never back in time. The contract's run state has `lastActivityAt: string | null` (camelCase like the rest of `/ws/run-status`; the design writes `last_activity_at`).
- **3c, web.** The Team view state folds a member's `AGENT_STATUS` (and an `ERROR` the stream answers for it) into its context; `TOKEN_USAGE_UPDATED` feeds the Team meter only; `MEMBER_INPUT_MESSAGE` settles the send and folds nothing. The snapshot's two member effects merge into `show_focused_team_member`; `reconcileFocusedTeamMemberProjection` is removed. The Org context folds one `agent_presentation` (no batch). `applyMemberActivityOnly`, the `ACTIVITY` navigation effect, the frame times in conversation effects and the local send's viewer-clock time are removed; `memberInputMessageHandler` and its protocol type are removed. `runStatusStore` keeps `lastActivityAt` and hands it to `runHistoryStore.applyRunActivity` (agent and Team rows in the projection, an Org's history item; the later minute wins). `RunListRow` holds every listed run's state, not only Teams'. The demo numbers a member frame in its root's sequence only when the root shows it, and sends Team member input only.

### Decided inside the design (no SD stop)

- The node's readers vs. the view: one `RunViewStream` with a view rule and `observe`, rather than a second Team channel, because committed messages reach the view stream directly from `RunMessagesFeed` and an Org's Team unit reads them there.
- C-8's source is a node-wide `AgentRunActivity` matched by the entry's own agents, rather than each root's access: it serves every root kind the same way and needs no member frames on any stream.
- Removed as dead with the frames: the root streams' content batching (both contracts, both shapes, the batch specs and the cadence integration test), the Team/Org DTO adapters' conversation cases, member-input conversion.

### Kept for later steps (with reason)

- `interAgentDelivery` (used by the stored projection and the browse presentation) and `runProjectionConversation` / `runProjectionActivityHydration` go at step 4 with the queries that feed them.

### Checks Run (Step 3)

| Check ID | Command Or Steps | Result | Evidence |
| --- | --- | --- | --- |
| IMP-14 | 3b: web typecheck, wide web specs, harness | PASS | IMP-14-step3b-web.log |
| IMP-15 | `pnpm test:conversation-order --maxWorkers=2` (env -i) on the 3c tree | Pass 44/44 | IMP-15-step3-harness.log |
| IMP-16 | both contract packages; server unit (agent-collaboration, agent-team-execution, agent-org-execution, services/agent-streaming, remote-collaboration, run-history); server integration (agent-team-execution, agent, application agent communication, run file changes, remote-collaboration); server typecheck | contracts 40 + 11 pass; unit 1727 pass; integration 185 pass (38 skipped: live gates); typecheck PASS, baseline 967 → 949 | IMP-16-step3c-server.log |
| IMP-17 | web: agentStreaming, teamExecution, agentOrgExecution, runStatus, eventMonitor, runSubmission, runHydration, runOpen, stores, runList, workspace history, collaboration utils, demo; composables, conversation, workspace, mobile components, utils; web typecheck | 2116 + 2313 pass; typecheck PASS at baseline | IMP-17-step3c-web.log |

- Not run: the server e2e suites (built server; API/E2E's) and the live AGY e2e (`agy-delegated-background-task`, now on the API/E2E list: CR-688-03); the rendered desktop and phone check, planned after step 4 when the earlier-history page lands.

## Part B, Step 2 (IR-003)

Step 2 of four (design-spec.md, the step table's row 2; C-1, the web's fold). Committed on `codex/conversation-order-688`; nothing pushed (beta.7 hold).

### What changed

- **C-1, the snapshot.** `AGENT_STREAM_SNAPSHOT` is `{ frames, earlier, input_state, base_sequence, live_sequence_id }`. `frames` is `historyFrames` of the stored window's kept turns, then the unconfirmed turns' numbered frames (each turn still from one source, SR-087). `stored` and `turn_frames` are gone.
  - The window is today's (C-5 replaces it at step 4): `LocalMemoryRunViewProjectionProvider.buildHistoryWindow`, read by `AgentRunViewProjectionService.getHistoryWindow` and `TeamMemberRunViewProjectionService.getHistoryWindow` (a peer-started Team member's snapshot).
  - `earlier`, until step 4's whole-turn cursor: the window's first event id when stored history lies before it, else null. The web reads it as "earlier history exists".
  - The peer relay (`peerAgentStreamSnapshot`) reads the same window (`PeerStartedRunViews.agentHistoryWindow`) and forwards the payload unchanged.
- **The web's fold.** `foldAgentFrame` (the handler switch) is the pure fold; `foldAgentFrames` folds a list; `applyLiveAgentFrame` (was `dispatchAgentStreamMessage`, renamed everywhere) is the fold plus the live-only effects: browser focus on an `open_tab` success (moved out of the tool case), the conversation view's render bookkeeping, and the run list's row (until step 3's C-8).
  - `applyAgentStreamSnapshot` clears the run's Activity, folds `frames` into an empty view, applies the input state after the rows (the newest; before this step, stored rows also came first), keeps today's trim (`enforceRecentConversationWindow`) and reads the file changes.
  - The strict parser checks every snapshot frame with the stream's own message parser.
- **The stored builders go for standalone, delegated and peer runs.** `runStoredStateLoader.ts` is removed; the open reads only the run's config (`loadRunContextHydrationCandidate`). Every run, active or stopped, opens with an empty view and connects its stream; the snapshot fills it (UC-2). A context whose stream is connected is kept (`KEEP_STREAMED_CONTEXT`). The Team and Org member paths keep their builders until step 3.
- **The demo** serves the new snapshot (`demo/world/historyFrames.ts`), publishes the input's `USER_MESSAGE` after its turn's start as the node does (Step 1), and its root streams skip it, as the node's adapter does until step 3.
- **F-4 is fixed**: A-1's H-mixed E3 is an ordinary case.

### Kept for later steps (with reason)

- `overlayPendingUserMessages` stays for a snapshot without input state (a stopped run, a peer's relay): the pending tray's move after the rows is in the design's ownership map but not in a step; without it a local send would vanish at an in-band snapshot.
- The web's `GetRunProjection` query has no caller now; it goes at step 4 with the server's `getRunProjection` view use (C-4), which regenerates the committed GraphQL codegen.

### Checks Run (Step 2)

| Check ID | Command Or Steps | Result | Evidence |
| --- | --- | --- | --- |
| IMP-12 | `pnpm test:conversation-order --maxWorkers=2` (env -i) | Pass 44/44; F-4 ordinary | IMP-12-step2-harness.log |
| IMP-13 | server: agent-streaming, run-history, remote-collaboration, agent-collaboration, api/rest, integration/agent; both typechecks; web services, stores, demo, conversation, workspace, mobile | server `1708 passed`; typechecks PASS at baseline; web `3129 passed` | IMP-13-step2-checks.log |

- Not run: the phone probe and a rendered desktop check (planned once Part B's member streams land, step 3); the whole server unit suite (load rule: the folders the change touches ran).

## Part B, Step 1 (IR-002)

Step 1 only (design-spec.md Part B, the step table's row 1). Steps 2–4 follow on the same branch. Nothing is pushed or merged (the beta.7 hold).

### Upstream Artifact Package

- Upstream: [handoff-part-b.md](handoff-part-b.md); architecture review ARCH-REV-003 Pass ([design-review-report.md](design-review-report.md), notes N-1, N-2).
- Requirements: [requirements-doc.md](requirements-doc.md). Design: [design-spec.md](design-spec.md) Part B (C-1…C-5, Step 1). Investigation: [investigation-notes.md](investigation-notes.md).
- Decisions taken during Step 1: SR-013 (the writer gate, reading (b)), SR-014 / DEC-011 (one card rule by the tool), SR-015 / DEC-012 (no delivery run event), SR-016 / DEC-013 (the envelope's one module) in [solution-revision-record.md](solution-revision-record.md).
- Follow-ups: [follow-ups.md](follow-ups.md) (FU-001: `test:native-input-history`).

### Current Implementation Summary

- **C-2, history frames.** `run-history/projection/history-run-events.ts` turns a run's stored replay into the run's own events (each turn opened and closed, rows via the same payload builders as live). `services/agent-streaming/history-frames.ts` maps them with the one live mapper. Not yet served (step 2 sends them).
- **C-3, the input row step.**
  - `AgentRunInputRowEventTransformer` in the default pipeline, after the segment lifecycle: after each `TURN_STARTED(T)` it publishes the row of the input that starts T, then its preface notice (`inputRowEvents`, by input kind).
  - `AgentRunInputRowLedger` answers "which input starts this turn" from the admission state (`inputStartingTurn`), publishes each input's row once, and holds a dispatch's preface until its row. An appended input publishes its row at its forward.
  - New run event and frame `USER_MESSAGE`; `INTER_AGENT_MESSAGE` gains `turn_id` and carries `recorded_content` for the recorder only (the mapper drops it).
- **Recorder.** The external memory recorder writes the user trace from the row events. The forwarded-fact path, the command observers and the native INTER_AGENT_MESSAGE conversion (N-1) are removed.
- **One owner per notice.** A notice-only input's notice and a presented-as-notice input's notice are the row step's (C-3 table). Their old publishers are removed: the `present_as_notice` observer, the restart notice's observer, and the forward-time publications of the background-task, skill-update, tool-list-update and Model Router notices (with their three `build*NoticeEvent` builders). Real runtimes start a turn, so each would otherwise have shown, and been stored, twice; the preface integration tests found it once their scripted backends emitted the turn start. `publishRunNotice` stays for the one notice with no input (usage limit, no fallback).
- **DEC-012.** No delivery run event: the router and the standalone root publish none; `TeamCommunicationMessageProcessor` and the run event `TEAM_COMMUNICATION_MESSAGE` are removed. The lists keep coming from `RunMessagesFeed`.
- **DEC-011.** The web's segment handler chooses a tool card by the tool's name and arguments, also for a runtime's generic `tool_call` segment.
- **DEC-013.** `agent-collaboration/execution/communication/received-message-envelope.ts` writes a received message's envelope (the three builders use it) and reads it back (`parseTeammateMessage`, now also the peer-node form). The journal and the row payload read it from there.
- **V-4.** A stored denial reads back denied for every runtime. An interrupted call's history event carries its `reason`.
- **Web.** `USER_MESSAGE` frame type, parser and `handleUserMessageRow` (upsert by identity, drops the pending entry); the agent row joins its turn by `turn_id`.
- Implementation revision: `IR-002`. Related: SR-012…SR-016, ARCH-REV-003, DEC-011…DEC-013. Triggering finding IDs: N/A.

### Routing Classification (Mandatory)

- Task size `Large`, architectural risk `High` (design-spec.md, Part B). Confirmed by Step 1: run event contracts, the recorder's source, the pipeline.
- Route after all of Part B: `get_handoff_rules` for Large / High (code review). Step 1 is a commit on the branch, not a handoff.
- New design impact: none open. DEC-011, DEC-012 and DEC-013 were routed and decided.

### Reviewed Behavior Implementation Trace

| Behavior ID | Approved Change | Production Path | Result |
| --- | --- | --- | --- |
| C-2 | Stored history as the run's own events, through the one live mapper | `history-run-events.ts`, `history-frames.ts`, `raw-trace-to-historical-replay-events.ts` (V-4) | Writer gate 11/11 (IMP-08): Codex, Claude (with denial and interruption), Grok/ACP ×2, AGY ×6 captures, native; rows, card kind and arguments equal. DeepSeek not covered (no converter fixture) |
| C-3 kinds | Every input kind's events in its turn | `agent-run-input-rows.ts`, `agent-run-input-row-payloads.ts` | IMP-07: person, preface, restart notice, presented-as-notice, agent via router, Team, standalone/Org root, peer node; each × three turn-start timings |
| C-3 publish point | Right after `TURN_STARTED(T)`, before T's output; append at its forward | `agent-run-input-row-event-transformer.ts`, `agent-run-input-row-ledger.ts`, `agent-run.ts`, `agent-run-input-admission-state.ts` (`inputStartingTurn`) | IMP-07, IMP-10: native, AGY, Claude (with an append), Codex before and after its result (with a steer) |
| C-3 once | One row per input; a recovery dispatch publishes none | the ledger's `published` set | IMP-07; `agent-run-compaction-recovery.test.ts` (`rows` of A once) |
| C-3 lists | Lists get an agent's message once at commit (`RunMessagesFeed`); one row in its turn | DEC-012 removals; the root ports | IMP-10 collaboration: Team port and Agent root port through the real engine |
| Recorder | The user trace from the row event | `runtime-memory-event-accumulator.ts` `recordInputRow` | unit set (IMP-11); the writer gate stores from the pipeline |
| DEC-011 | One card rule by tool | web `segmentHandler.ts` | `segmentHandler.spec.ts` DEC-011 cases; writer gate compares card kind |
| DEC-013 | One envelope module; every form round-trips | `received-message-envelope.ts`; three builders; journal; row payload | `received-message-envelope.test.ts`; the journal renderer spec's peer-node line; IMP-07 peer-node cases |
| V-4 | Denied reads back denied | `raw-trace-to-historical-replay-events.ts` | writer gate (Claude denial) |
| Preserved | Team member rows via `MEMBER_INPUT_MESSAGE` until step 3; the Team stream's own `TEAM_COMMUNICATION_MESSAGE` | collaboration adapter: run rows `not_presented` | IMP-10 Team case; A-1 E4/E5 |

- Scope Guardrail: `Yes`. The journal's peer-node rendering change is accepted by DEC-013.

### Key Files Or Areas

- Server, new: `agent-execution/input/agent-run-input-rows.ts`, `agent-run-input-row-payloads.ts`, `agent-run-input-row-ledger.ts`; `agent-execution/events/processors/input-rows/`; `run-history/projection/history-run-events.ts`; `services/agent-streaming/history-frames.ts`; `agent-collaboration/execution/communication/received-message-envelope.ts` (was `received-message-header.ts`).
- Server, removed: `agent-run-command-observer*.ts`, `events/processors/team-communication/`, `agent-work-journal/rendering/teammate-message-envelope.ts`.
- Server, changed: `agent-run.ts`, the pipeline files, the admission state, the recorder and accumulator, the mapper and `models.ts`, the router and its builders, the standalone root, the Team and root builders, the notice paths (`post-as-notice.ts`, `restart-notice.ts`, `run-notice-publication.ts`, restart resumer, usage-limit listener), the native stream converter.
- Web: `protocol/messageParser.ts`, `messageTypes.ts`, `handlers/userMessageProjection.ts`, `segmentHandler.ts`, `teamHandler.ts`, `agentStreamMessageProjector.ts`, with specs.
- Tests, new: `agent-run-input-row-order.test.ts`, `-runtimes.test.ts`, `-collaboration.test.ts`; `received-message-envelope.test.ts`; `tests/fixtures/codex-turn-order-cli.mjs`; `test-support/conversation-order/history-frames-writers.integration.test.ts`.
- Typecheck baseline: 969 → 967 test-file errors.

### Important Assumptions

- `AGENT_STATUS` may come between `TURN_STARTED` and the row (accepted (b)); the order checks leave status and the input tray out.
- An appended input's row follows any of the running turn's output that arrived before its forward ("published at its claim's forward").
- The scripted Codex app-server (`codex-turn-order-cli.mjs`) answers `turn/steer` with the steered turn, as the backend requires.
- Live `INTER_AGENT_MESSAGE` has `created_at: null` and Team/Org/peer rows `sender_runtime_kind: null`; the web reads neither.

### Known Risks

- F-4 stays red until step 2 (the snapshot sends frames); F-2 until step 3; F-3 until step 4.
- `pnpm test:native-input-history` is broken by a deleted fixture (FU-001, before this ticket).
- DeepSeek's stored history is not gated (no converter fixture; its session is ACP's, which is covered).

### Legacy / Compatibility Removal Check

- No compatibility path: the forwarded-fact recorder, command observers, notice observers, the delivery run event and the dead Team communication processor are removed, not kept beside the new path.
- `ForwardedNotice` moved to `publishRunNotice` as `RunNotice` (its one user).
- Size guardrail: the admission state 465 → 476; `agent-run.ts` 498 (no growth over 500).

### Persisted Data Transition Check

- `Directly Usable — No Migration`. New user traces are written from the row event in the same shape; old traces read as before (the converter's preface rule still covers them).

### Environment Or Dependency Notes

- Every run under `env -i` (HOME, PATH, TMPDIR, USER); synthesized data only; the load rule (one heavy run, `--maxWorkers=2`, `uptime` < 40).
- The temporary contract checks moved to `evidence/contract-prototype/` with their Step 1 results (`run-2026-12-01-step1.log`); not a committed test.

### Checks Run

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-07 | `vitest run tests/unit/agent-execution/agent-run-input-row-order.test.ts` | Step 1 tree | env -i | row step, ledger, admission, builders | C-3 | Pass 42/42 | IMP-07-order-gate.log; IMP-07-order-gate-first-run.log | first run `6 failed | 36 passed` (the peer-node envelope, DEC-013); rerun `42 passed` |
| IMP-08 | `pnpm test:conversation-order --maxWorkers=2` | Step 1 tree | env -i, jsdom | A-1 on the real run-list store, the writer gate | C-2, A-1, AR-002 | Pass 44/44 | IMP-08-conversation-order-harness.log; contract-prototype/run-2026-12-01-step1.log | `Tests 44 passed`; the contract checks (run once, 69/69 with them) are evidence only: EQUAL but H-edge V-6 |
| IMP-09 | `pnpm -C autobyteus-server-ts typecheck:update-baseline` | Step 1 tree | env -i | server src and tests | all | Pass | IMP-09-server-typecheck.log | `production errors: 0`; baseline `969` → `967 in 298 files` |
| IMP-10 | `vitest run agent-run-input-row-order-runtimes.test.ts agent-run-input-row-order-collaboration.test.ts` | Step 1 tree | env -i; a scripted Codex app-server child | native, AGY, Claude, Codex backends; the Team and Agent root engines | C-3, DEC-012 | Pass 7/7 | IMP-10-order-gate-runtimes.log | `Tests 7 passed` |
| IMP-11 | both typechecks; the server tests the change touches (93 files); web `services/agentStreaming services/runHydration stores components/conversation` | Step 1 tree | env -i | everything touched | all | Pass | IMP-11-step1-wide.log | server and web typecheck `PASS` at baseline; `727 passed`; web `1773 passed`. Before the notice fix, the whole server unit suite plus five integration folders: `8800 passed`, 6 failed (the preface cases, fixed) |

- **Not run:** the whole server unit suite after the notice fix (its last full run had only the 6 cases since fixed; the load rule keeps the rerun to what the fix touches); the phone probe and desktop journeys (step 1 changes no rendered surface beyond the row frame the specs fold; step 2 changes the snapshot); provider-backed runs.

### Frontend Rendered-Result Check

- Step 1's rendered change is the agent's and person's row frames folded by the existing handlers, and the tool card rule (DEC-011). Verified by the handler specs and the harness's real view (A-1, the writer gate). No desktop or phone render in this step; step 2's snapshot change is where the rendered journey is checked.

### Downstream Coverage Hints

- Every C-3 kind on a real node: a person's message, a restart, a delegation packet, an agent's message from the router, a Team, an Org unit and a peer node; reload each and compare.

---

## Part A (IR-001, delivered)
Delivered: merged into `personal` by delivery (`4b36098b6c`, `fd23fe4326`) for beta.7. Kept as it was handed off.

### Upstream Artifact Package

- Upstream review applicability and handoff-rule result: Part A is Medium / Low, direct implementation ([handoff-part-a.md](handoff-part-a.md)); no architecture review of Part A.
- Requirements doc: [requirements-doc.md](requirements-doc.md) (REQ-A1…REQ-A5; DEC-005, DEC-007, DEC-008, DEC-010)
- Investigation notes: [investigation-notes.md](investigation-notes.md) (F-1…F-4)
- Solution revision record: [solution-revision-record.md](solution-revision-record.md) (SR-002…SR-011)
- Design spec: [design-spec.md](design-spec.md) Part A (A-1…A-4)
- Supplemental task artifacts: [assessment.md](assessment.md), [follow-ups.md](follow-ups.md)
- Design review report: `N/A — not applicable` for Part A (the review in this folder is Part B's)
- Architecture review revision record: `N/A — not applicable` for Part A
- Triggering rework report, revision record, or evidence: N/A

### Current Implementation Summary

- **A-1 (REQ-A1):** `test-support/conversation-order/` (`pnpm test:conversation-order`), the TESTING.md layer row, and the phone case MSP-688-1. One synthetic history is played through every way a conversation is opened:
  - the node is real: recorder, memory files, runtime switch, stored window, stream sequence and snapshot, and the Team and Org presentation adapters;
  - the view is real: parsers, handlers, snapshot application, member loader and feed builder.
  - Findings F-2, F-3 and F-4 are `it.fails` cases (DEC-008).
- **A-2 (REQ-A2, DEC-005):** `conversationMutationEffects(eventMonitor, occurredAt: string | null)`. Every caller passes the frame's node time, or null when the frame has none. With null the run list's time stays.
- **A-3 (REQ-A3):** one sentence in `autobyteus-web/docs/agent_execution_architecture.md`: the stored window reads the runtime-switch segments, then the active file.
- **A-4 / F-1 (REQ-A5):** the direct inter-agent delivery writes `input_origin: "inter_agent_delivery"`, the one name, so the recorder keeps its sender.
- Implementation cycle: `Initial`
- Implementation revision record: [implementation-revision-record.md](implementation-revision-record.md)
- Current implementation revision ID: `IR-001`
- Related solution revision IDs: SR-002, SR-004, SR-005, SR-011
- Related architecture-review revision IDs: N/A (Part A)
- Related code-review revision IDs: N/A
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Triggering finding IDs: N/A

### Routing Classification (Mandatory)

- Task size: `Medium` (Part A)
- Architecture risk: `Low` (Part A)
- Design classification section / evidence reference: design-spec.md, Part A, Task Size And Architectural Risk
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale:
  - A new test harness, one product change in the web (A-2), one in the server (F-1, a metadata value), and one doc sentence.
  - No contract, persistence or ownership change.
  - Old traces are unchanged (REQ-A5).
  - No production hook was needed to drive any entry point (DESIGN.md rule 11).
- Selected route: by `get_handoff_rules` for Medium / Low.
- Lightweight implementation self-review completed for the direct route: `Yes` (below).
- New design impact or escalation trigger: `None`. The four findings were routed to the Solution Designer and decided (REQ-A5, DEC-008, F-4 in SR-005).

### Reviewed Behavior Implementation Trace

| Behavior ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| REQ-A1 / AC-A1 | One synthetic history through every entry point; same rows, same order; synthesized data; fails on beta.5 for the founder's shape | `test-support/conversation-order/` (`syntheticRunHistory.ts`, `conversationEntryPoints.ts`, `conversation-order.integration.test.ts`, `vitest.config.mts`, `README.md`); root `package.json` `test:conversation-order`; TESTING.md row; `autobyteus-web/tests/e2e/mobile-conversation-order-688-cases.mjs` (MSP-688-1) | 33/33 as expected on the branch (IMP-03). The founder's case fails on v1.5.15-beta.5 on its symptom: the last row is a read's tool card (IMP-03). MSP-688-1 passes (IMP-04) |
| REQ-A2 / AC-A2 | The run list's live activity time is the node's time of the frame | `services/agentStreaming/agentStreamMutationEffects.ts` (`conversationMutationEffects(eventMonitor, occurredAt: string \| null)`: ACTIVITY only with a node time); `agentStreamMessageProjector.ts` (each caller passes `occurred_at`, `received_at`, the newest `accepted_at`, or null; DEC-005) | `agentStreamMessageProjector.spec.ts`: a timed frame sets exactly its `occurred_at` while the viewer's clock is a day and a half ahead; SEGMENT_END moves nothing; an input state takes its newest `accepted_at`. Fails on the base, passes here (IMP-01) |
| REQ-A3 / AC-A3 | The doc names what the stored window reads | `autobyteus-web/docs/agent_execution_architecture.md` "Bounded Recent Event Monitor Window" | Matches `memory-file-store.ts` `readChatRawTraces` |
| REQ-A4 / AC-A4 | The regression spec merges after beta.6 | `e67eb1a274` (was `f998bd9af0`) on this branch | beta.6 is out (SR-011); merged with the ticket by delivery |
| REQ-A5 / AC-A5 | One name for an inter-agent input; a reload keeps the sender | `autobyteus-server-ts/src/agent-communication/services/global-agent-run-message-runtime-builders.ts:79` | `message-sender-recording.test.ts`: the direct message carries `inter_agent_delivery`, its trace stores `sender_id`, and it reads back as the sender's delivery. Fails on the base writer (IMP-02); H-mixed E1 passes in A-1 |
| Preserved | Stored data unchanged; rows and their order as a correct view shows them; member commands' route | no stored-data change; old traces untouched | the A-1 ordinary cases pass |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`. F-1 was added to the scope by the Solution Designer (REQ-A5).

### Key Files Or Areas

- `test-support/conversation-order/`, the new harness.
  - `syntheticRunHistory.ts`: the four histories, built with production builders where the product builds the same value (`buildDirectAgentRunInputMessage`, `buildDirectAgentRunInterAgentEvent`, `runtimeSwitchMarkerTraceId`).
  - `conversationEntryPoints.ts`: E1–E6 over the real node and view paths.
- `autobyteus-web/services/agentStreaming/agentStreamMutationEffects.ts` and `agentStreamMessageProjector.ts` (A-2), with their spec.
- `autobyteus-server-ts/src/agent-communication/services/global-agent-run-message-runtime-builders.ts` (F-1), the router test and `message-sender-recording.test.ts`.
- `autobyteus-web/tests/e2e/mobile-conversation-order-688-cases.mjs`, registered in `mobile-shell-probe.mjs`.
- `autobyteus-web/docs/agent_execution_architecture.md`, `TESTING.md`, root `package.json`.

### Important Assumptions

- **Two GraphQL layers are restated in the harness**, because it has no GraphQL server:
  - the earlier page visuals' `__typename`, the union's `resolveType` map;
  - the member projection, which is the provider's projection passed through as the resolver returns it.
- **Rows** are normalized to kind, sender, text, tool call with status, and turn:
  - the tool card kind is not compared, since live `terminal_command` and stored `tool_call` are row content and content is out of scope;
  - the turn is not compared on earlier pages, which carry a turn group.
- **Today's windows are cut differently.** E1–E5 are compared from the first row both views show, and the only difference allowed is rows missing at the oldest edge. E6 is checked against E2's window, with the history itself as the oracle: every input, tool call and notice, once, in order.
- **The founder's case opens the member after the summary**, as he did. Opened at the last turn's start, beta.5 drew the reads before that turn's rows instead (IMP-03 notes).
- **The scripted runtime's `CALL_TOOLS` makes no tool calls the run sees** (IMP-04). MSP-688-1 therefore uses `AGENT_TOOL_STEPS` (DEC-010).
- **The stored window counts a call and its result as one event:** about 6 events per `AGENT_TOOL_STEPS` turn, so 18 later turns push the reading turn out.

### Known Risks

- **Findings recorded as `it.fails`, Part B evidence (DEC-008):**
  - F-2: a member opened while its text streams loses that text. Fixed by B step 3.
  - F-3: earlier pages show no notices. Fixed by B step 4.
  - F-4: an inter-agent message in a turn opened mid-turn splits the turn into two blocks. Fixed by B steps 1 and 2.
- **Untested on the phone (DEC-010):** an eleven-call reading turn and a runtime switch. Both are proven at the integration layer (IMP-03, H-handover).
- **Old traces** stored with `direct_inter_agent_delivery` keep showing their message as the person's own. REQ-A5 leaves them unchanged.

### Task Design Health Assessment Implementation Check

- Reviewed change posture: a new workspace harness plus two small product fixes in their owners.
- Reviewed root-cause classification:
  - A-2: a viewer-clock default.
  - F-1: two names for one input origin, with one writer and no reader of the second name.
- Reviewed refactor decision: `No Refactor Needed` (Part B is the refactor).
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`. The findings were routed and decided.

### Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`. The autobyteus-ts resolver was not widened to read both names (REQ-A5).
- Legacy old-behavior retained in scope: `No`. The `conversationMutationEffects` default `new Date()` is removed.
- Dead code in the touched files and modules removed: `Yes`. The harness's unused whole-history path was removed before commit.
- Dead code found elsewhere, added to `follow-ups.md`: the native `Agent.postInterAgentMessage` has no caller (architecture review N-1); the Solution Designer recorded it there.
- Shared structures remain tight: `Yes`
- Canonical shared design guidance was reapplied: `Yes`
- Deviations from a design principle: `None`
- Changed source files within size guardrails: `Yes`. `agentStreamMessageProjector.ts` grew by 4 lines. The harness files are test code.

### Persisted Data Transition Check (When Applicable)

- Approved decision: `Not Affected`. Stored traces are unchanged; new traces carry the canonical origin.
- Implementation follows the approved decision: `Yes`

### Environment Or Dependency Notes

- Every run used `env -i` with HOME, PATH, TMPDIR and USER only, and synthetic data in temp folders.
- The load rule applied throughout: one heavy run at a time, `--maxWorkers=2`, and `uptime` checked below 40 before each run.
- The beta.5 worktree (`tmp-688-beta5`) was temporary and has been removed.
- The base was rebased onto `origin/personal` `373d9e42cd` (beta.6 records). That changed only release documents, so nothing needed re-running.

### Checks Run

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | the A-2 spec on the base source and with the change; `vitest run services/agentStreaming services/runHydration stores components/conversation` | `d3de59a341` (pre-rebase `804b9a4fe4`) | macOS, node 22, jsdom, fake timers | `agentStreamMutationEffects.ts`, `agentStreamMessageProjector.ts` | REQ-A2 | Pass (base: Fail as intended) | IMP-01-a2-run-list-clock.log | base `"occurredAt": "2026-12-02T08:00:00.000Z"` (the viewer's); `181 passed`, `1760 passed`; one Apollo timer error after teardown, explained |
| IMP-02 | `vitest run tests/unit/agent-memory/message-sender-recording.test.ts tests/unit/agent-communication`; the new case on the base writer | `6890c65051` | env -i | the direct delivery builder, the recorder, the projection | REQ-A5 | Pass (base: Fail) | IMP-02-f1-inter-agent-origin.log | `26 passed`; base `expected 'direct_inter_agent_delivery' to be 'inter_agent_delivery'` |
| IMP-03 | `pnpm test:conversation-order -- --maxWorkers=2`; the founder's case in a temporary v1.5.15-beta.5 worktree | `7541dbbe36` + harness (committed `d43e78a523`) | env -i, jsdom | the node and view paths listed above | REQ-A1, AC-A1 | Pass on the branch; beta.5 Fail on its symptom | IMP-03-a1-conversation-order-invariant.log | `33 passed`; beta.5 `expected [ 'tool', null, 'run_bash', …(1) ] to deeply equal [ 'text', null, …(2) ]` |
| IMP-04 | server `prepare:shared`, `build`, `build:mobile-web`; phone probe `--cases=MSP-688-1` | `2486e69e5a` / `05b293333f` + the case (committed `ede51d31d4`) | Chrome headless, the probe's nodes, env -i | the phone's Team member load | REQ-A1, DEC-010 | Pass | IMP-04-msp-688-1-phone.log (+ JSON, screenshot) | `storedHasEarlier true, storedHoldsReading false`; last row `agent 'OK', 0 tool cards` |
| IMP-05 | `pnpm -C autobyteus-web typecheck`; `pnpm -C autobyteus-server-ts typecheck` | `05b293333f` | env -i | the app, Electron, cross-package tests; server src and tests (with `../test-support/`) | all | Pass | IMP-05-typechecks.log | `85 in 35 files (baseline 85 in 35 files)` PASS; `971 in 298 files (baseline 971 in 298 files)` PASS |
| IMP-06 | fresh clone `--no-local`, `pnpm install --frozen-lockfile`, `build:electron:mac -- --arm64`, the job's two verify steps | `ede51d31d4` | macOS arm64, env -i | the release build with the new root script and harness | all | Pass | IMP-06-fresh-start-build.log | install, `build:electron:mac -- --arm64` (guards, typecheck `85 in 35 files` PASS, DMG and zip), Prisma ARM64 engine and packaged terminal runtime: each `exit 0` |
| — | `vitest run tests/e2e/__tests__/mobile-shell-case-ids.spec.ts` | `ede51d31d4` | env -i | the probe's case-ID guard with MSP-688-1 | — | Pass | (this table) | `Tests 4 passed` |

- **Not run:**
  - the whole phone probe (about 80 minutes). MSP-688-1 is the only phone change; the load rule and the scope keep it to the one case;
  - server `test:unit` as a whole: F-1 touches one builder, and its tests ran;
  - the x64, Windows and Linux builds, signing and notarization (they need the runner);
  - Android: it reads no changed input.

### Frontend Rendered-Result Check (When Applicable)

- Affected surfaces / journeys:
  - A-2 changes no rendered surface, only the run list's time source.
  - F-1 changes how a reloaded direct delivery reads: "From <Sender>" instead of "You".
  - MSP-688-1 is a probe case.
- Rendered surface used: the phone bundle through the probe (IMP-04). The screenshot shows the later turns' cards and then the summary "OK" as the last row.
- Visual or interaction issues found and corrected: none.
- Remaining unverified: the run list's order on a live desktop, which follows from the unit cases (IMP-01).

### Downstream Coverage Hints / Suggested Scenarios

- `pnpm test:conversation-order` is Part B's acceptance test for every step (AR-002: with the run-list store real). Each B step turns its `it.fails` cases red, and they then become ordinary cases.
- REQ-A5 on a real node: two standalone runs, one `send_message_to` the other, then a reload of the receiver should show "From <Sender>".

### API / E2E / Executable Coverage Investigation And Execution Still Required

- Per the route: Part A's executable validation, and the run list's order by the node's time on a real stack (REQ-A2).
