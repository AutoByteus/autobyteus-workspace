# Solution Revision Record — autobyteus-852

## Revision Index

| Revision ID | Phase | Trigger / Report / Round | Finding IDs | Prior Status | Current Status | Affected Behavior / Requirement IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Mixed | Task autobyteus-852 (2026-12-15) | N/A | N/A | Requirements Approved; Design Ready | UC-001..004, REQ-001..005 | Small / Low → implementation |
| SR-002 | Mixed | API/E2E note on API-01 statement 11 (2026-12-15) | API-01 #11 | Approved; Ready | Approved; Ready | REQ-001, AC-001 | Two policy sentences name the 10-minute automatic stop; Small / Low → implementation |

## Revision Entries

### SR-001 — Policy update for dictation, and the App Privacy assessment

- Phase and classification: Initial Baseline (requirements and design).
- Trigger: Task autobyteus-852 from the PM; the founder's "Yes, please also arrange privacy updates immediately".
- Triggering finding IDs: N/A.
- Prior status: N/A.
- Current status: requirements Approved; design Ready.
- IDs affected: UC-001..004, REQ-001..005, AC-001..005, DEC-001..005.
- Scenario basis: shipped dictation facts EU-1..EU-5 (investigation notes).
- Why recorded: first coherent baseline.
- Canonical sections: all new.
- Supplements: `app-privacy-assessment.md` (for 851).
- Product design evidence: none.
- Intended behavior changed: documentation of shipped behavior; no product change.
- Approval: the Solution Designer within the direction; the founder informed in the SD conversation on 2026-12-15. He also confirmed the dictation path in his own words ("using the voice and send to the computer to do transcription. And then just the input into the agent … input area").
- Behavior-defining supplements: none.
- Design basis invalidated: N/A.
- Classification: Small / Low (design-spec.md).
- Applied handoff rule: Small/Medium and Low → `/implementation_engineer` (handoff.md).
- Downstream impact: none.
- Remaining gaps: A-1, A-2 (assumptions, stated in the assessment); FU-852-001..003.
- Next action: implementation writes the policy text; validation; delivery merges on `personal` and checks the public URL (AC-004).

### SR-002 — The 10-minute automatic stop

- Phase and classification: Refinement (requirements wording and design text; evidence-led).
- Trigger: API/E2E engineer, `evidence/api-e2e/API-01-statement-check.md` statement 11 (in its worktree `ios-privacy-dictation-852-api-e2e`): "When you tap stop" leaves out the automatic stop at 10 minutes, which also transcribes and sends the recording to the same node (`ShellVoiceRecorder.swift:113-117`; `voiceInputStore.ts:239-244`; README:12). Nothing in the sentence was false, but a reader could think a 10-minute recording is discarded.
- Prior / current status: requirements Approved, design Ready → unchanged status, text revised.
- IDs affected: REQ-001 (one clause), AC-001 (one map row); policy bullets "When it records" and "Where it goes".
- Intended behavior changed: the policy now describes one more shipped fact; the app is unchanged.
- Approval: the Solution Designer within the direction (accuracy of the same policy); the founder informed in the SD conversation.
- Classification: Small / Low, unchanged.
- Applied handoff rule: Small/Medium and Low → `/implementation_engineer`.
- Downstream impact: API/E2E re-checks statements 10 and 11 only; the other statements' results stand (unchanged text).
- Next action: implementation applies the two sentences.

### Urgent follow-ups sent during SR-002 (rows in API/E2E's `follow-ups.md`; the Sent column is filled when its documents return)

- FU-852-004 (NAS-80 not named by a test): sent to the PM 2026-12-15 → **autobyteus-854**.
- FU-852-005 (`test:native-input-history` cannot collect): sent to the PM 2026-12-15 → its home is the existing **autobyteus-827** (PM added the evidence there).
