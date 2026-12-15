# Execution coverage · autobyteus-114 / Task 98 Round 18
2026-12-15 · Small / Low · 070cfe56b5 vs 0c6fd3a63b. Implementation checks reused at d2357126d8, records only since. Paths relative to ticket worktree root; S = autobyteus-server-ts. Evidence names are unique prefixes in evidence/. Linux arm64, Node 22.23.5. I = clean scratch environment and private loopback per implementation-handoff.md Checks run. V = pnpm -C autobyteus-server-ts exec vitest run PATHS --no-watch --reporter=verbose; exact paths in IMP headers.
## Cases
| ID | Coverage | Steps and environment | Result | Evidence / observations |
|---|---|---|---|---|
| API-01 | AC-001/004 | Reused IMP-10; confirmed grep -rn run-history src/workspaces and sha256sum dist/workspaces/workspace-manager.js from S | Pass | IMP-10-scope.log: grep exit 1, only two paths. Local documented FolderListing method at manager:38, build and both ESM outputs 15860 bytes, SHA-256 447dcc97… |
| API-02 | AC-003 | Reused I, V tests/unit/compositions/late-application-host.test.ts and private bind-mount mutation removing injection only | Pass | IMP-01 1 passed. IMP-02 expected exit 1 “called 1 times, but got 0 times”; external hashes match before and after |
| API-03 | AC-002/003/004 | Reused I, pnpm -C autobyteus-server-ts test:integration:prepare then V per IMP-04/05 headers | Pass | IMP-03 prerequisites present. IMP-04 80/80 across 14 files incl. unchanged autobyteus-732 opens hidden folder by ID, 5 integration cases and standalone. IMP-05 26/26 assembly checks |
| API-04 | AC-002/003 | S, unshare --net env -i with scratch HOME/TMPDIR and node --input-type=module; input and command in API-04-graphql.log | Pass | TRACE off/on/off: app false/true/false; ordinary and openById always true. Real GraphQL mutation, query, manager, host, visibility, owner and SQLite folder record. Bundle catalog fixture only, no live installation; no run lookup needed. Cleanup true. |
| API-05 | AC-004 | Reused I, server/web pnpm typecheck, pnpm check:test-catalog and Python licensing/artifact checks | Pass | IMP-06/07 zero production errors; 848/275 and 85/35 test errors/files match baselines. IMP-09a–c 3637 test files cataloged, licensing and hygiene pass. |
| API-06 | AC-001 | pnpm check:module-cycles --ticket; web boundary, localization and literal guards sequential, exact commands API-06.log | Pass | Target origin/personal = base 0c6fd3a63b; candidate 070cfe56b5. Three gone, zero new, no graph warning. Web guards all exit 0; audit Node module-type performance warning only. |

## Acceptance-Criteria Proof
| Criterion | Critical | Cases | Result |
|---|---|---|---|
| AC-001 | Yes | API-01/06 | Proven. IMP-10-scope.log no run-history import. API-06.log “gone” run-history ↔ workspaces at d1 and run-history/services ↔ workspaces at d2/d3. Totals 90→89, 225→224, 259→258. New pairs 0. |
| AC-002 | Yes | API-03/04 | Proven. IMP-04 unchanged autobyteus-732 passes. API-04-graphql.log independently verifies ordinary folder stays listed, application folder follows the setting and stays accessible by ID. |
| AC-003 | Yes | API-02/03/04 | Proven. IMP-01 single-call identity and before/bound off/on/released assertions pass; IMP-02 removing injection alone fails at call count; IMP-04 passes restored. API-04 exercises actual injected manager rather than a spy. |
| AC-004 | Yes | API-01/03/05 | Proven. IMP-04 all required suites plus wiring test, IMP-05 architecture, IMP-06 server typecheck at baseline. IMP-10-scope.log confirms source and new test only outside records. |

## Validation confidence
| Category | Repository | Final | Support and residual risk |
|---|---|---|---|
| Requirements and criteria | 100% | 100% | Direct executable proof including removal and preservation controls. |
| Changed boundary | 100% | 100% | Graph verified on review commit, byte-identical manager JS and real wiring. |
| Integration realism | 95% | 95% | Built production schema through SQLite folder store and real composition; an installed bundle answer supplied by fixture, not installation itself. |
| Environment and fixtures | 95% | 95% | Isolated Linux data, actual registry and setting reader. Native desktop filesystem differences not sampled; no path code changed. |
| Failure, lifecycle and recovery | 95% | 95% | Missing-wire mutation, release, off/on/off, startup/recovery and held storage covered. No live studio restart; startup unchanged. |
| Browser / desktop UI | N/A | N/A | No client behavior or shell edits. |
| Durable coverage | 100% | 100% | Existing manager and integration cases plus direct wiring assertion sensitive to removal. |

**97.5%** mean of six applicable categories. Broader validation **Not Required**: the changed dependence is erased at runtime. The real GraphQL path verifies the preserved behavior; a renderer, live host or provider would not further establish graph direction or type correctness. No missing critical proof or user-only checks.

## Scope, cleanup and result
No legacy or persisted-state transition. No compatibility path. Implementation added S/tests/unit/compositions/late-application-host.test.ts, reviewed CRR-001. No API-owned durable edits or additional test review needed. Probe used the platform folder-store API, a synthetic installed bundle, and process-local configuration only. Release called, all workspaces closed and data deleted. Scratch probe, caches and shim removed; pre-existing build outputs untouched. No new follow-ups.

**Pass — API-REV-001**. Delivery to re-fetch and apply integration gates. No release.
