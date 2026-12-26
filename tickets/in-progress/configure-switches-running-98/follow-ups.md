# Follow-ups

| ID | Found by (role, document) | What is wrong, where | Evidence | Why it is outside this ticket | Urgent (`Yes`/`No`) | Suggested Task description | Sent (to, date) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FU-001 | Solution Designer, `design-spec.md` | An application's open chat learns of a changed model only by reading its page again. After AutoByteus closes its connection for that, it connects again only with the next message; in a team that is still working it is not closed, so its header changes at its next answer. `autobyteus-application-frontend-sdk/src/agent-chat/agent-chat.ts` (`onClose`, `settle`) | Read, 2026-12-26 | Needs a new page message or a reconnect in the application SDK, an SDK release and a rebuild of every application; everything else works without it | No | The SDK's chat hears of a changed model while it is open and stays connected; applications built with an older SDK keep today's behavior | |
