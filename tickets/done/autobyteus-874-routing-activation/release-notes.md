## What you need to do

- **Save any old Model Routing logs you need before upgrading.** At startup, AutoByteus permanently removes the legacy usage-event, decision, switch and proposal logs. Run conversations and router request history are kept. Rollback is not supported. Contact support rather than installing an older version.
- **Check Settings → Model Routing on each node.** Without a router model, routing stays off. Choosing the router’s model turns routing on unless you explicitly switched it off. **Upgrading from v1.5.17 with a router model already chosen?** Routing is on after the upgrade even if you never turned the switch on. Turn it off if you don’t want routing requests to use tokens. An explicit off setting stays off.
- **Windows:** AutoByteus now installs only for your account. If you installed it for all users, uninstall that copy once, choose **Keep** to preserve your agents, chats and settings, then install this version. You can still choose the installation folder.
- **To dictate from your phone**, update both the phone app and the connected computer or server. On that node, install or update **Voice Input** in **Settings → Extensions**, turn it on and check where recordings go. Reopen the conversation and allow microphone access.
- **For model switching in app chats**, update both AutoByteus and the app. Older chat panels keep **Try again**.

## What's new since v1.5.17

- **Choose how to continue at a usage limit.** With routing on, the run used to switch automatically. Now the **Switch model** card shows the router’s suggestion and why it picked it. Review or edit the choice, then tap to continue. Only eligible runs switch automatically, and only with **Auto-approve** on. This separate setting starts off. Application chats always wait for you.
- **Model Routing for delegated work.** When no model was specified and an agent has no usable default, the router can pick a runtime and model. A default blocked by a known usage limit counts as unavailable. Use **Talk to the router** to teach it your preferences. **Decisions** shows 90 days of requests, including proposals, failures and cancellations.
- **Review a paired computer’s choices** in your conversation. When it needs help starting delegated work, choose settings and start or cancel from desktop or phone.
- **Continue a failed app chat** after a limit resets, or change models and continue without sending your question twice. You can also change the model from the chat header while idle without changing defaults for other conversations.
- **Dictate on Android and iOS.** Tap the microphone beside Send, then Stop. The transcript goes into your draft for editing. Recording stops at ten minutes. Leaving the conversation or putting the app in the background while recording discards the clip.

## Improvements and fixes

- **Native Claude:** Use **Continue** to retry conversations with too many large images. AutoByteus sends smaller copies without changing your stored messages or pinned images. The first resize restarts the prompt cache and may retry Claude’s thinking step. **Stop** can take longer during that first resize.
- **Voice Input:** Choose **Built-in** to transcribe on the connected node or **Other server** to send recordings to the configured provider. Linux ARM64 requires **Other server**. Check with the node owner if you’re unsure. The desktop microphone always uses the local node, even when viewing another node.
- **Runs:** Browse a runtime’s models inside the settings menu instead of behind the Runs panel. On a failed turn, a late router suggestion no longer replaces your edits.
- **Windows:** Updates no longer need administrator approval. Phone Setup detects Tailscale when it’s on.
- **App developers:** With frontend SDK 0.5.0, check that the conversation page is version 2 before reading model details, structured failures or notices. If your chat supplies its own `send`, also supply `continueTurn` to enable switching.

## Limitations and planned features

- Controlled usage-limit switches passed. We did not test a live switch from a model blocked by a real usage limit. The native AutoByteus runtime does not yet classify quota failures, including Anthropic spend caps and Kimi insufficient balances.
- **Planned, not included in this release:** token and cost breakdowns by runtime and model in the Token Meter and Team or Org totals, billing type per row, Token Statistics by runtime and model for a selected period, API-key spending limits that stop runs, and accurate per-key and provider usage and blocked status for agents and the Runtimes page. As in v1.5.17, a run that switches models can still show a combined total and “Mixed currencies/providers”.
