# API/E2E Execution Coverage Report — autobyteus-675 (ONE Model Routing switch)

The run record and the result. The plan is `api-e2e-coverage-investigation.md`; the history is `api-e2e-revision-record.md`.

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `API-REV-001`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: round 1, the implementation engineer's direct handoff (IR-001), Medium/Low
- Prior round reviewed: none
- Deviations from the investigation's plan, and why:
  - API-04 step 1 used the released app's own Settings page (over its control endpoint) instead of GraphQL: v1.5.15-beta.4 refuses GraphQL without its owner credential (`NODE_CREDENTIAL_REQUIRED`), and the isolated-app tool has no credential option. The page is the user's real path, so the data is the same.
  - API-04 step 2 ran twice: the first start inherited this shell's `DATABASE_URL` (see Temporary Methods And Cleanup).
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/one-model-routing-switch/tickets/in-progress/one-model-routing-switch/evidence/api-e2e/`

## Routing Classification

- Task size: `Medium`
- Architectural risk: `Low`
- Input route: `Direct Low-Risk`
- Successful-output route: `Delivery`
- Proportional test-code review decision: `Not Required — direct low-risk route`

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | `e788e74172` (code = `ac3008af04`); API-02 with the test change committed as `b95d82451a` | macOS 26 arm64, Node 22.23.1 | this worktree's built server `dist/app.js`; scripted Codex app-server, LM Studio model, AGY CLI | `env -i PATH HOME=<real temp> TMPDIR USER`; test-owned data roots |
| ENV-2 | `b95d82451a` | same | ENV-1 + live Claude Agent SDK (router `haiku`) | node reads the test vault (`provider.anthropic.api-key`), `CLAUDE_AGENT_SDK_AUTH_MODE=api-key`, throwaway HOME |
| ENV-3 | released v1.5.15-beta.4 → `e788e74172` build | same | `/Applications/AutoByteus.app` 1.5.15-beta.4 as an isolated instance; then this build's `dist/app.js` | owned data root `/private/tmp/api675/b4-root` (removed after) |
| ENV-4 | `e788e74172` | same | two built servers, Nuxt frontend, headless Chrome (decisions probe) | probe-owned temp roots, scripted AGY router |
| ENV-5 | `b95d82451a` | same | fresh `git clone --no-local`, `pnpm install --frozen-lockfile`, unsigned `build:electron:mac -- --arm64` | temp HOME (empty pnpm store) |

## Cases

| Case ID | Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-00 | all | typecheck/build/codegen; focused unit; UL 14/14 and peer 2/2; web suite and guards; rendered page | Reused: IMP-11, IMP-12, IMP-13, IMP-14, IMP-07 | (their rows) | Pass | (implementation evidence) | (their rows) | IMP-11…14 ran on `ac3008af04`; `git diff --name-only ac3008af04 e788e74172` lists only ticket files. IMP-07 ran on an older base, but the page's files are unchanged since; API-05 re-rendered the page on the final base |
| API-01 | W5/W6 (required input), regression | whole server unit and integration suites | `env -i … pnpm -C autobyteus-server-ts test:unit`; `test:integration:prepare`, `test:integration` | ENV-1 | Pass | `API-01-server-unit-integration.log` | "Test Files  1126 passed \| 5 skipped (1131)", "Tests  9380 passed"; "Test Files  95 passed \| 21 skipped (116)", "Tests  546 passed" | `LaunchUsabilityCheck.check` gained a required `exhaustion` input; no stale construction anywhere |
| API-02 | W1–W6, W8, W9 status | built server, scripted runtimes | `env -i PATH HOME TMPDIR USER RUN_USAGE_LIMIT_SWITCH_E2E=1 pnpm exec vitest run tests/e2e/run-events/usage-limit-switch-built-server.e2e.test.ts --no-watch` (with the stored old key in the node's `.env`, UL-15 new) | ENV-1 | Pass | `API-02-usage-limit-built-server.log`, `API-02-usage-limit-built-server-receipt.json` | "Tests  15 passed \| 1 skipped (16)"; receipt `UL-15.listed` {value "false", description "Custom user-defined setting", isDeletable true}; `switches` 10 records (agent_history, node_fallback, model_router) all with the key present | the server typecheck stays at its baseline (971 in 298 files) |
| API-03 | W2 (router text, live) | built server, real Claude router | `… RUN_USAGE_LIMIT_SWITCH_LIVE_ROUTER=1 AUTOBYTEUS_TEST_VAULT=~/.autobyteus-test/vault … -t UL-16` | ENV-2 | Pass | `API-03-live-router-UL-16.log`, `API-03-live-router-UL-16-receipt.json` | "Tests  1 passed \| 15 skipped (16)"; `records[0]` chosenBy "model_router", to claude_agent_sdk/sonnet, routerFailure null; record at − event at = 10.6 s; `routerConversation` names only `submit_runtime_switch` | Observation: the router chose a capable model on another runtime, not the AutoByteus fixture model the agent had used before, which the text's step 2 ranks first. See Residual risks |
| API-04 | W8, persisted data | released v1.5.15-beta.4 data → this build | 1) isolated beta.4, its own Settings → Model Routing: usage-limit switch off, Model Routing on; 2) stop; 3) this build's `dist/app.js` on the same `server-data` (`env -i`, allowlisted env): status, settings, the old mutation, `deleteServerSetting` | ENV-3 | Pass | `API-04-beta4-upgrade/README.md`, `b4-ui-seed.json`, `beta4-env-after-seed.txt`, `upgrade.json`, `upgrade-server.log`, `migrations-*.txt`, `API-04a-beta4-page-after.png`, scripts `.mjs.txt` | `beta4-env-after-seed.txt`: "AUTOBYTEUS_USAGE_LIMIT_SWITCH_ENABLED=false"; `upgrade.json` `settingsOnStart` that key "Custom user-defined setting", isDeletable true; `statusOnStart.enabled` true, no `usageLimitSwitchEnabled`; `oldMutationRefused` "Cannot query field \"setUsageLimitSwitchEnabled\""; `envAfterDelete` only the Model Routing line | Prisma 27 → 27; app-data records 72 → 73 = autobyteus-677's base migration (this ticket adds none) |
| API-05 | W9 | real stack, headless Chrome | `env -i … pnpm -C autobyteus-web test:e2e:model-routing-decisions -- --output-dir=<dir>` | ENV-4 | Pass | `API-05-decisions-probe/API-05-decisions-probe.log`, `result.json`, `MRD-01-setup.png`, `MRD-06-decisions-zh-CN.png` | "Model Routing decisions probe: Pass" (8 cases); `observations.oneSwitch` {"switches":1,"usageLimitRow":0, statusKeys without usageLimitSwitchEnabled}; screenshot: one switch, the on/off description | |
| API-06 | removed GraphQL operation | demo operation coverage | `NUXT_TEST=true pnpm -C autobyteus-web exec vitest run scripts/__tests__/mobileBuildChecks.spec.ts`; `autobyteus-ios/scripts/prepare-demo-web.sh --build` | ENV-1 (spec), ENV-5 (demo build, in the API-07 clone) | Pass | `API-06-demo-operation-coverage.log` | "Tests  8 passed (8)"; "The demo answers all 266 compiled operations (handled or listed as unreachable)." | `unreachable-operations.json` lost the removed mutation's entry; no stale entry is reported |
| API-07 | build inputs (`generated/graphql.ts`) | fresh-start desktop build | `API-07-fresh-build.sh.txt` (clone `--no-local` of `b95d82451a`, frozen install, unsigned `build:electron:mac -- --arm64`, Verify bundled Prisma ARM64, Verify packaged terminal runtime ARM64 with the spawn probe) | ENV-5 | Pass | `API-07-fresh-start-build.log`, `API-07-fresh-build.sh.txt` | "build exit 0", "prisma ok", "[terminal-runtime] ok: node-pty spawn probe", no line under "tracked changes after the build"; "[typecheck] PASS" | Signing, notarization, the signing-policy check and other OS jobs need the runner: Not Tested (no change to them) |
| API-08 | W7, resolver | built server, scripted AGY router | `env -i … RUN_AGY_FAILURE_E2E=1 ANTIGRAVITY_CLI_COMMAND=<fixture> pnpm -C autobyteus-server-ts exec vitest run tests/e2e/model-routing/model-routing-delegation.e2e.test.ts --no-watch` | ENV-1 | Pass | `API-08-model-routing-delegation-e2e.log`, `API-08-model-routing-delegation-receipt.json` | "Tests  9 passed (9)"; MR-01 routing off; MR-05 blocked default skipped while on, used while off | |

## Acceptance-Criteria Proof

The requirements carry decisions, not numbered ACs; the design's Data Contract Validation rows W1…W9 and the Task's Done-when are the criteria (coverage investigation, Current Requirement And Design Basis).

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| W1 off: a usage limit leaves the run in Error, nothing published, remembered or switched | Yes | API-02 (UL-07), API-00 (detector unit) | Proven | — |
| W2 on, router set: the router answers with `submit_runtime_switch` within 40 s; `chosenBy: model_router` | Yes | API-02 (UL-03, scripted router), API-03 (UL-16, live Claude router, 10.6 s) | Proven | — |
| W3 on, router silent: history after 40 s, router failure recorded | Yes | API-02 (UL-14) | Proven | — |
| W4 on, no router: history / node decide | Yes | API-02 (UL-01, 02, 04, 05, 06, 08…12) | Proven | — |
| W5 off: a delegation's remembered-exhausted default starts on it | Yes | API-02 (UL-13), API-00 (resolver W5 unit), API-01 | Proven | — |
| W6 on: exhausted default skipped → history / node | Yes | API-02 (UL-06, UL-11), API-08 (MR-05 blocked default while on/off) | Proven | — |
| W7 on: no default → the router (autobyteus-32) | Yes | API-08 (MR-02…04, 06, 09) | Proven | — |
| W8 a stored `AUTOBYTEUS_USAGE_LIMIT_SWITCH_ENABLED=false`: read by nothing, listed as custom and deletable, switching follows Model Routing | Yes | API-02 (UL-15 + every "on" switch with the key in `.env`), API-04 (data written by the released beta.4) | Proven | — |
| W9 one switch on the page, on/off explained (en, zh-CN); status and GraphQL without the old field and mutation | Yes | API-05 (MRD-01), API-04 (`oldMutationRefused`, status keys), API-02 (`beforeAll`), API-00 (IMP-07 zh-CN and 390 px; IMP-14 web suite), API-06 | Proven | — |
| The router's template: the tool and the "Switch requests" section | Yes | API-02 (UL-03: "## Switch requests" in the router's instructions), API-03 (a real model follows it), API-00 (`model-router-tools.test.ts`) | Proven | — |
| Release build with the removed operation and generated types | Yes | API-07, API-06 | Proven | — |
| "The founder approved the router text (delegated) and the 'off' behaviour" | No (decision record) | requirements DEC-001, DEC-005 | Not a test item | — |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 95% | 97% | API-00…08: every W row has a direct built-server or real-stack case | none material | — |
| Changed-boundary execution directness | 95% | 97% | built servers through GraphQL/WebSocket (API-02, 08), real router run on a real runtime (API-03), released data (API-04) | — | — |
| Cross-boundary integration realism and mock gap | 90% | 95% | scripted Codex/LM Studio/AGY for the limits (no real runtime limit can be forced on demand); the router live on Claude in API-03 | a real runtime's own usage-limit error is scripted (the fixture replays Codex's three terminal errors) | — (forcing a real usage limit is not feasible) |
| Environment, configuration, identity, and fixture fidelity | 90% | 96% | `env -i` everywhere; the stored key written by a released build (API-04); fresh-start build (API-07) | — | — |
| Failure, edge-case, lifecycle, and recovery evidence | 95% | 95% | router silent (UL-14), nothing usable (UL-05), not quiet (UL-10), restart (UL-04), router CLI death (MR-09), delete of the stale key (API-04) | the live router's preference order (Residual risks) | more live runs with history-preferring setups |
| User-surface, browser, and desktop-shell confidence | 90% | 95% | MRD-01 on the final base; IMP-07 (zh-CN, 390 px); the desktop build packages (API-07) | the packaged app was not launched (no shell change in this ticket) | — |
| Durable regression coverage quality and relevance | 95% | 96% | UL file now pins W8 for every case and has a gated live case; UL-03/07/13/14 (implementation) | — | — |

- Overall post-repository confidence: 93%
- Overall final confidence: 96%
- Calculation method: simple average of the seven final category scores (97, 97, 95, 96, 95, 95, 96 → 95.9).
- Every critical acceptance criterion directly proven: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks:
  - Live router preference (API-03): with the agent's history on AutoByteus (the scripted fixture model) and Codex exhausted, the live Claude haiku router chose `claude_agent_sdk / sonnet` ("a capable writing model on a different, available runtime"), not the runtime this agent used before, which step 2 of the new text ranks first. The choice was valid (from the usable list, within the budget, reasoned). The fixture model's name ("usage-limit-fixture") may have made it look unsuitable, so one run does not show the text is weak. Recorded for the Solution Designer, who owns the text (DEC-005). Not a failure of any criterion.
  - Known Risks carried from the handoff (not test gaps): with the switch on, a default the runtime's own report shows blocked is skipped as `blocked`, not exhausted (646's behaviour); Antigravity's backend limits read after a terminal error still runs while off. Both are for the Solution Designer.

## Broader Validation Decision (Mandatory)

- Decision: `Required` (ran)
- Execution mode: `Live API` (API-03), `Lifecycle` (API-04 released data → this build), `Browser` (API-05), `Other` (API-07 fresh-start build)
- Confidence gap it addresses: whether a real model follows the new router text within the budget; whether a released node's stored opt-out is really ignored; the page on the final base; the release build with changed generated types.
- Browser validation needed: yes, on the real stack (API-05): the page lost a row and changed its description.

## Desktop Application Validation

- Approach: no Electron shell code changed; the desktop build was proven by the fresh-start build (API-07). The page is web-equivalent and was checked in a browser on a real stack (API-05). The released desktop app was used only as an isolated instance to write W8's data (API-04).
- Effect on any already-running desktop application: none. The isolated instance had its own ports and data root; the user's app and data were not touched (see the incident below: the real database was reached only by a refused Prisma call).

## Persisted-Data Transition Checks

- Approved persisted-data decision: `Directly Usable — No Migration` (the `.env` line is left as text; DEC-004).
- Representative existing data used: a data root written by the released v1.5.15-beta.4, the usage-limit switch turned off and Model Routing on through its own Settings page (API-04); a synthesized `.env` line in the durable e2e (API-02).
- Approved transition followed without an unnecessary migration: `Yes` (Prisma 27 → 27; the one new app-data record is autobyteus-677's base migration).
- Cases: API-04, API-02 (UL-15).
- Version-specific runtime branch or compatibility fallback observed: `No` (nothing reads the key).
- Residual risk: none.

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce or tolerate backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added only for compatibility behavior: `No` (UL-15 pins that the old key is ignored, which is the approved behaviour)

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added or updated this round: `Yes`

| Path / Test | Change | Case IDs | For A Removal |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/run-events/usage-limit-switch-built-server.e2e.test.ts`: the node's `.env` keeps `AUTOBYTEUS_USAGE_LIMIT_SWITCH_ENABLED=false`; UL-15 (settings listing); UL-16 (gated live router) | Updated / Added | API-02, API-03 | — |

- Added or updated paths attached for proportional test-code review: `Not Applicable` (direct low-risk route); commit `b95d82451a`.

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Codex usage limit | `codex-usage-limit-app-server.mjs` (scripted app-server replaying Codex's terminal errors and limits read) | a real usage limit cannot be reached on demand | the real Codex error shape is the fixture's (646 recorded it from real Codex) |
| AutoByteus model, AGY CLI | scripted LM Studio server, `agy-failure-cli.mjs` | deterministic, no inference | none for this change |
| Router model (API-02, API-05, API-08) | scripted | determinism; API-03 uses a real Claude router | — |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Isolated v1.5.15-beta.4 instance `iso-50897-9d10`, data root `/private/tmp/api675/b4-root` | Yes | `isolated-app stop`; root removed after the evidence was copied | Done |
| Instance `iso-62641-58dd` (`/private/tmp/t4r1`) | No | left alone | — |
| E2E/probe nodes, Nuxt frontend, Chrome | Yes (by the suites) | suites' own teardown; no process left (`ps`) | Done |
| Fresh clone `/private/tmp/api675/fresh` and temp HOMEs | Yes | removed | Done |
| `applications/brief-studio/dist`, `autobyteus-application-devkit/dist`, `autobyteus-application-frontend-sdk/dist` (from `test:integration:prepare`) | Yes | removed; the two `dist` folders untracked before this run were left | Done |
| Incident, API-04 step 2, first attempt | Yes | — | The probe started this build with this shell's environment minus `AUTOBYTEUS_*`, so it inherited the shell's `DATABASE_URL`, which names the real node's database (`~/.autobyteus/server-data/db/production.db`). Prisma `migrate deploy` failed at its first step ("database is locked", `sql_migration_persistence::initialize`) and the server exited before any other startup step; its data dir was the test root. Nothing was applied, and both builds have the same 27 Prisma migrations, so there was nothing to apply. The script now builds the child environment from an allowlist and runs under `env -i`; the evidence is from the corrected run. My lessons file records the rule. |

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk: `None`
- Evidence decisions requested: `None`
- Next recipient from `get_handoff_rules`: Delivery Engineer (direct low-risk route)
- Notes: the residual risks above (live router preference; the handoff's two Known Risks) are for the Solution Designer through delivery. W8 is a behaviour change for nodes that had turned the old switch off with Model Routing on; it belongs in the release notes (DEC-004).
