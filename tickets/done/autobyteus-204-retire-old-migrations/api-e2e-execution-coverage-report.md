# API/E2E Execution Coverage Report

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `API-REV-001`
- Test progress log (when used): `api-e2e-test-progress.md`
- Round and trigger: 1; `code_reviewer` source review passed (CRR-002)
- Prior round reviewed: none
- Base merged since the prior round: `No`
- Deviations from the investigation's plan, and why: the group pick was made after I had read the Test Impact Plan (recorded in the investigation); E2E-05 ran file by file, because other agents' heavy runs were going; only the three missing application packages were built instead of the whole `test:integration:prepare`, the server build being current; E2E-01 ran a second time to show it repeats; REU-06 and REV-01 added
- Evidence folder (absolute path; the handoff message gives the commit that holds it): `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-204-retire-old-migrations/tickets/in-progress/autobyteus-204-retire-old-migrations/evidence`

## Routing Classification

- Task size (`Small`/`Medium`/`Large`): Large
- Architectural risk (`Low`/`High`): High
- Input route (`Reviewed`/`Direct Low-Risk`): Reviewed
- Successful-output route (`Code Review`/`Delivery`): Code Review
- Proportional test-code review decision: `Required`

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | `ce1723a3e4` (code final at `05247db94d`) plus the new test file | macOS, Darwin 25.6.0 arm64 | Node v22.23.1; this build's server `dist` built 10:04 on 2026-12-27 | `env -i`, temporary `HOME`; test-owned data folders; scripted model or scripted AGY; no live provider, no key |
| ENV-2 | tags `v1.5.14` (`4b73fccae2`), `v1.5.12` (`8338f97e59`), `v1.5.21` (`d6fab8c979`) | same | Each exported with `git archive` to its own folder, `pnpm install --frozen-lockfile`, server build | Released servers that write or open the old data |
| ENV-3 | ENV-1 | same | Nuxt dev server of this checkout against the ENV-1 server on the upgraded folder; headless Google Chrome 159 | 1440×1000, `en-US`; the machine's real network addresses and machine names removed from the page before reading |

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| E2E-01 | UC-002; AC-001, AC-003, AC-005 (peers) | Released v1.5.14 data → this build's server (GraphQL, WebSocket, two nodes) | `OLDEST_SUPPORTED_BASE_APP=<v1.5.14 dist/app.js> vitest run tests/e2e/app-data-migrations/oldest-supported-version-upgrade.e2e.test.ts` (UP-001, 002, 003, 005) | ENV-1, ENV-2 | Pass | `E2E-01-upgrade-from-v1.5.14.log`, `E2E-01-upgrade-receipt.json` | `Tests  5 passed (5)`; receipt: `before.ledger` 72 rows, `after.ledger` 82, `after.shown` 10 all `SUCCEEDED`; `before.nodeIds` = `after.nodeIds`; `before.lists` = `after.first.lists`; `sync:api204-alpha` 40 changed files | 72 released rows are kept as they were. After the update the v1.5.14 peer is listed `paired: false` until paired again: kept migration `20261201_peers_to_node_keys`, not changed by this ticket |
| E2E-02 | UC-003; AC-006 | Data-migration GraphQL on a ledger v1.5.14 wrote, two rows set to `SUCCEEDED_WITH_WARNINGS` / `FAILED` | Same file, UP-004 | ENV-1, ENV-2 | Pass | same | receipt `retry:20260814_team_run_execution_tree_v1` and `retry:20260517_team_run_metadata_member_tree`: `Unknown app data migration '…'.`; `after.shown` lists neither | Team history still opens; rows unchanged after the retry |
| E2E-03 | UC-004; AC-007 | Released v1.5.12 → released v1.5.21 → this build | Temporary probe: v1.5.12 writes an agent run, Team run, Org run and three delegated runs; v1.5.21 starts once; this build starts, lists, opens, continues | ENV-1, ENV-2 | Pass | `E2E-03-older-data-via-v1.5.21.log`, `E2E-03-receipt.json`, `E2E-03-older-data-probe.ts.txt` | `Tests  1 passed (1)`; receipt: ledger 35 → 82 → 82, `thisBuild.shown` 10 `SUCCEEDED`, `thisBuild.lists` = `openedBy1521.lists`, `thisBuild.pages` hold every `ACK API204-OLD-*` | v1.5.21 (not this build) adds one history root: the delegated Team, now its own run |
| E2E-04 | UC-001; AC-002 (standalone host) | Built standalone application host, new folder | Temporary probe: start, read ledger, run the package's agent, restart, compare, run again | ENV-1 | Pass | `E2E-04-standalone-new-folder.log`, `E2E-04-receipt.json`, `E2E-04-standalone-probe.ts.txt` | `Tests  1 passed (1)`; `firstStart.ledger` ten `SUCCEEDED 1`; `secondStart.ledgerUnchanged` true; `REPLY:hello` in both runs | The host has no Projects API, so "creating a Project" is proven on the server (REU-04) |
| E2E-05 | UC-001, UC-002; AC-005 | Two real server processes (pairing, delegation, runtime switch, background status, extension channel, refusals), Memory Sync (API, large files, multi-process), Projects GraphQL | `vitest run` of each of the 11 files, one at a time, with the scripted AGY gate | ENV-1 | Pass | `E2E-05-two-nodes-and-memory-sync.log` | every file `Test Files  1 passed (1)`; 106 tests passed; remote delegation `68 passed | 2 skipped (70)` | The first run of the delegation file stopped on a missing application package (setup); built it and reran. The 2 skipped cases need a live Codex and measure a model router's time bound, which this change does not touch |
| WEB-01 | UC-002, UC-003; AC-005 (web app), AC-006 | Web app on the node E2E-01 upgraded | Browser: an old run continued from the composer; Settings data upgrades, Nodes, Memory Sync, providers; Projects; memory imports; token statistics | ENV-3 | Pass | `WEB-01-1-old-run-continued.png`, `WEB-01-2-data-upgrades.png`, `WEB-01-5-memory-sync.png`, `WEB-01-6-providers.png`, `WEB-01-pages.txt` | pages file: `rows listed: 10; rows SUCCEEDED: 10`, `either removed row set by E2E-01 listed: False`, `Last sync: success`, `Api204 Gateway`, no page errors, refusals or GraphQL errors | "Background Tasks: Current count unavailable" shows for a run that is not running; not from this ticket |
| INT-01 | AC-005 | Server integration suite (the ticket changed the shared test setup) | `pnpm -C autobyteus-server-ts test:integration` | ENV-1 | Pass | `INT-01-server-integration.log` | `Test Files  106 passed | 21 skipped (127)`, `Tests  624 passed | 72 skipped (696)` | Skipped files are gated (live providers and runtimes) |
| GATE-01 | Repository gates | Test catalog, hygiene, licensing, server typecheck, module cycles | `pnpm check:test-catalog`; the two Python checks; `pnpm -C autobyteus-server-ts typecheck`; `pnpm check:module-cycles --ticket` | ENV-1 | Pass | `GATE-01-repository-gates.log` | `OK`, `passed`, `consistent`, `[typecheck] PASS`, `new reciprocal folder pairs: 0` | Test-file type errors stay at the baseline (712 in 242 files) |
| REV-01 | AC-008 | Documents and release notes | Read `RELEASE.md` "Oldest Version That Updates Directly" and the ticket's `release-notes.md` | — | Pass | — | `RELEASE.md`: `**v1.5.14.**` and `Updating from a version before 1.5.14?`; `release-notes.md`: the same line under `## What you need to do` | The notes name **Settings → Migrations**, which is the tab's label in the web app |
| REU-01 | AC-005 (types) | Typecheck | Reused: `IMP-19`, `IMP-03` | — | Pass | — | — | Sources they read are unchanged since; server typecheck also ran again in GATE-01 |
| REU-02 | AC-001, AC-004, AC-005, AC-006 | Server unit, migration and GraphQL tests | Reused: `IMP-02`, `IMP-19` | — | Pass | — | — | IMP-19 ran the files the last commits touched on the final code |
| REU-03 | AC-004, AC-009 | Server E2E on the built server | Reused: `IMP-06`, `IMP-15`, `IMP-16`, `IMP-19` | — | Pass | — | — | The one source file changed after `IMP-06` (`peer-relay-client.ts`) is driven by E2E-05 on the final code; the others' code is unchanged |
| REU-04 | AC-002 (server) | Built server, new folder: ten `SUCCEEDED`, Project and run, second start | Reused: `IMP-09` | — | Pass | — | — | Since `b7ab937230` only `peer-relay-client.ts` changed in product source; a new node has no peer |
| REU-05 | AC-005 (web) | Web specs, guards, browser probes | Reused: `IMP-08`, `IMP-17`, `IMP-19` | — | Pass | — | — | Web sources unchanged since |
| REU-06 | Release build from a clean checkout | Fresh-start build | Reused: `IMP-13` | — | Pass | — | — | No manifest, lockfile, compiler configuration, workflow or script changed after `b7ab937230` |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | E2E-01, E2E-04, REU-02 (with `IMP-11` search and the code review) | Proven | — |
| AC-002 | Yes | REU-04 (server), E2E-04 (standalone application host) | Proven | The standalone host has no Projects API; creating a Project is proven on the server only |
| AC-003 | Yes | E2E-01 | Proven | — |
| AC-004 | Yes | REU-02, REU-03 | Proven | — |
| AC-005 | Yes | E2E-01, E2E-05, WEB-01, REU-02, REU-05 | Proven | — |
| AC-006 | Yes | E2E-02, WEB-01 | Proven | — |
| AC-007 | Yes | E2E-03 | Proven | — |
| AC-008 | No | REV-01 | Proven | — |
| AC-009 | No | REU-03 (`IMP-15`) | Proven | — |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 60% | 98% | E2E-01 to E2E-04, WEB-01, REV-01, REU-* | A Project on the standalone host does not exist to be tried | Nothing material |
| Changed-boundary execution directness | 70% | 98% | E2E-01, E2E-02, E2E-03 | Data of small, made-up runs | A copy of a long-used install, which is the user's own data and is not used |
| Cross-boundary integration realism and mock gap | 75% | 97% | E2E-01, E2E-05, WEB-01 | Two computers are two servers on loopback; the model is scripted | Two machines; neither change is in that path |
| Environment, configuration, identity, and fixture fidelity | 60% | 95% | E2E-01, E2E-03 (released servers wrote the data) | The packaged desktop app was not installed over an older one; unusual stored runs of long use were not made | A packaged in-place update on a clean computer |
| Failure, edge-case, lifecycle, and recovery evidence | 80% | 95% | E2E-01 (restarts, second start), E2E-02, E2E-03, E2E-04, E2E-05 | A first start interrupted while the ten run was not tried; they are unchanged by this ticket | — |
| User-surface, browser, and desktop-shell confidence | 80% | 96% | WEB-01, REU-05 | Electron shell not run; no shell behavior changed | — |
| Durable regression coverage quality and relevance | 90% | 95% | E2E-01/02 test (run twice from nothing), REU-02, E2E-05 | The new test needs a built v1.5.14, so no default run includes it; AC-007 and the host case are one-time probes | A pipeline job that builds v1.5.14, if the user wants one |

- Overall post-repository confidence: 74% (repository evidence only: no data written by a released build yet)
- Overall final confidence: 96%
- Calculation method: simple average of the seven categories
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: no in-place update of the packaged desktop app; stored data of long real use (unusual or damaged runs) was not made. Accepted by the design, not tested as a fault: an install at v1.5.14 or later whose removed migration had `FAILED` keeps that part unconverted; v1.5.21 still offers the retry

## Broader Validation Decision (Mandatory)

- Decision: `Required`
- Execution mode: `Lifecycle` (released builds, restarts, two nodes) and `Browser`
- Confidence gap or residual risk it addresses, and the expected gain: the repository suites use data in today's shape; only data a released build wrote shows that no current reader needs a removed migration (E2E-01 to E2E-03). The web app on an upgraded node shows that the pages that had a waiting state work (WEB-01).
- Browser validation needed, and why or why not: needed once; AC-005 names the web app, and the web probes of the implementation did not run on upgraded data.
- If `Not Required`: `N/A`
- If `Blocked`: `N/A`

## Desktop Application Validation (When Applicable)

- Approach executed, and any deviation from the investigation's plan: web-equivalent pages in a browser (ENV-3); no shell behavior changed.
- Cases proving web-equivalent behavior, and cases proving shell-specific or lifecycle behavior: WEB-01; lifecycle E2E-01, E2E-03, E2E-04.
- Effect on any already-running desktop application: `None`
- Behavior not directly proven and its confidence consequence: the packaged desktop app was not installed over an older one. The migration code it runs is the server's, proven on the built server.

## Persisted-Data Transition Checks (When Applicable)

- Approved persisted-data decision: the removed migrations are retired; data from v1.5.14 or later is used by current readers after the ten kept migrations; older data is opened once with v1.5.21.
- Representative existing data used: written by released v1.5.14 and v1.5.12 servers through their own APIs.
- Approved transition followed without an unnecessary migration: `Yes`
- Cases proving the outcome: E2E-01, E2E-02, E2E-03; REU-02 and REU-03 (the ten kept migrations).
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: `No`
- Residual untested persisted-data risk: data shapes that only long real use produces (damaged or unusual stored runs) were not made; an install older than v1.5.14 updated directly is outside the supported path.

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No` — the new test proves the supported update path, with no compatibility code under it
- If compatibility-related invalid scope was observed, reroute classification used: `N/A`
- Upstream recipient notified: `N/A`

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `Yes`

| Path / Test | Change | Case IDs | For A Removal |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/app-data-migrations/oldest-supported-version-upgrade.e2e.test.ts` | Added (gated: `OLDEST_SUPPORTED_BASE_APP=<v1.5.14 dist/app.js>`; skipped without it) | E2E-01, E2E-02 | — |

- Added or updated paths attached for proportional test-code review: `Yes`
- Diff or repository evidence supplied for removed paths: `N/A`

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Model providers (LM Studio, OpenAI-compatible) | Test-owned HTTP stand-in | Deterministic replies and tool calls; no keys needed | None for this change: model providers are not touched |
| Antigravity CLI | `tests/fixtures/agy-failure-cli.mjs` | Same | Same |
| Broken old data behind a `FAILED` ledger row (AC-006) | Two ledger statuses set by SQL in the test-owned database | Producing a real failed migration needs damaged data | Only the two status values are made; the rows themselves are the released build's |
| Two computers | Two servers on loopback | One machine | Network transport between machines is not changed by this ticket |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Servers, standalone hosts and scripted models of every case | Yes | Stopped by the tests and probes | Done |
| WEB-01 stack (model stub, two nodes, Nuxt dev server) | Yes | Stopped as one task | Done |
| Scratch test folder `tests/e2e/zz-api204-scratch/` | Yes | Removed after E2E-03 and E2E-04; sources kept as `.ts.txt` evidence | Done |
| Data folders kept from E2E-01 for WEB-01 | Yes | Removed | Done |
| Released builds, logs and scripts under `/private/tmp/api204*` | Yes | Removed | Done |
| Application packages built for E2E-05 and INT-01 (`autobyteus-application-frontend-sdk/dist`, `autobyteus-application-devkit/dist`, `applications/brief-studio/dist`) | Yes | Removed | Done |
| `autobyteus-application-backend-sdk/dist`, `autobyteus-application-sdk-contracts/dist` (present before this run) | No | Left as found, not committed | Done |
| Temporary `HOME` folders of the runs | Yes | Removed by the run scripts; the one of the WEB-01 web stack holds only a cache and could not be told apart from other runs' `tmp.*` folders, so it was left | Left (one small folder) |
| The user's running AutoByteus app and data | No | Not touched | Done |

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk: `None`
- Evidence decisions requested: `None`
- Preliminary classification and recommended owner (on `Fail`): `N/A`
- Next recipient from `get_handoff_rules`: the code reviewer, for the proportional test-code review
- Notes: Observation, not from this ticket: after updating from v1.5.14 the paired peer is listed with `paired: false` until the two nodes pair again (kept migration `20261201_peers_to_node_keys`, released in v1.5.21); delegation and Memory Sync work after pairing again (E2E-01)
