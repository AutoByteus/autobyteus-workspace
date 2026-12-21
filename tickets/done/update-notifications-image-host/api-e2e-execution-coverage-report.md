# autobyteus-149 · API-REV-002 · Integrated validation
2026-12-21 · Small / Low · reviewed (standing rule). DR-001 Design Impact after API-REV-001, resumed on CRR-002. Base origin/personal 37759a4616 joined 097195b021 at 4414cd4cd7. Fixture abaf056b48, reviewed I=e058677435. See api-e2e-coverage-investigation.md integrated plan, api-e2e-test-progress.md and api-e2e-revision-record.md.
S=autobyteus-server-ts. Linux arm64 image, Node 22.23.5, pnpm 10.28.2, Vitest 4.1.12. Fresh HOME/TMPDIR, env -i, private tests/.tmp, Vite and loopback per run. API-harness.log lines 1–38 show the isolation and host, Node TCP and child recorders; log headings give exact commands. Earlier API logs refer to API-REV-001; integrated rerun evidence marked R2.
Evidence: /home/autobyteus/workspace/.codex/worktrees/update-notifications-image-host/tickets/in-progress/update-notifications-image-host/evidence/
## Cases
| ID | Trace | Check | Result and evidence |
| --- | --- | --- | --- |
| API-05 | UC-003 · AC-003 | tests/e2e/update-notifications/agent-runtime-update-notifications.e2e.test.ts | Pass. API-05-R2.log: 3/3, all 125 fetches to 127.0.0.1. |
| API-07 | UC-003 REQ-006 AC-002/005 | Supplementary run with read-only observation hooks in a private mount; inspect Prisma main DB, entry count and vault health. | Pass. API-07.log: all three API149-IN owned=true, entries=0, READY. API149-OUT shared=true, new runtime, both unavailable, real timers. 3/3, 129 loopback fetches, no residual fixture. |
| API-01 | All | Diff I against both integrated tree and base. Verify runtime read, lifecycle and evidence at identical inputs. | Pass. API-01-R2.log, IMP-14-scope.log: four files +59, post-merge +12 runtime only. DR-001 integration log and IMP-13 reproduce the earlier failure; IMP-15 now 5×3 passes. IMP-17/18/21 type evidence, IMP-19 imports and IMP-22 gates apply unchanged. |
| API-01 controls | AC-004 | Reuse IMP-16 flip on integrated fixture. | Expected failures, control met: 12 notifications, 3 runtime with vault open. Settings 7 passed but 8 registry attempts; no vault error. Helper hash restored. |
| API-02 reused | UC-004 AC-001 | Keep previous rule matrix; inputs identical per API-01-R2. | Pass. API-02.log: user, not temporary; only real desktop flag changes checks, both rules delegated. |
| API-03/04 reused | UC-001/002 AC-003 | DR-001-integration.log: separate notifications and package-settings processes at 4414cd4cd7, unaffected by runtime-only setup. | Pass: 12/12 and 7/7. Respectively 88 and 36 passed-through fetches, 25 and 3 TCP peer observations, all 127.0.0.1. |
| API-06 | AC-002 scope | corepack pnpm check:module-cycles (integrated strict) | Pass. API-06-R2.log: target/base origin/personal 37759a4616 vs I, 76/220/254, zero new pairs or findings. |

## Acceptance-Criteria Proof
| Criterion (all critical) | Cases | Result |
| --- | --- | --- |
| AC-001 · REQ-001 · UC-001–004 | API-01/02 | Proven. Three identical mocks call one shared helper. The rule matrix still applies: user, not temporary; preserves both real rules and the real desktop flag. API-01-R2.log confirms identical dependencies. Schema pin and image suite untouched. IMP-08 policy, settings, composition and scheduler coverage retained; DR-001 reran 11 resolver/schema checks. |
| AC-002 · REQ-002/005 | API-01/05/06/07 | Proven. IMP-14 reconstructs all original tests by subtracting approved setup only (22 cases, 149 expectations). Four files +59. After integration only runtime suite +12, exact SD-19. No production, shared harness, skip or timeout changes. Prior API-01.log clock ordering still holds: check enters checking synchronously before awaiting the version. The updated resolver reads auth, not another check. |
| AC-003 · REQ-003 | API-03/04/05 | Proven on integrated code. DR-001 unaffected processes plus API-05-R2.log: 12 + 7 + 3 passes. 249 fetches (88 + 36 + 125) and 31 observed Node TCP peers, only 127.0.0.1. No vault error. No pre-merge or supplemental observations counted. |
| AC-004 · REQ-004 | API-01 controls | Proven per SR-006. IMP-16-flip.excerpt.log: private image mode causes 12 and 3 failures with no unavailable vault, settings reaches the registry fetch path eight times despite 7/7 passing. Attempts recorded before fetch, external connectivity blocked. Settings failure count is not the criterion. |
| AC-005 · REQ-005/006 | API-01/05/07 | Proven. IMP-15-vault.excerpt.log on abaf056b48: five consecutive isolated 3/3 passes, 626 fetches only to 127.0.0.1. API-05-R2.log: 14/14 version children exit 0, 20–40 ms suite-clock elapsed, no tick crossed. API-22 preserved Claude AUTO_FAILED and Codex AUTO_WAITING → HANDLED/AUTO_UPDATED at 0.163.0. API-07 independently checks the vault lifecycle below. |
| AC-006 | API-01 | Proven. IMP-17-18-21-types.excerpt.log: server gate passes, 0 production / 840 in 272; web 0 / 85 in 35. Optional strict unused probe exits 2, 1,118 diagnostics elsewhere, zero in the four files. IMP-19 tracked imports 2/2; IMP-22 catalog, licensing, artifact and secret guards pass. DR-001 contract output, GraphQL generation and web guards unchanged. |

**DR-001 resolution.** DR-001 and IMP-13-unopened.excerpt.log show API-21 and API-22 failing at agentRuntimes before repair. The new resolver awaits readAuth for every row, even without an auth selection. API-01-R2.log shows the real read and lifecycle. The suite binds Prisma to a migrated copy in its data directory, resets and opens an application vault before fake timers and server startup. After Fastify closes, real timers return, then vault reset precedes the restore callback. No auth bypass. API-07 queried SQLite main-file identity through the live Prisma client and counted entries only on the owned database. Each case showed READY and zero entries. The outer teardown saw both the old and replacement runtime unavailable (expected after closure), real timers and the shared scratch test database restored. The previous delivery blocker is resolved on I.

## Validation confidence scorecard
| Category | Repository | Final | Evidence, uncertainty and possible improvement |
| --- | --- | --- | --- |
| Requirements | 100% | 100% | All six directly proven, including revised host control and integrated series. |
| Changed boundary | 100% | 100% | API-05/07 real row read and direct lifecycle observation, API-01/02 fact delegation. |
| Integration realism | 100% | 100% | Actual server, resolver, vault, database, scheduler, file operations and children; external vendors deliberately scripted as required. |
| Environment and fixtures | 95% | 95% | Real image and embedded flag; marker-free equivalence by API-02 rather than another OS. A desktop host could add OS diversity. |
| Failure and recovery | 95% | 95% | DR-001, IMP-13/16, API-05/07 distinguish fixture, timing and host failure. Negative settings timing varies; request guard would detect this directly. |
| Browser/desktop | N/A | N/A | Server test inputs only; no shell or UI change. |
| Durable regressions | 95% | 95% | All existing assertions retained. Network and lifecycle observers temporary; reusable setup and guards could prevent recurrence (FU-001/005). |

Mean 585/6 = **97.5%** both stages. All critical criteria proven, none below 90%, 95% target met.

## Broader validation, scope and cleanup
Not Required (none). The three isolated processes exercise the changed server fixtures, not a live vendor contract. GraphQL, WS, file and restart checks use controlled GitHub/CLI responses. The fetch recorder covers passed-through URLs; observed Node TCP connections are not an all-syscall audit. No live service, key, physical desktop or user data involved. No unrelated architecture or full unit sweep; prior NAS-80 and migration-order findings (827 B/C) outside this change. No compatibility path, persisted format change, migration work or build input change.
No additional durable test paths changed by API/E2E. Keep the four reviewed changes listed in IMP-14. Additional test review: Not Required — direct low-risk route after mandatory reviews. No plan deviation. API-07 had a missing scratch log directory before process launch, corrected before running. Original suite untouched; private mounts ended, no remaining scratch processes or runtime fixture folders. Removed owned scratch files and temporary probe after retaining sanitized results. No stash, SDK outputs untouched.

## Latest authoritative result
**Pass · 97.5% · /delivery_engineer.** No outstanding proof gap, accepted risk or evidence decision. FU-001–005 for separate triage; no production fix or new follow-up here.
