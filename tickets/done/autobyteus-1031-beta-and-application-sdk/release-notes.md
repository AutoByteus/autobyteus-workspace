## What you need to do

- **Updating from a version before 1.5.14?** Open AutoByteus once with 1.5.21, then update.
- **Update AutoByteus on your computer and on every node together.** Until both have this version, a window may not be able to read that node's applications.
- **If you use AutoByteus on your phone:** update AutoByteus on the computer or Docker node your phone is paired with. The phone app itself needs no update for this.
- **If you build applications:** rebuild with Application SDK 0.11.0 to get the translated controls. If upgrading from before 0.10.0, note that 0.10.0 removed `ApplicationLaunchIssueCause` and the launch issue's `cause` field. Manifest `translations` needs SDK 0.10.0 and AutoByteus 1.5.22-beta.6 or newer.

## What's new

- AutoByteus tells an application page which language to use when it opens and whenever you switch languages. Applications rebuilt with the new SDK can show the startup screen, agent chat and computer viewer in English or Simplified Chinese.
- When AutoByteus refuses to save an Agent Team or AgentOrg, it leaves no new folder behind. If the definition file is broken or missing, the message names the file and explains why it couldn't be saved.

## For application developers

- SDK 0.11.0 requires AutoByteus 1.5.22-beta.8 or newer for its devkit. It removes no public types. If you create mock objects, add `language` to `ApplicationBootstrappedContext` and `setTexts` to `AgentChatHandle`.
- By default chat and viewer follow the page language. For an English-only page, pass a fixed English `language` to both. If the application has a language setting, pass that instead. Refresh your chat labels with `chat.setTexts(…)` on each switch.
- Chat calls `describeStep` and `describeError` on every redraw. Keep them free of side effects. An SDK-written `message` passed to `describeError` can now be in Chinese.

## Known limits

- The sentence announcing an agent's runtime switch stays in English.
- Folders left by earlier refused saves are not removed.

**Full Changelog**: https://github.com/AutoByteus/autobyteus-workspace/compare/v1.5.22-beta.7...v1.5.22-beta.8
