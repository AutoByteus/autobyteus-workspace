## What's New

- Applications open at once. AutoByteus no longer asks the agent runtime (Codex, Claude and the others) whether it is ready before it opens an application, on the computer or on the phone. What an application saved can be read even when its runtime is slow or does not answer.
- When an application's agent cannot run (signed out, a missing API key, Codex not installed), the agent says so when you use it, with where to fix it: in the application's chat and in its agent activity.
- "Not set up" is now about the application itself: a saved choice that no longer works or a required setting that is missing.
- If you build applications: `requireRunnable` now checks only what is saved. Whether a runtime can run your agent is reported by the start or the first message.

## Fixes

- When Codex is not installed, you now read one plain sentence instead of technical text with folder names.
- A Codex program that stops as soon as it starts no longer shuts down AutoByteus's server.

## Known gaps

- On an application's run page, a signed-out agent says to sign in and continue, but the page has no button for it. Sign in under Settings → Agent Runtimes and send again from the application.
- Not tried on Windows.
