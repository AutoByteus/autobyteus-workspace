# Follow-ups

| ID | Found by (role, document) | What is wrong, where | Evidence | Why it is outside this ticket | Urgent | Suggested Task description | Sent (to, date) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FU-001 | Solution Designer, `investigation-notes.md` | The test helper `packageFiles` (`autobyteus-server-ts/tests/e2e/computers/helpers/engine-test-node.ts:326`) cannot pack a Computer Engine without a `skills` folder, such as the released 1.0.0 | `evidence/UPD-run1-failed-test-packing-output.txt` | No committed test packs 1.0.0; only the temporary update test did | No | With the next change of that helper: skip a missing `ui` or `skills` folder | `/project_task_manager`, 2026-12-26 |
| FU-002 | Solution Designer, `investigation-notes.md` | The release notes of v1.5.21-beta.16 say that the Computer Engine update has not been checked on Linux yet | 961 `release-notes.md` | No release in this ticket | No | In the next release notes: the update is checked on Linux x86_64 | `/project_task_manager`, 2026-12-26 |
