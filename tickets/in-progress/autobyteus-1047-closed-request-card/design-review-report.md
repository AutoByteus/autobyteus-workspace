# Design Review Report: closed request card, `review` with links, recommended answers, an opt-in tool

**Result: Fail, 9.7 / 10 (Design Impact), one finding.** AR-001 to AR-005 are resolved. The table of DS-006 and "When a draft ends" are sound for every case in which a request really closed. One thing is left: they take "no open request" from
`openRequestId`, which is also empty while an Org's chat can't take a message, for example while its connection returns. Then his half-filled form is emptied although the request is still open (AR-006). The fix is one condition and a sentence.
No requirement, no word of `tool-text.md` and nothing in the UI specification has to change.

`T` = this ticket's folder. `S` = `autobyteus-server-ts/src`, `W` = `autobyteus-web`. "The first form" is request A, "the second" is request B.

## Review Round Meta

- Upstream Requirements Doc: `T/requirements-doc.md` (approved; content of SR-031)
- Upstream Investigation Notes: `T/investigation-notes.md`
- Upstream Solution Revision Record: `T/solution-revision-record.md`
- Reviewed Design Spec: `T/design-spec.md` (SR-032)
- Supplemental Task Artifacts Reviewed: `T/tool-text.md`; the Product Team's `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/closed-request-card-1047/ui-ux-spec.md` (text, not every picture); `T/evidence/real-calls.md`; `T/follow-ups.md`; `T/handoffs/solution-to-architecture-review.md`
- Relevant Solution Revision IDs: SR-032 (before it SR-031)
- Architecture Review Revision Record: `T/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: ARCH-REV-002
- Current Review Round: 2
- Trigger: the Solution Designer's handoff of SR-032, which answers AR-001 to AR-005
- Prior Review Round Reviewed: 1 (ARCH-REV-001)
- Latest Authoritative Round: 2
- Current-State Evidence Basis: branch `codex/autobyteus-1047-closed-request-card` at `b9ed6cb434`; its product code is that of the base `f942368f1d`. The cited code was read at its lines. The planned imports were tried in a throwaway clone (deleted). No product test was run. Reviewed again: Data Contract D, DS-006, ownership, dependencies, file mapping, design walk. The rest is carried from ARCH-REV-001; the design did not change there

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Classification rationale reviewed: a tool contract every agent can use, a stored shape, every runtime's tool list, two streams that meet in one form. True
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none. User approval of the design: `Not required`

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: the finished call is a plain card; under "You" only his answers; a review of links and files; a recommended answer he can send as it is; the tool only where it is listed; two requests in a row lose nothing he typed
- Relevant existing behavior and evidence confirmed: exposure and its readers, native resolver, MCP catalog, `UserActionRequests`, the feed, the web's stores and form, the phone's navigation
- Scope guardrail confirmed: yes
- Approved change, preserved behavior, and outside scope understood: yes
- Every prospective blocking `Design Impact` finding is traceable: `Yes`
- Remaining material ambiguity: none
- Use cases missing from the design: none
- Statements about existing code, opened at their lines: true, except "Open is the node's fact (`activeContextStore.ts:282`)": the code there also asks whether the run can take a message now (AR-006)

| UC ID | UC Status | Alignment | Trigger And Evidence | Spines / Outcome | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 one request | Changed | Pass | Pass | Pass | Confirmed | |
| UC-001 two in a row | Changed | Pass | Pass | Pass | Confirmed | |
| UC-002 | Changed | Pass | Pass | Pass | Confirmed | |
| UC-003, 004, 005 | Changed / passing | Pass | Pass | Pass | Confirmed | |
| UC-006 | Passing through | Pass | Pass | Fail | Needs Correction | AR-006 |
| UC-007, 008, 009 | New / changed | Pass | Pass | Pass | Confirmed | |
| UC-010 | Changed | Pass | Pass | Pass | Confirmed | |
| UC-011 | Changed | Pass | Pass | Fail: his changed picks go back to the recommendations | Needs Correction | AR-006 |

**Is there another way a runtime gets the opt-in tool?** None found (round 1). `buildRuntimeAgentToolExposure` is the only place that sets the flag. `resolveAutoByteusAgentTools` is the only place that creates the tool for a native run, with or without
an application (`application-agent-tool-composer.ts:30,60`). Over MCP the adapter's `isAvailable` decides (`request-user-action-mcp-adapter-provider.ts:21`). The note, the native listed names and Antigravity's eager tools read the flag.
The restore context's empty exposure (`agent-run-restore-context-factory.ts:47`) is a placeholder; the bootstrapper resolves the names again (`claude-session-bootstrapper.ts:94`).

## Supplemental Artifact Coherence Verdict

| Artifact | Clear | Linked | Complete | Consistent | Status Clear | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `tool-text.md` | Pass | Pass | Pass: the note has 222 characters; the three example calls are valid JSON and fit the contract | Pass | Pass | |
| UI specification | Pass | Pass | Pass | Pass | Pass | |
| `evidence/real-calls.md` | Pass | Pass | Pass | Pass | Pass | |
| `handoffs/solution-to-implementation.md` | Pass | N/A | N/A | N/A | Pass, marked withdrawn | |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | Triggers listed with their sections | |
| Root cause explicit and backed | Pass | The gray line is a second presentation beside the card (`UserRequestSegment.vue`) | |
| Refactor decision explicit | Pass | Needed now, bounded | |
| Supported by the design sections | Pass | Removal plan, file mapping | |

## Data Contract Verdict

| Record / Message | Fields | Identities, Lifecycle | Flows Walked, Examples | Checked Against Reality | Layers Follow | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| A the request | Pass | Pass | Pass, refusals included | Pass: 15 real calls | Pass | Pass |
| B the result | Pass | Pass: `replaced` is read inside the serialized change | Pass | Pass | Pass | Pass |
| C the answer text | Pass | Pass: a question's number is its place | Pass | Pass: an answer he types as `(no answer)` means the same | Pass | Pass |
| D the draft | Pass: an entry means "his" | Fields pass, with the run ID and the new `sending`. "Replaced" is read from the wrong fact: AR-006 | Pass | Pass | Pass | Pass |

## Persisted-Data Transition Verdict (When Applicable)

| Area | Approved Decision | Evidence | Proportionate | Migration Safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `open-requests.json` | `Directly Usable` with an accepted loss (DEC-009) | Pass: `storedRequestOf` leaves a refused entry out and warns | Pass | N/A | Pass | DESIGN.md rule 7 holds |
| Chat history | `Directly Usable` | Pass | Pass | N/A | Pass | |

## Spine Inventory Verdict

| Spine ID | Scope | Readable | Narrative | Facade / Owner | Naming | One Owner Per Node | Off-Spine | Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-002 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-003 | Return-Event | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-004 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-005 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-006 | Bounded local | Pass | Pass: seven rows, in order; a row counts when its call has returned | Pass | Pass | Pass | Pass | Pass | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Point | Internals Stay Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `UserActionRequests` | Pass | Pass | Pass | Pass | |
| `buildRuntimeAgentToolExposure` | Pass | Pass | Pass: no runtime adds the name | Pass | |
| `answerMessage.ts` | Pass | Pass | Pass | Pass | |
| `userActionFormStore` | Pass | Pass | Pass | Pass | |

## Existing Capability / Subsystem Reuse Verdict

| Need / Concern | Checked | Decision Sound | New Piece Justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Card, details, external link, node names | Pass | Pass | N/A | Pass | |
| Which request is the form | Pass | Pass | Pass: a row component can't hold a rule over two rows | Pass | `requestRow` answers both questions from one reading of the rows |

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds | Problem |
| --- | --- | --- | --- | --- |
| Finished request | `ToolCallIndicator` | One owner | Pass | |
| What was asked; one-line text | `parseUserActionRequest`; `getToolDisplaySummary` | One owner | Pass | |
| "Open", and "he can answer it now" | both in `activeContextStore.openRequestId` | "Open is the node's fact" | Fail | AR-006: two facts under one name |
| Shown as a form; place and focus of a swap | form store; `useRequestInFeed` | Separate owners | Pass | |
| A question's answer now | `requestAnswers.ts` | One owner | Pass | |
| When a draft ends | delivery, list message, form store: one case each | One owner per case | Pass for the owners | The condition of the third case is AR-006 |

## Dependency Graph Verdict

Module graph: `scripts/module-cycles/check.mjs`, base `b9ed6cb434` against the same commit with stub files and the planned imports of SR-032. Exit 0, no new folder pair. Its two notes are the new folder `components/userAction`; the design accepts them with a reason.

The planned graph is explicit: `Pass`.

| Common Dependency Break | Adds Or Extends | Evidence | Cause And Move | Verdict |
| --- | --- | --- | --- | --- |
| Cycle between modules | No | Exit 0 | The moves of AR-003 are in Dependency Rules and the file mapping | Pass |
| Edge against a spine | No | | | Pass |
| Lower module depends on a feature | No | `stores` -> composables and `utils` -> `utils/userActionRequests` are forbidden by name | | Pass |
| Boundary bypass | No | | | Pass |
| Hidden dependency | No | `configureRequestUserAction` stays: set once, throws when missing | | Pass |
| Unused or missing edge | No | | | Pass |

Claims about imports: `N/A`

## Interface Boundary Verdict

| Interface | Subject | Responsibility | Identity | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `ask` -> `{ requestId, replaced }` | Pass | Pass | Pass | Low | Pass |
| `partsToSend(request, draft, t, scope)` | Pass | Pass: "all" is Send, "own" is a chat message | Pass | Low | Pass |
| `formRequestId`, `settling` | Pass | Pass | Pass | Low | Pass |
| `openCallDetails`, `openCallId` | Pass | Pass: Back after a reload has its parent | Pass | Low | Pass |

Empty indirection: `Pass`

## Subsystem / Capability-Area Allocation Verdict

| Area | Allocation | Decision | Right Owners | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Contract, server tool, exposure, web | Pass | Pass | Pass | Pass | |

## Reusable Owned Structures Verdict

| Structure | Need Evaluated | File Choice | Ownership | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `AskedRequest`, `AddressText`, `RecommendedMark`, `useAddressReach` | Pass | Pass | Pass | Pass | |

## Shared Structure Tightness Verdict

| Structure | One Meaning | Redundant Removed | Overlap Controlled | Core / Variant | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `UserActionRequest`, `AnswerPart`, `RequestDraft` | Pass | Pass: no copied recommendation, no "touched" list | Pass | N/A | Pass | |

Derived consumers listed with a decision: `Pass`. One name per concept: `Pass`

## File Responsibility Mapping Verdict

| File | Singular | Right Owner | Re-Tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| All files of the mapping | Pass | Pass | Pass | Pass | The icons the form needs are already in `phone-icon-bundle.json` |

## Subsystem / Folder / File Placement Verdict

| Item | Clear | Folder Matches | Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| New store, composable, components | Pass | Pass | Low | Pass | |

## Removal / Decommission Completeness Verdict

| Item | Named | Replacement | Scope | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Gray line, `askedLine`, `asked.*`, `review_files`, automatic add | Pass | Pass | Pass: a search finds no other user | Pass | |

## Legacy / Backward-Compatibility Verdict

| Area | Exists? | Clean Cut | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Old action name, automatic exposure | No | Pass | Pass | |

## Change / Refactor Safety Verdict

| Area | Sequence | Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| Contract, server, web, docs | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed | Present | Bad Shape | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Answer text, exposure, own answers | Yes | Pass | Pass | Pass | |

## Design Walk Verdict

`Fail`. Every walk of a second request passes now: list before the row, while he types, while his answer or his chat message travels, delivered or not, chat not on the screen, a run on another node, focus in either place. For a run on another node the new rule
is safe too: its chat keeps its rows when he leaves it, a new snapshot replaces them in one step (`W/services/agentStreaming/agentStreamSnapshotApplication.ts:36-55`), and only a person's message can wait there (`userMessageProjection.ts:108`).

One walk does not pass, a single request in the chat of an Org's agent:

| Step | What the design gives | What he sees |
| --- | --- | --- |
| 1. He has picked another choice than the recommended one and typed an answer. The connection drops | `openRequestId` becomes empty; the list still holds A | - |
| 2. | Row 1: "O none -> F goes at once". Then: "each entry whose request is neither F nor O and has nothing on its way" ends | The form becomes a card. His typed words stand in the message box, his picks are gone |
| 3. The connection returns; `openRequestId` is A again | Row 3: after 500 ms A stands as a form, with a new draft | A form that looks untouched: the recommendations are picked again. "Send" sends them |

## Material Premise Validation (Only When Needed)

### MP-001: the connection of an Org's chat is lost while a request is open

- Related approved requirement or established contract: UC-006 ("As in autobyteus-1016", passing through), REQ-014
- Relevant use case(s): UC-006, UC-011
- Initiating basis kind: `Operational`
- Independent product-supported trigger: the network of the phone or the computer drops, or the node restarts, while the chat of an Org's agent is on the screen. The product supports it: the stream recovers by itself (`agentOrgStreamingService.ts:131-145`, `attemptTransparentRecovery`)
- Production path: `socket.onclose` -> `context.requireReopen` sets `phase = 'reopen_required'` (`:138`; `agentOrgExecutionContext.ts:279-282`) -> the target stays (`:135`), `accessFor` says `read_only` (`agentOrgContextsStore.ts:313-321`) -> `openRequestId` is `null` (`activeContextStore.ts:284`) -> DS-006 row 1
- Lifecycle state reached: O is none, A is listed and open. Consequence: as walked above. Today the entry stays in `userActionAnswersStore`, so the form returns with his answers
- Reachability: `Reachable`, read from the code, not run

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Fail`

## Findings

### AR-006: a request that is still open counts as closed while an Org's chat can't take a message

- Type: `Design Impact`. Severity: `High` (preserved behavior breaks on a supported path); lowers category 5
- Protects: UC-006 (preserved), UC-011, REQ-014, AC-014. Scope: `Within Approved Scope`. Changes approved behavior: `No`. Premise: MP-001
- Problem: the overlap check says "Open is the node's fact (`activeContextStore.ts:282`)". That line holds two facts: the request is listed, and the run can take a message now. `openRequestId` is `null` whenever the target is `read_only`, and for an Org's agent that is so
  (`agentOrgContextsStore.ts:313-321`) while its connection returns, while the Org is being stopped or its settings are saved, and while a message to that agent is on its way. Until now this only hid the form. SR-032 lets the same value end a draft, so his picks are lost, his words move
  to the message box, and the form comes back with the recommendations picked, as if he had never touched it.
- Two smaller effects of the same cause:
  1. While his answer to an Org's agent travels, O is none, so row 1 ("any") comes before row 5: the form goes at once, and "Sending…" is never seen. If the connection was lost, `sending` ends with O still none, and the draft is taken as replaced.
  2. When O returns, row 3 may read A as "new" and let him wait 500 ms for a form he already had.
- Required update: in DS-006 let F and the end of a draft follow whether the request is open, not whether he can answer now. For a run of this node that is the list: `userActionRequestsStore.requests`, by run, which the form store then reads. "Replaced" is: the entry's request is no
  longer listed, or another one of its run is. While A is listed and `openRequestId` is empty, its draft stays, and A does not come back as a new request. `openRequestId` stays what `submit` and a chat message compare with. Whether the form stays on the screen meanwhile or
  goes and returns as today is yours to say; nothing he entered may change. For a run on another node the rule of the rows is right as it is.
- In the same table: `applyMessage` ends a draft at the list message when its run has no other request; the design walk says "the draft waits for the outcome" when something of his is on its way. Say which holds (the entry with `sending` stays).
- Add the walk "connection lost and back with a half-filled form, chat of an Org's agent", and the test for it.
- Proportionate: one other source for one condition; no new piece.
- Recommended recipient: `/solution_designer`

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 10 | carried from ARCH-REV-001 |
| 2 | `Data Contract And Persisted Data` | 10 | |
| 3 | `Data-Flow Spines` | 10 | |
| 4 | `Boundary Encapsulation` | 10 | carried from ARCH-REV-001 |
| 5 | `Ownership Overlap And Reuse` | 7 | AR-006 |
| 6 | `Dependency Graph` | 10 | |
| 7 | `Interface Boundaries` | 10 | carried from ARCH-REV-001 |
| 8 | `Shared Structures` | 10 | carried from ARCH-REV-001 |
| 9 | `Owner-To-File Mapping` | 10 | |
| 10 | `Removal And Legacy` | 10 | carried from ARCH-REV-001 |
| 11 | `Design Walk` | 10 | (the failing walk is AR-006) |

Overall: 9.7 / 10

## Classification

`Design Impact`

## Recommended Recipient

`/solution_designer`

## Residual Risks

Suggestions; none has to be answered:

- Row 5: how the form store learns "delivered" is only implied (the entry is gone when `sending` ends). A sentence helps, because `draftOf` makes a new entry when a form still asks for it.
- With `forgetPeerRequest` gone, the ID of an answered request of another node stays in `answeredHere` until the node changes. A few bytes; `requests.spec.ts:47-51` expects it gone and has to change.
- `UserMessage` tells "Send" from "beside a chat message" by whether there are words of his. A message that has only a skill tag and no words would list "No answer" lines.
- FU-005: a function in `toolCardPresentation.ts` that only tests use.
- As the design says: whether agents ask too often or in their reply is known only from AC-009.

## Latest Authoritative Result

- Review Decision: `Fail`
- Material-Premise Gate: `Pass`
- Score: overall 9.7 / 10; category 5: 7 (AR-006); all others 10
- Notes: only DS-006, "When a draft ends" and the overlap row on "Open" need a third look
