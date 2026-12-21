# Runtime accounts and saved conversations

Settings → Agent Runtimes now shows the sign-in status for Codex, Claude, Antigravity and Grok without a switch to an API key. A Codex conversation that used a Key Vault key continues in the same run with a new thread, a handover message and the work journal. Claude keeps its session. DeepSeek Harness shows the selected key or explains why it is unavailable.

## What you need to do

- Update the app and server nodes together. Unless your node uses a provider relay, check **Settings → Agent Runtimes** and sign in to each runtime you use. This includes Claude users who relied on an API key in earlier stable versions.
- If you have only an API key, choose the **AutoByteus** runtime instead. Your saved keys and labels remain in Key Vault. DeepSeek Harness still uses its DeepSeek key. Provider relay settings are unchanged.
- If your Antigravity account does not offer a conversation's previous model, select an available model before continuing.
