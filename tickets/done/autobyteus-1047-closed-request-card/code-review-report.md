# Code Review Report — autobyteus-1047

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (approved, SR-031)
- Investigation Notes Reviewed As Context: `investigation-notes.md`
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md` (SR-033)
- Supplemental Task Artifacts Reviewed As Context: `tool-text.md` (binding); Product Team UI specification, revision 4 (`autobyteus-web-design/tickets/done/closed-request-card-1047/ui-ux-spec.md`) and its reference form; `follow-ups.md`; `evidence/`
- Relevant Solution Revision IDs: SR-031, SR-033
- Design Review Report Reviewed As Context: `design-review-report.md`
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-003
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-001, IR-002
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-002`
- Current Review Round: 2
- Review Scope: `Targeted Delta Review`
- Review Scope Evidence (round >1): `git diff 5358fac3aa a8c6d1ba56` changes only `useUserActionCard.ts` (`pick`, `clear`, `restore`) and `card.spec.ts`, the place of both findings. No shared interface, data shape or spine changed. All other results are carried from CRR-001.
- Trigger: implementation engineer, IR-002 ready for the delta review of CR-001 and CR-002
- Prior Review Round Reviewed: 1 (CRR-001, Fail)
- Latest Authoritative Round: 2
- Failure-origin and delivery fields: N/A

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: confirmed. One shared contract reaches every runtime, saved requests and two shells; no correction.

## Review Scope

- Round 2: the local fix `a8c6d1ba56` and evidence IMP-10–12.
- Round 1, changed implementation and behavior reviewed: commit `36a4cf866b` against `ac5d771386`: contract and its built `dist/`, tool text and execution, exposure flag and native guard, MCP note, journal, request store; form timing, drafts, sending, feed place and focus, form, sent answers, card, Activity, phone details, addresses, messages, docs, glossary, catalog.
- Files / areas reviewed: all 40 changed source files, all changed tests, the changed documents, evidence IMP-01–09 and six of its pictures.
- Explicit exclusions: live providers, paired phone and E2E files (API/E2E owns them); release.

## Use Cases And Behavior Basis

- Approved requirements basis understood: REQ-001–014, AC-001–014.
- Design spec's use cases and production paths verified against the implementation: yes, DS-001–006.
- Design review report and round confirmed: ARCH-REV-003, Pass; AR-001–006 resolved.
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior, if any: none
- Remaining material ambiguity, if any: none

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Supported Behavior Evidence |
| --- | --- | --- | --- |
| UC-001 | Confirmed | `userActionFormStore` opens a standing request at once, waits 500 ms for a first live one, swaps at once when the second row stands, and holds the form while `sending`. `UserRequestSegment` shows the form or the ordinary card. `useRequestInFeed` keeps place and focus. `user-action-requests.ts` reads `replaced` inside its serialized change. | |
| UC-002 | Confirmed | `answerMessage` marks a left-out answer; `UserMessage` numbers by place and hides omissions beside other words | |
| UC-003 | Confirmed | `ToolCallIndicator` → `openCallDetails` → `MobileActivityDetail` over the mounted chat; Back after a direct entry returns to the chat; the iPad pane contains it (its transform is the containing block) | |
| UC-004, UC-005 | Confirmed | `ActivityFeed` reveals the highlighted call on mount, tall calls at their top; both details use `AskedRequest` | |
| UC-006 | Confirmed | `deliver` owns `sending` and ends the draft; Org `read_only` keeps the form and blocks only Send | |
| UC-007, UC-008 | Confirmed | `review` with links, files or both; `AddressText` and `useAddressReach` name the node instead of a dead link | |
| UC-009 | Confirmed | `description` on `review` and `other`, 300 characters | |
| UC-010 | Confirmed | `requestUserActionEnabled` = selected by agent or Team, in a user chat, not an application; MCP adapter, note, AGY eager list and native resolver read this one flag; an application's own tool of the name keeps its route | |
| UC-011 | Confirmed | The recommendation is derived, never copied; Send sends it, a chat message leaves untouched ones out. A click on the recommended choice makes it his answer; "Use recommended" gives the field the focus on the computer | |

## Supported Product Scenario And Reachability Gate

| Scenario ID | Related Use-Case / Contract IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Supported Entry Surface / Event | Scenario Shape | Forward Production Path / Lifecycle | Expected Outcome / Consequence | Independent Evidence | Scenario Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-011, REQ-014, AC-014, Data Contract D | User | The user | He agrees with the recommended choice, and wants to add something in his own words | The open form, then the message box | Normal | click → `clickChoice` → `pick(…, keep)`; message box → `activeContextStore.send` → `partsToSend('own')` | His pick goes with the message | UI spec, "Did not touch" and TR-019: "What he picked … himself counts"; design spec, Data Contract D | Supported Normal Scenario | Use |
| S-2 | UC-011, UI spec TR-018 | User | The user on a computer | He emptied the field and takes the recommendation back | "Use recommended", by mouse or Tab and Enter | Normal | `restore` removes the entry; the button leaves the page | He goes on in the form | UI spec, Accessibility: Tab reaches "Use recommended"; TR-018 excepts only the phone's keyboard; the reference focuses the field on the computer | Supported Normal Scenario | Use |
| S-3 | UC-001, DS-006 | System | The agent | Two calls in a row, first arrival, in-flight answer, another device, peer run, Org reconnect | List message, chat rows, delivery outcome | Normal | `userActionFormStore` | DS-006 rows 1–8 | Design spec, ARCH-REV-003 | Supported Normal Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Reality Check | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-1 | A click on the recommended choice, already picked, records nothing | S-1 | A person who clicks his choice, as in any form, and then writes to the agent instead of pressing Send. No coincidence needed. | The agent gets `(no answer)` for a question he answered, or no answers block at all; his pick is not under "You". Nothing on screen shows him that it was lost. | Probe on the mounted form: `draft.answers` `{}`, parts to send `[]` | `Promote` | This ticket | CR-001, resolved in IR-002 |
| C-2 | After "Use recommended" on the computer nothing has the focus | S-2 | A person who works with the keyboard, or clicks it and wants to go on or edit | The button leaves the page with the focus: Enter no longer goes on, typing does nothing until he enters the field again | Probe: `document.activeElement` is `BODY` | `Promote` | This ticket | CR-002, resolved in IR-002 |
| C-3 | "Show" is now disabled while something is on its way or an Org reconnects | UC-006 | He would open the computer within those moments | A pause of moments; nothing is lost | `RequestCard.vue`, `:disabled="card.busy"` | `Reject` | | No consequence worth a change. The reference does not disable it. |
| C-4 | The feed may not follow when a card becomes the form 500 ms later | S-3 | Normal | It follows: `formRequestId` is a prop of the feed, so its update runs `scheduleAutoScrollCheck` while he is at the end | `AgentConversationFeed.vue`, `onUpdated` | `Reject` | | Works |
| C-5 | The half second without taps is over when he comes back from another page | S-3 | He is not on the chat when the form opens | He sees the form newly, but cannot tap it by mistake in the middle of another tap | Design spec, DS-006 | `Reject` | | Accepted by the design |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness of each use case's changed path | 1 | Pass | Every path traced above; CR-001 and CR-002 rechecked in `useUserActionCard.ts` | |
| Matches approved behavior-defining supplemental artifacts | 1 | Pass | Tool text: scripted comparison of the description, all arguments, the note (222 characters), results and new refusals with `tool-text.md`: identical. UI spec: "Did not touch" and TR-018 are followed since IR-002. | |
| Data contract followed | 2 | Pass | Contracts A–D: one parser for tool, storage and web; `replaced` only in the result text; one marker for a left-out answer; the draft holds no recommendation. | |
| Approved persisted-data transition decision followed | 2 | Pass | "Directly Usable — No Migration": no reader for `review_files`; storage skips and warns | |
| Reusable owned structures | 2 | Pass | `requestFromArguments`, `AskedRequest`, `RecommendedMark`, `AddressText` each once | |
| Shared-structure tightness | 2 | Pass | `RequestDraft` has no "touched" list; `sending` is one value | |
| Data-flow spine preserved | 3 | Pass | DS-001–006 run through the designed owners in order | |
| Off-spine concern clarity | 3 | Pass | Scroll and focus stay in the feed, journal and note beside the call | |
| Task design health assessment preserved | 4 | Pass | The second closed presentation and the automatic grant are gone | |
| Ownership boundaries | 4 | Pass | Form ID and timers only in `userActionFormStore`; `sending` only in `activeContextStore.deliver`; exposure decided once | |
| Existing capability reuse | 4 | Pass | Card, Activity, phone details, external link opener | |
| Repeated coordination ownership | 4 | Pass | Runtimes read the flag; none adds the tool name itself | |
| No unjustified duplication | 4 | Pass | None found | |
| Empty indirection | 4 | Pass | None found | |
| Authoritative Boundary Rule | 4 | Pass | The form asks the active context for the open request, not the list store | |
| Dependency graph | 5 | Pass | IMP-06, `check:module-cycles --ticket`: 0 new reciprocal pairs; the two larger groups (98 → 99, 115 → 116) are the edges the design accepts. By import search: no `stores` → `composables/userActionRequests`, no `toolDisplaySummary` → `utils/userActionRequests`, no other user-action store → `userActionFormStore`, no `components/userAction` → a shell. | |
| Visible dependencies | 5 | Pass | Stores through Pinia as before; the feed passes its container and writer in | |
| Interface clarity | 6 | Pass | `draftOf(request, runId)`, `end(id)`, `partsToSend(…, 'all' \| 'own')`, `openCallDetails(id)` | |
| Separation of concerns | 7 | Pass | Each new file has one owner | |
| File placement | 7 | Pass | Shared parts in `components/userAction` | |
| Flat-vs-over-split layout | 7 | Pass | Three small shared parts, each used in at least two places | |
| Naming | 8 | Pass | Glossary updated; "open" (request) and "form" (shown) are kept apart | |
| Patch-on-patch control | 9 | Pass | The old closed line is replaced, not wrapped | |
| Test scenarios clear and requirement-aligned | 11 | Pass | DS-006 rows, peer, Org reconnect with both outcomes, refusals. New: a click on the picked recommendation, with the untouched case as its control; focus and cursor after "Use recommended". Both failed before the fix (IMP-10). | |
| Fixtures and structure | 11 | Pass | | |
| No stale or compatibility-only tests | 11 | Pass | `review_files` only in refusal tests, and in the E2E files the handoff names | |
| Changed tests outside the picked groups | 11 | Pass | None | |
| Added tests: folder and name | 11 | Pass | `addresses`, `form`, `swap` in `stores/__tests__/user-action-requests/` | |
| Catalog entries and check | 11 | Pass | Group text and code folders updated; IMP-05: 3808 files, OK | |
| Group Evaluation | 11 | Pass | 12 groups, one for each changed test; `user-action-requests` 9 → 12 is still one lifecycle | |
| API/E2E readiness | 11 | Pass | The handoff names the live, phone and team fixtures that still hold the old assumptions | |

## Source File Size And Structure Audit

Non-empty lines. All other changed source files are under 270 lines with a small change.

| Source File | Before | After | `>500` | `>220` Delta | SoC / Ownership | Placement | Preliminary Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `components/workspace/agent/AgentConversationFeed.vue` | 500 | 496 | Pass | Pass | Pass | Pass | None | None |
| `components/agentInput/AgentUserInputTextArea.vue` | 414 | 425 | Pass | Pass | Pass | Pass | None | None |
| `stores/activeContextStore.ts` | 362 | 371 | Pass | Pass | Pass | Pass | None | None |
| `composables/mobile/useMobileNavigation.ts` | 254 | 260 | Pass | Pass | Pass | Pass | None | None |
| `composables/userActionRequests/useUserActionCard.ts` | 210 | 242 | Pass | Pass | Pass | Pass | None | None |
| `stores/userActionFormStore.ts` (new) | 0 | 81 | Pass | Pass | Pass | Pass | None | None |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | `review_files` is refused; old sent messages use the same block reader |
| No legacy old-behavior retention in changed scope | Pass | Closed line, its words and the automatic grant are removed |
| Dead code removed in the touched files and modules | Pass | No use left of `askedLine`, `filledIn`, `forgetPeerRequest`, `closedLine`, `userRequest.asked.*`; every message key is used, and both languages have the same keys |

## Dead / Obsolete / Legacy Items Requiring Removal

None.

## Docs-Impact Verdict

- Docs impact: `Yes`, done in the change
- Why: the tool is given by selection now, and its input and the form changed
- Files or areas likely affected: `GLOSSARY.md`, server and web module docs; read, and they match the code

## Additional Material Premise Validation

None. The upstream decisions of ARCH-REV-003 are confirmed.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 10 | |
| 2 | `Data Contract And Data-Model Tightness` | 10 | |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | |
| 5 | `Dependency Graph And Direction` | 10 | |
| 6 | `API / Interface / Query / Command Clarity` | 10 | |
| 7 | `Separation Of Concerns And File Placement` | 10 | |
| 8 | `Naming Quality And Local Readability` | 10 | |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | |
| 10 | `Cleanup Completeness` | 10 | |
| 11 | `Tests And API/E2E Readiness` | 10 | |

Overall 10. Category 1 was rescored in this round; the others are carried from CRR-001.

## Findings

None open. CR-001 and CR-002 are resolved; see CRR-002 in `code-review-revision-record.md`.

## Follow-ups

- Follow-ups this review added: None

## Classification

N/A, the review passes.

## Recommended Recipient

- `/api_e2e_engineer`; `/implementation_engineer` is informed.

## Residual Risks

- API/E2E: the live check of AC-009 and AC-014 on each runtime, and the measured time between two calls; phone browser for tap, Back, reload and swap; screen reader and phone keyboard; the fixtures named in the handoff, which still expect the old action name, the closed line and the tool without selection.

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10/10; no category below 10
- Failure Origin: N/A
- Recommended Recipient: `/api_e2e_engineer`
- Notes: passes with no open finding. Reviewed in detail in round 1: flag and native guard with the application's own tool, tool text, first arrival and immediate swap, draft recovery, in-flight sends, peer history, Org read-only and reconnect.
