# Follow-ups: autobyteus-808

| ID | What | Evidence | Why outside this ticket | Suggested Task | Urgent | Sent |
| --- | --- | --- | --- | --- | --- | --- |
| FU-808-01 | Add or remove a folder in the running Computer Engine without a restart | investigation-notes "Adding A Folder To A Running VM": Lima attaches shares only before start; Apple's `share` is settable at runtime; QEMU virtiofs can be hot-plugged | Needs our own VM launcher or a Lima change on both OS; this ticket uses restarts and AutoByteus Shared | Measure Apple's runtime `share` change and QEMU virtiofs hot-plug with `--readonly`; propose how the engine package could use them | No | |
| FU-808-02 | The agent asks, in the app, to add a folder; the user clicks Allow | REQ-015: today the agent can only tell the user in chat | A new interaction surface (a prompt in the conversation) | Design an "agent asks for a folder" prompt that adds it to the Shared folders list on the user's click | No | |
| FU-808-03 | Security updates for the Linux inside the Computer Engine (the user chooses when) | REQ-026: a new Ubuntu applies only to new installs; an existing engine keeps its system | Updating a running system's packages is its own feature (what to update, when, how to recover) | Detect available system updates inside the engine and let the user apply them from the card | No | |
