# Implementation Revision Record

The current code and `implementation-handoff.md` are the authority. This record only helps locate and review each round.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | `/architecture_reviewer`, `design-review-report.md`, ARCH-REV-003 (Pass) | N/A (raises DI-01) | `Initial Baseline` | SR-005, ARCH-REV-003 | In progress: steps 1–3, 5, 6, DI-01 and DI-02 done; step 4 waits for autobyteus-97 |
| IR-002 | `/solution_designer`, message: autobyteus-97 is merged into `origin/personal` | N/A | `Continuation` | IR-001, SR-008, ARCH-REV-006 | Complete: step 4 done, base merged; ready for code review |
| IR-003 | `/architecture_reviewer`, message: ARCH-REV-007 Pass on SR-009; code review CRR-001 | CR-001, CR-002, CR-003 | `Local Fix` with a revised design (CR-001) | IR-002, CRR-001, SR-009, ARCH-REV-007 | Complete: ready for code review |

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
