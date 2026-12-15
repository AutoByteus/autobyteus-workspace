# Code Review Revision Record

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation Review / IR-001 (`940936fd26..1f13cee44d`) | N/A | Fail — Local Fix | CR-001, CR-002, CR-003, CR-004, CR-005 |
| CRR-002 | `code-review-report.md` | Implementation Review, Targeted Delta / IR-002 (`bf47aa6014..88ee610ef6`) | Fail — Local Fix | Pass | CR-001…CR-005 resolved |
| CRR-003 | `code-review-report.md` | API/E2E Failure-Origin Review / API-REV-001 F-771-01 | Pass | Fail — Local Fix (implementation defect; CRR-002 review gap) | CR-006 |
| CRR-004 | `code-review-report.md` | Implementation Review, Targeted Delta / IR-003 (`96872e5107..cddaee5128`) | Fail — Local Fix | Pass | CR-006 resolved |
| CRR-005 | `code-review-report.md` | API/E2E Failure-Origin Review / API-REV-002 F-771-02 | Pass | Fail — Local Fix (implementation defect; CRR-001/002 review gap) | CR-007 |
| CRR-006 | `code-review-report.md` | Implementation Review, Targeted Delta / IR-004 (`4e6d6fa6aa..cb7ab28b17`) | Fail — Local Fix | Pass | CR-007 resolved |
| CRR-007 | `code-review-report.md` | API/E2E Failure-Origin Review / API-REV-003 F-771-03 | Pass | Fail — Local Fix (packaging defect; CRR-001 review gap) | CR-008 |
| CRR-008 | `code-review-report.md` | Implementation Review, Targeted Delta / IR-005 (`cf6e9c582d..cd1ba29615`) | Fail — Local Fix | Pass | CR-008 resolved |
| CRR-009 | `code-review-report.md` | Implementation Review, Full Re-Audit (integration) / IR-006 (merge `3e086fe96e`, `3e086fe96e..6ef24ec75f`) | Pass | Pass | None |
| CRR-010 | `code-review-report.md` | Implementation Review / IR-007 (`9be06f04c3..6aeaec33ad`) | Pass | Fail — Local Fix | CR-009 |
| CRR-011 | `code-review-report.md` | API/E2E Failure-Origin Review / API-REV-004 F-771-04 (on IR-006 `6ef24ec75f`) | Fail — Local Fix (CRR-010) | Fail — Local Fix (implementation defect; CRR-009 review gap) | CR-010 |
| CRR-012 | `code-review-report.md` | Implementation Review, Targeted Delta / IR-008 (`73fe9cd0d6..bfcb8c311a`) | Fail — Local Fix | Fail — Local Fix (CR-010 still open) | CR-009 resolved; CR-010 open |
| CRR-013 | `code-review-report.md` | Implementation Review, Targeted Delta / IR-009 (`d2b356e41d..f301806af8`) | Fail — Local Fix | Pass | CR-010 resolved |
| CRR-014 | `code-review-report.md` | API/E2E Failure-Origin Review / API-REV-005 F-771-05 (on IR-009 `f301806af8`) | Pass | Fail — Local Fix (instruction defect; CRR-013 review gap) | CR-011 |
| CRR-015 | `code-review-report.md` | Implementation Review, Targeted Delta / IR-010 (`2387e93919..7f129d6645`) | Fail — Local Fix | Pass | CR-011 resolved |
| CRR-016 | `code-review-report.md` | Implementation Review, Full Re-Audit (delta) / IR-011 (`2456b7a540..ec1471f43c`) | Pass | Pass | None |
| CRR-017 | `code-review-report.md` | Implementation Review, Targeted Delta / IR-012 (`7f01918057..cf52d36df1`) | Pass | Pass | None |
| CRR-018 | `code-review-report.md` | Implementation Review, Targeted Delta / IR-013 (`d9bebed3d7..3792f515e5`) | Pass | Pass | None |
| CRR-019 | `code-review-report.md` | API/E2E Failure-Origin Review / API-REV-007 F-771-06 (on IR-013 `3792f515e5`) | Pass | Fail — Local Fix (instruction defect; CRR-016/018 review gap) | CR-012, CR-013 |
| CRR-020 | `code-review-report.md` | Implementation Review, Targeted Delta / IR-014 (`ba527330e5..031f78f898`) | Fail — Local Fix | Pass | CR-012, CR-013 resolved |
| CRR-021 | `code-review-report.md` | API/E2E Failure-Origin Review / API-REV-008 F-771-07 (on IR-014 `031f78f898`, Sonnet 5.5) | Pass | Fail — Local Fix (instruction defect; minor CRR-020 review gap) | CR-012 reopened |
| CRR-022 | `code-review-report.md` | Implementation Review, Targeted Delta / IR-015 (`3bf583cf1d..6f565ebc55`) | Fail — Local Fix | Pass | CR-012 resolved |
| CRR-023 | `code-review-report.md` | API/E2E Failure-Origin Review / API-REV-009 F-771-08 (on IR-015 `6f565ebc55`) | Pass | Fail — Local Fix (implementation defect from IR-011; CRR-016 review gap) | CR-014 |
| CRR-024 | `code-review-report.md` | Implementation Review, Targeted Delta / IR-016 (`1aa6a80e9f..69e2f9795e`) | Fail — Local Fix | Pass | CR-014 resolved |
| CRR-025 | `code-review-report.md` | API/E2E Failure-Origin Review / API-REV-010 F-771-09 (on IR-016 `69e2f9795e`) | Pass | Fail — Design Impact (DEC-027 instruction-only learning) | CR-012 reopened |
| CRR-026 | `code-review-report.md` | Implementation Review, Targeted Delta / IR-017 SR-033 (`5fba9907eb..aec677fac3`) | Fail — Design Impact | Pass | CR-012 resolved (source) |
| CRR-027 | `code-review-report.md` | Implementation Review, Targeted Delta / IR-018 SR-034 (`fb78d01af3..e56006fa49`) | Pass | Pass | none (skills split) |
| CRR-028 | `code-review-report.md` | Implementation Review, Targeted Delta / IR-019 SR-034a (`1a101029f7..2e8720396e`) | Pass | Pass | none (step-1 wording) |
| CRR-029 | `api-e2e-test-review-report.md` | Successful API/E2E Test-Code Review / API-REV-011 (15 durable paths; `2f0f3f736f`, `fb78d01af3`) | Pass | Pass | none |

## Revision Entries

### CRR-001 — Initial implementation review

- Canonical review report updated: `tickets/in-progress/router-pick-at-usage-limit/code-review-report.md`
- Review entry point and round: Implementation Review, round 1
- Review scope: `Full Review`
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md` (IR-001)
- Relevant solution revision IDs: SR-016
- Relevant architecture-review revision IDs: ARCH-REV-008
- Relevant implementation revision IDs: IR-001
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: N/A
- Current authoritative result: Fail — Local Fix (implementation)
- What changed in the review result and why: initial baseline. The failed-turn card reads the wrong root for task-run members, losing the history pick (UC-005) and the router proposal's ASKING state (UC-001); two owners of the proposal rule; `ProposedBy` values copied in four files; a stray comment; no test of the root contract.
- Supported product scenario / material-premise basis changes: None.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: CR-001 (High, cat. 1), CR-002 (Medium, cat. 4), CR-003 (Medium, cat. 4), CR-004 (Low, cat. 10), CR-005 (Low, cat. 11)
- Material score or classification changes: overall 9.5/10; cat. 1 = 7, cat. 4 = 8, cat. 10 = 9.5, cat. 11 = 9.5
- Recommended recipient: implementation engineer
- Remaining risks or uncertainty: pending start left `starting` when the peer call throws (until restart); peer-client and server-settings-service near 500 lines.

### CRR-002 — Targeted delta review of IR-002

- Canonical review report updated: `tickets/in-progress/router-pick-at-usage-limit/code-review-report.md`
- Review entry point and round: Implementation Review, round 2
- Review scope: `Targeted Delta Review` — the delta `bf47aa6014..88ee610ef6` (16 files) stays within the files and behavior of CR-001…CR-005
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md` / `implementation-revision-record.md` IR-002 (evidence at `10449ca7ab`), CR-001…CR-005
- Relevant solution revision IDs: SR-016, SR-017 (DEC-021 contract clarification)
- Relevant architecture-review revision IDs: ARCH-REV-008
- Relevant implementation revision IDs: IR-002
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail — Local Fix (CRR-001)
- Current authoritative result: Pass
- What changed in the review result and why: all five findings verified resolved in the code; one new candidate (C-10, the Continue gate now checks the delegated run's own root for application ownership) rejected as consistent with the base rule for task runs.
- Supported product scenario / material-premise basis changes: None.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001 | Open (High) | Resolved | IR-002 | `activeContextStore.ts` `activeRunRoot` maps the binding's `browse` subject (task agent → `{agent, agentRunId}`, task Team member → `{agent_team, teamRunId}`, Org member → `{agent_org, orgRunId}`, peer → null); `run-failure-facts.ts` refuses a standalone root that is not the run; store matrix spec and IMP-13 rendered read |
| CR-002 | Open (Medium) | Resolved | IR-002 | `usageLimitAction` in `model-routing-settings.ts`; listener `actionFor` port; `SwitchProposals.proposalFor` uses it; one live ownership fact shared through `liveFailureRun` |
| CR-003 | Open (Medium) | Resolved | IR-002 | `PROPOSED_BY`/`ProposedBy`/`isProposedBy` in `runtime-switch-types.ts`; readers and `LaunchSuggestion` import them; no new bare list left (grep) |
| CR-004 | Open (Low) | Resolved | IR-002 | comment moved above `usableRuntimesNow` in `fallback-chooser.ts` |
| CR-005 | Open (Low) | Resolved | IR-002 | `tests/unit/compositions/run-failure-facts.test.ts`; `activeContextStore.spec.ts` target-kind matrix; IMP-10 151 / IMP-11 67 pass |

- New or remaining finding IDs: None
- Material score or classification changes: overall 9.5 → 10; cat. 1 7 → 10, cat. 4 8 → 10, cat. 10 9.5 → 10, cat. 11 9.5 → 10
- Recommended recipient: API/E2E engineer; informational notice to the implementation engineer
- Remaining risks or uncertainty: task-Team `findAgent` mocked in the unit test; live multi-node, restart and cross-screen behavior left to API/E2E; pending start stays `starting` if the peer call throws, until restart.

### CRR-003 — Failure-origin review of F-771-01

- Canonical review report updated: `code-review-report.md` (section "Failure-Origin Review — Round 3")
- Review entry point and round: API/E2E Failure-Origin Review, round 3
- Review scope: `N/A` (failure-origin)
- Triggering role, report path, and finding or case IDs: API/E2E engineer, `api-e2e-execution-coverage-report.md` API-REV-001, F-771-01 (API-02T, API-02P), evidence at `96872e5107`
- Relevant solution revision IDs: SR-017 (DEC-021)
- Relevant architecture-review revision IDs: ARCH-REV-008
- Relevant implementation revision IDs: IR-002 (`88ee610ef6`)
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-002)
- Current authoritative result: Fail — Local Fix, implementation
- What changed in the review result and why: a partial explicit `runtime_model` to another node is refused without naming the agents that need a launch (contract § 4, DEC-021). The names reach `RemoteDelegation.delegate` in `launchNeeded`, but they are dropped there (`remote-delegation.ts:81`) and in `toDelegateTaskResult`. The refusal also says Model Routing is off on the node when the delegator's own choice turned it off. This was an earlier review gap: CRR-002 did not trace DEC-021's naming clause against the code.
- Supported product scenario / material-premise basis changes: None (UC-008, DEC-021 as approved).

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001…CR-005 | Resolved (CRR-002) | Resolved | IR-002 | unaffected by F-771-01 |

- New or remaining finding IDs: CR-006 (High, cat. 1)
- Material score or classification changes: the CRR-002 scorecard no longer stands for category 1 (CR-006 open); it will be re-scored in the next source review
- Recommended recipient: implementation engineer
- Remaining risks or uncertainty: none beyond API-REV-001's next-round list

### CRR-004 — Targeted review of IR-003 (CR-006)

- Canonical review report updated: `code-review-report.md` (section "Targeted Source Review — Round 4")
- Review entry point and round: Implementation Review, round 4
- Review scope: `Targeted Delta Review`: delta confined to `RemoteDelegation.delegate`'s refusal branch, its new tool-boundary test and module docs
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md` / `implementation-revision-record.md` IR-003 (`685bfede4c`), CR-006
- Relevant solution revision IDs: SR-017 (DEC-021)
- Relevant architecture-review revision IDs: ARCH-REV-008
- Relevant implementation revision IDs: IR-003
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail — Local Fix (CRR-003)
- Current authoritative result: Pass
- What changed in the review result and why: CR-006 verified resolved. The explicit-choice refusal names each agent with its address, attributes the bypass to the delegator's choice, and gives the discovery call and the retry instruction. No pending start is created, and the card path is unchanged without an explicit choice. The tool-boundary test goes red to green (IMP-16).
- Supported product scenario / material-premise basis changes: None.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-006 | Open (High) | Resolved | IR-003, API-REV-001 F-771-01 | `remote-delegation.ts:71-81`; `tests/unit/agent-tools/task-delegation/peer-launch-refusal.test.ts`; IMP-15/16/17 |
| CR-001…CR-005 | Resolved | Resolved | IR-002 | unchanged by this delta |

- New or remaining finding IDs: None
- Material score or classification changes: category 1 back to 10; overall 10/10
- Recommended recipient: API/E2E engineer; informational notice to the implementation engineer
- Remaining risks or uncertainty: paired-node and live coverage still pending (API-REV-001 next round).

### CRR-005 — Failure-origin review of F-771-02

- Canonical review report updated: `code-review-report.md` (section "Failure-Origin Review — Round 5")
- Review entry point and round: API/E2E Failure-Origin Review, round 5
- Review scope: `N/A` (failure-origin)
- Triggering role, report path, and finding or case IDs: API/E2E engineer, `api-e2e-execution-coverage-report.md` API-REV-002, F-771-02 (API-03D, API-03W), evidence at `4e6d6fa6aa`
- Relevant solution revision IDs: SR-016, SR-017
- Relevant architecture-review revision IDs: ARCH-REV-008
- Relevant implementation revision IDs: IR-003 (`cddaee5128`)
- Relevant API/E2E revision IDs: API-REV-002
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-004)
- Current authoritative result: Fail — Local Fix, implementation
- What changed in the review result and why: `ModelRouter.carry` awaits `ensureRun` before it sets the budget timer, so a slow router start pushes the stored fallback past +35 s and the card's +40 s. A start that never finishes leaves the session open indefinitely, for delegation starts too. The reason texts are wrong: "busy" after a late start, and a fixed "40 seconds". The order pre-existed on the base but breaks this ticket's clock (V22), so it belongs to this ticket. Earlier review gap: CRR-001 read `carry` without checking the await order against the new deadline.
- Supported product scenario / material-premise basis changes: None (supported explicit edge: router agent cold start).

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001…CR-006 | Resolved | Resolved | IR-002, IR-003 | unaffected by F-771-02 |

- New or remaining finding IDs: CR-007 (High, cat. 1)
- Material score or classification changes: CRR-004 scorecard no longer stands for category 1
- Recommended recipient: implementation engineer
- Remaining risks or uncertainty: none beyond API-REV-002's next-round list

### CRR-006 — Targeted review of IR-004 (CR-007)

- Canonical review report updated: `code-review-report.md` (section "Targeted Source Review — Round 6")
- Review entry point and round: Implementation Review, round 6
- Review scope: `Targeted Delta Review`: delta confined to `ModelRouter.carry`, its tests and docs
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md` / `implementation-revision-record.md` IR-004 (`b97312175c`), CR-007
- Relevant solution revision IDs: SR-016, SR-017
- Relevant architecture-review revision IDs: ARCH-REV-008
- Relevant implementation revision IDs: IR-004
- Relevant API/E2E revision IDs: API-REV-002
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail — Local Fix (CRR-005)
- Current authoritative result: Pass
- What changed in the review result and why: CR-007 verified resolved. The deadline is armed before the first start wait. Start and preparation waits are raced against settlement. No enqueue or post happens after the session ends, and turn ownership is preserved. Each ending has its own reason. API-03D passes unmodified, and the wall-clock run stores at +35 s with an attributed tap at READY.
- Supported product scenario / material-premise basis changes: None.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-007 | Open (High) | Resolved | IR-004, API-REV-002 F-771-02 | `model-router.ts` `carry`; `model-router.test.ts`; `usage-limit-router-deadline.test.ts`; IMP-18/19/20 |
| CR-001…CR-006 | Resolved | Resolved | IR-002, IR-003 | unchanged by this delta |

- New or remaining finding IDs: None
- Material score or classification changes: category 1 back to 10; overall 10/10
- Recommended recipient: API/E2E engineer; informational notice to the implementation engineer
- Remaining risks or uncertainty: built-server usage-limit case expects the old reason text (API/E2E to update); paired-node, client, live and build proof outstanding.

### CRR-007 — Failure-origin review of F-771-03

- Canonical review report updated: `code-review-report.md` (section "Failure-Origin Review — Round 7")
- Review entry point and round: API/E2E Failure-Origin Review, round 7
- Review scope: `N/A` (failure-origin)
- Triggering role, report path, and finding or case IDs: API/E2E engineer, `api-e2e-execution-coverage-report.md` API-REV-003, F-771-03 (API-08/API-08D), evidence at `cf6e9c582d`
- Relevant solution revision IDs: SR-016, SR-017 (SR-018 in architecture review, not part of this result)
- Relevant architecture-review revision IDs: ARCH-REV-008
- Relevant implementation revision IDs: IR-004 (`cb7ab28b17`)
- Relevant API/E2E revision IDs: API-REV-003
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-006)
- Current authoritative result: Fail — Local Fix, implementation
- What changed in the review result and why: five new GraphQL operations are neither answered by the demo nor listed with a reason, so the demo build would fail (TESTING.md GraphQL operations row). Earlier review gap: CRR-001 did not check that row against the diff.
- Supported product scenario / material-premise basis changes: None.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001…CR-007 | Resolved | Resolved | IR-002…IR-004 | API-REV-003: F-771-01 confirmed on real paired RC-771A; F-771-02 confirmed in built UL-14/UL-21 |

- New or remaining finding IDs: CR-008 (High, cat. 1)
- Material score or classification changes: CRR-006 scorecard no longer stands for category 1
- Recommended recipient: implementation engineer
- Remaining risks or uncertainty: compiled demo build and fresh-start not yet run (host load); live UL-16, clients and isolated app outstanding

### CRR-008 — Targeted review of IR-005 (CR-008)

- Canonical review report updated: `code-review-report.md` (section "Targeted Source Review — Round 8")
- Review entry point and round: Implementation Review, round 8
- Review scope: `Targeted Delta Review`: delta is one file, `demo/graphql/unreachable-operations.json`
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md` / `implementation-revision-record.md` IR-005 (`f5f6300786`), CR-008
- Relevant solution revision IDs: SR-016, SR-017 (SR-018/019 separate, not part of this result)
- Relevant architecture-review revision IDs: ARCH-REV-008
- Relevant implementation revision IDs: IR-005
- Relevant API/E2E revision IDs: API-REV-003
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail — Local Fix (CRR-007)
- Current authoritative result: Pass
- What changed in the review result and why: CR-008 verified resolved. The auto-approve mutation is listed under `settings`; the four pending-start operations are listed under a precise demo-only reason (`pendingRemoteStart`). The source check reports 0 unanswered, stale or unexplained, and the compiled demo build covers all 282 operations.
- Supported product scenario / material-premise basis changes: None.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-008 | Open (High) | Resolved | IR-005, API-REV-003 F-771-03 | `unreachable-operations.json` diff; IMP-21, IMP-22, IMP-23 |
| CR-001…CR-007 | Resolved | Resolved | IR-002…IR-004 | unchanged by this delta |

- New or remaining finding IDs: None
- Material score or classification changes: category 1 back to 10; overall 10/10
- Recommended recipient: API/E2E engineer; informational notice to the implementation engineer
- Remaining risks or uncertainty: API/E2E outstanding items (live UL-16, clients, isolated app, fresh-start, remaining gates).

### CRR-009 — Integration review of IR-006 (844 merge, SR-018…020)

- Canonical review report updated: `code-review-report.md` (section "Integration Review — Round 9")
- Review entry point and round: Implementation Review, round 9
- Review scope: `Full Re-Audit` of the merge resolutions and the post-merge delta (shared interfaces changed); unchanged code carried from CRR-008
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md` / `implementation-revision-record.md` IR-006 (`9be06f04c3`)
- Relevant solution revision IDs: SR-018, SR-019, SR-020 (DEC-022/023/024)
- Relevant architecture-review revision IDs: ARCH-REV-009, ARCH-REV-010, ARCH-REV-011 (AR-025, AR-026)
- Relevant implementation revision IDs: IR-006
- Relevant API/E2E revision IDs: API-REV-003 (pre-integration)
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-008)
- Current authoritative result: Pass
- What changed in the review result and why: the merge resolutions are correct (844's continuation union with `root` on the switch branch; ours kept for routing, picker and card; 844's renames applied). The app picker reads the settled proposal through `SwitchProposals` within the 40 s window. The app's committed failed-turn switches are recorded with the same identity through `PersonSwitchRecorder`. The standalone host uses history only. The router template has `run_bash` and `search_memory` and names its knowledge file. No findings.
- Supported product scenario / material-premise basis changes: UC-006 now includes the 844 app picker and switch (SR-018, DEC-022), as approved.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001…CR-008 | Resolved | Resolved | IR-002…IR-005 | merge kept the fixed code (`activeRunRoot`, `usageLimitAction`, `PROPOSED_BY`, the refusal, `carry`, the demo list) |

- New or remaining finding IDs: None
- Material score or classification changes: none (10/10)
- Recommended recipient: API/E2E engineer; informational notice to the implementation engineer
- Remaining risks or uncertainty: V26–32 and rebuilt app/peer runs are downstream; V32 synthetic only; the app picker's up-to-40 s wait has no progress text (FU-002).

### CRR-010 — Review of IR-007 (automatic switch notice, DEC-025)

- Canonical review report updated: `code-review-report.md` (section "Review of IR-007 — Round 10")
- Review entry point and round: Implementation Review, round 10
- Review scope: `Full Review` of the IR-007 delta (a new feature path); code unchanged since CRR-009 is carried
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md` / `implementation-revision-record.md` IR-007 (`0e802d7723`)
- Relevant solution revision IDs: SR-021, SR-022, SR-023 (DEC-025)
- Relevant architecture-review revision IDs: ARCH-REV-012, ARCH-REV-013 (AR-027, AR-028)
- Relevant implementation revision IDs: IR-007
- Relevant API/E2E revision IDs: API-REV-004 (ongoing)
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-009)
- Current authoritative result: Fail — Local Fix
- What changed in the review result and why: the notice's facts travel the SR-022 spine correctly, live and in native and external history, through one replay frame path to the web segment. Older or malformed notices render as before. One finding: the notice keeps its own divergent list of thinking-setting keys instead of using `llmThinkingConfigAdapter`, the owner (CR-009).
- Supported product scenario / material-premise basis changes: UC-002 now includes the notice (DEC-025), as approved.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001…CR-008 | Resolved | Resolved | IR-002…IR-005 | untouched by IR-007 |

- New or remaining finding IDs: CR-009 (Medium, cat. 4)
- Material score or classification changes: overall 10 → 9.8; category 4 = 8
- Recommended recipient: implementation engineer
- Remaining risks or uncertainty: V33–36 on rebuilt hosts pending (API/E2E); SDK structured facts deferred (FU-002)

### CRR-011 — Failure-origin review of F-771-04

- Canonical review report updated: `code-review-report.md` (section "Failure-Origin Review — Round 11")
- Review entry point and round: API/E2E Failure-Origin Review, round 11
- Review scope: `N/A` (failure-origin)
- Triggering role, report path, and finding or case IDs: API/E2E engineer, `api-e2e-execution-coverage-report.md` API-REV-004, F-771-04 (API-04K, UL-23), evidence `f9f8b1c895`
- Relevant solution revision IDs: SR-020 (DEC-024)
- Relevant architecture-review revision IDs: ARCH-REV-011
- Relevant implementation revision IDs: IR-006 (`6ef24ec75f`)
- Relevant API/E2E revision IDs: API-REV-004
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail — Local Fix (CRR-010, CR-009 on IR-007)
- Current authoritative result: Fail — Local Fix, implementation
- What changed in the review result and why: the router's template asks it to "ask before recording" journal lessons, but also to "record the lessons you learn" and to "record it" when the user teaches. A request to learn from earlier work fits both, and in live runs the model wrote the lesson before the user agreed (run D: "Confirmed. I'll record it in memory."). Earlier review gap: CRR-009 did not check the surrounding rules against DEC-024's sentence.
- Supported product scenario / material-premise basis changes: None.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001…CR-008 | Resolved | Resolved | IR-002…IR-005 | API-REV-004: F-771-03 resolved; UL-16, UL-19, UL-22, MR-02/08 pass |
| CR-009 | Open (Medium) | Open | IR-007, CRR-010 | not covered by this round |

- New or remaining finding IDs: CR-009 (open), CR-010 (High, cat. 1)
- Material score or classification changes: category 1 has CR-010 open
- Recommended recipient: implementation engineer
- Remaining risks or uncertainty: V32's reader held for evidence; LLM compliance with an instruction is probabilistic (feedback to the Solution Designer)

### CRR-012 — Targeted review of IR-008 (CR-009)

- Canonical review report updated: `code-review-report.md` (section "Targeted Source Review — Round 12")
- Review entry point and round: Implementation Review, round 12
- Review scope: `Targeted Delta Review` (3 files: the adapter helper, the notice and its test)
- Triggering role, report path, and finding or case IDs: implementation engineer, IR-008 (`d2b356e41d`), CR-009
- Relevant solution revision IDs: SR-021…SR-023 (DEC-025)
- Relevant architecture-review revision IDs: ARCH-REV-013
- Relevant implementation revision IDs: IR-008
- Relevant API/E2E revision IDs: API-REV-004 (F-771-04 separate)
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail — Local Fix (CRR-011)
- Current authoritative result: Fail — Local Fix (CR-010 still open)
- What changed in the review result and why: CR-009 verified resolved. The notice takes the thinking keys from `llmThinkingConfigAdapter.isThinkingParamKey`, with no schema on replay, and the Claude-shaped test is added in en and zh-CN. CR-010 is untouched by this delta.
- Supported product scenario / material-premise basis changes: None.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-009 | Open (Medium) | Resolved | IR-008 | `llmThinkingConfigAdapter.ts` `isThinkingParamKey`; `runtimeSwitchNotice.ts`; spec case; IMP-40/41/42 |
| CR-010 | Open (High) | Open | CRR-011 | not in this delta |
| CR-001…CR-008 | Resolved | Resolved | IR-002…IR-005 | untouched |

- New or remaining finding IDs: CR-010 (open)
- Material score or classification changes: category 4 back to 10; overall 9.7 (category 1 = 7 for CR-010)
- Recommended recipient: implementation engineer
- Remaining risks or uncertainty: CR-010 fix and V32 retest; V33–36 on rebuilt hosts

### CRR-013 — Targeted review of IR-009 (CR-010 under DEC-026)

- Canonical review report updated: `code-review-report.md` (section "Targeted Source Review — Round 13")
- Review entry point and round: Implementation Review, round 13
- Review scope: `Targeted Delta Review` (2 files: router `agent.md` and its template test)
- Triggering role, report path, and finding or case IDs: implementation engineer, IR-009 (`8ace3aeaae`), CR-010
- Relevant solution revision IDs: SR-024 (DEC-026)
- Relevant architecture-review revision IDs: N/A
- Relevant implementation revision IDs: IR-009
- Relevant API/E2E revision IDs: API-REV-004 (F-771-04)
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail — Local Fix (CRR-012)
- Current authoritative result: Pass
- What changed in the review result and why: CR-010 is verified resolved against the re-scoped target. The template no longer has an ask-first step. It records what holds, merged with what is already there, says what it recorded, and changes or removes a lesson on request. It keeps the instruction to read before answering. The test guards the wording, including that "ask before recording" is absent.
- Supported product scenario / material-premise basis changes: DEC-026 / SR-024 replaced the consent step (recorded after CRR-012).

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-010 | Open (High) | Resolved | IR-009, SR-024 | `agent.md:28/30/32`; `model-router-tools.test.ts`; IMP-43/44 |
| CR-001…CR-009 | Resolved | Resolved | IR-002…IR-008 | untouched |

- New or remaining finding IDs: none
- Material score or classification changes: category 1 back to 10; overall 10/10
- Recommended recipient: API/E2E engineer
- Remaining risks or uncertainty: compliance with the instruction is checked only live (V32, 3 guarded runs). A miss is handled as an instruction defect under DEC-026.

### CRR-014 — Failure-origin review of F-771-05

- Canonical review report updated: `code-review-report.md` (section "Failure-Origin Review — Round 14")
- Review entry point and round: API/E2E Failure-Origin Review, round 14
- Review scope: the failing V32 reader step, the router's request instructions (`agent.md:13–22`, `:28`) and the request text (`runtime-request-text.ts:81`)
- Triggering role, report path, and finding or case IDs: API/E2E engineer, `api-e2e-execution-coverage-report.md` API-REV-005, F-771-05 (API-04K5, UL-23, V32)
- Relevant solution revision IDs: SR-024 (DEC-026)
- Relevant architecture-review revision IDs: N/A
- Relevant implementation revision IDs: IR-009
- Relevant API/E2E revision IDs: API-REV-005
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-013)
- Current authoritative result: Fail — Local Fix (instruction defect; CRR-013 review gap)
- What changed in the review result and why: 3 of 3 fresh Haiku readers proposed without reading the knowledge file. The request procedure and the request text both lead straight to `propose_runtime_and_model`, with no read step. The read appears only as a conditional in a separate section, and "at run start" never gets its own turn. The teacher side (search, write, disclosure) passed in all 3 trials.
- Supported product scenario / material-premise basis changes: None.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-011 | New | Open (High) | API-REV-005 | `evidence/API-04K5-live.log` k51/k52b/k53 read = -1; `agent.md:13–22`; `runtime-request-text.ts:81` |
| CR-001…CR-010 | Resolved | Resolved | IR-002…IR-009 | not affected |

- New or remaining finding IDs: CR-011
- Material score or classification changes: category 1 affected (High)
- Recommended recipient: implementation engineer
- Remaining risks or uncertainty: compliance with the instruction stays probabilistic, more so on small router models. A caveat was sent to the Solution Designer as feedback.

### CRR-015 — Targeted review of IR-010 (CR-011)

- Canonical review report updated: `code-review-report.md` (section "Targeted Source Review — Round 15")
- Review entry point and round: Implementation Review, round 15
- Review scope: `Targeted Delta Review` (5 files: router `agent.md`, `runtime-request-text.ts`, three unit tests)
- Triggering role, report path, and finding or case IDs: implementation engineer, IR-010 (`51d2a7b902`), CR-011
- Relevant solution revision IDs: SR-024 (DEC-026); SR-025 pending and not in this delta
- Relevant architecture-review revision IDs: N/A
- Relevant implementation revision IDs: IR-010
- Relevant API/E2E revision IDs: API-REV-005 (F-771-05)
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail — Local Fix (CRR-014)
- Current authoritative result: Pass
- What changed in the review result and why: the read is now step 1 of the request procedure and the first tool call on a fresh run. The request text asks for it without naming the file. The old competing conditional is gone. Guards were added, and IMP-45/46 are reused.
- Supported product scenario / material-premise basis changes: None.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-011 | Open (High) | Resolved | IR-010 | `agent.md:13–28`; `runtime-request-text.ts:81`; three unit guards; IMP-45/46 |
| CR-001…CR-010 | Resolved | Resolved | IR-002…IR-009 | untouched |

- New or remaining finding IDs: none
- Material score or classification changes: category 1 back to 10; overall 10/10
- Recommended recipient: API/E2E engineer
- Remaining risks or uncertainty: live compliance (V32 × 3, UL-16). SR-025 may change the prompt, and the final live evidence must use the current prompt.

### CRR-016 — Review of IR-011 (SR-025 A/B, SR-027 structure, SR-028 DEC-030)

- Canonical review report updated: `code-review-report.md` (section "Implementation Review — Round 16")
- Review entry point and round: Implementation Review, round 16
- Review scope: `Full Re-Audit` of the delta (request spine, timing owners, peer wire, stored proposal lines, GraphQL, web Settings; 60 files)
- Triggering role, report path, and finding or case IDs: implementation engineer, IR-011 (`7f01918057`)
- Relevant solution revision IDs: SR-025 (A/B), SR-027, SR-028 (DEC-027, DEC-030)
- Relevant architecture-review revision IDs: ARCH-REV-017 (AR-034 Low carried into implementation)
- Relevant implementation revision IDs: IR-011
- Relevant API/E2E revision IDs: API-REV-006 (IR-010 recheck)
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-015)
- Current authoritative result: Pass
- What changed in the review result and why:
  - The new delta was walked end to end: the request without platform history, the learn-first template, the limit setting, the stored asking window, the queue drop, the request-ending paths and the start windows.
  - Each matches the approved design, with one owner per value and no new reciprocal dependency after `ec1471f43c`.
- Supported product scenario / material-premise basis changes: DEC-027 / DEC-030 (approved by the Solution Designer, ARCH-REV-017).

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001…CR-011 | Resolved | Resolved | IR-002…IR-010 | not regressed (read-first line kept in template and request text) |

- New or remaining finding IDs: none
- Material score or classification changes: none (10/10)
- Recommended recipient: API/E2E engineer
- Remaining risks or uncertainty:
  - Sent as feedback to the Solution Designer: the application picker's "loading" wait now lasts up to the limit, and the card keeps "Asking…" after a restart.
  - Relay idle limits on long peer starts are for the paired live runs.

### CRR-017 — Targeted review of IR-012 (SR-029, DEC-031)

- Canonical review report updated: `code-review-report.md` (section "Targeted Source Review — Round 17")
- Review entry point and round: Implementation Review, round 17
- Review scope: `Targeted Delta Review` (5 files: switch proposals, proposal log, run-events and Studio composition, test)
- Triggering role, report path, and finding or case IDs: implementation engineer, IR-012 (`d9bebed3d7`); V50, V51
- Relevant solution revision IDs: SR-029 (DEC-031), from the CRR-016 feedback
- Relevant architecture-review revision IDs: ARCH-REV-018
- Relevant implementation revision IDs: IR-012
- Relevant API/E2E revision IDs: API-REV-007 (started on IR-011)
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-016)
- Current authoritative result: Pass
- What changed in the review result and why:
  - The application's settled read is capped at 60 s from the read; the card window is unchanged.
  - At startup, before the listener, each still-asking turn gets one `ready` line without a `proposal` key, with the restart failure. Only the proposal log is read.
  - A card read then computes the history pick. Explicit null still means nothing is usable.
- Supported product scenario / material-premise basis changes: DEC-031 replaces DEC-022's bound.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001…CR-011 | Resolved | Resolved | IR-002…IR-010 | not affected |

- New or remaining finding IDs: none
- Material score or classification changes: none (10/10)
- Recommended recipient: API/E2E engineer
- Remaining risks or uncertainty: FU-002 residual (an application's pick can differ from the card's until the picker is reopened). This is accepted by design.

### CRR-018 — Targeted review of IR-013 (SR-030…032, DEC-032)

- Canonical review report updated: `code-review-report.md` (section "Targeted Source Review — Round 18")
- Review entry point and round: Implementation Review, round 18
- Review scope: `Targeted Delta Review` (`d9bebed3d7..3792f515e5`, 26 files; `72ad5186c1` excluded as API/E2E test work)
- Triggering role, report path, and finding or case IDs: implementation engineer, IR-013 (`8aa3400180`); V52–V55
- Relevant solution revision IDs: SR-030, SR-031, SR-032 (DEC-032)
- Relevant architecture-review revision IDs: ARCH-REV-019…021 (AR-035/036 resolved in design, AR-037 addressed)
- Relevant implementation revision IDs: IR-013
- Relevant API/E2E revision IDs: API-REV-007
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-017)
- Current authoritative result: Pass
- What changed in the review result and why:
  - The request carries only the need. The router discovers availability and settings with `list_available_agent_runtimes`.
  - The report marks remembered exhaustion as a separate `exhausted` field through a structural port.
  - Refusals explain from the session's own reading. R-16 and the explicit-choice check are unchanged.
- Supported product scenario / material-premise basis changes: DEC-032.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001…CR-011 | Resolved | Resolved | IR-002…IR-010 | not regressed (read-first line kept in request and template) |

- New or remaining finding IDs: none
- Material score or classification changes: none (10/10)
- Recommended recipient: API/E2E engineer
- Remaining risks or uncertainty: live discovery and the time it takes (V52, UL-16, V32 × 3 on the new prompt).

### CRR-019 — Failure-origin review of F-771-06

- Canonical review report updated: `code-review-report.md` (section "Failure-Origin Review — Round 19")
- Review entry point and round: API/E2E Failure-Origin Review, round 19
- Review scope: the cold UL-16 run (l81) and the k83 reader. The request lead line (`runtime-request-text.ts`) and `agent.md` steps 2–5.
- Triggering role, report path, and finding or case IDs: API/E2E engineer, `api-e2e-execution-coverage-report.md` API-REV-007, F-771-06 (V52, cold learning, UL-16, UL-23)
- Relevant solution revision IDs: SR-025 B (DEC-027), SR-030 (DEC-032)
- Relevant architecture-review revision IDs: N/A
- Relevant implementation revision IDs: IR-011, IR-013
- Relevant API/E2E revision IDs: API-REV-007
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-018)
- Current authoritative result: Fail — Local Fix (instruction defect; CRR-016/018 review gap)
- What changed in the review result and why:
  - The request lead line names read → list → answer only. It leaves out learning when the knowledge is missing and the per-runtime settings read, and it invites "{}" where the full report shows no settings.
  - Haiku followed that shortest path: no cold `search_memory` in l81, and Sonnet `{}` without seeing its settings in l81 and k83.
  - The focused-read assertion is appropriate when it is conditional on the chosen model having settings.
- Supported product scenario / material-premise basis changes: None.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-012 | New | Open (High) | API-REV-007 | API-04K7-discovery.log l81 (no search_memory, no write); `runtime-request-text.ts` lead line; `agent.md` step 3 |
| CR-013 | New | Open (Medium) | API-REV-007 | l81, k83: Sonnet `{}` without a focused read; "since the model has no settings" |
| CR-001…CR-011 | Resolved | Resolved | IR-002…IR-010 | CR-011 not reopened (V32 read passed 3/3) |

- New or remaining finding IDs: CR-012, CR-013
- Material score or classification changes: category 1 affected
- Recommended recipient: implementation engineer
- Remaining risks or uncertainty: instruction compliance on a small router model. The caveat was sent to the Solution Designer as feedback.

### CRR-020 — Targeted review of IR-014 (CR-012, CR-013)

- Canonical review report updated: `code-review-report.md` (section "Targeted Source Review — Round 20")
- Review entry point and round: Implementation Review, round 20
- Review scope: `Targeted Delta Review` (8 files: `agent.md`, request text, both tool contracts, tests and a fixture)
- Triggering role, report path, and finding or case IDs: implementation engineer, IR-014 (`a44a295ad7`), CR-012, CR-013
- Relevant solution revision IDs: SR-025 B, SR-030 (DEC-026/027/032)
- Relevant architecture-review revision IDs: ARCH-REV-021
- Relevant implementation revision IDs: IR-014
- Relevant API/E2E revision IDs: API-REV-007 (F-771-06)
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail — Local Fix (CRR-019)
- Current authoritative result: Pass
- What changed in the review result and why:
  - The request lead line and `agent.md` now give the same full procedure: read → learn and record if needed → list → required focused read → answer → no study after.
  - "The full list omits settings" appears in all four texts, and `{}` is tied to the focused report.
  - Ordered guards were added for both notices and the template. Validation and timing are unchanged.
- Supported product scenario / material-premise basis changes: None.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-012 | Open (High) | Resolved | IR-014 | `runtime-request-text.ts` lead line; `agent.md` step 2; `expectRequestProcedure`; IMP-55 |
| CR-013 | Open (Medium) | Resolved | IR-014 | lead line; `agent.md` steps 3–5; both tool descriptions and the `settings` parameter; IMP-55/56 |
| CR-001…CR-011 | Resolved | Resolved | IR-002…IR-010 | not affected |

- New or remaining finding IDs: none
- Material score or classification changes: category 1 back to 10; overall 10/10
- Recommended recipient: API/E2E engineer
- Remaining risks or uncertainty: live compliance on a small router model (UL-16, V32/V52 × 3). The caveat was sent to the Solution Designer in CRR-019.

### CRR-021 — Failure-origin review of F-771-07

- Canonical review report updated: `code-review-report.md` (section "Failure-Origin Review — Round 21")
- Review entry point and round: API/E2E Failure-Origin Review, round 21
- Review scope: ls1 (UL-16) and qs1 (UL-31) cold decisions on Sonnet 5.5; the learning step in the request lead line and `agent.md`
- Triggering role, report path, and finding or case IDs: API/E2E engineer, `api-e2e-execution-coverage-report.md` API-REV-008, F-771-07
- Relevant solution revision IDs: SR-025 B (DEC-027), SR-030 (DEC-032), DEC-033
- Relevant architecture-review revision IDs: N/A
- Relevant implementation revision IDs: IR-014
- Relevant API/E2E revision IDs: API-REV-008
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-020)
- Current authoritative result: Fail — Local Fix (instruction defect; minor CRR-020 review gap)
- What changed in the review result and why:
  - On the decided model, cold learning was skipped in 3 of 3 decisions. The mandatory, ordered focused-read sentence was obeyed every time; the conditional "learn before choosing" sentence never was.
  - The learning step is to be worded the same way as the focused read: "you must call search_memory … before calling list_available_agent_runtimes".
- Supported product scenario / material-premise basis changes: DEC-033 (Sonnet 5.5 is the only model that counts).

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-012 | Resolved (CRR-020) | Reopened (High) | API-REV-008 | API-04S8-sonnet.log ls1, qs1 (no search_memory; file empty) |
| CR-013 | Resolved | Resolved | IR-014 | focused read on every qualifying decision |
| CR-001…CR-011 | Resolved | Resolved | IR-002…IR-010 | V32 3/3 |

- New or remaining finding IDs: CR-012
- Material score or classification changes: category 1 affected
- Recommended recipient: implementation engineer
- Remaining risks or uncertainty: the router's reasoning is not captured, so the cause is inferred from the obeyed/skipped contrast. If the next wording misses on Sonnet 5.5, the instruction-only cold learning (DEC-027) needs the Solution Designer's decision; feedback was sent.

### CRR-022 — Targeted review of IR-015 (CR-012 reopened)

- Canonical review report updated: `code-review-report.md` (section "Targeted Source Review — Round 22")
- Review entry point and round: Implementation Review, round 22
- Review scope: `Targeted Delta Review` (4 files: `agent.md`, request text, template guard, fixture)
- Triggering role, report path, and finding or case IDs: implementation engineer, IR-015 (`ccf1672dbb`), CR-012
- Relevant solution revision IDs: SR-025 B, SR-030 (DEC-027/032), DEC-033
- Relevant architecture-review revision IDs: ARCH-REV-021
- Relevant implementation revision IDs: IR-015
- Relevant API/E2E revision IDs: API-REV-008 (F-771-07)
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail — Local Fix (CRR-021)
- Current authoritative result: Pass
- What changed in the review result and why: learning is now worded "you must call search_memory next … before calling list_available_agent_runtimes" in the lead line and in `agent.md` step 2. Step 1 and the closing line point to learning. DEC-032, AR-033 and CR-013 are unchanged, and the guards were updated.
- Supported product scenario / material-premise basis changes: None.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-012 | Reopened (High) | Resolved | IR-015 | lead line; `agent.md` steps 1–2 and the closing line; guards; IMP-57/58 |
| CR-001…CR-011, CR-013 | Resolved | Resolved | IR-002…IR-014 | not affected |

- New or remaining finding IDs: none
- Material score or classification changes: category 1 back to 10; overall 10/10
- Recommended recipient: API/E2E engineer
- Remaining risks or uncertainty: live compliance on Sonnet 5.5. A further qualifying miss would be Design Impact on DEC-027 (feedback sent with CRR-021).

### CRR-023 — Failure-origin review of F-771-08

- Canonical review report updated: `code-review-report.md` (section "Failure-Origin Review — Round 23")
- Review entry point and round: API/E2E Failure-Origin Review, round 23
- Review scope: MR-09 crash recovery. `ModelRouterAgent.watch` / `onStopped`, `ModelRouter.cancelRequests`, `ensureOnce` restore, `send` turn-end reasons.
- Triggering role, report path, and finding or case IDs: API/E2E engineer, `api-e2e-execution-coverage-report.md` API-REV-009, F-771-08 (MR-09 C-05, W18)
- Relevant solution revision IDs: SR-028
- Relevant architecture-review revision IDs: N/A
- Relevant implementation revision IDs: IR-011 (cause), IR-015
- Relevant API/E2E revision IDs: API-REV-009
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-022)
- Current authoritative result: Fail — Local Fix (implementation defect from IR-011; CRR-016 review gap)
- What changed in the review result and why:
  - Restoring the dead router run emits `offline` from the still-watched old instance. `onStopped` then cancels the new request that triggered the restore, and at the crash it preempts the turn's own "interrupted" reason.
  - CRR-016 had rejected exactly this candidate on too narrow a reading.
  - Also adjudicated: F-771-07 is recovered, and the lesson only needs to be recorded before proposing; the literal order relative to listing is not required.
- Supported product scenario / material-premise basis changes: None.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-014 | New | Open (High) | API-REV-009 | API-01R9-recovery.log observer stack (`agent-run-termination.ts:198` → `model-router-agent.ts:123` → `cancelRequests`); MR-09 `:490`, `:495` |
| CR-012 | Resolved | Resolved | IR-015 | API-04S9-sonnet.log: four cold setups searched, read and saved before proposing |
| CR-001…CR-011, CR-013 | Resolved | Resolved | IR-002…IR-014 | not affected |

- New or remaining finding IDs: CR-014
- Material score or classification changes: category 1 affected
- Recommended recipient: implementation engineer
- Remaining risks or uncertainty: none beyond the fix. The API/E2E assertion should be record-before-propose.

### CRR-024 — Targeted review of IR-016 (CR-014)

- Canonical review report updated: `code-review-report.md` (section "Targeted Source Review — Round 24")
- Review entry point and round: Implementation Review, round 24
- Review scope: `Targeted Delta Review` (`model-router-agent.ts`, `model-router.ts`, `model-routing-sessions.ts`, composition wiring, tests)
- Triggering role, report path, and finding or case IDs: implementation engineer, IR-016 (`e46cee8bc0`), CR-014
- Relevant solution revision IDs: SR-028
- Relevant architecture-review revision IDs: N/A
- Relevant implementation revision IDs: IR-016
- Relevant API/E2E revision IDs: API-REV-009 (F-771-08)
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail — Local Fix (CRR-023)
- Current authoritative result: Pass
- What changed in the review result and why:
  - The watcher is now tied to one run and its launch. It detaches before a restore or replacement and ignores events from any other run, so the old instance's `offline` no longer cancels the new request.
  - A stop fails only waiting sessions. The posted session waits for its own turn reason, with the deadline as backup.
  - Disable, replace and interruption still fail every pending session. On a real termination, inputs settle before `offline`.
- Supported product scenario / material-premise basis changes: None.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-014 | Open (High) | Resolved | IR-016 | `model-router-agent.ts` watch/unwatch by run and launch; `model-routing-sessions.ts` phases (`runStopped`, `awaiting_terminal`, same-session `settle`); `model-router.ts` `agentStopped`; MR-09-shaped integration tests; IMP-59/60 |
| CR-001…CR-013 | Resolved | Resolved | IR-002…IR-015 | not affected |

- New or remaining finding IDs: none
- Material score or classification changes: category 1 back to 10; overall 10/10
- Recommended recipient: API/E2E engineer
- Remaining risks or uncertainty: live MR-09 on the rebuilt host is for API/E2E (alone, then with MR-02, unmodified).

### CRR-025 — Failure-origin review of F-771-09

- Canonical review report updated: `code-review-report.md` (section "Failure-Origin Review — Round 25")
- Review entry point and round: API/E2E Failure-Origin Review, round 25
- Review scope: the UL-16 cold-learning trace (ls16), `checkCold` and `coldCall` (`:1746–1769`), the lead line in `runtime-request-text.ts`, and `agent.md` steps 1–2
- Triggering role, report path, and finding or case IDs: API/E2E engineer, `api-e2e-execution-coverage-report.md` API-REV-010, F-771-09 (UC-002, SR-025 B, V37'')
- Relevant solution revision IDs: SR-025 B, SR-030 (DEC-027/032), DEC-033
- Relevant architecture-review revision IDs: N/A
- Relevant implementation revision IDs: IR-015 (wording), IR-016 (unrelated, confirmed live)
- Relevant API/E2E revision IDs: API-REV-010
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-024)
- Current authoritative result: Fail — Design Impact
- What changed in the review result and why:
  - On Sonnet 5.5 the cold router searched and found the lesson, did the settings read, and proposed citing the lesson. It never wrote the lesson, and the saved file was empty.
  - The test matches the CRR-023 adjudication, and the prompt is unchanged since IR-015.
  - As CRR-021/022 recorded, a further qualifying miss after the mandatory wording is a Design Impact on DEC-027, not another wording round.
  - CR-014 was confirmed resolved live: MR-09 alone and with MR-02, and UL-27/28/29/32.
- Supported product scenario / material-premise basis changes: None.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-012 | Resolved | Reopened (High, Design Impact) | API-REV-010 | API-04R10-sonnet.log ls16: calls Bash(error) → search_memory → list ×2 → propose; no write; `"saved": ""`. `checkCold` `:1762` |
| CR-014 | Resolved | Resolved (live) | IR-016, API-REV-010 | API-01R10-restore.log MR-09 solo and after MR-02 |
| CR-001…CR-011, CR-013 | Resolved | Resolved | IR-002…IR-016 | not affected |

- New or remaining finding IDs: CR-012
- Material score or classification changes: category 1 affected; route to Solution Designer
- Recommended recipient: Solution Designer
- Remaining risks or uncertainty: the miss is intermittent (UL-16 1 of 2 cold runs after IR-015; UL-31 2 of 2 saved). A redesign needs renewed approval if it changes the intended behavior.

### CRR-026 — Targeted review of IR-017 (SR-033, CR-012)

- Canonical review report updated: `code-review-report.md` (section "Targeted Source Review — Round 26")
- Review entry point and round: Implementation Review, round 26
- Review scope: `Targeted Delta Review` (4 files: `agent.md`, request text, template guard, fixture)
- Triggering role, report path, and finding or case IDs: implementation engineer, IR-017 (`implementation-handoff.md`), CR-012
- Relevant solution revision IDs: SR-033 (DEC-026/027/032/033)
- Relevant architecture-review revision IDs: ARCH-REV-021 (retained)
- Relevant implementation revision IDs: IR-017
- Relevant API/E2E revision IDs: API-REV-010 (F-771-09)
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail — Design Impact (CRR-025)
- Current authoritative result: Pass
- What changed in the review result and why: recording is now its own numbered, mandatory step, naming the file-tool write and placed before listing, in both `agent.md` and the request text. It also writes one line when nothing was found. The wording matches SR-033. There is no gate, platform write or new tool. DEC-032 guards and `checkCold` are unchanged.
- Supported product scenario / material-premise basis changes: None.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-012 | Reopened (High, Design Impact) | Resolved (source) | SR-033, IR-017 | `agent.md` steps 2–3; `runtime-request-text.ts` second sentence; template guard and `expectRequestProcedure`; IMP-61/62 |
| CR-001…CR-011, CR-013, CR-014 | Resolved | Resolved | IR-002…IR-016 | not affected |

- New or remaining finding IDs: none
- Material score or classification changes: category 1 back to 10; overall 10/10
- Recommended recipient: API/E2E engineer
- Remaining risks or uncertainty:
  - Live compliance on Sonnet 5.5. Per SR-033, another qualifying miss goes to the founder.
  - Warm turns may write the file on every request (rejected candidate, observation only).

### CRR-027 — Targeted review of IR-018 (SR-034, DEC-034)

- Canonical review report updated: `code-review-report.md` (section "Targeted Source Review — Round 27")
- Review entry point and round: Implementation Review, round 27
- Review scope: `Targeted Delta Review` (template text and config, two SKILL.md files, one request sentence, tests). Skill delivery traced through existing bootstrapper, asset copy, Claude materialization and `Skill` allowance.
- Triggering role, report path, and finding or case IDs: implementation engineer, IR-018 (`implementation-handoff.md`); no open finding
- Relevant solution revision IDs: SR-034 (DEC-034; FU-003 folded in)
- Relevant architecture-review revision IDs: ARCH-REV-022
- Relevant implementation revision IDs: IR-018
- Relevant API/E2E revision IDs: API-REV-011 (on SR-033)
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-026)
- Current authoritative result: Pass
- What changed in the review result and why:
  - The router's instruction is split into a short `agent.md` and two `CONFIGURED` skills, as SR-034 specifies. The SR-033 procedure is unchanged, plus a step-3 skip when there was no search.
  - The notice names the skill and keeps the "must" sentences.
  - The bootstrapper mirror is exact.
- Supported product scenario / material-premise basis changes: None.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001…CR-014 | Resolved | Resolved | IR-002…IR-017 | SR-033 steps carried unchanged into `answer-runtime-request`; IMP-63/64 |

- New or remaining finding IDs: none
- Material score or classification changes: none; overall 10/10
- Recommended recipient: API/E2E engineer
- Remaining risks or uncertainty:
  - Live compliance on the skill path (Sonnet 5.5).
  - `checkCold`'s call-0 assumption must allow a skill load first (test correction).
  - Optional step-1 wording, sent to the Solution Designer as feedback.

### CRR-028 — Targeted review of IR-019 (SR-034a)

- Canonical review report updated: `code-review-report.md` (section "Targeted Source Review — Round 28")
- Review entry point and round: Implementation Review, round 28
- Review scope: `Targeted Delta Review` (2 files: `answer-runtime-request/SKILL.md` step 1, its guard)
- Triggering role, report path, and finding or case IDs: implementation engineer, IR-019 (`implementation-handoff.md`); no open finding
- Relevant solution revision IDs: SR-034a (DEC-034)
- Relevant architecture-review revision IDs: ARCH-REV-022 (retained)
- Relevant implementation revision IDs: IR-019
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-027)
- Current authoritative result: Pass
- What changed in the review result and why: step 1 no longer says "first tool call", word for word as in SR-034a. The read is still required by step 1, the notice and `agent.md`, so CR-011 stays resolved. The guard was updated.
- Supported product scenario / material-premise basis changes: None.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001…CR-014 | Resolved | Resolved | IR-002…IR-018 | CR-011: notice "First read your saved routing knowledge as instructed." unchanged; IMP-65/66 |

- New or remaining finding IDs: none
- Material score or classification changes: none; overall 10/10
- Recommended recipient: API/E2E engineer
- Remaining risks or uncertainty:
  - `checkCold` `:1761` still asserts `calls[0]`, contrary to SR-034a's statement. API/E2E's correction must land with its evidence.
  - Live compliance on Sonnet 5.5 (reruns already requested).

### CRR-029 — Proportional test-code review after API-REV-011

- Canonical review report updated: `api-e2e-test-review-report.md` (new)
- Review entry point and round: Successful API/E2E Test-Code Review, round 1
- Review scope: the 15 cumulative durable test and fixture paths API/E2E listed (server e2e, fixtures, one unit test, web e2e probes and cases)
- Triggering role, report path, and finding or case IDs: API/E2E engineer, `api-e2e-execution-coverage-report.md` API-REV-011 (Pass)
- Relevant solution revision IDs: SR-025 B, SR-028, SR-033, SR-034, SR-034a
- Relevant architecture-review revision IDs: ARCH-REV-022
- Relevant implementation revision IDs: IR-016…IR-019
- Relevant API/E2E revision IDs: API-REV-011
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-028, source)
- Current authoritative result: Pass (test code)
- What changed in the review result and why:
  - The test corrections from code review landed: `checkCold` finds the miss relative to the search, not at call zero, and requires the lesson recorded before the proposal, not before listing. The live traces confirm it (qs19: Skill at 0, read at 1).
  - Updates to the existing tests follow approved changes.
  - No skips, `.only` or secret reads were added. The catalog check passed.
- Supported product scenario / material-premise basis changes: None.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001…CR-014 | Resolved | Resolved | IR-002…IR-019; API-REV-011 | CR-012 live: ls19 and qs19 searched, wrote and proposed; CR-014 live: API-01R10 |

- New or remaining finding IDs: none
- Material score or classification changes: N/A (no scorecard for test-code review)
- Recommended recipient: delivery engineer
- Remaining risks or uncertainty: the residuals API/E2E recorded; two cosmetic or low-risk test observations in the report.
