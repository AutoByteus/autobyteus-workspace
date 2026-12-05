# Follow-ups — autobyteus-732

| ID | Found by (role, document) | What is wrong, where | Evidence | Why it is outside this ticket | Urgent (`Yes`/`No`) | Suggested Task description | Sent (to, date) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FU-732-01 | Solution Designer, requirements-doc.md (Out Of Scope, DEC-011) | After an AutoByteus restart every application backend is stopped; an app that was running (e.g. Lead Radar mid-search) is not started again, and Lead Radar marks its running searches "interrupted". | Code: `ApplicationEngineLauncher.stopAll` at shutdown; workers start only on demand. Applications PTM: Lead Radar marks running searches failed "interrupted" on restart. | This ticket is about leaving and re-entering while AutoByteus runs; restart behavior is a separate product decision. | No | Decide with the founder whether applications that were running (not stopped by the user) start again by themselves after an AutoByteus restart, and build it if yes. | |

FU-732-02 (short application folders) moved into this ticket on the founder's word, 2026-12-04 ("no need to be in follow up, just i this ticket"): REQ-012, REQ-013, DEC-014. Its evidence is in investigation-notes.md.
