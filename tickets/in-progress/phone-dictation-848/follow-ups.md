# Follow-ups — autobyteus-848

| ID | Found by (role, document) | What is wrong, where | Evidence | Why it is outside this ticket | Urgent (`Yes`/`No`) | Suggested Task description | Sent (to, date) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FU-001 | Solution Designer, from code review CR-848-02 | While an agent is answering, a message box that is also recording shows two identical red stop squares side by side: the recording's stop (`VoiceInputButton.vue`) and the answer's stop (`MessagePrimaryActionButton.vue`). On a phone there is no hover title to tell them apart. Desktop and phone alike. | The implementation's rendered check (code-review-report.md CR-848-02) | Exists on the desktop today; this ticket keeps the phone identical to the desktop (DEC-011) | No | Make the recording stop and the answer stop distinguishable in the message box on desktop and phone, designed once (Product Team), keeping one shared button | |
