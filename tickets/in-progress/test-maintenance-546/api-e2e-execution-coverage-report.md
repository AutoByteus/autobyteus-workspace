# API/E2E Execution Coverage Report — test-maintenance-546, Round A

## Round

- Coverage investigation: `tickets/in-progress/test-maintenance-546/api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `tickets/in-progress/test-maintenance-546/api-e2e-revision-record.md`, `API-REV-002`
- Test progress log: `tickets/in-progress/test-maintenance-546/api-e2e-test-progress.md`
- Round and trigger: round 2 (Round A re-validation of A15 on the merged state); implementation handoff IR-003, the Local Fix delivery asked for in DR-001 (direct route, Medium/Low). Round 1 was API-REV-001 (IR-002).
- Prior round reviewed: API-REV-001. Its cases still stand for the merged head. Delivery reran them by impact on `2da617c87d` (DR-001), and IR-003 changes only `github-skill-sources-probe.mjs`.
- Deviations from the investigation's plan: None.
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/test-maintenance-546/tickets/in-progress/test-maintenance-546/evidence/` (API-* files and folder; IMP-A* from implementation)

## Routing Classification

- Task size: `Medium`
- Architectural risk: `Low`
- Input route: `Direct Low-Risk`
- Successful-output route: `Delivery`
- Proportional test-code review decision: `Not Required — direct low-risk route`

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | `e27015f506` (no product source change since base `0fdf69b620`; server `dist` built from that source) | macOS 26.5.2 arm64, Node 22.23.1, load 28–56 | in-process and built servers; scripted AGY CLI | `env -i PATH HOME=<temp> TMPDIR USER` + gates `RUN_AGY_FAILURE_E2E=1 ANTIGRAVITY_CLI_COMMAND=<fixture> RUN_RESTART_REMINDER_E2E=1 RUN_ORG_CONVERSION_COST_E2E=1` |
| ENV-2 | same | same | agent shell (29 inherited `AUTOBYTEUS_*` variables of the live app) | for A1's "passes from the shell" claim |
| ENV-3 | `9c0a6257df` (delivery's merge `2da617c87d` + DR-001 docs + IR-003 probe fix) | same, load 40–68 (1-min) during the runs | built server `dist` (09:31, from the merged source), Nuxt dev frontend, Google Chrome | `env -i PATH HOME LANG TMPDIR PLAYWRIGHT_CHROME_EXECUTABLE_PATH`; fresh output dir per run |

## Cases

| Case ID | Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-R1 | AC-006 (A12–A15) | browser probes | Reused: IMP-A12, IMP-A13, IMP-A14, IMP-A15 | — | Pass (with the known L-010 and N-001..N-009 failures owned by Rounds C and B) | (handoff) | default-collapse 7/7; large-hub all but L-010 (`{"GetTeamMemberRunProjection": 2, "GetTeamMemberFileChanges": 2}`); file-preview `running after: []` after a forced stop; SIR-002 Pass; IP-03, RSW-01, WEB-002 Pass | probe code unchanged since those runs |
| API-R2 | AC-004 (A5), typechecks | screenshot spec; TS | Reused: IMP-A5, IMP-TC | — | Pass | (handoff) | (handoff) | — |
| API-R3 | AC-001 | verification table | Reused: `investigation-notes.md`, `evidence/SD-verify/` | — | Pass | (SD) | (SD) | — |
| API-01 | AC-002, AC-003, AC-007; users of the changed fixtures | server E2E | `env -i … pnpm exec vitest run` request-origin, OT, standalone containment, restart-reminder built server, `removed-skill-access-mode-history-graphql`, all 15 files of `tests/e2e/app-data-migrations/` | ENV-1 | Pass | `API-01-server/e2e.log` | `Test Files  20 passed (20)`, `Tests  59 passed \| 4 skipped (63)` (RR-11 and the live RR cases skipped by their gates); OT `(3 tests)`, request-origin `(11 tests)`, containment `(2 tests)` | includes the six fixture users the implementation did not run: `collaborators-to-delegated-runs`, `append-only-message-logs`, `agent-org-units-conversion-cost`, `removed-skill-access-mode-history-graphql` and (as all 15) the rest |
| API-01b | AC-004, fixture users (unit); A1 from the shell | unit + integration; shell environment | (1) `vitest run` watcher unit, package-auto-refresh, studio contract, the three per-migration units using `released-task-agent-layout-fixtures.ts`; (2) request-origin from the agent shell | ENV-1, ENV-2 | Pass | `API-01-server/unit-integration.log` | (1) `Test Files  6 passed (6)`, `Tests  75 passed (75)`; (2) `inherited AUTOBYTEUS_* count: 29`, `Tests  11 passed (11)` | no ENVIRONMENT/INCONCLUSIVE label fired (no timeout) |
| API-02 | AC-008 | phone case-ID guard | `pnpm -C autobyteus-web exec vitest run tests/e2e/__tests__/mobile-shell-case-ids.spec.ts` | ENV-1 | Pass | `API-02-case-ids.log` | `Tests  4 passed (4)` | — |
| API-03 | AC-005 (A7) | iOS icon set | `pnpm --dir autobyteus-web ios-icon:check`; `python3 autobyteus-ios/scripts/ios-release-contract-check.py`; `xcrun actool` (iOS 17, iPhone + iPad) | ENV-1 | Pass | `API-03-ios-icons.log` | `all 14 slots match the logo`; `iOS release contract checks passed.`; actool warnings/errors `0` | — |
| API-05 | AC-006 (A15, WEB-002 on the merged state) | real web frontend + built backend + fresh Chrome | 6 sequential runs: `env -i PATH HOME LANG TMPDIR PLAYWRIGHT_CHROME_EXECUTABLE_PATH node autobyteus-web/tests/e2e/github-skill-sources-probe.mjs <fresh dir>` on `9c0a6257df` (server `dist` built 09:31 from the merge; 0 product source files changed since) | ENV-3 | Pass | `API-05-webchat-rerun/summary.log`, `run-N.result.json`, `run-N.stdout.log` | every run `exit=0 result=Pass`, all 8 cases including `WEB-CHAT-A=Pass`; `cleanup={"browserClosed":true,"childrenStopped":true,"backendPortReleased":true,"frontendPortReleased":true,"dataRemoved":true}`; `pageErrors=0` | 6 of 6 is delivery's bar; my runs are independent of the implementation's 6 of 6 |
| API-06 | AC-006 (no loosening; the fix waits on the cause) | diff review + product code reading | IR-003 diff; `runtimeAvailabilityStore.ts` fields and `fetchRuntimeAvailability`; `ChatModelMenu.vue` `onToggle`; `useChatModelCatalog.ts` `ensureAvailability`; the other probes the handoff names | — | Pass | (this row) | see the API-06 notes below | — |
| API-04 | REQ-002..008 (no loosening) | diff review | A1 (suite owns its four `.env` settings, restores after), A2 (delegating run per kind, per `docs/modules/agent_orgs.md` "Delegation"), A4 (label at timeout; root skip; NA-3/NA-4 branch), A10 (`SERVER_OWN_PATHS` = files the ledger's own first start writes; released data still byte-checked), A12 (L-002 now expects no reload — stricter; L-010 still exactly 1/1), A14 (per-start files excluded; resumes counted since the upgrade), A15 (badge on its own agent + every badge on an internal agent) | — | Pass | (this row) | each change ties to a documented rule; no assertion widened to pass | — |

### API-06 notes (IR-003 review)

- **No assertion changed.** The diff adds one store-reading condition, two waits on it and one wait for `chat-model-list-codex_app_server`. All three clicks are the same. There is no fixed sleep: `wait` polls the condition every 100 ms and throws `Timeout: <label>` at 30 s.
- **The condition reads real fields.** `runtimeAvailabilityStore.ts` has `isLoading`, `hasFetched`, `inventoryError` and `requestsByKind[kind].status` (`'pending' | 'ready' | 'error'`). A wrong name could not pass silently: without `hasFetched`/`inventoryError` the wait times out, and without `requestsByKind`, `Object.values` throws.
- **The second wait cannot pass before the re-check starts.** `onToggle` calls `catalog.ensureAvailability()` synchronously in the click handler. `ensureAvailability` calls `fetchRuntimeAvailability(kind, true)` for each unavailable runtime before its first `await`, and that call sets `requestsByKind[kind] = { status: 'pending' }` synchronously (`runtimeAvailabilityStore.ts:47`). So when Playwright's click returns, the re-check is already pending.
- **Why the second wait is needed:** when a runtime's answer lands, the store replaces its row by removing it and appending it at the end (`runtimeAvailabilityStore.ts:61`), and the menu renders that array in order (`ChatModelMenu.vue:169`). So a re-check answer reorders the rows while the menu is open. This product behavior is recorded as FU-005; it is outside Round A, which changes tests only.
- **Other probes:** I checked the implementation's one "unguarded but safe" claim. `fresh-run-auto-approval-probe.mjs` `chooseModel` waits for "New chat model ready", which `resolveStartModel` sets only after `await catalog.ensureAvailability()` (`startModelDefaults.ts:79`). Its mock answers every `GetRuntimeAvailability` with `enabled: true` (`probe:230`), so opening the menu starts no re-check and nothing reorders. It is not affected. The other probes named in the handoff retry or wait for `chat-model-list-<runtime>` and were not rerun here.

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-R3 | Proven | — |
| AC-002 | Yes | API-01, API-01b | Proven (RR-11 skipped with the recorded reason: needs a pre-526 build) | — |
| AC-003 | Yes | API-01, API-04 | Proven | — |
| AC-004 | Yes | API-01b, API-R2 (and IMP-A4 under synthetic load) | Proven (uid-0 skips not exercised: no root run) | — |
| AC-005 | Yes | API-03, IMP-A8 | Proven | — |
| AC-006 | Yes | API-R1, API-05, API-06 | Proven for Round A. On the merged state, WEB-002 (A15) passed 6 of 6 after IR-003. L-010 → Round C (REQ-014), N-001..N-009 → Round B (REQ-015), per SR-003 | — |
| AC-007 | Yes | API-01 | Proven | — |
| AC-008 | Yes | API-02, IMP-A11 | Proven | — |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 92% | 96% | every Round A AC; independent reruns of the server suites | probes reused, not rerun | — |
| Changed-boundary execution directness | 92% | 96% | every changed server test and every user of the changed fixtures run | — | — |
| Cross-boundary integration realism and mock gap | 90% | 95% | real servers (in-process and built), clean and inherited environments | — | — |
| Environment, configuration, identity, and fixture fidelity | 92% | 95% | `env -i` and the agent shell; isolated data | uid-0 skips not run | a root container run |
| Failure, edge-case, lifecycle, and recovery evidence | 90% | 95% | forced-stop of the file-preview probe (IMP-A13); timeout labels | — | — |
| User-surface, browser, and desktop-shell confidence | 92% | 95% | probes reused (IMP-A12..A15); WEB-002 rerun 6/6 on the merged head (API-05) | the other probes not rerun by me (delivery reran them by impact in DR-001) | — |
| Durable regression coverage quality and relevance | 92% | 96% | diff review: no loosening; case-ID guard tested | — | — |

- Overall post-repository confidence: 91.4%
- Overall final confidence: 95.4% (API-REV-001: 95.0%)
- Calculation method: simple average of the seven final scores.
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `Yes` (the known L-010 and N-001..N-009 failures are owned by Rounds C and B per SR-003)
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: apart from WEB-002, the probes are reused from the implementation's runs and delivery's impact reruns. The uid-0 skips and RR-11 are not exercised.

## Broader Validation Decision (Mandatory)

- Decision: `Not Required` beyond the reruns above
- Execution mode: `None` beyond the suites
- Rationale: Round A changes only tests; the cases run the tests themselves (their real servers and environments). The browser probes ran upstream on the same code and their evidence names each result.

## Compatibility / Legacy Scope Check

- Backward compatibility introduced or tolerated: `No`; compatibility-only coverage: `No`.

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round (by API/E2E): `No` (the implementation's Round A changes are the coverage under validation)

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| AGY CLI | the repository's scripted AGY CLI | the suites' own gate | none for these tests |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Temp HOMEs, in-process and built servers, data roots | Yes | each suite's teardown; temp HOME removed | none left |
| actool output folder | Yes | removed | — |

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk: None for Round A (L-010 and N-001..N-009 are known failures owned by Rounds C and B, SR-003)
- Evidence decisions requested: None
- Preliminary classification and recommended owner: N/A
- Next recipient from `get_handoff_rules`: `/delivery_engineer`
- Notes: large-hub L-010 and file-preview N-001..N-009 are expected to fail on this branch by design. Follow-ups FU-001..FU-005 are in `follow-ups.md`. FU-005, added in this round, covers the model menu's runtime rows reordering while the menu is open. This round (API-REV-002) re-validated A15 on the merged head `9c0a6257df` for delivery, which resumes DR-001. Nothing is pushed; release only on the founder's word.
