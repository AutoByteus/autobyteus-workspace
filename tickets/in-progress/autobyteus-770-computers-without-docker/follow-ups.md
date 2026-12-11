# Follow-ups — autobyteus-770

| ID | Found by (role, document) | What is wrong, where | Evidence | Why it is outside this ticket | Urgent | Suggested Task description | Sent (to, date) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FU-770-01 | Solution Designer, investigation-notes R-1 | Every computer, plain ones too, can reach every service listening on the Mac's loopback through `host.docker.internal` (Docker Desktop's behavior); only the node kind needs the host, and only this node's port | computers.md (host reached as `host.docker.internal`); computer-pairing.ts:108-131; Lima docs `networkOpts.hostLoopback` | Pre-existing with Docker Desktop; this ticket keeps isolation no weaker than today | No | "Limit what a computer can reach on the host: plain computers none of the host's loopback, a computer with AutoByteus only this node's port (Docker Desktop and the computer engine)." | not yet sent |
