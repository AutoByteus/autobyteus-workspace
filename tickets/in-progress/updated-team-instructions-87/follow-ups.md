# Follow-ups

| ID | Found by (role, document) | What is wrong, where | Evidence | Why it is outside this ticket | Urgent | Suggested Task description | Sent (to, date) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FU-001 | Solution Designer, `investigation-notes.md` | A continued conversation on Grok Build or Antigravity keeps the agent and team instructions it began with, however they were changed since. Grok takes `_meta.rules` only at `session/new`; `agy-agent-run-backend-factory.ts` restores the main agent's text unchanged. | Code; `docs/modules/prompt_engineering.md` (runtime table). Not measured with the real programs | Older than this ticket, holds for every change of an agent, and needs another way (sending the text as a notice) | No | "On Grok Build and Antigravity, a continued conversation must work with the agent's current instructions": when the instructions differ from those the conversation began with, give the current ones with the next message. | |
