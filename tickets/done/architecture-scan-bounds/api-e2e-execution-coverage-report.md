# autobyteus-144 · API/E2E execution · 2026-12-21 UTC
API-REV-001 · codex/architecture-scan-bounds · Small / Low. Base 2e9eb4e7d2, IR-001 6f0988be1b and IR-002 4bb7fc5d66, I=6089fabaa6. No integration. S=autobyteus-server-ts. Linux arm64, Node 22.23.5, pnpm 10.28.2, Vitest 4.1.12. Evidence paths relative to evidence/. See api-e2e-coverage-investigation.md.
## Cases
| ID | Trace | Command / scope on I unless noted | Result | Evidence / notes |
| --- | --- | --- | --- | --- |
| API-01 Reused | AC-001–006 | Reconcile IMP-00–14 (implementation-handoff) with I; grep, scope and baseline diff | Pass in scope | API-01.log lists every path, 27 uses, 9 imports, three unrelated numeric limits, no delta outside ticket after 4bb7fc5d66. IMP-03 case AST, IMP-05/06/09 baseline, IMP-10 unused names, IMP-11/12/14 cycles and guards, IMP-13a–c fresh clone. Initial IMP-04 stale baseline exit 1 resolved by IR-002. |
| API-01 architecture | AC-002/004 | IMP-07, all architecture, 1 s default, one worker | Expected exit 1 | IMP-07-suite.excerpt.log: 85 passed, 1 failed (only NAS-80, 827 B), no timeouts. |
| API-01 unit | AC-003/004 | IMP-08, test:unit alone | Expected exit 1 | IMP-08-suite.excerpt.log: 11,178 passed / 15 skipped / 8 failed; matches SD-02 M3 (NAS-80 and seven registration-order cases, 827 B/C); no test or hook timeout. |
| API-02 | AC-001/002/004 | Private 1 ms helper; four selected cases, default 1 s | Expected exit 1 | API-02.log: AFB-001–005, APC manager roots and page routes each timed out at 1 ms after return. Import extractor remained 1000 ms and passed; 38 unselected. Helper hash restored. |
| API-03 | AC-001/002/004 | Nine changed files, 1 s default, one worker; match exact base titles and lines to reporter | 55 pass, only NAS-80 fails (exit 1) | API-03.log: 56/56 registered as designed (27 × 60 s, fixture 30 s, 28 × 1 s); AFB-001–005 passed in 1759 ms. NAS-80 assertion unchanged, out of scope (827 B). |
| API-04 | Project, AC-005 | corepack pnpm check:module-cycles --ticket | Pass | API-04.log: target and base 2e9eb4e7d2 vs I, 76/220/254 pairs unchanged, zero new or removed, no review finding. |

## Acceptance-Criteria Proof
All six critical. No evidence decision, waiver or user-only criterion.
| Criterion | Status | Cases and evidence |
| --- | --- | --- |
| AC-001 · REQ-001–003 | Proven | API-01.log: single 60_000 helper and measurement comment; 27 uses, 9 imports, three unrelated numeric limits (120_000 package hook, 180_000 codegen, 30_000 fixture). IMP-03-bounds.log matches exact cases to base. API-03.log compares 56 live registrations by title and file against the design's base line map. |
| AC-002 · REQ-002 | Proven | IMP-07-suite.excerpt.log on 4bb7fc5d66: architecture alone --testTimeout=1000 --maxWorkers=1, only NAS-80, no test or hook timeout, 39/39 APC/AFB. API-02.log scratch control proves the shared bound actually applies even to a short filtered scan. API-03.log: normal helper, original failing scan passed above the 1 s default. |
| AC-003 · REQ-002 | Proven | IMP-08-suite.excerpt.log, normal host load, standalone full unit, 11,201 tests, 1188.11 s. Exactly M3's eight known failures (see SD-02-durations.md); 0 timeouts. Neither this nor the architecture result is a green whole suite. |
| AC-004 · REQ-004/005 | Proven | IMP-03-bounds.log: 86 identical case bodies, names, order and calls, 30 uncalled declarations removed (APC 22, AFB 8), three removed expect calls only in unreachable code. CRR-001 verified the diff. IMP-07/08 both 39/39 APC/AFB. IMP-05-typecheck.excerpt.log: generated shrink only, dropped APC 4 and AFB 1; IMP-09-delta.excerpt.log identical remaining 840 diagnostics vs base minus these five. IMP-06-typecheck.excerpt.log server gate exit 0, production 0, tests 840 in 272 files. |
| AC-005 | Proven | API-01.log exact 11-file scope: only ten server test paths and shrink; no rule, config or production change. testing-md-proposal.md remains advice. |
| AC-006 · REQ-005 | Proven | IMP-13a-frozen.excerpt.log: clean --no-local clone at 4bb7fc5d66, frozen install exit 0. IMP-13b/13c-typecheck.excerpt.log: server and web gates pass with zero production errors, tests respectively 840 in 272 and 85 in 35. TESTING.md Fresh-start build exempts shrink-only baseline from packaging. |

## Confidence and broader validation
| Category | Repository / final | Basis |
| --- | --- | --- |
| Acceptance | 100% | Direct proof of six checks, including known failures by identity. |
| Changed boundary | 100% | Real runner options equal design for every test in all changed suites, including the fast walks. |
| Integration realism | 100% | Actual Vitest, TS/Vue scan, git, repository and package gates. No product dependency or simulated runtime needed. |
| Environment / data | 95% | Real normal-load runs and clean clone on Linux arm64; no generated load or second machine. Timings are not universal. |
| Failure and recovery | 100% | Deliberate limit overrun localized to three scans; adjacent case retained default. Helper bytes restored, same scans passed in API-03. |
| Browser / desktop | N/A | No user-facing application path. |
| Durable regressions | 100% | All running assertions retained, 27 explicit per-case bounds; no global change. |

Mean **99.17%** (595/6). Broader validation **Not Required**: only the test runner and diagnostic baseline changed. Runtime timeout observation, the controlled negative test, the normal full run and clean-clone gates cover those boundaries. A product journey cannot test Vitest's registration. A synchronous scan that exceeds the limit fails after returning; the limit does not interrupt a hang or speed up a scan. FU-001 addresses speed; FU-002 needs approval for the exact proposed wording.

## Durable coverage, cleanup and current result
Under autobyteus-server-ts/tests: added helpers/whole-tree-scan-timeout.ts. Updated tests below, relative to architecture/others:
- agent-provider-composition-boundaries.test.ts
- app-data-migration-boundaries.test.ts
- application-computers-dependency-rules.test.ts
- application-database-opens.test.ts
- application-framework-boundaries.test.ts
- node-access-boundaries.test.ts
- person-profile-boundaries.test.ts
- runtime-labels-source-check.test.ts
- tracked-imports.test.ts

No test removed. No additional durable edits by API/E2E. No retained alias, transition, product mock or migration. The private mount, temporary reporter and validation script serve only to verify this patch, not as a new project gate. Runner exited; private namespace expired, helper unchanged, owned homes, caches, data, temporary copies and raw logs removed after saving excerpts. No user nodes or real data; SDK outputs left unstaged.
**Pass in scope**. Additional test review: Not Required — direct low-risk route after standing architecture and code reviews. Delivery next; send follow-ups and testing-md-proposal.md via Solution Designer, not a rule edit.
