# API/E2E execution · autobyteus-142 · node-access-e2e-container-host
2026-12-20 · API-REV-001 · Small / Low · codex/node-access-e2e-container-host. See api-e2e-coverage-investigation.md and api-e2e-test-progress.md. Evidence in evidence/ beside report. S = autobyteus-server-ts.
I = ad7424c1e2, Linux arm64, Node 22.23.5 pnpm 10.28.2, Docker marker present. Fresh HOME, TMPDIR and private test database mount per suite, env -i, offline tools and private loopback. Harness in API-01.log. Reuse IMP commands in implementation-handoff.md at da42e9e3a6. No merge.
## Cases
| ID | Trace | Steps | Result | Evidence / notes |
|---|---|---|---|---|
| API-01 | AC-001/003–005 | I, compare 1b4121f8d3, da42e9e3a6 and review, reuse IMP-03–09 | Pass in scope | API-01.log: matched Round 31 pre-fix inputs; two failures before setup fix. IMP-03 preservation, IMP-04 17/17 units, IMP-06–09 typechecks, catalog, license, hygiene, secrets and web guards passed. |
| API-01 architecture | Project | IMP-05, 05b, 05c | Fail, out of scope | 84 passes; NAS-80 missing voice-input scenario name identical on base (827 B). AFB-001–005 synchronous scan 17992 ms and focused 7667 ms vs 5 s; base 1733 ms. No governed input changed; diagnostic preload pass does not replace failures. FU-001/002, CRR-001. |
| API-02 | AC-001 | I, clean model suite per header | Pass 23/23 | API-02.log: container marker present. NAS-07/NAS-11 network refusal and NAS-29 line plus redaction assertions now pass. |
| API-03 | AC-001 | I, same model file; child inherits synthetic user, locale, time zone, CI and test marker from test parent only | Pass 23/23 | API-03.log includes allowlisted inherited settings. Both formerly failing cases pass; no live shell settings used. |
| API-04 | AC-002 | I, scratch-only one-line mutation, same model file and clean settings | Pass (expected exit 1) | API-04.log: only NAS-07/NAS-11 (200 vs 403) and NAS-29 (refusal line absent) failed. Other 21 pass. EXIT trap restored scratch bytes; SHA256 matches original and worktree, git diff empty. |
| API-05a | AC-003 | I, pnpm -C S test:integration:prepare; directly read unmocked built helper | Pass | API-05a.log: prerequisites and smoke passed, runsInContainer() true. |
| API-05 | AC-003 | I, unmocked Studio HTTP contract in separate process | Pass 4/4 | API-05.log: real host marker, not-admitted network with owner gets 200 in container. GraphQL, preflight and MCP CORS covered. |
| API-06 | Project | I, pnpm check:module-cycles --ticket, target and base origin/personal 1b4121f8d3 | Pass | API-06.log: 76/220/254 unchanged; zero new or removed pairs, no finding. |

## Acceptance-Criteria Proof
All critical. Evidence files under evidence/. No waiver, deferral or user-only criterion.

| Criterion | Status | Cases and evidence |
|---|---|---|
| AC-001 · UC-001 REQ-001/002 | Proven | API-01.log and IMP-03-preservation.log: removing only the mock, four comment lines and blank restores the previous test byte for byte; 23 cases, 94 expectations unchanged. API-02.log and API-03.log: both 23/23, same model and admission files. Controlled inheritance includes test-owned locale, time zone and CI markers; not the live application environment. |
| AC-002 · UC-001 REQ-002 | Proven | API-04.log: temporary unconditional admission at line 111, only inside the private scratch mount. The combined NAS-07/NAS-11 case failed at :311 (GraphQL returned 200 instead of 403 NODE_NETWORK_REFUSED); NAS-29 failed at :500 (missing refusal log). Exactly 21 passed. Final three hashes, cmp and empty git diff confirm restoration. API-05 subsequently exercised the original file. |
| AC-003 · UC-003 REQ-003 | Proven | IMP-04-units.excerpt.log: 11 network-admission tests including NA-4, six private-network-resolver tests. API-05a.log preparation and actual container helper; API-05.log unmocked studio-server-http-contract.integration 4/4 including container branch. 21/21 total. |
| AC-004 · UC-004 REQ-004 | Proven | API-01.log diff and investigation-notes.md E3/E9: NA-4 and effects on network facts, loopback hint, access-code address, private-network role and extensions named. IMP-03-preservation.log: 151 identical emitted JavaScript bytes. IMP-06/07-typecheck.excerpt.log: 0 production errors; server tests 845 in 274 files, web 85 in 35, at baseline. |
| AC-005 · UC-002 REQ-001 | Satisfied by approved E8 alternative | Only the container host is available. The real helper reads whether /.dockerenv exists. A computer without that marker already returns false; the pinned value is the same. The same in-process suite and readers therefore get the computer's own fact. No physical computer run claimed. See investigation-notes.md E8, API-01.log and IMP-03-preservation.log. |

## Confidence and broader validation
| Category | Repository / final | Evidence and limits |
|---|---|---|
| Requirements and acceptance proof | 100% | All five including AC-005's explicit recorded-reason alternative. |
| Changed boundary | 100% | Real Vitest setup and in-process Studio server, clean and inherited, on the host that exhibited the failure. |
| Integration realism | 100% | Only the suite's container fact is pinned. Real policy, HTTP and WS handlers; network addresses injected by the existing suite. Separate unmocked HTTP contract proves the other branch. |
| Environment, identity and fixtures | 95% | Fresh databases, test launch and peer credentials, controlled inherited settings. Native host VPN conditions not reproduced; an actual computer run would add environment coverage. |
| Failure, lifecycle and recovery | 100% | Original failures verified, negative control isolates both refusal checks, restoration verified before unmocked integration. |
| User surface / browser / desktop | N/A | No user-facing application behavior changed. |
| Durable regressions | 100% | Model assertions unchanged and demonstrated sensitive to regression; separate durable tests still cover NA-4. |

Mean 595/6 = **99.17%**. Broader validation **Not Required**: this is a test setup and documentation change. The real container suite, isolated negative control and unmocked contract directly exercise the boundary; additional UI or hosted-provider runs cannot improve proof of suite isolation. No new build input, compatibility path, persistence or migration change.

## Durable coverage, cleanup and result
Updated autobyteus-server-ts/tests/e2e/node-access/node-access-model.e2e.test.ts only (IR-001, reviewed CRR-001). No additional durable edits, test removals or rule changes. Additional test review: Not Required — direct low-risk route after standing reviews.
The tests shut down their own nodes. Private mounts expired and no scratch processes remained. Confirmed restored module bytes once more before removing owned homes, databases, negative-control copy, caches and raw output. No user data, live app settings or external nodes. Five untracked dist trees left unstaged.
**Pass** in scope. Architecture checks remain red outside scope (NAS-80 and FU-001/002). No integrated commit tested. Delivery next.
