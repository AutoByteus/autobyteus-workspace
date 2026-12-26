# Follow-ups

| ID | Found by (role, document) | What is wrong, where | Evidence | Why it is outside this ticket | Urgent (`Yes`/`No`) | Suggested Task description | Sent (to, date) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FU-001 | Solution Designer, `design-spec.md` | An application's open chat is told of a changed model with a borrowed event, a turn end without a turn, because the released SDK refuses events it does not know (`autobyteus-application-frontend-sdk/src/application-agent-event-validator.ts`). A chat whose conversation is stopped has no connection and is not told at all: its header changes with the next message. | Read, 2026-12-26 | Needs a new page event and a way to tell a page without a connected conversation: an SDK release and a rebuild of every application. Everything else works without it | No | The SDK gets an event of its own for a changed conversation, ignores events it does not know, and its chat hears of a changed model also while its conversation is stopped; applications built with an older SDK keep today's behavior | |

FU-002 (a hand-over repeated after a restart when only a Continue followed the switch) is closed and not to be sent: autobyteus-959, merged into this branch, settles it (`evidence/IMP-22-handover-settled.md`).
