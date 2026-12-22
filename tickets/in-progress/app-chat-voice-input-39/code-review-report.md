# Code Review Report — autobyteus-39 (app chat voice)

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements / investigation / solution record / design: `requirements-doc.md`, `investigation-notes.md`, `solution-revision-record.md`, `design-spec.md`, all at SR-002
- Supplemental artifacts: `evidence/design-probe/`, `evidence/architecture-review/`, `follow-ups.md`
- Relevant Solution Revision IDs: SR-001, SR-002
- Design review: `design-review-report.md`, `architecture-review-revision-record.md`; ARCH-REV-001, ARCH-REV-002 (Pass)
- Implementation: `implementation-handoff.md`, `implementation-revision-record.md`; IR-001
- Code Review Revision Record: `code-review-revision-record.md`; current ID `CRR-001`
- Current Review Round: 1; Review Scope: `Full Review`; Prior round: none; Latest Authoritative Round: 1
- Trigger: `/implementation_engineer`, IR-001, HEAD `27f807e6ea`, base `e19bc82c07`
- API/E2E, delivery and failure-origin fields: `N/A`

## Routing Classification Review

- Task size `Medium`; architectural risk `High`; route `Implementation Review`; independent review required: `Yes`
- Correction required: none. Three packages change, an external contract grows, and an app can cause a recording

## Review Scope

- Reviewed: the whole product diff (contracts, frontend SDK, web), its tests, docs and glossary, against SR-002; the recorded checks IMP-00 to IMP-13 and their screenshots; Lead Radar `e395d8e` `app.ts`
- Excluded: test probes as production code; the unchanged voice store, captures and native apps, read only where the paths use them
- Checks run by this review: the module graph below. No recorded check was repeated

## Use Cases And Behavior Basis

- Approved basis understood; the design's paths were followed in the code. Design review round 2 confirmed
- Behavior-basis status: `Confirmed`. New or unclear behavior: none

| UC ID | Status | Implementation Path And Lifecycle Evidence |
| --- | --- | --- |
| UC-001 | Confirmed | `agent-chat-voice.ts` click -> `application-voice-input.ts` `request` -> `ApplicationIframeHost.vue` `handleVoiceInput` -> `useApplicationDictation.start` -> `voiceInputStore.startRecording`; the key goes last in `finishDictation`, so one `ended` with the words follows, then `status`; `addWords` joins, grows the box and redraws Send. Nothing calls `onSubmit` |
| UC-002 | Confirmed | `watch` always gets a `status` (`told = null`), then changes only. Hidden without a service, an answer or availability; `.abc-panel [hidden]` wins over `display: grid` |
| UC-003 | Confirmed | The store shows its own message and clears its target; `ended`, `null`. A refusal inside the same tick is settled by `.finally(report)` |
| UC-004 | Confirmed | Page: `setConversation`, `setSize("peek")`, `close`, `dispose`. Host: the watcher on current and uncovered, and `onScopeDispose`. The store releases the target synchronously, and words appended while the capture is still closing are dropped too. A node change empties `launches`, so the page is no longer current |
| UC-005 | Confirmed | `showDraftOf`: every row of the design's draft rule |
| UC-006 | Confirmed | The notice reads the store only; the hosts give the name; it lies outside the frame |
| UC-007 | Confirmed | `start` refuses before the store is touched; foreign IDs are dropped in the frame without an answer |
| UC-008 | Confirmed | One surface; phone menu and Configure reach `isPageCovered` through `setControlsMenuOpen` |
| UC-009 | Confirmed | Standalone returns `null`; an old host does not answer; an old page never asks |
| UC-010 | Confirmed | Store flow unchanged; the moved link rules are the same expressions, and the opener still does not read its own `pending` |

## Supported Product Scenario And Reachability Gate

The scenarios used are the approved UC-001 to UC-010, each with the actor, trigger and outcome in the requirements doc. Added:

| Scenario ID | Related | Kind | Trigger | Outcome | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- |
| SC-1 | UC-009, UC-010; iframe contract | Contract | Every page-to-host message after bootstrap must be addressed to the host window's origin, `*` for the packaged desktop | Links and dictation reach AutoByteus under the same rule | Supported Normal Scenario | Use |

### Candidate Finding And Mechanism Gate

| ID | Observation | Basis | Evidence | Disposition | Scope | Reason |
| --- | --- | --- | --- | --- | --- | --- |
| C-1 | The rule for the host's target origin is written a second time | SC-1; Principle 10 | `application-voice-input.ts:29-30,37`, `application-external-links.ts:44-45,89` | Promote | This ticket | CR-001 |
| C-2 | The docs say the first three dictation rules are those of outside links | REQ-012 | `web/docs/applications.md`, App chat dictation | Promote | This ticket | CR-002 |
| C-3 | An assertion that can never fail | Test clarity | `ApplicationFullModeHost.spec.ts`, new case | Promote | This ticket | CR-003 |
| C-4 | On a page without `box-sizing: border-box` the message box is 90 px high for one line, and now also when empty at opening | UC-010 | `IMP-05-VI-01`, `IMP-05-VI-13` (released SDK, same height); `.abc-input` has no `box-sizing`, `grow()` sets `scrollHeight` | Promote | Follow-up | FU-007. The sizing fault is older. Lead Radar, the starter and the samples set `border-box` (Lead Radar shows 44 px) |
| C-5 | A dictation begun with no conversation goes on into the first one shown | REQ-009 | `showDraftOf` | Reject | - | The approved draft rule: text written with no conversation goes to the next |
| C-6 | A page's timer could start within the few seconds after the user closes AutoByteus's panel | REQ-006 | `hasRecentUserAction` | Reject | - | Exactly the approved rule, the same as links; the notice shows |
| C-7 | A page that disposes its startup handle while recording gets no `ended` | - | `voiceInput.dispose` | Reject | - | No supported flow keeps the page after that; the notice's Cancel still works |

## Structural / Design Checks

| Check | Cat. | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Pass | Table above | - |
| Behavior-defining supplements | 1 | N/A | None | - |
| Data contract followed | 2 | Pass | Exact-key unions; phase derived from the store; no error, limit or time field | - |
| Persisted-data decision | 2 | N/A | Not affected | - |
| Reusable owned structures; tightness | 2 | Pass | Unions by `kind`, one contract file | - |
| Data-flow spines preserved | 3 | Pass | DS-001 to DS-004 as designed | - |
| Off-spine concerns | 3 | Pass | Notice, user-action check | - |
| Design health assessment preserved | 4 | Pass | The three link rules moved, old copies gone | - |
| Ownership boundaries | 4 | Fail | CR-001 | One owner for the target origin |
| Existing capability reuse; repeated coordination | 4 | Pass | Voice store, contract helpers, `cancelOperationForSource` | - |
| No unjustified duplication | 4 | Fail; the join rule and status words pass (design deviation 2, reason holds) | CR-001 | As above |
| Empty indirection | 4 | Pass | `ApplicationVoiceInput` hides envelope, origin and IDs | - |
| Authoritative Boundary Rule | 4 | Pass | No caller goes past `voiceInputStore` or the frame | - |
| Dependency graph | 5 | Pass | `evidence/code-review/module-graph.log`: 19 added edges, 1 removed; all planned, apart from the notice's `useLocalization`, which every component uses. 18 import cycles before and after, none new or changed. IMP-10: no new folder pair | - |
| Visible dependencies | 5 | Pass — deviation recorded, reason holds | Client `WeakMap` (design deviation 1), set before `onBootstrapped` | - |
| Interface clarity | 6 | Pass | Dictation ID and launch ID explicit everywhere | - |
| Separation, placement, layout | 7 | Pass | New files beside their peers. The class change in `ApplicationFullScreenEscNote.vue` is right: one column owns the position | - |
| Naming | 8 | Pass, with CR-002 (Low) | Glossary entries match the code | Correct the sentence |
| Patch-on-patch | 9 | Pass | - | - |
| Test scenarios and assertions | 11 | Pass, with CR-003 (Low) | The composable spec runs the real stores; the probe uses real input for the timer case | Remove the assertion |
| Fixtures; stale tests | 11 | Pass | - | - |
| Tests outside the picked groups | 11 | Pass | None. The Vue count change is explained in the plan | - |
| Folder and name; catalog | 11 | Pass | IMP-10 catalog `OK` | - |
| API/E2E readiness | 11 | Pass | Hints and gaps stated | - |

## Source File Size And Structure Audit

Non-empty lines, base -> now. No file is over 500 and no change is over 220. Every row: hard limit `Pass`, ownership `Pass`, placement `Pass`.

| Source File | Before -> After |
| --- | --- |
| contracts `application-iframe-contract.ts` | 266 -> 384 |
| SDK `agent-chat-view.ts` / `agent-chat.ts` / `agent-chat-voice.ts` / `agent-chat-styles.ts` | 446 -> 469 / 331 -> 354 / new 153 / 225 -> 238 |
| SDK `application-voice-input.ts`; startup files | new 70; 37 -> 40, 106 -> 111, 78 -> 81, 128 -> 132 |
| Web `useApplicationDictation.ts`, `ApplicationMicrophoneNotice.vue`, `userActivation.ts` | new 142, 54, 6 |
| Web `ApplicationIframeHost` / `ApplicationSurface` / `ApplicationFullModeHost` / `ApplicationFullScreenEscNote` / `MobileApplicationHost` | 174 -> 202 / 334 -> 352 / 209 -> 215 / 37 -> 37 / 156 -> 161 |
| Web stores host / links / running; `types/voiceInput.ts`; `applications.ts` (2) | 364 -> 377 / 87 -> 74 / 67 -> 79; 79 -> 79; 177 -> 179 |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No compatibility mechanisms | Pass | Additive events in contract "4" |
| No legacy retention | Pass | - |
| Dead code removed in touched files | Pass | - |

Dead, obsolete or legacy items requiring removal: none.

## Docs-Impact Verdict

- Docs impact: `Yes`, done in this change, apart from CR-002. AC-013: behavior, isolation and adoption are stated, Lead Radar is named, and no version number is invented

## Additional Material Premise Validation

- Upstream MP-1 to MP-4: `Confirmed`; each has its answer in the code. New or reclassified premises: `None`

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 10 | - |
| 2 | Data Contract And Data-Model Tightness | 10 | - |
| 3 | Data-Flow Spine Clarity And Preservation | 10 | - |
| 4 | Ownership Clarity And Boundary Encapsulation | 8 | CR-001 |
| 5 | Dependency Graph And Direction | 10 | - |
| 6 | API / Interface / Query / Command Clarity | 10 | - |
| 7 | Separation Of Concerns And File Placement | 10 | - |
| 8 | Naming Quality And Local Readability | 9.5 | CR-002 |
| 9 | No Backward-Compatibility / No Legacy Retention | 10 | - |
| 10 | Cleanup Completeness | 10 | - |
| 11 | Tests And API/E2E Readiness | 9.5 | CR-003 |

Pass bar 9.2 in every category. Overall: 9.7/10.

## Findings

### CR-001 — The rule for addressing the host window has two owners in the SDK (Medium, category 4)

- Protects: SC-1 (UC-009, UC-010, the iframe contract); Principle 10. Candidate C-1
- Problem: `application-voice-input.ts:29-30,37` copies the constant `PACKAGED_HOST_ORIGIN`, its comment, and the rule `hostOrigin === "file://" ? "*" : hostOrigin` from `application-external-links.ts:44-45,89`. The contracts package holds the same constant and the receiving half of the rule (`application-iframe-contract.ts:21`, `doesApplicationHostOriginMatch`). Both senders compute one value from one input. If the packaged app's origin changes, one of them can be missed: `postMessage` to a wrong origin is dropped without an exception, so the microphone or the links would just stop working in the desktop app. That is also the environment no check here covers. FU-002 and FU-003 would add more senders
- Required action: state the rule once and have both senders use it. The natural place is beside `doesApplicationHostOriginMatch` in the contract file, which already owns the constant and which both files already import (no new edge). Remove both local constants. Small: behavior does not change, and the existing `file://` tests of both senders guard it
- Classification and owner: `Local Fix`, implementation

### CR-002 — The docs name the wrong rules as shared with outside links (Low, category 8)

- Protects: REQ-012. Candidate C-2
- Problem: `autobyteus-web/docs/applications.md`, App chat dictation, ends the start rules with "The first three rules are the ones outside links use." The second rule listed (the page is still the wanted launch) is dictation's own, and the shared user-action rule is the fourth
- Required action: name the shared ones: shown and running, nothing over the page, a recent click or key press
- Classification and owner: `Local Fix`, implementation

### CR-003 — An assertion that cannot fail (Low, category 11)

- Protects: clear tests (AC-007). Candidate C-3
- Problem: the new case in `ApplicationFullModeHost.spec.ts` finds the notice by its `data-testid` and then expects that same `data-testid`
- Required action: remove the line; the case proves its point without it
- Classification and owner: `Local Fix`, implementation

The five implementation decisions in the handoff are accepted: the shared column, the phone's back label, cancelling a dictation when the next conversation has its own text, `aria-disabled`, and the hint on its own line.

## Follow-ups

- Follow-ups this review added: FU-007

## Classification

`Local Fix` (implementation). No design or requirement change.

## Recommended Recipient

`/implementation_engineer`. Next review: a targeted check of these three findings.

## Residual Risks

- Not proven: a real phone, the packaged desktop app, a real transcription. Left to API/E2E
- `origin/personal` moved on again (`9e5503e2d7`); a trial merge has no conflict. Nothing was run on the merged tree
- On a phone the notice cuts even "Lead Radar"; the requirement allows it
- Merge hold: no merge to `origin/personal` without `/project_task_manager`'s explicit clearance; no release, SDK publication or rollout is authorized

## Latest Authoritative Result

- Review Decision: `Fail`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`; Material-Premise Gate: `Pass`
- Score: overall 9.7/10; below 10: category 4 8 (CR-001), category 8 9.5 (CR-002), category 11 9.5 (CR-003)
- Recommended Recipient: `/implementation_engineer`
- Notes: no runtime defect was found. CR-001 alone decides the result
