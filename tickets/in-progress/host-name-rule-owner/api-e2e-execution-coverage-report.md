# API/E2E execution · autobyteus-133 / Task 98 Round 27
2026-12-20 · API-REV-001 (api-e2e-revision-record.md), initial validation after CRR-001. Small / Low reviewed per DEC-005. No merge. See api-e2e-coverage-investigation.md and api-e2e-test-progress.md. Evidence: /home/autobyteus/workspace/.codex/worktrees/host-name-rule-owner/tickets/in-progress/host-name-rule-owner/evidence.
I: review tip 5b34c5d57a, Linux arm64, Node 22.23.5, pnpm 10.28.2 (web 10.28.1), env -i scratch HOME/TMPDIR, offline Corepack, private loopback. S = autobyteus-server-ts. Reuse implementation-handoff.md commands by ID at base-equivalent 798d94ff33 vs 279813a777, move 1996a82c1b and final product 2eecbdee03.

## Cases
| ID | Criteria | Steps / environment | Result | Evidence and observations |
|---|---|---|---|---|
| API-01 | AC-001–003 | I, compare commits and artifacts; reuse IR-002 evidence. | Pass in scope | API-01-checks.log no non-ticket delta, IMP-07a–d prerequisites present; IMP-08 unit/tracked-imports 244/244. IMP-12a–c catalog, licensing, hygiene and IMP-15 secrets clear. |
| API-01 (additional architecture) | Outside E9 | Same node-access-boundaries command on base-equivalent and product builds. | Fail, out of scope (FU-001) | IMP-02b-base-nas.excerpt.log and IMP-09-nas.excerpt.log: 3 passed / 1 failed on each, same missing NAS-80 scenario name for phone dictation. CRR-001 confirms pre-existing, reported urgently by Solution Designer in SR-003. Not counted as passing. |
| API-02 | AC-003 | I, Vitest E9 seven outstanding files; one worker, verbose, RUN_CODEX_E2E unset per requirement. | Pass | API-02-e9.log: 34 passes in six files, 18.99s exit 0. MCP, delegation, packaged Brief Studio Team tool, phone settings and node desktop routes. Codex empty-list skipped by its own gate; excluded, not a pass. Inventory matched E9 exactly with IMP-08. |
| API-03 | AC-003 | I, Vitest real Studio HTTP/WS, GraphQL pair and agent tools listener. Private mount namespace resolves lvh.me to loopback only; no external DNS. | Pass | API-03-studio.log: 13/13, 29.03s exit 0. Allowed classes including paired phone, refused names, Origin/CORS and WS policy, refusal-log redaction and listener separation. Peer reports PEER_HOST_REFUSED by name but reaches self-pairing refusal by IP. |
| API-04 | AC-001/003 | I, ticket graph and three web checks. | Pass | API-04-gates.log: target/base origin/personal 279813a777, candidate 5b34c5d57a; no finding. Web boundary and localization guard plus literal audit exit 0, zero unresolved findings; Node module-type performance warning only. |

## Acceptance-Criteria Proof
All three critical; paths relative to evidence/ in this ticket.

| Criterion | Cases | What to verify | Status |
|---|---|---|---|
| AC-001 | API-01/04 | API-01-checks.log and IMP-05-diff-emit.log: git log --follow R100, old path absent, no back import, six references use new path, docs/features/remote_access.md:14 corrected. API-04-gates.log: api ↔ remote-access gone at depth 1, api/security ↔ remote-access/services gone at depths 2/3 (81/223/257 → 80/222/256), no new pairs or findings. | Proven |
| AC-002 | API-01 | IMP-05-diff-emit.log: 1996a82c1b unchanged 1668-byte rule, six import specifiers and docs line only. 2eecbdee03 seven erased types and two runtime export modifiers made private. Browser access 3981→3974 and pairing 6473→6466 bytes, exactly two export keywords. IMP-01-exports.log users, IMP-03-declarations-move.log and IMP-04-declarations-private.log both exit 0. IMP-04b-api-shape.log nine exports gone; six local types needed by exported signatures remain in declarations. | Proven |
| AC-003 | API-01/02/03 | IMP-10a-server.excerpt.log production 0, tests 848 diagnostics in 275 files exactly baseline; IMP-02c-base-errors.log and IMP-10b-errors.log confirm byte-identical diagnostics. IMP-11-web.excerpt.log production 0, tests 85/35 baseline. IMP-08-unit.excerpt.log six E9 files 95 passes. API-02-e9.log four integrations 19 and two E2E files 15 passes; Codex empty-list one allowed skip. E9 total 129 passes plus 1 skip across all 13 files; built Brief Studio resolves SD-01 prerequisite. API-03-studio.log adds 13 real-server cases. | Proven |

## Scope and build
- Durable update by implementation, reviewed CRR-001: autobyteus-server-ts/tests/unit/remote-access/request-host.test.ts (API-01), import only, no assertion change. No further durable edits. No compatibility alias, persisted-data transition, migration, client, contract or GraphQL operation change.
- DEC-004: no fresh-start trigger; node:net and changed relative imports only. IMP-13-reach.log: no conversation-order dependency on these files, no ordering change. No whole suites, release build or deployment.

## Confidence
| Category | Repository | Final | Evidence, limits and possible gain |
|---|---|---|---|
| Requirements and acceptance | 100% | 100% | API-01–04 directly establish all criteria including the stated gate exception. |
| Changed boundary | 100% | 100% | API-01 exact two-stage emit and import proofs; API-02/03 exercise all caller paths. |
| Integration realism | 95% | 95% | API-02/03 real HTTP, WS, GraphQL, MCP and packaged worker. Scripted delegation and fake RFB isolate external runtimes. Live clients would test other systems. |
| Environment, identity and fixture fidelity | 95% | 95% | Test-owned owner, phone and peer identities on Linux ARM64. Private loopback name mapping, not public DNS or a physical phone. Network infrastructure unchanged. |
| Failure, lifecycle and recovery | 100% | 100% | API-01–03 malformed and disallowed names, session expiry, pairing, revocation, WS closure and typed peer refusal. No unresolved access behavior. |
| User surface / browser / shell | N/A | N/A | No user interface or client change; server-origin decisions covered through HTTP and WS. |
| Durable regression coverage | 95% | 95% | E9 plus API-03 cover actual policy decisions; FU-004 merits a separate teardown check. No extra permanent assertions needed for relocation. |

Repository and final **97.50%** (585/6; mean of applicable scores, minimum 95%). **Broader validation: Not Required** (none). Server checks already span real listeners, pairing, policy and the application worker; no material gain for this change from a live provider, browser or desktop.

## Cleanup and result
No remaining scratch process. Private mounts ended with the tests. Removed owned /tmp/api133-qbmGCIfb including HOME, TMPDIR, caches, raw logs and FU-004 residue; verified absent. No user nodes, data or credentials used. Brief Studio and four application dist directories remain unstaged.
**Pass in scope**: 291 passes (244 reused + 34 E9 + 13 supplemental), one specified skip, no in-scope failures. Separate architecture run: 3 passed and 1 pre-existing failure (FU-001, urgent sent). FU-002/003 and new FU-004 are nonurgent and outside scope. No plan deviations, unresolved criterion, evidence request, exception or user-only check. Small / Low; further proportional test review: Not Required — direct low-risk route after standing reviews. Next /delivery_engineer for docs, integration and finalization; no release (#882 hold).
