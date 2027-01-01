# Follow-ups · autobyteus-163 (Round 38) · claude-shared-owner

| ID | Found by (role, document) | What is wrong, where | Evidence | Why it is outside this ticket | Urgent | Suggested Task description | Sent (to, date) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FU-001 | Solution Designer, investigation | Six barrel files that nobody imports, except one another: `index.ts` in `autobyteus-server-ts/src/agent-execution/backends/claude`, `claude/events`, `codex`, `codex/backend`, `codex/events` and `codex/thread`. | `git grep` for imports of each path in source, tests, web and `test-support`: only the two top barrels importing the others | Unused code, no part of this pair; harmless | No | Delete the six files. Fits the next unused-code sweep (autobyteus-164). | Pending |
