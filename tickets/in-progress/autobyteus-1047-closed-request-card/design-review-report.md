# Design Review Report: closed request card, `review` with links, recommended answers, an opt-in tool

**Result: Pass, 10 / 10, no open finding.** AR-006 is resolved: "open" now follows the node's list, or the chat's rows for a run on another node, and an Org's chat that can't take a message keeps the form with all he entered. AR-001 to AR-005 stay resolved.
The package is ready for implementation. Two hints for it stand under Residual Risks.

`T` = this ticket's folder. `S` = `autobyteus-server-ts/src`, `W` = `autobyteus-web`. "The first form" is request A, "the second" is request B.

## Review Round Meta

- Upstream Requirements Doc: `T/requirements-doc.md` (approved; content of SR-031)
- Upstream Investigation Notes: `T/investigation-notes.md`
- Upstream Solution Revision Record: `T/solution-revision-record.md`
- Reviewed Design Spec: `T/design-spec.md` (SR-033)
- Supplemental Task Artifacts Reviewed: `T/tool-text.md`; the Product Team's `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/closed-request-card-1047/ui-ux-spec.md` (text, not every picture); `T/evidence/real-calls.md`; `T/follow-ups.md`; `T/handoffs/solution-to-architecture-review.md`
- Relevant Solution Revision IDs: SR-033 (before it SR-031, SR-032)
- Architecture Review Revision Record: `T/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: ARCH-REV-003
- Current Review Round: 3
- Trigger: the Solution Designer's handoff of SR-033, which answers AR-006
- Prior Review Round Reviewed: 2 (ARCH-REV-002)
- Latest Authoritative Round: 3
- Current-State Evidence Basis: branch `codex/autobyteus-1047-closed-request-card` at `ac5d771386`; its product code is that of the base `f942368f1d`. The cited code was read at its lines. The planned imports were tried in a throwaway clone (deleted). No product test was run. Reviewed again in this round: DS-006, "When a draft ends", ownership of "open", the file mapping of `activeContextStore` and `useUserActionCard`, the design walk. The rest is carried from ARCH-REV-001 and ARCH-REV-002; the design did not change there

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
- Statements about existing code, opened at their lines: true

| UC ID | UC Status | Alignment | Trigger And Evidence | Spines / Outcome | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 one request | Changed | Pass | Pass | Pass | Confirmed | |
| UC-001 two in a row | Changed | Pass | Pass | Pass | Confirmed | |
| UC-002 | Changed | Pass | Pass | Pass | Confirmed | |
| UC-003, 004, 005 | Changed / passing | Pass | Pass | Pass | Confirmed | |
| UC-006 | Passing through | Pass | Pass | Pass | Confirmed | |
| UC-007, 008, 009 | New / changed | Pass | Pass | Pass | Confirmed | |
| UC-010 | Changed | Pass | Pass | Pass | Confirmed | |
| UC-011 | Changed | Pass | Pass | Pass | Confirmed | |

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
| D the draft | Pass: an entry means "his" | Fields pass, with the run ID and the new `sending`. "Open" and "replaced" follow the list | Pass | Pass | Pass | Pass |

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
| DS-006 | Bounded local | Pass | Pass: eight rows, the first that fits holds; a row counts when its call has returned | Pass | Pass | Pass | Pass | Pass | Pass |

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
| "Open"; "he can answer it now" | `activeContextStore.openRequestId`; the target's `access` | Separate owners | Pass | The `read_only` condition leaves `openRequestId`; the form's buttons read `access` |
| Shown as a form; place and focus of a swap | form store; `useRequestInFeed` | Separate owners | Pass | |
| A question's answer now | `requestAnswers.ts` | One owner | Pass | |
| When a draft ends | delivery, list message, form store: one case each | One owner per case | Pass | With something of his on its way the list message leaves the draft to `deliver` |

## Dependency Graph Verdict

Module graph: `scripts/module-cycles/check.mjs`, base `b9ed6cb434` against the same commit with stub files and the planned imports of SR-032 (run in round 2). SR-033 adds no import and changes no product code, so the result holds. Exit 0, no new folder pair. Its two notes are the new folder `components/userAction`; the design accepts them with a reason.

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

`Pass`. Every walk of a second request passes: list before the row, while he types, while his answer or his chat message travels, delivered or not, chat not on the screen, a run on another node, focus in either place.
For a run on another node the rule of the rows is safe: its chat keeps its rows when he leaves it, a new snapshot replaces them in one step (`W/services/agentStreaming/agentStreamSnapshotApplication.ts:36-55`), and only a person's message can wait there (`userMessageProjection.ts:108`).

A single request in the chat of an Org's agent, walked again:

| Step | What the design gives | What he sees |
| --- | --- | --- |
| 1. A changed pick and typed words in the form; the connection drops | A stays listed, so O = A and F = A (row 6). `access` is `read_only` | The same form; its buttons wait, he can go on filling it in |
| 2. The connection returns; the Org's view is built anew | O and F are unchanged; the draft belongs to the request, not to the view | The same form with all he entered; Send works again |
| 3. He presses Send and the connection drops | Row 1 until the outcome | "Sending..." |
| 4a. Not delivered, A still listed | Row 6 | His form with the notice |
| 4b. Not delivered, but the list has no request of the run any more | `deliver` ends the draft; row 2 or 3 | The card; nothing reaches the message box |
| 4c. Delivered | `deliver` ends the draft; row 2 | The card and his message |

A message from the message box needs a target that can take one (`activeContextStore.ts:328`), so the wider `openRequestId` lets nothing more through there.

## Material Premise Validation (Only When Needed)

### MP-001: the connection of an Org's chat is lost while a request is open

- Related approved requirement or established contract: UC-006 ("As in autobyteus-1016", passing through), REQ-014
- Relevant use case(s): UC-006, UC-011
- Initiating basis kind: `Operational`
- Independent product-supported trigger: the network of the phone or the computer drops, or the node restarts, while the chat of an Org's agent is on the screen. The product supports it: the stream recovers by itself (`agentOrgStreamingService.ts:131-145`, `attemptTransparentRecovery`)
- Production path: `socket.onclose` -> `context.requireReopen` sets `phase = 'reopen_required'` (`:138`; `agentOrgExecutionContext.ts:279-282`) -> the target stays (`:135`), `accessFor` says `read_only` (`agentOrgContextsStore.ts:313-321`) -> `openRequestId` is `null` (`activeContextStore.ts:284`) -> in SR-032, DS-006 row 1
- Lifecycle state reached: in SR-032 O was none while A was open, and the draft ended. In SR-033 O stays A
- Reachability: `Reachable`, read from the code, not run

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`

## Findings

None open. AR-001 to AR-006 are resolved; `architecture-review-revision-record.md` names the evidence for each.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 10 | carried from ARCH-REV-001 |
| 2 | `Data Contract And Persisted Data` | 10 | |
| 3 | `Data-Flow Spines` | 10 | |
| 4 | `Boundary Encapsulation` | 10 | carried from ARCH-REV-001 |
| 5 | `Ownership Overlap And Reuse` | 10 | |
| 6 | `Dependency Graph` | 10 | carried from ARCH-REV-002 |
| 7 | `Interface Boundaries` | 10 | carried from ARCH-REV-001 |
| 8 | `Shared Structures` | 10 | carried from ARCH-REV-001 |
| 9 | `Owner-To-File Mapping` | 10 | |
| 10 | `Removal And Legacy` | 10 | carried from ARCH-REV-001 |
| 11 | `Design Walk` | 10 | |

Overall: 10 / 10

## Classification

`N/A` (Pass)

## Recommended Recipient

`/implementation_engineer`

## Residual Risks

Suggestions; none has to be answered:

- For implementation, DS-006 row 2: "its draft has ended" must not be read as "there is no entry". A form's entry is made only when the form is first drawn (`draftOf`), so in the moment after F gets a value there is none yet, and the form would go again. Read it from the delivery, or make the entry together with F.
- For implementation, "its buttons wait" while the target is `read_only`: Enter in the last field also sends (`useUserActionCard.ts`, `goOn` -> `submit`), so the condition belongs in `busy`, which `submit` checks, not only on the buttons.
- With `forgetPeerRequest` gone, the ID of an answered request of another node stays in `answeredHere` until the node changes. A few bytes; `requests.spec.ts:47-51` expects it gone and has to change.
- `UserMessage` tells "Send" from "beside a chat message" by whether there are words of his. A message that has only a skill tag and no words would list "No answer" lines.
- FU-005: a function in `toolCardPresentation.ts` that only tests use.
- As the design says: whether agents ask too often or in their reply is known only from AC-009.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10 / 10; no category below 10
- Notes: the two hints for implementation under Residual Risks are not conditions
