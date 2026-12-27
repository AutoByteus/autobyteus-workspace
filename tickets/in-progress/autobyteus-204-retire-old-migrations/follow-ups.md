# Follow-Ups

| ID | Found by (role, document) | What is wrong, where | Evidence | Why it is outside this ticket | Urgent (`Yes`/`No`) | Suggested Task description | Sent (to, date) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FU-001 | Solution Designer, investigation-notes.md | `TokenUsageLedgerEvent` in `autobyteus-server-ts/prisma/schema.prisma` (table `token_usage_ledger_events`) has no reader or writer once the old migrations are gone | Search over `autobyteus-server-ts/src`: only removed migrations name it | Dropping the table deletes data of installs that still need v1.5.21 | No | Drop the old token usage table and its Prisma model in a later version, once updates through v1.5.21 no longer matter | |
