# Implementation Revision Record

The current code and `implementation-handoff.md` are the authority. This record only helps locate and review each round.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | `/architecture_reviewer`, `design-review-report.md`, ARCH-REV-003 (Pass) | N/A (raises DI-01) | `Initial Baseline` | SR-005, ARCH-REV-003 | In progress: steps 1–3, 5, 6, DI-01 and DI-02 done; step 4 waits for autobyteus-97 |
| IR-002 | `/solution_designer`, message: autobyteus-97 is merged into `origin/personal` | N/A | `Continuation` | IR-001, SR-008, ARCH-REV-006 | Complete: step 4 done, base merged; ready for code review |
| IR-003 | `/architecture_reviewer`, message: ARCH-REV-007 Pass on SR-009; code review CRR-001 | CR-001, CR-002, CR-003 | `Local Fix` with a revised design (CR-001) | IR-002, CRR-001, SR-009, ARCH-REV-007 | Complete: ready for code review |
| IR-004 | `/architecture_reviewer`, messages: ARCH-REV-009 Pass on SR-011, ARCH-REV-011 Pass on SR-013; code review CRR-003 on API-REV-001 | CR-004, CR-005, CR-006 (AR-010 to AR-012 answered in the design) | Implementation of the revised design | IR-003, CRR-003, API-REV-001, SR-011, SR-013, ARCH-REV-009, ARCH-REV-011 | Complete: ready for code review |
| IR-005 | `/code_reviewer`, message: CRR-004 Fail `Local Fix` | CR-007, CR-008 | `Local Fix` | IR-004, CRR-004 | Complete: leftovers removed; ready for code review again |
| IR-006 | `/architecture_reviewer`, message: ARCH-REV-015 Pass on SR-017 (SR-014 to SR-017 together) | N/A (design change by the user; AR-012 to AR-020 answered in the design) | Implementation of the revised design | IR-005, SR-014 to SR-017, ARCH-REV-012 to ARCH-REV-015, CRR-005 | Complete: ready for code review |
| IR-007 | `/solution_designer`, message: take in the newest `origin/personal`; `/api_e2e_engineer`: round 3 ended; code review CRR-006 | CR-009, CR-010 | Merge of the base and `Local Fix` | IR-006, CRR-006, API-REV-003 | Complete: ready for code review of the merge |

## Revision Entries

### IR-001 — Configure's Save switches existing conversations

- Triggering role, report path, and round: `/architecture_reviewer`, `design-review-report.md`, ARCH-REV-003.
- Triggering finding IDs: N/A.
- Classification: Initial Baseline.
- Prior authoritative result: N/A.
- Current authoritative result: in progress; commits `91d6daa465`, `fcab35e747`, `637a28b237`, `1353172609`; checks in `implementation-handoff.md`. Step 4 waits for autobyteus-97.
- Related solution revision IDs: SR-005, SR-006, SR-007, SR-008.
- Related architecture-review revision IDs: ARCH-REV-003, ARCH-REV-005, ARCH-REV-006.
- Related code-review, API/E2E and delivery revision IDs: N/A.
- Why this baseline is recorded: first implementation round.
- Approved behavior or requirement IDs affected: REQ-001 to REQ-010.
- Implementation delta, changed files, local validation: see `implementation-handoff.md`.
- Next recipient or routing: `/code_reviewer` when complete (Medium, High).
- Remaining limitations or risks: step 4 is not implemented. DI-01 and DI-02 (below) are decided.

#### DI-01 — A conversation nobody has spoken in cannot be resumed

Found by the design's Change Sequence step 2 proof. Evidence: `evidence/IMP-01-unspoken-conversation.md`.

- An unspoken AutoByteus run cannot be restored (it has no working context snapshot). Without any switch, the application's `reopen` of one fails (base behaviour). With this ticket, the way back after a failed start fails too: the binding stays ATTACHED and every message is refused.
- An unspoken Codex run is restored as a lost session: a model-only switch, and the way back after a failed start, put "The saved Codex App Server session of this run was no longer available…" in the empty chat and send the model a take-over notice over an empty journal. Claude takes the same path; not verified.
- Trial fix, reverted: `evidence/IMP-01-trial-fix.patch` (16 of 16 probe checks pass with it).
- Decided in SR-006 / SR-007 (option A, ARCH-REV-005) and implemented in this round: `restoreStarted` starts an unspoken run plainly; the inspector counts Model Routing's request.

#### DI-02 — A pick taken back before the next message is no longer without trace

Found by the switch e2e (SW-04, SW-06). Evidence: `evidence/IMP-02-pick-taken-back.md`.

- autobyteus-844 kept a header switch pending until the next message. A live switch now starts the new runtime at once, so two picks leave two rows, and a pick taken back starts a new session with a hand-over.
- Sent to the Solution Designer on 2026-12-26, recommending that it is accepted.
- Decided: option A, accepted (DEC-014, SR-008, `13b9eebab0`). No code change; the SW-04, SW-06 and SW-07 expectations stand. A stopped conversation and a team member keep the re-edit: covered by SW-08 and TM-01b of the switch e2e; `application_orchestration.md` names both behaviours.

### IR-002 — A waiting switch is applied at rest, before an input, a reopen or a Continue, and after a restart

- Triggering role, report path, and round: `/solution_designer`, message of 2026-12-26 (autobyteus-97 merged at `3fb004b0a4`; step 4 and the FAILED tests can go on).
- Triggering finding IDs: N/A.
- Classification: Continuation of IR-001 (the step that waited for a prerequisite).
- Prior authoritative result: IR-001, in progress.
- Current authoritative result: complete. Merge of `origin/personal` `5712e96675` (autobyteus-97 and 959) as `bc19279c48`; one conflict, `docs/custom-application-development.md`, both rules kept. Step 4 as `dd13c17017`, its end-to-end cases after it. After the Solution Designer ended the merge hold (`4627fd2c8d`), a second merge of `origin/personal` `0398aec419` (autobyteus-961, v1.5.21-beta.16) as `5f7280d0d8`, without conflicts, and a third of `9f784903c0` (iOS release tests and records only) as `25249ada28`. Two test defects of the base fixed on the way (`689f0209dc`, `734a69223f`; TESTING.md Rule 9). FU-002 closed: autobyteus-959 settles the hand-over (IMP-22).
- Related solution revision IDs: SR-008.
- Related architecture-review revision IDs: ARCH-REV-006.
- Related code-review, API/E2E and delivery revision IDs: N/A.
- Why recorded: completes the design's Change Sequence.
- Approved behavior or requirement IDs affected: REQ-003, REQ-006, REQ-007, REQ-008; AC-003, AC-007, AC-015.
- Implementation delta: `AGENT_AT_REST` from `ObservedRunLifecycle`; the four triggers of one operation; disposed first at shutdown. Files in `implementation-handoff.md`.
- Focused validation: `implementation-handoff.md`, Checks Run IMP-18 to IMP-26.
- Next recipient or routing: `/code_reviewer` (Medium, High).
- Remaining limitations or risks: see the handoff's Known Risks. Live Codex, Claude and AGY runtimes were not run.

### IR-003 — A pick is saved whether or not the other models can be used (CR-001 to CR-003)

- Triggering role, report path, and round: `/architecture_reviewer`, `design-review-report.md`, ARCH-REV-007 (Pass on SR-009), which answers `code-review-report.md`, CRR-001.
- Triggering finding IDs: CR-001 (High), CR-002 (Medium), CR-003 (Low).
- Classification: implementation of the revised design (CR-001 was a `Design Impact`); `Local Fix` (CR-002, CR-003).
- Prior authoritative result: IR-002 complete; code review `Fail`.
- Current authoritative result: complete, commit `a81b33000e`.
- Related solution revision IDs: SR-009. Architecture review: ARCH-REV-007. Code review: CRR-001. API/E2E and delivery: N/A.
- Why recorded: rework after review.
- Behavior or requirement IDs affected: UC-009, REQ-010, AC-012.
- Implementation delta:
  - `upsertOverride` takes a required `{ requireUsableModels }` before the rows' function; `savePick` passes `false`, Configure's Save `true`. The entry, the package's values and the override's shape are checked for both.
  - `ApplicationAgentModelChoice` replaces `ConversationLaunch` and `ApplicationMemberLaunch`.
  - `application_orchestration.md`, "A pick in a chat", says the save checks no model.
  - Tests: `application-picked-model-save.test.ts` (new), `SV-06` in the switch end-to-end file, the two service tests.
  - CR-003: the two rows, and four more small test edits the plan had not named, in the handoff's Test Impact Plan.
- Focused validation: `implementation-handoff.md`, Checks Run IMP-27 to IMP-30. The new unit cases and `SV-06` were seen to fail on the unfixed code first.
- Found on the way, unchanged by this ticket: a running AutoByteus keeps the model list it has read from a model server, so Configure's check refuses a server that was switched off only after AutoByteus restarts without it.
- Next recipient or routing: `/code_reviewer` (Medium, High).
- Remaining limitations or risks: live Codex, Claude and AGY runtimes were not run.

### IR-004 — A chat follows a pick, a background command holds a switch, a waiting switch names its agent

- Triggering role, report path, and round: `/architecture_reviewer`, `design-review-report.md`, ARCH-REV-009 (Pass on SR-011, answering `code-review-report.md`, CRR-003) and ARCH-REV-011 (Pass on SR-013, which includes SR-012: autobyteus-87 is merged).
- Triggering finding IDs: CR-004, CR-005, CR-006 (all High, found by API/E2E round 1, API-REV-001).
- Classification: implementation of the revised design (CR-004 to CR-006 were `Design Impact`).
- Prior authoritative result: IR-003 complete; code review CRR-002 `Pass`; API/E2E API-REV-001 `Fail`; CRR-003 `Fail` (`Design Impact`).
- Current authoritative result: complete. Commits: `ccff8ce607` (CR-004 to CR-006), `fa1f62646c` (merge of `origin/personal` `802029f87b`, autobyteus-87), `0c28ee9964` (the row's agent, `joins`, the start trigger), `54c90eb137` (one expectation of 87's).
- Related solution revision IDs: SR-010, SR-011, SR-012, SR-013. Architecture review: ARCH-REV-009, ARCH-REV-011. Code review: CRR-003. API/E2E: API-REV-001. Delivery: N/A.
- Why recorded: rework after review, and the base moved under the design.
- Behavior or requirement IDs affected: UC-002, UC-003, UC-007, UC-008, UC-009; REQ-002, REQ-003, REQ-006, REQ-007, REQ-008, REQ-011; AC-016 to AC-019.
- Implementation delta:
  - **CR-004** (DS-007): the SDK's ready-made chat connects again after a pick, and after a Continue, when the conversation it reads is not ended. `switchModel`'s comment in the contracts is corrected. The version step is the release's.
  - **CR-005** (DS-005): a waiting switch asks a live run for its background work before it stops anything (`conversationRuns.backgroundWorkOf`), and is tried again every 2 s where no rest would come (`application-waiting-switch-follow-up.ts`, replacing the single retry after 1 s). An answer that stays `unknown` for a minute counts as none.
  - **CR-006** (DS-002): a run nobody has spoken in starts plainly also with a switch pending (`activateStarted`), and the pending switch is cleared.
  - **SR-012 / SR-013:** the row has `agent_definition_id`; a Save writes one per changed leaf; an open Team drops the switch of an agent that left; an ended one keeps it (`joins`, counted as switched) and applies it after the reopen or before the Continue; the start trigger moved to `resumeStartupApplication` and, after `takeUpOpenConversationsAgain`, to reentry.
  - **Merge of 87:** resolved as the design's Guidance says. One break without a textual conflict, fixed in the merge commit: 87 removed a team stream target's `producers`, which `conversationChanged` read.
  - **Split:** the waiting switches moved to `application-waiting-switches.ts`; the continuation service was at 498 non-empty lines after the merge and is at 404.
- Focused validation: `implementation-handoff.md`, Checks Run IMP-31 to IMP-43.
- Next recipient or routing: `/code_reviewer` (Medium, High).
- Remaining limitations or risks: live Codex, Claude and AGY runtimes were not run; `origin/personal` has since moved by a version bump and ticket records (`0101ce414a`), not merged.

### IR-005 — Leftovers removed (CR-007, CR-008)

- Triggering role, report path, and round: `/code_reviewer`, `code-review-report.md`, round 4 (CRR-004, Fail `Local Fix`).
- Triggering finding IDs: CR-007 (Medium), CR-008 (Low).
- Classification: `Local Fix`. Task size `Medium`, architectural risk `High`, unchanged.
- Prior authoritative result: IR-004 complete; code review CRR-004 `Fail`.
- Current authoritative result: complete, commit `c48826b71c`.
- Related solution revision IDs: SR-013. Architecture review: ARCH-REV-011. Code review: CRR-004. API/E2E: API-REV-001. Delivery: N/A.
- Why recorded: review cleanup.
- Behavior or requirement IDs affected: none.
- Implementation delta:
  - **CR-007:** `endRun` in the continuation service takes a prepared end only; the two checks for `null` are gone. The handoff's dead-code row is corrected.
  - **CR-008:** the switch store's comment names `ApplicationWaitingSwitches`.
  - **Found by the same kind of check** (`tsc --noUnusedLocals` over this ticket's files): the recovery service's `ingressService` dependency had no use left (a getter nobody called, already so on the base), removed with where it was passed in; `RuntimeKind` was still imported by the lifecycle service after code moved out of it. Nine unused names in test files the ticket touches were all there on the base and are left.
- Focused validation: `implementation-handoff.md`, Checks Run IMP-44.
- Next recipient or routing: `/code_reviewer`.
- Remaining limitations or risks: as IR-004.

### IR-006 — A Save stops a working agent, switches it and sets it going again; nothing waits and nothing goes back

- Triggering role, report path, and round: `/architecture_reviewer`, `design-review-report.md`, round 15, ARCH-REV-015 (Pass on SR-017).
- Triggering finding IDs: N/A. The design changed on the user's word (SR-014: a Save stops a working agent; SR-016: the platform's standard switch and nothing beside it); AR-012 to AR-020 are answered in SR-015 and SR-017.
- Classification: implementation of the revised design. Task size `Medium`, architectural risk `High`, unchanged.
- Prior authoritative result: IR-005 complete; code review CRR-005 `Pass`; API/E2E round 2 stopped by the change of requirements.
- Current authoritative result: complete, commits `eac3eda3cb` (the change) and `061119df04` (one test fixture).
- Related solution revision IDs: SR-014, SR-015, SR-016, SR-017. Architecture review: ARCH-REV-012 to ARCH-REV-015. Code review: CRR-005. API/E2E: API-REV-001. Delivery: N/A.
- Why recorded: rework on a changed design.
- Behavior or requirement IDs affected: UC-001 to UC-006, UC-009; REQ-001 to REQ-003, REQ-006, REQ-007, REQ-009, REQ-010; AC-003, AC-019 (withdrawn), AC-021, AC-023.
- Implementation delta:
  - **Removal (design Removal Plan):** the stored switch and its table, `AGENT_AT_REST` and the rest signal, the repetition, the way back, the `waiting` count and its texts, the `beforeInput` and start triggers. The override and binding stores, the lifecycle event files and both lifecycle observers are as on `origin/personal` again.
  - **The switch (DS-002, DS-003):** `switch-bound-run-as-owner.ts` (stop at work with the interrupt limit, commit, start; `interrupted`, `notStarted`, also when the commit fails and the old launch does not start); `application-saved-launch-switches.ts` (one conversation's switch for a Save: compare, ask what it works on, stop, notice); `runtime-change-notice.ts` and the sender `system.runtime_change`.
  - **A run left down (AR-017):** the continuation service ends the agent's binding in the same queue operation, reading it as stored then; for Save and pick, `ATTACHED` and `FAILED`. Not ended: a run that could not be stopped, one already down before a refused switch, a Team's binding. A failure of the end is logged and changes no outcome.
  - **A refused message (AR-018):** `INPUT_REJECTED` carries the reason, at most 500 characters.
  - **Member stop:** `releaseRuntimeForUserStop` and `interruptAndRelease` share the interrupt limit (`interruptWithLimit`).
  - **Deviation:** `saveMemberLaunch` has no `mayStop` argument (one caller, one value).
- Focused validation: `implementation-handoff.md`, Checks Run IMP-45 to IMP-57.
- Next recipient or routing: `/code_reviewer` (Medium, High).
- Remaining limitations or risks: the handoff's Known Risks; the secret gate is blocked by a made-up key in an API/E2E probe (not this role's commit).

### IR-007 — The newest `origin/personal` is in; the two Low review findings are closed

- Triggering role, report path, and round: `/solution_designer`, message of 2026-12-27 (take in `origin/personal`, `v1.5.22-beta.1` or later, after API/E2E round 3); `/api_e2e_engineer`, message: round 3 ended, pass on the branch to the normal route; `code-review-report.md`, round 6 (CRR-006).
- Triggering finding IDs: CR-009, CR-010 (both `Low`).
- Classification: merge of the base, and a `Local Fix` of texts. Task size `Medium`, architectural risk `High`, unchanged.
- Prior authoritative result: IR-006; CRR-006 `Pass`; API-REV-003 `Pass` (94%) on `0352a63aeb`.
- Current authoritative result: complete: `c9536fad06` (merge of `2aeb7975b7`: autobyteus-979, -978, -204, and records of -109, -87, -988), `edfc3dd529` (CR-009), `435890c5bf` (one test fixture).
- Related solution revision IDs: SR-017. Architecture review: ARCH-REV-015. Code review: CRR-006. API/E2E: API-REV-003. Delivery: N/A.
- Why recorded: integration with the base before the merge window opens.
- Behavior or requirement IDs affected: none changes.
- Implementation delta:
  - **Conflicts (4):** `restart-resume/runtime-account-restart.ts` keeps 979's asking agent beside our `runWorkOf`; the old background-work budget is gone. `application-account-switch.e2e.test.ts` is 979's version, which asserts what ours did. `GLOSSARY.md` keeps both texts. `docs/design-cases.md`: this ticket's case is **91** (978 took 89 and 90 after the merge instruction was written).
  - **Meeting point the merge did not flag:** 978's `claude-moved-application-run-resume.integration.test.ts` resumes a started run that had no conversation record. A run nobody spoke with starts plain (this ticket), so the fixture now records one message.
  - **CR-009:** the four texts. **CR-010:** the six test files have their rows in the Test Impact Plan.
- Focused validation: `implementation-handoff.md`, Checks Run IMP-58 to IMP-63, with the merge rerun plan.
- Next recipient or routing: `/code_reviewer` (Medium, High).
- Remaining limitations or risks: the handoff's Known Risks; `design-spec.md` and `solution-revision-record.md` still call the design case 89.
