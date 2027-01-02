# Follow-ups

| ID | Found by (role, document) | What is wrong, where | Evidence | Why it is outside this ticket | Urgent (`Yes`/`No`) | Suggested Task description | Sent (to, date) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FU-001 | Solution Designer, design-spec.md | The originals of the conversion stay as its backup: the vault entry `vault.keyrings` and the column `key_id` in two usage tables. Nothing reads them any more | data-contract.md, section 7 | They are the backup the founder was promised | No | When a stable release with organizations has been in use for a while and the founder agrees: remove the entry `vault.keyrings` (app-data migration) and the two `key_id` columns (Prisma migration) | |
