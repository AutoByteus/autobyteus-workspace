# API/E2E Test Progress

- Execution coverage report: api-e2e-execution-coverage-report.md
- Planned cases: api-e2e-coverage-investigation.md, Planned Cases
- Execution checkout: /private/tmp/api512/clone (e561c6450a)

| Time | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 08:08 | API-01 | Completed | Pass | fresh clone, frozen install exit 0; log /private/tmp/api512/logs/fresh-install.log |
| 08:08 | API-02 | Started | | repository checks then build:electron:mac arm64 in the clone |
| 08:28 | API-02 | Completed | Pass | build exit 0, verify steps exit 0; evidence/api-e2e/API-02-fresh-start.log |
| 08:28 | API-04 | Completed | Pass | 1767568 comparisons, 0 different (ran during the build); evidence/api-e2e/API-04-heading-containment.txt |
| 08:28 | API-07 | Started | | packaged server of API-02 on its Electron Node, real embedding model |
| 08:30 | API-07 | Completed | Pass | all checks passed; evidence/api-e2e/API-07-real-model.log, API-07-calls.json |
| 08:30 | API-08 | Completed | Pass | covered by API-07.1: word match (in-memory FTS5) in the packaged server on Electron Node v24.19.0 |
| 08:32 | API-06 | Completed | Pass | 4/4 (twice: alone and with the memory folder); log /private/tmp/api512/logs/api06.log, api05b.log |
| 08:33 | API-05 | Completed | Pass | SEARCH_MEMORY_LIVE_E2E=agy 4/4; agent-semantic-memory.e2e 10/10 |
| 08:34 | API-09 | Started | | claude, codex, grok, autobyteus, deepseek; one at a time |
| 08:35 | API-09 | Checkpoint | | claude Pass, codex Pass |
| 08:36 | API-09 | Checkpoint | | grok first run failed on my test's exact document list: Grok had saved a note of its own (lighthouse-renovation.md) and the search found it. Test fixed (exact list only for the scripted agent); rerun Pass |
| 08:41 | API-09 | Completed | Pass | claude, codex, grok, autobyteus, deepseek 1/1 each; sharing node started for the last two and stopped |
| 08:41 | API-10 | Started | | AC-007 live: earlier run corrected by the user, later run of the same agent gets a similar job with no path |
| 08:44 | API-10 | Completed | Pass | one search, opened the earlier run's journal, all four corrections applied; evidence/api-e2e/API-10-ac007-live.log, API-10-record.json |
| 08:45 | API-11 | Started | | repository gates for the test changes |
| 08:47 | API-05 | Checkpoint | | final test files: agy 4/4, member runs 4/4, agent-semantic-memory 10/10 |
| 08:50 | API-11 | Completed | Pass | both typechecks (first server run caught 2 type errors in my test edit; fixed), test catalog, licensing, hygiene, module cycles --ticket on 47ea87ef76; evidence/api-e2e/API-11-gates.log |
| 08:58 | API-12 | Completed | Pass | added case: base build's data used by the new build; evidence/api-e2e/API-12-base-data.log (two earlier attempts failed on my probe's GraphQL field name and enum case, not the product) |
| 09:02 | API-09 | Checkpoint | Pass | real Antigravity CLI 1.6.2 (temporary copy of the suite, plain-language prompts): 1/1; evidence/api-e2e/API-09-search-memory-agy-real.json |
| 09:14 | — | Completed | Pass | round 1 result written: Pass, 96%; evidence and reports committed |
| 10:37 | — | Started | | round 2 (API-REV-002): CRR-003 pass on IR-002 / SR-005, commit 624fd67c78 |
| 10:37 | API-01 | Started | | own clone in /private/tmp/api512r2, frozen install, prepare, server build |
| 10:39 | API-01 | Completed | Pass | frozen install, prepare:source, server build exit 0 at 624fd67c78 |
| 10:40 | API-13 | Started | | owner names through the real server, scripted AGY |
| 10:41 | API-13 | Completed | Pass | 3/3 durable cases; a temporary probe shows one broken application agent file costs every shortened-name owner its name while the Agents page query also fails (pre-existing, FU-004) |
| 10:42 | API-07 | Started | | built server, real embedding model, documents of several agents |
| 10:43 | API-07 | Completed | Pass | all checks; first run failed two checks of my probe (rank-1 demand; store listed before the journal sync), corrected and rerun in full |
| 10:44 | API-09 | Started | | claude, codex, grok, autobyteus, deepseek, real agy; one at a time |
| 11:23 | API-09 | Completed | Pass | claude, codex, grok, autobyteus, deepseek, real agy 1/1 each; sharing node started and stopped |
| 11:24 | API-10 | Started | | AC-007 live on Claude sonnet: corrected predecessor, another agent's fitting lesson, fresh successor with no path |
| 11:25 | API-10 | Completed | Pass | one search; opened the earlier journal and the other agent's lesson; corrections and the lesson applied; 0 approval requests (auto-approve on) |
| 11:25 | API-14 | Started | | auto-approve off, Claude and Codex: read own lesson, another agent's lesson, an earlier journal |
| 11:26 | API-14 | Completed | Recorded | Claude asks for another agent's lesson and for an earlier journal, not its own; Codex asks for none; with auto-approve on neither asked (API-10) |
| 11:26 | API-11 | Started | | repository gates for the new test |
| 11:28 | API-11 | Completed | Pass | typecheck at baseline, catalog 3677 OK, no new reciprocal pair on 828b11fc85, licensing and hygiene OK |
| 11:30 | — | Completed | Pass | round 2 result written: Pass, 96%; cleanup done; evidence and reports committed |
