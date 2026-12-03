# API/E2E Execution Coverage Report — autobyteus-708 Round 1

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`. Revision: `API-REV-001`. Progress log: `api-e2e-test-progress.md`.
- Round and trigger: Round 1, IR-001 (`91019ace0d`), direct. Deviations: none.
- **Validated tree:** my own checkout of `91019ace0d` (`/tmp/api708/clone`): frozen install, server build, `test:integration:prepare`.
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/context-file-cases-708/tickets/in-progress/context-file-cases-708/evidence/api-e2e/`.
- Load: `uptime` before each run, one heavy run at a time, no wait loops. The narrow runs started at loads of 39–50.

## Routing Classification

- Small–Medium / Low, `Direct Low-Risk`, output `Delivery`. Test-code review: `Not Required — direct low-risk route`.

## Cases

| Case ID | Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-001 | AC-002 (case 1); AC-001's state (case 2) | server E2E, built server | `RUN_CONTEXT_FILE_PROCESS_E2E=1 vitest run tests/e2e/runtime/context-file-storage-runtime.e2e.test.ts`, `env -i` | own checkout | Pass (case 1); case 2 red as accepted | `API-001-context-file-gated-file.txt` | `✓ converts a copied retained duplicate-address package …`; `Tests 1 failed \| 5 passed`; case 2 at `:235`: expected `…/agent-runs/<worker>/context-files/…`, received `…/members/%2Fworker/context-files/…` | case 2's own `rejects.toThrow("SIGKILL")` passed before the failure, so the injected crash fired. Case 1's diff keeps every conversion and serving check; the resumed run's `system_instruction` row and the retained task's own-run route reflect decided behavior (461, 469) |
| API-002 | AC-003 | server E2E | `vitest run tests/e2e/token-usage/token-usage-ledger-provider-semantics.e2e.test.ts` | own checkout | Pass | `API-002-token-usage.txt` | `Tests 3 passed (3)`; the `.env` it writes holds only `AUTOBYTEUS_SERVER_HOST` and `APP_ENV` | the one remaining `DATABASE_URL` is in-process Prisma on the test setup's own database; no path is needed, so no `serverDatabasePath` (design FU-707-03) |
| API-003 | gates | typecheck, guards | `pnpm -C autobyteus-server-ts typecheck`; the web guards and audit | own checkout | Pass | `API-003-gates.txt` | `967 (baseline 967)`, `PASS`; three "Passed" | — |
| API-004 | AC-004 | bisect | Reused: IMP-02 (`p437` green, `m469a` red for case 1); IMP-04 (case 2's cause) | — | Pass (Reused) | `evidence/implementation/IMP-02-bisect/`, `IMP-04-…` | `p437`: case 1 ✓; `m469a`: case 1 × | — |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | — (case 2 red, the injected crash seen in API-001) | `Next Round` | waits for Round 2 (REQ-R2-1 runner, REQ-R2-2 repair); the designer accepted case 2 as a product defect, left red and unmarked |
| AC-002 | Yes | API-001 | Proven | — |
| AC-003 | Yes | API-002 | Proven | — |
| AC-004 | Yes | API-004 | Proven | — |
| AC-005 | Yes | every run under `env -i`; test data only; no Docker; load notes | Proven | — |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof (Round 1 scope) | 95% | 95% | API-001…004 | AC-001 is Round 2's | — |
| Changed-boundary execution directness | 96% | 96% | the gated file on a built server | — | — |
| Cross-boundary integration realism and mock gap | 95% | 95% | real server processes, restarts, HTTP serving | — | — |
| Environment, configuration, identity, and fixture fidelity | 95% | 95% | the released-shape staging | — | — |
| Failure, edge-case, lifecycle, and recovery evidence | 95% | 95% | the real SIGKILL in case 2 | — | — |
| User-surface, browser, and desktop-shell confidence | N/A | N/A | no UI change | — | — |
| Durable regression coverage quality and relevance | 95% | 95% | case 1 kept; case 2 left red, unmarked, for Round 2 | — | — |

- Overall: 95%. Every critical Round 1 criterion proven (AC-001 `Next Round`): `Yes`. Any category below 90%: `No`.

## Broader Validation Decision (Mandatory)

- Decision: `Not Required`. The gated E2E is itself the realistic layer, with real server processes and real restarts.

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| `/tmp/api708` (the checkout, homes, logs) | Yes | kept until the ticket is Terminal; removed by that exact path | — |
| background runs | Yes | none started | — |

## Latest Authoritative Result

- Result: `Pass` for Round 1. AC-001 is `Next Round` (Round 2). New follow-ups: none.
- Next recipient: `/delivery_engineer`.

---

# API/E2E Execution Coverage Report — Round 2 (IR-003, code `04a9ab356e`)

## Round

- Trigger: code review CRR-001 passed; IR-003, code at `04a9ab356e`. Revision `API-REV-002`.
- **Validated tree:** my own checkout of `04a9ab356e` (`/tmp/api708/clone-r2`): frozen install, server build,
  `test:integration:prepare`.
- Evidence folder: `…/evidence/api-e2e/R2/`.
- Load: one heavy run at a time, `--maxWorkers=2`, `uptime` first, no wait loops. Runs started at loads of 28–64.
- **The round ends on a failure (handoff rule):**
  - The whole unit suite fails four of this ticket's own tests.
  - The whole server E2E was stopped by my background task's 2-hour limit after 293 files, with no failure among them.
  - It must run on the fixed commit, so I did not restart it here.

## Routing Classification

- Large / High, `Reviewed`, Pass would go to `Code Review` (test-code review). This round is a `Fail`, for failure-origin
  review.

## Cases

| Case ID | Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-R2-01 | AC-R2-1…3, K4 | gated E2E | Reused: IMP-R2-14 (`4 passed`), IMP-R2-15 (`5 passed`) on `04a9ab356e` | — | Pass (Reused) | `evidence/implementation-r2/IMP-R2-14…`, `IMP-R2-15…` | `4 passed \| 5 skipped`, `5 passed \| 4 skipped` | — |
| API-R2-02 | R2-a…c, AC-R2-4, AC-R2-5 | specs | Reused: IMP-R2-13 (`113 passed`); reds IMP-R2-01/06/12 | — | Pass (Reused) | `evidence/implementation-r2/…` | `113 passed (113)` | its set did not include the four failing files below |
| API-R2-04 | AC-R2-3 on real data | upgrade E2E with a released build | `MESSAGE_SENDER_UPGRADE_BASE_APP=<v1.5.15-beta.4 build>/dist/app.js vitest run tests/e2e/agent-collaboration/message-sender-upgrade.e2e.test.ts` | own checkout + release clone | Pass | `R2/API-R2-04-released-upgrade.txt`, `API-R2-04-upgrade-receipt.json` | `2 passed`: UP-001 (every other byte kept, a second start changes nothing), UP-002 | the released runs go through this build's chain, the repair included |
| API-R2-05 | gate | typecheck | `pnpm -C autobyteus-server-ts typecheck` | own checkout | Pass | `R2/API-R2-05-typecheck.txt` | `967 (baseline 967)`, `PASS` | — |
| API-R2-06 | regression | server unit, integration | `vitest run tests/unit tests/app-data-migrations tests/architecture tests/agent-work-journal …`; `pnpm test:integration`; the four failing files alone on `91019ace0d` (Round 1, the registry without the repair) and on `04a9ab356e`; the watcher test alternating | own checkout, Round 1 checkout | **Fail** | `R2/API-R2-06-server-unit-FAIL.txt`, `R2/API-R2-06-server-integration.txt` | unit `4 failed \| 9636 passed`; the four alone: Round 1 `37 passed`, Round 2 `4 failed \| 33 passed`; integration `1 failed \| 550 passed` (the file watcher) | see the failure below; the watcher failure is not this change (below) |
| API-R2-07 | regression | whole server E2E | `pnpm test:e2e` | own checkout | `Next Round` | `R2/API-R2-07-server-e2e-PARTIAL.txt` | 293 files completed, 0 failed, then stopped (2-hour task limit) | to run whole on the fixed commit |

## The failure (API-R2-06): four registry-position tests this change made untrue

Appending `20261203_old_team_member_attachment_links_v1` last made four tests' expectations stale. They are this ticket's
work (`ticket-scope.md`: tests the ticket's change made untrue).

- `tests/app-data-migrations/collaborators-to-delegated-runs-v1/collaborators-to-delegated-runs-v1-app-data-migration.test.ts`,
  "is registered right before task-agent-own-run (…)": `expected [ …(46) ] to deeply equal [ …(45) ]`.
- `tests/app-data-migrations/delegated-copy-own-file-complete-v1/delegated-copy-own-file-complete-v1-app-data-migration.test.ts`,
  "is registered after every released run-tree migration (…)": `expected [ …(44) ] to deeply equal [ …(43) ]`.
- `tests/app-data-migrations/delegated-run-own-attachment-links/delegated-run-own-attachment-links-app-data-migration.test.ts`,
  "is registered right after the migration (…)": `expected [ …(30) ] to deeply equal [ …(29) ]`.
- `tests/app-data-migrations/peers-to-node-keys/peers-to-node-keys-migration.test.ts:57`, "is registered last and runs on
  startup without holding back anything": `expected { … } to be an instance of PeersToNodeKeysMigration` (the last entry is
  now the repair).

Each pins the registry's tail, or that `20261201` is last. They pass on Round 1's tree (`37 passed`) and fail on
`04a9ab356e`. IMP-R2-13's spec set ran the registry-order test, not these four. Expected: each states the order the
registry now has. The repair is appended last (REQ-R2-5), and `peers-to-node-keys` is no longer last.

## Not caused by this change: the file-system watcher (integration)

`tests/integration/file-explorer/file-system-watcher.integration.test.ts`, "returns one idle event stream …", timed out at
30 s in the whole run and once alone on `04a9ab356e`. It then passed 2 of 2 more runs there, and 3 of 3 on Round 1's tree.
`fseventsd` was at about 80% CPU throughout: TESTING.md's "File watching on a busy Mac" (events arrive late on a busy
FSEvents). Round 2 changes no file-explorer or watcher code.

## Acceptance-Criteria Proof (Round 2)

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-R2-1 | Yes | API-R2-01 (Reused) | Proven | — |
| AC-R2-2 | Yes | API-R2-01 (Reused) | Proven | — |
| AC-R2-3 | Yes | API-R2-01 (Reused), API-R2-04 | Proven | — |
| AC-R2-4 | Yes | API-R2-02 (Reused) | Proven | — |
| AC-R2-5 | Yes | API-R2-02 (Reused); but four registry tests fail (API-R2-06) | **Not Proven** | the registry-position tests must state the new order |
| AC-R2-6 | — | delivery's | — | — |

## Preliminary Classification (On `Fail`)

- `Local Fix`, owner: the implementation engineer. Update the four tests' expected registry tails and the "registered
  last" assertion to the order with `20261203_…` appended last. Then rerun the whole server unit suite; the whole server
  E2E runs on that commit.

## Latest Authoritative Result

- Result: **`Fail`** (API-R2-06: four of this ticket's tests made untrue by its registry change).
- Not proven: AC-R2-5. `Next Round`: API-R2-07 (the whole server E2E on the fixed commit).
- Next recipient: `/code_reviewer` (failure-origin review).

---

# API/E2E Execution Coverage Report — Round 2 revalidation (IR-004, code `0bc3bd009f`)

## Round

- Trigger: CRR-003 Pass (CR-001 resolved); IR-004, the fix `0bc3bd009f` (four test files, 17+/6−; no source changed
  since `04a9ab356e`). Revision `API-REV-003`.
- **Validated tree:** my own checkout `/tmp/api708/clone-r2` at `0bc3bd009f` (server build from `04a9ab356e`, the same
  source; `test:integration:prepare` done). Base comparisons: my Round 1 checkout `/tmp/api708/clone` (`91019ace0d`:
  the base `b8dc529f70` plus two E2E test files, no source).
- Load: one heavy run at a time, `--maxWorkers=2` for narrow runs, no wait loops. **Deviation:** the whole E2E started
  at a load of 54 (above 20). The load came from system daemons (`fseventsd`, `mediaanalysisd`, a VM) with the CPU 54 %
  idle, and no other test run going; I recorded it here instead of deferring. Narrow reruns started at loads of 18–31.
- **Correction of Round 2's record (API-REV-002):** I reported the cut-off whole E2E as "293 files, 0 failed". That is
  wrong. The same log shows 296 files (203 ran, 93 skipped) with **3 failed**: OC-09, EC-06 and the custom-provider
  RUNNING-record test. My count missed vitest's failed-file marker. The partial evidence file now carries the
  correction.

## Routing Classification

- Large / High, `Reviewed`. This round is a `Fail`, so it goes to failure-origin review.

## Cases

| Case ID | Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-R2-08 | AC-R2-5; closes API-R2-06 | specs | the four fixed files with `tests/unit/app-data-migrations`, `vitest run … --maxWorkers=2` | own checkout `0bc3bd009f` | Pass | `R2/API-R2-08-four-fixed-files.txt` | `Test Files 8 passed (8)`, `Tests 71 passed (71)` | — |
| API-R2-06 | regression | server unit | Reused: IMP-R2-16, the whole `test:unit` at `0bc3bd009f` | — | Pass (Reused) | `evidence/implementation-r2/IMP-R2-16-server-unit.txt` | 1,151 files, 9,640 tests passed, exit 0 | `test:integration` stands from `04a9ab356e` (550 passed; the watcher timeout classified as FSEvents load), as no source changed |
| API-R2-04, -05 | AC-R2-3; gate | upgrade E2E; typecheck | Reused from `04a9ab356e` | — | Pass (Reused) | `R2/API-R2-04-…`, `R2/API-R2-05-…` | as before | same source |
| API-R2-07 | regression | whole server E2E | `pnpm test:e2e`, `env -i`, `RUN_AGY_FAILURE_E2E=1`, `ANTIGRAVITY_CLI_COMMAND=<checkout>/…/agy-failure-cli.mjs` | own checkout `0bc3bd009f` | **Fail** (one file this change made untrue; three others classified below) | `R2/API-R2-07-server-e2e.txt` | `Test Files 4 failed \| 218 passed \| 98 skipped (320)`; `Tests 4 failed \| 1028 passed \| 455 skipped (1487)`; 05:44–07:23 | the four failures below |
| API-R2-09 | regression (AR-007) | server E2E, built server | the custom-provider file alone on the base and on `0bc3bd009f` | both checkouts | **Fail** | `R2/API-R2-09-custom-provider-running-record.txt` | base: `5 passed (5)`; `0bc3bd009f`: `1 failed \| 4 passed`, at `:864` expected `{ status: 'RUNNING', attempts: 1 }`, received `"attempts": 2, "status": "SUCCEEDED"` | reproduces alone; see the failure below |

## The failure (API-R2-09): a fresh RUNNING record no longer holds the migration at start-up

`tests/e2e/secret-management/custom-provider-readable-id-startup-migration.e2e.test.ts`, "serves while a fresh recent
RUNNING record holds custom providers back, then converges through the ordinary stale retry" (`:835`):

- The test writes a `RUNNING` record for the readable-identity migration with `startedAt: now` and starts the built server.
  It expects the server to leave the record `RUNNING` (attempts 1), with custom providers pending
  (`CUSTOM_PROVIDERS_MIGRATION_PENDING`) and the V2 file untouched. It then backdates `startedAt` by 16 minutes, restarts,
  and expects the "ordinary stale retry" (`SUCCEEDED`, attempts 2).
- At `0bc3bd009f` the first start already runs it again at once: `SUCCEEDED`, attempts 2. That is the decided behavior
  (design MP-001 and AR-007: a `RUNNING` record this process is not running was left by a gone process and runs again
  at once; `DEFAULT_STALE_RUNNING_MS` and the time check removed). It fails the same in both whole runs and alone, and
  passes alone on the base.
- So the test asserts the removed 15-minute window. It is one more test this change made untrue (`ticket-scope.md`).
  The design's and implementation's lists of removed lease tests did not include it. Unit tests cover the runner
  only; this E2E stages the record on a real server.

## The other three failures (not this change)

| Test | Classification | Evidence |
| --- | --- | --- |
| EC-06, `tests/e2e/memory/episodic-catalog.e2e.test.ts:663` (`expected [ …(7) ] to deeply equal [ …(6) ]`, an extra `ec_writer_*` entry) | known base red, **696 FU-003** (fails the same on `origin/personal`); also failed in Round 2's cut-off run | `R2/API-R2-07-server-e2e.txt` |
| DCF-E2E-007, `agent-package-definitions-live-refresh.e2e.test.ts:172`: `ENVIRONMENT: the OS delivered no file event … within 30000 ms` | environment (TESTING.md "File watching on a busy Mac"); passed in Round 2's run, and alone now (`8 passed \| 2 skipped`) | `R2/API-R2-07b-live-refresh-alone.txt` |
| RC-13, `remote-delegation-two-server.e2e.test.ts:3404`: "standalone delegator woken: expected [] to have a length of 1" | not reproducing (timing under load): the whole file alone at `0bc3bd009f` passes `61 passed (61)` with RC-13 ✓; the file also passed in Round 2's run on the same source. RC-13 checks a wake after restarts. The changed runner runs at each start, so I ran the whole file once more rather than dismiss it; it passed, and the failure was an empty wake list, not a migration error | `R2/API-R2-07c-remote-delegation-alone.txt` |

OC-09 (`org-container-package.e2e.test.ts`) failed in Round 2's cut-off run only. It passed in this whole run on the same
source (`✓ … (14 tests)`), so I classify it as not reproducing. It is unrelated to the migration runner and the repair.

## Acceptance-Criteria Proof (Round 2, current)

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-R2-1 | Yes | API-R2-01 (Reused) | Proven | — |
| AC-R2-2 | Yes | API-R2-01 (Reused) | Proven | — |
| AC-R2-3 | Yes | API-R2-01 (Reused), API-R2-04 (Reused) | Proven | — |
| AC-R2-4 | Yes | API-R2-02 (Reused) | Proven | — |
| AC-R2-5 | Yes | API-R2-02 (Reused), API-R2-08 | Proven | — |
| AC-R2-6 | — | delivery's | — | — |

The regression run is the failure, not any acceptance criterion: the decided runner behavior (AR-007) is what the
custom-provider E2E now observes.

## Preliminary Classification (On `Fail`)

- `Local Fix`, owner: the implementation engineer. Restate the custom-provider case to the decided behavior: a `RUNNING`
  record found at start-up (no run of this process holds it) runs again at once (`SUCCEEDED`, attempts 2, V3, selectors
  restored), with no 16-minute backdating step.
- A note for the failure-origin review: the test's first half proved the capability gate (`CUSTOM_PROVIDERS_MIGRATION_PENDING`
  while the migration is held). A staged record can no longer reach that state at start-up. If that gate still needs E2E
  proof, it needs another way to hold the migration in-process. Whether it does is a design question
  (`/solution_designer`), not a test edit.

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| `/tmp/api708` (checkouts, homes, logs) | Yes | kept until the ticket is Terminal; then removed by that exact path | — |
| background runs (the whole E2E; the remote-delegation file) | Yes | each ended by itself; no process of mine is left | checked with `pgrep -f api708` before handoff |

## Latest Authoritative Result

- Result: **`Fail`** (API-R2-09: the custom-provider RUNNING-record E2E asserts the removed time window).
- Closed: API-R2-06 (API-R2-08, IMP-R2-16). Every AC-R2 criterion is proven.
- Corrected: Round 2's partial E2E count.
- Next recipient: `/code_reviewer` (failure-origin review).

---

# API/E2E Execution Coverage Report — Round 2, IR-005 (fix `182ddfc860`)

## Round

- Trigger: CRR-005 Pass; the fix `182ddfc860` (one E2E file, no source). Revision `API-REV-004`.
- **Validated tree:** my checkout `/tmp/api708/clone-r2` at `182ddfc860` (server build from the same source). The
  discrimination check used my base checkout `/tmp/api708/clone` (`91019ace0d`), with the file copied in and then
  restored (`git checkout`).
- Load: two narrow single-file runs of about 20 s each, at loads of 72–78 (the rule's narrower check); no heavy run.

## Routing Classification

- Large / High, `Reviewed`. Pass → `Code Review` (test-code review).

## Cases

| Case ID | Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-R2-10 | closes API-R2-09; AR-007 on a real server | server E2E, built server | the custom-provider file alone, `env -i`, `--maxWorkers=2` | own checkout `182ddfc860` | Pass | `R2/API-R2-10-custom-provider-restated.txt` | `Tests 5 passed (5)`; `✓ runs a RUNNING record found at start-up again in that start …` | — |
| API-R2-10b | test validity | the same file against the base server | the `182ddfc860` file in my base checkout (`91019ace0d`, the 15-minute window) | base checkout | Fails as expected | same file | `× runs a RUNNING record …` at `:865`: expected `SUCCEEDED, attempts 2`, received `RUNNING, attempts 1` | the restated case detects a return of the time window |
| API-R2-07, -08, -06, -04, -05 | as in API-REV-003 | — | stand (same source; only this file changed) | — | as recorded | `R2/…` | — | the whole E2E: the only failure this change caused was this file; EC-06 = 696 FU-003; DCF-E2E-007, RC-13 pass alone |

## Test-validity note for the test-code review

- The capability gate (`CUSTOM_PROVIDERS_MIGRATION_PENDING`) is now proven at E2E level only by the FAILED-gate case at
  `:892`. That case is `skipIf(!modeBitsBind)`, so it is skipped as root or on Windows. Here it ran and passed in every run.
- `expectCustomProvidersPending` and the other helpers are still used by that case.

## Acceptance-Criteria Proof (Round 2, final)

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-R2-1 | Yes | API-R2-01 (Reused) | Proven | — |
| AC-R2-2 | Yes | API-R2-01 (Reused) | Proven | — |
| AC-R2-3 | Yes | API-R2-01 (Reused), API-R2-04 | Proven | — |
| AC-R2-4 | Yes | API-R2-02 (Reused) | Proven | — |
| AC-R2-5 | Yes | API-R2-02 (Reused), API-R2-08 | Proven | — |
| AC-R2-6 | — | delivery's (release notes) | — | — |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 95% | 95% | AC-R2-1…5 proven; the gated E2E (Reused), the specs, API-R2-08 | AC-R2-1…4 rest on reused implementation runs on the same source | — |
| Changed-boundary execution directness | 95% | 95% | the runner's resume on a real built server (API-R2-10, the gated E2E); the repair on released-build data (API-R2-04) | — | — |
| Cross-boundary integration realism and mock gap | 95% | 95% | real server processes, real restarts, a released v1.5.15-beta.4 build writing the data | — | — |
| Environment, configuration, identity, and fixture fidelity | 94% | 94% | `env -i`, temp homes, own checkouts, released-shape staging | the whole E2E started at load 54 (daemon load; recorded) | — |
| Failure, edge-case, lifecycle, and recovery evidence | 95% | 95% | interrupted runs (real SIGKILL), RUNNING-record resume, the FAILED gate case; the base check shows the restated case detects the old window | the pending-capability gate's E2E proof is one case that is skipped as root or on Windows | — |
| User-surface, browser, and desktop-shell confidence | N/A | N/A | no UI change | — | — |
| Durable regression coverage quality and relevance | 95% | 95% | the stale tests restated to the decided behavior; the whole unit (Reused) and the whole E2E | three E2E failures outside this change (EC-06 base red; two pass alone) | — |

- Overall: 95%. Every critical criterion proven: `Yes`. Any category below 90%: `No`.

## Broader Validation Decision (Mandatory)

- Decision: `Not Required`. The whole server E2E ran once on this source (API-REV-003). The released-build upgrade is
  the realistic layer, and only one test file changed since.

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| the copied test file in my base checkout | Yes | `git checkout -- <file>` | restored; `git status` shows no tracked change |
| `/tmp/api708` | Yes | kept until Terminal; then removed by that exact path | — |
| background runs | Yes | none running | `pgrep -f api708`: none |

## Latest Authoritative Result

- Result: **`Pass`**, 95%. API-R2-09 closed by API-R2-10. New follow-ups: none.
- Next recipient: `/code_reviewer` (test-code review: Large / High).
