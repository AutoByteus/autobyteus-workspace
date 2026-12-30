## What you need to do
- **Update AutoByteus on your computer and on every node together.** Until both have this version, a window cannot read that node's applications.
- **Updating from a version before 1.5.14?** Open AutoByteus once with 1.5.21, then update.
- **If you use AutoByteus on your phone:** update AutoByteus on the computer or Docker node your phone is paired with. The phone app itself needs no update for this.
- **If you build applications:** rebuild with application SDK 0.9.1 (needs 1.5.22-beta.5 or later) to get the corrected message for a removed computer. `translations` in `application.json` is not in a published Application SDK yet; declare it only once your application requires an AutoByteus and an SDK that have it, because older ones refuse the package.

## What's New
- Applications open at once. AutoByteus no longer asks the agent runtime (Codex, Claude and the others) whether it is ready before it opens an application, on the computer or on the phone. What an application saved can be read even when its runtime is slow or does not answer.
- When an application's agent cannot run (signed out, a missing API key, Codex not installed), the agent says so when you use it, with where to fix it: in the application's chat and in its agent activity.
- "Not set up" is now about the application itself: a saved choice that no longer works or a required setting that is missing.
- If you build applications: `requireRunnable` now checks only what is saved. Whether a runtime can run your agent is reported by the start or the first message.
- Applications can now have their name and description in your language. With AutoByteus in Chinese, an application that provides Chinese texts shows them on the Applications page, its own page's header and menus, the sidebar, the run list, Agents and Agent Teams, the Key Vault, computers, and on a paired phone. Switching the language in Settings changes the names at once, and searching Agents and Agent Teams finds them by either language.

## Fixes
- When Codex is not installed, you now read one plain sentence instead of technical text with folder names.
- A Codex program that stops as soon as it starts no longer shuts down AutoByteus's server.
- Two server settings, the Model Router's time limit and visibility on your own private network, now have descriptions in English and Chinese.

## Known gaps
- On an application's run page, a signed-out agent says to sign in and continue, but the page has no button for it. Sign in under Settings → Agent Runtimes and send again from the application.
- An application's own pages are not translated by the new names, and neither are the phone app's own texts. On the Agents and Agent Teams pages the words around a name are still English.
- Not tried on Windows, and the translated names not on a physical phone.

**Full Changelog**: https://github.com/AutoByteus/autobyteus-workspace/compare/v1.5.22-beta.5...v1.5.22-beta.6


