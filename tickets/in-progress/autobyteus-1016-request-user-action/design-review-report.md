# Design Review Report: one `request_user_action` tool for every agent

**Result: Pass, 9.9 / 10.** SR-013 resolves all seven findings of round 1, each checked in the design and against the code. What `get_agent_status`
now says, what the agent asked, is sound too. Two Low findings remain, one stale sentence and one missing file (AR-008, AR-009); implementation can fix both in passing.

`T` = this ticket's folder. `S` = `autobyteus-server-ts/src`, `W` = `autobyteus-web`.

## Review Round Meta

- Upstream Requirements Doc: `T/requirements-doc.md` (SR-013, approved)
- Upstream Investigation Notes: `T/investigation-notes.md`
- Upstream Solution Revision Record: `T/solution-revision-record.md`
- Reviewed Design Spec: `T/design-spec.md` (SR-013)
- Supplemental Task Artifacts Reviewed: the Product Team's `ui-ux-spec.md` (`/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/request-user-action-1016/`) with VIS-018; `T/evidence/tool-use-measurement.md`; `T/follow-ups.md`; `T/handoffs/architecture-review-handoff.md`
- Relevant Solution Revision IDs: SR-013 (over SR-012)
- Architecture Review Revision Record: `T/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: ARCH-REV-002
- Current Review Round: 2
- Trigger: the Solution Designer's handoff of SR-013
- Prior Review Round Reviewed: 1 (ARCH-REV-001)
- Latest Authoritative Round: 2
- Current-State Evidence Basis: code at `fedacb1883` (the same product code as in round 1: since `717b1f14ea` only ticket documents and `docs/design-cases.md` changed); source commit `3569cbb876`; the running UI reference's code at `6de5197c`; the results in `~/.cache/e1016/`; the module-cycles check on a throwaway clone with stub files for the planned imports, repeated for SR-013. No product test was run.

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Classification rationale reviewed: a new stored record, a new WebSocket route for phones, the tool set of every agent, the way every user message is sent. All true.
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none. User approval of the design: `Not required`, with its reason.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: one tool with three actions for every agent he can write to; his answer is his ordinary message; a hand leads to the agent that waits; it survives restarts; a delegating agent reads that an agent waits, and for what.
- Relevant existing behavior and evidence confirmed: four ways to send; the pending tray; the run lists; the exposure and the catalog; the platform-notice slots.
- Scope guardrail confirmed: yes. UC-011 and UC-012, and an ordinary message with its failure notice and draft, are preserved.
- Approved change, preserved behavior, and outside scope understood: yes
- Every prospective blocking `Design Impact` finding is traceable: `Yes`
- Remaining material ambiguity: none
- Use cases missing from the design: none
- Statements about existing code, opened at their lines: true

| UC ID | UC Status | Alignment | Trigger And Evidence | Spines / Outcome | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001, 002, 013 | New | Pass | Pass | Pass, refusal included, for all four senders | Confirmed | |
| UC-003 | New | Pass | Pass | Pass | Confirmed | |
| UC-004, 006 to 010 | New | Pass | Pass | Pass | Confirmed | |
| UC-005 | New | Pass | Pass | Pass, up to the card (D-14) | Confirmed | |
| UC-014 | New | Pass | Pass | Pass (D-13) | Confirmed | |
| UC-015 | New | Pass | Pass: `delegated-agent-status.ts` gives "idle" today; the request itself was added by the user's word | Pass | Confirmed | |
| UC-011 | Passing through | Pass | Pass | Pass | Confirmed | |
| UC-012 | Passing through | Pass | Pass | Pass | Confirmed | |

## Supplemental Artifact Coherence Verdict

| Artifact | Clear | Linked | Complete | Consistent | Status Clear | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UI specification | Pass | Pass | Pass | Pass | Pass |  |
| Tool-use measurement | Pass | Pass | Pass | Pass | Pass | |
| Product handoffs 3 and 4 | Pass | Pass | Pass | Pass | Pass, history only | |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | Four issues, each on this change's way | |
| Root cause explicit and backed | Pass | Six `call_mcp_tool` comparisons, two places that take wrapper text off, and the box as the assumed source are all in the code | |
| Refactor decision explicit | Pass | Needed now, limited to named files | |
| Supported by the design sections | Pass | D-2, D-5, D-9, D-10 | |

## Data Contract Verdict

| Record / Message | Fields | Identities, Lifecycle | Flows Walked, Examples | Checked Against Reality | Layers Follow | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| A call, B result, B2 refusal | Pass | Pass | Pass | Pass, live on three runtimes | Pass | Pass |
| C open request, now with `request` | Pass, one stale sentence: AR-008 | Pass; D-7 holds in my walk of a message that waited, and of an answer that waits when the agent asks again | Pass | Pass | Pass | Pass |
| D feed | Pass | Pass | Pass | Pass | Pass | Pass |
| E his answer | Pass | Pass | Pass | Pass | Pass | Pass |
| F `waiting_for_user` | Pass | Pass: an unchanging copy with the request's lifetime | Pass | Pass | Pass | Pass |
| Held in the window: filled-in answers, IDs answered here | Pass | Pass: D-13 has one rule per kind of request | Pass, a peer's request included | Pass | Pass | Pass |

## Persisted-Data Transition Verdict (When Applicable)

| Area | Approved Decision | Evidence | Proportionate | Migration Safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `open-requests.json` | `Not Affected`, new data | Pass | Pass | N/A | Pass | An unreadable file or a wrong entry does not stop the start (DESIGN.md rule 7) |

## Spine Inventory Verdict

| Spine ID | Scope | Readable | Narrative | Facade / Owner | Naming | One Owner Per Node | Off-Spine | Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-002 | Return-Event | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-003 | Primary | Pass | Pass: the way back is drawn, and D-9 gives it per sender | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-004 | Return-Event | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-005 | Bounded Local | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-006 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-007 | Primary | Pass | Pass, in D-12 | Pass | Pass | Pass | Pass | N/A | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Point | Internals Stay Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `UserActionRequests` | Pass | Pass | Pass | Pass | |
| `UserActionRequestsFeed` | Pass | Pass | Pass | Pass | Run history gets `has` only |
| `AgentInteractionPort.send` | Pass | Pass | Pass | Pass | |
| `answerMessage` | Pass | Pass | Pass | Pass | |

## Existing Capability / Subsystem Reuse Verdict

| Need / Concern | Checked | Decision Sound | New Piece Justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Following runs, tree, JSON file, node feed, files, computers | Pass | Pass | N/A | Pass | All found as cited |
| Process binding for the tool | Pass | Pass | Pass | Pass — deviation recorded, reason holds | Same as `agent-collaboration/execution/remote/pending-remote-starts-binding.ts`; throws when missing |
| A feed of its own beside `/ws/run-status` | Pass | Pass | Pass | Pass | |

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds | Problem |
| --- | --- | --- | --- | --- |
| Is a request open; when is it gone | Node; web store; chat of a peer's run | One owner each | Pass | `userActionRequestsStore` decides and tells `userActionAnswersStore`, in one direction |
| "This run has the platform's tool" | `requestUserActionEnabled` of the exposure | One owner | Pass | Sessions carry the exposure; the Antigravity factory has it at start and at restore |
| What is asked | The call; C's `request` | Separate owners | Pass: the reason holds, a stopped agent's history would have to be searched | |
| Who shows a failed send | The message's origin | One owner per send | Pass | |
| Who moves the chat | `AgentConversationFeed` | One owner | Pass | |
| Names applications can't use | `agent-tool-mcp-catalog.ts`; readiness `:65` | One owner | Pass | |
| "Is an MCP call" | six comparisons | One owner | Pass | |
| Wrapper text of a sent message | `collaboratorMentionText.ts:68`, `runTreeSummary.ts` | One owner | Pass. The server appends its mention note after the answers, so D-10's order is right | |
| Draft given back | `localUserSubmission`; Team; Org | One owner | Pass | |
| Does this agent itself wait | `UserActionRequests.openRequestOf`; the feed's `has` | Owner asked, not the feed | Pass: `has` is also true for the runs above it | |
| A waiting run is listed | Server limit; fold; retired runs | Separate owners | Pass | |

## Dependency Graph Verdict

Module graph: `scripts/module-cycles/check.mjs`, base `fedacb1883`, candidate = base plus stub files with every planned import of SR-013, type-only ones included.
Exit 0: **no new pair**, on the server (61, 105, 122 at depths 1 to 3) or in the web (11, 70, 79). The server's cyclic file group stays at 451 files, and no web file group changes.
Kept pairs need no new follow-up: the check already guards them.

The planned graph is explicit: `Pass`.

| Common Dependency Break | Adds Or Extends | Evidence | Cause And Move | Verdict |
| --- | --- | --- | --- | --- |
| Cycle between modules | No | `OutgoingUserMessage`, `ReturnableDraft` and `SendOutcome` stand in a types file of their own | | Pass |
| Edge against a spine | No | | | Pass |
| Lower module depends on a feature | No | `run-history` takes `WaitingRuns`, `DelegatedAgentStatus` takes `{ openRequestOf }`, both from the composition. `build-studio-server.ts:376` builds the second one there already | | Pass |
| Boundary bypass | No | | | Pass |
| Hidden dependency | No | Process binding, see above | | Pass — deviation recorded, reason holds |
| Unused or missing edge | No | | | Pass |

Claims about imports ("imports no owner", "pure"): `Pass`

## Interface Boundary Verdict

| Interface | Subject | Responsibility | Identity | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `parseUserActionRequest`, `requestUserAction`, `ask`, `open`, `runDeleted` | Pass | Pass | Pass | Low | Pass |
| `feed.subscribe`, `has` | Pass | Pass | Pass | Low | Pass |
| `AgentInteractionPort.send(message)` | Pass | Pass: `delivered`, `not_delivered`, or it rejects when nobody has shown the failure | Pass | Low | Pass |
| `openRequestOf`, `markAnswered`, `forgetPeerRequest` | Pass | Pass | Pass | Low | Pass |
| `useWaitingMarks`, `useUserActionCard` | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `Pass`

## Subsystem / Capability-Area Allocation Verdict

| Area | Ownership | Reuse / New | Right Owners | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Contracts, `user-action-requests/`, `agent-tools/user-action/`, backends, web areas | Pass | Pass | Pass | Pass | |

## Reusable Owned Structures Verdict

| Structure | Evaluated | File | Ownership | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `UserActionRequest` and parser; `sentUserMessage`; `sectionRunIds` | Pass | Pass | Pass | Pass | |

## Shared Structure Tightness Verdict

| Structure | One Meaning | Redundant Removed | Overlap | Variant Decision | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `UserActionRequest`, feed entry, `OutgoingUserMessage` | Pass | Pass | Pass | Pass | Pass | |

Derived consumers listed with a decision for each: `Pass`. One meaning per word: `Pass`

## File Responsibility Mapping Verdict

| File | Singular | Matches Owner | Re-Tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Files in Target Mapping | Pass | Pass | Pass | Pass | One file is not named: AR-009 |

## Subsystem / Folder / File Placement Verdict

| Path / Item | Clear | Folder Matches | Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| New folders on server and web | Pass | Pass | Low | Pass | |

## Removal / Decommission Completeness Verdict

| Item | Named | Replacement | Scope | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Six rows of the Removal plan | Pass | Pass | Pass | Pass | No dead code found in the touched files I read |

## Legacy / Backward-Compatibility Verdict

| Area | Dual Path | Clean Cut | Verdict | Notes |
| --- | --- | --- | --- | --- |
| `send(content, paths)`; autobyteus-54's forms | No | Pass | Pass | |

## Change / Refactor Safety Verdict

| Area | Realistic | Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| Seven steps | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed | Clear | Avoided Shape | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Contract, marks, failed Send, words with answers | Yes | Pass | Pass | Pass | |

## Design Walk Verdict

`Pass`. Walked again, step by step:

- **Refused answer (UC-001, 002, 013).** The admission kept with `refusalFor: 'sender'` rejects with the node's reason; the stream service folds only the status; `failLocalSubmission` takes the message back and throws on; the card shows the reason and keeps the answers. The Team and the Org reject already.
- **Box message (UC-003).** The open request is noted before sending; only that one is marked, and only when delivered. A request the agent makes meanwhile stays open.
- **To the card (UC-005).** The hand leads to the row; the feed reads earlier pages through its own request until the row is there, stops on a failure with today's button, then moves once, unless he scrolled or sent. I found no loop, and no conflict with the trimming of the live window, since the arrow keeps the pages while the request is open.
- **A peer's request (UC-014).** This node's list never touches it. The chat closes it, waiting messages included.
- **Status (UC-015).** `openRequestOf` answers for this agent alone, also when it is stopped.

## Material Premise Validation (Only When Needed)

### MP-1 — The node refuses an answer

- Related approved requirement: REQ-007; UI specification TR-019
- Relevant use cases: UC-001, UC-002, UC-013
- Initiating basis kind: `User`
- Independent trigger: he presses Send in the card of an agent that can't be started again
- Support evidence: the approved UI specification names this case
- Forward path: card, port, `agentRunStore`, `/ws/agent`, `commandCoordinator.postUserMessage`, `AGENT_COMMAND_ACK` with `accepted: false` (`S/services/agent-streaming/agent-stream-handler.ts:417-424`)
- Preconditions and consequence: an open request; the answer is lost from the card while the node still has the request open
- Reachability: `Reachable`
- Consequence for the review: AR-001, resolved in SR-013

### MP-2 — The card is older than the loaded part of the chat

- Related approved requirement: UC-005, AC-008; UXJ-005
- Relevant use cases: UC-005
- Initiating basis kind: `System`
- Independent trigger: an agent asks him while agents it delegated to are still working; their messages wake it again, and it works on
- Support evidence: messages between agents don't close a request (D-7); a request may stay open for days (DEC-004)
- Forward path: each message starts a turn. The chat opens with the newest whole turns that hold at least 100 rows, a row being one message or one tool call (`S/run-history/projection/history-window.ts:13,49-55`, `W/services/agentStreaming/historyWindow.ts:9,39-47`)
- Preconditions and consequence: more than 100 rows in later turns; the hand leads to a chat without a card
- Reachability: `Reachable`
- Consequence for the review: AR-006, resolved in SR-013

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`

## Findings

AR-001 to AR-007 are resolved; the table is in the revision record, ARCH-REV-002. Both open findings are `Design Impact`, `Within Approved Scope`, and change neither what is built nor how it behaves. Implementation can fix them in passing.

### AR-008 — Key Tradeoffs still says that the request's content is not in C

- Severity and category: `Low`, 2 Data Contract And Persisted Data
- Protects: REQ-017, AC-018
- Problem: "**The request's content is not in C or D.** ... nothing reads them there" (design spec, Key Tradeoffs, line 751) was true for SR-012. Now contract C holds `request`, and `get_agent_status` reads it. The contract, D-12 and the overlap table are clear, so they apply. The contract table's row for `UserActionRequest` also still names only "Tool, card" as importers; `UserActionRequests` and `DelegatedAgentStatus` import it too, as the Dependency Rules say.
- Required update: say that the content is in C, for F, and not in D; complete the row.

### AR-009 — The session's copy of the exposure is not in Target Mapping

- Severity and category: `Low`, 9 Owner-To-File Mapping
- Protects: AC-013, UC-008, UC-011
- Problem: `S/agent-tools/mcp/agent-tool-mcp-session-registry.ts:127`, `cloneRuntimeExposure`, copies the exposure field by field for each session. Without the new field there, a session would not know that its run has the tool.
- Required update: add the file with "copies `requestUserActionEnabled`", and declare the field as required in the exposure's type, so that the compiler finds a place that leaves it out.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 10 | |
| 2 | `Data Contract And Persisted Data` | 9.5 | AR-008 |
| 3 | `Data-Flow Spines` | 10 | |
| 4 | `Boundary Encapsulation` | 10 | |
| 5 | `Ownership Overlap And Reuse` | 10 | |
| 6 | `Dependency Graph` | 10 | |
| 7 | `Interface Boundaries` | 10 | |
| 8 | `Shared Structures` | 10 | |
| 9 | `Owner-To-File Mapping` | 9.5 | AR-009 |
| 10 | `Removal And Legacy` | 10 | |
| 11 | `Design Walk` | 10 | |

Overall: 9.9 / 10

## Classification

N/A, the review passes

## Recommended Recipient

`/implementation_engineer`

## Residual Risks

- **For implementation:** `failLocalSubmission` clears `submissionPending` in each of its branches today. The new branch without a draft must do so too: the projector, which clears it on an acknowledgement, no longer sees this refusal, and the card's Send waits for it.
- A very old request makes the feed read many pages before it shows the card. They stay loaded while the request is open.
- On a run of another node, a card further back than the loaded part is not shown, and a message that already waited when the agent asked closes the card (DEC-016). He can answer in the message box.
- An answer that waits and is then lost, by a restart of the node for example, leaves the card hidden on that device until the page is reloaded. Rare; the designer keeps it with a reason.
- The native runtime with a real model is still open (ASM-001).
- A later Codex or Antigravity version can change how tools are shown. The gated live test finds it.
- The branch is behind `origin/personal`; delivery integrates it as usual.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 9.9 / 10; data contract 9.5 (AR-008), file mapping 9.5 (AR-009); every other category 10
- Notes: all seven findings of ARCH-REV-001 are resolved. The module-cycles check with SR-013's planned imports passes.
