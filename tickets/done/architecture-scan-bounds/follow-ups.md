# Follow-ups · autobyteus-144 · architecture-scan-bounds

| ID | Urgency | Finding | Evidence | Owner | Sent |
| --- | --- | --- | --- | --- | --- |
| FU-001 | Not urgent (suite speed only; nothing fails) | The architecture suite takes about 60 s alone, mostly because each whole-tree case reads and parses the same server sources again. A bare walk and read of `src` takes about 0.55 s (E8). A shared, lazily built parsed-source cache for `tests/architecture` would cut repeated parsing. It cannot remove the bound: the first case still pays the full scan. It touches how 9 files read source, so it is its own test refactor. | investigation-notes.md E8; `evidence/SD-02-durations.md` | Project Task Manager (a later Task, if wanted) | Pending (sent with this ticket's receipt) |
| FU-002 | Not urgent (rule wording) | Proposed TESTING.md sentence for Rule 12. It needs the user's yes on the exact wording, and is not applied in this ticket. The text and placement are in `testing-md-proposal.md`. | `testing-md-proposal.md`; investigation-notes.md E10 | Project Task Manager to the user; then the API/E2E engineer (TESTING.md owner) | Pending (sent when the fix is done, per the Task) |
