# Continue an app conversation on another model

When a turn fails in an updated app chat, you can continue after a usage limit resets or switch to an available model and continue. The agent gets the conversation, not a second copy of your question. If two devices try to continue the same failure, only one starts a turn.

You can also change the model from the chat header while the agent is idle. This changes only the current conversation, not the defaults for new work.

## What you need to do

- Update both AutoByteus and the app to get the new controls. Existing apps still work; older chat panels keep **Try again**. Lead Radar's update is separate from the AutoByteus beta.
- App developers upgrading to frontend SDK 0.5.0: `readConversation` now resolves to `ApplicationAgentConversationPage | ApplicationAgentConversationPageV2`. Check `"version" in page && page.version === 2` before reading the model, structured failures or notice entries. If your chat supplies its own `send`, supply `continueTurn` too to enable switching.
