# Design Review Report: one `request_user_action` tool for every agent

**Result: Fail (Design Impact), 9.8 / 10.** D-15 answers all five points of CR-005, and ending the request with the archive is right. One Medium finding stands: "Archive all" of an agent
now refuses runs through the guard, but its result has no place for the reason, so he only reads "Archive failed. Try again." (AR-010). One Low finding: two sentences about today's code are not true (AR-011).

`T` = this ticket's folder. `S` = `autobyteus-server-ts/src`, `W` = `autobyteus-web`.

## Review Round Meta

- Upstream Requirements Doc: `T/requirements-doc.md` (SR-015, approved)
- Upstream Investigation Notes: `T/investigation-notes.md`
- Upstream Solution Revision Record: `T/solution-revision-record.md`
- Reviewed Design Spec: `T/design-spec.md` (SR-015)
- Supplemental Task Artifacts Reviewed: the Product Team's `ui-ux-spec.md` (`/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/request-user-action-1016/`) with VIS-018; `T/evidence/tool-use-measurement.md`; `T/follow-ups.md`; `T/handoffs/architecture-review-handoff.md`; `T/code-review-report.md` (CRR-003, CR-005)
- Relevant Solution Revision IDs: SR-015, with SR-014 (two evidence decisions, no design change)
- Architecture Review Revision Record: `T/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: ARCH-REV-003
- Current Review Round: 3
- Trigger: the Solution Designer's handoff of SR-015, after API-F-001 and CR-005
- Prior Review Round Reviewed: 2 (ARCH-REV-002)
- Latest Authoritative Round: 3
- Current-State Evidence Basis: the implemented code at `3a2702a4c0`; the whole difference of the documents since `fedacb1883`; the module-cycles check on a throwaway clone with SR-015's new imports. Parts of the design that SR-015 leaves alone carry their verdict from ARCH-REV-002. No product test was run.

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
- Statements about existing code, opened at their lines: true, except two (AR-011)

| UC ID | UC Status | Alignment | Trigger And Evidence | Spines / Outcome | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001, 002, 013 | New | Pass | Pass | Pass, refusal included, for all four senders | Confirmed | |
| UC-003 | New | Pass | Pass | Pass | Confirmed | |
| UC-004, 006 to 009 | New | Pass | Pass | Pass | Confirmed | |
| UC-010 | New | Pass | Pass: API-F-001 failed with two devices | Pass for the request itself; Fail for a refused run of the group archive | Needs Correction | AR-010 |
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
| C open request, now with `request` | Pass | Pass; D-7 holds in my walk of a message that waited, and of an answer that waits when the agent asks again; it ends when the run is put away | Pass | Pass | Pass | Pass |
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
| DS-008 | Primary | Pass | Pass; the refused group archive: AR-010 | Pass | Pass | Pass: the guard says which runs, `UserActionRequests` ends the requests | Pass | N/A | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Point | Internals Stay Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `UserActionRequests` | Pass | Pass | Pass | Pass | |
| `UserActionRequestsFeed` | Pass | Pass | Pass | Pass | Run history gets `has` only |
| `AgentInteractionPort.send` | Pass | Pass | Pass | Pass | |
| `answerMessage` | Pass | Pass | Pass | Pass | |
| `DelegatedWorkGuard.guard` | Pass | Pass | Pass: the group archive was the only bypass, and it goes | Pass | |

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
| Which runs were put away | `DelegatedWorkGuard` | One owner | Pass: I searched every caller of a catalog's archive and delete; all pass the guard once the group archive does | |
| A run closed by its delegating node | `ClosedDelegations`, asked by the run list and the feed | One owner | Pass | |

## Dependency Graph Verdict

Module graph: `scripts/module-cycles/check.mjs`, candidate = `3a2702a4c0` plus the new imports of SR-015 (guard, feed) and without the one that `runHistoryRetiredRuns` loses.
Exit 0 against the merge base with `origin/personal` and against `3a2702a4c0`: **no new pair**, and SR-015 enlarges no file group.
Kept pairs need no new follow-up: the check already guards them.

The planned graph is explicit: `Pass`.

| Common Dependency Break | Adds Or Extends | Evidence | Cause And Move | Verdict |
| --- | --- | --- | --- | --- |
| Cycle between modules | No | `OutgoingUserMessage`, `ReturnableDraft` and `SendOutcome` stand in a types file of their own | | Pass |
| Edge against a spine | No | | | Pass |
| Lower module depends on a feature | No | `run-history` takes `WaitingRuns`, `DelegatedAgentStatus` takes `{ openRequestOf }`, `DelegatedWorkGuard` takes `runsPutAway` and the feed takes `{ has, onChange }`, all from the composition. `build-studio-server.ts:376` builds the second one there already | | Pass |
| Boundary bypass | No | | | Pass |
| Hidden dependency | No | Process binding, see above | | Pass — deviation recorded, reason holds |
| Unused or missing edge | No | | | Pass |

Claims about imports ("imports no owner", "pure"): `Pass`

## Interface Boundary Verdict

| Interface | Subject | Responsibility | Identity | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `parseUserActionRequest`, `requestUserAction`, `ask`, `open` | Pass | Pass | Pass | Low | Pass |
| `feed.subscribe`, `has` | Pass | Pass | Pass | Low | Pass |
| `AgentInteractionPort.send(message)` | Pass | Pass: `delivered`, `not_delivered`, or it rejects when nobody has shown the failure | Pass | Low | Pass |
| `runsPutAway(runs)`, `ClosedDelegations.onChange` | Pass | Pass | Pass: run identities, as the requests hold them | Low | Pass |
| `archiveStoredAgentRunGroup` (existing, its refusals are new) | Pass | **Fail**: the result has run IDs only, no reason | Pass | Low | Fail (AR-010) |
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
| Files in Target Mapping | Pass | Pass | Pass | Pass | The files of the reason are missing: AR-010 |

## Subsystem / Folder / File Placement Verdict

| Path / Item | Clear | Folder Matches | Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| New folders on server and web | Pass | Pass | Low | Pass | |

## Removal / Decommission Completeness Verdict

| Item | Named | Replacement | Scope | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Eight rows of the Removal plan | Pass | Pass | Pass | Pass | `lackedRunIds` and `runDeleted` have no other reader; the comments in `runHistoryRetiredRuns.ts` that name the waiting rule go too |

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

`Fail`, only for the refused run in the group archive (AR-010, counted under Interface Boundaries). Walked again, step by step:

- **Archive with the chat open on a second device.** Agent, group, Team, Org with its units: guard, catalog, then `runsPutAway` with the run and every local run below; the request leaves set and file, the feed sends the shorter list, the card closes and the answers go with it (D-13).
- **Which runs below.** `subtreeOf` and the walk up through `parentOf` give the same runs, since only the agent that last delegated a run can give it a new Task (`delegated-run-resolver.ts:51`). So no run that keeps a row elsewhere loses its request.
- **Org.** The guards are nested, one per unit, and each tells its own run after the one archive or delete succeeded; when it fails, none does.
- **Delete.** The guard tells the run alone, for an Org also each unit, the same runs as `deletedRuns` told. A run below becomes a top-level row and keeps its hand.
- **Refused, failed, Stop.** Nothing is told.
- **Closed by the delegating node, then opened again.** The feed leaves the request out and lists it again; the stored request stays.
- **Older run in the Workspaces view.** Without `lackedRunIds` the row of an older archived run can stay while that window has its chat open, without a hand and without a form. That is today's behavior for every older run, and AC-009 asks for mark and form only.
- **Group archive with a run whose delegated agent works.** Refused, and the reason is lost: AR-010.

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

### MP-3 — A group archive meets a run whose delegated agent works

- Related approved requirement: REQ-007 and AC-008 of autobyteus-461 ("Refused, and the reason is shown"), today's rule for every archive; UC-010
- Relevant use cases: UC-010
- Initiating basis kind: `User`
- Independent trigger: he clicks "Archive all" on an agent's heading
- Support evidence: Stop ends only the run itself (autobyteus-461, REQ-001), so its delegated agent works on; the guard counts running, initializing and idle as working
- Forward path: `useWorkspaceHistoryGroupArchive.ts:154`, mutation `archiveStoredAgentRunGroup`, the service, `archiveStoredRun`, the guard's refusal
- Preconditions and consequence: every run of the group is stopped, and one of them has a delegated agent that still works; the refusal's text ends in the service
- Reachability: `Reachable`
- Consequence for the review: AR-010

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Fail`

## Findings

AR-008 and AR-009 are resolved: Key Tradeoffs, the contract table and Target Mapping are corrected. The resolution tables are in the revision record. Both open findings are `Design Impact`, `Within Approved Scope`; recommended recipient `/solution_designer`.

### AR-010 — "Archive all" refuses a run and does not say why

- Severity and category: `Medium`, 7 Interface Boundaries
- Protects: UC-010; the preserved rule of autobyteus-461, REQ-007 and AC-008: an archive refused because a delegated run works shows its reason
- Problem: D-15 sends the group archive of an agent through the guard. That is right, and it is what the rule asks for. But the design says that a refused run "counts as failed, as in the single archive and in a Team's or Org's group". There he reads the reason, which names the working agent. Here he does not: he reads "Archived 3 runs. 1 failed." or "Archive failed. Try again.", and trying again does not help. Until now this run was archived, so the message is new for him.
- Evidence:
  - `S/run-history/services/agent-run-history-service.ts:42-47`: `ArchiveStoredAgentRunGroupResult` has three lists of run IDs. The loop at `:277-280` keeps `success` and drops `message`.
  - `S/api/graphql/types/run-history.ts:275-285` and `W/graphql/mutations/runHistoryMutations.ts:21-29` have no field for it.
  - The web is ready: `RunGroupArchiveOutcome.failureReasons` (`W/stores/runHistoryTypes.ts:342-347`), which the agent group's outcome extends, and `runGroupArchiveSummary` shows it. The Team and Org groups fill it (`runHistoryMutationActions.ts`, `archiveEach`). This was the fix of CR-461-087.
- Premise: MP-3
- Required update: the service keeps the message of each refused run and answers `failureReasons` beside `failedRunIds`; the GraphQL type and the web's mutation carry it; the existing summary shows it. Add the three files to Target Mapping, and a test of the refusal: the reason names the delegated agent, the other runs are archived, and nothing is told for the refused one. Correct the toasts in `W/docs/agent_execution_architecture.md` (group archive) and the per-run step in `run_history.md`. Name the change in the requirements too, in DEC-021 or beside it, since he meets it outside the tool, and tell him.
- Proportionate: one more field on an existing result; no new behavior beside the rule that exists.

### AR-011 — Two sentences of D-15 about today's code are not true

- Severity and category: `Low`, 1 Use Cases And Behavior Basis
- Protects: UC-010, REQ-011
- Problem and required update:
  - "The guard refuses an archive while a run below works." It asks only the runs one step below that hold an open Task (`delegated-work-guard.ts`, `openChildrenOf`). When A and B are stopped and C, which B delegated to, is live, A can be archived. C's request then ends, as DEC-021 says, but C can go on and ask again without a row. So the reason given for the group archive holds for the first step only. Write it so. The guard itself is autobyteus-461's and stays as it is here: FU-005.
  - "The Workspaces and Projects views, which read the newest six." The history read of the Projects view has no limit (`RunSectionPanel.vue`, `historyWindowOf`), so that a run removed elsewhere is noticed. Only the Workspaces view keeps such a row.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 9.5 | AR-011 |
| 2 | `Data Contract And Persisted Data` | 10 | |
| 3 | `Data-Flow Spines` | 10 | |
| 4 | `Boundary Encapsulation` | 10 | |
| 5 | `Ownership Overlap And Reuse` | 10 | |
| 6 | `Dependency Graph` | 10 | |
| 7 | `Interface Boundaries` | 8 | AR-010 |
| 8 | `Shared Structures` | 10 | |
| 9 | `Owner-To-File Mapping` | 10 | |
| 10 | `Removal And Legacy` | 10 | |
| 11 | `Design Walk` | 10 | |

Overall: 9.8 / 10

## Classification

`Design Impact`

## Recommended Recipient

`/solution_designer`

## Residual Risks

- The group archive asks other nodes one run after the other. With several runs whose agents are on a node that does not answer, one click can take long (up to 20 s per request). Team groups already work so.
- After an archive the message box of a chat that is still open elsewhere can start the run again, as today. If the agent then asks, the form shows in that chat and no row has a hand.
- If the node stops between the archive and the write of the request file, the request is back after the restart, without a row. The same is true for a delete.
- A very old request makes the feed read many pages before it shows the card. They stay loaded while the request is open.
- On a run of another node, a card further back than the loaded part is not shown, and a message that already waited when the agent asked closes the card (DEC-016). He can answer in the message box.
- An answer that waits and is then lost, by a restart of the node for example, leaves the card hidden on that device until the page is reloaded. Rare; the designer keeps it with a reason.
- The native runtime with a real model is still open (ASM-001).
- A later Codex or Antigravity version can change how tools are shown. The gated live test finds it.
- The branch is behind `origin/personal`; delivery integrates it as usual.

## Latest Authoritative Result

- Review Decision: `Fail`
- Material-Premise Gate: `Pass`
- Score: overall 9.8 / 10; interfaces 8 (AR-010), use cases 9.5 (AR-011); every other category 10
- Notes: D-15 and DS-008 hold in their main lines: one notice from the guard, the runs below, the closed Task of another node, and the removals. Only the refusal of a group archive needs its reason.
