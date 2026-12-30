## What you need to do

- **Updating from a version before 1.5.14?** Open AutoByteus once with 1.5.21, then update.
- **To use the two new tools, add them to one of your agents.** Open the agent, add `start_evaluation_instance` and
  `stop_evaluation_instance` to its tools and save. No agent that comes with AutoByteus or its packages lists them yet.

## What's new

- **Agents can test agents.** With the two tools, an agent starts a temporary second copy of AutoByteus on your
  computer, loads an agent or team into it, talks to it there and removes it again. The copy uses the accounts and keys
  your AutoByteus uses now, so you sign in nowhere and enter no key again.
- **Model settings are easier to read**, on the desktop and the phone. A settings line shows the model, the runtime and
  the thinking level in use. Codex models no longer carry a second "default reasoning" note in their name.

## Known limits

- A test copy keeps AutoByteus's own data apart. It is not a locked box: a tested agent works on your computer with your
  rights.
- A test copy is removed, with its results, when you stop or delete the conversation that started it, after 60 minutes
  without use, or when the app closes.
- Chats of test runs on Claude Code, Codex, Grok and Antigravity stay in those programs' own folders and can show in
  their lists, as every chat does.
- If you force-quit the desktop app while an agent is working, the app's server can keep running and the next start
  fails until you end it. This happens with or without a test.
- The two tools have not been tried on Windows yet.
