## Messages to an agent that is working on its own no longer fail

- When a Claude agent woke itself, for example because a background command or a monitor it started reported back, a message you sent at that moment could fail with "Provider input result conflicted with the canonical turn identity." The message is now delivered: it joins the agent's turn or starts a new one, and the agent answers it.
- On Grok Build, a message that arrives while the agent is in a turn it started on its own now waits and is sent when that turn ends, instead of failing.
