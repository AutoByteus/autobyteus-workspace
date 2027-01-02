# Follow-ups — autobyteus-7

| ID | Found by | What is wrong, where | Evidence | Why it is outside this ticket | Urgent | Suggested Task description | Sent (to, date) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FU-001 | Solution Designer, investigation E2 | Quitting AutoByteus with agents open can take longer than its 10-second limit, so the server is ended by force and its agents' clean-up does not finish (`autobyteus-server-ts/src/shutdown/server-process-shutdown.ts`, `SERVER_SHUTDOWN_TIMEOUT_MS`) | "Server shutdown exceeded 10s; forcing exit" four times in one computer's server log | The ticket works without it: removal and the chat question settle leftover links whatever left them | No | Find out what takes the time when AutoByteus quits with several agents open, and make the clean-up finish within the limit | |
