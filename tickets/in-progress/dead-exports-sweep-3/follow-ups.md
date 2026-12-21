# Follow-ups · autobyteus-150 (Round 34) · dead-exports-sweep-3

| ID | Urgency | Finding | Evidence | Owner | Sent |
| --- | --- | --- | --- | --- | --- |
| FU-001 | Not urgent (dead-code sweep continues) | The recursive flag tool finds 1744 flags in server src on `673baca1f7`. After this round 1712 remain (1744 − 32). The next part takes the next folder or folders by the same method. | `evidence/SD-01-measure.log` | Solution Designer (next Task 98 round) | Pending (sent with this ticket's receipt) |
| FU-002 | Not urgent (carried from Rounds 32 and 33) | `tsc -p tsconfig.build.json --noUnusedLocals --noUnusedParameters` reports 60 diagnostics in untouched server files on `673baca1f7`, up from 58 on `7003bfef84` as new code landed. None is in this round's touched files. They are for a later dead-code round, with the frozen migration files (2 of the 60) left alone. | `evidence/SD-03-unused-diagnostics.txt` | Solution Designer (a later Task 98 round) | Pending |
