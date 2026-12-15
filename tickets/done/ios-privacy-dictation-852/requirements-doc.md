# Requirements Document — autobyteus-852

## Document Status

- Status: **Approved** (SR-001).
- Package: autobyteus-852, "Update the public iOS privacy policy for dictation and verify App Privacy answers for build 404".
- Requested by: Project Task Manager (`project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), for the founder ("Yes, please also arrange privacy updates immediately", 2026-12-15).
- Requirements owner: Solution Designer. Date: 2026-12-15.
- Approved by: the Solution Designer within the direction; the founder informed in the SD's conversation on 2026-12-15.
- Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/ios-privacy-dictation-852`, branch `codex/ios-privacy-dictation-852`, base `origin/personal` `a7ebaa88b0`. Finalization target `personal`; no release.
- Evidence: `investigation-notes.md`; answer for 851: `app-privacy-assessment.md`.

## Problem And Desired Outcome

- **Problem:** iOS 1.5.18 (404) adds dictation (microphone). The public policy (`docs/privacy/ios-mobile-privacy-policy.md`, linked from App Store Connect) does not mention the microphone or dictation. It also has no retention/deletion or consent-withdrawal text (Guideline 5.1.1(i)), and it does not mention the on-phone media cache (S-14).
- **Desired outcome:** the policy at its public URL says in plain language what the shipped app does with dictation. It also covers what the app keeps on the phone, and how a user turns access off or deletes data. It makes no claim beyond the facts in the investigation. 851 gets the App Privacy verdict with evidence.

## Use Cases

| UC ID | Kind | Actor and trigger | Steps → outcome | Errors and refusals | Status | Current (evidence) | Desired | Validity |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | A prospective or current user reads the privacy policy (App Store listing link or GitHub) | Opens the URL → reads what happens to their voice when they dictate | — | Changed | No dictation text (S-1) | A "Microphone and dictation" section matching EU-1 to EU-5 | Supported Normal (Task; Guideline 5.1.1(i)) |
| UC-002 | User | The same reader wants to know what stays on the phone and how to remove it or withdraw access | Reads the local-data and "your choices" text | — | Changed | Local list lacks the media cache; no deletion/withdrawal text (S-1, S-14) | Complete local list; how to turn off camera/microphone, remove a node, delete the app | Supported Normal (5.1.1(i)) |
| UC-003 | Owner / 851 | The founder answers App Store Connect privacy questions for 404 | Reads the assessment → keeps or changes the answers himself | Unverified points listed | New | — | `app-privacy-assessment.md` delivered via the PM | Supported Normal (Task) |
| UC-004 | User | Reader of the camera/QR and node sections | As today | — | Passing through | S-1 | Unchanged meaning | Supported Normal |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why not a use case | Evidence |
| --- | --- | --- | --- |
| A policy for the Android app | Out of scope | The Task names the iOS policy and build 404 | Task |
| Legal review or attestation | Out of scope | "do not make unsupported promises or legal attestations" | Task |

## Scope Guardrail (Mandatory)

### In Scope
UC-001 to UC-003: `docs/privacy/ios-mobile-privacy-policy.md`, and this ticket's assessment.

### Out Of Scope
- Any code, Info.plist, privacy manifest or in-app link change (Task: no code change). Found gaps go to follow-ups.
- App Store Connect edits, binaries, releases, submission (Task).
- The Android app's policy.
- Project rule files (`DESIGN.md`, `TESTING.md`, `RELEASE.md`, `AGENTS.md`).

### Non-Goals
- Legal wording, warranties or promises about nodes run by others.

### Preserved Behavior Boundary
- UC-004: the camera/QR and node sections keep their meaning; the URL and file path stay the same (App Store Connect links to it).

### Prerequisites
None.

### Review Authority
The founder decides scope. Reviewers judge against this document and the design spec's Change Scope.

## Requirements

- **REQ-001 (UC-001):** the policy has a "Microphone and dictation" section stating only investigated facts:
  - microphone access is asked at the first tap of the microphone button and can be turned off in iPhone Settings;
  - the app records only between tap and stop (at most 10 minutes; at 10 minutes it stops by itself and the recording is transcribed and sent like a Stop, SR-002); leaving the app or an interruption ends and discards it;
  - the recording stays in the app's memory and is not saved on the phone;
  - on Stop it goes only to the connected node; on an AutoByteus node with Voice Input it is transcribed on that computer, and is not sent to the developer or to an online speech service; the temporary file is deleted after transcription, except that a transcription interrupted by AutoByteus or the computer stopping can leave it on that computer until the user deletes it or removes Voice Input (SR-003); AutoByteus does not log the recording or its text;
  - the text goes into the message box as an editable draft; nothing is sent until Send; a sent message is handled like a typed one;
  - with a node run by someone else, the recording goes to that operator's computer and its handling is theirs;
  - dictation is in version 1.5.18 and later; the app does not use Apple's speech recognition.
- **REQ-002 (UC-002)** (SR-003 adds: how to delete a temporary dictation file left on the user's own node):
  - the local-data list adds the media cache (and its removal with the node);
  - a "Your choices" section covers: turning off camera or microphone access; removing a saved node (deletes its entry and cached media); deleting the app (removes what it stored on the phone); data on a node is kept and deleted by that node's operator; the developer holds no data from the app.
- **REQ-003 (UC-001, UC-002):** plain language, short sentences; no absolute or legal promises beyond the facts; "Last updated" set to the merge date.
- **REQ-004 (UC-004):** the camera/QR, node and contact sections keep their meaning; the file path is unchanged.
- **REQ-005 (UC-003):** the assessment states whether "Data Not Collected" remains accurate, with sources, the unverified points and what would change the answer. It reaches 851 through the PM.

## Acceptance Criteria

- **AC-001 (REQ-001, REQ-003):** each statement in the dictation section maps to an investigation source (S-ID). A reviewer checks the mapping table in the design spec against the text.
- **AC-002 (REQ-002):** the local-data and "Your choices" statements map to S-3, S-14 and `AppShellCoordinator.swift:147-152`.
- **AC-003 (REQ-004):** diff shows the camera/QR, node and contact sections unchanged in meaning; same path.
- **AC-004 (REQ-003):** after the merge on `personal`, `https://github.com/AutoByteus/autobyteus-workspace/blob/personal/docs/privacy/ios-mobile-privacy-policy.md` and its raw URL serve the new text (the dictation heading and the new date).
- **AC-005 (REQ-005):** `app-privacy-assessment.md` sent to the PM for 851.

## Data Continuity And Acceptable Loss

No data changes. Documentation only.

## Decisions

| ID | Decision | Owner | Reasoning |
| --- | --- | --- | --- |
| DEC-001 | Assessment: "Data Not Collected" remains accurate; no App Store Connect change recommended. | Solution Designer (the owner decides the answers) | Apple's "collect" needs access by the developer or its code-level partners beyond real-time servicing. The audio reaches only the user's chosen node, is transcribed locally and deleted, and is not logged (S-7, S-9, S-12, S-13). |
| DEC-002 | Also add retention/deletion, consent withdrawal and the media cache to the policy. | Solution Designer | Guideline 5.1.1(i) requires retention/deletion and revoking consent; the media cache is on-phone data the list omits (S-14). Same document, same goal (an accurate policy); no code. |
| DEC-003 | State the node-side facts for "an AutoByteus node with Voice Input" and leave other nodes to their operator. | Solution Designer | A paired node's page decides where the audio goes (S-7); only the official software's handling is verified. |
| DEC-004 | Say "version 1.5.18 and later" for dictation. | Solution Designer | The policy goes live before 1.5.18 ships; the listed 1.5.15 has no dictation. |
| DEC-005 | In-app policy link and privacy manifest are follow-ups (FU-852-001, -002), not done here. | Solution Designer | Both need code; the Task excludes code. 1.5.15 (380) was approved without them, so they do not block 851 by evidence. |
