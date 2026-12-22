# Several accounts per provider in AutoByteus (autobyteus-498, SR-003, 2026-12-21)

Not legal advice. Nothing was built, sent or changed on any account.

## 1. What you would get

In Settings → Agent Runtimes, each runtime's row lists your accounts, for example Claude:

| Account | State | Usage left | |
| --- | --- | --- | --- |
| Default | Signed in, **Active** | Weekly 4%, resets Thu 17:00 | |
| Work | Signed in | Weekly 92%, resets Sat 09:00 | Use this account |
| + Add account | | | |

- **Add an account, once:** give it a name, then sign in once: a button for Codex and Grok, one command in a terminal for Claude and Antigravity.
- **Switch:** press "Use this account". No terminal.
- **When it takes effect:** new agents at once; an open conversation from its next message, with its history; an agent that is working finishes on the old account.
- **Never automatic.** AutoByteus keeps the name and the folder of each account, never a token.

The full behavior is in `requirements-doc.md`.

## 2. The four providers (all in this ticket)

| Provider | How an account is kept apart | Sign in to a new account | Terms on 2026-12-21 |
| --- | --- | --- | --- |
| Claude | Its own folder | One command in a terminal | Several accounts are documented. Passing a limit this way is not addressed; bypassing restrictions is forbidden. No sign-in button without approval. |
| Codex | Its own folder | The existing Sign in button | Allowed for a local or open-source app, not a commercial or hosted one. Circumventing rate limits is forbidden. |
| Grok | Its own sign-in file | The existing Sign in button | Circumventing rate limits is forbidden. Several accounts are not addressed. |
| Antigravity | Its own home folder | One command in a terminal | Wrapping the unmodified app is permitted. Several accounts are not addressed. |

Agents that use Codex in the same working folder share one process, so an idle one moves to the new account only when none of them is working.

## 3. The existing Claude login-token relay (autobyteus-581)

- **What it does:** when switched on, it stores a Claude login token and uses it for the calls of a sandbox or relayed node. It is off by default.
- **The rule:** "developers may not collect, store, or intermediate Claude.ai credentials or session tokens".
- **Recommendation: remove the Claude part**, as its own small Task. Restricting it does not help, because storing the token is the problem. Sandboxes and relayed nodes keep the API-key relay. A sandbox that uses the token today would need an API key.
- The Codex and Grok parts of the same switch need their own check against those providers' terms in that Task.

## 4. Decisions

`requirements-doc.md`, D-1 to D-4.

## 5. Draft letter to Anthropic (for you to send; nothing has been sent)

Address: https://www.anthropic.com/contact-sales

> Subject: Open-source desktop app: a user choosing among his own Claude subscriptions
>
> Hello,
>
> I develop AutoByteus, an open-source (AGPL-3.0, also commercially licensed) desktop application that runs AI agents on the user's own computer. Its Claude runtime runs the user's own installed, unmodified Claude Code. Users sign in only through Claude Code's own flow, in their terminal. On that path AutoByteus does not read, store or transmit Claude credentials, and it does not resell usage.
>
> Your documentation describes several accounts with one `CLAUDE_CONFIG_DIR` each. We plan to let a user keep several of his **own** subscriptions this way and choose by hand, in Settings, which one his agents use. AutoByteus never switches by itself. Could you confirm in writing:
>
> 1. Is this manual choice permitted in an application like ours?
> 2. If one subscription has reached its usage limit, may the user choose his other one and continue the same work? May the application offer that choice at that moment?
> 3. May the application show a "Sign in" button that runs the unmodified `claude auth login`, or should it only show the command, as today?
> 4. Your Usage Policy mentions "services that route requests through consumer subscriptions". Is a desktop app that runs the unmodified Claude Code on the user's own sign-in outside that description?
>
> Thank you,
> AutoByteus

## 6. Not proven yet

A real reply on a second signed-in account in the same conversation, for each provider. The mechanism was tested without a sign-in. You would check it on your own accounts before a release. Antigravity on a Linux desktop is not checked either.
