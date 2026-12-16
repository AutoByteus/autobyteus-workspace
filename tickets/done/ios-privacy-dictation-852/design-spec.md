# Design Spec — autobyteus-852

## Solution And Approval Basis

- Current solution revision ID: SR-003 (an interrupted transcription can leave the temporary file; SR-002: the 10-minute automatic stop).
- Approved requirements baseline: `requirements-doc.md` SR-001, approved by the Solution Designer within the direction, founder informed 2026-12-15.
- Behavior-defining supplements: none (the policy text below is part of this design).
- User approval of the design: Not required (the direction does not ask for it).
- Design status: Ready.
- Canonical investigation notes: `investigation-notes.md` (this folder).
- Authorities read (2026-12-15): `references/design-principles.md`, `DESIGN.md` (root). `design-examples.md` not needed.
- Conflicts or discrepancies: none.

## Current-State Read

The policy is one Markdown file, `docs/privacy/ios-mobile-privacy-policy.md` (33 lines, S-1). GitHub renders it at the URL App Store Connect links to, and it is published by merging on `personal`. Nothing reads it programmatically: grep finds no in-app link (S-16) and no build step.

## Task Size And Architectural Risk (Mandatory)

- Task size: **Small**. One documentation file is rewritten; no code, configuration or build surface.
- Architectural risk: **Low**. No contract, persistence, security, concurrency, deployment or ownership change. The risk is wording accuracy, covered by AC-001/002 and the mapping below.
- Escalation trigger: if anyone finds the shipped behavior differs from a statement (S-IDs), stop and return to the Solution Designer; do not reword around it.

## Architecture Investigation Evidence

See `investigation-notes.md` S-1 to S-16 and the mapping table below; each policy statement cites its source.

## Intended Change

Rewrite `docs/privacy/ios-mobile-privacy-policy.md` to the text below: add dictation, the media cache, and a "Your choices" section; keep the other sections' meaning.

## Change Scope (Mandatory)

- In scope: UC-001 to UC-003. `docs/privacy/ios-mobile-privacy-policy.md` (Modify); this ticket's folder.
- Derived consumers: none (no reader in code; App Store Connect links to the GitHub URL, path unchanged).
- Deliberately left alone: the app code, Info.plist strings (accurate, S-2), Android, project rule files, App Store Connect.
- Follow-ups: FU-852-001, FU-852-002, FU-852-003.

## Terminology

"Node", "Voice Input" as in `GLOSSARY.md` / `extensions.md`. The policy uses "the computer" for a desktop node where plain language helps.

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current | Target | Spine IDs |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | Policy has no dictation text | Merge on `personal` → GitHub serves the new text at the same URL | DS-001 |
| UC-002 | Changed | No media cache / choices text | Same | DS-001 |
| UC-003 | New | — | `app-privacy-assessment.md` → PM → 851 | — (a message) |
| UC-004 | Passing through | Camera/QR, node, contact sections | Unchanged in meaning | DS-001 |

## Task Design Health Assessment (Mandatory)

- Change posture: Behavior Change (documentation of shipped behavior).
- Current design issue found: No.
- Structural triggers: none fire. No data contract, owner, interface or dependency is involved; "Vocabulary drift" was checked: the policy's words (node, Voice Input) match the product's.
- Deliberate deviations: none.
- Root cause classification: No Design Issue Found. The policy simply predates 848.
- Refactor needed now: No.

## Data Contract / Persisted Data

Not Affected: no stored or exchanged shape changes.

## Data-Flow Spine Inventory

| Spine ID | Scope | Use Case(s) | Attached At | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary End-to-End | UC-001, UC-002, UC-004 | - | Merge to `personal` | Reader opens the App Store policy link | The repository file | The only way the text reaches readers |

`Merge on personal -> GitHub blob/raw rendering of the file -> App Store Connect "Privacy Policy URL" -> reader`

Ownership, interfaces, dependencies, files beyond the one below, reusable structures, legacy removal: N/A (documentation only; nothing removed; no compatibility mechanism considered).

## Target Subsystem / Folder / File Mapping

| Path | Kind | Change | Responsibility |
| --- | --- | --- | --- |
| `docs/privacy/ios-mobile-privacy-policy.md` | File | Modify | The public iOS privacy policy |
| `tickets/in-progress/ios-privacy-dictation-852/` | Folder | Add | This ticket's records |

## The Policy Text (target)

Implementation writes this text. Changes to wording are fine if every statement still maps to the table that follows; facts may not be added or strengthened. Set the date to the merge date.

```markdown
# AutoByteus Mobile Privacy Policy

_Last updated: December 15, 2026_

AutoByteus Mobile is a native iOS companion app for connecting to an AutoByteus desktop or server node chosen by the user. The iOS app is designed as a client/wrapper for the user-selected AutoByteus node and does not provide a hosted AutoByteus cloud account by default.

## Data collected by the iOS app developer

The AutoByteus Mobile iOS app itself does not collect personal data for the app developer. The app contains no analytics or advertising services.

The app may store the following information locally on the user's device so the app can reconnect to the user's node:

- saved AutoByteus node URL or display name;
- local connection state needed to open the saved node;
- pending shared text or links that the user intentionally shares into the app;
- videos and audio files you have played from your node, kept in the app's cache so they play smoothly. The oldest are removed when the cache grows large, and a node's files are removed when you remove that node from the app.

This information is stored on the user's device and is not sent to the app developer by the native iOS app.

## Camera and QR scanning

AutoByteus Mobile may request camera access only so the user can scan a Phone Access QR code from their AutoByteus desktop or server node. Camera frames are used locally for scanning and are not stored or sent to the app developer by the native iOS app.

## Microphone and dictation

From version 1.5.18, you can dictate a message instead of typing it. The microphone button appears in a message box only when the node you are connected to has the Voice Input extension turned on.

- **Permission.** The app asks for microphone access the first time you tap the microphone button. If you decline, nothing is recorded. You can turn access on or off at any time in the iPhone Settings app, under AutoByteus.
- **When it records.** Only from your tap until you tap stop, for at most 10 minutes. At 10 minutes the app stops by itself and turns what you said into text, as if you had tapped stop. If you leave the app, take a call, or the microphone is disconnected, the recording ends and is discarded.
- **On your phone.** The recording is kept only in the app's memory while you dictate. It is not saved on your phone.
- **Where it goes.** When you tap stop, or the app stops at 10 minutes, the recording is sent to the node you are connected to, and nowhere else. On an AutoByteus node with Voice Input, a speech model on that computer turns it into text. The recording is not sent to the app developer or to an online speech service. The computer keeps the recording in a temporary file while it transcribes it, then deletes it. If AutoByteus or that computer stops while a recording is being transcribed (for example a crash or power loss), the temporary file can be left behind on that computer, in the Voice Input folder of AutoByteus's data (`extensions/voice-input/data/temp`). It stays there until you delete it or remove Voice Input. AutoByteus does not write the recording or its text to its logs. The app does not use Apple's speech recognition.
- **The text.** The text is added to your message box as a draft that you can edit or delete. Nothing is sent to an agent until you press Send. A message you send is handled like any typed message (see "Connecting to an AutoByteus node").
- **Someone else's node.** If you connect to a node run by another person or organization, your recording goes to their computer, and they decide how it is handled.

## Connecting to an AutoByteus node

When the user connects AutoByteus Mobile to an AutoByteus node, the app communicates with the node URL selected by the user. Data exchanged with that node, including messages you send, is controlled by the node operator and by the user's AutoByteus deployment. If the user connects to their own self-hosted node, that data is handled by their own system. If the user connects to a node operated by another party, that party may process data according to its own policies.

AutoByteus workflows may also use external model providers, tools, or integrations configured by the user or node operator. Those services are outside the native iOS app and are governed by the relevant service terms and privacy policies.

## Your choices

- **Camera and microphone.** Turn access on or off at any time in the iPhone Settings app, under AutoByteus.
- **A saved node.** Removing a node in the app deletes its saved entry and its cached videos and audio from your phone.
- **Everything on your phone.** Deleting the app removes the information it stored on your phone.
- **Data on a node.** Conversations and other data on a node are kept and deleted by that node: your own AutoByteus, or the person or organization that runs it. On your own computer, you can delete a temporary dictation file left by an interrupted transcription from the folder named above, or remove Voice Input, which deletes its folder.
- **The app developer** holds no data from the app, so there is nothing for the developer to delete. For questions, use the contact below.

## Contact

For privacy questions or support, open an issue at:

https://github.com/AutoByteus/autobyteus-workspace/issues
```

### Statement → evidence map (AC-001, AC-002)

| Statement | Source |
| --- | --- |
| No analytics or advertising services | S-6 |
| Media cache; oldest removed; removed with the node | S-14; `AppShellCoordinator.swift:147-152` |
| Button only when the node's Voice Input is on | S-11; 848 UC-004 (`voiceInputStore.ts:161-162`) |
| Asked at first tap; decline → nothing recorded | S-3 |
| Only tap → stop, ≤ 10 min; leave/call/disconnect ends and discards | S-3, S-4 |
| At 10 minutes the app stops by itself and the recording is transcribed and sent like a Stop (SR-002) | `ShellVoiceRecorder.swift:113-117` (`wav.full` → `finish()`); README:12 "On Stop or at ten minutes"; `voiceInputStore.ts:239-244` (`limitReached` → transcribe); 848 DEC-007; API/E2E API-01 statement 11 |
| Memory only, not saved | S-3, S-4 |
| Only to the connected node | S-7 |
| Speech model on that computer; no online service; not to the developer | S-12, S-13, S-6 |
| Temp file deleted after transcription | S-12 (`finally { fs.rm(audioPath) }`: also when transcription fails, or Voice Input is turned off or updated mid-way, since the process lives on) |
| Interrupted transcription can leave the file in `extensions/voice-input/data/temp` until deleted or Voice Input removed (SR-003) | S-12 (the file is written before transcription; only `finally` deletes it; nothing else reads or clears `temp/`: grep `temp` in `voice-input/server/index.mjs` lines 12, 37, 266-267); S-18 (Remove deletes `<id>/`, which holds `data/`); released `voice-input-v1.0.0` source identical (S-19). "can" because a normal quit was not measured |
| Not logged by AutoByteus | S-9, S-10, S-12 |
| No Apple speech recognition | S-2 |
| Draft; nothing sent until Send | S-8 |
| Someone else's node decides | S-7, DEC-003 |
| Removing a node deletes entry and cached media | `AppShellCoordinator.swift:147-152` |
| Deleting the app removes its stored data | iOS behavior for an app's containers; the app stores only in its own and its App Group container (S-14, `SavedNodeStore`, `PendingSharedInputStore`) |

## Key Tradeoffs

- More text than the bare minimum (choices, media cache) in exchange for meeting 5.1.1(i) and keeping the policy accurate (DEC-002).

## Risks

- Wording read as a promise. Mitigated by plain, factual statements, each mapped to a source, and the "someone else's node" limit.

## Design Walk (Mandatory)

| Walk | Result | Notes |
| --- | --- | --- |
| UC-001 | Pass | Every EU-1..EU-5 fact appears; nothing beyond the sources |
| UC-002 | Pass | Media cache, removal, app deletion, settings, node-held data |
| UC-003 | Pass | Assessment written; sent via PM at the end |
| UC-004 | Pass | Camera, node (one added clause "including messages you send"), contact unchanged in meaning |
| Change inventory | Pass | One file plus the ticket folder |

## Guidance For Implementation

- Reproduction: none (documentation).
- Check: render the Markdown (GitHub preview or any renderer); keep the path. The heading text "Microphone and dictation" is what AC-004 checks at the public URL.
