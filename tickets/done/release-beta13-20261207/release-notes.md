## What you need to do

- **Nothing, beyond keeping your nodes on the same version as the app.** This beta converts no data. A Docker node started from the desktop is asked to update about 2 minutes after the desktop starts. A node that does not update by itself needs `autobyteus-docker update --name <node> --version 1.5.15-beta.13` (or `--all`).

## What changed in this beta

- **You can set up an application even when its default agent runtime can't run on your computer** (for example, Codex isn't signed in). The application's page opens, says what is missing, and lets you choose another runtime or model and enter. The same page offers the fix: sign in to the runtime, add an API key, install the runtime, or reset a saved choice that no longer works, then **Check again** without losing unsaved changes. While an application page has unsaved changes, **Save** and **Cancel** stay in view. An application whose default runtime is not ready is no longer taken out of service, which had left its setup page unable to load or save.
- **The compaction card sits where the compaction happened again.** When an agent's context was compacted in the middle of a response (Claude, Grok, DeepSeek Harness, Antigravity), the card appeared below the whole response. Now what came before the compaction stays above the card and the rest follows below it: while you watch, after a reload during the response, and after a reconnect.

## Known gaps in this beta

- On a phone, the Files screen can show "Folder contents could not be loaded" for a folder tapped right after the screen opens. This is not fixed yet.
- The demo in the iOS app still cannot open a Team, an Org or one of their members.
- One of our automated tests still fails because the test itself is out of date. No fault in the app is known from it.

**Full Changelog**: https://github.com/AutoByteus/autobyteus-workspace/compare/v1.5.15-beta.12...v1.5.15-beta.13
