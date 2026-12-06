## What changed in this beta

- **Phone Setup, Same Wi-Fi or LAN, now works the first time.** Phone Setup's **Same Wi-Fi or LAN** way no longer says "This computer isn't on a Wi-Fi or LAN network" on a computer that is on Wi-Fi, when you have not yet allowed that network. The desktop's own node now accepts this computer's own check of its Wi-Fi address, so the way shows as ready and offers **Allow and show QR code**, and you can connect a phone over your home Wi-Fi for the first time. Other devices on a network you have not allowed are still refused until you allow it.
- **Delegated agents and Teams shut down by one clear rule when idle.** A delegated agent or a delegated Team that finished its work still shuts down one grace period (10 minutes by default; the setting is `AUTOBYTEUS_TASK_EXECUTION_IDLE_SHUTDOWN_GRACE_MS`) after it went quiet or its last background task ended. The grace period and the guards are unchanged: a run that is working, waiting for your approval, or holding a running background task is never shut down, and the next message restores it with its conversation.
  - A Team that was not quiet when its timer fired now gets one more grace period instead of waiting for a later signal, so a quiet Team is no longer left running because one quiet signal was missed.
  - A delegated agent may shut down a little earlier than before in one case: where an event that changed nothing (a notice, a second "idle") used to restart its countdown while it sat idle, the countdown now runs from the moment it went quiet.

No action is needed from you to use these changes.

## Known gap in this beta

- **The Grok runtime's release smoke check was not run for this beta.** The Grok command-line tool was not installed on the machine that cut this release, so the three Grok scenarios of the pre-release check did not run. This was approved for this beta only. The Claude, Codex, Antigravity and AutoByteus scenarios all passed (10 of 10). If you use the Grok runtime, report any problem you see with it in this beta.
- Only macOS was measured for the Phone Setup change. A second device on the same Wi-Fi was not tried live; its refusal is covered by tests.

**Full Changelog**: https://github.com/AutoByteus/autobyteus-workspace/compare/v1.5.15-beta.10...v1.5.15-beta.11

