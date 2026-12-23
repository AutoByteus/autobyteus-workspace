# Follow-ups (autobyteus-782)

| ID | Found by (role, document) | What is wrong, where | Evidence | Why it is outside this ticket | Urgent | Suggested Task description | Sent (to, date) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FU-782-01 | Solution Designer, requirements "What Stays Reachable" | On a node with a desktop, a phone's credential can control that desktop (`/ws/node-desktop`), and so open any file there | `src/api/websocket/node-desktop.ts`; the phone's desktop screen offers it | It is a phone screen; limiting it is part of the phone's access model | No | Add to autobyteus-441: decide whether a phone may control the node's desktop or only view it | |
