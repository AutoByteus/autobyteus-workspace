# Coverage investigation · autobyteus-115, Task 98 Round 19
2026-12-15 · SR-001/002 E1–11, ARCH-REV-001, IR-001, CRR-001. Small / Low; both reviews passed per DEC-004. Review tip cf28ec4666 vs 074271268c. git diff --name-only 8dfe42e453 HEAD -- ':!tickets' empty: reuse implementation results with headers and observed totals. No merge. No supplemental UI requirements.

## Changed boundary
S = autobyteus-server-ts. UC-001 changes the type edge in src/run-history/services/workspace-run-history-service.ts only. Local ClosedDelegationCheck consumes canonical RemoteStartedRunRef. UC-002/003 pass through: group and folder reads filter peer-closed agent and team runs, reopened runs return, studio supplies the loaded record and standalone the no-closure implementation. No change to application storage, record format, setup, public contract, UI, gates, compatibility or release inputs. No new import of another workspace package; no fresh-start build trigger.

## Project discovery
Root AGENTS.md and TESTING.md (server E2E, clean environment, case selection, cheap gates, fresh start), S/AGENTS.md and TEST-CATALOG.md. No closer testing guide. Root and S/package.json, S/vitest.config.ts (forks serialized, setup isolation, Prisma reset and test launch credentials), S/tests/setup/prisma-env.ts. Build from IMP-02 test:integration:prepare. Run pnpm -C autobyteus-server-ts exec vitest run <paths> --no-watch with one worker in env -i, scratch HOME/TMPDIR, offline Corepack shim and both pinned versions, private network (loopback remained down, no listener required). Suites use in-process GraphQL, test data, no external accounts or user node. Temporary Node diagnostic uses built service and ClosedDelegations.inAppDataDir in isolated scratch storage. Remove only owned scratch files. No live gate.

## Cases and durable decisions
| Case | Use cases and criteria | Evidence choice |
|---|---|---|
| API-01 | UC-001/003 REQ-001/002 AC-001/003 | Reused IMP-08/08b; scope, import removal, both emits and build. Inspect canonical signature and untouched hosts |
| API-02 | UC-002/003 REQ-002/003 AC-002/004 | Reused IMP-02–04. Seven unit files plus one integration per IMP-03 and architecture suite Still Valid: DN-6 closure/reopen, real record, peer agents and teams, readiness, both GraphQL unit paths, application visibility, assembly rules |
| API-03 | UC-002/003 REQ-002/003 AC-004 | Existing E2E: standalone-error-termination-lifecycle, archive-run-history-graphql, workspace-run-history-graphql Still Valid for error retry, archive, grouped and scoped contracts. SD-02 equivalent code per IMP-08, but aggregate 81/11 lacks case-level evidence. Run these three with verbose output; do not repeat other eight |
| API-04 | UC-002/003 REQ-002 AC-002/003 | Temporary diagnostic only: cross real closed record and built history service for both kinds, list and scoped reads, reload and reopen. DN-6 unit supplies in-memory has; E2E uses no closures or substitutes the service. No transport assertion |
| API-05 | All REQ-003 AC-004 | Reused IMP-05/06/07a–c baseline types, catalog, licensing, artifact hygiene |
| API-06 | UC-001 REQ-001/003 AC-001 | Review-tip ticket cycle check and three web guards |

DEC-003: no durable additions, edits or removals. All 11 paths enumerated in IMP-08 remain valid. No stale tests, unresolved ambiguity or reason to expand to a whole suite, live peer network or client. No emitted runtime or persistence transition.
