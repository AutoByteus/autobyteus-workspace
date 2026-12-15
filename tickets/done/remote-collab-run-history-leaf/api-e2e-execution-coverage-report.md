# Execution coverage · autobyteus-115 / Task 98 Round 19
Small / Low · 2026-12-15 · cf28ec4666 vs 074271268c. Reuse 8dfe42e453 checks unchanged through review. Evidence references are file prefixes within evidence/. S = autobyteus-server-ts, commands from worktree root unless noted. Linux aarch64 Node 22.23.5. I = env -i scratch HOME/TMPDIR, loopback only, offline Corepack per implementation-handoff.md. V = pnpm -C autobyteus-server-ts exec vitest run PATHS --no-watch --reporter=verbose; exact paths in logs.
## Cases
| ID | Coverage | Steps and environment | Result | Evidence / observations |
|---|---|---|---|---|
| API-01 | AC-001/003 | Reused IMP-08/08b; rechecked grep -rn remote-collaboration src/run-history and build hash in S | Pass | IMP-08-scope: no match, only service changed. Canonical run type at :7; local check at :62 matches supplier :63. 6913 bytes ESM without comments both sides, 7527 with comments matches build fb779345…; IMP-08b 7542 CJS both sides. |
| API-02 | AC-002/004 | Reused I, pnpm -C autobyteus-server-ts test:integration:prepare then V per IMP-03 and IMP-04 headers | Pass | IMP-02 prerequisites present. IMP-03 DN-6 agent and team exclusion, scoped read and reopen; 67/67 across eight files. IMP-04 additional 26/26 architecture. |
| API-03 | AC-004 | Offline, V --maxWorkers=1 on three E2E paths in API-03-e2e.log | Pass | 14/14: 2 standalone Error runtime termination/retry, 6 archive and 6 workspace GraphQL cases. 67 + 14 = 81 across all 11, matching SD-02. Real in-process schema; workspace file substitutes service, other two use no peer closures. |
| API-04 | AC-002/003 | S, isolated node --input-type=module with API-04-record.log script | Pass | TRACE closed and reload both list only publisher_r2 and studio_team_c. Same-peer reopen restores publisher_r1 then studio_team_b, including after reload. Scoped equals grouped. Standalone lists all. Real supplier and service with synthetic rows and no parent, not a live peer session. |
| API-05 | AC-004 | Reused I, server/web pnpm typecheck, pnpm check:test-catalog and Python licensing/artifact checks | Pass | IMP-05/06 zero production errors; 848/275 and 85/35 test errors/files match baselines. IMP-07a–c 3637 test files cataloged, licensing and hygiene pass. |
| API-06 | AC-001 | pnpm check:module-cycles --ticket; web boundary, localization and literal guards sequential, exact commands API-06.log | Pass | Target origin/personal = base 074271268c; candidate cf28ec4666. Depth 1 89→88, depths 2/3 unchanged 224/258, no new pairs or graph warnings. Web checks exit 0; audit Node module-type performance warning only. |

## Acceptance-Criteria Proof
| Criterion | Critical | Cases | Result |
|---|---|---|---|
| AC-001 | Yes | API-01/06 | Proven. IMP-08-scope grep exit 1. API-06.log “gone autobyteus-server-ts/src depth 1: remote-collaboration <-> run-history”; 88/224/258, 0 new. |
| AC-002 | Yes | API-01/02/04 | Proven. IMP-08 confirms tests unchanged, IMP-03 has the passing autobyteus-591 DN-6 case. API-04-record.log verifies both closures and separate reopens on both read paths with the actual record. |
| AC-003 | Yes | API-01/04 | Proven. IMP-08 only workspace-run-history-service.ts outside records, no host changes. Comment-free ESM hashes identical (6d2c2f51…), IMP-08b confirms other compiler modes. API-04 uses the matched real build. |
| AC-004 | Yes | API-02/03/05 | Proven. IMP-05 0 production errors, tests 848/275 unchanged; IMP-08 enumerates 11 targets. IMP-03 and API-03-e2e.log cover disjoint 8+3 files, all 81 pass. No double-counting SD-02 or architecture. |

## Validation confidence
| Category | Repository | Final | Support and residual risk |
|---|---|---|---|
| Requirements and criteria | 100% | 100% | Four direct proofs incl. case-level results across all 11 files. |
| Changed boundary | 100% | 100% | Structural method, compiled equivalence, types and actual folder graph verified. |
| Integration realism | 95% | 95% | Real supplier plus real consumer in API-04, actual GraphQL documents executed in API-03. Row providers emulated; no joined live peers. |
| Environment and fixtures | 95% | 95% | Real Linux filesystem, scratch persistence and test database. Does not sample native desktop hosts. |
| Failure, lifecycle and recovery | 100% | 100% | API-02/03/04 exercise error retry, record load, closure, staged reopening and reload for both kinds. |
| Browser / desktop UI | N/A | N/A | No client or shell changes. |
| Durable coverage | 95% | 95% | Existing DN-6 case tests both kinds; supplier persistence separately covered. Cross-check with real record is temporary per DEC-003. |

**97.5%** mean of six applicable categories. Broader validation **Not Required**: peer transport and client rendering cannot further validate this erased dependency. Both real suppliers still fit and the emitted program is unchanged. No user-only or unproven criteria.

## Environment limits, scope and cleanup
API-03/04 ran under env -i in private network namespaces. The wrapper could not raise loopback (RTNETLINK operation not permitted; confirmed lo DOWN). Neither suite nor diagnostic uses a listener: GraphQL is executed in process and the record is local. No claim of HTTP or live peer transport coverage. No release input, legacy/compatibility path or persisted-data transition; closed-delegations.json format untouched. No durable changes needed, no additional review. Probe removed its temporary record and folder. Scratch wrapper, shim, caches and temporary data removed; prepared dist outputs left untouched. No new follow-ups.

**Pass — API-REV-001**, ready for integration per DEC-004. No release.
