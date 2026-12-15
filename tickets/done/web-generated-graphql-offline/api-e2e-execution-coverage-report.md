# API/E2E execution · autobyteus-112, Task 98 Round 17
2026-12-15 · Small / Low · b153144282 on codex/web-generated-graphql-offline vs a4048795bb. Implementation results at 1f9b6e0392 valid unchanged through review (records only). Baseline a73a79e238 differs from base only in records.
## Builds and environments
Linux arm64, Node 22.23.5, Corepack 0.36.0. F = tests/architecture/others/web-generated-graphql-current.test.ts. V = node ./node_modules/vitest/vitest.mjs run F --no-watch --reporter=verbose in autobyteus-server-ts. Other commands from worktree root. Evidence references are unique filename prefixes within evidence/, including IMP wrapper headers; invocation setup in implementation-handoff.md § Environment and Checks run. Reused R = root unshare --net, U = uid/gid 65534 no capabilities offline, I = isolated loopback and COREPACK_ENABLE_NETWORK=0, O = online scratch cache. No live provider or running application.
## Cases
| ID | UC / AC | Execution | Result | Evidence and observations |
|---|---|---|---|---|
| API-01 | UC-001 AC-001 | Reused V R, V --cache=false U, pnpm -C autobyteus-server-ts exec vitest run F --no-watch --reporter=verbose I | Pass | IMP-01 cached 10.28.1 but download EAI_AGAIN. IMP-02a/b/c R all 1 passed; IMP-03 I 1 passed. IMP-05a/b U zero caps HOME and XDG each pass. IMP-05c LOCALAPPDATA passes on Linux **uid 0**, not 65534 as stated in review message; not native Windows. |
| API-02 | UC-002 AC-002 | Reused V O, empty explicit cache, no network flag | Pass | IMP-04 1 passed and “cache after run: 10.28.1” despite a separate warm HOME fallback. |
| API-03 | UC-003/004 AC-003 | Reused IMP-03 with stale file privately mounted I; V R empty explicit cache overriding populated HOME, network flag absent then 0 | Pass (expected failures) | IMP-06a “is out of date”; IMP-06b pnpm-10.28.1.tgz EAI_AGAIN; IMP-06c “Network access disabled by the environment”. All exit 1, not skips. |
| API-04 | UC-001/003 AC-001/003 | Single-worker offline pnpm -C autobyteus-server-ts exec vitest run F --no-watch --reporter=verbose --maxWorkers=1 with temporary Node preload and clean env under unshare --net | Pass | API-04-isolation.log contains exact invocation and observer. Two spawns: current status 0, changed 1 out of date. Only PATH, HOME, TMPDIR, COREPACK_HOME, COREPACK_ENABLE_NETWORK; network 0, explicit cache preserved, scratch true, no sentinel or fallback variables. Zero scratch leftovers; generated hash identical. |
| API-05 | All AC-004 | Reused I pnpm -C autobyteus-server-ts test:unit, typecheck both packages, scope, catalog, licensing and hygiene | Pass | IMP-09/09b 10886 passed, 15 skipped, 0 failed. Only F fixed vs Round 16 run a. Prior b/c additional AFB-001–005 and SR-011 timeouts absent; no new failures. IMP-10 confirms equivalent non-ticket baseline, one test file and identical describe block. IMP-07/08 production errors 0 and baselines 848/85 preserved; IMP-12a–c exit 0. |
| API-06 | AC-004 | Offline pnpm check:module-cycles --ticket; pnpm -C autobyteus-web guard:web-boundary, guard:localization-boundary, audit:localization-literals | Pass after graph retry | API-06.log: initial exit 2 before comparison (reported docker-compose.yml dirty). Scoped status clean, actual symlink target hash equals HEAD. No edit, stash or configuration change. Same command exit 0, target origin/personal fdb987faf5, base a4048795bb, HEAD b153144282, zero new reciprocal pairs and no graph warnings. Three web exits 0; audit Node module-type performance warning only. |

## Acceptance-Criteria Proof
| Criterion | Critical | Cases | Result and proof |
|---|---|---|---|
| AC-001 | Yes | API-01,04 | Proven. IMP-01 vs IMP-02a/b/c shows cached root failure then three passes under network isolation. IMP-05a/b show uid 65534 CapEff/CapBnd zero with HOME or XDG. IMP-03 and API-04-isolation.log cover explicit cache. |
| AC-002 | Yes | API-02 | Proven. IMP-04 cold online run passes, cache gains web pin. |
| AC-003 | Yes | API-03,04 | Proven. IMP-06a stale file rejected, outside hashes equal. IMP-06b/c distinguish attempted download from policy refusal. API-04-isolation.log shows real schema accepted, changed schema rejected with stale diagnostic. |
| AC-004 | Yes | API-05,06 | Proven. IMP-10 scope and three untouched assertions, IMP-07 baseline, IMP-09/09b suite totals without new failures, final API-06 ticket graph clean. |

## Validation confidence
| Category | Repository | Final | Support and residual risk |
|---|---|---|---|
| Requirements and criteria | 100% | 100% | All four directly demonstrated incl. adverse controls. |
| Changed boundary | 100% | 100% | API-04 recorded both actual spawn environments and outcomes. |
| Integration realism | 100% | 100% | Real source schema, child, Corepack, pnpm and generator; observer called the original function, no mocked responses. |
| Environment and identity | 95% | 95% | API-01/02/04 exercise real identities, fallback and precedence; native Windows would further test its default home. |
| Failure, lifecycle and recovery | 95% | 95% | API-03/04 explicit errors, cleanup and stable output, API-02 fills a cold cache. Corrupt caches not targeted. |
| Browser / shell | N/A | N/A | No user interface or desktop behavior involved. |
| Durable coverage | 95% | 95% | Current and changed schema assertions intact. Future Corepack lookup drift could turn offline runs red; ensure two pins remain cached per FU-001. |

**97.5%** mean of six applicable categories. Broader validation **Not Required**: this is the actual process boundary and byte comparison, not a surrogate; launching a UI or live service cannot exercise this test's environment construction. No user-only or unproven criteria.

## Scope, cleanup and result
No legacy path or application data transition. Only implementation updated autobyteus-server-ts/tests/architecture/others/web-generated-graphql-current.test.ts, reviewed CRR-001. No API-owned durable edits or additional review needed. Probe scratch cache, shim, preload and temp files removed; no live data or configuration changed. The 13:30 restart interrupted a wait only. No new follow-ups. No merge here: integrated validation must use a refreshed target and strict graph.

**Pass — API-REV-001**, ready for delivery per DEC-005, no release.
