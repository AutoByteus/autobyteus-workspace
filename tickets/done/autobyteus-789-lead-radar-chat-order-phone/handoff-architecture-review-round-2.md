# Handoff — autobyteus-789 to architecture review, round 2

- From: Solution Designer (run `solution_designer_56b5592895ea429e9a346b7eeef9f0d8`), 2026-12-12
- Answers: ARCH-REV-001 (`design-review-report.md`): Fail, Design Impact, AR-001..AR-008 and four residual risks
- Classification: **Architecture Design Complete (revised)**, SR-005; task_size `Large`, architectural_risk `High`. Your Pass counts as the founder's design approval (his standing rule).
- Workspaces as in round 1. Nothing is committed and no source changed since the prototype was removed:
  - AutoByteus worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-789-lead-radar` at `a8d348cd22`;
  - Lead Radar clone `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-789-lead-radar-app` at `bbf2ced`.

## Documents attached

- `design-spec.md` (SR-005): the subject. Its section "Review Response (ARCH-REV-001)" maps each finding to the sections that answer it.
- `requirements-doc.md` (SR-005): two clarifications, no intended behavior changed:
  - UC-017 names the phone Run settings screen (the same shared component);
  - AC-011 checks that a restored 1.1.0 run follows the 1.2.0 instructions and has the new tools; AC-015 covers Run settings.
- `solution-revision-record.md`: SR-005 appended.
- `mock-consistency-check.md`: item 7 clarified for Run settings.
- `follow-ups.md`: FU-003 reworded (idle shutdown).
- Unchanged from round 1: `investigation-notes.md`, `evidence/prototype/result.md`.

## What changed, by finding

1. **AR-001.** The new `isIdle` read is gone. The app operation is the existing idle shutdown: `agentExecution.shutDownIfIdle(bindingId)` with end reason `idle_shutdown`; the word "release" is dropped.
   - It reuses the run's quiescent preparation: for an agent, `AgentRunManager.tryPrepareAgentRunTerminationIfQuiescent`; for a team, `RootTeamRun` split into `tryPrepareShutdownIfQuiet` plus finish, with `shutDownIfQuiet` rewritten on the split.
   - Order: prepare → detach the observer → finish (with the owner's catalog write) → terminal transition.
   - Before finish, a failure cancels the preparation and re-attaches the observer. After finish, the owner's Stop runs and the transition is still written.
   - `GLOSSARY.md` gets Conversation, Reopen and Idle shutdown.
   - See C, DS-F2 and the Ownership Map.
2. **AR-002.** Reopen first restores through the owners that report their reason: `restoreAgentRun` rethrows, and `restoreForInput` returns its refusal.
   - A failed restore gives `RUN_NOT_RESTORED` with the node's text.
   - Then the observer attaches with its new option `awaitInitialAttached`.
   - UC-005's refusal is walked in DS-F2 and in the Design Walk.
3. **AR-003.** New section "Lead Radar run-end rules": a signal × {R, C, both, neither} table saying who writes and when.
   - The writes happen after `shutDown: true`.
   - The idle shutdown's echoes write nothing: `onRunEnded` ignores `idle_shutdown`, and `closed BINDING_ENDED` only unwatches.
   - The monitor pairs an ERROR with its turn's end.
   - Every unexpected end clears chat work.
   - DS-L6 is the event spine. `failureForSignal` and `onStreamSignal` are in the Removal Plan.
4. **AR-004.** The conversation service and its mapper move to `application-agent-communication/services/`, so the strongly connected set stays at 77 folders.
   - History comes through the scope's `history` port over `ApplicationRunAccess.runViews`, built in `process-run-supervisor.ts` (AFB-004).
   - Routes reach it through `ApplicationPlatformRestContracts.agentConversations` (AFB-001).
   - Every wiring file is named in the File Mapping.
5. **AR-005.** Run settings is judged inside the approved mock: DC-P06 applies wherever the phone shows a model's settings. It is added to UC-017 and walked in DS-P1, covering the disabled live run and a stopped run's saved settings.
6. **AR-006.** `useModelConfigEditing` is extracted from `ModelConfigSection.vue`, and the desktop's behavior stays the same. `MobileModelSettingRows` is presentation over it. What it keeps and drops is listed in the Ownership Map.
7. **AR-007.** Contract B gets a `TURN_FAILURE {message}` entry, mapped from `turn_failure`. The panel's turn error line now survives the settle and a reload.
8. **AR-008.** The panel adds its own style element from `agent-chat-styles.ts`. No CSS file ships, and neither the build nor the devkit changes.
9. **Residual risks.**
   - The 1.1.0 instructions and tools are added to the escalation trigger, Risks and AC-011.
   - The continuation service and the operation queue get their own files, so the host keeps only entries.
   - One arguments size function serves both events and history.
   - Reopen keeps `requireApplicationActive`.

## Constraints that bind every later stage

- DESIGN.md and TESTING.md apply:
  - isolated nodes and test data only;
  - keys only from the test vault, never from files or the environment, and nothing printed.
- Machine load: one heavy run at a time, none above load 20, no wait loops. The load was about 30 during this revision, so I ran nothing heavy.
- Do not touch the founder's running node or installed copy.
- No release or publication without the founder's word.
- One ticket, one team: follow-ups go in `follow-ups.md`; create no tickets.
