# API/E2E Execution Coverage Report — test-maintenance-546, Round A

## Round

- Coverage investigation: `tickets/in-progress/test-maintenance-546/api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `tickets/in-progress/test-maintenance-546/api-e2e-revision-record.md`, `API-REV-001`
- Test progress log: `tickets/in-progress/test-maintenance-546/api-e2e-test-progress.md`
- Round and trigger: round 1 (Round A); implementation handoff IR-002 (direct route, Medium/Low)
- Prior round reviewed: None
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
| API-04 | REQ-002..008 (no loosening) | diff review | A1 (suite owns its four `.env` settings, restores after), A2 (delegating run per kind, per `docs/modules/agent_orgs.md` "Delegation"), A4 (label at timeout; root skip; NA-3/NA-4 branch), A10 (`SERVER_OWN_PATHS` = files the ledger's own first start writes; released data still byte-checked), A12 (L-002 now expects no reload — stricter; L-010 still exactly 1/1), A14 (per-start files excluded; resumes counted since the upgrade), A15 (badge on its own agent + every badge on an internal agent) | — | Pass | (this row) | each change ties to a documented rule; no assertion widened to pass | — |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-R3 | Proven | — |
| AC-002 | Yes | API-01, API-01b | Proven (RR-11 skipped with the recorded reason: needs a pre-526 build) | — |
| AC-003 | Yes | API-01, API-04 | Proven | — |
| AC-004 | Yes | API-01b, API-R2 (and IMP-A4 under synthetic load) | Proven (uid-0 skips not exercised: no root run) | — |
| AC-005 | Yes | API-03, IMP-A8 | Proven | — |
| AC-006 | Yes | API-R1 | Proven for Round A (L-010 → Round C, REQ-014; N-001..N-009 → Round B, REQ-015, per SR-003) | — |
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
| User-surface, browser, and desktop-shell confidence | 92% | 92% | probes reused (IMP-A12..A15) | not rerun this round | a rerun of the probes |
| Durable regression coverage quality and relevance | 92% | 96% | diff review: no loosening; case-ID guard tested | — | — |

- Overall post-repository confidence: 91.4%
- Overall final confidence: 95.0%
- Calculation method: simple average of the seven final scores.
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `Yes` (the known L-010 and N-001..N-009 failures are owned by Rounds C and B per SR-003)
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: probes reused from the implementation's runs; uid-0 skips and RR-11 not exercised.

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
- Notes: expect large-hub L-010 and file-preview N-001..N-009 to fail on this branch by design; follow-ups FU-001..FU-003 in `follow-ups.md`.
