# Solution Revision Record — autobyteus-751

## Revision Index

| Revision ID | Phase | Trigger / Report / Round | Finding IDs | Prior Status | Current Status | Affected Behavior / Requirement IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Mixed | Initial baseline and design (Task autobyteus-751, 2026-12-07) | N/A | N/A | Requirements Approved; Design Ready | BEH-001..BEH-009; REQ-001..REQ-008 | Cause reproduced; arrow = fold/unfold only on every row; Small / Low |

## Revision Entries

### SR-001 — Every run row's arrow folds and unfolds, and only that

- Phase and classification: `Initial Baseline` (requirements and design)
- Trigger: the founder's report of 2026-12-07 with screenshots 23.png and 24.png, relayed as Task autobyteus-751 by `/project_task_manager`
- Triggering finding IDs: N/A
- Prior status: N/A
- Current status: requirements `Approved`; design `Ready`
- IDs affected: BEH-001..BEH-009, REQ-001..REQ-008, AC-001..AC-011, SCN-001..SCN-007, DEC-001..DEC-004
- Scenario basis: SCN-001..SCN-007 Supported Normal Scenarios
- Why recorded: first coherent baseline
- Sections: all of `requirements-doc.md`, `investigation-notes.md`, `design-spec.md`; `follow-ups.md` created (FU-751-01, FU-751-02)
- Supplements: `evidence/repro/RunListRow.arrow-751.repro.spec.ts` and its base output
- Product design evidence: the approved autobyteus-378 Runs view spec (UIT-005), read only
- Intended behavior changed: `Yes` (the Team/Org arrows begin to work; Workspaces arrows stop opening)
- Approval: Solution Designer within the direction (the Task asks to make the arrows behave the same; the approved 378 spec and the phone already define the arrow); founder informed through `handoff-751-sr001.md`
- Design/review basis: new
- Classification: `Small` / `Low` (renderer-only, existing owners' toggles, no contract or data change)
- Handoff: see `handoff-751-sr001.md`
- Downstream impact: implementation starts from the reproduction
- Remaining gaps: desktop reproduction on the base build left to API/E2E (machine load 146-168 during investigation); FU-751-01, FU-751-02
- Next action: implementation

## Follow-up sends

- 2026-12-07: FU-751-03 (urgent, added by API/E2E in its worktree `run-row-arrow-751-api-e2e`, `follow-ups.md`; the voice-input extension integration test's teardown race that fails the whole web suite) sent to `/project_task_manager` with its evidence and a suggested Task. Its `Sent` cell is filled when API/E2E's `follow-ups.md` is merged into this ticket; FU-751-01 and FU-751-02 are still to be sent with the ticket's result.
- 2026-12-07: PM decision on FU-751-03: no separate Task. Under TESTING.md Rule 9 (second point) it is fixed in this ticket as its own commit, labelled as a baseline fix. Cause, traced by reading: after the test's last dictation gets EXTENSION_OFF, `transcribe` (`autobyteus-web/stores/voiceInput/localVoiceInput.ts`) starts an unawaited `refreshAvailability()`. That runs `ExtensionManager.list()` → `loadedPart()` after the test's `afterEach` `stopAll()` has cleared the loaded parts. The result is a fresh `?load=3` import from the folder that `fs.rm` is deleting, which gives "Cannot find module" and ENOTEMPTY. Not a product defect: in the app the same refresh reuses the loaded part or loads it from an existing folder, and `stopAll` runs only at node shutdown. So nothing goes back to the PM. The fix is sent to `/api_e2e_engineer` for its branch: the test teardown awaits the list queries its doubles started before closing. No product code changes. The ticket's result names the test and the cause.
