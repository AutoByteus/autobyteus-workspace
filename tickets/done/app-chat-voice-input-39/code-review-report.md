# Code Review Report — autobyteus-39 (app chat voice)

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements / investigation / solution record / design: `requirements-doc.md`, `investigation-notes.md`, `solution-revision-record.md`, `design-spec.md`, all at SR-002
- Supplemental artifacts: `evidence/design-probe/`, `evidence/architecture-review/`, `follow-ups.md`
- Relevant Solution Revision IDs: SR-001, SR-002
- Design review: `design-review-report.md`, `architecture-review-revision-record.md`; ARCH-REV-001, ARCH-REV-002 (Pass)
- Implementation: `implementation-handoff.md`, `implementation-revision-record.md`; IR-001, IR-002, IR-003
- Code Review Revision Record: `code-review-revision-record.md`; current ID `CRR-004`
- Current Review Round: 3; Review Scope: `Targeted Delta Review`; Prior round: 2 (CRR-002, Pass); Latest Authoritative Round: 3
- Scope evidence: since `92ba06702d` the ticket's own diff differs in two places only: the merged `remote_access.md` entry and three lines of one phone test. No product source of this ticket changed, so the full review of round 1 and the fixes checked in round 2 stand
- Trigger: `/implementation_engineer`, IR-003, after delivery DR-001 (Blocked: MSP-39-1 failed on the merged tree); fix `ff7a9bb2e5`, HEAD `d0cf034cc6`, merge `0f4ddbb108` of `origin/personal` `6303ae9239`
- API/E2E: API-REV-001 (Pass, before the merge); test-code review CRR-003. Delivery: `release-deployment-report.md`, `delivery-revision-record.md`, DR-001. Failure-origin fields: `N/A`

## Routing Classification Review

- Task size `Medium`; architectural risk `High`; route `Implementation Review`; independent review required: `Yes`
- Correction required: none. Three packages change, an external contract grows, and an app can cause a recording

## Review Scope

- Reviewed: the whole product diff (contracts, frontend SDK, web), its tests, docs and glossary, against SR-002; the recorded checks IMP-00 to IMP-13 and their screenshots; Lead Radar `e395d8e` `app.ts`
- Round 2: the fix diff in full, its rerun plan and the rerun logs (`evidence/IMP-*-r2-*`)
- Round 3: the fix, the conflict resolution of the merge, delivery's rerun plan and results (`evidence/DEL-*`), `evidence/IMP-08-r3-*`, and the incoming phone code this ticket uses (`MobilePairedShell.vue`, `useMobileNavigation.ts`)
- Excluded: test probes as production code; the unchanged voice store, captures and native apps, read only where the paths use them
- Checks run by this review: the module graph below (round 1; the fix adds one name to two existing imports, so no edge changes) and a trial merge. No recorded check was repeated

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
| C-1 | The rule for the host's target origin is written a second time | SC-1; Principle 10 | `application-voice-input.ts:29-30,37`, `application-external-links.ts:44-45,89` | Promote | This ticket | CR-001, resolved |
| C-2 | The docs say the first three dictation rules are those of outside links | REQ-012 | `web/docs/applications.md`, App chat dictation | Promote | This ticket | CR-002, resolved |
| C-3 | An assertion that can never fail | Test clarity | `ApplicationFullModeHost.spec.ts`, new case | Promote | This ticket | CR-003, resolved |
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
| Ownership boundaries | 4 | Pass | The contract file owns the sending and the receiving half of the host-origin rule | - |
| Existing capability reuse; repeated coordination | 4 | Pass | Voice store, contract helpers, `cancelOperationForSource` | - |
| No unjustified duplication | 4 | Pass — deviation recorded, reason holds | The join rule and status words (design deviation 2). CR-001's copy is gone | - |
| Empty indirection | 4 | Pass | `ApplicationVoiceInput` hides envelope, origin and IDs | - |
| Authoritative Boundary Rule | 4 | Pass | No caller goes past `voiceInputStore` or the frame | - |
| Dependency graph | 5 | Pass | `evidence/code-review/module-graph.log`: 19 added edges, 1 removed; all planned, apart from the notice's `useLocalization`, which every component uses. 18 import cycles before and after, none new or changed. IMP-10: no new folder pair | - |
| Visible dependencies | 5 | Pass — deviation recorded, reason holds | Client `WeakMap` (design deviation 1), set before `onBootstrapped` | - |
| Interface clarity | 6 | Pass | Dictation ID and launch ID explicit everywhere | - |
| Separation, placement, layout | 7 | Pass | New files beside their peers. The class change in `ApplicationFullScreenEscNote.vue` is right: one column owns the position | - |
| Naming | 8 | Pass | Glossary entries match the code | - |
| Patch-on-patch | 9 | Pass | - | - |
| Test scenarios and assertions | 11 | Pass | The composable spec runs the real stores; the probe uses real input for the timer case | - |
| Fixtures; stale tests | 11 | Pass | - | - |
| Tests outside the picked groups | 11 | Pass | None. The Vue count change is explained in the plan | - |
| Folder and name; catalog | 11 | Pass | IMP-10 and DEL-01 catalog `OK` | - |
| Merged tree (round 3) | 11 | Pass | MSP-39-1 opens Applications as `mobile-applications-781-cases.mjs` does, the way a user now goes. The rerun plan covers the places the two sides meet. An app still counts as shown only on the `app` screen, so autobyteus-902's Accounts screen also ends a recording | - |
| API/E2E readiness | 11 | Pass | Hints and gaps stated | - |

## Source File Size And Structure Audit

Non-empty lines, base -> now. No file is over 500 and no change is over 220. Every row: hard limit `Pass`, ownership `Pass`, placement `Pass`.

| Source File | Before -> After |
| --- | --- |
| contracts `application-iframe-contract.ts` | 266 -> 390 |
| SDK `agent-chat-view.ts` / `agent-chat.ts` / `agent-chat-voice.ts` / `agent-chat-styles.ts` | 446 -> 469 / 331 -> 354 / new 153 / 225 -> 238 |
| SDK `application-voice-input.ts`; `application-external-links.ts`; startup files | new 69; 117 -> 116; 37 -> 40, 106 -> 111, 78 -> 81, 128 -> 132 |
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

- Docs impact: `Yes`, done in this change. AC-013: behavior, isolation and adoption are stated, Lead Radar is named, and no version number is invented

## Additional Material Premise Validation

- Upstream MP-1 to MP-4: `Confirmed`; each has its answer in the code. New or reclassified premises: `None`

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 10 | - |
| 2 | Data Contract And Data-Model Tightness | 10 | - |
| 3 | Data-Flow Spine Clarity And Preservation | 10 | - |
| 4 | Ownership Clarity And Boundary Encapsulation | 10 | - |
| 5 | Dependency Graph And Direction | 10 | - |
| 6 | API / Interface / Query / Command Clarity | 10 | - |
| 7 | Separation Of Concerns And File Placement | 10 | - |
| 8 | Naming Quality And Local Readability | 10 | - |
| 9 | No Backward-Compatibility / No Legacy Retention | 10 | - |
| 10 | Cleanup Completeness | 10 | - |
| 11 | Tests And API/E2E Readiness | 10 | - |

Pass bar 9.2 in every category. Overall: 10/10.

## Findings

No open findings; round 3 adds none. Resolved in round 2:

| Finding | Prior | Now | Evidence in the current code |
| --- | --- | --- | --- |
| CR-001 (Medium, category 4): two owners for the host window's target origin | Open | Resolved | `resolveApplicationHostTargetOrigin` in `application-iframe-contract.ts`, the same expression as before; both senders call it; `PACKAGED_HOST_ORIGIN` is left in the contract file only. Asserted in the contract test; with the rule broken on purpose both senders' `file://` tests fail (`IMP-01-r2`) |
| CR-002 (Low, category 8): the docs named the wrong shared rules | Open | Resolved | `autobyteus-web/docs/applications.md` names shown and running, nothing over the page, a recent click or key press |
| CR-003 (Low, category 11): an assertion that could not fail | Open | Resolved | Removed; the spec passes 10/10 (`IMP-02-r2`) |

The five implementation decisions in the handoff are accepted: the shared column, the phone's back label, cancelling a dictation when the next conversation has its own text, `aria-disabled`, and the hint on its own line.

## Follow-ups

- Follow-ups this review added: FU-007

## Classification

`N/A` (Pass).

## Recommended Recipient

`/api_e2e_engineer`, to confirm its result for the merged tree; `/implementation_engineer` gets an informational note.

## Residual Risks

- Not proven: a real phone, packaged macOS and Windows, a physical microphone. API/E2E proved the packaged Linux app with a real transcription, before the merge
- On the merged tree the gates, the phone cases and the phone application specs ran. The browser probe and the desktop journeys did not; delivery's plan says the base changed nothing they exercise
- Two recorded checks still end in `Fail`, for reasons that are not this change: IMP-03 (NAS-83 to NAS-89 guard) and IMP-06 (the probe's closing count, FU-004). All 15 link cases are recorded without a case failure
- On a phone the notice cuts even "Lead Radar"; the requirement allows it
- Merge hold: no merge to `origin/personal` without `/project_task_manager`'s explicit clearance; no release, SDK publication or rollout is authorized

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`; Material-Premise Gate: `Pass`
- Score: overall 10/10; no category below 10
- Recommended Recipient: `/api_e2e_engineer`
- Notes: the merged tree's one failing case, MSP-39-1, was a stale test step and now passes. The score speaks for the source; the paths under Residual Risks are not proven
