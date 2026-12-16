# API/E2E execution coverage report
Round 1 (API-REV-001, api-e2e-revision-record.md), CRR-002, no prior result or merge. Plan: api-e2e-coverage-investigation.md. Log: api-e2e-test-progress.md. Medium / High reviewed → Code Review. No API durable test delta.
Evidence: /home/autobyteus/workspace/autobyteus-127/tickets/in-progress/anthropic-many-image-limit/evidence/
ENV-1 = worktree 6f1049d9ad, Linux aarch64 Node 22.23.5 pnpm 10.28.2; root unless noted. ENV-0 = base 2b08eca3a0 (design docs and probes, runtime 5063272bc2). Commands in evidence headers.

## Cases
Case | AC | Steps | Env | Result | Evidence | Look for / notes
---|---|---|---|---|---|---
API-01 | 1..10,12,13 (repository parts) | Reused per plan; see implementation-handoff.md Checks Run | 1 | Pass | IMP-01,06,07,09,12,20..24 | Red baseline; successful paths and guards unchanged; IR-002 reran exact warning and pin assertions, 39 pass; skip ≠ pass
API-02 | 1..9,12,13 | Core callers since CR-001; pnpm check:module-cycles --ticket cdd8c92b0b | 1 | Pass | API-02.log | 215 passed, 2 LM Studio skipped, no new pairs or warnings
API-03 | project; 9..11 setup | Build, integration prep, others and voice route diagnostics (excerpt) | 1 | Fail | API-03.log | Server smoke twice, 116 script pass. Server 161 passed / 1 failure (FU-004, autobyteus-854); 7 actual voice tests pass. Web 18 pass; native input fails at import (FU-005, autobyteus-827); conversation-order FAIL: Vite rejects the new dynamic Worker URL (3 suites, no tests), below.
API-04 | 9 | Scripted AGY + LM Studio endpoints, built server, temporary restart variants | 1 | Pass | API-04.log | RS-09 + SB-01..03 pass with restart; isolated MS-05 got null workerDir due to skipping MS-01..03 setup; complete MS file 5 passed including MS-05.
API-03V | 9,10 importer | Worker plugin A/B; exact script in evidence | 1 | Fail | API-03V.log | Built constructor rejected. Same URL assigned separately in memory: no worker plugin rejection (diagnostic only).
API-05 | 10 | Fresh Linux package | 1 | Next Round | — | Rebuild and package corrected worker path once. Docker, foreign OS, production signing not tested (no runner).
API-06 | 1,3 | S1 with wire/cache observations | 1 | Next Round | — | Await corrected build
API-07 | 4 | S2 copied history | 1 | Next Round | — | Same
API-08 | 2,8,12,13 | E/G and label/refusal requests | 1 | Next Round | — | Same
API-09 | 9 | Live non-Claude | 1 | Next Round | — | Same
API-10 | 4,5,11 | Two-built-server journey | 0,1 | Next Round | — | Same

## Failure-origin review requested
**API-F01 — Local Fix, implementation engineer.** API-03, project-required others importer; AC-009 (preservation / unchanged neighbors), AC-010 (worker packaging/import path). The built Node smoke succeeds. But the unchanged conversation-order harness can no longer collect *any* of its three suites. From the worktree root after server build, run
`env -i PATH="$PATH" HOME=<temp> TMPDIR=/tmp COREPACK_HOME=/root/.cache/node/corepack pnpm test:conversation-order`.
Expected the existing recorder → projection → web tests to run. Instead Vite 7.3.7's vite:worker-import-meta-url transform stops before collection on image-fitter.js (source image-fitter.ts:132). It matches a nested Worker(new URL(..., import.meta.url)) even for node:worker_threads and rejects template interpolation. Not a browser-runtime finding. Check the existing server embedding-model-runner.ts:26,96 pattern. Preserve .ts source / .js built selection without placing a dynamic URL directly in that constructor. Rebuild, exercise the worker, then rerun the harness without weakening assertions.

**Separate known base failures (API-03.log):** NAS-80 guard (node-access-boundaries.test.ts, “names every scenario of the contract's table”), FU-004 / autobyteus-854. All files it scans identical to 5063272bc2; voice-input-routes.test.ts names NAS-79/80 rather than the whole word NAS-80. Native-input-history cannot resolve the deleted module on 5063272bc2 either, FU-005 / autobyteus-827. Both sent through Solution Designer. No ticket changes to either. Neither explains API-F01.

## Acceptance-Criteria Proof
All ACs treated as critical. See Cases and IMP table for evidence paths.

AC | Cases | Result | Observation or missing proof
---|---|---|---
001 | 01,06 | Not Proven | SDK shape, no fixed S1 live
002 | 01,08 | Not Proven | Pixel/byte unit checks, not live
003 | 01,06,07 | Not Proven | Byte and restart checks; live cache read pending
004 | 01,07,10 | Not Proven | Mock restore, no live copy
005 | 01,02,10 | Not Proven | Recovery scripted only
006 | 01 | Proven | IMP-20 summary-port includes many-image cached summary
007 | 01 | Proven | IMP-20 pinned flow retained originals
008 | 01 | Proven | IMP-20 oversized damage refused; single diagnostic
009 | 01,02,03,04,09 | Not Proven | API-F01, live neighboring provider pending
010 | 01,03,05 | Not Proven | Linux arm64 deployed dependency closure 31 packages 0 .node (IMP-09). Node host evidence, not Vite; revalidate worker location after fix.
011 | 10 | Not Proven | No fixed live built answer yet
012 | 01,02,08 | Not Proven | Real corrected MIME still pending
013 | 01,08 | Not Proven | HTML omission, damaged JPEG still need live proof

## Validation confidence scorecard

Category | Post-repository | Final | Evidence, gap and improvement
---|---|---|---
Requirements | 50% | 50% | API-01/02 local checks, live ACs absent; API-06..10 needed
Boundary directness | 75% | 75% | Worker exercised directly but not post-upgrade built request
Integration realism | 50% | 50% | Mock SDK and scripted LM Studio/AGY, live API and actual server journey required
Environment & fixtures | 75% | 75% | Synthetic pins and test-owned nodes, fresh package and provider not yet run
Edge cases & recovery | 75% | 75% | Refusal, recovery, cache; not live thinking + Continue
User surface | 50% | 50% | Built switches, no built Continue; API-F01; no shell UI change
Durable regression quality | 90% | 90% | Direct tests retained; close Vite collection gap via existing suite

Overall 66.4% both (465/7), all but regression coverage below 90%; gate not met. No evidence decisions or user-only checks. **Broader validation Required**: API-05..10 on corrected source; avoid spending provider credits and packaging a worker path known to require revision. Browser not needed for backend Continue; Vite suite is required.

## Environment, cleanup and durable coverage
- Logs: cl = env -i PATH inherited (pnpm shim /tmp/pnpmbin) HOME=/tmp/api127/home TMPDIR=/tmp COREPACK_HOME=/root/.cache/node/corepack. API-02 vitest from autobyteus-ts. API-02/03/04 excerpts from /tmp/api127/{02,03,03b,04,04b}. All production code 0e43ee51ba (cdd8c92b0b and 25989f5b98 changed ticket docs only).
- No durable changes, no test review yet. Persisted state Not Affected; no migration, compatibility path or legacy-only coverage. Built scripted switch nodes prove restart and return, not live inference. No real data or provider keys used.
- Test-owned runtime roots, processes and temporary switch copies cleaned; removed generated untracked outputs. Scratch scripts and outputs retained privately under /tmp/api127 for rerun. No running work.
- Result: **Fail**, API-F01. Only AC-006/007/008 proven so far. Next: /code_reviewer for focused failure-origin review.
