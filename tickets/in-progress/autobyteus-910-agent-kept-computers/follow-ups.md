# Follow-ups

| ID | Found by (role, document) | What is wrong, where | Evidence | Why it is outside this ticket | Urgent | Suggested Task description | Sent (to, date) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FU-910-01 | Solution Designer, `investigation-notes.md` | The public skill `autobyteus-computers` (autobyteus-skills) and Agent Package Creator's tool list (autobyteus-agents) do not know `stop_computer` or a named `create_computer` | `autobyteus-computers/SKILL.md` says "Leave it as it is when you are done"; `agent-config.json` lines 10-12 | Other repositories; correct only once a release has the tool | No | After the first release with autobyteus-910: teach the skill `stop_computer`, `create_computer { name }`, `COMPUTER_IN_USE` and the limit of 8; add the tools to agent definitions that work in the user's computers | |
