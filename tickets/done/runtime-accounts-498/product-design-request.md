# Product design request: several accounts per runtime (runtime-accounts-498)

- Classification: `Product Design Requested`, purpose `New Request`
- Requested by: the user (Ryan), Solution Designer conversation, 2026-12-21
- Solution revision: SR-003 (requirements Ready for Approval; scope and direction given by the user)

## What The User Asked For, In His Words

- "I think we also need to have proper UI design as well. Basically, in the different runtime and we are able to sign in, but then we need to have a proper UI design, to be honest."
- Why he wants the feature: "Every time I run out of subscriptions, I have to like login another account" in a terminal.
- "Let's do it for all of them": Claude, Codex, Grok and Antigravity in one ticket.

## The Experience To Design

A user has several subscription accounts of his own at one provider. In AutoByteus he sees which one is in use, adds another, signs in to it once, and changes the account by hand. He understands when the change takes effect. The page is Settings → Agent Runtimes, whose rows already show Sign-in / API key, the sign-in state and Sign in.

| Journey | Requirements |
| --- | --- |
| See the accounts of each runtime, the active one, and each one's sign-in state, usage left and reset time | UC-001, REQ-001, REQ-002 |
| Add an account and sign in. Codex and Grok: a button that opens the vendor's browser sign-in. Claude and Antigravity: a command to copy and run in a terminal, then Check again | UC-002, REQ-003 |
| Use another account, and understand what changes now, at the next message, and after running work | UC-003 to UC-005, REQ-004, REQ-006 |
| An agent stopped at a usage limit: the card names the account; the user changes it in Settings, returns and presses Continue | UC-006, REQ-007 |
| Rename, remove; the refusals | UC-007, REQ-008 |
| The active account's sign-in ended | UC-008, REQ-009 |
| One account only (most users): the page must not become heavier | UC-009 |
| API key chosen, a relayed node, a remote or Docker node window | UC-010 |

## Questions The Design Must Answer

1. How a row shows several accounts without crowding the page, and stays as light as today with one account.
2. Whether the switch is also reachable where the user works (near a run's model and runtime menu), and how that stays clear when it changes the account for every agent of that runtime on the node.
3. How two ways of signing in (a button, a command) feel like one flow.
4. How the moment of effect is told, in few words.
5. How the way back works from a usage-limit card to the account and to Continue.

## Fixed Constraints

- The switch is always the user's own action. AutoByteus never switches, suggests or rotates accounts. The usage-limit card names the account but offers no other account (D-2).
- No sign-in button for Claude (Anthropic does not allow it without approval) or Antigravity (an earlier decision of the user).
- No email, organization, plan or token on the page. Accounts carry the user's own labels; today's sign-in is "Default".
- One active account per runtime and node, not per agent (DEC-001).
- Texts in English and zh-CN. Desktop and narrow windows.
- No artifact names another product, or says that the design learned from or refers to one (the user's rule for everything committed).
- Out of scope: API keys and the Key Vault, Model Routing, DeepSeek Harness.

## What Is Proven

| Element | Status |
| --- | --- |
| Separate sign-ins, sign-in state per account, all four | Proven on macOS (E-15) |
| Usage and reset time per account | The readers exist for the active account (E-05); reading an account that is not active is **not proven** yet. The design must work with "unknown" |
| A conversation going on after a switch | Proven without a sign-in (E-16); with two real accounts **not proven** yet |
| Antigravity accounts on a Linux desktop | **Not checked**; may not be offered there |

## Context

- Requirements: `requirements-doc.md`. Data contract with every field the page can show: `design-spec.md`. Evidence: `investigation-notes.md`.
- Current page: `autobyteus-web/components/settings/agent-runtimes/` (`AgentRuntimesManager.vue`, `AgentRuntimeRow.vue`); current behavior: `autobyteus-web/docs/settings.md`, "Settings: Agent Runtimes". Failed-turn card: `autobyteus-web/components/conversation/segments/TurnFailureSegment.vue`.
- The user wants very simple settings pages: options with plain names, few words, as few steps as the rules allow.
- Who approves: the Solution Designer, under the user's standing rule: he checks the design against the requirements, and it is then approved. Send questions and the result to him, not to the user.
- Wanted back: an approved UI/UX specification with a runnable reference that covers every state above, English and zh-CN.
