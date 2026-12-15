# Round 16 · autobyteus-111 coverage investigation
SR-002 Small/Low, IR-001, CRR-001. Test-only server change: F = tests/unit/api/rest/user-files/user-file-routes.test.ts in autobyteus-server-ts. Root AGENTS.md and TESTING.md (server-unit, isolated environments, reuse and cheap gates), server AGENTS.md, package.json, vitest.config.ts: use installed Vitest forks with setup isolation and disposable Prisma test DB; Fastify inject needs no listener, providers or accounts. No closer testing guide. No build input, compatibility or persisted-state change.

db7ec490f2 → 9c94113b35 records only. origin/personal moved ef1543f079 → 940936fd26 (tickets only); no integration here. Reuse unchanged checks with headers, no repeat whole suite.
| Case | Scenario / requirement | Decision |
|---|---|---|
| API-01 | UC-001 REQ-001/002 AC-001/002: real route fixture on coarse, fine and unprivileged systems | F Still Valid; reuse IMP-01–04,07a–d for baseline and repeat counts |
| API-02 | UC-002/003 REQ-001/002 AC-003: one stat component at a time; stale validator and real replacement | New controlled Fastify case and retained route assertions Still Valid; reuse IMP-05 mutations. Temporary executable probe only: observe actual timestamp operations and inode transitions without changing their results |
| API-03 | UC-004 REQ-003 AC-004: production question, scope and regressions | Reuse SD-01, IMP-06–10,12a–c; other folder tests Still Valid. Distinguish stale product reply (113) from test determinism |
| API-04 | AC-004 graph and guards | Current ticket cycles and web guards |

No stale expectations or missing durable cases. No ambiguity. Product fix and architecture scans outside this ticket.
