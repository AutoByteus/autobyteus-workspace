# Requirements Document — autobyteus-688

## Document Status

- Package: autobyteus-688 (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`), worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/conversation-order-688`, branch `codex/conversation-order-688`, base `origin/personal` `88ac6f7057` (rebased 2026-12-01), finalization target `personal`, no release.
- Requested by: Project Task Manager (`project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`) for the founder.
- Status: **Approved** (SR-002), by the Solution Designer within the founder's direction (below); the founder was told in the conversation on 2026-12-01. No decision is open; B's completed design awaits the founder's approval.
- Authorities read: `solution-designer` SKILL.md, `requirements-engineering.md`, `ticket-scope.md`, `finding-the-cause.md`, `architecture-design.md`, `design-principles.md`; the project's `DESIGN.md`, `TESTING.md`, `autobyteus-server-ts/docs/design/agent_websocket_streaming_protocol.md`.

**The founder's direction (his words):**
- Via the PM, 2026-12-01: "Normally a bug happens when we don't have the correct clean architecture, right? And if the architecture is too complicated, I would support that way: have a good architecture." The PM reads this as A and B, not C (assessment.md).
- In this conversation: "a lot of times if the data modeling is clean and the UI is simply displaying the data ... the UI highly reflects what the data is".
- In this conversation: "Go for with a much cleaner design and much simpler design. Go for it."
- From the Task: nothing of B is built before he approves the design; there is no release in this Task.

## Problem And Desired Outcome

The node stores each run's history correctly. The view does not show that history; it rebuilds it from several partial copies. These are:
- live frames;
- a stored window of 100 events;
- the browser's own Activity list;
- pending inputs;
- earlier pages, built by a third builder.

The view then fits these together with rules that compare times and window edges. Every order bug in this family (628, 681, 688, the sender rows of 585 and 677) was one wrong fit.

**Desired outcome:**
- **(A)** A test that plays one synthetic history through every way a conversation is opened and requires the same rows in the same order. It covers the run list's clock, and a doc fix.
- **(B)** A design, for the founder's approval, in which a conversation is the run's own ordered events folded by one builder. With one source and one order, the fitting rules are not needed.

## Relevant Current And Desired Behavior

| ID | Current (evidence: investigation-notes.md) | Desired | Preserved |
| --- | --- | --- | --- |
| B-001 | A single agent's view opens from its own stream: a snapshot with a base, then numbered frames. A turn comes from storage or from frames, never both. | Every agent conversation opens this way. | The snapshot-and-base rule (461 SR-087). |
| B-002 | A Team or Org member's view fetches a stored projection with no base and merges it into what the view already shows, by time and window rules (`memberLoader`, `reconcileTeamMemberToolState`, `placeUnstoredToolCall`). | A member's view is fed only by the member's own stream, like a single agent's. | Member commands (send, stop, approve) go through the Team or Org, as today. |
| B-003 | Stored history reaches the web as projection entries, built into rows by a second builder (`runProjectionConversation`). Earlier pages use a third (the browse presentation). | One builder: stored history reaches the web as the same frames as live and is folded by the stream handlers. | The rows a correct view shows today. |
| B-004 | A user's own message has no event. Its row comes from the local send, the node's input state and the stored trace. A pending input is placed among rows by time. | A user message becomes a row through one event in the run's sequence. A pending input is shown after the rows until its event arrives. | Pending inputs stay visible. |
| B-005 | The run list orders a run by the viewer's clock live and by the node's clock from history (628 FU-004). | The node's time only. | The run list's order rule. |
| B-006 | Window and pages are cut by event counts and can split a turn. | Window and pages are cut at turn boundaries. | Bounded payloads. |

## Scope Guardrail (Mandatory)

### In-Scope Use Cases
- **UC-1:** open a standalone agent's or a delegated run's conversation (live, stopped).
- **UC-2:** reload or reopen a conversation (desktop, phone).
- **UC-3:** open a Team or Org member's conversation while its root runs, and after it stopped.
- **UC-4:** open a conversation while its turn is running (mid-turn).
- **UC-5:** scroll to earlier history.
- **UC-6:** the run list's order by last activity.

### Out Of Scope
- Building B before the founder approves its design.
- A stored run-wide order number (option C of assessment.md).
- The Team tab's participant message lists (already sequenced, autobyteus-358).
- The content of rows (texts, icons, layouts).

### Non-Goals
- Performance work beyond keeping payloads bounded (DESIGN.md: phase 2).
- Compatibility with clients of other releases (DESIGN.md rule 9).

### Preserved Behavior Boundary
- Stored run data is unchanged.
- Rows, their content and their correct order are as a correct view shows them today.
- Member commands keep their Team or Org route.
- A preface notice shows after its input.
- Times shown are the node's.

### Prerequisites
None found.

### Review Authority
The founder decides B's design. Reviewers judge against this document and the design spec's Change Scope.

## Requirements

- **REQ-A1 (invariant test):**
  - One synthetic history is played through every way a conversation is opened:
    - a single agent live, after a reload and when stopped;
    - a Team member opened while its Team runs, after a reload and mid-turn;
    - an Org member;
    - earlier pages;
    - the phone.
  - Every one of them gives the same rows in the same order.
  - The history has realistic shapes: longer than the window; a hand-over reading turn of 11 or more tool calls after a runtime switch; tool-call-heavy turns; notices; inter-agent messages; a compaction.
  - It uses synthesized data only.
- **REQ-A2 (run list clock, 631 / 628 FU-004):** a run's live activity time in the run list is the node's time of the event that caused it, never the viewer's.
- **REQ-A3 (doc):** `autobyteus-web/docs/agent_execution_architecture.md` states which trace files the stored window reads: the runtime-switch segments and the active file.
- **REQ-A4 (regression spec):** `handOverReadingMemberLoad.spec.ts` is merged into `personal` with this ticket, only after the PM says beta.6 is out.
- **REQ-A5 (one name for an inter-agent input, found by A-1 F-1):**
  - A direct `send_message_to` between runs is stored with its sender, like a Team or Org delivery.
  - Cause: its writer uses a second origin name, `direct_inter_agent_delivery`, that no reader knows (`global-agent-run-message-runtime-builders.ts:79`). Every reader checks `inter_agent_delivery`.
  - Traces stored before the fix keep no sender. The sender cannot be recovered from them, and they are not changed.
- **REQ-B1 (design):**
  - A design spec for B, the data contract first, with:
    - the steps, with sizes and risks;
    - what it removes;
    - how UC-1 to UC-5 behave;
    - what stays unsolved.
  - It challenges the parts the evidence does not support, and says plainly which part is not worth its cost.
  - It is put to the founder in this conversation; nothing is built before he approves it.
- **REQ-B2 (631 single-clock items):** B's design disposes of:
  - 628 FU-001 (compaction row placed by time);
  - FU-005 (hydration falls back to the viewer's clock);
  - SD FU-004 (one event, two server times).
- **REQ-B3 (audit):** a list, one line each, of the other places where two partial copies of one fact are merged by time or window rules. It is sent to the PM.

## Acceptance Criteria

- **AC-A1 (REQ-A1):**
  - The test exists, with every listed entry point and shape.
  - It runs in the layer TESTING.md names for it.
  - It passes on the branch, or a failing case is recorded with its cause as B's evidence.
  - It fails on `v1.5.15-beta.5` for the founder's shape.
- **AC-A2 (REQ-A2):** a unit test shows that a live event carrying `occurred_at` sets the run list's activity time to exactly that value, with the viewer's clock set elsewhere.
- **AC-A3 (REQ-A3):** the doc's sentence matches `memory-file-store.ts` `readChatRawTraces`.
- **AC-A4 (REQ-A4):** the spec is on `personal` after the PM's word, not before.
- **AC-A5 (REQ-A5):**
  - A unit test: the direct message's input carries `input_origin: "inter_agent_delivery"`, and the external recorder stores its user trace with the sender's run ID.
  - The A-1 H-mixed E1-against-E2 case passes: the row shows its sender after a reload.
- **AC-B1 (REQ-B1):** `design-spec.md` holds the contract with its walks, and the founder's approval or answer is recorded.
- **AC-B2 (REQ-B2):** each of the three items has its disposition in the design spec.
- **AC-B3 (REQ-B3):** the audit lines are in the message to the PM and in the investigation notes.

## Relevant Scenarios And Journeys

All of these are `Supported Normal Scenario`s, from the founder's use (evidence: the Task's screenshots, 628, 681):
- **SC-1:** he watches a Team's member work, then reads its finished answer.
- **SC-2:** he reloads the app or opens it on his phone.
- **SC-3:** he opens a member that worked for hours while the Team kept running.
- **SC-4:** he opens a run while it is answering.
- **SC-5:** he scrolls up to read what the agent did earlier.
- **SC-6:** he finds his most recently active run at the top of the run list.

## Data Continuity And Acceptable Loss

No stored data changes. Every existing run must still open with the same rows.

## Decisions

| ID | Decision | Owner | Reasoning |
| --- | --- | --- | --- |
| DEC-001 | A and B stay in this one Task; A first. | PM, from the founder | The one-ticket rule. |
| DEC-002 | 631's FU-001 and FU-005 are not fixed in today's code; B removes the code they live in. FU-004 (run list) is fixed in A because B does not touch the run list. | Solution Designer | Fixing code that B deletes is wasted work. If B is declined, both return to A (one line each). |
| DEC-003 | SD FU-004 (two server times): no change. After B, time only labels a row and never orders it. The two stamps differ by milliseconds, or, for a long text, by the segment's length. Making them one would change how the native runtime writes its memory (`autobyteus-ts`). | Solution Designer | Not worth its cost once order no longer depends on time. Said plainly to the founder. |
| DEC-005 | A-2, frames that change the conversation without their own `occurred_at` (asked by implementation, 2026-12-01). Each takes the node time it has: timed frames and `AGENT_COMMAND_ACK` their `occurred_at`; `MEMBER_INPUT_MESSAGE` its `received_at`; `AGENT_INPUT_STATE` the newest `accepted_at` of its entries. `SEGMENT_END` and `AGENT_STATUS` take none. With no node time, the conversation effect stays and the run-list navigation is `NONE`. | Solution Designer | The run list's activity time is a node time or does not move. An end or a status restates a row whose start already moved the time, so nothing is lost; the viewer's clock is gone. |
| DEC-007 | MSP-688-1 (asked by implementation, 2026-12-01) is built **without the runtime switch**. With the existing `CALL_TOOLS` fixture: a Team member's 11-call reading turn, later turns pushing it out of the stored window, the phone open throughout so its Activity list holds the reads, then the member opened while its Team runs. It asserts that the member's last row on the phone is the summary text, not a tool card. The switch stays proven at the integration layer (A-1 H-handover, the real `RuntimeSwitchRecorder` and preface). Untested scope: a runtime switch on the phone bundle. | Solution Designer (evidence: use other evidence) | Low risk. The order failure lives in the stored window against the live Activity list (reproduced by `f998bd9af0` and A-1), not in the switch. The switch's rows go through the same phone code as any notice. A new switch fixture in the mobile-shell probe would be a real build for no added proof. |
| DEC-008 | A-1 cases that fail on a product defect whose fix is Part B's (F-2, F-3) are written as `it.fails`, named with the finding ID, its cause and the step that fixes it. The suite stays green, and the case turns red when the defect is fixed, which forces the case's update in that step. F-1 is fixed in this ticket (REQ-A5) and its case is an ordinary passing case. | Solution Designer (asked by implementation, 2026-12-01) | Each failure keeps its cause and its owner (TESTING.md rule 9); a red suite would block A's merge for defects only B removes. |
| DEC-009 | Browser focus on an agent's `open_tab` success follows the shown agent only (ARCH-REV-001 AR-003d). | Solution Designer; the founder informed | It is the shown agent's effect. An unfocused member taking the browser panel interrupts the person. |
| DEC-010 | Amends DEC-007 (asked by implementation, IMP-04). The scripted CLI's `CALL_TOOLS` makes no tool cards, so MSP-688-1 uses the existing `AGENT_TOOL_STEPS` fixture: one turn of 4 tool calls, about 12 more such turns pushing it out of the stored window, a `PLAIN` summary, the phone open throughout, then the member opened while its Team runs. It asserts that the last row is the summary text. The eleven-read shape with the switch stays proven at the integration layer (IMP-03: fails on beta.5, passes on the branch). Untested on the phone: eleven calls, and the switch. | Solution Designer (evidence: use other evidence) | Low risk: the defect is a misplaced tool call from a turn outside the window, whatever the number of calls. A new fixture capability buys no extra proof. |
| DEC-011 | A tool row's card kind (terminal, file write, file edit, generic) has one owner: the web's rule that infers it from the tool's name and arguments. It applies also when a runtime opens its own generic `tool_call` segment (Claude), so a Claude `Bash` shows the terminal card a Codex command shows, live and after a reload. Asked by implementation at Step 1's writer gate. | Solution Designer; the founder informed | The stored trace does not keep a runtime's segment type, so only a rule from the tool makes history equal live on every runtime. It is consistency across similar surfaces. Today Codex already flips between live and reload. |
| DEC-012 | No delivery run event for an agent's message. The message lists' fact is already owned by `RunMessagesFeed`, at commit. The router and the standalone root stop publishing one; `TeamCommunicationMessageProcessor` and the run event `TEAM_COMMUNICATION_MESSAGE` are removed as dead. This reverses AR-006a's split, on Step 1's evidence. | Solution Designer (asked by implementation; verified by reading the producers and readers at HEAD) | One owner per fact, and no dead code. |
| DEC-013 | The delivery envelope has one owner for both writing and reading. The reader (`parseTeammateMessage`) moves next to its writer (`receivedMessageHeader`, `agent-collaboration/execution/communication/received-message-header.ts`), learns the peer-node form (` on node "<node>"`, CM-11), and gets a round-trip spec: every form the writer writes reads back to its sender, text and files. The work journal imports it from there. A peer-node message in the journal then reads as from its sender instead of "User:" with the envelope; that change is accepted. Found by Step 1's order gate (IMP-07). | Solution Designer; the founder informed | One owner of a format writes and reads it, so the two cannot drift. The journal's old rendering of a peer-node message was the same defect. |
| DEC-014 | Step 4 (asked by implementation): `getRunProjection`'s view use, `getTeamMemberRunProjection`, `getAgentOrgMemberRunProjection`, the page queries, the peer `agentProjection` and their projector (`historical-replay-events-to-conversation`/`-activities`, the dedupe if only they use it) are **removed as designed**, although about 90 server e2e files read stored history through them. The one read of stored history is `agentRunHistoryPage`, with `before` optional: no cursor means the window (the same `readHistoryByTurns`). Implementation rewrites the 5 shared e2e helpers to it, with a small test-side helper that turns frames into the entries the suites assert, plus the unit and integration tests. The remaining e2e suite files are rewritten at the API/E2E stage of this ticket (named in the implementation handoff), before the ticket can pass. | Solution Designer | DESIGN.md rule 11: tests follow the code; production keeps no read that only tests use. Keeping the queries would keep a second fold of history alive (Principle 8). |
| DEC-015 | An earlier page is read before a named turn (`beforeTurnId`, the view's first shown turn). The opaque cursor keeps only its subject and generation binding. With the web trimming live (C-5), a cursor that named the snapshot's first turn would leave a gap. | Solution Designer (asked by implementation) | The read stays exact and the trim stays local. A resync per trim, or no trim at all, would cost more for no gain. |
| DEC-016 | Q-1 from API/E2E round 1. A member's open is a selection whose success point is the first snapshot of the member's own stream. If the open fails before that snapshot (a refusal such as `AGENT_NOT_FOUND`, an unavailable stream, a snapshot that cannot be applied), the selection fails as today: an error with Retry, and the earlier focus kept. After a successful open, a lost connection is the stream's reconnection, as for a single agent's stream. | Solution Designer | It preserves today's selection behavior (preserved behavior: no visible change beyond the decided ones), and gives each failure one owner: the selection before the first snapshot, the stream after it. |
| DEC-017 | Evidence decision (`DEC-017`, asked by API/E2E): real-runtime proof of B's history read is **one representative live suite per runtime family**, run once after the F-API fixes land: Codex, Claude, and live Antigravity including the delegated background-task gate. They use the test vault (AGENTS.md, TESTING.md "Test vault"), with small inputs. Other families (DeepSeek, LM Studio, Grok live) are accepted as covered by the writer gate (Grok/ACP recorded traffic) or not covered (DeepSeek: no tool fixture, Step 1). Their live suites are rewritten and typecheck, but are not run. **Correction (2026-12-02):** the live AGY delegated gate (`agy-delegated-background-task`) can never pass (FU-004, autobyteus-701). The live AGY proof of B's history read is `agy-background-task-live` (SCN-001, SCN-002, Stop during a daemon turn), which reads `agentRunHistoryPage`. A delegated copy's own-stream read is covered by the scripted AGY suites only; its live case and the delegated-copy shutdown rule are not proven live. | Solution Designer (test-vault use is the project's standing rule) | The read builds frames from stored history independently of the runtime, and the scripted runtimes prove it end to end. One real run per family catches a recorder-specific difference at a small cost. |
| DEC-018 | F-API-5 (code review CRR-003, a design gap in C-6). A member's failed-start error card keeps its view. While the member has no bound `AgentRun`, the member's own stream relays the root's conversation events for that member (its only producer then), live only as today; with a bound run, the run is the only source. It holds for every root kind (Agent, Team, Org). | Solution Designer | It preserves a shown behavior that the C-6 table had missed, with one channel and no overlap. Storing the card would make the root a second writer of the member's history. |
| DEC-019 | **Merge hold for Part B** (PM, with the founder's delegated decision, 2026-12-02): build and test Part B as planned, but do not merge it into `personal` until the PM says the stable v1.5.15 is released (planned about Dec 7, via beta.8 and a short soak). Part B then soaks in its own beta. When Part B is verified and ready, the Solution Designer tells the PM, and the PM says when the hold ends. | PM (the founder delegated the yes/no) | The stable release should not carry the big conversation change. |
| DEC-020 | Evidence decision (asked by API/E2E, round 5, CR-688-09). DEC-009's criterion, that browser focus on an `open_tab` success follows the shown agent only, is proven by `AgentStreamingService.spec`, which covers both cases. Its unseen case fails with the fix stashed (IMP-26, CRR-012). **Accepted untested scope:** a rendered or real check of the right panel and the packaged app's browser bridge. Not taken: (a), a new probe with a stubbed bridge (about 45 min), and (b), the packaged app with a paid real model. | Solution Designer | Low, bounded risk: a background agent's tab moving the panel annoys but loses nothing. The spec is shown to catch the defect. A probe would still stub the bridge it would be testing. |
| DEC-021 | Evidence decision (asked by delivery): `native-video-node` (the iOS app's native media UI tests against a real node, `docs/ios_mobile_access.md:67`) is not run for Part B. **Accepted untested scope:** native iOS media playback and a Team's message references on a simulator or device with B. | Solution Designer | Low, bounded risk. B changes neither the node's media routes nor the native player. A Team's message references come from the root-owned message lists, which B keeps (C-6). The phone's web bundle is proven by the mobile-shell probes. |
| DEC-022 | **The founder lifts DEC-019's hold** (2026-12-03, in the SD's conversation): "Continue we have already published the beta finish the ticket". Part B merges into `personal` now, through delivery's plan (base refresh, ticket folder to done, Secret Gate, `--no-ff` finalize merge, push, record, cleanup). No release in this Task. | The founder | His word overrides the PM's hold, which he had delegated. |
| DEC-004 | How many whole turns the window holds: the newest whole turns covering at least 100 rows (C-5). The founder was asked whether his stored runs may be counted, read-only. He did not take it up and answered that a design following the principles is approved. His data is not read; payload size on a huge turn is measured on synthetic data in phase 2. | Solution Designer (2026-12-01) | His data stays untouched. DESIGN.md defers performance to a demonstrated need. |
| DEC-006 | Earlier history is put into the one conversation, not a separate frozen browse view. The back-to-latest arrow stays for unseen rows. Loaded pages are kept until the view returns to the latest, is reopened, or gets an in-band snapshot (ARCH-REV-001 AR-004). A memory cap on very long scrolls is phase 2. | Solution Designer; the founder informed with the design | One builder; the same in what the user reads. |
