# API/E2E execution · autobyteus-132 / Task 98 Round 26
2026-12-20 · API-REV-001 (api-e2e-revision-record.md), initial validation after CRR-001. Small / Low reviewed per DEC-005. No merge. See api-e2e-coverage-investigation.md and api-e2e-test-progress.md. Evidence: /home/autobyteus/workspace/.codex/worktrees/agent-tool-producer-reader/tickets/in-progress/agent-tool-producer-reader/evidence.
I: review tip 5495b4109e, Linux arm64, Node 22.23.5, pnpm 10.28.2 (web 10.28.1), env -i scratch HOME/TMPDIR, offline Corepack, private loopback. S = autobyteus-server-ts. Reuse implementation-handoff.md commands by ID at identical product 4023b9a12c vs d82f742a4e.

## Cases
| ID | Criteria | Steps / environment | Result | Evidence and observations |
|---|---|---|---|---|
| API-01 | AC-001–004 | I, compare commits and prepared files; reuse IMP-01–11. | Pass | API-01-checks.log no non-ticket delta, build sizes match IMP-07, IMP-02a–d prerequisites present. IMP-03 94/94 (E13 rows 3–12), IMP-04 29/29 related. IMP-08/10 transitive reach, web boundary and conversation order 85/85 under suite expected-failure semantics. IMP-06a–c catalog, licensing, hygiene and IMP-11 secrets through cba431c0d6 clear. |
| API-02 | AC-003 | I, exact three-file Vitest command in S. Fastify MCP injection, packaged worker, hosted GraphQL and loopback REST/WS. | Pass | API-02-mcp.log 5/5, 13.80s, exit 0. MCP route isolation through lane drain, two Team bindings, revoked session 404, hosted early projection and refusal of unexpected producers. E13 matched by path with IMP-03: 99 passes in 13 files. |
| API-03 | AC-002/003 | I, compiled open gateway with real availability registry, service, ownership service, lifecycle, catalog and validator; in-memory binding/lookup, ready startup and recording worker. | Pass | API-03-admission.log: initial harness exit 1 compared nested Error to a plain object despite matching fields. Corrected probe checks class and individual fields, exit 0. Both inactive states blocked before binding lookup, reactivation dispatched exact caller once, termination released ownership and blocked dispatch. |
| API-04 | AC-001/003 | I, ticket graph and two web localization gates. | Pass | API-04-gates.log: target/base origin/personal d82f742a4e, candidate 5495b4109e; no finding. Guard and audit exit 0, zero unresolved findings; Node module-type performance warning only. |

## Acceptance-Criteria Proof
All four critical; log names relative to evidence/ in this ticket.

| Criterion | Cases | What to verify | Status |
|---|---|---|---|
| AC-001 | API-01/04 | IMP-07-proof.log: gateway loses both orchestration imports; source and declaration grep empty. Four reverse imports remain and no new relative file edge. API-04-gates.log: application-agent-tools ↔ application-orchestration removed at depth 1, corresponding services pair removed at depths 2/3 (82/224/258 → 81/223/257). No new pairs or review findings. | Proven |
| AC-002 | API-01/03 | API-01-checks.log five-file diff. IMP-02a-prepare.log successful build with declaration emit. IMP-07-proof.log: three ESNext outputs byte-identical (525/1975/5189 bytes without comments); real build also matches base with build options (525/1975/5278). Only two excess mock lines removed. IMP-09a-types.log: combined reader, both members and private availability method equal; wrong return rejected. IMP-09b-drift.log: TS2416 at ownership :113 and TS2322 at platform :219/:221. IMP-09c-stubs.log: reinstated props rejected at :42/:89. API-03-admission.log final four PASS lines exercise both reader operations. | Proven |
| AC-003 | API-01/02/03 | IMP-05a-fresh-server.excerpt.log production 0, tests 848 diagnostics in 275 files exactly baseline. IMP-02a-prepare.log and IMP-02d-bundle.log server and package prepared. IMP-03-e13.excerpt.log 94 passes including Studio run protection through reentry and termination, gateway and ownership. API-02-mcp.log rows 1/2/13 add 5 passes, resolving SD-01's missing bundle; inventory verifies all 13 files with no overlap. API-03 independently distinguishes admission from active status. | Proven |
| AC-004 | API-01 | IMP-05a-fresh-server.excerpt.log clean --no-local clone at 4023b9a12c, outputs absent, frozen install alone then server typecheck baseline. IMP-05d/e fresh licensing and hygiene clear. Same clone IMP-05b-fresh-build.log full server build and sanitized bootstrap pass, IMP-05c-fresh-web.log web production 0, test diagnostics 85/35 baseline, gate exit 0. | Proven |

## Scope and build
- Rule 12 / DEC-004: new workspace type import reads SDK contract dist through existing shared preparation. Fresh evidence above is independent of the worktree install (cache miss resolved before preparation). Existing devkit bin and Nuxt autoimport warnings did not block the gates. Desktop packaging, Docker image and build-only release run: **not run, not required**. No pipeline, SDK package, operation, icon or build-script changes. Release hold #882.
- Durable paths updated by implementation, already reviewed CRR-001: autobyteus-server-ts/tests/unit/application-agent-tools/application-agent-tool-gateway.test.ts (API-01), autobyteus-server-ts/tests/integration/agent-tools/mcp/application-agent-tools-mcp-routes.integration.test.ts (API-02). Removed only unused hasLiveRunOwnership stubs per DEC-003; no assertion removed. No additional durable edits. No legacy path, stored-data transition, migration or UI change.

## Confidence
| Category | Repository | Final | Evidence, limits and possible gain |
|---|---|---|---|
| Requirements and acceptance | 100% | 100% | API-01–04 all four criteria directly demonstrated. |
| Changed boundary | 100% | 100% | API-01/03 equal emit and assignment controls, actual gateway and services. No material uncertainty. |
| Integration realism | 95% | 95% | API-02 uses MCP injection, real package/worker and hosted sockets with test-owned runtime dependencies. A live model would add nondeterministic caller behavior, not stronger type proof. |
| Environment, identity and fixture fidelity | 95% | 95% | API-01 clean Linux ARM64 build; API-02/03 exact synthetic application, Team and run identities. Other hosts untested, no OS-specific change. |
| Refusal, lifecycle and recovery | 100% | 100% | API-01–03 stale route, session drain/revocation, quarantine, reentry, active recovery and termination covered. |
| User surface / browser / shell | N/A | N/A | No client or shell changes. Hosted API projection verified by API-02. |
| Durable regression coverage | 95% | 95% | Existing gateway, ownership and MCP tests cover the two operations. The combined open-lane transition sequence is scratch-only; consider retaining it if admission behavior changes. |

Repository and final **97.50%** (585/6; mean of applicable scores, minimum 95%). **Broader validation: Not Required** (none). Compiler controls, services and actual package dispatch directly cover this type-only change; no browser, desktop or external provider risk requiring another surface.

## Cleanup and result
No remaining scratch process or test roots. Removed owned /tmp/api132-tFACw7ZR including HOME, TMPDIR, caches and temporary probe; retained diagnostics and corrected assertions in evidence. No user nodes, data or credentials used. Brief Studio and four application dist directories remain untracked and unstaged.
**Pass**: 99 E13 + 29 related + 85 conversation-order cases (213 across 20 files, including suite expected-failure semantics); supplemental probe passed after harness correction. No plan deviations, unresolved cases, follow-ups, evidence requests, exceptions or user-only checks. Small / Low; further proportional test review: Not Required — direct low-risk route after standing reviews. Next /delivery_engineer for E17 docs decision, integration and finalization; no release.
