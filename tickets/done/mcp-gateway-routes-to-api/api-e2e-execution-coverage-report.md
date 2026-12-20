# API/E2E execution · autobyteus-139 · Task 98 Round 29
API-REV-001 · 2026-12-20 · Small / Low · codex/mcp-gateway-routes-to-api. See api-e2e-coverage-investigation.md for scope and api-e2e-test-progress.md for progress. Evidence in evidence/ beside this report.
I = review 4440917655, Linux arm64 Node 22.23.5 pnpm 10.28.2 (web 10.28.1), env -i private loopback and scratch as API-01. S = autobyteus-server-ts. No base refresh. Reuse IMP commands from implementation-handoff.md at 2e85f5cc27; no subsequent product or test changes.
## Cases
| ID | Trace | Steps | Result | Evidence / notes |
|---|---|---|---|---|
| API-01 | AC-001–003 | I, compare branch paths, build and evidence to merge base fc9a8c2d01 | Pass | API-01.log, IMP-04–08,10–12. R093/R081, docs and built composition point to new files. 35 E9 + 18 related checks passed. Both typechecks at baseline and catalog, licensing, artifact and secret checks passed. |
| API-01 architecture | Path check | IMP-09 architecture, IMP-09b base comparison | Fail, out of scope | 85 passed, 1 failed. NAS-80 voice-input scenario in the model lacks a matching test name, identical before the rename (unchanged scan inputs f98d4dc4cd to fc9a8c2d01). CRR-001; autobyteus-827 B. |
| API-02 | AC-003 | I, Vitest E9 token and built-server redirect/transport E2Es, local MCP servers | Pass 6/6 | API-02.log: 4 NAS-25 cases (owner/missing/wrong refused, SDK listing, output clean), 2 built cases (307 refused, 308 allowed, tool call, unsupported import and loaded entries). Only missing token uses Fastify injection; real HTTP for SDK and owner. |
| API-03 | AC-003 | I, Vitest request-origin-and-phone-routes, 416 AC-001 and AC-005 | Pass 2/2 selected | API-03.log: actual studio hooks on injected gateway requests refuse unlisted hosts and origins, with related WS checks. Nine unrelated cases filtered, not counted. |
| API-04 | AC-002/003 | I, scratch-only NAS-25 addition with -t API139, real HTTP | Pass 1/1 | API-04.log (case text and observations): preflight 204 with allowed methods/headers; SSE 200, incompatible Accept 406, DELETE/PUT 405 with Allow, invalid version 400/-32600, text 415, malformed JSON 400/-32700, then tools/list 200. Four API-02 cases deliberately filtered. |
| API-05 | AC-001, project | I, ticket cycle check vs origin/personal 7d95038b99 (base fc9a8c2d01) and three web checks | Pass | API-05.log. Only api ↔ mcp-gateway gone; two expected review entries below. Both guards passed, literal audit zero unresolved (Node module-type warning only). |

## Acceptance-Criteria Proof
All three critical; no unproven, user-only, waived or deferred items. Evidence paths relative to evidence/.
| Criterion | Status | Cases and what to inspect |
|---|---|---|
| AC-001 · UC-001 REQ-001/003 | Proven | API-01.log and IMP-06-scope.log: both git log --follow renames, old sources and compiled files absent, both reverse searches empty. S/docs/modules/mcp_gateway.md:32 points to new registration. API-05.log ticket mode: 79→78 / 221 / 255, removed only api ↔ mcp-gateway, no new pairs. |
| AC-002 · UC-002 REQ-002 | Proven | API-01: IMP-05-emitted-js.log vs SD-02-revised-measure.log: transpileModule ESNext, comments removed. Routes change only imports; HTTP helpers import readSingleHeader, both original functions move to access with extractor private. Decision type's export erases. Studio changes one specifier. IMP-04-build.log and API-01.log confirm real declaration emit, local type, built paths and registration. API-04 supplements the diff with nine real requests. |
| AC-003 · UC-002 REQ-002/003 | Proven | API-01: IMP-10/11-typecheck.excerpt.log production 0, server tests 848/275 and web 85/35 at baseline. IMP-07-focused.excerpt.log six files 35/35 including stdio, SDK, Host priority and startup. IMP-08-focused.excerpt.log 18/18 related incl configured preflight and listener. API-02.log all 6 required E2Es, including tools/call on /mcp-new, zero other-origin requests, 30,938 output characters without dummy or canary. API-03/04.log supplemental refusals, headers and recovery. |

**Cycle review:** API-05 shows exactly two membership changes at d2 (242→243) and d3 (275→276). Both add the same folder api/mcp. Three security imports remain internal to api; four gateway imports follow the existing token REST direction. One Studio import still registers this endpoint from compositions. These are the moved HTTP layer's dependencies, not new reverse links. Both accepted.

## Confidence and broader validation
| Category | Repository / final | Basis and remaining uncertainty |
|---|---|---|
| Requirement and acceptance proof | 100% | All critical criteria exercised; actual graph and emitted diffs. |
| Changed boundary | 100% | Route registration on source and built Studio servers, through SDK and raw HTTP. |
| Cross-boundary integration | 100% | Actual SDK, Fastify, HTTP and stdio. Controlled loopback MCP services return real redirects and record contact, not mocked dispatch. Live vendor behavior is not a changed contract. |
| Environment, identity and fixture fidelity | 95% | Branch build, scratch DB, generated owner and gateway tokens. Injected remote addresses and local origins do not reproduce external networks. Extra network topologies would test unchanged admission infrastructure. |
| Failure, lifecycle and recovery | 100% | Credential, Host, Origin and content refusals; valid call after bad input; startup from mixed entries, listener shutdown. |
| Browser / desktop | N/A | No UI, shell or panel change. Origin checks are at the server boundary. |
| Durable regression coverage | 95% | Strong existing direct tests. Exact GET SSE and method error header matrix is supplemental only; making it permanent could improve protection for future behavior edits, not needed to prove an import move. |

Mean 590/6 = **98.33%**. Broader validation **Not Required**: API-02 through API-04 already run the actual changed HTTP path and both kinds of Studio server. Browser, external providers and deployment cannot better establish module ownership or unchanged emission. No shared harness, build-input, credential policy, persistence or compatibility change; no fallback or old alias. DEC-004: no fresh-start trigger.

## Durable coverage, cleanup and result
- Only updated tests: autobyteus-server-ts/tests/integration/mcp-gateway/mcp-gateway-routes.integration.test.ts and autobyteus-server-ts/tests/unit/remote-access/remote-access-host-gate.test.ts (import-only, IR-002, CRR-001). No API/E2E durable edits. Additional test review: Not Required — direct low-risk route after standing reviews.
- Tests closed their own servers and clients. Private network and test DB mounts expired. No scratch processes remained; removed owned scratch, caches, data, probe and raw output after retaining excerpts. S tracked diff clean. No user node, user data or external services. Five dist folders not staged.
- **Pass**, no missing evidence. NAS-80 remains red outside scope; FU-001/002 non-urgent, not failures. Next: Delivery. No merge tested here. At origin/personal 7d95038b99 there is no direct seven-path overlap, but incoming agent-tools/mcp host/session changes intersect IMP-08 studio-agent-tools-listener.integration. Reassess that integration on refreshed build plus integrated gates against the fetched target.
