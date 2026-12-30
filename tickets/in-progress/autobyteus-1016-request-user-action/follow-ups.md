# Follow-ups of autobyteus-1016

| ID | What is wrong, and where | Evidence | Why outside this ticket | Suggested Task | Urgent | Sent |
| --- | --- | --- | --- | --- | --- | --- |
| FU-001 | An agent that runs on another node and waits for the user puts no mark on the node that delegated to it. | A node's open requests stay on that node; carried over from autobyteus-54 | Needs requests to travel between nodes | Show on the delegating node that a task agent on another node waits for the user (its chat can already be answered there, UC-014). | No | |
| FU-002 | A tool call that waits for Approve or Deny also waits for the user, and no list shows it. | Found by the Product Team in this design, 2026-12-30 | Another reason to wait, with its own state and lifecycle | Put the "Needs you" mark on agents that wait for an approval. | No | |
| FU-003 | The phone's Activity screen shows only a tool's name and state, not what the call was given or returned. | Found by the Product Team in this design, 2026-12-30 (`review2-phone-cards.png`, last picture) | True for every tool, not only this one | Let a tap on an activity on the phone show its input and result, as on the computer; then the closed request can open it. | No | |
