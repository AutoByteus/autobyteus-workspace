# API/E2E execution · autobyteus-137 · tracked-imports-timeout
2026-12-20 · API-REV-001 (api-e2e-revision-record.md), initial validation after CRR-001. Small / Low reviewed per DEC-005. No merge. See api-e2e-coverage-investigation.md and api-e2e-test-progress.md. Evidence: /home/autobyteus/workspace/.codex/worktrees/tracked-imports-timeout/tickets/in-progress/tracked-imports-timeout/evidence.
I: review tip dc59f53cd7, Linux arm64, Node 22.23.5, pnpm 10.28.2 (web 10.28.1), env -i scratch HOME/TMPDIR, offline Corepack, private loopback. S = autobyteus-server-ts. Reuse implementation-handoff.md commands by ID at f98d4dc4cd vs b2d014b1be.

## Cases
| ID | Criteria | Steps / environment | Result | Evidence and observations |
|---|---|---|---|---|
| API-01 | AC-001–004 | Check reviewed diff, reused runs and 1 ms mutation, compare baseline and full suite | Pass in scope | API-01-checks.log, IMP-00–04, SD-01. Only repository timeout changed. 3 × 2/2 standalone. Deliberate 1 ms limit rejected the successful scan; restored file passed in suite. |
| API-01 suite | AC-003 | Server test:unit --reporter=verbose; 1,278 files | Fail, out of scope | 11,119 pass, 15 skipped, 8 fail (exit 1). Same files, cases and assertions on base; CRR-001, NAS-80 (827 B) and seven migration-order failures (FU-001 urgent, 827 C). No new failure. |
| API-02 | AC-001/002/004 supplemental | I, Vitest one worker, identical checkout with base vs reviewed test bytes. Add 5200 ms to the real checkout scan only via private PATH, no global timeout option. | Pass | API-02-latency.log (harness, blob hashes and output): real checker exit 0 twice. Base test fails on 5000 ms limit at 8177 ms, candidate passes at 8330 ms. Git control passes in 87 and 84 ms. |
| API-03 | Project | I, pnpm check:module-cycles --ticket and web guard:web-boundary, guard:localization-boundary, audit:localization-literals | Pass | API-03-gates.log: 79/221/255 unchanged, no new pairs or review findings; guards passed, zero unresolved literals. Node typeless-package warning only. |
| API-01 gates | Project | Reuse unchanged implementation inputs | Pass | IMP-05–09: same graph; 0 production errors; test diagnostics at baseline (server 848 in 275 files, web 85 in 35); catalog, licensing, artifact hygiene and secret checks passed. |

## Acceptance-Criteria Proof
All critical; evidence paths relative to evidence/. Each reused run predates only ticket documentation (API-01-checks.log).

| Criterion | Status | Cases and evidence |
|---|---|---|
| AC-001 | Proven | API-01, IMP-00-scope.log and API-01-checks.log: only S/tests/architecture/others/tracked-imports.test.ts (+5/−1), named 60_000 ms constant, reason and repository case argument. No change to spawn, assertions, control (default 5 s), checker or suite configuration. |
| AC-002 | Proven | API-01, IMP-01a/b/c-alone.excerpt.log: 2/2 on three consecutive runs, repository 2379/2316/2316 ms, control 70/70/67 ms. API-02-latency.log additionally distinguishes old and new bounds above 5 s. |
| AC-003 | Proven | API-01, IMP-03-unit.excerpt.log: repository 2268 ms < 60000 ms and control 70 ms. IMP-04-compare.log, SD-01-measure.log and API-01-checks.log: eight unrelated failures as above. Base scan also passed (2367 ms); no speedup claimed. |
| AC-004 | Proven | API-01, IMP-02-negative.log: Vitest timeout at 1 ms reported when scan returned after 2292 ms (exit 1), restored and compared before IMP-03. API-02 corroborates late-return behavior without editing the test. |

## Confidence and broader validation
| Category | Repository / final | Evidence and limits |
|---|---|---|
| Requirements and acceptance | 100% | Direct proof of all four; unrelated failures identified. |
| Changed boundary | 100% | Real Vitest with case-level limit, standalone and suite; old threshold crossed on both revisions. |
| Integration and mock gap | 100% | Real synchronous Python checker, Git index and synthetic ignored-file repository; no checker result substituted. |
| Environment, configuration, identity and fixtures | 95% | Actual checkout and ordinary suite settings. Controlled latency exercises elapsed time, not all host loads. Natural runs on slower hosts could add timing samples. |
| Failure, edges, lifecycle and recovery | 100% | 1 ms and old-limit failures after return, restored success, ignored import rejected then accepted once tracked. |
| User surface / browser / desktop | N/A | No application surface. |
| Durable regressions | 100% | Both tests and exact failure assertions retained in regular suite. |

Mean 595/6 = **99.17%**. Broader validation **Not Required**: Vitest running the actual Git-backed scan is the entire changed boundary. No application, browser, shell, provider or additional build would exercise the timeout. No fresh-start trigger (DEC-004). No legacy/compatibility path; persisted data unaffected. As SR-003 states, elapsed time is checked after synchronous return: a scan returning beyond 60 s still fails, but a permanently blocked child is not interrupted. This is not a process watchdog.

## Coverage, cleanup and result
- Durable update: autobyteus-server-ts/tests/architecture/others/tracked-imports.test.ts only (API-01/02, implementation f98d4dc4cd reviewed CRR-001). No API/E2E test edits. A permanent artificial delay would slow the suite for no additional product coverage. Additional test review: Not Required — direct low-risk route after standing reviews.
- Private mounts expired on exit, no temporary tracked-imports repositories remained, run-owned scratch, cache, wrapper and home removed. No user node, user data or shared service touched. No dist staged.
- **Pass** for autobyteus-137. No blocked, omitted, user-only or accepted-unverified items. Full suite not green; see API-01 suite and follow-ups.md. Next: Delivery.
