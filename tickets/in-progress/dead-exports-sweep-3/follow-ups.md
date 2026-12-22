# Follow-ups · autobyteus-150 (Round 34) · dead-exports-sweep-3

| ID | Urgency | Finding | Evidence | Owner | Sent |
| --- | --- | --- | --- | --- | --- |
| FU-001 | Not urgent (dead-code sweep continues) | The recursive flag tool finds 1748 flags in server src on `e19bc82c07`. After this round 1716 remain (1748 − 32). The next part takes the next folder or folders by the same method. | `evidence/SD-06-remeasure-merged.log` | Solution Designer (next Task 98 round) | Pending (sent with this ticket's receipt) |
| FU-002 | Not urgent (carried from Rounds 32 and 33) | `tsc -p tsconfig.build.json --noUnusedLocals --noUnusedParameters` reports 52 diagnostics in untouched server files on `e19bc82c07` (60 on `673baca1f7`). None is in this round's touched files. They are for a later dead-code round, with the frozen migration files (9 of the 52) left alone. | `evidence/SD-06-unused-diagnostics.txt` | Solution Designer (a later Task 98 round) | Pending |
