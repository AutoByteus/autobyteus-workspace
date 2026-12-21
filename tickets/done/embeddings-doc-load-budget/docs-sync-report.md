# Documentation review · autobyteus-147

Small / Low direct plus mandatory reviews. Reviewed b631d94f4c against origin/personal 150b52b217.

autobyteus-server-ts/docs/modules/embeddings.md:206–210 now describes both first-poll checks instead of reporting 1 s as a universal budget. It also names the per-refresh limit. The bullet retains the gate and workload defaults. Compared the wording directly to tests/integration/projects/project-task-index-status-load.integration.test.ts in the server package; no additional edits needed.

No change to the test, production code, rules, commands, build or rollout. DESIGN.md, TESTING.md, RELEASE.md and TEST-CATALOG.md remain applicable. No new follow-ups. If the owner changes the 1.25 allowance under autobyteus-146 FU-003, update the suite and this bullet together.
