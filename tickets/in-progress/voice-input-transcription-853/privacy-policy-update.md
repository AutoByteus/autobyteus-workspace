# iOS privacy policy update for 853 (REQ-017)

- **Owner of the edit and its publication:** the delivery engineer of this ticket (docs sync).
- **File:** `docs/privacy/ios-mobile-privacy-policy.md` on this branch. Keep the path: App Store Connect's "Privacy Policy URL" links to this file's GitHub page (852 design spec, S-1).
- **Publication:** merging this ticket into `personal` publishes it. No separate repository is involved, and there is no other step.
- **When:** in the same merge that carries the web changes, so before the catalog entry (release step 4) makes Other server reachable from phones.
- **Check after the merge:** the blob and raw URLs serve the new text, as 852's AC-004 did (`tickets/done/ios-privacy-dictation-852/api-e2e-execution-coverage-report.md`, API-06).
- **Authority:** the text applies approved REQ-017. The Solution Designer wrote it, and it is reported to the founder.

## Edits

1. Set `_Last updated:` to the date of the merge.
2. Replace the whole "**Where it goes.**" bullet under "Microphone and dictation" with this text:

```markdown
- **Where it goes.** When you tap stop, or the app stops at 10 minutes, the recording is sent to the node you are connected to. In Voice Input's settings, the node's owner chooses who turns it into text: **Built-in**, a speech model that runs on the node's own computer, or **Other server**, a transcription server the owner enters, such as another of the owner's computers or an online transcription service. The node sends the recording only to that choice. It is not sent to the app developer. AutoByteus keeps the recording in a temporary file while it is transcribed, then deletes it. If AutoByteus or its computer stops while a recording is being transcribed (for example a crash or power loss), the temporary file can be left behind on that computer, in the Voice Input folder of AutoByteus's data (`extensions/voice-input/data/temp`). It stays there until you delete it or remove Voice Input. AutoByteus does not write the recording or its text to its logs. A transcription server that is not AutoByteus, such as an online service, handles the recording under its operator's own terms. The app does not use Apple's speech recognition.
```

3. Leave every other line unchanged. That includes "Someone else's node", "Data on a node" and "The app developer". They stay true: the node's owner makes the choice, and the developer still receives nothing.

## Why

852's text says that the recording goes "nowhere else" and is "not sent … to an online speech service". With Voice Input 2.0.0, a node's owner can choose Other server, which may be another computer or an online service (REQ-002, DEC-011). The policy has to say so before phones can reach that path (REQ-017).
