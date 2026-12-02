# API/E2E Execution Coverage Report — autobyteus-696

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`. Revision: `API-REV-001`. Progress log: `api-e2e-test-progress.md`.
- Round and trigger: round 1, IR-001 (`e17fe407b7`), direct.
- Deviations from the plan:
  - the SDV-06 red was done at the narrower layer: the change-feed file with only the resolver line undone, which needs no
    server rebuild (the load was 33–48);
  - AC-003's red on the UI is reused from IMP-03 (`dc9df13941`).
- **Validated tree:** my own checkout of `e17fe407b7` (`/tmp/api696/clone`), plus a checkout of the base `b624aea78f`
  (`/tmp/api696/base`) for the failures the change did not cause.
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/org-task-root-696/tickets/in-progress/org-task-root-696/evidence/api-e2e/`.
- Load: one heavy run of mine at a time, `--maxWorkers=2`, `uptime` before each, no wait loops.
  - The PM's quiet window (13:25–about 14:15) was kept: nothing ran in it.
  - The whole suites started at loads of 46 and 41 with other agents' heavy runs going. They were my only remaining work,
    and the server suites run one file at a time.

## Routing Classification

- Small / Low, `Direct Low-Risk`, output `Delivery`. Test-code review: `Not Required — direct low-risk route`.

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | `e17fe407b7` (my checkout: frozen install with `CI=true`, server build, `test:integration:prepare`) | macOS arm64, Node 22 | vitest; the SDV probe (Chrome, `nuxt dev`, built server, scripted AGY) | `env -i`, fresh HOME; `RUN_AGY_FAILURE_E2E=1` with the clone's own `agy-failure-cli.mjs` |
| ENV-2 | `b624aea78f` (base, my checkout, the same setup) | the same | vitest | the same |

## Cases

| Case ID | Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-001 | AC-002 | unit and server E2E | `vitest run tests/unit/agent-collaboration/delegation/listed-top-run.test.ts tests/unit/projects/task-root-view.test.ts`; `vitest run tests/e2e/projects/project-change-feed.e2e.test.ts`; `pnpm typecheck` | ENV-1 | Pass | `API-001-specs-feed/*` | `Tests  10 passed (10)`; feed `8 passed` incl. "Org root" and "Org Team unit root (autobyteus-696)"; `[typecheck] PASS` (969) | the feed's `settledTask` requires the feed to equal the snapshot |
| API-002 | AC-001 | phone-free UI probe | `node tests/e2e/stopped-delegator-views-probe.mjs --cases SDV-06` | ENV-1 | Pass | `API-002-sdv06-green/result.txt`, 12 pictures | `"result": "Pass"`; all 12 openings `"opened"` (Agent, Team, Org × agent/Team worker × workspace/projects) | my look: `sdv-06-org-projects-team-worker.png` shows the Org's squad lead opened, selected under the Org in the tree |
| API-003 | AC-001 (red), REQ-002 | server E2E | the feed file with `collaboration-composition.ts`'s `topRun` set back to `tree.topOf` (`async (run) => tree.topOf(runIdentityOf(run))`), restored after | ENV-1 | Pass (red as expected) | `API-003-feed-red/feed-red.txt` | `× Org root`, `× Org Team unit root`: `expected { kind: 'agent', … } to deeply equal { kind: 'agent_org', … }`; the other 6 pass | the fix line alone decides the Org's `topRun` |
| API-004 | AC-003 | probe on other commits | Reused: IMP-03 (`cb5e1c80f3` Pass, `dc9df13941` Fail on the Org only: "never openable … data-openable") | — | Pass (Reused) | `evidence/implementation/IMP-03-sdv06/summary.log` and pictures | `before cb5e1c80f3 Pass org`, `after dc9df13941 Fail org` | those commits do not change; each ran on its own install and build |
| API-005 | AC-004 | whole suites | `pnpm test:e2e` (the whole server E2E); the server unit suite (`test:unit` paths, `--maxWorkers=2`); `pnpm -C autobyteus-server-ts test:integration`; the two failing E2E files alone on ENV-1 and ENV-2 | ENV-1, ENV-2 | Pass for 696; **2 base failures** | `API-005-whole-suites/server-e2e.txt`, `server-unit.txt`, `server-integration.txt`, `base-failures.txt` | E2E `2 failed \| 1029 passed \| 452 skipped` (`message-sender-upgrade`, `episodic-catalog` EC-05/EC-06); unit `9537 passed`; integration `550 passed`. Alone on the base: the same `message-sender-upgrade` and EC-06 failures | FU-002, FU-003 (urgent). The web is unchanged, so no web suite |

## Failures the change did not cause

- **FU-002:** `message-sender-upgrade.e2e.test.ts`'s gate opens without its variable, because `realpathSync("")` returns
  the cwd. It fails on the base too.
- **FU-003:** `episodic-catalog` EC-06 fails on the base too, with an extra `ec_writer` run in the rebuilt catalog. EC-05
  failed once in the whole run, with an extra `ec-host` catalog write, and passed alone on both commits; it is recorded
  with FU-003.

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-002, API-003 (and IMP-03) | Proven | — |
| AC-002 | Yes | API-001, API-003 | Proven | — |
| AC-003 | Yes | API-004 (Reused) | Proven | — |
| AC-004 | Yes | API-005 | Proven for 696 (two base failures recorded as urgent follow-ups) | — |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 95% | 96% | API-001…005 | — | — |
| Changed-boundary execution directness | 95% | 96% | the real composition (API-001, API-003), the real UI (API-002) | — | — |
| Cross-boundary integration realism and mock gap | 92% | 95% | server E2E and the probe through the real server | — | — |
| Environment, configuration, identity, and fixture fidelity | 95% | 95% | own checkouts, `env -i` | restart persistence relies on the unit's stored `containedIn` (code read; cached after the first read) | a restart case |
| Failure, edge-case, lifecycle, and recovery evidence | 92% | 94% | the red runs; Agent and Team tops unchanged | no restart case for an Org top | a built-server restart |
| User-surface, browser, and desktop-shell confidence | 95% | 95% | SDV-06, 12 openings, both surfaces | desktop shell not run (web-equivalent change, no shell code) | — |
| Durable regression coverage quality and relevance | 95% | 95% | the new spec; the feed's two Org cases | — | — |

- Overall post-repository confidence: 94%. Overall final confidence: 95% (a simple average).
- Every critical acceptance criterion directly proven: `Yes`. Any final category below `90%`: `No`. Target met: `Yes`.

## Broader Validation Decision (Mandatory)

- Decision: `Required`, run (`Browser`: SDV-06). Its gap was the founder's journey through the real UI.

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| the resolver line undone for API-003 | Yes | `git checkout` | restored (`git diff --quiet`) |
| `/tmp/api696` (two checkouts, logs, probe output) | Yes | kept until the ticket is Terminal | — |
| background runs | Yes | all ended | none running |

## Latest Authoritative Result

- Result: `Pass`.
- Not proven, user-only or accepted risk: `None`.
- Urgent follow-ups added: FU-002, FU-003 (sent to the Solution Designer).
- Next recipient: `/delivery_engineer`.
