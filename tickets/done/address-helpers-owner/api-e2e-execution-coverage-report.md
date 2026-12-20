# API/E2E execution · autobyteus-136 / Task 98 Round 28
2026-12-20 · API-REV-001 (api-e2e-revision-record.md), initial validation after CRR-001. Small / Low reviewed per DEC-007. No merge. See api-e2e-coverage-investigation.md and api-e2e-test-progress.md. Evidence: /home/autobyteus/workspace/.codex/worktrees/address-helpers-owner/tickets/in-progress/address-helpers-owner/evidence.
I: review tip a865ced539, Linux arm64, Node 22.23.5, pnpm 10.28.2 (web 10.28.1), env -i scratch HOME/TMPDIR, offline Corepack, private loopback. S = autobyteus-server-ts. Reuse implementation-handoff.md commands by ID at base 160544bea6, move e6e2ca9a7a and final product 3198f11ab7.
## Cases
| ID | Criteria | Steps / environment | Result | Evidence and observations |
|---|---|---|---|---|
| API-01 | AC-001–003 | I, compare commits and artifacts; reuse IR-001. | Pass in scope | API-01-checks.log no non-ticket delta. IMP-03e/05e E9 156 plus listen-address 6 at each stage. IMP-07a–c catalog, licensing and hygiene clear. IMP-08/09a/b conversation-order reach, build, web boundary and 85 tests on final. IMP-10 secret gate clear. |
| API-01 (additional architecture) | Outside E9 | Tracked-imports default 5 s; no new run or timeout changes. | Fail, out of scope FU-003 | IMP-05e combined run exit 1: 163 passed including negative control, one timeout at 6032 ms. IMP-05g default isolated 8677 ms also failed. IMP-05f zero unresolved, IMP-05h diagnostic only at extended limit passed. CRR-001 confirms recurrence documented on ancestor deacacf948. No fresh base result claimed. |
| API-02 | AC-003 | I, Vitest E9 remaining 3 ungated E2E suites, one worker. | Pass | API-02-e9.log: 16/16, 14.10s exit 0. Memory hub/source via GraphQL and loopback REST, phone settings, HTTPS and LAN pairing policy, desktop stream auth and closure. Inventory matches both IMP-03e and IMP-05e non-E2E counts. |
| API-03 | AC-002/003 | I, Fastify injection on built remote-access REST routes and compiled hub helpers, scratch phone settings enabled. | Pass | API-03-rest.log: blank, unsupported scheme and malformed inputs yield 400 REMOTE_ACCESS_PAIRING_URL_INVALID with exact messages. 201 phone payload and three hub URLs preserve /team and strip reserved surface path. Session discard 204. No network listener or authentication claim in this probe. |
| API-04 | AC-003 | I, Vitest pairing-requests-real-servers, three built child servers with isolated app data. | Pass | API-04-peer.log 5/5, 13.03s exit 0. Pair by plain address, accept, reject, cancel, key conflict, grant and directory outcomes through GraphQL and HTTP. |
| API-05 | AC-001/003 | I, compare imports, ticket graph and two web localization gates. | Pass | API-05-gates.log: target/base origin/personal 160544bea6, candidate a865ced539. Three reviewed groups dispositioned below. Guard and audit exit 0, zero unresolved findings; Node module-type performance warning only. |

## Acceptance-Criteria Proof
All three critical; paths relative to evidence/ in this ticket.

| Criterion | Cases | What to verify | Status |
|---|---|---|---|
| AC-001 | API-01/05 | API-01-checks.log git log --follow: both helpers R100, unit tests R093 with only import updates; old source and test paths absent. API-05-gates.log: no reverse import; remote-access ↔ server-addressing removed at d1 and remote-access/services ↔ server-addressing at d2/d3. 80/222/256 → 79/221/255, zero new pairs. Dispositions below. | Proven |
| AC-002 | API-01/03 | IMP-04a-proof.log: e6e2ca9a7a ESNext unchanged helper bytes (1430, 1437), 12 specifiers in 10 source callers per design step 2 (not 13 as in summary), two test imports, docs/features/remote_access.md:24. IMP-04c-proof.log and IMP-04e-shapes.log: 3198f11ab7 exactly E16: 8 runtime export modifiers, 9 erased types, unused resolver reset removed; one redundant import and catch operands removed. Classifier, network service and peer directory emit unchanged. IMP-03b/05b declaration emit exit 0. IMP-04d-urls.log same messages, status, runtime name and non-Error propagation on all three revisions. API-03-rest.log confirms final HTTP translation. | Proven |
| AC-003 | API-01–04 | IMP-03c/05c server production 0, tests 848 diagnostics in 275 files at both stages; IMP-03d/05d byte-identical to base. IMP-06 web 0 and 85/35 baseline. IMP-03e/05e per-file counts 156/156 across 14 E9 files at both stages. API-02-e9.log adds 16/16 final E2E and checks exact E9 union: 172 passes across 17 files, no skip. API-03 and API-04-peer.log add direct failure and peer lifecycle evidence. | Proven |

### Cycle review dispositions
IMP-03a/05a and API-05-gates.log: only the expected three groups flagged. Compared git grep on 160544bea6 and a865ced539. For each of memory-hub-config.ts, peer-pairing.ts and peer-directory.ts the normalizeNodeBaseUrl import replaces its folder's only dependency on remote-access. The new owner imports none of them.
- d1: memory-sync → server-addressing replaces the old dependency; 77 members unchanged.
- d2: memory-sync/hub and remote-collaboration/{pairing,settings} → server-addressing are the three replacements; 242 members unchanged.
- d3: same three replaced edges, 275 members unchanged. No new member or additional finding.

## Scope and build
- Durable updates by implementation (API-01), reviewed CRR-001: autobyteus-server-ts/tests/unit/remote-access/ip-address-ranges.test.ts and autobyteus-server-ts/tests/unit/remote-access/url-normalization.test.ts moved to autobyteus-server-ts/tests/unit/server-addressing/ under the same filenames. Only imports changed; no test removed or added. IMP-04a and API-01 show the moves. No further durable edits.
- DEC-004: relative imports only, no fresh-start trigger; no alias, legacy path, stored-data transition, migration, client or schema changes. IMP-08/09a/b include final server build before conversation-order; no separate move-stage invariant claim. No whole suites or release actions.

## Confidence
| Category | Repository | Final | Evidence, limits and possible gain |
|---|---|---|---|
| Requirements and acceptance | 100% | 100% | API-01–05 all three criteria directly met. |
| Changed boundary | 100% | 100% | API-01 exact two-stage deltas plus API-02/03/04 actual URL consumers. |
| Integration realism | 95% | 95% | Real phone routes, memory transfer and three built peer servers. Desktop RFB simulated; a physical device would test an unchanged client. |
| Environment, identity and fixture fidelity | 95% | 95% | Linux ARM64, isolated DB/data roots and loopback addresses. Range classification uses fixtures, not a physical LAN/VPN. No infrastructure changes. |
| Failure, lifecycle and recovery | 100% | 100% | API-01–04 normalizer exceptions, LAN policy, acceptance, revocation, rejection and cancellation exercised. |
| User surface / browser / shell | N/A | N/A | No rendering or shell changes. HTTP, GraphQL and WS directly cover the server behavior. |
| Durable regression coverage | 95% | 95% | E9 addresses real callers. Exact invalid input to REST message check supplementary only; consider retaining if error behavior changes. |

Repository and final **97.50%** (585/6; mean of applicable scores, minimum 95%). **Broader validation: Not Required** (none). The repository tests and compiled route probe reach the material decisions directly. A live provider or external network would not strengthen this relocation proof.

## Cleanup and result
No remaining scratch process. Removed owned /tmp/api136-bX82h0rb including HOME, TMPDIR, caches, symlinks, probe, raw logs and Round 27 FU-004 phone fixture residue (API-02 log); verified absent. No user nodes, data or credentials used. Two SDK dist directories remain unstaged.
**Pass in scope**: 268 final cases (172 E9 + 6 listen-address + 85 conversation-order per suite semantics + 5 peer E2E); scratch REST probe separate. Additional tracked-imports control passed, default scan timed out as recorded in API-01 (FU-003, not counted as green, no timeout changes). CRR-001 reports urgent notification sent; follow-ups.md still says Pending, for coordinator reconciliation. FU-001/002 nonurgent, outside scope. No unresolved criterion, deviation, evidence request or user-only check. Small / Low; further proportional test review: Not Required — direct low-risk route after standing reviews. Next /delivery_engineer for docs, integration and finalization; no release.
