## What you need to do

If you need the old Model Routing logs, save a copy **before upgrading**. At startup, this update permanently removes the legacy usage-event, decision, switch and proposal logs. Run conversations and router request history are kept. Rollback is not supported. If you need to go back, contact support rather than installing an older version.

## What's new

- **Model Routing:** Decisions now shows the last 90 days of router requests, including proposals, failures and cancellations. A failed turn shows the router’s progress and keeps your edits when a suggestion arrives.
- **Native Claude:** Conversations with many images can now continue after an image-size error. Choose **Continue** to retry. AutoByteus sends smaller copies when needed without changing your stored messages or pinned images. The first request with resized images can restart the prompt cache and may retry Claude’s thinking step. **Stop** can take longer to respond during that first resize.

## What we tested

The controlled usage-limit switch tests passed. We did not test a live switch from a model blocked by a real usage limit. Only Kimi on the native AutoByteus runtime was blocked during testing, and that runtime does not yet classify usage-limit errors.

**Full Changelog**: https://github.com/AutoByteus/autobyteus-workspace/compare/v1.5.19-beta.2...v1.5.19-beta.3
