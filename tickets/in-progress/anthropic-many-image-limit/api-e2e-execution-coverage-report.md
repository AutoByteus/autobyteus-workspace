# API/E2E execution coverage report
Round 1 (API-REV-001, api-e2e-revision-record.md), CRR-002, no prior result or merge. Plan: api-e2e-coverage-investigation.md. Log: api-e2e-test-progress.md. Medium / High reviewed → Code Review. No API durable test delta.
Evidence: /home/autobyteus/workspace/autobyteus-127/tickets/in-progress/anthropic-many-image-limit/evidence/
ENV-1 = worktree 6f1049d9ad, Linux aarch64 Node 22.23.5 pnpm 10.28.2; root unless noted. ENV-0 = base 2b08eca3a0 (design docs and probes, runtime 5063272bc2). Commands in evidence headers.

## Cases
Case | AC | Steps | Env | Result | Evidence | Look for / notes
---|---|---|---|---|---|---
API-01 | 1..10,12,13 (repository parts) | Reused per plan; see implementation-handoff.md Checks Run | 1 | Pass | IMP-01,06,07,09,12,20..24 | Red baseline; successful paths and guards unchanged; IR-002 reran exact warning and pin assertions, 39 pass; skip ≠ pass
