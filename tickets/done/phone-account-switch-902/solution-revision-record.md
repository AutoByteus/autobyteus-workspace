# Solution Revision Record

## Revision Index

| Revision ID | Phase | Trigger | Finding IDs | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Task `autobyteus-902` | N/A | N/A | Draft | All | Baseline for the Product Design request |
| SR-002 | Mixed | Product Team design, commit `12f4116f` | L-1 to L-6 | Draft | Draft | REQ-001, 003, 004, 005; UC-001, 002, 004, 005, 007 | Design accepted except for L-1 to L-6, sent back |
| SR-003 | Mixed | Corrected design, commit `9095bafe` | L-1 to L-6 | Draft | Ready for Approval | As SR-002 | All six corrections in; waits for the user's look at the design |
| SR-004 | Requirements | The user tried the design at `9095bafe` | U-1 | Ready for Approval | Draft | REQ-001, REQ-005; UC-001, UC-004; DEC-005 | Accounts becomes a global entry beside Applications; sent to the Product Team |
| SR-005 | Requirements | The user: review and design the UI yourself, then instruct the designer | U-2 | Draft | Draft | REQ-001, 003, 004, 005, 007; UC-009 removed; DEC-003, 004 | `ui-direction.md` sent to the Product Team |
| SR-006 | Mixed | Changed design, commit `8ddeb747` | U-1, U-2 | Draft | Approved | As SR-005 | Requirements and phone design approved; architecture design begins |
| SR-007 | Design | Requirements approved (SR-006) | N/A | Approved | Design draft, waits for the UI's final commit | DD-1 to DD-7 | `design-spec.md`; Medium, High |
| SR-008 | Mixed | The user: put Applications and Accounts inside the three dots? | U-3 | Design draft | Approved; waits for the UI's final commit | DEC-005, DEC-006; UC-001, UC-004 | One menu at the top right |
| SR-009 | Mixed | The Product Team's final commit `e4da8253` | N/A | Waits for the UI's final commit | Ready for architecture review | REQ-008, AC-010, DEC-007 | Medium, High |
| SR-010 | Design | Architecture review ARCH-REV-001, Fail | AR-001, AR-002 | In review | Ready for architecture review, round 2 | DD-5, DD-9 | Bar moved to a folder of its own; note table complete |
| SR-011 | Requirements | The user: no new release version | U-4 | Approved | Approved | DEC-004 | No release with this ticket |
| SR-012 | Design | API/E2E round 1 and code review CRR-002, Fail | API-F-001, CR-002 | In validation | Ready for architecture review, round 3 | DD-5, DD-10, DD-11; REQ-002, AC-007 | One tap takes effect at most once. Withdrawn by SR-013 |
| SR-013 | Design | The user questions the failing sequence; API-REV-002, Pass | API-F-001, CR-002 | SR-012 in review | Ready; the design of SR-010 stands | E-11, K-1 | SR-012 withdrawn before any review result or implementation |

## Revision Entries

### SR-001 — Baseline for the phone design

- Classification: Initial Baseline
- Trigger: Task `autobyteus-902`; the user asks for the Product Team's design first
- Authoritative status: requirements Draft; no design
- Intended behavior changed: N/A (first baseline)
- Approval impact: none given yet; the requirements are approved with the finished UI design
- Open: DEC-004 (release) needs the user
- Handoff: Product Design request to the Product Team, 2026-12-22 (`product-design-request.md`), at the user's explicit request
- Next action: check the returned design against the requirements, show it to the user, approve, then architecture design

### SR-002 — Check of the phone design

- Classification: Refinement
- Trigger: the Product Team's specification `ui-ux-spec.md` @ `12f4116f` (branch `design/phone-account-switch-902` of `autobyteus-web-design`), checked against the requirements and the code at `2adb47d78c`
- Accepted: an always-present Accounts screen (node sheet, chat menu), a question before every switch, the neutral state after a lost answer, the limit card's "Agents now use … Continue to use it." on phone and desktop, the signed-out card with Open Accounts on the phone only, no Accounts in the demo or for a run on another node
- Corrections:
  - L-1: opening the screen must start a check, as the desktop page does. After a node restart nothing is checked yet: every runtime reads as not installed and every account as "checking", so a screen that only reads would be empty, or have no Switch. "Not installed" counts only after a check.
  - L-2: the text "Conversations can't be shared with …" does not exist in the app (no conversation is shared since #498 SR-015). Remove it.
  - L-3: missing states: the node can't read its accounts (`UNREADABLE`), a relayed runtime that reports only signed in or not (`STATE_ONLY`), and a sign-in that isn't needed (`NOT_APPLICABLE`). As on the desktop.
  - L-4: the node will say that an account change is running (one new field in the list, decided here). After a lost answer "Checking…" stays until it is over, so a note never has to change afterwards.
  - L-5: the desktop page reads every 10 s, and every 2 s while something runs, not every 3 s. The phone's 3 s may stay; the reason given is wrong.
  - L-6: Open Accounts, like Continue, only on a card this device can continue, so never for a run on another node.
- Architecture input taken over: the card's reading of accounts is dropped after every switch attempt, also a lost one, and read again on return. Continue during a running switch needs no block: #498 AC-006 already delivers a message to an agent that is just starting once, on the new account.
- Intended behavior changed: No
- Approval impact: the requirements and the design are approved after the corrections, with the user shown the design
- Next action: corrected design; the user looks at it on his phone; approval; architecture design

### SR-003 — Corrected phone design

- Classification: Refinement
- Trigger: `ui-ux-spec.md` @ `9095bafe`; its changes and the new images VIS-37 to VIS-41 checked against SR-002 and the code
- Result: L-1 to L-6 are resolved. The designer's three additions are accepted: no closing line about signing in on a relayed node (whether a node is relayed holds for all its runtimes, `usesLocalAccounts`); "Not signed in" in grey for a runtime that was never signed in; an account change by another device is shown only by its result, and a Switch meanwhile is refused as busy.
- Architecture input: one new field per runtime, "an account change is running". "Not checked yet" needs no new field: `checkedAt` and `checkInProgress` are in the list already.
- Base: `origin/personal` moved on to `1.5.20-beta.9` (autobyteus-512); to be merged in before the architecture design.
- Intended behavior changed: No
- Approval impact: requirements Ready for Approval with this design. Approval follows the user's look at it, as he was told on 2026-12-22.
- Next action: the user's answer, then approval, the Product Team's merge, and the architecture design

### SR-004 — Accounts is global, like Applications

- Classification: Refinement
- Trigger (U-1): the user, 2026-12-22: "Why the account only appears when I click a certain agent? So strange, right? Because I think the accounts are global, just like applications, to be honest."
- Change: Accounts is a button on the run list, beside Applications. It leaves the chat's menu, and the node sheet unless the designer gives a strong reason. Open Accounts on the signed-out card stays. From a usage limit the way leads over the run list.
- Intended behavior changed: Yes (the place of the entry only)
- Approval impact: the design and requirements wait for the changed version and the user's second look
- Next action: the changed design

### SR-005 — UI direction by the Solution Designer

- Classification: Refinement
- Trigger (U-2): the user, 2026-12-22: "You should review your UI and you should design the UI because you understand the product. Then you can instruct the UI designer."
- Change: `ui-direction.md`, nine changes. Accounts behaves like Applications in every respect; shorter question and notes. DEC-004 (beta) decided. UC-009 and the node's refusal of phone credentials leave the ticket: it was so on the base, and belongs to autobyteus-782 (FU-902-01).
- Intended behavior changed: Yes
- Approval impact: the Solution Designer approves the changed design after a check against `ui-direction.md`; the user sees it before anything is built
- Next action: the changed design

### SR-006 — Requirements and phone design approved

- Classification: Refinement
- Trigger: `ui-ux-spec.md` @ `8ddeb747`, checked against `ui-direction.md` and the requirements
- Checked: the screens beside those of Applications (VIS-01, 02, 03, 05, 32, 33, 43 to 48); the usage-limit path on the shared page in a 1280 px window (question, switch, note, card, Continue). Not checked: a real phone, or the page at phone size by hand.
- Result: nothing to correct
- Approved by: the Solution Designer, 2026-12-22, under the user's standing rule; the user was told and has not commented on this version
- Intended behavior changed: No
- Open: the Product Team's merge and final commit; the design goes to architecture review only after it
- Next action: architecture design

### SR-007 — Architecture design

- Classification: Architecture design (first version)
- Trigger: requirements approved (SR-006)
- Change: `design-spec.md`. One new field, `accountChangeInProgress`, in the node's list; a small query of the phone's own; the key looked up only when asked for; one owner on the phone that settles a switch only by reading the node
- Evidence: E-08 to E-13; both prototypes in `evidence/design/`
- Intended behavior changed: No. The rule that a note goes away when the account in use changes elsewhere makes the UI spec's "until the next switch of that runtime" exact
- Size and risk: Medium, High
- Approval impact: none; the user is told the data contract
- Open: the Product Team's merge and final commit, with one aligned sentence about the card
- Next action: record the final commit, then architecture review

### SR-008 — One menu for Applications, Accounts and Text size

- Classification: Refinement
- Trigger (U-3): the user, 2026-12-22, asked whether Applications and Accounts are better inside the three dots, as a menu that can hold more later
- Checked: today's ⋮ (`MobileOnThisPhoneMenu.vue`) holds only Text size
- Proposal: yes (DEC-006), with a three-lines button. `ui-direction.md`, last section. Tried by the user on his phone at design commit `9e223bcc`: "I think now the UI is great"; two corrections, a larger Accounts icon and three clearly different "A" (DEC-007)
- Intended behavior changed: Yes, the way to Applications and Accounts
- Effect on `design-spec.md`: only the run list's header and its menu; contract, state and settle rule unchanged. Updated
- Next action: the Product Team's final commit, then architecture review

### SR-009 — Final UI, design ready

- Classification: Refinement
- Trigger: the Product Team's final commit `e4da8253`
- Checked: VIS-42 and VIS-49 (both corrections of the user), the specification's changes; the commit is on `origin/personal`
- Change: REQ-008 and AC-010 name the menu, which the requirements had only as decisions; the design's supplement and status
- Intended behavior changed: No
- Base: no newer commit on `origin/personal` of the product
- Next action: architecture review

### SR-010 — Findings of the architecture review, round 1

- Classification: Design Impact
- Trigger: ARCH-REV-001 (`design-review-report.md`), Fail, 9.6
- AR-001, accepted: `MobileScreenBar.vue` moves to `components/mobile/common/`, which removes the cause; edge and moved files listed. The cycle check with the planned imports: 0 new pairs, exit 0
- AR-002, accepted: the note table is in order and complete; no note when no account is in use, or when the node said done and another account is in use. `{active}` is the one of the settling reading. Four cases added to the prototype, 16 of 16 ok
- Also taken in: the report's three notes for implementation. S-1 (a shared frame for the confirmation sheets) is left: it touches two sheets this ticket doesn't change
- Changed in `design-spec.md`: the settle rule's table; DD-9; Evidence, Change Scope, Health Assessment, Dependency Rules, Target mapping, Folder check, Sequence, Design Walk, Guidance
- Intended behavior changed: No; requirements and UI stay
- Size and risk: Medium, High, unchanged
- Next action: review of the difference

### SR-011 — No release with this ticket

- Classification: Refinement
- Trigger (U-4): the user, 2026-12-22: "this ticket doesn't need a new release version"
- Change: DEC-004. Delivery ends with the merge into `personal`; no version, tag or publication
- Intended behavior changed: No. Design, UI, size and risk unchanged; no new review needed

### SR-012 — One tap on Switch takes effect at most once

- Classification: Design Impact
- Trigger: API-F-001 (API/E2E, round 1) and CR-002 (`code-review-report.md`, CRR-002, High): the browser repeats the phone's unanswered switch, and the node ran it again over a choice made later at the computer
- Cause: E-11 concluded "a switch is sent once" from the Apollo client's code and left out the browser below it. The design had no rule for a repeat
- Change in `design-spec.md`: DD-10, an ID for each tap, required on `useAgentRuntimeAccount`, sent by the phone and the desktop; the node carries an ID out once and gives a repeat the first answer. DD-11, the phone ends the request when it counts the answer as lost, now also when the page is hidden without an answer. Settle rule 1, Data Contract, Reuse, Interfaces, Target mapping, Tradeoffs, Risks (K-1, new K-6), Design Walk, Guidance
- The reviewer's three points: (1) DD-10 and DD-11; (2) a repeat gets the first answer, so the settle rule needs no new row; (3) the desktop is covered by the same ID
- Evidence: `evidence/design/repeated-switch-prototype.txt` (as built 3 of 3 wrong, both changes 3 of 3 right, each alone 2 of 3); `settle-rule-prototype.txt`, 19 of 19
- Visible effect: when the app is left during a switch, the phone says on return what is in use, as after any lost answer. It then can't say that an agent could not be stopped
- Intended behavior changed: No; requirements and UI specification stay
- Size and risk: Medium, High, unchanged
- New follow-up: FU-902-08
- Next action: review of the difference, then implementation with CR-001

### SR-013 — SR-012 withdrawn

- Classification: Refinement
- Trigger: the user, 2026-12-22, on the sequence behind API-F-001: "Why are you assuming this case will exist? … Why would I even do that? Am I fast enough to do that?" API/E2E withdrew the finding (API-REV-002, Pass)
- Decision, by the Solution Designer: SR-012 is withdrawn. The harm needs a switch that is still unanswered when the app is left, and another account chosen at the computer before the app is opened again within about a minute. Nobody named a reason to do that, and no requirement asks for it. The repeat alone changes nothing. A new required argument on phone and desktop is out of proportion
- My error: SR-012 took the failing test as proof that the case matters, and did not ask first whether a person would do it
- `design-spec.md` is the version of SR-010 that was reviewed and built; only the fact in E-11 and K-1 is corrected. DD-10 and DD-11 don't exist
- CR-002 is closed as not a supported scenario; the fact stays as FU-902-09. CR-001 (wording of two comments) stays open for the Implementation Engineer
- If it is ever wanted: an ID per tap and ending the request are both needed, `evidence/design/repeated-switch-prototype.txt`
- Intended behavior changed: No. No new review and no implementation work
