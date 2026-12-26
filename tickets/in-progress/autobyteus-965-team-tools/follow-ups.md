# Follow-ups — autobyteus-965

| ID | What | Why not here | Urgent | Sent |
| --- | --- | --- | --- | --- |
| FU-001 | The agents repository's authoring guide lists the content of `team-config.json` without the new optional `toolNames` (`autobyteus-agents/docs/agent-package-authoring.md:38`). Suggested Task: name it there once this ticket is released | Another repository; packages without the field stay valid | No | |
| FU-002 | Starting an Org run logs a validation error "AgentOrg status identity mismatch." (three entries). Seen on the unchanged base in `tests/e2e/personal-settings/personal-tools-in-runs.e2e.test.ts`, which passes. Its effect was not examined. Suggested Task: find what is refused and whether a user can see it | Older than this ticket and unrelated to it | No | |
