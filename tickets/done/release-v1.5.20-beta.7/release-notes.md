## What you need to do

- Update the app and server nodes together. Unless your node uses a provider relay, check **Settings → Agent Runtimes** and sign in to each runtime you use. This includes Claude users who relied on an API key in earlier stable versions.
- If you have only an API key, choose the **AutoByteus** runtime instead. Your saved keys and labels remain in Key Vault. DeepSeek Harness still uses its DeepSeek key. Provider relay settings are unchanged.
- If your Antigravity account does not offer a conversation's previous model, select an available model before continuing.
- Before saving Team settings, make sure the app and the node running the Team are both updated. The new Team save command requires the matching node update.

**Full Changelog**: https://github.com/AutoByteus/autobyteus-workspace/compare/v1.5.20-beta.6...v1.5.20-beta.7
