# Follow-ups · autobyteus-145 (Round 33) · dead-exports-sweep-2b

| ID | Urgency | Finding | Evidence | Owner | Sent |
| --- | --- | --- | --- | --- | --- |
| FU-001 | Not urgent (dead-code sweep continues) | The recursive flag tool finds 1779 flags in server src on `7003bfef84`. After this round 1746 remain (1779 − 33; the 2 kept TEST-ONLY names are among them). The largest folders are api, agent-execution and app-data-migrations (SD-01 ranking). The next part takes the next folder or folders by the same method. | `evidence/SD-01-measure-b7bcceb1e8.log`, `evidence/SD-02-remeasure-7003bfef84.log` | Solution Designer (next Task 98 round, after autobyteus-147) | Pending (sent with this ticket's receipt) |
| FU-002 | Not urgent (carried) | Round 32 FU-002's unused-local diagnostics: 58 remain in untouched server files after this round removes the one in a touched file (`ConfiguredMcpRegistryToolAdapterDeps`). They are for a later dead-code round, with the frozen migration files left alone. | `evidence/SD-02-remeasure-7003bfef84.log` (whole-file check) | Solution Designer (a later Task 98 round) | Pending |
