# API/E2E execution · autobyteus-141 · R31
API-REV-001, 2026-12-20 · Small / Low · codex/dead-exports-sweep-1. See api-e2e-coverage-investigation.md and api-e2e-test-progress.md. Evidence in evidence/ next to this report. S = autobyteus-server-ts.
I = review 441ad036eb, Linux arm64 Node 22.23.5 pnpm 10.28.2, fresh HOME/TMPDIR and test database per invocation in private network and mount namespaces. Scripts in API-01.log. IMP checks reused from implementation-handoff.md at e89e94aae0. No merge.
## Cases
| ID | Trace | Steps | Result | Evidence / notes |
|---|---|---|---|---|
| API-01 | AC-001–003 | I, compare 4452aedf72 to branch, prepare base source archive, verify IMP inputs | Pass in scope | API-01.log. Only S/src differs outside ticket. Reuse 226/226 across 22 files, baseline typechecks, build, catalog, licensing, artifact, secret and web/localization gates (IMP-03–13). |
| API-01 architecture | Path check | IMP-09 architecture | Fail, out of scope | 85 passed, 1 failed. NAS-80 named in voice-input model but absent in test names. Same assertion at 3cf3fab978 and identical scanned inputs through base and candidate; autobyteus-827 B. |
| API-02 | AC-003 | I, full unmodified node-access-model on container | Fail 2/23 | API-02.log: 21 passed; NAS-07/NAS-11 (one case) expected 403, got 200. NAS-29 expected the network refusal line and received false. Compare API-03. |
| API-03 | AC-003 | Private base 4452aedf72 S/src mount, otherwise identical code, fresh scratch, same container | Fail 2/23; comparison Pass | API-03.log vs API-02.log: 21 passed, same two test names, assertions and locations 305/494; all outcomes and entire ANSI-stripped failure blocks match. Exact DEC-005 exception, FU-001. |
| API-04 | AC-003 | I, Vitest E10 memory-sync-api, projects-graphql, project-task-boundaries | Pass 33/33 | API-04.log: imported memory selected by source after GraphQL-to-REST sync, project mutations and persistence, task boundaries including MCP. |
| API-05 | AC-003 supplemental | I, Vitest unit/node-access/network-admission | Pass | API-05.log: NAS-07/11 refusal on disallowed network with container false, NA-4 admits arrivals with container true. |
| API-05b | AC-003 diagnostic | I, temporary test mount, only NAS-07/NAS-11 with network admission facts returned as non-container; added line and redaction assertions | Pass 1 selected, 22 filtered | API-05b.log: all nine requests returned 403 NODE_NETWORK_REFUSED; GraphQL refusal line present, no listed secret in captured output. Not a full NAS-29 or physical non-container pass. |
| API-06 | AC-001 | pnpm check:module-cycles --ticket, origin/personal and base 4452aedf72, HEAD 441ad036eb | Pass in clean clone | API-06.log: assigned tree preflight exit 2, Git reported docker-compose symlink dirty. Same link target bytes as HEAD, no path diff, inode metadata unstable. No file edited or stashed. Repeated in isolated clean local clone, matching commits and installed parsers: 77/221/255 → 76/220/254, 0 new pairs, no finding. |

## Acceptance-Criteria Proof
All three critical. Evidence files under evidence/. No missing, waived or user-only criterion.

| Criterion | Status | Cases and evidence |
|---|---|---|
| AC-001 · UC-001 REQ-001/003 | Proven | API-01.log scope and IMP-04-removals.log anchored checks: each of the 28 declarations remains locally once, none exported. Adapter and three MCP reset functions plus methods absent. IMP-06-readers.log confirms readers of surviving exports in 17 files. API-06.log ticket graph: agent-memory ↔ memory-sync removed at d1; agent-memory/services ↔ memory-sync/hub removed at d2 and d3. |
| AC-002 · UC-002 REQ-002 | Proven | API-01, IMP-05-js.log: transpileModule ESNext/ES2022, no comments, eight files identical. Nine differ only by six constant and one class export keywords and the three pairs of reset removals. IMP-03-build.excerpt.log and IMP-06-readers.log confirm build and declaration emit. |
| AC-003 · UC-002 REQ-002/003 | Proven under explicit container condition | Exact 26-file E10 match in API-01.log. IMP-10-server.excerpt.log server production 0, tests 845 in 274 files; IMP-11-web.excerpt.log production 0, tests 85 in 35. IMP-07-e10.excerpt.log 226/226 plus API-02.log and API-04.log 54/56: **280 passed, two failed**. API-03.log reproduces only those two on base, satisfying the required comparison. Additional diagnostic and base tests excluded from totals. |

### Why the container failures match
- API-01 records the container marker, NA-4, NodeNetworkService and network-admission.ts:111. Inside this container the unlisted arrival from 203.0.113.9 is admitted. A paired phone can therefore query GraphQL (200 at :305), and no network refusal exists to log (:494). The test assumes a non-container network. API-02 and API-03 record different source hashes but the same test hash. The failure detail blocks, from the first FAIL line to before Test Files, matched byte for byte after removing terminal colors and trimming outer whitespace.
- API-05.log: 11/11 injected-fact checks. API-05b.log: keeping the real container and overriding only the admission fact in a private test copy restored all nine expected refusals and the missing log line. This distinguishes the host assumption from a code regression. It does not replace either unmodified result. The separate NAS-29 test stops at that line in both full runs, so it does not reach its final assertions.
- DEC-005, FU-001 records that E2E gap. CRR-001 C-3 recommends upgrading urgency; the Solution Designer owns that decision and forwarding. FU-002 concerns a stale comment only. No global setting, host flag or production behavior changed.

## Confidence and broader validation
| Category | Repository / final | Basis and limits |
|---|---|---|
| Requirements and acceptance | 100% | Exact named suite set, both host runs and direct structural and emitted checks. |
| Changed boundary | 100% | Local declarations and compiled output compared against base; actual consumers exercised. |
| Integration realism | 100% | Real Studio composition, MCP integration and memory/project APIs. Address injection exercises admission, not external network routing; no network topology change. |
| Environment, identity and fixture fidelity | 95% | Clean independent test databases, same container marker for both runs. Non-container admission emulated only; a native desktop run could confirm the entire contract there. |
| Failure, edges, lifecycle and recovery | 95% | Both failures explained by direct comparison and isolated control. Full NAS-29 tail not reached on this host. |
| Browser / desktop | N/A | No UI, browser, shell, provider or integration contract changed. |
| Durable regressions | 95% | Existing tests remain valid for retained paths, no removed-name consumers. FU-001 remains a portability gap. |

Mean 585/6 = **97.5%**. Broader validation **Not Required**: this change removes unreachable code and narrows exports, not request policy. Actual repository boundaries and the explicit container alternative suffice. A UI run cannot improve proof of module visibility or changes in emitted code. No new build inputs (DEC-004); no legacy, fallback or persisted-data change. No tests added, updated or removed. Additional test review: Not Required — direct low-risk route after standing reviews.

## Cleanup and result
Test-owned servers exited. Private mounts expired; node-access-model unchanged on disk. Removed run-owned databases, temporary test copy, home directories, offline caches, base archive, raw output and clean clone after retaining sanitized evidence. No user node, user data or external services. No dist staged.

**Pass in scope**, with the two E10 failures explicitly accounted for under AC-003 and NAS-80 outside scope. No integrated commit tested. Delivery next; check the current fetched target and integrated graph. The shared mount's symlink metadata warrants attention on that run.
