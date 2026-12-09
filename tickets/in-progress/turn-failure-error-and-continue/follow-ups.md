# Follow-ups

| ID | Found by (role, document) | What is wrong, where | Evidence | Why it is outside this ticket | Urgent (`Yes`/`No`) | Suggested Task description | Sent (to, date) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FU-001 | Solution Designer, investigation-notes.md | When a Team member's turn fails on a message from another agent, the sending agent is not told: `/job_application_agent` sent the operator request at 13:05 and 15:08 on 2026-12-09 and never learned that both turns failed, so the team's workflow stalls silently | Operator raw traces end with the two incoming messages and no output; server.log 907575, 910223 | This ticket shows the failure to the user and lets the user continue; telling agents is a collaboration-protocol change | No | Decide whether, and how, a sending agent learns that the recipient's turn on its message failed (for example a delivery-status notice), and implement it | |
