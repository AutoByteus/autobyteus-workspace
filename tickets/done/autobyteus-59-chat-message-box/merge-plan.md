# Merge Plan: autobyteus-59, the application chat's message box

For the Project Task Manager. Nothing is pushed; delivery holds until cleared.

## What Would Be Pushed To `origin/personal`

1. The ticket merge: `codex/autobyteus-59-chat-message-box` into `origin/personal` (13324d3376),
   `--no-ff`, by way of `finalize/autobyteus-59-chat-message-box`.
2. The beta's version commit and its tag (`v1.5.21-beta.4` if still free). No stable.
3. The application SDK 0.6.1 commit (four package versions, the starter's ranges, the minimum
   AutoByteus version, one row of the compatibility table), merged the same way, and the tag
   `application-sdk-v0.6.1`, which publishes to npm.

Releases are the user's decision of 2026-12-24.

## Files Outside `tickets/`

| File | Change |
| --- | --- |
| `autobyteus-application-frontend-sdk/src/agent-chat/agent-chat-view.ts` | The message box is sized by rows |
| `autobyteus-application-frontend-sdk/src/agent-chat/agent-chat-styles.ts` | Its style |
| `autobyteus-application-frontend-sdk/tests/agent-chat-fake-dom.mjs` | Test support for that |
| `autobyteus-web/tests/e2e/app-pages/application-chat-message-box-probe.mjs` | New probe |
| `autobyteus-web/tests/e2e/app-pages/application-voice-input-probe.mjs` | Adjusted to the new box |
| `autobyteus-web/package.json` | One script line for the probe |
| `TESTING.md` | New Rule 16: prove a fit of pixels at a real scale |
| `TEST-CATALOG.md` | The `app-pages` group covers the SDK's chat |

No server, data, GraphQL, contract or workflow change. No migration.

## User-Visible Text

- The message box in an application's built-in chat no longer shows a scrollbar while what you
  typed fits, also on scaled screens and when zoomed. It still grows line by line, and scrolls only
  when the text passes its largest height.
- An application shows the fix once its publisher rebuilds it with application SDK 0.6.1 or later.
- Known gaps: not run on a physical scaled screen, macOS, Windows or a real iPhone; on the phone
  web app a send refused after you left the application still comes back into a one-line box with a
  scrollbar until the next key press, as before. A beta's notes are generated, so these lines do
  not reach them.

## Checks

- Secret Gate on `origin/personal..HEAD`: pass.
- No private application is named in the diff, the commit messages or the ticket documents.
- Test-owned instances and invented data.
- Gates on the integrated commit: both typechecks, `codegen:check`, licensing, artifact hygiene,
  test catalog, module cycles: pass.
- Before the tag: the release guide's checks (release smoke on the five runtimes, the signed-in
  Grok check, the extensions catalog and applications listing checks).

## Note On Timing

`v1.5.21-beta.3` (autobyteus-944) still had its macOS and iOS jobs waiting for runners at
10:11 UTC on 2026-12-24. The next beta would follow it.
