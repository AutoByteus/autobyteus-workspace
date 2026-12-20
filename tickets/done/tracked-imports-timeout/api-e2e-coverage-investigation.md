# Coverage investigation · autobyteus-137 · tracked-imports-timeout
2026-12-20 · Small / Low · b2d014b1be → f98d4dc4cd → review dc59f53cd7.

## Independent Group Pick
Recorded before opening the implementation handoff. Root AGENTS.md, TESTING.md (including machine load, local timeout and cheap gates), server AGENTS.md and TEST-CATALOG.md unchanged since Round 28. Compared base and branch, read the test, server manifest, Vitest configuration, requirements and design. Searched across tests for the file, checker and timeout. Ran pnpm test-catalog:files others.
- **others**: keep both cases in autobyteus-server-ts/tests/architecture/others/tracked-imports.test.ts. Update only the first case's timeout as approved; the Git ignore/control and all assertions and the actual checker remain unchanged. Preserve the checker unit tests (scripts/tests/test_check_repository_artifact_hygiene.py) without changes; no checker logic modified. Keep full unit invocation and compare failures to the base per AC-003, three consecutive runs, temporary 1 ms negative control, project gates and web guards. Add a scratch delayed-scan comparison across the old 5 s threshold if the natural measurements are below it; retain both cases with no runner timeout override.
- All product groups unaffected. No shared configuration, protocol, API, schema, UI, persisted data, live runtime or setup change. No other durable changes needed. No product journey can exercise a Vitest case timeout more directly than the suite itself.

## Union and execution
SR-001–003, E1–9, ARCH-REV-001, IR-001, CRR-001. AR-001 resolved per SR-003: Vitest judges elapsed time when the synchronous command returns; it cannot end a permanent block. No behavioral supplement, earlier validation or merge. Same pick as implementation. Reuse unchanged three runs, negative control, complete unit suite and project gates; no second full unit run.
Root/S manifests, Vitest fileParallelism false, real Python checker against git ls-files; scratch HOME/TMPDIR and Git control, offline Corepack, env -i, private loopback, one worker. No live provider, user node or data. No repository edits for the comparison. Remove owned scratch after retaining evidence.
| ID | Trace | Plan |
|---|---|---|
| API-01 | UC-001/002 REQ-001/002 AC-001–004 | Verify revision identity, review IMP-00–09, compare SD-01 vs IMP-03 failure identities and totals. |
| API-02 | UC-001/002 REQ-001/002 AC-001/002/004 | Fill the timing gap: real scan at >5 s with deterministic 5.2 s startup latency only on the whole-checkout command via scratch PATH. Same wrapper and checkout for base test text (read through process-private bind mount) and reviewed file. Expect old timeout after successful checker and candidate pass, control green on both. No CPU pressure, configuration change or timing assertion in the permanent tests. |
| API-03 | Project | Ticket graph and once-per-ticket web guards. |
