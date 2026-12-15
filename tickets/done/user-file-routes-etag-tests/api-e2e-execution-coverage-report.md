# Round 16 · autobyteus-111 execution
Linux arm64 Node 22.23.5. Worktree root unless noted. Evidence names relative to evidence/; IMP headers and implementation-handoff.md Checks run define exact commands and isolated environments. F = tests/unit/api/rest/user-files/user-file-routes.test.ts.

## Cases
| ID | Execution | Result | Evidence / observations |
|---|---|---|---|
| API-01 | Reused Vitest F, three pnpm -C autobyteus-server-ts test:unit runs | Pass for F | IMP-01 F10/F15 red before; IMP-02 30/30 overlay, IMP-03 5/5 workspace, IMP-04 zero caps uid 65534 25/25; IMP-07a–d each 25 passed (suite reds below). |
| API-02 | Reused IMP-05 (private mutations); server package local Vitest F, preload records stats after real utimes and rename, scratch HOME/TMPDIR | Pass | IMP-05 caught ctimeMs, ino, mtimeMs and wait each 3/3. API-02.log contains preload and exact command; seven TRACE rows, F15 took 9 restores, 25 passed incl. controlled stat. |
| API-03 | Reused Fastify production probe, folder Vitest, suite comparison, gates and scope | Pass differential; suites red | SD-01 answered304ForChangedBytes 43/100 → FU-001 autobyteus-113, NOT fixed. IMP-06 67 passed; IMP-10 preserves 26 assertions and replacement, no src; IMP-08/09 production zero, test baselines 848/85; IMP-12a–c exit 0. IMP-07d/e exceptions below. |
| API-04 | pnpm 10.28.2 clean HOME, exact commands in API-04.log | Pass | Ticket cycles target origin/personal 940936fd26 base ef1543f079 candidate 9c94113b35: zero new pairs, no cycle warnings. Web boundary and localization guards and audit exit 0; Node module type performance warning only. |

## Acceptance-Criteria Proof
- AC-001 Proven API-01: IMP-01/02 and IMP-07a–d show baseline failure, 30 consecutive passes and zero F failures in three suites.
- AC-002 Proven API-01: IMP-03 distinct fine timestamps and five passes; IMP-04 CapEff and CapBnd zero, 25 passed.
- AC-003 Proven API-02: IMP-05 four caught lines. API-02.log all seven routes retain inode in place, change it on replacement, hold mtime and size fixed and advance ctime by 1 ms. F3 needed 20 restores. Observation adds timing overhead; uninstrumented IMP-02 establishes repeatability.
- AC-004 Proven API-03/04 and API-01: IMP-06/08/10 totals and scope, API-04 graph, SD-01 section B and FU-001 autobyteus-113. IMP-07d compares prior Round 15 suite, not a simultaneous base run. Run a matches outside F; b and c do not exactly match. All have inherited web-generated-graphql-current (offline Corepack, comparison not executed); b adds application-framework-boundaries AFB-001–005 and c adds SR-011 at 5s timeout. IMP-07e isolated scans without F reproduce SR-011 timeout; AFB passes 3/3 isolated and in a/c. No shared fixture, separate forks. FU-002 tracks these unrelated scan timeouts. No new in-scope red.

## Repository and final confidence
| Category | Score | Evidence and limits |
|---|---|---|
| Requirements | 95% | Direct counts and mutants; baseline comparison limited by scan variance |
| Changed boundary | 100% | Actual fixture loop, replacement and controlled-stat case executed |
| Integration realism | 95% | Fastify inject and real file reads; upstream resolution mocked, not a network test |
| Environment | 95% | Both timestamp resolutions, ordinary uid and root; not other OS |
| Failure and recovery | 95% | Four mutants caught; frozen clock deadline inspected not forced |
| User surface | N/A | No UI or shell change |
| Durable coverage | 100% | All assertions retained plus stable control and independently sensitive fields |

**Pass, 95.8%** (mean). Broader validation Not Required: browser and live deployment bypass this test fixture. No claim of same-tick product correctness. Scratch HOME, preload and temp files removed; no live services touched. No user-only checks. Small / Low; no API-owned durable changes; implementation updated only autobyteus-server-ts/tests/unit/api/rest/user-files/user-file-routes.test.ts (CRR-001). Further test review Not Required.
