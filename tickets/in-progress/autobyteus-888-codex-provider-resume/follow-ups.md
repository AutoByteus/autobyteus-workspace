# Follow-ups — autobyteus-888

| ID | Found by (role, document) | What is wrong, where | Evidence | Why it is outside this ticket | Urgent | Suggested Task description | Sent (to, date) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FU-001 | Solution Designer, investigation E-17 | The model picker of an existing conversation lists the models of the account chosen now, not of the run's own account. For Claude, Grok and Antigravity the two lists can differ | `processNodeRelayAccess` reads the current choice | The run itself keeps working; only changing its model can offer a model its account lacks, and the runtime then says so | No | Let the model picker of an existing conversation read the list of the run's own account | |
| FU-002 | Product UI/UX Designer, DC-05 | The approved design of autobyteus-498 (several accounts per runtime, not shipped) still shows the sign-in or API key switch and the line "Your accounts aren't used with an API key." | `tickets/done/runtime-accounts-498/` in the design repository (UC-010's API key part, VIS-011) | 498 is its own Task | No | Before 498 is built, take the API key case out of its requirements and design | |

FU-001 withdrawn, 2026-12-21 (SR-003): a conversation now uses the chosen account, so the picker lists the right models. Not sent.
