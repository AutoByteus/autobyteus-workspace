# Android dictation and Built-in speech detection

Built-in now checks for speech before transcription instead of rejecting recordings based on volume. It handles longer takes in smaller sections and reduces repeated words at decoder restarts. On Android, a take of at least one second containing only digital zeros is treated as interrupted and is not uploaded.

## What you need to do

- Update the Android app to this beta. On the computer that transcribes speech, open **Settings → Extensions → Voice Input → Update** and install **2.0.2**. The app update alone does not update the speech server.
- If your phone connects to a node using **Other server**, update Voice Input on that node and on the computer running **Built-in**. A third-party speech service is not changed by this update.
- Keep the computer online while the update prepares the new runtime and dependencies. Your existing speech model and provider settings are kept. Wait for **Ready**, then try a short phrase. If the recording is interrupted, check the microphone and retry. Your draft stays intact.

## Limits

Controlled Android tests used synthesized audio. The physical microphone and room were not verified. Recognition can still vary, particularly across languages or where the speaker repeats words at a decoding boundary.
