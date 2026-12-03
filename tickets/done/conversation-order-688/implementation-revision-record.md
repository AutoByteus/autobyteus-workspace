# Implementation Revision Record — autobyteus-688

The current code and [implementation-handoff.md](implementation-handoff.md) remain authoritative.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer, [handoff-part-a.md](handoff-part-a.md), Part A (direct) | N/A | `Initial Baseline` | SR-002, SR-004, SR-005, SR-011 | Part A implemented: A-1 harness and MSP-688-1, A-2, A-3, F-1 (REQ-A5); F-2..F-4 recorded as `it.fails` |
| IR-002 | Solution Designer, [handoff-part-b.md](handoff-part-b.md), Part B Step 1 | N/A (decisions DEC-011, DEC-012, DEC-013 from Step 1's gates) | `Part B step` | SR-012…SR-016, ARCH-REV-003 | Step 1: history frames, the input row step, the recorder from the row, DEC-011/012/013, the writer gate and the order gate |
| IR-003 | Solution Designer, Part B Step 2 (continue to steps 2-4) | N/A | `Part B step` | SR-016, ARCH-REV-003 | Step 2: the frames snapshot, the pure fold and applyLiveAgentFrame, every run opens from its stream; F-4 fixed |
| IR-004 | Solution Designer, Part B Step 3 (continue to steps 2-4) | N/A | `Part B step` | SR-016, ARCH-REV-003 | Step 3 (3a, 3b, 3c): members on their own streams; root streams number only what their views show; C-8 `lastActivityAt` |
| IR-016 | Delivery Engineer, merge brief 6 (`/tmp/del688b/merge-brief-6.md`), Local Fix | N/A (merge of origin/personal `464bda0e9b`) | `Local Fix` | CRR-023 | Merged (`b730f7fbdf`, the freeze's start); the journal import and two live probes resolved; the delegated work packet is still recorded as a `system.task_delegation` notice on every writer (RS-10 passes); the plan and the fresh-start build pass (IMP-31) |
| IR-015 | Delivery Engineer, merge brief 5 (`/tmp/del688b/merge-brief-5.md`), Local Fix | N/A (merge of origin/personal `bade199959`) | `Local Fix` | CRR-021 | Merged (`41dc2ade92`); 725's fixtures carried onto Part B's input rows; 725's runtime-switch probe kept (C-6, C-8); RSM-01..07 Pass; two docs corrected; the plan and the fresh-start build pass (IMP-30) |
| IR-014 | Delivery Engineer, merge brief 4 (`/tmp/del688b/merge-brief-4.md`), Local Fix | N/A (merge of origin/personal `c91d5ce471`) | `Local Fix` | CRR-019, DEC-022 | Merged (`2ee980e082`); 695 carried into C-3's row step (no row for a provider turn; a joined input's row at its forward); live suites on 706's model; fixtures give `origin`; contract dist rebuilt (`93c0f97868`); the plan and the fresh-start build pass (IMP-29) |
| IR-013 | Delivery Engineer, merge brief 2 (`/tmp/del688b/merge-brief-2.md`), Local Fix | N/A (merge of origin/personal `f50a80e57e`) | `Local Fix` | CRR-016, DEC-019 | Merged (`649ed9c482`); three test-only conflicts resolved (701's gate, the base's upgrade-gate setting, LRL-001 with `ownTeam` and the C-6 expectation); the four-group plan and the fresh-start build pass (IMP-28) |
| IR-012 | Code Reviewer, code-review-report.md CRR-014 (failure-origin review of API-REV-007) | F-API-10 | `Local Fix` | CRR-014, API-REV-007 | A root view numbers only the events it sends a frame for: a stopped Org's restore keeps a contiguous sequence; a Team's membership change too |
| IR-011 | Code Reviewer, code-review-report.md CRR-011 (complete review after the merge) | CR-688-05, CR-688-06, CR-688-07, CR-688-08, CR-688-09 | `Local Fix` | CRR-011, DEC-009 | The pending tray after the rows (a queued message never splits a running turn; A-1 H-queued); test-only exports, dead mocks and stale docs removed; browser focus follows the shown agent only |
| IR-010 | Delivery Engineer, merge brief (`/tmp/del688b/merge-brief.md`), Local Fix | N/A (merge of origin/personal `9a77fba5bc`) | `Local Fix` | CRR-010 (its commit is the merge), DEC-019 | Merged (`f0011483bd`); 15 conflicts resolved, D1 and D2 carried, Part B's deletions taken, graphql regenerated; the four-group plan run (IMP-25); FU-005 urgent (fails on the base) |
| IR-009 | Code Reviewer, code-review-report.md CRR-007 (failure-origin review of API-REV-004) | F-API-8, F-API-9 | `Local Fix` | CRR-007 | An Org rebuild keeps the agent's stream-owned state; member streams stay closed after a credential refusal and at the session's end |
| IR-008 | Code Reviewer, code-review-report.md CRR-005 (failure-origin review of API-REV-003, interim) | F-API-6, F-API-7 | `Local Fix` | CRR-005, DEC-016, SR-019 | A member's open succeeds at its first snapshot (DEC-016); a member's file changes are read by its kind |
| IR-007 | Code Reviewer, code-review-report.md CRR-003 (failure-origin review of API-REV-002); Solution Designer DEC-018 | F-API-2, F-API-3, F-API-4; F-API-5 (DEC-018) | `Local Fix` + design decision | CRR-003, SR-020, ARCH-REV-004 | Markers are rows of no turn; a Team member is followed through its Team; stored outcomes keep their result; a member's failed start reaches its own stream |
| IR-006 | Code Reviewer, code-review-report.md CRR-001 (Fail, Local Fixes) | CR-688-01, CR-688-02, CR-688-03, CR-688-04 | `Local Fix` | CRR-001 | An expired cursor renews the view's snapshot (C-4); dead spec mocks removed; the AGY e2e on the API/E2E list; the trim comment corrected |
| IR-005 | Solution Designer, Part B Step 4; DEC-014 and DEC-015 answers | N/A (two design gaps raised and decided: DEC-014, DEC-015) | `Part B step` | SR-017, SR-018, ARCH-REV-003 | Step 4 (4a server, 4b web): the whole-turn window, `agentRunHistoryPage` the one stored read, earlier pages in the one conversation; F-3 fixed; A-1 full equality. Part B complete |

## Revision Entries

### IR-016 — Merge of origin/personal 464bda0e9b

- Triggering role and round: the Delivery Engineer's seventh base refresh (merge base `bade199959`; Part B at `b900837b57`). The merge freeze starts at this merge commit.
- Finding IDs: N/A. A merge with three conflicts, one in production source (the journal's imports).
- Classification: `Local Fix`. Prior result: IR-015 (`41dc2ade92`), with the reviews through CRR-023. Current: `b730f7fbdf`, plus the documents commit.
- Behavior affected: none of Part B's. The base's `runtime-switch-delegated-restore` rule (a delegated run's work packet counts as saved conversation) holds on Part B's recorder, so no Design Impact.
- Implementation delta and files: the handoff's "Merge of origin/personal 464bda0e9b (IR-016)".
- Local validation: IMP-31.
- Remaining limitations: the live probes and live suites are API/E2E's. Runner-only release steps were not tested.

### IR-015 — Merge of origin/personal bade199959

- Triggering role and round: the Delivery Engineer's last base refresh (merge base `c91d5ce471`; Part B at `dab2ea9243`).
- Finding IDs: N/A. A merge with four test-file conflicts here; the fifth, the probe, merged textually on this branch.
- Classification: `Local Fix`. Prior result: IR-014 (`2ee980e082`, `93c0f97868`), with the reviews through CRR-021. Current: `41dc2ade92`, plus the documents commit.
- Behavior affected: none of the product's. The tests carry 725's `origin` on Part B's input rows, and the probe waits for turns by run status.
- Implementation delta and files: the handoff's "Merge of origin/personal bade199959 (IR-015)".
- Local validation: IMP-30.
- Remaining limitations:
  - Runner-only release steps were not tested.
  - The delivery branch meets API/E2E's probe commit again, and should take this merge's file.

### IR-014 — Merge of origin/personal c91d5ce471

- Triggering role and round: the Delivery Engineer's fourth base refresh, the last (DEC-022 lifted the hold; merge base `f50a80e57e`; Part B at `7348dc081d`).
- Finding IDs: N/A. A merge with three conflicts, one in production code.
- Classification: `Local Fix`. Prior result: IR-013 (`649ed9c482`), with the reviews through CRR-019. Current: `2ee980e082`, `93c0f97868`, plus the documents commit.
- Behavior affected: C-3's input rows under autobyteus-695.
  - A provider-started turn gets no input row.
  - An input joined to the runtime's own open turn shows its row at its forward, as an appended input does.
- Implementation delta and files: the handoff's "Merge of origin/personal c91d5ce471 (IR-014)".
- Local validation: IMP-29.
- Remaining limitations:
  - The live suites are API/E2E's: the two AGY files and `claude-self-turn-input`.
  - Runner-only release steps were not tested.
  - The base has moved to `4a8c53c0f4` since.

### IR-013 — Merge of origin/personal f50a80e57e

- Triggering role and round: the Delivery Engineer's second base refresh (merge base `9a77fba5bc`; Part B at `96eb0b381f`).
- Finding IDs: N/A. It was a merge with three test-only conflicts.
- Classification: `Local Fix`. Prior result: IR-012 (`20e6791725`, CRR-015 and CRR-016 Pass). Current: merge commit `649ed9c482`, plus this documents commit.
- Behavior affected: none of Part B's. LRL-001 keeps C-6's going-back expectation inside the base's own-Team filter.
- Implementation delta and files: the handoff's "Merge of origin/personal f50a80e57e (IR-013)".
- Local validation: IMP-28 (the four groups; the fresh-start build).
- Remaining limitations: the runner-only release steps were not tested. The base will move again before DEC-019's end.

### IR-012 — CRR-014 Local Fix F-API-10

- Triggering role and round: Code Reviewer CRR-014 (commit `16253fb806`), on API/E2E's API-REV-007 path. API/E2E's five commits were cherry-picked first.
- Triggering finding ID: F-API-10. A frame gap on the Org root stream at a stopped Org's restore rejected the restoring send.
- Classification: `Local Fix`. Prior result: IR-011 (`012a434a38`, CRR-012 Pass). Current: this round's commit.
- Behavior affected: C-6, the events a root view numbers and sends. The Org's and Team's in-band snapshots now come through `observe`.
- Implementation delta and files: the handoff's "Local Fix for CRR-014: F-API-10".
- Local validation: IMP-27. The five spec cases fail without the fix and pass with it.
- Remaining limitations: the intermittent end-to-end path (DCR-002 + LRL-002 under load) is API/E2E's rerun.

### IR-011 — CRR-011 Local Fixes

- Triggering role and round: Code Reviewer CRR-011 (complete review after the merge; commit `d9d81fc629`).
- Triggering finding IDs:
  - CR-688-05: a message queued while a turn runs split that turn live, unlike the reload.
  - CR-688-06: two exports were read only by tests.
  - CR-688-07: two specs kept dead mocks.
  - CR-688-08: four doc passages were stale.
  - CR-688-09: a background run's `open_tab` moved the browser panel.
- Classification: `Local Fix`. Prior result: IR-010 (`1cd9e9122d`). Current: this round's commit.
- Behavior affected:
  - C-3: the pending tray, after the rows;
  - A-1 (REQ-A1): live equals reload for a message queued during a running turn;
  - DEC-009: browser focus.
- Implementation delta and files: the handoff's "Local Fixes for CRR-011".
- Local validation: IMP-26. The harness, including H-queued, fails without the fix and passes with it.
- Remaining limitations: an input-state entry that leaves without a row (a cancelled or failed queued input) now leaves the view, as the reload shows it. MSP-685-3 passes in its own group, and failed after MSP-85..88: it reads the run list the cases before it left.

### IR-010 — Merge of origin/personal 9a77fba5bc

- Triggering role and round: the Delivery Engineer's Local Fix (merge base `fd23fe4326`; Part B at `0a8228a463`).
- Finding IDs: N/A. It was a merge with 15 conflicts. The brief asked to carry D1 (the earlier page's notice row) and D2 (who wrote a person's message in a peer run).
- Classification: `Local Fix`.
  - Prior result: IR-009, with API/E2E round 4 Pass at `0a8228a463`.
  - Current: merge commit `f0011483bd`, plus my commit with the MSP-685-1 rewrite and documents.
  - The code reviewer's CRR-010 docs commit committed my staged resolution, which is how `f0011483bd` became the merge.
- Behavior affected:
  - autobyteus-685 D1 and D2 on Part B's one conversation;
  - DEC-014's one read in the resolved suites and probes.
  - No Part B behavior changed.
- Implementation delta and files: the handoff's "Merge of origin/personal 9a77fba5bc (IR-010)".
- Local validation: IMP-25, the four-group plan (all its checks pass, except `context-file-startup-recovery`, which fails on the base: FU-005).
- Remaining limitations:
  - Not run: the live-provider and older-release suites, and the long group-3 web probes (named in the handoff).
  - origin/personal has moved to `55717c7bf0` (test and docs only); it is not merged.

### IR-009 — CRR-007 Local Fixes

- Triggering role and round: Code Reviewer CRR-007 (commit `e3c49f22dc`).
- Triggering finding IDs: F-API-8 (an Org agent's view lost its conversation at each Org rebuild); F-API-9 (a Team member's stream kept reopening after a 4401).
- Classification: `Local Fix`. Prior result: IR-008 (`c9572600a4`). Current: this round's commit, after the nine cherry-picked API/E2E test commits.
- Behavior affected:
  - C-6: an Org's rebuild and its agents' own streams.
  - autobyteus-435 REQ-010: a revoked page sends nothing.
- Implementation delta and files: the handoff's "Local Fixes for CRR-007".
- Local validation: IMP-24.
- Remaining limitations: the caller that re-showed members about once a second is not pinned; both reopen paths are closed regardless of the caller.

### IR-008 — CRR-005 Local Fixes

- Triggering role and round: Code Reviewer CRR-005 (commit `5360c290a9`).
- Triggering finding IDs: F-API-6 (DEC-016 not implemented), F-API-7 (member file changes read as a run's).
- Classification: `Local Fix`. Prior result: IR-007 (`dcd3419f89`). Current: this round's commit.
- Behavior affected: DEC-016 (a member's open), C-6 (a member's file-change read for its kind).
- Implementation delta and files: the handoff's "Local Fixes for CRR-005".
- Local validation: IMP-23. IMP-22's server results stand (no server change).
- Remaining limitations: the Org's agent selection has no per-agent loading or error surface; a rebuilt view's own focus that fails to open is only reported.

### IR-007 — CRR-003 Local Fixes and DEC-018

- Triggering role and round: Code Reviewer CRR-003 (commit `22ee898215`), and Solution Designer DEC-018 (SR-020, ARCH-REV-004 Pass with N-3 and N-4).
- Triggering finding IDs: F-API-2, F-API-3, F-API-4 (implementation `Local Fix`); F-API-5 (decided as DEC-018).
- Classification: `Local Fix` plus a design decision built. Prior result: IR-006 (`6819358de4`). Current: this round's commit.
- Behavior affected:
  - C-1, C-4, C-5 (markers)
  - UC-3 (a member's stream goes live)
  - C-2 / V-1 (outcome frames)
  - C-6 / DEC-018 (the failed-start card)
- Implementation delta and files: the handoff's "Local Fixes for CRR-003, and DEC-018".
- Local validation: IMP-22.
- Remaining limitations: a released Org's member is followed as a run of its own; the e2e reruns are API/E2E's.

### IR-006 — CRR-001 Local Fixes

- Triggering role and round: Code Reviewer, `code-review-report.md` CRR-001 (Fail, four Local Fixes), commit `73bfe1524c`.
- Triggering finding IDs: CR-688-01, CR-688-02, CR-688-03, CR-688-04.
- Classification: `Local Fix`. Prior result: IR-005 (`15378ad45d`, `3678427655`). Current: the Local Fixes commit.
- Behavior affected: C-4 (an expired cursor takes a new snapshot); no other behavior.
- Implementation delta and files:
  - `agentRunStreamReconnection.ts` (`renewViewSnapshot`, `foldsInto`, `renewSnapshot`)
  - `earlierHistory.ts` (the `renewing` state)
  - `AgentConversationFeed.vue` (`readingHistory`)
  - `recentEventMonitorMutationCoordinator.ts` (the comment)
  - the specs named in the handoff
  - `runHistoryStore.spec.ts`
  - `evidence/IMP-18-e2e-suites-for-api-e2e.txt`
  - `follow-ups.md` (FU-003 and FU-004 dropped)
  - `agent_execution_architecture.md`
- Local validation: IMP-21.
- Remaining limitations: a view with no open stream does not renew; reopening it reads again.

### IR-005 — Part B, Step 4: the whole-turn window, one history read, earlier pages in the one conversation

- Triggering role and round: Solution Designer, "go straight on to Steps 2, 3 and 4"; then its answers to my two stops: DEC-014 (option B: the projection and page queries go now; `agentRunHistoryPage` is the one read) and DEC-015 (a page is read before the view's first shown turn). Two commits: 4a (`5c67c7cab3`, server), 4b (`15378ad45d`, web); not pushed (beta.7 hold).
- Triggering finding IDs: N/A.
- Classification: `Part B step` (the last). Prior result: IR-004 (`809acffadb`). Current: `15378ad45d` (4b). Note: the SD's DEC-014 commit `1fb1abd65d` carried my staged deletions, so it does not build alone; 4a completes it.
- Behavior affected: C-4 (revised by DEC-014, DEC-015), C-5, DEC-006 (as amended), UC-1..UC-3 opened views, F-3 (A-1 H-handover E6, H-mixed E6 now ordinary), A-1 tightened to full equality.
- Implementation delta and files: the handoff's Part B Step 4 section.
- Local validation: IMP-18 (4a server), IMP-19 (4b web, harness), IMP-20 (the rendered phone and desktop check).
- Remaining limitations: the server e2e suites and web probes listed for API/E2E (DEC-014); a peer's run has no earlier pages here; the memory cap on very long scrolls is phase 2 (DEC-006).

### IR-004 — Part B, Step 3: members on their own streams, root views without their conversations, the node's last activity

- Triggering role and round: Solution Designer, "go straight on to Steps 2, 3 and 4"; Step 3 of four in three commits (3a `7d562acff6`, 3b `4deb95fa7e`, 3c), on `codex/conversation-order-688`, not pushed.
- Triggering finding IDs: N/A. No difference the design leaves open was found; the mechanism choices are in the handoff's "Decided inside the design".
- Classification: `Part B step`. Prior result: IR-003 (`43164556c7`). Current: the Step 3c commit.
- Behavior affected: C-6 (member identity, status and stored reads, command refusal, root streams' frame table), C-8, UC-3 (a member's view), the web's fold (live-only effects: no run-list time from frames).
- Implementation delta and files: the handoff's Part B Step 3 section.
- Local validation: IMP-14, IMP-15, IMP-16, IMP-17.
- Remaining limitations: a live AGY e2e already broken before this ticket (moved to the API/E2E list by CR-688-03); the rendered check waits for step 4.

### IR-001 — Part A: the conversation-order invariant, the run list's clock, the doc, one inter-agent origin

- Triggering role, report path, and round: Solution Designer, `tickets/in-progress/conversation-order-688/handoff-part-a.md`, Part A (Medium / Low, direct implementation); paused and resumed by the founder (SR-011).
- Triggering finding IDs: N/A.
- Classification: `Initial Baseline`.
- Prior authoritative result: N/A.
- Current authoritative result: `3e48a5379d` (A-3), `d3de59a341` (A-2), `6890c65051` (F-1), `d43e78a523` (A-1 harness), `2486e69e5a` (TESTING.md), `ede51d31d4` (MSP-688-1), plus the handoff commit.
- Related solution revision IDs: SR-002 (Part A), SR-004 (REQ-A5, DEC-008), SR-005 (F-4), SR-011 (A then B); decisions DEC-005, DEC-007, DEC-008, DEC-010.
- Related architecture-review revision IDs: N/A.
- Related code-review revision IDs: N/A.
- Related API/E2E revision IDs: N/A.
- Related delivery revision IDs: N/A.
- Why this baseline or implementation revision is recorded: the initial Part A handoff.
- Approved behavior or requirement IDs affected: REQ-A1, REQ-A2, REQ-A3, REQ-A4 (the regression spec carried), REQ-A5.
- Implementation delta: the handoff's Reviewed Behavior Implementation Trace.
- Changed files or areas: `test-support/conversation-order/`; `autobyteus-web/services/agentStreaming/{agentStreamMutationEffects,agentStreamMessageProjector}.ts` and the projector spec; `autobyteus-server-ts/src/agent-communication/services/global-agent-run-message-runtime-builders.ts`, the router test, `message-sender-recording.test.ts`; `autobyteus-web/tests/e2e/mobile-conversation-order-688-cases.mjs`, `mobile-shell-probe.mjs`; `autobyteus-web/docs/agent_execution_architecture.md`; `TESTING.md`; root `package.json`.
- Local validation and result: IMP-01…IMP-06 (the handoff's Checks Run).
- Next recipient or routing: `get_handoff_rules` for Part A (Medium / Low).
- Remaining limitations or risks: F-2, F-3 and F-4 stay until Part B steps 1–4; the phone does not prove the eleven-call turn or the switch (DEC-010).

### IR-002 — Part B, Step 1: history frames, the input row step, the recorder from the row, the gates

- Triggering role, report path, and round: Solution Designer, `handoff-part-b.md` (Large / High, ARCH-REV-003 Pass); Step 1 of four, on `codex/conversation-order-688`, not pushed (beta.7 hold).
- Triggering finding IDs: N/A. Step 1's gates raised three differences, each decided before going on: Claude's tool card kind (DEC-011, SR-014), the delivery event's false premise (DEC-012, SR-015), the peer-node envelope (DEC-013, SR-016).
- Classification: `Part B step`.
- Prior authoritative result: IR-001 (Part A, merged into `personal`).
- Current authoritative result: the Step 1 commit on the branch.
- Related solution revision IDs: SR-012, SR-013, SR-014, SR-015, SR-016. Architecture review: ARCH-REV-003 (N-1 applied: the native INTER_AGENT_MESSAGE conversion removed; N-2: the Org/collaboration case in the gate).
- Related code-review, API/E2E and delivery revision IDs: N/A.
- Why recorded: Step 1 of Part B is complete with its gates.
- Behavior affected: C-2, C-3 (kinds, publish point, once, lists), the recorder, DEC-011, DEC-012, DEC-013, V-4.
- Implementation delta: the handoff's Part B Step 1 trace.
- Changed files or areas: the handoff's Part B Step 1 Key Files.
- Local validation and result: IMP-07…IMP-11.
- Next recipient or routing: Step 2 on the same branch; the Part B handoff goes by `get_handoff_rules` (Large / High) after step 4.
- Remaining limitations or risks: F-4 until step 2, F-2 until step 3, F-3 until step 4; DeepSeek history not gated; FU-001.

### IR-003 — Part B, Step 2: the frames snapshot, the pure fold, opens from the stream

- Triggering role and round: Solution Designer, "go straight on to Steps 2, 3 and 4"; Step 2 of four, on `codex/conversation-order-688`, not pushed.
- Triggering finding IDs: N/A. No difference the design leaves open was found.
- Classification: `Part B step`. Prior result: IR-002 (`f35b649a9a`). Current: the Step 2 commit.
- Behavior affected: C-1, the web's fold (AR-002, AR-007), UC-1, UC-2; F-4 (A-1 H-mixed E3) now passes.
- Implementation delta and files: the handoff's Part B Step 2 section.
- Local validation: IMP-12, IMP-13.
- Remaining limitations: the pending tray stays placed by time (no step assigned); `GetRunProjection` (web) goes at step 4; members keep their builders until step 3.
