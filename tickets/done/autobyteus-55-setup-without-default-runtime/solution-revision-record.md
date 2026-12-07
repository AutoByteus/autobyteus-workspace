# Solution Revision Record

## Revision Index

| Revision ID | Phase | Trigger / Report / Round | Finding IDs | Prior Status | Current Status | Affected Behavior / Requirement IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Initial coherent baseline (Task autobyteus-55 and comments 1-3) | N/A | N/A | Approved (within the direction) | BEH-001..BEH-007; REQ-001..REQ-011; AC-001..AC-015 | Requirements approved; user informed |
| SR-002 | Mixed | Ryan's direction, Task comment 4 (setup page: workspace and technical panel), relayed by the Project Task Manager | N/A | Approved (SR-001), design not started | Approved (within the direction) | BEH-008; REQ-012..REQ-015; AC-016..AC-020; DEC-007..DEC-009; TXT-MODEL, TXT-PAGE-*, TXT-WS-*, TXT-GATE-* | Requirements extended (design deferred to SR-003, which arrived before it was written) |
| SR-003 | Mixed | Ryan's real case, Task comment 5 (Enter disabled with no visible reason after a settings change), relayed by the Project Task Manager | N/A | Approved (SR-002), design not written | Approved (within the direction); design-spec.md Ready (SR-003) | BEH-009; UC-005; SCN-008; REQ-016..REQ-021; AC-021..AC-027; DEC-010..DEC-012; REQ-012 amended; TXT-BAR-*, TXT-CHANGED, TXT-PART-*, TXT-FIX-CHOOSE/-SAVED changed, TXT-GATE-TITLE/-DESCRIPTION superseded | Requirements extended; design spec written on SR-003 |
| SR-004 | Design | ARCH-REV-001 (`design-review-report.md`), Fail, Design Impact | AR-001, AR-002, AR-003 | Requirements Approved (SR-003); design Ready (SR-003) | Requirements unchanged (SR-003); design Ready (SR-004) | REQ-005, REQ-016, REQ-018, REQ-019, REQ-021 (protected, unchanged); BEH-009 | Design revised: one adoption rule for every server response, the owner follows the application id, one "unsaved" derivation |
| SR-005 | Mixed | Re-base on `origin/personal` `262545ca43` (autobyteus-732 rebuilt the same page); the user asked the designer to judge what is still relevant (2026-12-06) | N/A | Requirements Approved (SR-003); design Ready (SR-004), implemented on the old base, CRR-002 Fail (CR-003) | Approved (within the direction); design-spec.md Ready (SR-005) | Kept: REQ-001..REQ-011, REQ-015; changed: REQ-003..REQ-006, REQ-010; added: BEH-010, UC-006, REQ-022, AC-028..AC-030, DEC-013..DEC-015, TXT-CHECK-*, TXT-ENTRY-NOT-RUNNABLE, TXT-CHOICE-*, TXT-FIX-CHOOSE-SLOT; retired: BEH-008, BEH-009, UC-004, UC-005, REQ-012..REQ-014, REQ-016..REQ-021, AC-016..AC-020, AC-022, AC-024..AC-027, DEC-007, DEC-008, DEC-010..DEC-012, TXT-PAGE-*, TXT-WS-*, TXT-GATE-*, TXT-BAR-*, TXT-CHANGED, TXT-PART-*; AC-021, AC-023 rewritten | Requirements and design redone on 732's page; branch reset to `origin/personal` with the ticket documents and the two server commits |
| SR-006 | Requirements | Ryan in this conversation, 2026-12-06: no pre-merge check of texts and screenshots | N/A | Approved (SR-005) | Approved (Ryan's decision) | REQ-010, AC-014; DEC-016 | Pre-merge check by Ryan removed; cleanliness verified by code review and API/E2E |
| SR-007 | Mixed | Implementation engineer's question during SR-005 implementation (a gone saved choice showed its raw reference as its name; reading of AC-028; Cancel after Check again) | N/A | Approved (SR-006) | Approved (within the direction) | TXT-CHOICE-GONE added; AC-028 clarified; design § Adopting A Checked View: Cancel row | Clarification; no new behavior beyond the name text |
| SR-008 | Requirements | Project Task Manager, 2026-12-06: keep Ryan's real case as an acceptance check (reason under Enter and Save/Cancel both visible without scrolling) and keep the final-text screenshots in the ticket record; API-24 rerun result to the manager | N/A | Approved (SR-007) | Approved (delegator's direction) | AC-021 sharpened; REQ-010 unchanged (screenshots already kept) | Acceptance tightened; no design change |
| SR-009 | Mixed | Implementation engineer's FINDING IMP-32: AC-021 fails on 732's layout (Settings Save/Cancel about 390 px below the view) | IMP-32 | Approved (SR-008) | Approved (within the direction); design Ready (SR-009) | BEH-009 (re-added for 732's page), REQ-023, AC-031, DEC-017; design § SR-009 Addition | Save/Cancel row stays in view while its part is on screen and has unsaved changes |
| SR-010 | Mixed | CRR-003 failure-origin review of API-REV-001: CR-005 Design Impact (plus CR-004, CR-006 local fixes); API/E2E wording note | CR-004, CR-005, CR-006 | Approved (SR-009); design Ready (SR-009) | Approved (within the direction); design Ready (SR-010) | AC-006 alternate; TXT-SIGNIN-NOT-STARTED; TXT-KEY-PROVIDER wording; design § SR-010 Addition; Change Scope + runtime status service | Sign-in on a never-checked runtime works at the server; refused or unfinished sign-in is said plainly |

## Revision Entries

### SR-001 — Not-runnable slot keeps setup usable, with a plain-words notice

- Phase and classification: Requirements, `Initial Baseline`
- Triggering user feedback, Product package, investigation evidence, or role/report/round: Task autobyteus-55 description; comment 1 (autobyteus-39 FU-001), comment 2 (Ryan's message direction), comment 3 (Ryan: "you know the best user experience"); autobyteus-36 designer's context message; API-24 evidence.
- Triggering finding IDs: N/A
- Prior authoritative requirements/design status: N/A
- Current authoritative requirements/design status: requirements Approved; design not yet written
- Requirement, behavior, acceptance-criteria, scenario or decision IDs affected: BEH-001..BEH-007, REQ-001..REQ-011, AC-001..AC-015, SCN-001..SCN-006, DEC-001..DEC-006, TXT-*
- Scenario-basis or scenario-validity changes: N/A (baseline)
- Why this baseline or revision was recorded: first coherent baseline, approved for design
- Canonical requirements, investigation and design sections changed: requirements-doc.md (all), investigation-notes.md (all)
- Supplemental artifacts added, changed or removed: UI texts (TXT-*) inside requirements-doc.md
- Product design evidence or product decisions incorporated: none (no Product Team request); Ryan delegated wording and layout
- Intended behavior changed: `Yes` (new baseline)
- Approval impact, exact approved requirements baseline, who approved, and approval reference: approved by the Solution Designer within the direction; the user informed in this conversation, 2026-12-04. Ryan sees the texts and a screenshot before merge (REQ-010).
- Behavior-defining supplement versions and approval references: TXT-* at SR-001
- Affected design/review basis invalidated or rebuilt: N/A
- Post-design task-size/risk classification and rationale changes: N/A
- Applied handoff-rule outcome / result-file reference: N/A (no handoff at this round)
- Downstream and architecture-review impact: N/A
- Remaining gaps, assumptions or blocked decisions: ASM-001 (native model for validation)
- Next action: architecture design

### SR-002 — Setup page: only user decisions up front

- Phase and classification: Mixed (requirements extension + design), `Refinement` (user direction)
- Triggering user feedback: Task comment 4, Ryan: "Does the user have to set up the workspace for each application itself? ... the workspace should already be there ... so the user doesn't have to select it", with the Manager's facts and direction (1)-(4).
- Triggering finding IDs: N/A
- Prior authoritative requirements/design status: requirements Approved at SR-001; design not started
- Current authoritative requirements/design status: requirements Approved at SR-002; design not written (SR-003 followed before it)
- Requirement, behavior, acceptance-criteria, scenario or decision IDs affected: added BEH-008, UC-004, SCN-007, REQ-012..REQ-015, AC-016..AC-020, DEC-007..DEC-009, TXT-PAGE-*, TXT-WS-*, TXT-GATE-TITLE/-DESCRIPTION; changed TXT-MODEL (no model identifier: the issue contract carries none, the slot's model control shows it)
- Scenario-basis or scenario-validity changes: SCN-007 added (Supported Normal Scenario). "An application that needs the user's own folder" has no manifest basis today (no declaration exists) → not designed here, FU-003
- Why this revision was recorded: new user direction for the same page before design
- Canonical sections changed: requirements-doc.md (status, problem/outcome, behavior table, scope, requirements, ACs, scenarios, UI section and texts, decisions, traceability, architecture input); investigation-notes.md (BEH-008 and source rows)
- Supplemental artifacts added, changed or removed: TXT-* extended
- Product design evidence or product decisions incorporated: Ryan's direction (comment 4)
- Intended behavior changed: `Yes` (page layout and texts)
- Approval impact: approved by the Solution Designer within the direction (Ryan gave the layout to the team, "design it for the best experience"); the user informed in this conversation, 2026-12-04, including DEC-009 (the folder-required declaration is a follow-up unless Ryan wants it now). Ryan sees texts and a screenshot before merge (REQ-010).
- Behavior-defining supplement versions and approval references: TXT-* at SR-002
- Affected design/review basis invalidated or rebuilt: N/A (no design existed yet)
- Post-design task-size/risk classification: see SR-003
- Applied handoff-rule outcome / result-file reference: see SR-003
- Downstream and architecture-review impact: see SR-003
- Remaining gaps, assumptions or blocked decisions: ASM-001; RSK-002 (FU-002); FU-003
- Next action: SR-003 (Ryan's comment 5 arrived before the design was written)

### SR-003 — One save and an entry bar that always says what to do

- Phase and classification: Mixed (requirements extension + design), `Refinement` (user direction from a real case)
- Triggering user feedback: Task comment 5, Ryan: "after I select the Reddit(s), I cannot enter. Strange. The application [Enter application] is disabled.", with the Manager's analysis and design points (1)-(4) and the test case "change a checkbox in Application settings and look at the page without scrolling: the user must see what to do".
- Triggering finding IDs: N/A
- Prior authoritative requirements/design status: requirements Approved at SR-002; design not written
- Current authoritative requirements/design status: requirements Approved at SR-003; design-spec.md Ready (SR-003)
- Requirement, behavior, acceptance-criteria, scenario or decision IDs affected: added BEH-009, UC-005, SCN-008, REQ-016..REQ-021, AC-021..AC-027, DEC-010..DEC-012, TXT-BAR-*, TXT-CHANGED, TXT-PART-*; changed REQ-012 (slot Save/Cancel → the page's one save), TXT-FIX-CHOOSE and TXT-FIX-SAVED ("Save"); TXT-GATE-TITLE/-DESCRIPTION superseded by the bar
- Scenario-basis or scenario-validity changes: SCN-008 added (Supported Normal Scenario; Ryan's real case)
- Why this revision was recorded: new user direction for the same page before design; it also revealed edit-losing save behavior (BEH-009), fixed by REQ-021
- Canonical sections changed: requirements-doc.md (status, outcome, behavior, use cases, scope, requirements, ACs, scenarios, UI section and texts, decisions, traceability, architecture input); investigation-notes.md (BEH-009, source rows, notes for architecture)
- Supplemental artifacts added, changed or removed: TXT-* extended
- Product design evidence or product decisions incorporated: Ryan's direction (comment 5); DEC-010 takes his first option (one save)
- Intended behavior changed: `Yes` (save model, entry bar, marks, reasons)
- Approval impact: approved by the Solution Designer within the direction (Ryan's own design points; "design it into the page for the best experience"); the user informed in this conversation, 2026-12-04. Ryan sees texts and a screenshot before merge (REQ-010), including the Ryan-case screenshot (AC-021).
- Behavior-defining supplement versions and approval references: TXT-* at SR-003
- Affected design/review basis invalidated or rebuilt: design written on SR-003 directly
- Post-design task-size/risk classification: `Large` / `High` (design-spec.md § Task Size And Architectural Risk)
- Applied handoff-rule outcome / result-file reference: recorded in `handoff.md` of this folder
- Downstream and architecture-review impact: architecture review per the rules for Large/High
- Task comment 6 (read before the handoff): autobyteus-36 is finalized and its FU-008 (a) belongs to this ticket's acceptance: AC-009 now names the API-24 rerun with released Lead Radar 1.0.0 as this ticket's real check (an evidence-owner clarification, no behavior change). Its README edit (b) stays with the Project Task Manager. The autobyteus-36 designer is terminal, so "tell the autobyteus-36 designer" goes to the Project Task Manager with the delivery result.
- Remaining gaps, assumptions or blocked decisions: ASM-001; RSK-002 (FU-002); FU-003; FU-004; FU-005
- Next action: hand off the completed design

### SR-004 — Architecture review round 1: adoption rule, application id, one "unsaved" fact

- Phase and classification: Design, `Design Impact` (no requirement change)
- Triggering report: `design-review-report.md` ARCH-REV-001 (Fail, 9.7/10; category 10 = 8)
- Triggering finding IDs: AR-001 (Medium), AR-002 (Low), AR-003 (Low)
- Prior authoritative requirements/design status: requirements Approved (SR-003); design Ready (SR-003)
- Current authoritative requirements/design status: requirements Approved (SR-003, unchanged); design-spec.md Ready (SR-004)
- Requirement, behavior, acceptance-criteria, scenario or decision IDs affected: none changed; the design now realizes REQ-005, REQ-016, REQ-019, REQ-021 for every server response
- Scenario-basis or scenario-validity changes: P-2 (type a setting, sign in, refresh) is a Supported Normal Scenario inside SCN-004/SCN-008; P-1 (signed-out Claude) confirmed by the reviewer's probe
- Why this revision was recorded: the design stated the keep-edits rule only for a slot save; load/refresh (including the automatic refresh after sign-in), reset and the preview clearing still dropped edits
- Canonical sections changed: design-spec.md (status, Ownership Map, new § Adopting A Server Response, save sequence, off-spine row for the changes util, dependency rules, interface rows, removal row for `hasUnsavedDraftChanges`, examples, key tradeoffs, risks, file mapping and test rows, implementation guidance, follow-ups list); investigation-notes.md (P-1, P-2 rows)
- Design decisions: (1) one adoption rule owned by the setup owner, applied by both part owners to every response; an edited slot keeps its view, draft, preview and editor readiness; settings keep the drafts of changed fields; readiness always from the latest response; a failed request adopts nothing; "Discard changes" drops drafts then loads. Refresh keeps edits (no requirement change: REQ-016 already makes Discard the one way back to the saved state, REQ-021 forbids lost work). (2) `useApplicationSetup` takes `applicationId` as a ref, clears and loads on change; the shell passes the loaded application's id. (3) "slot has unsaved edits" ⇔ a change targets that slot, from `applicationSetupChanges.ts`; `hasUnsavedDraftChanges` removed.
- Intended behavior changed: `No`
- Approval impact: none (requirements unchanged)
- Post-design task-size/risk classification: `Large` / `High` (unchanged)
- Applied handoff-rule outcome / result-file reference: Large/High → `/architecture_reviewer` (round 2), `handoff.md`
- Downstream and architecture-review impact: re-review of AR-001..AR-003
- Remaining gaps, assumptions or blocked decisions: ASM-001; FU-001..FU-006
- Next action: architecture review round 2
- Review result (informational): ARCH-REV-002 Pass, 10/10, AR-001..AR-003 resolved (`design-review-report.md`, commit 60a59ac8d1); the reviewer handed off to `/implementation_engineer`.

### SR-005 — Re-base after autobyteus-732: keep the fix and the plain words, retire the page redesign

- Phase and classification: Mixed (`Requirement Gap` from a changed base, plus `Design Impact`)
- Triggering user feedback: the user, 2026-12-06: "please base your branch on the lastest orgin personal please"; "redo the analysis. What is still needed for this ticket? Is this ticket still needed or is this ticket still relevant?"; "what is still relevant, you have to judge it", with the implementation engineer to stay stopped.
- Triggering finding IDs: N/A (CRR-002 CR-003 is carried into REQ-022)
- Prior authoritative requirements/design status: requirements Approved (SR-003); design Ready (SR-004, ARCH-REV-002 Pass); implementation on the old base at `583f32149a` (CRR-002 Fail: CR-003)
- Current authoritative requirements/design status: requirements Approved (SR-005); design-spec.md Ready (SR-005)
- Investigation: `investigation-notes.md` § SR-005. autobyteus-732 (merge `a53309f6f6`, founder-approved page design of 2026-12-04/05) rebuilt the application page after Task comments 4 and 5. The server defect is unchanged on the new base. The server commits apply cleanly and their tests pass there.
- Requirement changes: kept the server fix and contract, the plain notice with fixes (now one notice at the top of Agents, no technical details, "Check again" in place of the removed Refresh), the plain reason under Enter, EN/zh-CN, the API-24 rerun and Ryan's check; added REQ-022 (stale or refused choice in plain words, no stuck team loading line: CR-001/CR-003 still apply to 732's editors) and AC-021 rewritten as Ryan's own test on 732's page; retired the SR-002 page cleanup and the SR-003 one-save page (requirements § Superseded By autobyteus-732, DEC-015).
- Design changes: no page-level setup owner, entry bar, change derivation, targets or slot parts; the panel stays 732's owner and gains `checkAgain()`; ported notice util, notice view and sign-in fix; `adoptCheckedLaunchView` (the SR-004 adoption rule restricted to the re-read); the gate takes a plain `notRunnableReason`.
- Branch: `autobyteus-55-setup-without-default-runtime` reset to `origin/personal` `262545ca43`; commits `1699fa3b57` (ticket documents), `017ab39c28` and `e6af2c65d2` (server, cherry-picked). The old tip `583f32149a` is kept as branch `autobyteus-55-before-732-base` (source for the ports; the rest of its web code is retired).
- Intended behavior changed: `Yes` (scope reduced to what 732 did not do; one new requirement from review findings)
- Approval impact: approved by the Solution Designer within the direction: the user delegated the relevance judgment ("you have to judge it"); the retired items were decided differently and later by the founder in 732; nothing new needs the user. The user is informed in this conversation, 2026-12-06. Ryan still sees the texts and screenshots before the merge.
- Behavior-defining supplement versions and approval references: TXT-* at SR-005; 732's approved page
- Affected design/review basis invalidated or rebuilt: SR-003/SR-004 web design and its implementation retired; server design and implementation unchanged
- Post-design task-size/risk classification: `Medium` / `Low` (design-spec.md § Task Size And Architectural Risk)
- Applied handoff-rule outcome / result-file reference: Small/Medium and Low → `/implementation_engineer`, `handoff.md`
- Downstream impact: the implementation engineer works on the reset branch; code review then covers the web change (CR-003 is part of REQ-022)
- Remaining gaps, assumptions or blocked decisions: ASM-001; FU-001..FU-007
- Next action: implementation

### SR-006 — Ryan waives his pre-merge check

- Phase and classification: Requirements, user change to intended process (no behavior change)
- Trigger: Ryan, 2026-12-06, after the designed message was shown to him in this conversation: "no i dont check myself. what is your message you designed? as long as its clean i dont check"
- Changed: REQ-010, AC-014 (texts as designed; no ID, code or server sentence; screenshots kept as evidence); DEC-016 added. Design unchanged; classification unchanged (Medium / Low).
- Approval: Ryan's own decision.
- Downstream: the implementation engineer is told; delivery does not wait for Ryan.

### SR-007 — A gone saved choice's name; AC-028 reading; Cancel after Check again

- Phase and classification: Mixed, clarification within the direction (from the implementation engineer's message, 2026-12-06)
- Changed: TXT-CHOICE-GONE (EN "Your earlier choice", zh-CN "你之前的选择") names a saved agent or team that no longer exists, in place of its raw reference (REQ-006); TXT-CHOICE-UNAVAILABLE is not shown in addition to 732's "isn't available any more" line (one statement, not two). AC-028: under Enter a saved choice gives TXT-ENTRY-NOT-RUNNABLE + TXT-SHORT-SAVED; an unsaved refused choice keeps 732's "Save or cancel your changes first." The design's Cancel-after-Check-again note matches 732's `resetDraft` (kept view), accepted with the reason recorded. The panel ends at 500 lines (within the limit).
- Approval: Solution Designer within the direction (wording consistent with the approved texts; Ryan delegated wording and waived his check, DEC-016); user informed.
- Classification unchanged: Medium / Low.

### SR-008 — Ryan's real case as a hard acceptance check

- Trigger: the Project Task Manager's message, 2026-12-06 (scope change accepted; two things to keep).
- Changed: AC-021 now requires that in one view, at 1280×800 and after ticking Reddit with no further scrolling, both the reason under the disabled Enter and the Settings Save/Cancel row are visible; otherwise the check returns to the Solution Designer. The screenshots of the final texts stay in the ticket evidence (REQ-010 already says so). The AC-009 result (API-24 rerun with Lead Radar 1.0.0 without a Codex login) goes to the Project Task Manager with the delivery result; it removes Lead Radar's README note afterwards.
- Design unchanged; classification unchanged (Medium / Low).

### SR-009 — Save/Cancel stays in view (Ryan's case on 732's page)

- Trigger: the implementation engineer's FINDING on AC-021 (IMP-32, real Lead Radar 1.0.0, 1280×800, EN and zh-CN): the reason under Enter is in view, the Settings Save/Cancel row is 370-390 px below it; Enter and the row are 1,144 px apart. Screenshots `evidence/IMP-32-*-lead-radar-ryan-case-one-view.png` (viewed by the Solution Designer).
- Decision: DEC-017 (a): the part's own Save/Cancel row is pinned to the bottom of the view while the part is on screen and has unsaved changes (CSS sticky inside the part). REQ-023, AC-031; design § SR-009 Addition.
- Approval: Solution Designer within the direction (Ryan's comment 5 and the manager's acceptance case ask for exactly this outcome; the change keeps 732's controls and their places); the user is informed in this conversation.
- Classification: unchanged, Medium / Low (two components, classes only, no state or ownership change).
- Also recorded from the same message: `a16a9d1dca` (a gone saved team read as "changed"), fixed by the engineer within AC-028; merge `8fa517c1eb` of `origin/personal` (clean).

### SR-010 — Sign-in on a runtime not yet checked (CR-005)

- Trigger: `code-review-report.md` CRR-003 (commit d6f180cd58), from API-REV-001 F1-F3.
- CR-005 (Design Impact): the design told the sign-in fix to take a first reading; the server refuses a sign-in for a runtime no check has read yet (`requireIdleInstalledRow`), and the web swallowed the refusal. Decision (option b, design § SR-010 Addition): `AgentRuntimeStatusService.startSignIn` reads that one runtime's installed version itself when the row was never checked; option (a), a full `check()` from the application page, is rejected (it clears every row's finished results and starts readings for all runtimes). Refusals that remain are shown: TXT-SIGNIN-NOT-STARTED (+ the command).
- CR-004, CR-006: local fixes for the implementation engineer as the reviewer describes (Studio's `signIn.failed` text on `didNotFinish`; "choose another" only for slots with capability issues, i.e. issues with a `cause`, so a stale saved choice gets TXT-FIX-SAVED only).
- Wording: TXT-KEY-PROVIDER now "… is set to use a model from {provider}, …" (no "a Anthropic").
- Approval: Solution Designer within the direction (REQ-005 already requires a working sign-in button; the new text says what happened); the user is informed.
- Classification: Medium / Low (design-spec re-classification note). Route: implementation, then the configured route; the reviewer asks for a source review of CR-004..CR-006 and API/E2E reruns API-11, API-12, API-16.
