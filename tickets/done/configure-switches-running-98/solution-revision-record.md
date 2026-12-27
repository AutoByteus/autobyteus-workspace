# Solution Revision Record

## SR-001 (2026-12-26): requirements baseline for the user's decisions

- Trigger: Task autobyteus-98 (the user, 2026-12-26); follows autobyteus-86, DEC-004
- Prior result: `N/A`
- Requirements: UC-001 to UC-012, REQ-001 to REQ-009, AC-001 to AC-011; replaces autobyteus-86 REQ-001 and REQ-002 (the sentence) and the second half of autobyteus-844 REQ-010
- Investigation: first round; design: not started
- Intended behavior changed: `Yes`
- Approval: open; DEC-001, DEC-002, DEC-003 are the user's
- Classification and handoff: `N/A`
- Next action: the user's answers, then architecture design

## SR-002 (2026-12-26): approved requirements and design

- Trigger: the user's answer, 2026-12-26
- Prior result: SR-001, open for approval
- Requirements: Approved by the user. DEC-001 to DEC-003 decided as recommended. New: a pick in a chat is saved in Configure (UC-009 changed, REQ-010, AC-012, AC-013, DEC-007, DEC-008); DEC-009 on open chats; REQ-004, 005, 006, 007, 009 and AC-004 made precise. autobyteus-844 REQ-010 and AC-013 are replaced
- Design: `design-spec.md`, first version; Medium, High risk
- Follow-ups: FU-001
- Intended behavior changed: `Yes`, by the user
- Classification: `Architecture Design Complete`
- Next action: independent architecture review

## SR-003 (2026-12-26): design built on autobyteus-97

- Trigger: Project Task Manager, 2026-12-26: autobyteus-97 changes the same run lifecycle code and merges first
- Prior result: SR-002, in architecture review
- Requirements: unchanged; one delivery condition (the order)
- Design: Current-State Read, Data Contract (`AGENT_AT_REST`: when it is sent), DS-002 (reason of the FAILED case), DS-005 trigger 1, Ownership Map, reuse and overlap checks, file mapping, sequence, risks, walk, tests. The trigger on `FAILED` is gone
- Found in the new walk: "at rest" must be told after `FAILED`, and only on the change from working; a restart after a failed commit would otherwise have repeated itself
- Intended behavior changed: `No`; no renewed approval
- Classification: `Architecture Design Complete`, unchanged Medium, High risk
- Next action: the running architecture review, on this revision

## SR-004 (2026-12-26): answers to ARCH-REV-001

- Trigger: architecture review, Fail on SR-003: AR-001, AR-002, AR-003, AR-005 (`Design Impact`), AR-004 (`Requirement Gap`)
- Prior result: SR-003, reviewed and failed
- AR-001: a FAILED agent is switched live and attached again; its binding never ends. Before an input: one queue operation
- AR-002: the answer waits for the start; a failed start goes back to the old launch in the same lane turn (DEC-011)
- AR-003: the row is compared with the run's launch before any stop; a pick's save writes no row for the picked conversation
- AR-004: the open chat is told with a turn end and stays connected, so the question does not arise. The gap told to the user (a team that still works) is gone too. What remains: a stopped conversation's open chat (DEC-010)
- AR-005: nothing is closed any more
- Requirements: UC-006, REQ-006, REQ-007, REQ-009, AC-006 made precise; AC-014, AC-015, DEC-010, DEC-011 added; DEC-009 updated. REQ-009 loses its exception
- Residual notes taken over: thin callers in the two long files, disposal of the retry, the same-runtime case in step 2
- Follow-ups: FU-001 rewritten
- Intended behavior changed: `No`: more of the approved outcome is kept; two limits are named. Within the direction, the user informed
- Classification: `Architecture Design Complete`, unchanged Medium, High risk
- Next action: architecture review round 2

## SR-005 (2026-12-26): answers to ARCH-REV-002

- Trigger: architecture review round 2, Fail on SR-004: AR-002 (narrowed), AR-006 (`Design Impact`)
- Prior result: SR-004; AR-001, AR-003, AR-004, AR-005 resolved
- AR-002: the launch to go back to is read before the commit; the condition is the launch this attempt stored, not a pending switch. Holds for another model of the same runtime too
- AR-006: the conversation read answers `ended` only for a binding that takes no message until it is reopened; readers of `ended` listed (DEC-012)
- Notes taken over: the sample's rule from `TURN_STARTED`, `onConversationSwitched` last, `ERROR` is a turn's end
- Requirements: REQ-007, AC-006, AC-015, DEC-010 made precise; DEC-012 added
- Intended behavior changed: `No`; within the direction, the user informed
- Classification: `Architecture Design Complete`, unchanged Medium, High risk
- Next action: architecture review round 3

## SR-006 (2026-12-26): a conversation nobody has spoken in (DI-01)

- Trigger: Implementation Engineer, `implementation-revision-record.md` DI-01 (`Design Impact`), found by the proof in Change Sequence step 2; ARCH-REV-003's AR-007
- Prior result: SR-005, reviewed and passed (ARCH-REV-003)
- Reality check: open a chat, write nothing, then Save or restart: ordinary use. Reproduced
- Decision: option A. A started standalone run nobody has spoken in starts plainly, whoever owns it and whatever the reason (DEC-013). Option B, only applications' runs, rejected
- Requirements: UC-013, REQ-011, AC-016, DEC-013 added; UC-008 unchanged
- Design: evidence, Change Scope, UC-008 and UC-013, DS-002, file mapping, removal, step 2, risk, walk, guidance
- AR-007: revision names corrected in the design's baseline line and in the requirements' status
- Intended behavior changed: `No` for what the user approved; a fault outside applications is cured with it. Within the direction, the user informed
- Classification: `Architecture Design Complete`, unchanged Medium, High risk
- Next action: architecture review round 4, on this difference; the implementation goes on with everything else

## SR-007 (2026-12-26): answers to ARCH-REV-004

- Trigger: architecture review round 4, Fail on SR-006: AR-008 (`Design Impact`, Medium)
- Prior result: SR-006; its other parts hold, AR-007 resolved
- Reality check: a restart of AutoByteus after the router answered with its tool only: ordinary use
- AR-008: the activity inspector counts a runtime request to the Model Router as it counts a work packet; the untrue sentence in Risks replaced. All other notice senders checked: none is an agent's first input
- Requirements: unchanged (only the revision name)
- Intended behavior changed: `No`
- Classification: `Architecture Design Complete`, unchanged Medium, High risk
- Next action: architecture review round 5, on this difference

## SR-008 (2026-12-26): two switches without a message between (DI-02)

- Trigger: Implementation Engineer, DI-02, `evidence/IMP-02-pick-taken-back.md` (built server)
- Prior result: SR-007, passed (ARCH-REV-005)
- Decision: option A, accepted and named (DEC-014): on a live agent each switch counts, also one that is taken back. autobyteus-844's take-back without a trace stays for a stopped conversation and a team member
- Requirements: UC-009 and the preserved behavior made precise, DEC-014 added
- Design: tradeoff, walk, test and document guidance. No technical decision changed
- Intended behavior changed: `No` against what the user approved here (stop, switch, start when he saves); it replaces a detail of autobyteus-844. The user informed
- Classification: `Architecture Design Complete`, unchanged Medium, High risk
- Next action: architecture review round 6, on this difference
- Wording corrected after ARCH-REV-006 (Pass): AR-009, a row only for a switch that starts a new session

## SR-009 (2026-12-26): a pick is saved whatever the other models do (CR-001)

- Trigger: code review CRR-001, Fail: CR-001 (`Design Impact`, High)
- Prior result: SR-008, passed (ARCH-REV-006); implementation complete
- Reality check: his model server is off, a member fails, he picks another model: ordinary use, and the reason for the pick
- Decision: a pick's save checks no model. Not the reviewer's "only the member it changes": the switch has just checked that one, and a second check can only refuse what already happened
- Requirements: REQ-010 unchanged; AC-012 names the case
- Design: DS-001, DS-004, file mapping, walk, guidance. CR-002's one type named
- Intended behavior changed: `No`
- Classification: `Architecture Design Complete`, unchanged Medium, High risk
- Next action: architecture review round 7, on this difference; then implementation of CR-001 to CR-003

## SR-010 (2026-12-27): answers to CRR-003 (API/E2E round 1)

- Trigger: code review CRR-003 on API-REV-001, Fail: CR-004, CR-005, CR-006 (`Design Impact`, High), observation `O-1`
- Prior result: SR-009, passed (ARCH-REV-007), implemented and reviewed
- Reality check: a pick, then the application's own button; a Save while a Codex command runs; a Save on an empty chat: ordinary use. All reproduced
- CR-004: the SDK's chat connects again after a pick (DS-007, DEC-015); SDK 0.7.1; exception for applications not rebuilt
- CR-005: a waiting switch asks Codex first and asks again every 2 s (DS-005, DEC-016); the shared quiet check stays, FU-007
- CR-006: a conversation nobody has spoken in is never handed over, whatever the switch (DS-002, DEC-017); design and REQ-011 agree again
- O-1: accepted, FU-008
- Requirements: REQ-003, REQ-007, REQ-011, AC-003, AC-004, AC-016 made precise; AC-017, DEC-015 to DEC-017 added; delivery condition: SDK release
- Follow-ups: FU-003 done here; FU-007 to FU-009 added
- Intended behavior changed: `No` against what the user approved; two limits named (applications not rebuilt, runtimes that can't be asked). The user informed
- Classification: `Architecture Design Complete`, unchanged Medium, High risk
- Next action: architecture review round 8, on this difference; implementation, source review, API/E2E (API-08, API-12, API-23, API-23b, API-32, API-37)

## SR-011 (2026-12-27): answers to ARCH-REV-008

- Trigger: architecture review round 8, Fail on SR-010: AR-010 (Medium), AR-011 (Low), `Design Impact`
- Prior result: SR-010; DS-007 and DS-002 hold, the reach of DEC-017 and a member's live run confirmed
- AR-010: a conversation that waits for its own background command is asked again also while another member works; the waiting outcome says which wait it is
- AR-011: the input `getActiveRun` and its way named; reuse row for `inspectBackgroundWork`, with the reason not to build on it
- Requirements: AC-003 names the team case, DEC-016 says plainly what a pick does; nothing else
- Intended behavior changed: `No`; the user informed
- Classification: `Architecture Design Complete`, unchanged Medium, High risk
- Next action: architecture review round 9, on this difference

## SR-012 (2026-12-27): autobyteus-87 is merged

- Trigger: Project Task Manager: 87 merged (`802029f87b`), run the merge checks of its `design-spec.md`, Risks
- Prior result: SR-011, passed (ARCH-REV-009), in implementation
- Reality check: updating an application whose team conversations are open, after a Save: ordinary use
- Check "a member that left, an address with another agent": failed. A waiting switch named the address, and the attempt left the row of a missing member in place. Now it names the agent run (`agent_run_id`), and is removed when that run is no current member. The table is not released, so nothing is migrated
- Check "the start only after 87's DS-004": failed. `resumeApplication` started the switches itself. Now its two callers do, the reentry after `takeUpOpenConversationsAgain`
- Check "repeated ATTACHED after FAILED keeps the members": holds (read)
- SDK: 87's additions are merged and not published; the ticket's SDK release carries them too
- Requirements: UC-007, REQ-008 name the application's update; AC-018 added. Follow-up FU-010
- Intended behavior changed: `No`
- Classification: `Architecture Design Complete`, unchanged Medium, High risk
- Next action: architecture review round 10, on this difference; the implementation takes `802029f87b` in meanwhile

## SR-013 (2026-12-27): answers to ARCH-REV-010

- Trigger: architecture review round 10, Fail on SR-012: AR-012 (Medium), `Design Impact`
- Prior result: SR-012; its three merge checks hold for a switch that already waits when the update comes
- Reality check: update an application, save a model for its team, continue an older conversation: ordinary use
- AR-012: accepted, the reviewer's preferred way. The row names the place and the agent (`member_address`, `agent_definition_id`), not the run. A Save writes a row for each changed leaf of the slot. In an ended conversation without that agent the row is kept (`joins`), counts as switched, and is applied after the restore. Added to the reviewer's way: also before a Continue's turn, which has no input before it
- Requirements: REQ-002 and REQ-006 name the case; AC-019, DEC-018 added; FU-010 made exact
- Intended behavior changed: `No`; a promise that SR-012 would have broken is kept. The user informed
- Classification: `Architecture Design Complete`, unchanged Medium, High risk
- Next action: architecture review round 11, on this difference

## SR-014 (2026-12-27): a Save stops a working agent (the user's change of DEC-001)

- Trigger: the user, in the Solution Designer's conversation, after asking what "a busy agent finishes first" means: "I wouldn't wait for the agent to finish using the current model [...] stop it and do the switch and then do the handoff"; "let's use the standard behavior and also the platform notice message". API/E2E stopped its round 2 for it and asked four questions (API-REV-002)
- Prior result: SR-013, passed (ARCH-REV-011), built, source review passed (CRR-005), API/E2E round 2 without a failure up to its stop
- Requirements: Draft, then Approved again by the user's words. UC-003, UC-007, REQ-001, REQ-003 to REQ-006, REQ-008; AC-003, AC-006, AC-007, AC-013, AC-018 changed, AC-020 to AC-022 added; DEC-001 now B, DEC-016 replaced, DEC-019 and DEC-020 added
- API/E2E's questions: (a) the agent goes on by itself: AC-003; (b) ending a background command is intended, and the agent is told: AC-021; (c) only the changed members that work are stopped: AC-020; (d) a pick in the chat of a working agent is refused as before, in the agent's other conversations it acts as a Save: AC-013, AC-022
- Design: stop, commit, start and notice as after an account change (DS-002, *an agent that works*); the hand-over message unchanged; DS-005 without the signal at rest and the repetition; `AGENT_AT_REST`, the follow-up timers and the `waiting` count removed
- Follow-ups: FU-012 added, FU-007 reworded
- Intended behavior changed: `Yes`, by the user
- Classification: `Architecture Design Complete`, unchanged Medium, High risk
- Next action: architecture review round 12, on the difference to SR-013 (`c12ee2b503`); then implementation, source review, API/E2E

## SR-015 (2026-12-27): answers to ARCH-REV-012

- Trigger: architecture review round 12, Fail on SR-014: AR-013, AR-014 (Medium), AR-015, AR-016 (Low), `Design Impact`
- Prior result: SR-014; the way of a single agent, both ways back, the page events and the removal hold
- Reality check: a team member at work or with a background command when he saves: ordinary use; a program that does not answer an interrupt was run in autobyteus-498
- AR-013: the stop's own word counts only when `workOf` answered `null`
- AR-014: `releaseRuntimeForUserStop` gets the account change's limit, the reviewer's way; it reaches the person's Stop of a member and "stop working and save" too, named in Change Scope and tested. Codex's further 10 s named
- AR-015: the sender joins `turn-failure-records.ts`. AR-016: outcome of `already_switched` defined
- Requirements: unchanged. Intended behavior changed: `No`
- Classification: `Architecture Design Complete`, unchanged Medium, High risk
- Next action: architecture review round 13, on the difference to SR-014 (`c55ec58f6e`)

## SR-016 (2026-12-27): the platform's standard switch and nothing beside it (the user's change of DEC-011)

- Trigger: the user, after an explanation of what happens when the new model does not start, and of what `origin/personal` does: "let's use the same behavior as the origin personal branch. Because I don't want that if the new model cannot start, you switch to the old one." Then: "This is a standard behavior, okay? You should write in a certain document [...] that's what you defined. I never defined this, and that's the complexity you think you introduced."
- Prior result: SR-015, passed (ARCH-REV-013), in implementation; the implementer was told at once, and asked six questions, answered in the design
- Cause: rules of the designer's own for "busy", "does not start" and "refused", without looking first at what the platform does in each case (`docs/design-cases.md` case 89)
- The way back (DEC-011): removed. The saved launch stays, the run is down, the Save's answer names it (`notStarted`), the next message tries again
- The stored switch and its retries (DEC-021): removed too. It came with the waiting and has nothing like it in the platform. With it go the table, three triggers, the rules for updated teams (AR-012) and DS-005
- Requirements: UC-003, UC-006, REQ-002, REQ-004, REQ-006, REQ-009, AC-006, AC-016 changed; AC-023, DEC-021 added; UC-007, REQ-008, AC-007, AC-018, AC-019, DEC-018 withdrawn; DEC-011 now B, by the user
- Project documents: `autobyteus-server-ts/docs/design/runtime_switch.md` new, linked from `DESIGN.md` and the design notes' list
- Follow-ups: FU-010 reworded
- Intended behavior changed: `Yes`; the way back by the user, the stored switch by the Solution Designer within "standard behavior", the user informed
- Classification: `Architecture Design Complete`, unchanged Medium, High risk (live runs are stopped and replaced; a changed REST answer; no stored record any more)
- Next action: architecture review round 14, on the difference to SR-015 (`71d54a54cb`)

## SR-017 (2026-12-27): answers to ARCH-REV-014

- Trigger: architecture review round 14, Fail on SR-016: AR-017 (High), AR-018 (Medium), AR-019, AR-020 (Low), `Design Impact`
- Prior result: SR-016; the removal, `switchToSaved` and going without a stored switch hold
- Reality check: an answer fails at a usage limit, the person picks another runtime, and that one does not start: ordinary use, and `origin/personal` handles it. A team member's refused message: any failed start
- AR-017: accepted, the reviewer's way. The continuation service ends an agent's binding whose run the switch leaves down, with one field for both starts that can fail (`notStarted`, also after a failed commit). Reason `runtime_terminated`; `endedWhileWorking` is the result's `interrupted`
- AR-018: accepted: the reason in `INPUT_REJECTED`'s message, at most 500 characters
- AR-019: `runtime_switch.md` corrected; FU-013 would remove its exception for applications after an account change
- AR-020: Key Tradeoffs, and told to the user
- Requirements: unchanged; the user confirmed the direction and the usage limit's case the same day (DEC-011). Intended behavior changed: `No`
- Classification: `Architecture Design Complete`, unchanged Medium, High risk
- Next action: architecture review round 15, on the difference to SR-016 (`34f1d0601a`)
