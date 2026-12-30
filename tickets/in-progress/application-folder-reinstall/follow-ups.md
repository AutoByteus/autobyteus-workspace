# Follow-ups · autobyteus-162

| ID | Found by (role, document) | What is wrong, where | Evidence | Why it is outside this ticket | Urgent | Suggested Task description | Sent (to, date) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FU-001 | Solution Designer, investigation-notes.md E3 | When a package transition and its rollback both fail, the user reads "Application package '<id>' transition and rollback failed." The two causes are in the `AggregateError` but are neither shown nor logged (`autobyteus-server-ts/src/application-orchestration/services/application-catalog-transition-service.ts`). | 161 `evidence/API-03-application-packages.txt`, "17 reload the moved folder"; the cause there is still unknown | A missing folder no longer gets there; other failures do | No | Show the first cause in the answer and log both. Can go with 161 FU-003. | Pending |
