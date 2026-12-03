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
