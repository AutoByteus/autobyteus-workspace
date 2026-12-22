# Solution Revision Record

## Revision Index

| Revision ID | Phase | Trigger | Finding IDs | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Task autobyteus-910 and Ryan's conversation, 2026-12-22 | N/A | N/A | Approved | All | Baseline |
| SR-002 | Design | Requirements approved | N/A | N/A | Ready | All | Design complete |
| SR-003 | Mixed | Architecture review round 1, ARCH-REV-001 (Fail 9.6) | AR-001, AR-002, AR-003 | Needs Revision | Requirements Approved; design Ready | REQ-005, UC-008, AC-006; Texts | All three accepted and fixed |
| SR-004 | Design | Architecture review round 2, ARCH-REV-002 (Fail 9.8) | AR-004 | Needs Revision | Ready | UC-008, UC-002, AC-006 (c) | Accepted and fixed |
| SR-005 | Mixed | Ryan, 2026-12-22, on FU-910-02 | N/A | Ready | Requirements Approved; design Ready | AC-010, DEC-011; Change Scope | One test repair added |
| SR-006 | Mixed | FU-910-03, FU-910-04 (Implementation Engineer) | N/A | Ready | Requirements Approved; design Ready | AC-011, AC-012, DEC-012; Change Scope | Two test repairs added |
| SR-007 | Mixed | Implementation Engineer's question, 2026-12-22 | N/A | Ready | Requirements Approved; design Ready | AC-013, DEC-013; Change Scope | Four web cases red on the base, one with a small app fix |
| SR-008 | Mixed | Implementation Engineer, access fault under AC-011 (NAS-86) | N/A | Ready | Requirements Approved; design Ready | UC-012, REQ-009, AC-014, DEC-014; DS-005 | Owner check for the Key Vault's GraphQL operations |
| SR-009 | Mixed | Architecture review round 4, ARCH-REV-004 (Fail 9.6) | AR-006, AR-007 | Needs Revision | Requirements Approved; design Ready | UC-012, REQ-009; DS-005 | Accepted and fixed |
| SR-010 | Mixed | Implementation Engineer, second probe | N/A | Ready | Requirements Approved; design Ready | UC-012, REQ-009, AC-014; DS-005 | Server settings, Gemini setup and Memory Sync join the owner check |
| SR-011 | Mixed | Ryan, 2026-12-22 | AR-008 moves with it | Ready | Requirements Approved; design Ready | UC-012, REQ-009, AC-014, DS-005 removed; DEC-014 | The phone's owner check leaves this ticket |
| SR-012 | Requirements | Ryan, 2026-12-22 | N/A | Ready | Requirements Approved; design unchanged | DEC-016 | A beta release is part of this ticket |
| SR-013 | Mixed | API-REV-001, CRR-002 (Fail) | CR-002 | Needs Revision | Requirements Approved; design Ready | AC-001, UC-002, UC-006, UC-011; DEC-017; DS-006 | A stop closes the browser first, so a fresh login is kept |

## Revision Entries

### SR-001 — Agents stop the user's computers and create ones that stay

- Classification: Initial Baseline
- Trigger: Ryan's direction and four messages (`investigation-notes.md`)
- Approval: Solution Designer within the direction, Ryan informed. He asked whether the requirement is clear; the answer named the three points and offered to take out point 2.
- Decided without him, and told to him: only he deletes a named computer; no stop during a command. Told as a proposal: the limit of 8. Not told yet: named computers are plain only (DEC-003).
- Remaining gaps: none

### SR-002 — Design

- Classification: Initial Baseline (design)
- Requirements changed: No
- Result: a named creation is an ordinary kept computer; `stop_computer` is the kept Stop with an admission rule; no stored data changes
- Size and risk: Medium / High (tool contract; ordering of one agent's stop against another's command)
- Downstream: architecture review
- Next action: hand off (`handoff-design.md`)

### SR-003 — What an ended creation leaves, and refusals that help

- Classification: Design Impact
- Trigger: `design-review-report.md`, ARCH-REV-001 at `9b5ded58ba`
- AR-001: accepted. A named computer whose creation is ended from outside stays, stopped, and the agent is told. REQ-005, UC-008, AC-006 and the design's table now agree. Folders that cannot be made take the record back, for the user's creation too.
- AR-002: accepted. Final texts for the four refusals; the outdated text of temporary creations changes with them.
- AR-003: accepted: `isRunActive`.
- Two small cases from Residual Risks written into DS-002: a computer deleted during an agent's stop or command.
- Intended behavior changed: Yes, one edge outcome of REQ-005. Approved by the Solution Designer within the direction: nothing is lost, the user decides what stays by deleting it. Ryan informed in the conversation.
- DEC-003 (named computers are plain only) was told to Ryan on 2026-12-22, after SR-001 was written.
- Size and risk: unchanged, Medium / High
- Next action: architecture review round 2

### SR-004 — A computer being deleted counts as gone

- Classification: Design Impact
- Trigger: `design-review-report.md`, ARCH-REV-002 at `8495307189`
- AR-004: accepted. `KeptComputers.current(id)` is the one read behind the answers of a creation and of an agent's stop; a record that is `removing` is `null` there. Two tests hold Docker's `remove`.
- Requirements: unchanged (SR-003, Approved)
- Size and risk: unchanged, Medium / High
- Next action: architecture review round 3

### SR-005 — The failing single-stop test is fixed here

- Classification: user change of scope
- Trigger: FU-910-02; Ryan: "Come on, we should fix the test here. Fix the test in this ticket."
- Change: AC-010 and DEC-011; the Change Scope gains one test file. FU-910-02 is withdrawn at the PM.
- Approval: Ryan's words above
- Size and risk: unchanged, Medium / High. No new architecture review: no source, contract or behavior changes. The code reviewer sees the test with the rest.
- Next action: Implementation Engineer, in the running round

### SR-006 — Two more tests that are red on the base are fixed here

- Classification: scope addition on Ryan's words of 2026-12-22 (DEC-012)
- Trigger: FU-910-03, FU-910-04
- Finding: FU-910-04 is a false alarm of the check (read, not run): the suites wait through their helper. FU-910-03 was already listed in autobyteus-827 (TODO, not given out); the PM is asked to take it out there.
- Size and risk: unchanged, Medium / High. No new architecture review: tests only.
- Next action: Implementation Engineer, in the running round

### SR-007 — Four web cases that are red on the base are fixed here

- Classification: scope addition on Ryan's words of 2026-12-22 (DEC-012, DEC-013)
- Trigger: the Implementation Engineer's question. One case shows a small app fault: the phone settings sheet ignores the App font size.
- Size and risk: unchanged, Medium / High. No new architecture review: four class names and tests; the code reviewer sees them with the rest.
- Next action: Implementation Engineer, in the running round

### SR-008 — A phone cannot change Key Vault secrets through GraphQL

- Classification: Requirement Gap closed within the approved access model
- Trigger: the Implementation Engineer's probe on the base, 2026-12-22: a phone's credential created, replaced and deleted a provider key; `disconnectGitHub` was accepted
- Decision: DEC-014, option A. Thirteen operations in three resolvers get `requireOwner`; found by reading every GraphQL change and the draft queries.
- Approval: Solution Designer, because the access table already states the rule and no phone screen changes; Ryan informed
- Size and risk: unchanged, Medium / High
- Review: architecture review of DS-005 before it is built. The rest of the implementation goes on.

### SR-009 — The owner check covers the Skills page's ways too, and says what stays open

- Classification: Design Impact, with a clearer REQ-009
- Trigger: `design-review-report.md`, ARCH-REV-004 at `f59157d6a0`
- AR-006: accepted. `removeSkillSource`, `removeGitHubSkillSource`, `updateGitHubSkillSource` and `updateIntegrationSource` join: seventeen operations, four resolvers.
- AR-007: accepted. REQ-009 and UC-012 name the forbidden acts; what uses a secret only with its own service stays open to phones.
- AR-005: the design text uses the code's name, `remaining`.
- Approval: Solution Designer; the same rule in clearer words, no phone screen changes
- Size and risk: unchanged, Medium / High
- Next action: architecture review round 5, DS-005 only

### SR-010 — A phone cannot redirect a saved key either

- Classification: Requirement Gap closed within the approved access model (NA-7: settings are owner actions)
- Trigger: the Implementation Engineer's probe on the base, 2026-12-22: a phone set `ANTHROPIC_BASE_URL`, and the next message sent the stored key to its listener
- Change: ten more operations: three server settings, two Gemini setup, five Memory Sync. Twenty-seven in six resolvers.
- Approval: Solution Designer, on NA-7; Ryan informed
- Size and risk: unchanged, Medium / High
- Next action: architecture review round 5, DS-005 only

### SR-011 — The phone's owner check is not part of this ticket

- Classification: user change of scope
- Trigger: Ryan: "Are we trying to increase the scope to a very big one? Or are we doing our own ticket? ... If it's some test we want to fix, we found much bigger than we don't do it in this ticket. It doesn't belong to us."
- Change: UC-012, REQ-009, AC-014 and DS-005 (SR-008 to SR-010) removed; the findings and the reviewed design are kept in `phone-credential-secrets.md` for FU-910-06. DEC-014 is now his decision.
- What stays from the test repairs: AC-010 to AC-013.
- Review: ARCH-REV-003 is the valid review. No new one.
- Next action: Implementation Engineer finishes the computer work.
- Added the same day, on the Project Task Manager's question: NAS-86 is not named in 910, because the row is not true over GraphQL yet. `node-access-boundaries.test.ts` stays red for it alone, as on the base.

### SR-012 — A beta release is part of this ticket

- Classification: user change of scope
- Trigger: Ryan: "Do you know that for this ticket we need a beta release? Did you write it? In the requirement"
- Change: DEC-016. Behavior and design unchanged; the running checks go on.
- Next action: Delivery Engineer, after API/E2E passes: merge, then the beta by `RELEASE.md`.

### SR-013 — A stop keeps a login made just before it

- Classification: Design Impact
- Trigger: `code-review-report.md` CR-002 (High) at `1f3d5ce406`; `api-e2e-execution-coverage-report.md` API-02, API-04, API-13
- Cause: the design took "the existing Stop keeps logins" on trust. It does not for a login of the last half minute.
- Change: DS-006 in `KeptComputers.stop`; new `computer-browser-close.ts`. Intended behavior unchanged (AC-001 already asks for it); DEC-017 records Ryan's word and where the fix ends.
- Approval: Ryan, 2026-12-22: "If you have a solution, go ahead. Why not?"
- Evidence: `evidence/DES-01-close-browser-before-stop/`, kept 10 of 10 on both images, lost 2 of 2 without it
- Size and risk: Medium / High, unchanged
- Follow-up: FU-910-11. Design case: added to Case 5 of `docs/design-cases.md`.
- Next action: architecture review of DS-006; then the implementation, with CR-001; then source review and MKC-01 to MKC-04 again
