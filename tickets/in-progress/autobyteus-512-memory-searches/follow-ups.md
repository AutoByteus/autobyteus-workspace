# Follow-ups — autobyteus-512

| ID | Found by (role, document) | What is wrong, where | Evidence | Why it is outside this ticket | Urgent (`Yes`/`No`) | Suggested Task description | Sent (to, date) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FU-001 | Implementation engineer, IR-001 IMP-03 | `node-access-boundaries.test.ts` › "names every scenario of the contract's table (NAS-01…) in at least one test" is red: no test names NAS-83 to NAS-89 of `autobyteus-server-ts/docs/design/node_access_model.md`. | [IMP-03](evidence/implementation/IMP-03-server-unit.txt): at base `4f85e08da4` the seven rows exist and no test or script names them. | This ticket touches neither the contract nor node access. | Yes (red on the base) | Name NAS-83…NAS-89 in the tests that prove them, or add the missing tests. | Already a Task: autobyteus-827, part B (reported before as 729 FU-729-15 and 888 FU-003); nothing new to create. |
