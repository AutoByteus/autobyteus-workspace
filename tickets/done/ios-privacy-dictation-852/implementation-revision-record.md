# Implementation Revision Record: autobyteus-852 (ios-privacy-dictation-852)

The current file and `implementation-handoff.md` remain authoritative.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer, `handoff.md` (direct route) | N/A | `Initial Baseline` | SR-001 | Implemented; ready for API/E2E |
| IR-002 | Solution Designer, SR-002 message (from API/E2E's API-01 statement 11) | API-01 #11 | `Requirement Refinement` | SR-002 | Two dictation bullets name the 10-minute automatic stop; ready for API/E2E |
| IR-003 | Solution Designer, SR-003 (reopened ticket), `handoff.md` § "SR-003 round" | SR-003 (U-1) | `Requirement Refinement` | SR-003; CRR-001, API-REV-001/002, DR-001/002 (earlier rounds) | The policy states the interrupted-transcription temp file and how to delete it; ready for API/E2E |

## Revision Entries

### IR-001 — The iOS privacy policy covers dictation, the media cache and your choices

- Triggering role, report path, and round: Solution Designer, `handoff.md`, round 1
- Triggering finding IDs: N/A
- Classification: `Initial Baseline`
- Prior authoritative result: N/A
- Current authoritative result: the policy is the design's target text verbatim; classification `Small` / `Low` confirmed
- Related solution revision IDs: SR-001
- Related architecture-review revision IDs: N/A
- Related code-review revision IDs: N/A
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Why this baseline or implementation revision is recorded: first implementation of the package
- Approved behavior or requirement IDs affected: UC-001, UC-002, UC-004; REQ-001..004 (REQ-005 is the Solution Designer's message)
- Implementation delta:
  - New sections "Microphone and dictation" and "Your choices".
  - The media cache is added to the local-data list.
  - "No analytics or advertising services" is added.
  - ", including messages you send," is added in the node section.
  - The date is December 15, 2026.
- Changed files or areas: `docs/privacy/ios-mobile-privacy-policy.md` (commit 10a0fe0428); this ticket's implementation documents and evidence (the next commit on the branch)
- Local validation and result: `implementation-handoff.md` "Checks Run" (IMP-01..05, all pass; two checks not run without an install, with reasons)
- Next recipient or routing: the recipient `get_handoff_rules` returns for the direct route (API/E2E)
- Remaining limitations or risks: the date must equal the merge date (delivery changes it if the merge is on another day); U-1 (FU-852-003)

### IR-002 — The 10-minute automatic stop (SR-002)

- Triggering role, report path, and round: Solution Designer, SR-002 in `solution-revision-record.md`; it follows API/E2E's `evidence/api-e2e/API-01-statement-check.md` statement 11; round 2
- Triggering finding IDs: API-01 #11
- Classification: `Requirement Refinement` (the design's target text changed; no behavior change in the product)
- Prior authoritative result: IR-001, the SR-001 text, which said only "When you tap stop" for when the recording is sent
- Current authoritative result: the policy is the SR-002 target text verbatim; classification `Small` / `Low` confirmed
- Related solution revision IDs: SR-002
- Related architecture-review revision IDs: N/A
- Related code-review revision IDs: N/A
- Related API/E2E revision IDs: N/A (API-01 statement 11)
- Related delivery revision IDs: N/A
- Why this baseline or implementation revision is recorded: the design's target text changed
- Approved behavior or requirement IDs affected: REQ-001, AC-001 (UC-001)
- Implementation delta: "When it records" gains "At 10 minutes the app stops by itself and turns what you said into text, as if you had tapped stop."; "Where it goes" begins "When you tap stop, or the app stops at 10 minutes, the recording is sent…"
- Changed files or areas: `docs/privacy/ios-mobile-privacy-policy.md` (commit 86a8509514, 2 lines); this record, the handoff and `evidence/implementation/IMP-06-*` (the next commit)
- Local validation and result: IMP-06 (identical to the target; renders), IMP-07 (only the two sentences changed); the reuse of IMP-02, IMP-04 and IMP-05 is stated in the handoff's Checks Run
- Next recipient or routing: the recipient `get_handoff_rules` returns for the direct route (API/E2E)
- Remaining limitations or risks: unchanged from IR-001 (the date must equal the merge date; U-1)

### IR-003 — An interrupted transcription can leave the temporary file (SR-003)

- Triggering role, report path, and round: Solution Designer, SR-003 in `solution-revision-record.md` and `handoff.md` § "SR-003 round"; round 3, on the reopened ticket
- Triggering finding IDs: SR-003 (investigation-notes U-1, now a fact)
- Classification: `Requirement Refinement` (the design's target text changed; no product change)
- Prior authoritative result: IR-002, merged on `personal` (`ce9c8dbcb1`): "then deletes it" with no exception
- Current authoritative result: the policy is the SR-003 target text verbatim; classification `Small` / `Low` confirmed
- Related solution revision IDs: SR-003
- Related architecture-review revision IDs: N/A
- Related code-review revision IDs: CRR-001 (earlier round)
- Related API/E2E revision IDs: API-REV-001, API-REV-002 (earlier rounds)
- Related delivery revision IDs: DR-001, DR-002 (earlier rounds)
- Why this baseline or implementation revision is recorded: the design's target text changed
- Approved behavior or requirement IDs affected: REQ-001, REQ-002, AC-001, AC-002 (UC-001, UC-002)
- Implementation delta: "Where it goes" gains the two interruption sentences after "…then deletes it."; "Your choices → Data on a node" gains how to delete such a file or remove Voice Input. No future fix is mentioned. The date stays December 15, 2026.
- Changed files or areas: `docs/privacy/ios-mobile-privacy-policy.md` (commit 68c4342dae on `codex/ios-privacy-dictation-852-r2`, 2 lines); this record, the handoff and `evidence/implementation/IMP-08-*` (the next commit)
- Local validation and result: IMP-08 (identical to the target; renders), IMP-09 (only the two additions); spot checks at `voice-input-v1.0.0` and in `extensions.md` (handoff "Self-review"); the reuse of IMP-02, IMP-04 and IMP-05 is stated in the handoff's Checks Run
- Next recipient or routing: the recipient `get_handoff_rules` returns for the direct route (API/E2E)
- Remaining limitations or risks: a normal quit mid-transcription was not measured (U-1); Remove deletes the folder only when Voice Input stops within 5 s; the date must equal the merge date
