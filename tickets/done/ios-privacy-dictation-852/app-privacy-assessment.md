# App Privacy Assessment — iOS 1.5.18 (404), dictation (autobyteus-852, for autobyteus-851)

This is an engineering assessment against Apple's published definitions. It is not legal advice or an attestation. The owner gives the App Store Connect answers.

## Answer

- **"Data Not Collected" stays accurate for 1.5.18 (404).** No App Store Connect privacy answer needs to change for dictation.
- **Microphone purpose string:** accurate as shipped. No change.
- **Public privacy policy:** it was missing dictation. This ticket updates it on `personal` (the URL App Store Connect already links to).

## Why (facts, from the shipped source; investigation-notes.md S-1 to S-16)

| Apple's test | What 1.5.18 does | Result |
| --- | --- | --- |
| Does the data leave the phone? | Yes: on Stop, the recording goes to the node the user connected to, and only to it (S-7). | Leaves the phone |
| Can the developer access it? | No. The developer runs no node users connect to (A-1). The app has no analytics, advertising or third-party SDK (S-6). | No developer access |
| Can the developer's "third-party partners" access it? | Apple defines partners as vendors "whose code you've added to your app". The app has none (S-6). Transcription runs on the user's own computer with a local Whisper model; no online speech service (S-13). | No partner access |
| Kept longer than needed to serve the request in real time? | On the official node: kept in a temp file during transcription, then deleted (S-12). Not logged (S-9, S-10, S-12). The phone keeps it only in memory (S-3). | Normally real-time only. An abrupt stop can leave a file on the node until deletion or removal of Voice Input (see SR-003 below). |
| Text | Goes into the draft in page memory. Sent only when the user presses Send, then handled like typed text on the user's node (S-8). | Same as typed messages, already covered |

So no Audio Data (or other user content) reaches the developer or its partners. Under Apple's definition, dictation is not "collected".

## What would change the answer

- The developer starting to run nodes (hosted AutoByteus) that App Store users connect to (A-1).
- Adding analytics, crash reporting or another third-party SDK to the app.
- Transcription moving to an online service the developer chooses.

## Unverified points (stated plainly)

- A-1 rests on the owner's own published policy text, not on code.
- A-2, now substantiated (SR-003): build 404 is `release-ios.yml` run #404, the push of tag `v1.5.18-beta.3` (`7570ade7f8`). The build number is the run number, and that run's upload step finished at 17:56 CET, matching App Store Connect's upload time. The binary itself was not inspected.
- The physical microphone path is proven by design and simulator tests, not on a real iPhone (848 FU-002).

## Adjacent findings (not dictation, need code; recorded as follow-ups, not blocking by evidence)

- FU-852-001: no in-app link to the privacy policy. Guideline 5.1.1(i) asks for one "within the app". 1.5.15 (380) was approved without it.
- FU-852-002: no privacy manifest (`PrivacyInfo.xcprivacy`), although the app uses `UserDefaults`, a "required reason" API. Build 404 processed to Ready to Submit, so the upload was not rejected.

## Sources

- Apple, App privacy details: https://developer.apple.com/app-store/app-privacy-details/ (fetched 2026-12-15)
- Apple, App Review Guidelines 5.1.1: https://developer.apple.com/app-store/review/guidelines/ (fetched 2026-12-15)
- Shipped source: tag `v1.5.18-beta.3`; Voice Input `autobyteus-extensions` `0b81a63`; voice runtime `v0.3.2` (paths in investigation-notes.md)

## SR-003 (reopened 2026-12-15): the interruption exception

- **Fact:** the node deletes the temporary recording after transcription. It also deletes it when transcription fails, or when Voice Input is turned off or updated mid-way. If AutoByteus or the computer stops while transcribing (a crash, power loss), the file can stay in `extensions/voice-input/data/temp` on that computer until someone deletes it or removes Voice Input. Nothing clears it at the next start (investigation-notes S-12, S-18, S-19). Whether a normal quit mid-transcription leaves it was not measured, so the policy says "can".
- **Effect on the answer: none.** The leftover file stays on the user's own computer (or that of the node operator the user chose). The developer and any third-party partner still have no access. Apple's "collect" turns on such access ("allows you and/or your third-party partners to access it"), not on how long the user's own device keeps it. "Data Not Collected" stays accurate.
- **Policy:** the public text now states the exception and how to delete such a file (SR-003). It makes no promise about a future fix.
- **Build 405:** `v1.5.18-beta.4` (run #405, in progress at 17:55Z) has no change in the iOS app, the web dictation code, the dictation route or logging (S-20). The same assessment would apply to it.
