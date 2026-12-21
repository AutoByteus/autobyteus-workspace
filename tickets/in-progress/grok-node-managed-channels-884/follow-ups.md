# Follow-ups

| ID | Found by | What is wrong, and where | Evidence | Why outside this ticket | Suggested Task | Urgent | Sent |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FU-001 | Solution Designer | Grok 2.x keeps about 375 MB per version in `~/.grok/runtime`, and the older version's folder stayed after an update. On a node that updates itself, the root home volume grows | `evidence/runtime-folder-growth.txt`, `evidence/runtime-folder-cleanup.txt` | It is Grok's own folder, named by a hash, also on a user's Mac. Deleting in it needs to be proven safe first | Watch it over a few real updates. If Grok does not clean up, remove the folders of versions the node no longer keeps, or point the undocumented `GROK_AGENT_HOST_RUNTIME_DIR` into the version's folder | No | |
| FU-002 | Solution Designer | #882's FU-007 stays open: when xAI's `stable` becomes 2.x, require 2.x and delete the 1.x code, including the `stable` channel's own installer and `earlierEntry` in the Grok catalog entry | `x.ai/cli/stable` is 1.0.116 on 2026-12-21 | Mac users can still have 1.x, and a node can still go back to it | As in #882's FU-007 | No | |
