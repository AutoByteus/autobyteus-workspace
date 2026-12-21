# Key Vault

Settings → Key Vault replaces API Keys. Give keys names, choose one for new runs and manage application, MCP and integration secrets under Others. Settings now opens one panel at a time in narrow windows.

## What you need to do

- Update every node that shares keys or gets keys from another node. Your existing provider and search keys become **Default** and stay selected. Check **Settings → Key Vault** before starting new runs. Removing a selected key leaves no key in use.
- Sharing is optional and off by default. Give a separate access key only to nodes you trust with **all** shared keyrings. Use the sharing node’s HTTPS address and copy the grant when it appears. Keep that node running. Revoking a grant stops new reads, not runs that already received a key.
- If Claude used `CLAUDE_AGENT_SDK_AUTH_MODE=auto` with an inherited `ANTHROPIC_API_KEY`, it now uses sign-in. To keep using an API key, select the Anthropic key in Key Vault and choose **API key** under **Settings → Agent Runtimes**. Explicit API-key mode carries over automatically.
- If you run provider tests, use a test sharing node’s HTTPS address and private access file instead of the former test folder.
- Do not install an older version over upgraded data. Older versions do not understand new selections or the moved endpoint settings. Contact support if you need to go back.

This beta has not confirmed live API-key tool completion with Claude or Antigravity, a live Antigravity relay run, or the real GitHub connection.
