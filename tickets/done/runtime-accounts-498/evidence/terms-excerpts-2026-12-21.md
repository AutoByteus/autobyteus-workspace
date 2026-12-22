# Provider terms and official docs, read 2026-12-21

Exact excerpts. Pages without a date of their own are dated by the day read.

## Anthropic

**Legal and Compliance**, https://code.claude.com/docs/en/legal-and-compliance (no page date; same wording as 2026-11-16)

- "Advertised usage limits for Pro, Max, and Ultra plans assume ordinary, individual usage of Claude Code and the Agent SDK."
- "Developers building products or services that interact with Claude's capabilities, including those using the Agent SDK, should use API key authentication through Claude Console or a supported cloud provider. Anthropic does not permit third-party developers to offer Claude.ai login into their own applications, or to route requests through Free, Pro, Max, or Ultra plan credentials on behalf of their users. Moreover, developers may not collect, store, or intermediate Claude.ai credentials or session tokens — sign-in to a Claude account must complete through Anthropic's own flow."
- "Nor does it prevent an end user from signing in to the unmodified Claude Code binary with their own Claude subscription, including where a platform hosts Claude Code as described under Can customers offer Claude Code in their products? above."
- "Anthropic reserves the right to take measures to enforce these restrictions and may do so without prior notice."

**Authentication**, https://code.claude.com/docs/en/authentication

- "To stay signed in to multiple accounts at once, such as work and personal accounts, give each account its own configuration directory. … Each directory has its own settings, session history, and claude.ai login or API key."

**Environment variables**, https://code.claude.com/docs/en/env-vars

- `CLAUDE_CONFIG_DIR`: "Override the configuration directory (default: `~/.claude`). All settings, session history, and plugins are stored under this path. … Useful for running multiple accounts side by side".

**Agent SDK overview**, https://code.claude.com/docs/en/agent-sdk/overview (unchanged)

- "Unless previously approved, Anthropic does not allow third party developers to offer claude.ai login or rate limits for their products, including agents built on the Claude Agent SDK."

**Usage Policy**, https://www.anthropic.com/legal/aup (Effective Dec 8, 2026)

- "Coordinate malicious activity across multiple accounts, or create multiple accounts, to avoid detection, circumvent product guardrails, or generate identical or similar inputs that otherwise violate our Usage Policy"
- "Intentionally bypass or interfere with capabilities, restrictions, or guardrails established within our products … without prior authorization from Anthropic"
- "Resell, proxy, or otherwise provide access to Claude through unauthorized means, including services that route requests through consumer subscriptions or misrepresent the product or client being used"

**Consumer Terms** (Effective Oct 8, 2025; unchanged): no statement on holding several accounts.

## OpenAI (Codex)

**App-server docs**, https://learn.chatgpt.com/docs/app-server

- "If you've built a local or open-source application using Codex app-server authentication, you can continue using it, though we recommend migrating to Sign in with ChatGPT …. App-server authentication has never been permitted for commercial or hosted services."

Terms of Use: openai.com refuses automated reading (403). The clause against circumventing "any rate limits or restrictions" is known through the search index only.

## Google (Antigravity)

**FAQ**, https://antigravity.google/docs/faq.md (no page date; **rewritten since 2026-11-16**)

- "you may not use Antigravity entitlements or credentials (such as OAuth tokens) directly inside third-party software, tools, or services outside the official Antigravity runtime. You also may not modify or bypass the Antigravity runtime, repurpose the Antigravity harness as a raw model proxy for an external agent loop or inference backend, or share, pool, or resell individual entitlements across multiple users."
- "Running the unmodified Antigravity harness through its supported interfaces is permitted—including wrapping it with a third-party UI …, calling it as a tool or subagent from another harness, using the Antigravity CLI in headless mode"
- The November sentence on "automating account rotation" is no longer on the page.

## xAI (Grok)

**Acceptable Use Policy** (Effective August 14, 2026; read through an archive copy of 2026-12-17; the clause is unchanged since 2026-11-16)

- "Disrupting, interfering with, or unauthorized access to the Service or its safety systems, including circumventing any rate limits or restrictions or protective measures and safety mitigations"
- "Accessing the Services through unauthorized automated or non-human means"
