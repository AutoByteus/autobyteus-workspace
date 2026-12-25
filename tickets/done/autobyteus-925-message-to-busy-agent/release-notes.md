## What's New
- You can send a message to an agent while it is working. Type and press Enter or the send button: the message goes to the agent and its work goes on. With an empty box the button is Stop, and Enter never stops the agent.
- Claude, Grok (version 2 or later) and AutoByteus agents now read a message while a long shell command runs. A few seconds after your message, the command moves to the background and keeps running, and the agent decides whether to let it finish or to stop it. This works for messages from you, from other agents and from AutoByteus. Codex agents already read messages this way.

## Improvements
- On Antigravity, Stop now ends the current turn and keeps the run open. Messages that were waiting are answered next, in the same conversation.
- Antigravity, DeepSeek Harness and Grok 1 agents still read a message when their current turn ends. Other long tool calls, such as image generation or an MCP tool, still finish first on Claude, Grok and AutoByteus.
- On Claude and Grok 2, pressing Stop while a message is still unread ends it together with the turn. It stays in the conversation, so you can send it again.
