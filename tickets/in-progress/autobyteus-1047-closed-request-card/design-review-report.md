# Design Review Report: closed request card, `review` with links, recommended answers, an opt-in tool

**Result: Fail, 9.2 / 10 (Design Impact).** The tool's contract, the opt-in rule, the answer text, the phone's details and the removals are sound. What has to change is the moment when a second request replaces the first (AR-001, AR-002, AR-004),
and three imports that close new folder cycles, which the project's gate refuses (AR-003). All four fixes are small. No requirement, no word of `tool-text.md` and nothing in the UI specification has to change.

`T` = this ticket's folder. `S` = `autobyteus-server-ts/src`, `W` = `autobyteus-web`. "The first form" is request A, "the second" is request B.

## Review Round Meta

- Upstream Requirements Doc: `T/requirements-doc.md` (SR-031, approved)
- Upstream Investigation Notes: `T/investigation-notes.md`
- Upstream Solution Revision Record: `T/solution-revision-record.md`
- Reviewed Design Spec: `T/design-spec.md` (SR-031)
- Supplemental Task Artifacts Reviewed: `T/tool-text.md`; the Product Team's `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/closed-request-card-1047/ui-ux-spec.md` (text, not every picture); `T/evidence/real-calls.md`; `T/follow-ups.md`; `T/handoffs/solution-to-architecture-review.md`
- Relevant Solution Revision IDs: SR-031
- Architecture Review Revision Record: `T/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: ARCH-REV-001
- Current Review Round: 1
- Trigger: the Solution Designer's handoff of SR-031
- Prior Review Round Reviewed: none
- Latest Authoritative Round: 1
- Current-State Evidence Basis: branch `codex/autobyteus-1047-closed-request-card` at `9e88cb009b`; its product code is that of the base `f942368f1d`. The cited code was read at its lines. The planned imports were tried in a throwaway clone (deleted). No product test was run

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
- Statements about existing code, opened at their lines: true, except that the row search of `useShownOpenRequest` does not answer the question DS-006 asks (AR-001)

| UC ID | UC Status | Alignment | Trigger And Evidence | Spines / Outcome | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 one request | Changed | Pass | Pass | Pass | Confirmed | |
| UC-001 two in a row | Changed | Pass | Pass | Fail | Needs Correction | AR-001, AR-002, AR-004 |
| UC-002 | Changed | Pass | Pass | Pass | Confirmed | |
| UC-003, 004, 005 | Changed / passing | Pass | Pass | Pass | Confirmed | |
| UC-006 | Passing through | Pass | Pass | Pass | Confirmed | |
| UC-007, 008, 009 | New / changed | Pass | Pass | Pass | Confirmed | |
| UC-010 | Changed | Pass | Pass | Pass | Confirmed | |
| UC-011 | Changed | Pass | Pass | Pass for one form; the replaced form shares AR-002 | Confirmed | |

**Your question on the opt-in tool: is there another way a runtime gets it?** I found none. `buildRuntimeAgentToolExposure` is the only place that sets the flag. `resolveAutoByteusAgentTools` is the only place that creates the tool for a native run, with or without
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
| D the draft | Pass: an entry means "his" | Fields pass. How long a draft lives is AR-002 | Pass | Pass | Pass | Pass |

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
| DS-006 | Bounded local | Pass | Fail: its event "B's row is there" is taken from a search that means something else | Pass | Pass | Pass | Pass | Pass | Fail (AR-001) |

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
| Which request is the form | Pass | Pass | Pass: a row component can't hold a rule over two rows | Pass | The search it reuses is AR-001 |

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds | Problem |
| --- | --- | --- | --- | --- |
| Finished request | `ToolCallIndicator` | One owner | Pass | |
| What was asked; one-line text | `parseUserActionRequest`; `getToolDisplaySummary` | One owner | Pass | |
| Open, and shown as a form | `activeContextStore`; form store | Separate owners | Pass | |
| A question's answer now | `requestAnswers.ts` | One owner | Pass | |
| **When a form's draft ends** | `userActionRequestsStore.ts:15-25` ends it at the list message; DS-006 lets the form stand longer | Not in the check | Fail | AR-002 |

## Dependency Graph Verdict

Module graph: `scripts/module-cycles/check.mjs`, base `9e88cb009b` against the same commit with stub files and all planned imports. Exit 1: 5 lines, three folder pairs (two are listed at two depths). See AR-003.
The base has 217 pairs at depth 2; the change must not add to them. With the moves of AR-003 tried in the same clone: exit 0, no new pair.

The planned graph is explicit: `Pass`.

| Common Dependency Break | Adds Or Extends | Evidence | Cause And Move | Verdict |
| --- | --- | --- | --- | --- |
| Cycle between modules | Yes | Three new pairs | AR-003 | Fail |
| Edge against a spine | No | | | Pass |
| Lower module depends on a feature | Yes, part of the cycles | `stores` -> a composable; `utils` -> `utils/userActionRequests` | AR-003 | Fail |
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
| `AskedRequest`, `AddressText`, `RecommendedMark`, `useAddressReach` | Pass | Pass; the folder of the three components moves with AR-003 | Pass | Pass | |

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
| New store, composable, components | Pass | Pass, apart from AR-003 | Low | Pass | |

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

`Fail`. My walks of UC-002 to UC-011, their refusals, a run on another node, a reload on the phone's details and an answer sent beside a chat message pass. The walk of a second request while the first form stands does not:

| Step | What the design gives | What he sees |
| --- | --- | --- |
| 1. He types in A. The agent calls again; B's row is there, still running | The row search already says "shown" | - |
| 2. The list arrives: A gone, B new | The words of A are taken, its draft is deleted; `formRequestId` becomes B | A turns into a card. B has no form yet: it is a running card (AR-001) |
| 2b. The same with a correct row condition | A's form stays until B's row, but its draft is gone | His text vanishes from the form in front of him; what he types now is lost (AR-002) |
| 3. B's result arrives over the chat's stream | B's form stands; its half second has begun at step 2 | Send may take a tap at once |

## Material Premise Validation (Only When Needed)

None. "An agent asks again while the form is open" is AC-011, and that the list and the chat arrive separately is the design's own basis of DS-006.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Fail`

## Findings

### AR-001: "B's row is there" is taken from a search that already says yes while the call is running

- Type: `Design Impact`. Severity: `Medium`; lowers category 3
- Protects: REQ-011, REQ-014, AC-011, UC-001 (UI specification TR-003, TR-020). Scope: `Within Approved Scope`. Changes approved behavior: `No`
- Problem: DS-006 swaps the forms when "B is open and its row is there", and the Reuse Check, the Dependency Rules and the file mapping give it the row search of `useShownOpenRequest`. That search answers another question ("must an earlier page be loaded?"): it
  returns `shown` for any `request_user_action` call without a result that has not ended (`W/composables/userActionRequests/useShownOpenRequest.ts:14-19`). But B can stand as a form only when its result is there: `askedUserActionOf` needs `success` and the
  request ID (`askedUserAction.ts:8-10`), and `ToolCallSegment.vue` shows `UserRequestSegment` only then.
- When it shows: in the usual order. `ask` tells the list before it returns, and only then does the tool's result travel through the runtime to the chat. In between, the call is running, so the search says yes: A's form goes, no form stands, and the chat jumps, which is
  what the row condition was made to prevent. `settling` starts at the same wrong moment, so part or all of the half second is over when B's form appears. The same holds for an opened chat whose rows load after the list.
- Required update: say in DS-006 which row counts: the row whose call resolved to this request ID. Use it for the swap and for the start of `settling` ("a form appears" is the moment its row can show it). Keep the looser search where it is, for loading earlier pages.
- Proportionate: one more precise condition; no new piece.
- Recommended recipient: `/solution_designer`

### AR-002: the first form's draft is deleted while the first form still stands

- Type: `Design Impact`. Severity: `High` (typed words are lost on a supported path, against REQ-011); lowers category 5
- Protects: REQ-011, AC-011, UC-001. Scope: `Within Approved Scope`. Changes approved behavior: `No`
- Problem: two owners decide when a draft ends. `userActionRequestsStore` ends it at the list message: it "tells the answers store of a replacement before it forgets", and `forget` deletes the entry (`W/stores/userActionRequestsStore.ts:15-25`). DS-006 lets A's form stand
  after that, until B's row is there or until A's answer has an outcome. The form reads its draft through `draftOf`, which makes a new, empty entry when none is there (`userActionAnswersStore.ts:8-13`; `useUserActionCard.ts:45`). So:
  1. His text and picks vanish from A's form in front of him, and untouched recommendations come back in their place.
  2. What he types from then until the swap goes into the new entry. Nobody takes it to the message box and nobody deletes it, because A is no longer in the received list.
  3. With A's answer on its way, the form loses "Sending…" and his answers at the list message. And the store can't yet know whether the words belong in the message box: that depends on the outcome.
- Required update: give the end of a replaced draft one owner and one moment. A workable order: at the list message the entry stays and is only marked as replaced; when the form store takes A's form away, the entry's own words go to the message box and the entry is
  deleted in that same step. With an answer on its way, the outcome decides: delivered, the entry is deleted; not delivered, its words are handed over. A chat that is not on the screen does this when it is opened again. For a run on another node the same step replaces the
  `watchEffect` in `UserRequestSegment.vue`; say there that a request followed by his own message was answered and hands over nothing. Then check whether "words that wait for each run" is still needed beside the marked entry.
- Proportionate: it moves one deletion to the owner of the swap and may remove a second store of words.
- Recommended recipient: `/solution_designer`

### AR-003: the planned imports close three new folder cycles

- Type: `Design Impact`. Severity: `Medium`; lowers category 6
- Protects: AC-006 (the existing checks pass) and REQ-001, REQ-004, REQ-011, whose code these are; TESTING.md: "A nonzero exit blocks acceptance." Scope: `Within Approved Scope`. Changes approved behavior: `No`
- Evidence: the check with the planned imports, exit 1:

| New pair | New edge | Edge that exists | Cause | Move (tried: exit 0) |
| --- | --- | --- | --- | --- |
| `stores` <-> `composables/userActionRequests` | `userActionFormStore` -> `useShownOpenRequest` | the composables -> their stores | The row search is a pure reading of a chat's rows and stands in a composable that also needs the store | The search goes to `utils/userActionRequests/askedUserAction.ts`, where `requestOpenInChat` already reads the same rows; store and composable import it |
| `utils` <-> `utils/userActionRequests` | `toolDisplaySummary.ts` -> `askedUserAction.ts` | `askedUserAction.ts` -> `utils/toolResultRecord.ts` | The summary needs only the arguments, not the call's result | `toolDisplaySummary.ts` calls the contract's `parseUserActionRequest` itself; it already imports that package |
| `components/conversation` <-> `components/mobile` | `MobileActivityDetail.vue` -> `conversation/userAction/AskedRequest.vue` | `DelegationLaunchRow.vue:45` -> `mobile/newRun/MobileChoiceSheet.vue` | The request written out is not part of the chat: the phone's details and Activity show it | `AskedRequest.vue`, `AddressText.vue` and `RecommendedMark.vue` go into a folder of their own beside the shells, such as `components/userAction/` |

- Required update: Dependency Rules, file mapping, folder check and design walk ("dependencies: Pass") with these moves or others that end at exit 0.
- Proportionate: three placements before any code exists. Found later, the gate stops the ticket at implementation or delivery.
- Recommended recipient: `/solution_designer`

### AR-004: nobody owns the focus when one form replaces another

- Type: `Design Impact`. Severity: `Medium`; lowers category 11
- Protects: REQ-011, AC-011 (UI specification TR-003 and "Accessibility": the new form takes the focus as a whole when he was in the first one; in the message box he stays there; the phone's keyboard closes). Scope: `Within Approved Scope`. Changes approved behavior: `No`
- Problem: the design says only that the focus does not go into the new form's fields. Whether he was in the first form can be known only before it goes, and the second form belongs to another row, so neither row can carry it over. That is the reason the design gives for a store of the
  swap, but the store's entry and the file mapping leave the focus out. Built as written, the focus falls to the page and Tab starts at the top.
- Required update: name the owner that notes "he was in the first form" before the swap and the one that focuses the new form afterwards, beside the place of the swap in `useRequestInFeed`.
- Proportionate: one line in the ownership map and one in the file mapping.
- Recommended recipient: `/solution_designer`

### AR-005: "D-1", "D-3", "D-6" and "D-7" are named but not defined

- Type: `Design Impact`. Severity: `Low`; lowers category 11
- Protects: UC-001, UC-010 (the decisions these labels stand for). Scope: `Within Approved Scope`. Changes approved behavior: `No`
- Evidence: the Evidence table (`design-spec.md:39-47`) and the handoff cite them; no section has these labels.
- Required update: name the section instead (DS-005, Data Contract B, DS-006).
- Recommended recipient: `/solution_designer`

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 10 | |
| 2 | `Data Contract And Persisted Data` | 10 | |
| 3 | `Data-Flow Spines` | 8 | AR-001 |
| 4 | `Boundary Encapsulation` | 10 | |
| 5 | `Ownership Overlap And Reuse` | 7 | AR-002 |
| 6 | `Dependency Graph` | 8 | AR-003 |
| 7 | `Interface Boundaries` | 10 | |
| 8 | `Shared Structures` | 10 | |
| 9 | `Owner-To-File Mapping` | 10 | |
| 10 | `Removal And Legacy` | 10 | |
| 11 | `Design Walk` | 8 | AR-004, AR-005 |

Overall: 9.2 / 10

## Classification

`Design Impact`

## Recommended Recipient

`/solution_designer`

## Residual Risks

Suggestions; none has to be answered:

- DS-006, "delivered -> none": the node keeps B open when his message was already waiting before B was asked (`queuedAtAsk`, `user-action-requests.ts`). Then B is still open with no form. "Delivered -> no form; if B is still open, as for a new request" covers it.
- DS-006, "chat just opened" and "a new open request": after a page reload the list can arrive after the chat is open. As written, his form then waits half a second. Harmless; the UI specification wants it at once.
- `UserMessage` tells "Send" from "beside a chat message" by whether there are words of his. A message that has only a skill tag and no words would list "No answer" lines.
- FU-005: a function in `toolCardPresentation.ts` that only tests use.
- As the design says: whether agents ask too often or in their reply is known only from AC-009.

## Latest Authoritative Result

- Review Decision: `Fail`
- Material-Premise Gate: `Pass`
- Score: overall 9.2 / 10; category 3: 8 (AR-001); category 5: 7 (AR-002); category 6: 8 (AR-003); category 11: 8 (AR-004, AR-005)
- Notes: the exposure, contracts A to D as shapes, the phone's details and the removals need no second look unless they change
