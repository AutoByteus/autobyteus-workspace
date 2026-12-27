# Follow-ups: autobyteus-979

| ID | Found by (role, document) | What is wrong, where | Evidence | Why it is outside this ticket | Urgent (`Yes`/`No`) | Suggested Task description | Sent (to, date) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FU-001 | solution_designer, requirements-doc.md | The Project Task Manager doesn't have the new tool, and its skill doesn't say how to plan with several accounts | `autobyteus-agents/agents/project-task-manager/agent-config.json`, `skills/agent-runtime-model-management/SKILL.md` | Another repository with its own owner; it makes sense only once a release with the tool runs on the user's node | No | After the release with autobyteus-979: add `switch_agent_runtime_account` to the Project Task Manager's tools, and to its skill: read all accounts first; use the account that resets soonest first, so nothing expires unused; propose the switch with the reason and make it only when the user asks or agrees | |
