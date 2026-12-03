# Code Review Report — autobyteus-688 Part B (steps 1-4)

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: [requirements-doc.md](requirements-doc.md) (Approved, SR-002; DEC-001…DEC-015)
- Investigation Notes Reviewed As Context: [investigation-notes.md](investigation-notes.md)
- Solution Revision Record Reviewed As Context: [solution-revision-record.md](solution-revision-record.md) (to SR-018)
- Design Spec Reviewed As Context: [design-spec.md](design-spec.md) Part B (ownership map, C-1…C-8, the fold, walks, executed contract validation, removal plan, steps; DEC-014, DEC-015)
- Supplemental Task Artifacts Reviewed As Context: [handoff-part-b.md](handoff-part-b.md), [assessment.md](assessment.md), [follow-ups.md](follow-ups.md) (FU-001…FU-004), `evidence/IMP-07…IMP-20`
- Relevant Solution Revision IDs: SR-006…SR-018
- Design Review Report Reviewed As Context: [design-review-report.md](design-review-report.md) (ARCH-REV-003 Pass; N-1, N-2)
- Architecture Review Revision Record Reviewed As Context: [architecture-review-revision-record.md](architecture-review-revision-record.md)
- Relevant Architecture Review Revision IDs: ARCH-REV-001…ARCH-REV-003
- Implementation Handoff Reviewed As Context: [implementation-handoff.md](implementation-handoff.md) (steps 1-4)
- Implementation Revision Record Reviewed As Context: [implementation-revision-record.md](implementation-revision-record.md) (IR-002…IR-005)
- Relevant Implementation Revision IDs: IR-002, IR-003, IR-004, IR-005
- Code Review Revision Record: [code-review-revision-record.md](code-review-revision-record.md)
- Current Code Review Revision ID: `CRR-024`
- Current Review Round: 17 (round 17: seventh base refresh, CRR-024; round 16: last base refresh, CRR-022; round 15: fourth base refresh, CRR-020; round 14: second base refresh, CRR-017; round 13: recheck of IR-012, CRR-015; round 12: F-API-10 classified, CRR-014; round 11: failure-origin review of API-REV-006, CRR-013; round 10: recheck of IR-011, CRR-012; round 9: complete review after the merge, CRR-011; round 8: recheck of IR-009, CRR-008; round 7: failure-origin review of API-REV-004, CRR-007; round 6: recheck of IR-008, CRR-006; round 5: failure-origin review of API-REV-003, CRR-005; round 4: recheck of IR-007, CRR-004; round 3: failure-origin review of API-REV-002, CRR-003; round 1: CRR-001; Part A was Medium/Low, direct route, no code review)
- Review Scope: `Full Review` of Part B
- Trigger: `/implementation_engineer`, Part B steps 1-4 complete, `Large`/`High`
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 17
- Failure-origin / delivery fields: N/A

**Reviewed:** `642e79df6c..3678427655`, Part B's commits `f35b649a9a` (step 1), `43164556c7` (2), `7d562acff6`/`4deb95fa7e`/`809acffadb` (3), `5c67c7cab3`/`15378ad45d` (4a/4b; with the SD's `1fb1abd65d`, which carried 4a's deletions). That is 508 files, of which 196 are source files (+2,064 / −5,760 lines). The worktree has no uncommitted changes.

## Routing Classification Review

- Task size: `Large`; architectural risk: `High`, because of:
  - changed stream contracts (C-1, C-3, C-6);
  - members' conversations moving from the root streams to their own streams;
  - a new access path for member streams;
  - a GraphQL contract change (six queries removed, `agentRunHistoryPage` added);
  - the peer `agentProjection` route removed.
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: None

## Review Scope

- **Read in full:**
  - **Step 1:**
    - the input row ledger, rows, payloads and the pipeline transformer;
    - `AgentRun`'s preface hold, append row and settle;
    - `AgentRunInputAdmissionState.inputStartingTurn`.
  - **Step 3:**
    - `AgentStreamHandler`'s member path and `agent-stream-members.ts`;
    - the `RunViewStream` view rule and `observe`;
    - `isTeamRunViewEvent`/`isAgentOrgViewEvent` and every remaining numbered-stream reader of Team and Org roots (they read statuses, token usage and messages only, all kept);
    - `AgentRunActivity` and `RunStatusService` (C-8).
  - **Step 4:**
    - `history-window.ts` (cursor, generation, units, window and page);
    - `AgentRunHistoryPageResolver`;
    - the peer relay's `earlier: null`;
    - the web's `historyWindow.ts`, `earlierHistory.ts`, the trim's call sites and the feed's history states.
- **Sampled:**
  - step 1's `history-run-events.ts` and `history-frames.ts`, the recorder change and the envelope module;
  - step 2's snapshot application and fold;
  - step 3's web member streams;
  - the removals.
- **Leftover search:** no production reference to `getRunProjection`, the member projection queries, the page queries, `agentProjection`, `runProjectionConversation`, `memberLoader` or `interAgentDelivery`; only archived ticket docs name them.
- **Sizes:** every changed source file measured; see the audit.
- **Before deciding, I checked:**
  - Peer runs had no earlier pages before this change either (the base page service threw for `peerRun`), so `earlier: null` on the peer relay loses nothing.
  - The cursor's generation includes the trace's inode and manifest generation (`local-memory-run-view-projection-provider.ts:32`), so a runtime switch expires it.
- **Reviewer's own checks:**
  - `history-window.test.ts` and `agent-run-input-row-order.test.ts`: 2 files, 47 tests passed;
  - the web's `earlierHistory.spec.ts`: 10 passed;
  - both run with `--maxWorkers=2` at a load of about 17.
- **Explicit exclusions:**
  - the 93 server e2e suites and 43 web probes that still use the removed queries: API/E2E's within this ticket (DEC-014);
  - live provider journeys.

## Upstream Behavior And Production-Path Basis Confirmation

- **Approved basis:** a conversation is its run's own events, in the run's order, folded by one builder; one owner per fact (the ownership map). UC-1…UC-6; B-001…B-006.
- **The design's behavior map, verified against the implementation:**
  - **S-1 and S-2:** `/ws/agent` snapshot `frames` (`historyFrames` of the window, then the unconfirmed turns), then numbered frames, into one web fold.
  - **S-3:** `agentRunHistoryPage` with `before`/`beforeTurnId`, folded into a fresh context and put first.
  - **S-4:** member commands are refused on the member stream (`COMMAND_NOT_ON_MEMBER_STREAM`) and keep the root route.
  - **S-5:** `USER_MESSAGE` is published by the run's row step right after `TURN_STARTED(T)`, then the preface; an appended input's row comes at its forward; the recorder writes the user trace from the row.
  - **C-6:** members are found through their roots (`hasMember`) and refused with `AGENT_NOT_FOUND`/4004 otherwise. The root views number only their view events (member status and token usage stay), and node readers `observe` every event.
  - **C-8:** `last_activity_at` comes from `AgentRunActivity`, is told at most once a minute and never earlier.
- **Design review report and round confirmed:** ARCH-REV-003 Pass.
- **Behavior-basis status:** `Confirmed`, with CR-688-01 (a C-4 behavior not implemented).
- **Remaining material ambiguity:** none.

| Behavior ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting / New Evidence |
| --- | --- | --- | --- |
| B-001/B-002 | Confirmed | Every agent conversation, a member's included, opens from its own `/ws/agent` stream (with `root_kind`/`root_run_id` for a member); the member merge, loader, reconciler and tracker are removed | — |
| B-003 | Confirmed | `historyFrames` = replay → run events → the one live mapper (V-1); the projection builders and browse presentation are removed | — |
| B-004 | Confirmed | `USER_MESSAGE` from the row step; the pending tray drops its entry; the row comes after the turn start (IMP-07, IMP-10) | — |
| B-005 | Confirmed | C-8 on `/ws/run-status`; the frame `ACTIVITY` effect is removed | — |
| B-006 | Confirmed with CR-688-01 | Whole-turn window and pages (server `readHistoryByTurns`, web `trimToHistoryWindow`); the harness asserts full equality (IMP-19, 44/44) | An expired cursor stops paging silently instead of taking a new snapshot (C-4) |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related Behavior / Contract IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Supported Entry Surface / Event | Scenario Shape | Forward Production Path / Lifecycle | Expected Outcome / Consequence | Independent Evidence | Scenario Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SC-5 + switch | UC-5, C-4 ("a cursor expires … the view takes a new snapshot") | User + System | The person reading a run's earlier history while the run switches runtime (autobyteus-646's automatic switch on a usage limit, or a person's switch), or compacts | Keep reading earlier history | Scroll to the top after the switch | Normal | The snapshot's cursor binds the trace's device, inode and manifest generation (`local-memory-run-view-projection-provider.ts:32`). A switch rotates the active file and writes the manifest, so the next page read gets `HISTORY_PAGE_EXPIRED`. The web drops the cursor and sets `expired`, which `AgentConversationFeed` does not render (only loading dots and `error` are shown). No snapshot is taken | Earlier history can't be loaded, without a word, until the view is reopened or reconnects, although the switch segments are still readable | Requirements SC-5; design C-4; the handoff's decision 2; `earlierHistory.spec.ts` "an expired cursor stops the reads until the next snapshot" | Supported Normal Scenario | Use |
| FU-004 | DESIGN rule 11, P7 | Contract | — | No dead test code in files the ticket edits | — | Normal | `runHistoryStore.spec.ts` mocks `hydrateTeamMemberActivitiesFromProjection`/`hydrateFromProjection`, which no module has; this ticket edits that spec (step 4 removed its `GetRunProjection` branches) | Dead mock members | FU-004's own grep | Supported (contract) | Use |
| FU-003 | C-6 (member frames off the Team stream) | Contract | — | The e2e set follows the changed stream contract | — | Normal | `agy-delegated-background-task.e2e.test.ts` reads a delegated copy's frames on `/ws/agent-team`, which C-6 removes (and `TASK_EXECUTION_STARTED`, gone since autobyteus-461) | A broken live e2e asserting a contract this ticket changes | FU-003 row | Supported (contract) | Use |
| Trim comment | C-5 | Contract | — | Accurate comments | — | Normal | `recentEventMonitorMutationCoordinator.ts`: "At its latest edge with no earlier page…" while the condition is only `!earlierPagesLoaded` | Comment states a rule the code does not check | The two lines | Supported (contract) | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Independent Trigger | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-01 | An expired cursor silently ends earlier history until reopen; the design's "takes a new snapshot" is not implemented | SC-5 + switch | A runtime switch or compaction while the view is open | Above | Above | Promote → CR-688-01 | This ticket (C-4's own behavior) | Implement C-4 (a new snapshot on `HISTORY_PAGE_EXPIRED`), or take the alternative to the SD |
| C-02 | FU-004's dead mock members | FU-004 | — | Dead test code | Above | Promote → CR-688-02 | This ticket (question 3: a spec this ticket edits; the fix is small) | Remove them here; drop FU-004 |
| C-03 | FU-003's live e2e asserts member frames on the Team stream, which C-6 removes | FU-003 | — | It joins the e2e files that follow this ticket's contract changes | Above | Promote → CR-688-03 | This ticket (question 2: the Team stream contract this ticket changes; the DEC-014 list already assigns such rewrites to API/E2E within this ticket) | Add it to `evidence/IMP-18-e2e-suites-for-api-e2e.txt` with its reason; drop FU-003 |
| C-04 | The trim's comment claims "at its latest edge" | Trim comment | — | Misleading | Above | Promote → CR-688-04 (minor) | This ticket | Make the comment state the rule the code applies (no earlier page loaded); the behavior itself matches the base's live trim |
| C-05 | A preface held for a forwarded input whose turn never starts is never shown | C-3 | The runtime dies between forward and turn start | Notice lost with its input | `AgentRunInputRowLedger.holdPreface`; `settlePreface` drops only an unforwarded one | Reject | — | Interrupted execution (Principle 6); the design accepts that such an input has no row, and its notice rides it |
| C-06 | `RunStatusService` loops every entry on every agent event | C-8 | Streaming | O(entries) per event with an early `has` check | Code | Reject | — | Cheap; held entries only |
| C-07 | The member stream without root params | C-6 access | A client naming a member's run id with no root | A member's status projection is MISSING → 4004, as before | `connect` | Reject | — | No new access path; a named root is required |
| C-08 | 93 server e2e suites and 43 web probes still use the removed queries | DEC-014 | — | Red e2e until rewritten | The two evidence lists | Reject as a finding | — | Assigned to API/E2E within this ticket by DEC-014; the ticket can't pass before |

## Structural / Design Checks

| Check | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Task design health assessment is present, evidence-backed, and preserved by the implementation | Pass | The removal plan done: projection, browse and member merge removed; one fold | — |
| Implementation matches approved behavior-defining supplemental artifacts | Fail (CR-688-01) | C-4's expiry behavior not implemented | Local Fix |
| Data-flow spine inventory clarity and preservation under shared principles | Pass | S-1…S-5 as designed | — |
| Ownership boundary preservation and clarity | Pass | The ownership map holds: rows from the run's events; input rows by the row step; the frame shape by the one mapper (V-1); the envelope by its writer's module (DEC-013); last activity by `RunStatusService` | — |
| Off-spine concern clarity | Pass | Live-only effects (browser focus, send settlement) in `applyLiveAgentFrame` | — |
| Existing capability/subsystem reuse check | Pass | `inputStartingTurn` on the existing admission state; `RunViewStream` gains a view rule rather than a second channel | — |
| Reusable owned structures check | Pass | `historyFrames` serves the snapshot and the page; the fold serves the snapshot, the page and live | — |
| Shared-structure/data-model tightness check | Pass | The cursor `{version, subject, generation}`; `RunState.lastActivityAt`; `recorded_content` not sent | — |
| Repeated coordination ownership check | Pass | One trim rule; one window rule on both sides | — |
| Empty indirection check | Pass | — | — |
| Scope-appropriate separation of concerns and file responsibility clarity | Pass | — | — |
| Ownership-driven dependency check | Pass | — | — |
| Visible dependencies check (P16) | Pass | New handler inputs are constructor parameters with process defaults, as the file already does | — |
| Authoritative Boundary Rule check | Pass | Member commands go through the root | — |
| File placement check | Pass | — | — |
| Flat-vs-over-split layout judgment | Pass | — | — |
| Interface/API/query/command/service-method boundary clarity | Pass | `agentRunHistoryPage(agentRunId, root, before, beforeTurnId)` with `before` and `beforeTurnId` both given or neither; `/ws/agent` member identity explicit (Principle 10) | — |
| Naming quality and naming-to-responsibility alignment (P15) | Pass, one note | CR-688-04 (a comment) | — |
| No unjustified duplication of code / repeated structures in changed scope | Pass | `HISTORY_WINDOW_ROWS` is defined on both sides of the wire by design, and the harness checks they agree | — |
| Patch-on-patch complexity control | Pass | 5,760 lines removed; no dual paths | — |
| Dead code removed in the touched files and modules (P7) | Fail (CR-688-02) | FU-004's dead mocks in a spec this ticket edits | Local Fix |
| Relevant test scenarios and assertions are clear and requirement-aligned | Pass | The order gate (IMP-07, IMP-10), the writer gate (IMP-08), `history-window.test.ts` (including no gap after a live trim), `earlierHistory.spec.ts`, A-1 at full equality | — |
| Test fixtures/helpers are reasonably reusable and test structure remains coherent | Pass | `tests/helpers/history-entries.ts` | — |
| No stale, duplicated, or compatibility-only tests are retained in changed scope | Fail (CR-688-03) | FU-003's live e2e asserts a contract this ticket changes; it should be on the DEC-014 list | Local Fix |
| API/E2E readiness for the next workflow stage | Pass after the fixes | DEC-014's e2e rewrite list is ready for API/E2E | — |

## Source File Size And Structure Audit

Every changed source file was measured at the base (`642e79df6c`) and at the head:
- none is over 500 non-empty lines;
- none grows by more than 220 lines.

The ones near the limit:

| Source File | Before | After | `>500` Check | `>220` Delta | SoC / Ownership | Placement | Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `agent-execution/domain/agent-run.ts` | 498 | 498 | Pass (at the limit) | 0 | Pass | Pass | — | No room left |
| `agent-team-execution/domain/root-team-run.ts` | 498 | 497 | Pass | −1 | Pass | Pass | — | — |
| `compositions/build-studio-server.ts` | 497 | 497 | Pass | 0 | Pass | Pass | — | — |
| `remote-collaboration/channel/peer-client.ts` | 493 | 481 | Pass | −12 | Pass | Pass | — | — |
| `services/agent-streaming/agent-stream-handler.ts` | 457 | 477 | Pass | +20 | Pass | Pass | — | — |
| `agent-execution/input/agent-run-input-admission-state.ts` | 465 | 476 | Pass | +11 | Pass | Pass | — | — |
| web `stores/runHistoryStore.ts` | 499 | 498 | Pass | −1 | Pass | Pass | — | — |
| web `components/workspace/agent/AgentConversationFeed.vue` | 495 | 472 | Pass | −23 | Pass | Pass | — | — |
| web `services/agentStreaming/handlers/segmentHandler.ts` | 435 | 464 | Pass | +29 | Pass | Pass | — | — |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | The forwarded-fact recorder, command observers, notice observers, delivery run event and projection queries are removed, not kept beside the new paths; no cross-version support (rule 9) |
| No legacy old-behavior retention in changed scope | Pass | — |
| Dead code removed in the touched files and modules (P7) | Fail | CR-688-02 |
| Approved persisted-data transition decision is followed without unnecessary migration work | Pass | `Directly Usable — No Migration`; old traces replay through the same converter (the preface rule covers old external data) |
| No version-specific dual reads/writes or request-time old-shape fallback exists | Pass | — |
| Approved transition mechanics match the reviewed design | Pass | — |

## Dead / Obsolete / Legacy Items Requiring Removal

| Item / Path | Type | Evidence | Why It Must Be Removed | Required Action |
| --- | --- | --- | --- | --- |
| `autobyteus-web/stores/__tests__/runHistoryStore.spec.ts` mock members `hydrateTeamMemberActivitiesFromProjection`, `hydrateFromProjection` | UnusedTest (dead mocks) | No module has them (FU-004's grep); this ticket edits the spec | DESIGN rule 11; P7 in a file the ticket edits | Remove them; check its cases still say what they test (CR-688-02) |

## Docs-Impact Verdict

- Docs impact: `Yes`. Updated by the implementation:
  - web: `agent_execution_architecture.md` ("Event Monitor Window And Earlier History"), `chat.md`, `agent_teams.md`, `agent_management.md`;
  - server: `run_history.md` "History Read", `codex_integration.md`;
  - the summary keys contract comment.
- CR-688-01's fix may need one sentence in "Event Monitor Window And Earlier History" on what the view does when its cursor expires.

## Additional Material Premise Validation

None new. ARCH-REV-003's premises stand; N-2's collaboration adapter move is implemented and gated (IMP-10).

## Review Scorecard (Mandatory)

- Overall score: 9.3 / 10 (simple average; not the decision rule)

| Priority | Category | Score | Why This Score | What Is Weak / Holding It Down | What Should Improve |
| --- | --- | --- | --- | --- | --- |
| 1 | Data-Flow Spine Inventory and Clarity | 9.6 | One fold, one converter, one mapper; spines S-1…S-5 exactly | — | — |
| 2 | Ownership Clarity and Boundary Encapsulation | 9.6 | The ownership map is realized fact by fact; second copies removed | — | — |
| 3 | API / Interface / Query / Command Clarity | 9.4 | One history read; an explicit member identity; explicit refusals | — | — |
| 4 | Separation of Concerns and File Placement | 9.3 | — | `agent-run.ts` at 498 | — |
| 5 | Shared-Structure / Data-Model Tightness and Reusable Owned Structures | 9.4 | — | — | — |
| 6 | Naming Quality and Local Readability | 9.2 | — | CR-688-04 | Correct the comment |
| 7 | API/E2E Readiness | 9.2 | The order and writer gates, A-1 full equality, a rendered check on phone and desktop | 93 + 43 e2e files to rewrite (DEC-014); CR-688-03 | — |
| 8 | Runtime Correctness And Behavioral Fidelity | 9.0 | C-3 order, C-6 access and refusal, C-8 monotone, the whole-turn window and pages verified | CR-688-01: a silent dead end after a cursor expires | Implement C-4's new snapshot |
| 9 | No Backward-Compatibility / No Legacy Retention | 9.6 | — | — | — |
| 10 | Cleanup Completeness | 9.0 | A very large removal, done completely | CR-688-02 | Remove the dead mocks |

## Findings

### CR-688-01 — An expired history cursor ends earlier history silently; C-4's "the view takes a new snapshot" is not implemented (`Local Fix`)

- **Where:**
  - `services/agentStreaming/earlierHistory.ts` (`loadEarlier`): `HISTORY_PAGE_EXPIRED` drops the cursor and sets `expired`.
  - `AgentConversationFeed.vue` renders nothing for `expired`.
  - The handoff's decision 2: "the web does not force a reconnect".
- **Trigger:**
  - The cursor binds the trace's device, inode and manifest generation (`local-memory-run-view-projection-provider.ts:32`).
  - A runtime switch (a person's, or autobyteus-646's automatic switch on a usage limit) or a compaction changes them while the view is open.
  - The next scroll to the top then gets `HISTORY_PAGE_EXPIRED`, although after a switch the earlier history is still readable (the switch segments are read).
- **Consequence:** earlier history can't be loaded, and the person isn't told, until the view is reopened or happens to reconnect. That breaks SC-5 (UC-5) after a switch, which is a normal event.
- **Required action:** implement C-4: on `HISTORY_PAGE_EXPIRED` the view takes a new snapshot, so it gets its window and a fresh cursor. For example, the view's agent stream asks for a resync, or reconnects, giving an in-band snapshot. Add a spec, and one doc sentence.
  - If you think another behavior is better (keeping the shown rows and saying that earlier history needs a reopen), that is a design change: take it to the Solution Designer rather than deciding it inside the design.

### CR-688-02 — FU-004's dead mock members are in a spec this ticket edits (`Local Fix`)

- **Where:** `autobyteus-web/stores/__tests__/runHistoryStore.spec.ts` mocks `hydrateTeamMemberActivitiesFromProjection` and `hydrateFromProjection`, which no module has.
- **Why this ticket:** step 4 edits this spec. The fix is small (question 3), and DESIGN rule 11 / P7 apply.
- **Required action:** remove them, check the cases still say what they test, and drop FU-004.

### CR-688-03 — FU-003's live e2e belongs on the DEC-014 rewrite list (`Local Fix`)

- **Where:** `autobyteus-server-ts/tests/e2e/runtime/agy-delegated-background-task.e2e.test.ts` reads a delegated copy's frames on `/ws/agent-team`, which C-6 removed (on top of `TASK_EXECUTION_STARTED`, gone since autobyteus-461).
- **Why this ticket:** it asserts the Team stream contract this ticket changes (question 2). DEC-014 already assigns the e2e files that follow this ticket's contract changes to API/E2E within this ticket.
- **Required action:** add it to `evidence/IMP-18-e2e-suites-for-api-e2e.txt` with its reason (a live AGY gate; read the copy's frames from its own stream), and drop FU-003.

### CR-688-04 — The trim's comment states a rule the code does not check (`Local Fix`, minor)

- **Where:** `services/eventMonitor/recentEventMonitorMutationCoordinator.ts`: "At its latest edge with no earlier page, the view keeps its window…". The condition is only `!context.state.earlierPagesLoaded`, so the view also trims while scrolled up inside its window, as the base's live trim did.
- **Required action:** make the comment say what the code does (it trims whenever no earlier page is loaded).

## Follow-ups

- Follow-ups this review added: None.
- FU-003 and FU-004 move into this ticket (CR-688-03, CR-688-02).
- FU-001 and FU-002 stay follow-ups:
  - FU-001: a test layer broken by autobyteus-461 that this ticket doesn't use.
  - FU-002: a dead `autobyteus-ts` entry point outside B's scope.

## Classification

- `Local Fix` (CR-688-01…CR-688-04), owned by implementation. CR-688-01 goes to the Solution Designer only if the implementer proposes a behavior other than C-4's.

## Recommended Recipient

- `/implementation_engineer`

## Residual Risks

- **DEC-014:** 93 server e2e suites and 43 web probes still use the removed queries. API/E2E rewrites them within this ticket, and the ticket can't pass before.
- **Peer runs:** no earlier pages (as before); a peer member's history is the relay's window only.
- **A huge newest turn:** a large first screen (DEC-004, phase 2). Very long scrolls keep all pages until the arrow (DEC-006, phase 2 memory cap).
- **A forwarded input whose turn never starts:** its preface notice is not shown (interrupted execution).
- **`agent-run.ts`:** at 498 lines.

## Round 2 — Recheck of the Local Fixes (IR-006, `6819358de4`)

| Finding | Status | Verification |
| --- | --- | --- |
| CR-688-01 | Resolved | On `HISTORY_PAGE_EXPIRED`, `useEarlierHistory` drops the dead cursor and calls `renewViewSnapshot(context)`. That finds the open stream folding into the view, a standalone run's or the shown member's, by comparing raw contexts. A connected stream resynchronizes (drop and reopen, as the page-hidden resync does); a reconnecting one gets its snapshot from that reconnection. The state is `renewing`, shown with the loading dots and `aria-busy`. `applyAgentStreamSnapshot` assigns a new conversation (the window and a fresh cursor), which the state's watch reads to return to `idle`. A view with no open stream stays as it is. The doc sentence is in `agent_execution_architecture.md`. Specs: renewal and no-stream cases (`earlierHistory.spec.ts`), drop-and-reopen with the snapshot replacing the view (`agentRunStreamReconnection.spec.ts`), the dots while renewing (`AgentConversationFeed.spec.ts`) |
| CR-688-02 | Resolved | The dead mocks are removed from `runHistoryStore.spec.ts`; no case asserted them; FU-004 is dropped |
| CR-688-03 | Resolved | `runtime/agy-delegated-background-task.e2e.test.ts` is on `evidence/IMP-18-e2e-suites-for-api-e2e.txt` with its reason and the way to fix it; FU-003 is dropped |
| CR-688-04 | Resolved | The comment states the rule: the view trims while no earlier page is loaded, wherever it is scrolled |

**Reviewer's run:**
- `earlierHistory.spec.ts`, `agentRunStreamReconnection.spec.ts`, `AgentConversationFeed.spec.ts` and `runHistoryStore.spec.ts`: 4 files, 106 tests passed, at a load of about 6.
- The implementer's evidence (IMP-21): the web typecheck passes; 243 files and 2,343 tests pass; the harness passes 44/44.

**Scorecard after round 2:** Runtime Correctness 9.0 → 9.4; Cleanup Completeness 9.0 → 9.4; Naming 9.2 → 9.4; API/E2E Readiness 9.2 → 9.3. Overall 9.5; every category is now ≥ 9.2.

## Round 3 — Failure-Origin Review of API/E2E Part B Round 1 (API-REV-002, `6819358de4`)

- Trigger: `/api_e2e_engineer`, API-REV-002 Fail, findings F-API-2…F-API-5 ([api-e2e-revision-record.md](api-e2e-revision-record.md); `evidence/API-B/F-API-*.txt`). Code tested: `6819358de4`. Context: SR-019 (DEC-016, DEC-017).
- Method: each finding's evidence checked against the code path and the design rule it names; candidate-finding gate applied (reachable product scenario, mechanism in code).

| Finding | Origin | Classification | Owner |
| --- | --- | --- | --- |
| F-API-2 | Implementation | `Local Fix` | `/implementation_engineer` |
| F-API-3 | Implementation | `Local Fix` | `/implementation_engineer` |
| F-API-4 | Implementation | `Local Fix` | `/implementation_engineer` |
| F-API-5 | Design (C-6 table) | `Design Impact` | `/solution_designer` |

### F-API-2 — A runtime switch marker is missing from an active run's view (`Local Fix`)

- **Mechanism (confirmed):**
  - `activeRunSnapshot` (`agent-stream-snapshot.ts`) keeps a stored row only when `sequence.keepsStored(base)` holds for its turn: the turn predates the sequence or was confirmed at the base.
  - Every marker is recorded with the synthetic turn id `runtime_switch` (`runtime-switch-recorder.ts:7`, `MARKER_TURN_ID`), which is never a live turn, so the keep rule drops it.
  - Its live echo is suppressed (CR-461-116), so a connected view never shows it until the run stops or is reopened. This applies to standalone runs, members and peers (RS-01, MS-01, PRS-01/02).
- **Same cause, also in this ticket's code:**
  - Every marker shares one turn id. So the server's whole-turn window (`readHistoryByTurns` units by `turnGroupId`, first appearance) and the web's `trimToHistoryWindow` make all markers one unit, placed at the first marker.
  - The page anchor (`firstShownTurnId`, C-4 `beforeTurnId`) can name `runtime_switch`, which anchors the page at the first marker.
- **Rule it breaks:**
  - C-1: `frames` holds the window's stored turns, then the unconfirmed live turns. A marker belongs to no live turn, so it is always a stored row.
  - C-5 / C-4: a row without a real turn is its own unit and is named by the next turn.
  - The design already covers the case, so no design change is needed.
- **Fix expected:**
  - Treat a marker's `runtime_switch` turn as no turn (its own unit) in the server's window, the active snapshot's keep rule, the web trim and the page anchor.
  - The active snapshot holds each marker once, in its stored place, and no live echo.
  - Add a spec for each: two switches give two units in order; an active snapshot after a switch holds the marker; the anchor skips a marker.

### F-API-3 — A Team member's stream opened before its start never goes live (`Local Fix`)

- **Mechanism (confirmed):**
  - `followAgentRun` (`agent-run-follower.ts`) looks the run up only in the standalone root directory (`sources.roots.getActive`, `onRegistrationChanged(createAgentRootExecutionIdentity(agentRunId))`).
  - A Team member has no standalone root, so a stored-mode member session never learns that the member started.
  - The session already has the member's root (`root_kind`, `root_run_id`, C-6), but the follower does not use it.
  - The control case confirms this: a stream opened while the member is active binds and carries every frame. The Org case passes.
- **Rule it breaks:** design walk UC-3 (member of a stopped Team): "the member's stream follows its run becoming active (`followAgentRun`, as for a standalone run) and gets an in-band snapshot."
- **Fix expected:**
  - Follow a member's readiness through its root (the Team's, and the Org's by the same path) and its ending.
  - Add a server spec plus the CF-005 / PNI-02 cases: a stream opened before the first start binds when the member starts.

### F-API-4 — A stored failed tool call loses its result (`Local Fix`)

- **Mechanism (confirmed):** `history-run-events.ts:73` builds `TOOL_EXECUTION_FAILED` as `{ ...base, error }`. The succeeded branch on line 72 carries `result: item.toolResult`. The stored item's result (with `provider_state`) is dropped.
- **Arguments are not lost:** they come on the history `TOOL_EXECUTION_STARTED` (line 70). The frame comparison should accept them there, or the failed frame should carry them too if the live frame's schema requires it on that frame.
- **Rule it breaks:**
  - C-2 / V-1: a history frame has the live type and schema, with "status, result or error, logs".
  - Before B, the projection gave the failed call's result (preserved behavior).
- **Fix expected:**
  - Carry the stored result (and `provider_state` where stored) on the failed frame. Check the denied and interrupted branches the same way.
  - Add a converter spec for a failed call with a result.

### F-API-5 — A member's failed-start error card reaches no view (`Design Impact`)

- **The evidence's premise is incorrect:**
  - "Agent and Team roots pass" was never tested: the broken writer exists only for the Org root (`delegated-team-lazy-member-activation.e2e.test.ts:459`, `brokenWriter = kind === "org"`).
  - So the gap is not specific to Org. It applies to every root kind.
- **Mechanism (confirmed):**
  - A failed member start publishes its card only through the root's callbacks: `configured-agent-execution-handle.ts:371-379` (`readiness_failure`) → `collaboration-agent-presentation-event-adapter.ts:85` (`ERROR`, AGENT source).
  - The Team view drops it by C-6 (`isTeamRunViewEvent`; `projectTeamAgentEventMessage` throws for it). The Org view does the same.
  - The member's own stream reads only its `AgentRun`'s events (`followAgentRun`). A member that never started has no `AgentRun`, so its stream never gets the card. The card is not stored, so a reopen does not show it either.
  - The handoff's "the Team stream keeps ERROR" does not match the code or C-6.
- **Why this is design-owned:**
  - The C-6 table lists `ERROR` (member) as read only for "the run list's time" (→ C-8).
  - It misses the one member `ERROR` that is not an `AgentRun` event: the readiness-failure card, the member's conversation card from SR-075 F-41 (rule 2) and "one error card per failed start".
  - Today's behavior shows it, so B removes a shown behavior with no decision. The design must name the card's source and whether a reopen shows it.
- **Options for the Solution Designer:**
  - (a) The member's own stream also carries the root-published conversation events of its member while no `AgentRun` is bound (live only, as before). This can use the same root-following path F-API-3's fix adds.
  - (b) Record the card in the member's history, so the snapshot and the reopen show it.
  - (c) Show the failure only as the error status. This needs the user's decision, because it changes shown behavior.
- **After the decision:** API/E2E moves the assertion from the copy's Team stream to the source decided, for every root kind.

### Not a finding

- DEC-016 (member open failure) and DEC-017 (live evidence per family) are in SR-019. Neither changes the four classifications.

## Round 4 — Recheck of CRR-003 and DEC-018 (IR-007, `dcd3419f89`)

- Trigger: `/implementation_engineer`, IR-007 (handoff § "Local Fixes for CRR-003, and DEC-018"; `evidence/IMP-22-crr-003-local-fixes.log`).
- Basis: SR-020 (DEC-018), ARCH-REV-004 (N-3, N-4).
- Scope: `Targeted Delta Review` of `dcd3419f89` (24 files, +533/−27), with the code paths each fix touches.

| Finding | Status | Verification |
| --- | --- | --- |
| F-API-2 | Resolved | `buildHistoricalReplayEvents` gives a marker (`sourceEvent: "runtime_switch"`) the turnless group `ungrouped:<eventId>`. `turnIdOfReplayTurnGroup` returns null for it, and `keepsStored` keeps a null turn, so an active snapshot holds the marker in its stored place. The server window makes each marker its own unit, and the history frame has no `turn_id`. On the web, a notice segment keeps its own frame's turn (`SystemTaskNotificationSegment.turnId`), and `historyWindow.ts` counts a notice by that turn. So a marker is its own unit and never a page anchor, even when the next turn's output joins its block. Live notices name their turn where they have one (`inputRowEvents`, `publishRunNotice`, Claude, ACP; the native pipeline's own notice is suppressed for every platform producer), so the web and server units agree. Specs: `runtime-switch-marker-units.test.ts` (3, which fail without the fix) and `earlierHistory.spec.ts`. |
| F-API-3 | Resolved | `followTeamMember` follows the Team root's registration and that root's events for this member. On each event it binds the member's published `AgentRun` (`AgentRunManager`, where `commitPublication` registers member runs too), once per run. A rebind replaces the subscription (`bindSessionToRun`), and the root's end tells `ended`. An Org Team unit's member is followed through that Team (`memberHost`); any other member is followed as before. `followSessionRun` chooses which follow to use. Specs: `agent-run-follower.test.ts` and `agent-stream-member-stream.test.ts` ("a stream opened before the member's start binds"). |
| F-API-4 | Resolved | Failed, denied and interrupted frames carry `arguments`, the stored `result` and a string `provider_state` (C-2, V-1). Spec: `raw-trace-to-historical-replay-events.test.ts`. |
| F-API-5 / DEC-018 | Resolved | While no run is bound, the root's member `ERROR` reaches `relayFailedStart`. That function checks the session's egress and that no run is bound, then sends `memberStartFailureMessage`, unnumbered (N-3). A bound run is the only source. The card comes only from the Team-hosted activation handle (`ConfiguredAgentExecutionFactory` is used by flat Teams and applications), so every delegator root kind is covered. N-4 specs: fail then retry, a restored Team that then fails, bound-only, and another member's card. |

**Size:** `agent-stream-handler.ts` has 484 non-empty lines (530 in total); `agent-run-follower.ts` has 143.

**Reviewer's run (load about 21-33, `--maxWorkers=2`, `env -i`):**
- Server: the five changed spec files, 35 tests pass.
- Web: `earlierHistory`, `AgentStreamingService` and `systemTaskNotificationHandler`, 57 tests pass.
- The implementer's IMP-22: both typechecks pass (server baseline 932 → 929); server 890 units and 188 integration tests pass; web 4,613 tests pass; harness 44/44.

**Notes (not findings):**
- A bound member run that ends while its Team stays registered stays as the session's bound run until the next run binds. In that window, a later failed start's card would not be relayed. No production path stops one member alone today (`releaseRuntimeForUserStop` has no caller), so this is not reachable now.
- A member of a released Org run is still followed as a run of its own (the implementer's stated limitation; it has no Team unit to follow).

**Scorecard after round 4:** Runtime Correctness is back to 9.4. Overall 9.5; every category ≥ 9.2.

## Round 5 — Failure-Origin Review of API/E2E Part B Round 2, interim (API-REV-003, `dc76ec37c6`)

- Trigger: `/api_e2e_engineer`, API-REV-003 (interim), findings F-API-6 and F-API-7 (`evidence/API-B2/F-API-6…`, `F-API-7…`).
- The F-API-2…5 reruns pass. API/E2E continues its other runs in parallel.

| Finding | Origin | Classification | Owner |
| --- | --- | --- | --- |
| F-API-6 | Implementation (DEC-016 not implemented) | `Local Fix` | `/implementation_engineer` |
| F-API-7 | Implementation (design line 287 not met) | `Local Fix` | `/implementation_engineer` |

### F-API-6 — A member's open commits before its first snapshot; a refused open shows no error (`Local Fix`)

- **Mechanism (confirmed):**
  - `inspectMountedTeamMember` (`services/runOpen/teamMemberInspectionCoordinator.ts:43-53`) focuses the member, calls `showTeamMember`, then commits.
  - `showMemberStream` (`memberAgentStreams.ts`) opens the stream and returns `void`. No first-snapshot or refusal outcome reaches the selection.
  - At the base (`fd23fe4326`), the same function awaited the member's read before it focused ("A member is loaded before it is focused"), and a failure rejected the selection.
- **Rule it breaks:** DEC-016 (SR-019, `requirements-doc.md:156`):
  - The open succeeds at the first snapshot of the member's own stream.
  - A failure before that point (a refusal such as `AGENT_NOT_FOUND`/4004, an unavailable stream, a snapshot that cannot be applied) fails the selection as before: an error with Retry, and the earlier focus kept.
  - After the first snapshot, a lost connection is the stream's reconnection, which already passes (SIBLING-004).
  - The base behavior is preserved, so this is the ticket's own regression.
- **Fix expected:**
  - `showMemberStream` reports the open's outcome: it settles on the first applied snapshot, or fails on a refusal, a close or an apply failure before it. A superseded open is dropped.
  - The member open awaits that outcome before it focuses and commits, shows a loading state (`aria-busy`) meanwhile, and rejects with Retry on failure.
  - The earlier shown run and its stream stay until the commit.
  - The same applies to every caller that opens a member: `teamRunOpenCoordinator.ts`, `agentOrgContextsStore.ts`, `delegatedRunsStore.ts` and `teamMemberStreams.ts`.
  - Specs: refusal, a held snapshot, superseded, and a reconnect after success.
- **Design text:** DEC-016 is in the requirements only. The design spec's "A member's open (AR-005)" does not name the success point. This does not block the fix: the decision is exact, and it restores the base's flow. The Solution Designer is told so the design spec can be updated.

### F-API-7 — A member's file changes are read as a standalone run's (`Local Fix`)

- **Mechanism (confirmed):**
  - `applyAgentStreamSnapshot` (`agentStreamSnapshotApplication.ts:48`) always calls `fetchRunFileChanges({ kind: 'run', runId })`, members included.
  - The node answers `getRunFileChanges` with nothing for any non-standalone run (`run-file-changes.ts:41`).
  - The member-kind reads (`teamMember`, `orgMember`) lost their only caller when `memberLoader.ts` was removed (`4deb95fa7e`).
  - So a member's stored file changes are never shown. Live `FILE_CHANGE` frames still upsert.
- **Rule it breaks:** design spec line 287, which says the member view reads its file changes "with the existing file-change read for its kind (`fetchRunFileChanges`, `teamMember` or `orgMember`)". It is also preserved behavior (LRL-001/002 counted one member-kind read per open at the base).
- **Fix expected:**
  - The snapshot application reads with the view's subject: `teamMember`/`orgMember` from the stream's `memberRoot`, `peerRun` gives none, and a standalone run reads `run`.
  - Specs: one read of the member's kind per applied member snapshot, and none of `run` kind for a member.

## Round 6 — Recheck of CRR-005 (IR-008, `c9572600a4`)

- Trigger: `/implementation_engineer`, IR-008 (handoff § "Local Fixes for CRR-005"; `evidence/IMP-23-crr-005-local-fixes.log`).
- Scope: `Targeted Delta Review` of `c9572600a4` (36 files, +549/−111; web only).

| Finding | Status | Verification |
| --- | --- | --- |
| F-API-6 | Resolved | See "How F-API-6 is resolved" below. Specs: `memberAgentStreams.spec.ts` (6) and `teamMemberInspectionCoordinator.spec.ts` (4). |
| F-API-7 | Resolved | The stream's `readSubject` decides the snapshot's file-change read. A member reads `teamMember` or `agentOrgMember` (Team from `showTeamMember`, Org from `memberSubject`). A peer's run reads none (`peerRunStreams`). A standalone run reads `run`. Spec: "each applied snapshot reads them by the member's kind, never as a run". |

**How F-API-6 is resolved:**
- `showMemberStream(subject, context, { commit })` opens the member's stream beside the shown one.
- At the stream's first applied snapshot (the new `snapshot` connection event), the caller's `commit` (its focus) runs. Only then does the member replace the shown entry, and the old stream closes.
- These fail the open with `MemberOpenFailedError`, and the shown member stays:
  - `lost` before that point (a refusal is non-retryable);
  - `snapshot_failed` (a parse or apply failure, which would otherwise have hung).
- An open of another member ends a waiting one as superseded. An open of the same member joins it.
- After the first snapshot, `lost` is only the reconnection's: the reconnection listener now ignores every event except `lost`.
- The callers:
  - `inspectMountedTeamMember` focuses and commits inside `commit`, checks its intent there, and maps a superseded open to `superseded`. The row's attempt stays loading until then (`aria-busy`). A failure rejects with Retry and keeps the earlier focus.
  - `reopenTeamRunAfterStreamLoss` and `keepFocusAcrossRecovery` move the focus at the first snapshot.
  - `delegatedRunsStore.loadMember` awaits the open, also after a Team open.
  - `agentOrgContextsStore.select` commits at the first snapshot and answers committed, failed or superseded. `useWorkspaceHistorySubjectActions` fails its command on `failed`.
  - A rebuilt view's own focus only reports a failure, because it is not a new selection.

**Size:** changed source files are all under 500 non-empty lines: `agentOrgContextsStore.ts` 481 (+16), `AgentStreamingService.ts` 435 (+32), `memberAgentStreams.ts` 120.

**Reviewer's run (load about 52-70, so only the new specs, `--maxWorkers=1`, `env -i`):** `memberAgentStreams.spec.ts` and `teamMemberInspectionCoordinator.spec.ts`, 10 tests pass.

**Results reused (not rerun):** IMP-23 on this commit:
- the web typecheck passes, with the test-file baseline unchanged;
- 760/762 web spec files pass; the two others pass once they get the shared member-stream mock, because they are not about the stream;
- the harness passes 44/44.

The server is unchanged since IMP-22.

**Notes (not findings):**
- An Org agent selection waits without a busy state and reports a failure on the Org's row. That is the implementer's stated limitation. The base committed the Org selection at once and loaded afterwards, so this is no regression of a shown loading state.
- After a failed open on a rebuilt view, the previous entry's stream keeps folding into the old context until the next open.

**Scorecard after round 6:** Runtime Correctness is back to 9.4. Overall 9.5; every category ≥ 9.2.

## Round 7 — Failure-Origin Review of API/E2E Part B Round 3 (API-REV-004, `c9572600a4`)

- Trigger: `/api_e2e_engineer`, API-REV-004. The round is finished, and nothing of API/E2E's is running. It validated in its own worktree `conversation-order-688-api-e2e`.
- Findings: F-API-8 and F-API-9 (`evidence/API-B3/` on `codex/conversation-order-688-api-e2e`).
- F-API-6 and F-API-7 are verified fixed.

| Finding | Origin | Classification | Owner |
| --- | --- | --- | --- |
| F-API-8 | Implementation (C-6 left a base rule that is no longer true) | `Local Fix` | `/implementation_engineer` |
| F-API-9 | Implementation (member streams outside the session-end close and the credential-refusal rule) | `Local Fix` | `/implementation_engineer` |

### F-API-8 — An Org agent's view loses its conversation at each Org rebuild (`Local Fix`)

- **Mechanism (confirmed in code):**
  - Every Org stream snapshot publishes a rebuilt candidate. A lazily started member, or an edited and restored Org, is enough to trigger one.
  - `publish` calls `candidate.adoptLocalContexts(previous)` (`agentOrgExecutionContext.ts:152-168`). That keeps each old `AgentContext` object but sets `old.state = entry.context.state`, the candidate's fresh state.
  - After C-6 the Org snapshot carries no member conversation, so that state's conversation is empty.
  - `showMember` then finds the same context object (`showMemberStream`'s same-member branch). It only asks an already connected stream to connect, so no new snapshot comes.
  - The member stream folds its next live frames into the empty state. LRL-002 then shows only the second turn. In DCR-002 the conversation is empty, and the send waits on state that was replaced.
- **Why only the Org:** a Team rebuild opens the focused member on the rebuilt context (`showFocusedTeamMember`), and that open's snapshot refills the view. The Org keeps the context object and swaps its state, so the reopen is skipped.
- **Origin:** the adoption was correct while the Org snapshot carried member frames. C-6 made the member's conversation its own stream's (design C-6, the fold), so replacing it from the Org's view is now wrong.
- **Fix expected:**
  - An Org rebuild must not replace stream-owned state: conversation, input projection, history cursor and pages, and pending sends.
  - It adopts only what the Org view owns, such as config and the status from the Org's `AGENT_STATUS`.
  - The alternative, a new snapshot for each member stream on every rebuild, does extra work and is weaker on ownership.
  - Specs: an Org rebuild during a member's live turn keeps the earlier turn, and an edited, restored Org keeps the shown agent's conversation and its send.

### F-API-9 — A Team member's own stream keeps reopening after the node refuses the credential (`Local Fix`)

- **Mechanism, confirmed part:**
  - The phone's session end (`closeAllLiveStreams`) closes Team streams with `disconnectAllTeamStreams` → `disconnectTeamStream`. Neither releases the Team's member stream (`releaseTeamMemberStream` is called only from `agentTeamContextsStore` on a context's removal).
  - Delegated Team member rows are not released either.
  - Org agents are released (`releaseAll` → `releaseContext` → `releaseMemberStream`).
  - So Team member streams survive the session end. This breaks autobyteus-435 REQ-010 (b), and C-6 made these streams new.
- **Mechanism, the loop:**
  - A 4401 close is not retryable (`WebSocketClient`), so the stream's own scheduler stops (`startOver` → `idle`).
  - But `showMemberStream`'s same-member branch calls `requestConnect()`, which reconnects an `idle` stream whenever any caller shows that member again: `delegatedRunsStore.ensureOpen` → `loadMember` for a loaded Team, `showFocusedTeamMember`, or the recovery paths.
  - The two members reopening in lockstep about once a second fits a caller that re-ensures the open rows. The implementer should pin the exact caller with a spec.
- **Rule it breaks:** `isCredentialRefusalClose` ("no stream owner reconnects after such a close"), and REQ-010 (b) (every live stream closes with the session).
- **Fix expected:**
  - The session end releases every member stream (Team, and delegated Team member rows).
  - A member stream closed by a credential refusal stays closed: a same-member show neither reconnects it nor reopens it until the page has a credential again.
  - Spec: a revoked session's page makes no member-stream open after `closeAllLiveStreams`, nor after a 4401 close, while its rows are shown again.

## Round 8 — Recheck of CRR-007 (IR-009, `605a13ff9d`)

- Trigger: `/implementation_engineer`, IR-009 (handoff § "Local Fixes for CRR-007"; `evidence/IMP-24-crr-007-local-fixes.log`).
- The fix sits on API/E2E's nine test commits, cherry-picked in order (`b7a81a256e..610b6647ea`).
- Scope: `Targeted Delta Review` of `605a13ff9d` (web only, 18 files, +220/−16).

| Finding | Status | Verification |
| --- | --- | --- |
| F-API-8 | Resolved | `adoptLocalContexts` keeps a retained agent's context and state (conversation, input projection, history cursor and pages, a pending send's row). It takes only what the Org view owns: config, `currentStatus`, `backgroundTasksRunning` and `recoverableBlock`. The member's conversation now has one owner, its own stream (C-6). The same-member show after a rebuild keeps folding into a view that still holds its turns. Spec: `agentOrgContextHydration.spec.ts` (fails without the fix). The two specs that asserted the old replacement are updated. |
| F-API-9 | Resolved | The transport reports `credentialRefused` (`isCredentialRefusalClose`) on `lost`. `AgentRunStreamReconnection` then ignores every later `requestConnect`, so no re-show path reopens a refused stream, whatever the caller. `closeAllLiveStreams` → `releaseAllMemberStreams()` closes every member stream (Team, Org, delegated Teams' members), drops a waiting open and blocks new opens until `resumeMemberStreams()` at a new pairing (`MobileRemoteAccessShell.onPaired`). Specs: `memberAgentStreams.spec.ts` (a 4401 stays at one open through re-shows and 60 s; none in the 120 s after the session ends, nor on a re-show until pairing) and `closeAllLiveStreams.spec.ts`. |

**Scope check on the refusal guard:** `AgentRunStreamReconnection` also serves standalone runs, so the guard applies to them too. That matches the existing contract ("no stream owner reconnects after such a close"). Only the phone carries a credential (`getActiveRemoteAccessCredential` reads `mobileNodeSessionStore`), and the phone's session end disposes the standalone streams (`disconnectAllAgentStreams`), so a new pairing creates new ones. The guard changes no reachable flow outside the refusal.

**Not pinned:** the caller that re-showed the members about once a second. Both ways back in are now closed whatever the caller: the unreleased stream and a same-member `requestConnect`. MSP-32 is the system check.

**Size:** `agentOrgExecutionContext.ts`, `AgentStreamingService.ts` and `memberAgentStreams.ts` are each under 500 non-empty lines.

**Reviewer's run (load about 55, `--maxWorkers=1`, `env -i`):** the five changed spec files pass (46 tests).

**Results reused:** IMP-24 (web typecheck; 335/337 files in the reached areas, plus the two updated files pass; harness 44/44). The server is unchanged since IMP-22.

**Scorecard after round 8:** Runtime Correctness is back to 9.4. Overall 9.5; every category ≥ 9.2.

## Round 9 — Complete review of Part B after the merge of origin/personal (IR-010, `1cd9e9122d`)

- Trigger: `/implementation_engineer`, IR-010 (the delivery engineer's Local Fix). It merges `origin/personal` `9a77fba5bc` into the ticket; the merge commit is `f0011483bd` (parents `0a8228a463`, `9a77fba5bc`), and `1cd9e9122d` adds the MSP-685-1 rewrite and the IR-010 documents.
- Scope: `Full Review`, at the user's direction ("the next review should be complete review").
  - It covers all of Part B against its base (`fd23fe4326`): 218 source files, +2,764/−6,559, including the fixes of IR-006…IR-009.
  - Every contract row, decision and walk of the design is traced to its code; for each removed flow, the behavior it gave users is checked.
  - It also checks the merge as an exact union. It is reviewed at HEAD `253a433861` (docs only after `1cd9e9122d`), in the reviewer's own detached worktree.
- **Process note (the reviewer's error):** my CRR-010 commit (`f0011483bd`) was made with `git add <my two files>; git commit` while the implementer's merge was staged in the shared worktree, so it committed the merge. The tree is the implementer's intended resolution (gitleaks clean), and it is not rewritten. From now on I commit only with `git commit -- <paths>` and check for a merge in progress first.

### The merge (four groups, union check)

- **Union check** (mb `fd23fe4326`, ticket `0a8228a463`, base `9a77fba5bc`, merge `f0011483bd`):
  - Each side's `+/-` lines per file are compared with what the merge shows against the other side. The ticket changed 761 files and the base 2,295; 82 files changed on both sides.
  - 69 of the 82 merge as an exact union. The 13 that differ are the hand-resolved files.
- **The 13 resolved files** take Part B's deletions: the event-monitor page projection, its GraphQL type and its web browse presentation. The base's changes there are 685 D1 and D2, and both are carried into Part B's design:
  - **D1 (notices on earlier pages):** a stored notice is a `SYSTEM_TASK_NOTIFICATION` history frame (`history-run-events.ts:86-88`), shown by the same notice row and sender rule on every page. The doc sentence is in `agent_execution_architecture.md`.
  - **D2 (who wrote a person message in a peer's run):** the frame's `sender_peer_node` becomes `peerOwnerNode` (`userMessageProjection.ts:16-18, 48`). `UserMessage` reads it with `peerRunNode`, which every feed passes (`AgentConversationFeed`, `EventMonitorLatestRow`, `AgentEventMonitor`).
  - The GraphQL codegen equals its regeneration.
- **Size:** the ticket's change is the same against the new base (+2,764/−6,618; the 59 extra deletions are the base's D1 additions inside removed files).
- **IMP-25** covers the four groups (whole-tree checks; hand-resolved files' tests; Part B's tests on foundations the base changed; the base's incoming tests). FU-005, which fails on the base too, is recorded as urgent. The merge is sound.

### Design traced to code (complete)

| Design statement | Code | Result |
| --- | --- | --- |
| Removal plan (21 items) | All removed files are gone. Remaining references are docs, mocks or old logs (below). | Met, except CR-688-07 and CR-688-08 |
| C-1 snapshot shape; `stored`/`turn_frames` removed | `agent-stream-snapshot.ts:20-64` | Met |
| C-2 / V-1 `historyFrames` = replay → run events → the live mapper; preface rule; V-3 one envelope reader; V-4 denial | `history-run-events.ts`; `raw-trace-to-historical-replay-events.ts:91-94, 157, 208`; `agent-run-input-row-payloads.ts` (`parseTeammateMessage`) | Met |
| C-3 row step; no delivery run event from the router or the standalone root; `recorded_content` not sent; the `post-as-notice` observer retired; the `TEAM_COMMUNICATION_MESSAGE` run event removed | `agent-run-input-rows.ts:47`; the mapper at `:158-160`; `post-as-notice.ts` keeps only the tag | Met |
| C-3 readers: "the pending tray (it drops the entry with that `message_id`)" | No tray. Pending input is a conversation row. | **Not met: CR-688-05** |
| C-4 `agentRunHistoryPage(agentRunId, root, before, beforeTurnId)` | `agent-run-history-page.ts:33` | Met |
| C-5 whole turns, turnless units, the same rule on the web | `history-window.ts`; `historyWindow.ts`; markers as turnless rows (F-API-2) | Met |
| C-6 member identity, refusals, root streams send only status and usage; DEC-018 | `agent-stream-handler.ts:194, 502`; `isTeamRunViewEvent`; `isAgentOrgViewEvent`; `teamExecutionViewState.ts:332-337`; `relayFailedStart` | Met |
| C-8 `last_activity_at`, the web `ACTIVITY` effect gone | `run-status-service.ts:139-191`; `agent-run-activity.ts`; `RunNavigationEffect` is `NONE`/`PRESENTATION` only | Met |
| The fold is pure; live-only effects via `applyLiveAgentFrame`; the snapshot's unconfirmed turns get no live effects | `agentStreamMessageProjector.ts:216-240`; the snapshot application calls `foldAgentFrames` | Met |
| Trim only at the latest edge with no earlier page; the arrow and an in-band snapshot drop pages | `earlierHistory.ts:52-61`; `agentStreamSnapshotApplication.ts:45-48`; `recentEventMonitorMutationCoordinator.ts:50-51` | Met |
| A member's open reads file changes by kind; DEC-016; `memberLoader.ts` removed | `memberAgentStreams.ts`; `agentStreamSnapshotApplication.ts` `readSubject` | Met |
| UC-3 a stopped Team's member follows its run | `followTeamMember`, `followSessionRun` | Met |
| Walk "Pending input: the tray after the rows … never placed by time"; ownership map "the pending tray, shown after the rows" (second copy removed: "pending rows placed among rows by time") | `upsertPendingUserMessage` → `applyPendingUserMessage` pushes into `conversation.messages`; `liesBeforeShownWindow` decides by node time; `handleUserMessageRow` "keeps its place" | **Not met: CR-688-05** |
| DEC-009 browser focus on `open_tab` "follows the shown agent only" | `applyLiveAgentFrame` (`:232`) focuses for every live stream, including background standalone and delegated runs whose streams stay open | **Not met for non-member runs: CR-688-09** |
| The Org view reads member frames the same way (C-6 table) | `dispatchPresentation` folds the Org's member `TOKEN_USAGE_UPDATED` into the member context, while the Team routes it to its meter only. The meter ignores a repeated event (`usage_event_id`) and keeps only the latest TPS, so nothing visible changes. | Note, not a finding |

### Findings (round 9)

#### CR-688-05 — A message queued while a turn runs splits that turn's output live, unlike the reload (`Local Fix`)

- **The design statement:** the ownership map ("Pending input → the pending tray, shown after the rows"; the second copy "pending rows placed among rows by time" removed), C-3's readers and the walk "Pending input: the tray after the rows … never placed by time". The implementation's own handoff deferred it: "the pending tray's move after the rows is in the design's ownership map but not in a step". No later step picked it up.
- **Mechanism:**
  - `upsertPendingUserMessage` pushes a queued entry into `conversation.messages`.
  - The running turn's next segment opens a new AI block after it, because `findOrCreateAIMessage` looks only at the last row.
  - The queued input's `USER_MESSAGE` then "keeps its place" (`handleUserMessageRow`). `liesBeforeShownWindow` also decides placement by node time.
- **Reproduced** with the real handlers and parser (reviewer's spec in a detached worktree, removed afterwards):
  - Live: `[A, "T1 part one", B, "T1 part two", "T2 answer"]`.
  - Reload: `[A, "T1 part one" + "T1 part two", B, "T2 answer"]`.
- **Why it matters:** typing while the agent works is ordinary use, and live ≠ reload is the defect this ticket exists to remove (REQ-A1's invariant, the preserved "correct order"). It is likely also on the base (not checked). The design places its removal in this change.
- **Fix expected:**
  - The pending entries (queued, held, forwarded) are the input state's, shown after the rows, as the design says. They are not rows of the conversation.
  - The input's `USER_MESSAGE` adds its row where the fold reaches it.
  - A snapshot without input state keeps the tray it had (`overlayPendingUserMessages` becomes a carry-over of the tray, or goes).
  - `liesBeforeShownWindow` goes.
  - The A-1 invariant gains the case: a message queued during a running turn, live equal to reload.

#### CR-688-06 — Production exports read only by tests (`Local Fix`, DESIGN rule 11)

- `shownMemberOf` (`memberAgentStreams.ts:147`) and `shownTeamMemberOf` (`teamMemberStreams.ts:36`) have no product caller. Only `memberAgentStreams.spec.ts`, the sibling-sidebar fixture page and the large-hub probe read them.
- **Fix expected:** remove them; the tests observe what the product shows (the folded view or the opened stream).

#### CR-688-07 — Dead mocks of a module this ticket removed (`Local Fix`, Principle 7)

- `ActivityFeed.spec.ts:32` and `AgentTeamEventMonitor.spec.ts:18` mock `~/services/runHydration/teamMemberProjectionHydrationService`, which Part B deleted.
- **Fix expected:** remove the mocks.

#### CR-688-08 — Docs name code this ticket removed (`Local Fix`)

- `autobyteus-web/docs/agent_execution_architecture.md`:
  - `:1909`: the agent run's attempt "reads the run's stored state (`runHydration/runStoredStateLoader.ts`)… then opens the socket". Under C-1 the attempt opens the socket and the snapshot is the catch-up.
  - `:2209`: names `runProjectionConversation`/`teamMemberToolStateReconciliation`.
- `autobyteus-web/docs/agent_artifacts.md:172` and `autobyteus-server-ts/docs/features/artifact_file_serving_design.md:105` name `TeamCommunicationMessageProcessor`, which C-3 removed.
- **Fix expected:** correct the four passages.

#### CR-688-09 — A background run's `open_tab` still moves browser focus (`Local Fix`, minor)

- **The decision:** DEC-009 says browser focus "follows the shown agent only".
- **The code:** `applyLiveAgentFrame` runs `handleBrowserToolExecutionSucceeded` for every live stream. Standalone and delegated runs keep their streams while not shown (`agentRunStore` disconnects only on close), so a background run's `open_tab` moves the panel. Members are fine, because only the shown member has a stream.
- **Fix expected:** focus only when the frame's view is the shown one. If DEC-009 was meant for members only, the Solution Designer narrows its text instead.

### Size, structure, legacy

- No changed source file is over 500 non-empty lines, and none grew by more than 220. Pressure remains on files at the limit: `runHistoryStore.ts` 498, `build-studio-server.ts` 498, `agent-run.ts` 498, `root-team-run.ts` 497.
- No compatibility path or version-named code was added.
- New exports used only in their own file are internal helpers, apart from CR-688-06.

### Reviewer's runs (load 76-80: reading first, one focused spec, `--maxWorkers=1`, `env -i`)

- The CR-688-05 reproduction spec fails as shown above.
- Reused, since no later change reached them: IMP-25 (the merge's four groups), IMP-22…24, and API/E2E rounds 3-4 with the AGY proof.

### Scorecard (complete, round 9)

- Overall: 9.2 / 10 (simple average; not the decision rule).

| Priority | Category | Score | Why | Weak | Improve |
| --- | --- | --- | --- | --- | --- |
| 1 | Data-Flow Spine Inventory and Clarity | 9.4 | S-1…S-5 realized; one fold, one converter, one mapper | S-5 still has the pending row in the rows | CR-688-05 |
| 2 | Ownership Clarity and Boundary Encapsulation | 9.1 | The ownership map is realized fact by fact | Pending input has two owners (the input state and the rows); a member's readiness is inferred from Team events | CR-688-05 |
| 3 | API / Interface / Query / Command Clarity | 9.4 | One history read; explicit member identity and refusals | — | — |
| 4 | Separation of Concerns and File Placement | 9.2 | — | Four files at 497-498 | Watch the next additions |
| 5 | Shared-Structure / Data-Model Tightness | 9.3 | — | Test-only exports (CR-688-06) | — |
| 6 | Naming Quality and Local Readability | 9.3 | — | — | — |
| 7 | API/E2E Readiness | 9.2 | Rounds 1-4 and the AGY proof pass | No case for a message queued during a running turn | Add it to A-1 |
| 8 | Runtime Correctness And Behavioral Fidelity | 8.8 | F-API-2…9 fixed and verified | CR-688-05: live ≠ reload for a queued message; CR-688-09 | Fix both |
| 9 | No Backward-Compatibility / No Legacy Retention | 9.5 | — | — | — |
| 10 | Cleanup Completeness | 9.0 | A very large removal | CR-688-07, CR-688-08 | Remove and correct |

## Round 10 — Recheck of CRR-011 (IR-011, `012a434a38`)

- Trigger: `/implementation_engineer`, IR-011 (handoff § "Local Fixes for CRR-011 (IR-011)"; `evidence/IMP-26-crr-011-local-fixes.log`, `IMP-26-MSP-685-3-queued.png`).
- Scope: `Targeted Delta Review` of `012a434a38` (web only, 74 files, +870/−463), with the paths the tray reaches: the fold, the snapshot, the input state, own sends, the run list's summaries, the status reset and every feed.

| Finding | Status | Verification |
| --- | --- | --- |
| CR-688-05 | Resolved | See "How CR-688-05 is resolved" below. |
| CR-688-06 | Resolved | `shownMemberOf` and `shownTeamMemberOf` are removed. The spec and the probes observe streams or the shown target. No reference remains. |
| CR-688-07 | Resolved | The dead mocks are removed. |
| CR-688-08 | Resolved | The four passages are corrected, and the tray is documented. No reference to the removed names remains in the docs. |
| CR-688-09 | Resolved | `applyLiveAgentFrame` focuses the browser only when the frame's context is `activeContextStore.activeAgentContext` (`isShownAgent`). A spec covers a run working unseen. |

**How CR-688-05 is resolved:**
- **One owner:** pending input is `AgentRunState.pendingMessages`, owned by `pendingTray.ts`. It is never a row of the conversation, which matches the ownership map.
- **The tray's entries:**
  - The input state replaces the tray's input-state entries (`applyInputStateToTray`); an input whose row is shown is not in the tray.
  - Own sends stay until the input state or their row shows them (`showOwnSend`, `withdrawOwnSend`).
  - A status reset or a Team reset clears the input-state entries (`clearInputStateEntries`).
- **The row:** `USER_MESSAGE` takes the input's entry out (`takePendingEntry`), keeps its mentions, and lands where the fold reaches it. The "keeps its place" rule and `liesBeforeShownWindow` (placement by time) are gone, as is `overlayPendingUserMessages`.
- **A snapshot** keeps the tray, replaces the input-state entries when it carries an input state, and drops own sends the node has not shown (`dropUnconfirmedOwnSends`, 540 D-3). Send settlement asks `isInputShown`, which checks the rows and the tray.
- **Rendering:** every feed renders the tray after the rows (`buildRecentEventMonitorPresentation(…, pending)` via `AgentEventMonitor`, used by the desktop, Team, Org and phone surfaces).
- **The run list's titles** read rows then the tray (`resolveRunTitleSummary`, `firstPersonText`).
- **Tests:** `pendingTray.spec.ts`, plus the A-1 harness's H-queued history: a queued input mid-turn, opened mid-turn and at its own turn's start, through E1…E5. It fails without the fix and passes with it.
- **Behavior change:** a queued entry that leaves the input state without a row (cancelled or failed) leaves the view, as on the reload. This is consistent with the ownership map.

**Size:** the changed source files are all under 500 non-empty lines; the largest is `agentOrgContextsStore.ts` at 479.

**Reviewer's run (load 38-60, `--maxWorkers=1`, `env -i`):**
- `pendingTray.spec.ts`, `agentInputStateHandler.spec.ts` and `AgentStreamingService.spec.ts`: 51 tests pass.
- The A-1 conversation-order harness: 52/52, including H-queued.

**Results reused:** IMP-26 (web typecheck at its baseline; 493 files and 4,256 tests in the reached areas; MSP-688-1/2, MSP-21…23, MSP-85…88 and MSP-685-3 pass). The server is unchanged.

**Scorecard after round 10:**
- Ownership 9.1 → 9.5; Runtime Correctness 8.8 → 9.4; Cleanup Completeness 9.0 → 9.4; Shared-Structure 9.3 → 9.4; API/E2E Readiness 9.2 → 9.3.
- Overall 9.4; every category ≥ 9.2.

## Round 11 — Failure-Origin Review of API/E2E Part B Round 5 (API-REV-006, `012a434a38`)

- Trigger: `/api_e2e_engineer`, API-REV-006. The round is finished, and nothing of API/E2E's is running.
- Findings: two intermittent ones, F-API-10 and F-API-11 (`evidence/API-B5/` on `codex/conversation-order-688-api-e2e`). The raw run output reviewed is in `/tmp/s688/r5/runs`.

| Finding | Origin | Classification | Owner |
| --- | --- | --- | --- |
| F-API-10 | Not established: the evidence does not show which path rejected the send. The suggested IR-011 cause is ruled out. | `Local Fix` (execution evidence) | `/api_e2e_engineer` |
| F-API-11 | Test timing: the probe reads the member's view once, before the member's own stream has reopened | `Local Fix` (test code) | `/api_e2e_engineer` |

### F-API-10 — An Org send after a resume reported lost (DCR-002, intermittent)

- **Where the notice can come from:** the notice is `agents.send.notDelivered.unknown`. For an Org send it is produced only by `AgentOrgPendingCommands.rejectAll` (`agentOrgPendingCommands.ts:88-95`): a `SEND_MESSAGE` still pending when the Org stream drops its generation. That happens on the socket's close before the acknowledgement (`agentOrgStreamingService.ts:130-140`), on `failClosed` after any error in handling an Org message (`:345-358`; for example `dispatchPresentation`'s identity check, or `publish` throwing), or on a re-sync after the page was hidden (`:390-392`).
- **The IR-011 candidate is ruled out.** `dropUnconfirmedOwnSends` acts in `AgentStreamingService`'s snapshot, on a standalone or member stream's own sends. An Org agent's send goes on the Org root stream, and its settlement is the Org's pending command. IR-011 did not change that path (its only change to `agentOrgContextsStore.publish` keeps an in-flight send shown in the tray).
- **Why the evidence cannot decide it:** `delegated-launch-defaults-probe.mjs` records no page console. The failing run's `frontend.log` is the Nuxt server log and `backend.log` shows no Org stream error, so which `rejectAll` path fired is not recorded.
- **One lead in the same failing run:** the server logged `A run view could not switch modes: … "AgentOrg status identity mismatch."` (×5) during its LRL-002 part (`org-view-session.ts:97`). An Org view session that cannot switch modes leaves its web stream without the in-band snapshot. The passing DCR-002 run alone shows no such line.
- **Required action (API/E2E):**
  - Capture the page console with timestamps in the DCR/LRL probe (as `send-delivery-probe.mjs` does).
  - Rerun DCR-002 under load until it fails or a bounded number of passes is reached.
  - Report which path rejected the send and whether the mode-switch failure precedes it.
  - Then it returns here for a classification.

### F-API-11 — The member view after a Team recovery lacks the other window's message (SDD-15, intermittent)

- **The probe:** `send-delivery-probe.mjs:684-687` reads `after = view(marker)` once, right after "the notice gone" (≤10 s), and asserts `after.count >= 1`.
- **Under C-6:** the member's conversation is its own stream's. After the Team recovery rebuilds the view, the focused member's stream opens on the rebuilt context and fills it at its first snapshot (`showFocusedTeamMember`, IR-008). The other window's message reaches the view only then.
- **Console log of the failing run:** the recovery completes about 20:20:10 (`recoveredAfterMs` 31,082). The next agent stream connection is at 20:20:14.4, after the read would have been taken at that load (42). The rerun at load 20 passes.
- **Required action (API/E2E):** wait for the message, `until(after.count >= 1)` with a bounded timeout, as the other cases do for stream content. If it still fails after the wait, it returns here as a product finding.
- **Note, not a finding:** between the Team rebuild and the member stream's first snapshot, the rebuilt member view is empty for that interval. The design does not require the earlier view to be kept across a rebuild (DEC-016 covers a selection), and the conversation is complete once the snapshot comes.

## Round 12 — Classification of F-API-10 with its path (API-REV-007), and F-API-11's rerun

- Trigger: `/api_e2e_engineer`, API-REV-007 on `012a434a38`. The round is finished, and nothing of API/E2E's is running. Evidence: `evidence/API-B6/F-API-10-path.txt`, `-console-timeline.log`, `-run-backend-tail.log` on `codex/conversation-order-688-api-e2e`.
- **F-API-11: resolved as test timing.** With SDD-15's bounded wait, the full send-delivery run passes 17/17 at load 51.

| Finding | Origin | Classification | Owner |
| --- | --- | --- | --- |
| F-API-10 | Implementation: the C-6 root view rules number events their sessions never send | `Local Fix` | `/implementation_engineer` |

### F-API-10 — A frame gap on the Org root stream at a stopped Org's restore rejects the restoring send

- **Path (API/E2E's timeline):**
  - The stopped Org's stored snapshot arrives at base 40.
  - At 20:59:21.360 the page sends the `SEND_MESSAGE` that restores the Org.
  - At 21.604 the page reports "Expected change sequence 41, received 42". The web's `failClosed` path (`agentOrgExecutionContext.ts:218` → `agentOrgStreamingService.ts:345-358`) then calls `rejectAll`, which gives the "unknown" notice and closes the socket.
  - The stream reopens at base 50. The send never runs.
- **Mechanism (confirmed in code):**
  - The Org's `RunViewStream` numbers every event that passes `isAgentOrgViewEvent` (`agent-org-run-event.ts:16-17`): all non-presentation kinds, plus members' status and usage.
  - Two of those kinds are never sent. `projectAgentOrgExecutionEvent` returns null for `lifecycle` and `composition_changed` (`agent-org-execution-view-projector.ts:54-56`). The session handles `composition_changed` with an asynchronous `switchMode()` and skips the frame (`org-view-session.ts:200`); a `lifecycle` event is dropped, since the session sends its own unnumbered `ROOT_LIFECYCLE` only at a snapshot.
  - At a restore, `whileRestoring` defers the mode switch while the restoring send is in flight (`org-view-session.ts:84-98`). The stored-mode subscription keeps forwarding the next numbered frames, such as the manager's `AGENT_STATUS`, after the dropped one. The page sees 42 after 40 and fails closed.
  - It is intermittent because it depends on whether a sent frame comes before the in-band snapshot.
- **The Team view has the same hazard.** `isTeamRunViewEvent` numbers the `MEMBERSHIP` event (`team-run-event.ts:53-54`). The projector returns null for it (`team-execution-view-projector.ts:71-72`), and the session re-enters live asynchronously (`team-view-session.ts:191-194`) while later frames still flow.
- **Scope (the three questions):**
  - The base already numbered these kinds and projected them to null, so the race is older than this ticket.
  - But the rules that decide which events a view numbers, `isAgentOrgViewEvent` and `isTeamRunViewEvent`, are this ticket's C-6 code, documented as "the events a view numbers and sends". The fix belongs in them and in the sessions this ticket's design describes, and it is small. So it is this ticket's.
- **Fix expected:**
  - A view numbers only events for which it sends a frame. `lifecycle`, `composition_changed` and `MEMBERSHIP` leave the view rules.
  - The sessions learn of them through the stream's unnumbered `observe` (C-6's own path for readers of every event) and answer with their in-band snapshot, as now.
  - Specs:
    - a stopped Org restored by a send keeps a contiguous sequence from the stored snapshot to the in-band live snapshot;
    - a Team membership change followed at once by a member status keeps it contiguous.
  - API/E2E then reruns DCR-002 + LRL-002 under load.

## Round 13 — Recheck of F-API-10 (IR-012, `20e6791725`)

- Trigger: `/implementation_engineer`, IR-012 (handoff § "Local Fix for CRR-014: F-API-10 (IR-012)"; `evidence/IMP-27-crr-014-f-api-10.log`). API/E2E's five commits were cherry-picked first (`e68aae8e43..3ac2830a79`).
- Scope: `Targeted Delta Review` of `20e6791725` (server only), plus every reader of the Org and Team view streams.

| Finding | Status | Verification |
| --- | --- | --- |
| F-API-10 | Resolved | See "How F-API-10 is resolved" below. |

**How F-API-10 is resolved:**
- **The view rules** now number only events with a frame. `isAgentOrgViewEvent` leaves out `lifecycle` and `composition_changed`; `isTeamRunViewEvent` leaves out `MEMBERSHIP`.
- **The sessions** learn of those events through the stream's unnumbered `observe`, subscribed in their constructors and released in `close()`:
  - The Org session recomposes through `switchMode`, so `whileRestoring` still defers it. It is guarded by `mode !== null`, as before only an open view reacted.
  - The Team session re-enters live in its own order while live (`mode.kind === "live"`, which replaces the old `isActive` check).
- **The projectors' `null` branches** stay for exhaustiveness.
- **Other readers are unaffected:**
  - `org-unit-views.ts:39` and `TeamRunAgentAccess` read the root's events through `observe` (every event).
  - The standalone root's `lifecycle` (`agent-collaboration-stream-handler.ts:131`) is a different stream with no view rule.
  - The GraphQL reads of the live position (`agent-org-run.ts:159`, `team-run-history.ts:114`) take the same numbering as the views.
- **Specs:**
  - a stopped Org restored by a send (its `lifecycle`, then the manager's status) stays contiguous to the live snapshot;
  - a live Org's composition change gives an in-band snapshot and stays contiguous;
  - a Team membership change followed at once by a member's status stays contiguous;
  - the view-rule spec is updated.
  With the fix stashed, all five fail; the Org case gives "0 then 2", the shape of the 41/42 gap.

**Reviewer's run (load 27-41, `--maxWorkers=1`, `env -i`):** the three changed spec files, 60/60 pass.

**Results reused:** IMP-27 (server typecheck at its baseline; 177 files and 1,288 tests in the reached areas; the server build). No web file changed.

**Not reviewed here:** the cherry-picked API/E2E test commits (`41a5bc5cb4`, `c5507c73c7` and others). They belong to the post-API/E2E test review.

**Scorecard after round 13:** Runtime Correctness is back to 9.4. Overall 9.4; every category ≥ 9.2.

## Round 14 — Review of the second base refresh (IR-013: merge of origin/personal `f50a80e57e`)

- Trigger: `/implementation_engineer`, IR-013 (the delivery engineer's Local Fix). Merge commit `649ed9c482` (parents `96eb0b381f`, `f50a80e57e`; merge base `9a77fba5bc`); documents in `634b1d67b6`; evidence `IMP-28-merge-personal-f50a80e57e.log`.
- Scope: the merge, by the union check and the three resolved hunks, and the four-group rerun plan (reusing-test-results).

**Union check** (mb `9a77fba5bc`, ticket `96eb0b381f`, base `f50a80e57e`, merge `649ed9c482`):
- The ticket changed 817 files and the base 294. Four files changed on both sides.
- `typecheck-baseline.json` merges as an exact union. Every other file of either side is an exact union.
- The three files that differ are the hand-resolved ones, all test code.

| Resolved file | Resolution | Verdict |
| --- | --- | --- |
| `agy-delegated-background-task.e2e.test.ts` | The base's version (701), per merge note `2065c5d758`. The merged file equals the base's. | Correct |
| `message-sender-upgrade.e2e.test.ts` | Part B's DEC-014 read (`agentRunHistoryPage` through `historyEntriesOfFrames`) and the base's `builtFileSetting` (697 I-4). Part B's own empty-path guard in `realOrEmpty` is superseded by `builtFileSetting`, which returns `""` for an unset setting, so it is dropped with `realpathSync`'s import. | Correct; no unused code |
| `large-runs-load-less-cases.mjs` (LRL-001) | The base's `ownTeam`/`others` filter (697 I-5) with Part B's C-6 operations (`MemberStream`, `GetTeamMemberFileChanges`). `MemberStream` entries carry `rootRunId` (`:85`) and file-change reads carry `teamRunId`, so `ownTeam` counts both. Part B's "going back" comment is kept. | Correct |

**The base's other changes** (60 files outside tickets) are the application devkit, its templates and SDK contracts, the root `package.json` and lockfile, and server scripts and docs. None touch Part B's source.

**The four groups (IMP-28)** cover where the sides meet:
1. Frozen install, both typechecks at their baselines, the builds, the case-ID guard, the harness 52/52, and a fresh-clone release build (`build:electron:mac --arm64` with its verify steps).
2. The resolved files: the AGY gate compiles; message-sender-upgrade compiles and its gate unit passes 3/3; LRL-001/002 pass 2/2.
3. Part B's tests on fixtures the base changed (message-sender-upgrade).
4. No incoming tests on code Part B changed.

Everything else stands.

**Result:** the merge is sound. No source finding. The score stands at 9.4 (round 13).

## Round 15 — Review of the fourth base refresh (IR-014: merge of origin/personal `c91d5ce471`)

- Trigger: `/implementation_engineer`, IR-014 (the delivery engineer's Local Fix). Merge `2ee980e082` (parents `7348dc081d`, `c91d5ce471`; merge base `f50a80e57e`); contract dist `93c0f97868`; documents `7542ae019b`; evidence `IMP-29-merge-personal-c91d5ce471.log`.
- Scope: the union check, every non-union edit the merge made, conflict 1's product behavior with C-3's row step, and the four-group plan.

**Union check** (mb `f50a80e57e`, ticket `7348dc081d`, base `c91d5ce471`, merge `2ee980e082`):
- The ticket changed 817 files and the base 1,181. 31 files changed on both sides; 29 merge as an exact union.
- The two that differ are `agy-background-task-live.e2e.test.ts` and `agent-run.test.ts`.
- The merge also edits ticket-only files beyond a union. These are the semantic merge with autobyteus-695: the row step (`agent-run.ts`, `agent-run-input-row-event-transformer.ts`, `agent-run-input-row-ledger.ts`, `agent-run-input-rows.ts`) and test fixtures, whose `TURN_STARTED` now carries `origin: "input"`.

**Conflict 1 (product behavior): 695's turn origin carried into C-3's row step.**
- **695 on the base:**
  - Every `TURN_STARTED` carries `origin: "input" | "provider"`, and every producer sets it: the Claude, Codex, AutoByteus, Antigravity and ACP converters.
  - `resolveAgentRunTurnStartOrigin` throws on a missing origin, which 695's own lifecycle already requires.
  - History `TURN_STARTED`s go only to the mapper, which does not read the origin, so the row step adds no new failure path.
- **Behavior decided:**
  - A turn the runtime started on its own starts no input: `rowForTurnStart(turnId, "provider")` returns null. Part B would otherwise have given the waiting message's row to the provider's turn, which is 695's defect again.
  - A message that starts its own turn shows its row right after that turn's start (unchanged C-3).
  - A message the runtime joins to its own open turn (695's Claude case) shows its row at its forward, in that turn, after that turn's earlier output. `forwardedRow(claim, turnId)` publishes it when `turnId` is one of the run's latest turn starts (`startedTurns`, the 16 latest).
- **Why it is within C-3:**
  - C-3 publishes a row "right after TURN_STARTED(T)" for the input that starts T, and "an input appended to the running turn … at its claim's forward". A provider's turn is started by no input; a joined message enters a turn already started, exactly like an appended input.
  - The recorder writes the user trace from the row event (C-3), so a reload stores and shows the same order (A-1's invariant holds).
  - No design change, as the implementer judged.
- **The other orders still hold:**
  - A `TURN_STARTED` before the forward finds the active claim and publishes; the forward then finds it published.
  - A forward before its `TURN_STARTED` returns null, because that start is not yet among `startedTurns`, and the start then brings the row.
  - Each row is published once (`published`).
- **Specs:**
  - the order gate's "a provider turn during the message's dispatch gets no row; the message's own turn shows it";
  - "a message the runtime joins to the turn it started itself shows its row at its forward, in that turn".
  Both fail with the row-step files at the ticket's versions.
- `agent-run.ts` stays at 498 lines.

**Conflicts 2 and 3:**
- `agy-background-task-live`: 706's model source and form, with Part B's DEC-014 read and the AGY proof's stored-runtime assertions against `AGY_LIVE_MODEL`. The duplicate import is dropped.
- `agy-native-image-app-chat`: Part B's `historyViewOfFrames` import and 706's header.

Both are correct.

**The contract dist** (`93c0f97868`): step 4b changed `tool-summary-argument-keys`' source comment without its dist (the ticket's own gap). The dist is rebuilt, comment only, and `check:contract-dist` passes.

**The four groups (IMP-29):**
1. Frozen install, both typechecks at their baselines, codegen, contract-dist, the builds, the case-ID spec, the harness 52/52, and a fresh-start build of `93c0f97868`.
2. The resolved files: the order gates, and the AGY suites compile.
3. Part B's tests on fixtures the base changed: the run-event fixtures now carry `origin: "input"` (ten own tests, the accepted-attachment fixture, the work-journal test, the writer gate's Claude events); 100 server unit and integration files.
4. The base's incoming tests on code Part B changed: `claude-self-turn-input` (live, for API/E2E), the probes, and the phone cases.

**Reviewer's run (load 19-24, `--maxWorkers=2`, `env -i`):** the order gates (input-row-order, -collaboration, -runtimes), `agent-run.test.ts`, the preface spec and the admission-state spec: 6 files, 129 tests pass. The live `claude-self-turn-input` was skipped on its gate.

**Result:** the merge is sound. Conflict 1's behavior is correct and within C-3. No finding. The score stands at 9.4.

## Round 16 — Review of the last base refresh (IR-015: merge of origin/personal `bade199959`)

- Trigger: `/implementation_engineer`, IR-015 (the delivery engineer's Local Fix). Merge `41dc2ade92` (parents `dab2ea9243`, `bade199959`; merge base `c91d5ce471`); documents `d7df8e720e`; evidence `IMP-30-merge-personal-bade199959.log`.
- Scope: the union check, the conflict hunks, every merge-only edit, the base's source changes against Part B, and IMP-30's four groups.

**Union check** (mb `c91d5ce471`, ticket `dab2ea9243`, base `bade199959`, merge `41dc2ade92`):
- The ticket changed 823 files and the base 624. 18 files changed on both sides; 15 merge as an exact union.
- The three that differ are `work-journal-run-updater`, `agent-run-background-task-status` and `agent-run-input-preface` (tests). Each equals the ticket's version. The base's change to them (725 A4: `origin: "input"` on `TURN_STARTED`) was already made in the ticket by IR-014's fixture update, so nothing of the base's is lost.
- The other conflicted test files (`runtime-memory-event-accumulator`, `runtime-memory-system-task-notification`, `restart-notice`) keep Part B's input-row events with 725's origin. The base's `recordForwardedUserMessage` calls are rightly not taken, since that method is gone under C-3.

**`runtime-switch-members-probe.mjs`:**
- It merges as the base's (725) version. The ticket branch did not carry API/E2E's CRR-019 change (`3bc865078f` / `6a6e64239c` / `d1b88c1375`).
- 725's version reads an agent's turn from its own run's statuses on `/ws/run-status` (running, then idle; an error after running fails). It is the same for Team members and for Org members through their units, and it does not depend on which stream carries turn frames. That is consistent with C-6 and C-8.
- It supersedes the CRR-019 change, which read Team root `AGENT_STATUS` only and still waited for turn frames for the Org talk.
- RSM-01…07 pass, including the Org cases 02, 03 and 07, which also clears FU-006's cases. Delivery's rebuild should take this file as merged.

**Merge-only edits:** `agent_execution.md` and `agent_memory.md` no longer name the removed `recordForwardedUserMessage`; the user trace is written from the input's row (`recordInputRow`, C-3). This is correct.

**Note, not a finding:** `tests/app-data-migrations/message-sender-marks/fixtures/README.md:8` still names `recordForwardedUserMessage`. It is the dated record of how the frozen fixtures were generated on 2026-11-30 ("Generated once … then frozen"), so it stays true.

**The base's source changes** (68 files: the applications catalog and listing, extensions, distribution, MCP settings, 725's fixes) share 10 source files with Part B's change, among them `build-studio-server.ts`, `schema.ts` and `ApplicationSurface.vue`.
- All of them merge as exact unions, and both typechecks are at their baselines, so no base code calls a symbol Part B removed.
- `build-studio-server.ts` has 497 non-empty lines; no shared file is over 500.

**The four groups (IMP-30):**
1. Frozen install, both typechecks at their baselines, codegen, contract-dist, the case-ID spec, the harness 52/52, the server build, and a fresh-start build of `41dc2ade92`.
2. The 18 both-side files, with the e2e three: remote-delegation-two-server 61, live-refresh 10, toolcalls 6.
3. The ticket's own tests since the fork: 186 server files; 137 web files, 1,345 tests.
4. 725's pipeline, lifecycle and stream-subscription tests, and RSM-01…07.

**gitleaks:** one false positive, in the base's `tickets/done/applications-catalog` evidence (a recorded gitleaks line, ANSI codes around "REDACTED"). It is already on `origin/personal` and is not this ticket's.

**Result:** the merge is sound. No finding. The score stands at 9.4.

## Round 17 — Review of the seventh base refresh (IR-016: merge of origin/personal `464bda0e9b`)

- Trigger: `/implementation_engineer`, IR-016 (the delivery engineer's Local Fix). Merge `b730f7fbdf` (parents `b900837b57`, `464bda0e9b`; merge base `bade199959`); documents `c6065e8c64`; evidence `IMP-31-merge-personal-464bda0e9b.log`. The `origin/personal` merge freeze started at this merge.
- Scope: the union check, the conflict hunks, the base's recorder-dependent rule (autobyteus-workspace-11, `0f12e06d1a`) against C-3, and IMP-31.

**Union check** (mb `bade199959`, ticket `b900837b57`, base `464bda0e9b`, merge `b730f7fbdf`):
- The ticket changed 826 files and the base 141; 11 files changed on both sides.
- Every file of either side is an exact union, and the merge made no edit of its own.
- The three conflicts resolve to the union:
  - `non-tool-record-lines.ts` keeps Part B's `parseTeammateMessage` (DEC-013) and the base's `TASK_DELEGATION_NOTICE_SENDER_ID` label ("New task"). The deleted `teammate-message-envelope` has no remaining reference.
  - The two live AGY probes keep 725's shared model import and header, plus Part B's `memberHistory`.

**The base's rule against C-3 (it carries):**
- **The rule:** `agent-conversation-activity-inspector.ts` counts a `system_task_notification` record from `system.task_delegation` as saved conversation. It decides whether a delegated run that stopped before its first reply can be continued.
- **External runtimes under Part B:**
  - A delegation's work packet is an input presented as a notice (`task-execution-input.ts:94`, `presentAsNoticeMetadata({ senderId: TASK_DELEGATION_NOTICE_SENDER_ID })`).
  - The row step publishes its `SYSTEM_TASK_NOTIFICATION { sender_id, content, message_id, turn_id }` (`agent-run-input-rows.ts:47-49`).
  - The recorder's `recordSystemTaskNotification` writes it as `system_task_notification` with that `senderId`, because `TASK_DELEGATION_NOTICE_SENDER_ID` is on `RECORDED_SYSTEM_NOTICE_SENDER_IDS` (autobyteus-677 S-3).
- **Native:** `MemoryIngestInputProcessor` writes it with its `senderId`; Part B did not change that.
- **Proven:** `runtime-switch-native-built-server` passes 10/10 on the merged tree, including the base's RS-10. No Design Impact.

**Size:** no base-changed source file is near 500 lines.

**The four groups (IMP-31):**
1. Frozen install, both typechecks at their baselines, codegen, contract-dist, the case-ID spec, the harness 52/52, the server build, and a fresh-start build of `b730f7fbdf`.
2. The resolved files: the journal's tests and the AGY probes (live, for API/E2E).
3. The ticket's own tests plus the base's new unit tests: 202 server files, 1,942 tests; 137 web files, 1,345 tests.
4. The base's tests on Part B's code: RS 10/10; the inspector, availability, planner and journal tests.

Step 5 is not triggered: the CLI change is behind a test-only marker.

**Result:** the merge is sound. No finding. The score stands at 9.4.

## Latest Authoritative Result

- Review Decision: `Pass` (round 17, the seventh base refresh)
- Review Entry Point: `Implementation Review` (merge review)
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score Summary: 9.4 / 10 (unchanged); every category ≥ 9.2
- Failure Origin: N/A
- Recommended Recipient: `/api_e2e_engineer`
- Notes: API/E2E decides by reach, on `b730f7fbdf` (+ documents), whether to run the two resolved live AGY probes, `claude-self-started-turn-lifecycle`, and the live suites both sides changed.
