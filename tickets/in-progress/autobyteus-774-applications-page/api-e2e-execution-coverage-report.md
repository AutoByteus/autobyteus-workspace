# API/E2E Execution Coverage Report — autobyteus-774

The run record and the result. The plan is `api-e2e-coverage-investigation.md`; the history is `api-e2e-revision-record.md`.

## Round

- Coverage investigation: `tickets/in-progress/autobyteus-774-applications-page/api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `API-REV-001`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: round 1, `/code_reviewer` CRR-001 Pass (Full Review, score 9.8/10; range `f527ea0a18..01d0276b97`, review docs `1c7177b39f`, code `19d767ec23`)
- Prior round reviewed: N/A
- Base merged since the prior round: `No`
- Deviations from the investigation's plan, and why: API-04 runs on the scripted Codex app-server, not the scripted AGY (the AGY is refused by credential readiness: AF-API-01). The round ended at API-06's product Fail, so API-01, API-02, API-03, API-05, API-07 and API-08 are `Next Round`; API-02 and API-03 are rewritten and pass `node --check`.
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-774-applications-page/tickets/in-progress/autobyteus-774-applications-page/evidence/api-e2e/` (on branch `codex/autobyteus-774-api-e2e`; the handoff names the commit)

## Routing Classification

- Task size: `Large`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: `Required` (on Pass; this round is a Fail and asks for failure-origin review)

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter (data, identity, locale, viewport) |
| --- | --- | --- | --- | --- |
| ENV-1 | `1c7177b39f` (code `19d767ec23`) + this branch's test edits, own clone `/private/tmp/api774/wt` (`git clone --no-local`) | macOS (darwin arm64), load 20–50 | Node v22.23.1; frozen install; `autobyteus-server-ts` built from the clone | QR-003: every command under `scripts/cleanenv.sh` = `env -i` with PATH, HOME=<own resolved temp folder> (`home-api04`, `home-api06`, `home-ctl`, `home-check`), TMPDIR, USER, LOGNAME, LANG=en_US.UTF-8, PLAYWRIGHT_BROWSERS_PATH; no `AUTOBYTEUS_*`, `DB_NAME`, `DATABASE_URL`, `ENABLE_*` or provider keys inherited. The suites' own servers start from `createSanitizedTestEnvironment` on test-owned runtime roots. Never the user's nodes or `~/.autobyteus` |

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-R01 | all (unit, spec, integration, typecheck layers) | repository suites | Reused: implementation checks IMP-01..09, IMP-11..13 (`implementation-handoff.md` › Checks Run) | — | Pass (Reused) | `evidence/IMP-*` | each log's summary line | Ran on `ff42dd316c`..`19d767ec23`; code unchanged since |
| API-04 | UC-014; AC-013, AC-015, AC-016, AC-017; walks (a)–(c) | built server; the app's backend starts its team; the node's team run record | `cleanenv.sh home-api04 -- APPLICATION_LAUNCH_SETTINGS_EVIDENCE_DIR=… pnpm -C autobyteus-server-ts exec vitest run tests/e2e/applications/application-launch-settings.e2e.test.ts --no-watch` | ENV-1 | Pass | `API-04/run4.log`, `API-04/application-launch-settings-receipt.json`, `API-04/application-launch-settings-server.log`; control `API-04/control-realign-agent.log`; first refused run `API-04/run1.log` | `Tests  5 passed (5)`; control: `1 failed | 4 passed`, LS-04 | Durable (new). LS-01 old-key package imports, defaults saved and Reset; LS-02 member Thinking and team defaults; LS-03 walk (c) after an app update; LS-04 realignment (B dropped, C follows, A keeps its model; A's agent changed → follows); LS-05 an old row naming a shared team → own team. Control: realignment without the agent-identity check in dist fails LS-04 only (dist restored, `cmp`). Runs 1–3 were refused by AF-API-01 and led to the Codex app-server switch |
| API-06 | all server behavior | whole server E2E | `cleanenv.sh home-api06 -- pnpm test:e2e` (from the clone root) | ENV-1 | **Fail** | `API-06/whole-server-e2e.log`, `API-06/failures-excerpt.txt`, `API-06/control-required-skip.log` | `Test Files  6 failed | 147 passed | 195 skipped (348)`; every failure: `Credential readiness is unsupported for model runtime 'antigravity_cli'` (standalone: `Application setup is required: configuration-probe/slot:probeTeam: Not signed in on this node. Run \`agy\` to sign in.`); control: `Tests  5 passed (5)` | AF-API-01. Failing files: `application-configuration` (API-24), `application-run-deletion` (ARD-01..04), `application-run-control` (ARC-01..06; 03–06 follow from 01–02's refused launch), `application-run-request`, `application-runs-outside-collaboration` (setup), `standalone-application-configuration` (setup). Control: in dist `application-launch-configuration-service.js` the readiness loop given no slot (what base did for slots without `required`): run-deletion 4/4 and run-request 1/1 pass; dist restored, `cmp` identical |
| API-09 | AC-011 | docs and localization | `rg -F` of `ENABLE_APPLICATIONS`, `applications-feature-toggle`, `Settings → Applications`, `section=applications`, `Applications is off`, `applicationsCapability`, `setApplicationsEnabled`, `ApplicationsManager` (excluding `tickets/`, tests, build output) | ENV-1 | Pass | `API-09/ac011-search.log` | only `tickets/done` records, old evidence logs, "retired/gone" statements and code comments | `autobyteus-server-ts/docs/modules/applications.md:299` "an existing `.env` line is left untouched" is CR-004 (Low, known) |
| API-10 | — | my test edits | `cleanenv.sh home-check -- pnpm -C autobyteus-server-ts typecheck`; `node --check` of the three probes | ENV-1 | Pass | `API-10/typecheck.log` | `production errors: 0; test-file errors: 869 in 283 files (baseline 869 in 283 files)`; `node --check OK` ×3 | No error in the new E2E file |
| API-01 | removed capability (other ticket's probe) | browser probe | `projects-feature-probe.mjs` rewritten; not run | — | Next Round | — | — | Waits for the AF-API-01 fix (a product Fail ends the round) |
| API-02 | UC-001..UC-010, UC-012; AC-001..AC-010 | browser on a real node + signed loopback list | `application-listing-probe.mjs` rewritten (P01–P14: retired `.env` line removed at start and refused, no process and no list fetch at start, one fetch on owner open, Install/Info/Open, Update and failed update, needs-newer/not-listed, unreachable/unverified, Remove with data kept, file warning/Replace/refused, folder/bad path/Reload/Remove, Settings, phone-credential window, a window that needs connecting sends no owner request, zh-CN, restart with `true`); not run | — | Next Round | — | — | Waits for the AF-API-01 fix |
| API-03 | UC-014; AC-013, AC-014, AC-015, AC-017, AC-018 | browser on a real node, scripted Codex | `application-setup-without-default-runtime-probe.mjs` rewritten (S01–S04); not run | — | Next Round | — | — | Waits for the AF-API-01 fix |
| API-05 | UC-011 (running-apps socket always on) | 11 edited fixture probes + header/links probes | not run | — | Next Round | — | — | Waits for the AF-API-01 fix |
| API-07 | packaging | fresh clone, desktop build job | not run | — | Next Round | — | — | Run alone after the fix |
| API-08 | SDK/devkit | fresh clone, SDK `verify` job | not run | — | Next Round | — | — | Run alone after the fix |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | Notes |
| --- | --- | --- | --- | --- |
| AC-001..AC-010 | Yes | API-R01 (specs, unit); API-02 planned | Not Proven (Next Round) | Browser proof waits for the next round |
| AC-011 | No | API-09 | Proven | CR-004 wording known |
| AC-012 | No | API-R01 (IMP-03 mobile gate spec) | Proven (Reused) | |
| AC-013 | Yes | API-04 (LS-01..03), API-R01; API-03 planned | Node side Proven; UI Not Proven (Next Round) | |
| AC-014, AC-018 | Yes | API-R01; API-03 planned | Not Proven in a browser (Next Round) | |
| AC-015, AC-016 | Yes | API-04 (LS-01, LS-05) | Proven (node) | **AC-016's "Every shipped app: unchanged behavior" holds** (shipped apps declared `required: true`); packages without `required` now lose the skip: AF-API-01 |
| AC-017 | Yes | API-04 (LS-04) + control | Proven (node); UI Next Round | |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 60% | 60% | API-04, API-09, API-R01 | AC-001..010, 014, 018 have no browser proof yet | API-02, API-03 next round |
| Changed-boundary execution directness | 70% | 70% | API-04 drives the real launch | the page and panel not driven | probes |
| Cross-boundary integration realism and mock gap | 70% | 70% | built server, app backend, run record | browser ↔ node not run | probes |
| Environment, configuration, identity, and fixture fidelity | 90% | 90% | clean env everywhere, own HOMEs | — | — |
| Failure, edge-case, lifecycle, and recovery evidence | 50% | 50% | API-06 Fail with a control | 6 server E2E files red | the fix, then a rerun |
| User-surface, browser, and desktop-shell confidence | 30% | 30% | API-R01 specs only | no probe ran | API-02, API-03, API-05, API-07 |
| Durable regression coverage quality and relevance | 85% | 85% | API-04 new, with a control; probes rewritten | probes unexecuted | run them |

- Overall post-repository confidence: 65%
- Overall final confidence: 65%
- Calculation method: simple average
- Every critical acceptance criterion directly proven: `No`
- Any final applicable category below `90%`: `Yes` — all but fidelity
- Default final confidence target of `95%` met: `No`
- Confidence-limiting residual risks: AF-API-01; the browser cases not yet run

## Broader Validation Decision (Mandatory)

- Decision: `Required`
- Execution mode: `Browser` (API-02, API-03, API-05), `Other` (fresh-start builds API-07, API-08)
- Confidence gap: the page, Settings and Configure panel are proven only by specs
- Browser validation needed: yes, the whole user surface changed
- Status: not run this round (product Fail ends the round); the probes are written

## Persisted-Data Transition Checks

- Approved decisions: `.env` `ENABLE_APPLICATIONS` removed at start and refused; saved rows' `resource_ref_json` ignored; member profiles realigned
- Representative existing data used: an old row naming a shared team and members that no longer exist (API-04 LS-05, made with a SQL UPDATE of the stored row); a package entry with every retired key (LS-01)
- Approved transition followed without an unnecessary migration: `Yes`
- `.env` removal at start: in API-02 (next round)
- Version-specific runtime branch or fallback observed: `No`

## Compatibility / Legacy Scope Check

- Requirements/design introduce backward compatibility in scope: `No` (the old-key reader tolerance is the approved general reader policy)
- Compatibility-only behavior observed: `No`
- Durable coverage retained only for compatibility: `No`

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage changed this round: `Yes`

| Path / Test | Change | Case IDs | Notes |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/applications/application-launch-settings.e2e.test.ts` | Added | API-04 | 5 cases, scripted Codex app-server |
| `autobyteus-web/tests/e2e/application-listing-probe.mjs` | Updated (rewritten) | API-02 | Settings → Applications journey replaced by the Applications page journey; children get an allowlisted environment (QR-003, FU-003 for this probe) |
| `autobyteus-web/tests/e2e/application-setup-without-default-runtime-probe.mjs` | Updated (rewritten) | API-03 | the stubbed chooser-era views replaced by the real panel on a scripted Codex node |
| `autobyteus-web/tests/e2e/projects-feature-probe.mjs` | Updated | API-01 | `applicationsCapability` query and `applications-feature-toggle` wait removed |

- Paths attached for test-code review: `Not Applicable` this round (Fail)

## Dependencies Mocked Or Emulated

| Dependency | Method | Why | Limitation |
| --- | --- | --- | --- |
| Codex CLI | `tests/fixtures/agent-runtimes-fake-cli.mjs` linked as `codex` (API-04) | no account or model in tests | Thinking values: one effort (`medium`) |
| Antigravity CLI | `tests/fixtures/agy-failure-cli.mjs` (existing suites) | same | refused by credential readiness: AF-API-01 |

## Temporary Methods And Cleanup

| Item | Owned | Cleanup Action | Result |
| --- | --- | --- | --- |
| dist control edits (`application-launch-override-normalizer.js`, `application-launch-configuration-service.js`) | Yes | restored from backups | `cmp` identical both times |
| clone, HOMEs, raw evidence under `/private/tmp/api774` | Yes | removed by exact name after this handoff's commit is fetched | see the revision record |
| suite runtime roots | Yes (the suites') | the suites remove them | — |

## Preliminary Classification (On `Fail`)

- **Design Impact** (preliminary). Retiring `required` makes readiness check every slot (`application-launch-configuration-service.ts:109-122`; base checked only `slot.required`, and a slot without the key read `null`). Credential readiness answers `unsupported` for `antigravity_cli` and `grok_build` (`application-provider-credential-readiness-adapter.ts:104-106,151-155`, unchanged since autobyteus-55), which counts as not runnable. So an application whose own agent or team runs on Antigravity or Grok can never start or be served by the standalone host, even when that runtime is signed in. Six server E2E files built on the scripted AGY fail. The design walk did not cover these runtimes.
- The founder, in this session (2026-12-11), on the cause: `required` was never needed. Every application defines its own agent or agent team. The owner sets the runtime in Configure before running. So the flag stays retired, and the fix belongs in the readiness check for these runtimes. The options: read Antigravity/Grok sign-in as Codex and Claude do (Settings → Agent Runtimes already shows it), or let "cannot tell" not block.
- Not a test-only fix: the six files need the scripted AGY's `HOLD_TURN`, `ECHO_INPUT` and `CALL_TOOL`, which the scripted Codex does not offer.

## Latest Authoritative Result

- Result: `Fail`
- Criteria not proven: AC-001..AC-010, AC-014, AC-018 (browser, Next Round); AC-013 and AC-017 in the UI (Next Round)
- Evidence decisions requested: `None`
- Preliminary classification and recommended owner: `Design Impact` → failure-origin review by `code_reviewer`; likely `solution_designer` for the readiness rule
- Next recipient from `get_handoff_rules`: see the handoff
- Notes: reuse API-04, API-09 and API-10 next round unless the fix touches the launch configuration service; rerun API-06's failing files, then the browser cases and the fresh-start builds.
