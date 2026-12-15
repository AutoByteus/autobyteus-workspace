# API/E2E execution coverage report — autobyteus-771

Round 1 / API-REV-001, Large / High, CRR-002 implementation pass. Plan and upstream chain: api-e2e-coverage-investigation.md. Log: api-e2e-test-progress.md. History: api-e2e-revision-record.md. No prior result.
Source 88ee610ef6 on 940936fd26, handoff 10449ca7ab. E1: macOS, Node 22, pnpm 10.28.2; commands at worktree root with env -i PATH HOME=<private real temp> TMPDIR USER LANG=en_US.UTF-8. Evidence in this ticket's evidence/ folder.

## Cases

| ID | Boundary / command | Environment | Result | Evidence and signal |
|---|---|---|---|---|
| API-00 | Reused per implementation-handoff Checks Run; exact commands in evidence headers | macOS, Node 22.23.1 | Pass (scope only) | IMP-10-server.log 151, IMP-11-web.log 67, IMP-12-typecheck.log PASS, IMP-14-gates.log 0 new pairs (6 dispositions in handoff); IMP-04/05 unaffected journal, pending, settings, demo only; IMP-06 guards. IR-002 changed facts, mode and readers, not card layout/schema. No claim from IMP-03 failure or mocks for transport. |
| API-01 | Local MR-01/02 via in-process server, GraphQL/WS/MCP, scripted AGY + Grok. Command in log. | E1 | Pass selected | API-01-local.log: 2 passed; configuration alone, autoApprove false, starts without card on one accepted answer for two agents. SDK dist prepared after initial collection failure. |
| API-02P | Single-case source diagnostic, DEC-021. Command + temporary probe in evidence. | E1; mocked network, catalog, no actual peer | Fail | API-02P-source.log: peer.needsLaunch and outcome.launchNeeded both contain editor and writer. The serialized tool result names neither, with no pending ID. |
| API-02T | Raw delegate_task parser → service → remote path incl. RuntimeChoiceCheck → serialized answer. Command + reproducer in evidence. | E1; mocked network, admission catalog, model availability, sender, task index, history | Fail | API-02T-tool.log: ghost control names available members. Valid lead: peer lists /editor, /writer, final partial result only names Team. |
| API-02C | Vitest list only, filter and command in API-02C-list.log | E1 | Pass collection only | RC-03, RC-771A and RC-771B present. Not behavior. |
| API-01 remainder | MR-03…09/778, including negative modes | E1 | Next Round | After F-771-01 review/fix, check stale expectations before broader run. |
| API-02 | Paired RC-771A/B and remaining W cases | Two built local nodes | Next Round | After F-771-01, first run the focused pair below. One-minute load ~38–65 vs guard 20; no heavy build, stale dist never used as evidence. Then update RC-04/39–41, saved Task choice and other stale cases before broader runs. |
| API-03 | Built-server failure, deadline, restart, return-hop cases | Isolated scripted nodes | Next Round | After fix and mode/answer fixture updates. |
| API-04 | Configured live router | Isolated, vault-gated | Next Round | After API-03. No live exhaustion or inference claimed. |
| API-05 | Application service | Built server | Next Round | After API-03 harness; panel belongs to 844. |
| API-06 | Task Team and Org roots | Built server | Next Round | After API-03 harness; no substitution of mocked findAgent. |
| API-07 | Desktop browser + mobile shell, two clients | Isolated peers | Next Round | After API-02/03, update probes and check shared actions. |
| API-08 | Integration, remaining targeted checks, demo and fresh build | Clean source + macOS clone | Next Round | Final source and durable tests after fix; signing and foreign platforms belong to runners. |
| API-09 | Real desktop | Isolated app | Next Round | After fix and renderer/build checks. |

## F-771-01 — explicit remote choice loses the omitted members

**Reproduced, Fail.** UC-008 / DEC-017, DEC-021 / SR-017 / contract §4, W12 correction path. Give beta a Team with no defaults, choose the valid offered model for lead only. Expect no start, no card, and a refusal that identifies both remaining agents so the caller can correct its choice. The service returns only:

> There is no default runtime configured for the target agent team Partial Crew on node "beta", and Model Routing is off on node "beta".

The agent cannot tell which members need launches. This is not a request for a card. Wrong-member control “ghost” does yield corrective detail; the problem is specific to a valid but partial choice. No assertion about actual node settings follows from that “off” text.

**Reproduced boundary** (API-02P/T): resolver → RemoteDelegationReceiver gives NO_DEFAULT_RUNTIME with both names; PeerClient passes both on; TaskDelegation.toPeerRun returns launchNeeded. RemoteDelegation.delegate correctly skips pending creation for explicit choices, returns the outcome unchanged. TaskDelegationToolService uses toDelegateTaskResult: for a non-pending refusal only delegated and message survive. The message names the Team, neither agent. See src/agent-collaboration/execution/{task/task-delegation,remote/remote-delegation}.ts, src/agent-tools/task-delegation/task-delegation-tool-serialization.ts:29–35, src/remote-collaboration/{channel/peer-client,domain/remote-refusals}.ts under autobyteus-server-ts. No changes to product code. Transport, persistence and renderer not proven here.

**Repro** (worktree root, E1, existing Node 22 dependencies, prepared source): extract either diagnostic exactly as its header describes, remove the temporary file afterward. Prefer API-02T, which enters with raw tool arguments. Use a disposable HOME and no live variables. After correction also exercise actual paired nodes:

    pnpm -C autobyteus-server-ts test:integration:prepare
    RUN_AGY_FAILURE_E2E=1 ANTIGRAVITY_CLI_COMMAND="$PWD/autobyteus-server-ts/tests/fixtures/agy-failure-cli.mjs" pnpm -C autobyteus-server-ts exec vitest run tests/e2e/remote-collaboration/remote-delegation-two-server.e2e.test.ts --no-watch -t 'RC-03 |RC-771'

## Acceptance-Criteria Proof

No separate AC numbering in requirements. Criteria below use UC/REQ, latest decisions and V/W. All not-proven items await the next round because of F-771-01, not an accepted risk.

| Criterion | Finding and evidence |
|---|---|
| UC-008 DEC-021, W12 related correction rule | **Fail** API-02T-tool.log: compare partial with the preceding peer array. API-02P-source.log: outcome → tool strips names. No pending ID as required. W11 peer report, explicit success and W12 missing model specifically Not Proven. |
| UC-004 DEC-019/020 V11 W9 W18 | **Pass scoped** API-01-local.log: “Accepted: 2 choices for runtime request rq_66f077e4.” engineer + reviewer only, delegated true, no pending selection. Unconfigured inheritance MR-01 also green. Immediate means no human approval, not zero router processing time. Nonempty settings and negative variants remain Not Proven. |
| UC-007 DEC-016/019 W1–8,10,13–17 | Not Proven: IMP-04/05,10 pending, resolver and card unit/component scope only. Need API-02/07 for peer-only options, actual notice, two claims, stale choice and restart while starting. |
| UC-001/002 REQ-001/003/004 V1–7,12–13,22–24 | Not Proven: IMP-10-server.log switch-proposals (9), person-switch-recorder (4) and settings (8); IMP-11-web.log 67; IMP-13-render.log fixture only. No live 35 s/40 s, real client claims, run continuity or feedback evidence. API-03/04/06/07 required. |
| UC-003/005 V8–10; REQ-006 V5,17,21,24 | Not Proven: IMP-10 facts and listener unit scope. Need API-03/06 history vs restored delegated roots, no open failure, system exclusions. |
| UC-006 REQ-006 V14,19–20 | Not Proven at app and header boundaries. IMP-10 recorder evidence only; need API-05/07. |
| REQ-002 V11,15–16 | Partial: API-01 accepted new tool, IMP-10 model-router-tools (6), propose-runtime-and-model-and-records (4). Negative runtime and actual correction cases Not Proven. |
| REQ-005 DEC-011 V18,25 | Scoped reader coverage via IMP-04 journal, IMP-10 switch-records-and-launch-history (6). Existing file ignored and no stale runtime references to be confirmed after fix; Not Proven end to end. |

## Durable changes, persistence and confidence

Server paths under autobyteus-server-ts/tests: 9fbb7e300a fixtures/agy-failure-cli.mjs and e2e/model-routing/model-routing-delegation.e2e.test.ts (new tool, request, settings and mode); 299af28221 e2e/remote-collaboration/remote-delegation-two-server.e2e.test.ts (reuse Team creator, optional peer launches, RC-771A/B). Collection only on the latter. No removal or legacy shim. Directly usable, no migration: old journal/optional attribution, pending replay and new proposals have scoped reader checks, not full restart proof. S-04 thrown start can remain starting until restart; test W7, not a second finding.

| Category | Repository | Final | Support / remaining proof |
|---|---:|---:|---|
| Requirements | 50% | 50% | W18 proven; DEC-021 fails; prove remaining UCs. |
| Boundary directness | 50% | 50% | Actual service and local E2E; need built nodes and live cards. |
| Integration realism | 50% | 50% | Local MCP, mock peer transport; need two processes and a configured real router. |
| Environment/identity | 75% | 75% | Isolated current source, controlled provider, not paired identity or production mobile. |
| Failure/lifecycle | 50% | 50% | Correction fails; need restart, claims and clocks. |
| User surfaces | 50% | 50% | Upstream fixtures only; need desktop, phone and isolated app. |
| Durable regressions | 50% | 50% | Two local cases green; unexecuted pair and stale assertions await revision. |

Mean 375/7 = **53.6%** both; no broader run. **Broader validation Required** after fix: built servers, paired clients, live router and isolated app to close the named gaps. No evidence exception requested: this is an executable product failure rather than an inaccessible criterion. No user-only claim.

**Result: Fail.** Preliminary Implementation Defect, recommended owner implementation_engineer after code_reviewer focused failure-origin review. Not a successful-test review. No prior failures.

Cleanup: isolated MR root clean (API-01 leftover empty); temporary probes removed, source retained only in evidence. Moved both generated untracked application SDK outputs out of the worktree to the mode-700 scratch directory /private/tmp/771-api.KWuxcXXJ with disposable HOME and local logs. No server, browser, user DB or live provider session left by this run. Other roles' uncommitted contract, solution and review files excluded.

## Round 2 — API-REV-002 (current: Fail)

IR-003 cddaee5128 reviewed CRR-004; evidence handoff 685bfede4c. Same E1. Round 1 above historical.

| ID | Boundary / command | Environment | Result | Evidence and signal |
|---|---|---|---|---|
| API-02T | Reused same raw parser probe and service regression | E1 | Pass source | IMP-15-refusal.log: 1 passed, editor and writer named, IMP-16-refusal.log 45 passed. Only docs since. API-00/API-01 local retained by delta. |
| API-02P | Same source chain, diagnostic adjusted for internal field no longer propagated after formatting. Command in evidence. | E1 | Pass | API-02P-fixed.log 1 passed: editor (/editor), writer (/writer) at tool now. |
| API-03D | Vitest usage-limit-router-deadline, real SwitchProposals → FallbackChooser → ModelRouter/ModelRouterAgent → ProposalLog; synthetic facts, failure, run service and time | E1 | Fail | API-03D-clock.log: 1 pass (silent at 35000 ms), 1 fail (cold absent at 40000 ms, storedMs 41000). |
| API-03W | Real elapsed time and PersonSwitchRecorder invoked directly; command + reproducer in log | E1; real store, held synthetic run activation, no live inference | Fail | API-03W-wall.log READY 40101 ms with no record; simulated committed tap null/null; write 41002 ms. |
| API-03D final | Same with in-flight write synchronization | E1 | Fail | API-03D-clock.log final regression: same timestamps. |
| API-02C | Vitest list MR-05 and paired setup, stale changes, RC-771A/B | E1 | Pass collection | API-02C-round2.log: 10 collected only. |
| API-00, API-01 local | Round 1 evidence + IMP-17 (server gate before new test edits) | E1 | Reused scope only | No touched local paths except future reset in unselected MR-05. See API-01-local.log; IMP-17-gates.log covers IR-003 only. |
| API-01 remainder, API-02 built pair | MR-03…09/778, RC-03/771A/771B then wider updated cases | E1 | Next Round | F-771-02 below. Host 1 min load samples 24–55 over threshold 20; project guard precluded build. No proof from stale dist. Use pair command above after rework. |
| API-03 remainder, API-04 | UL, peer and failed-turn harness updates; isolated live provider | Built server | Next Round | After deadline fix. Verify configured router on/off, late classification, auto path, actual switch attribution and next request. No real usage exhaustion or inference claimed. |
| API-05, API-06 | Application and delegated roots | Built server | Next Round | After timing fix + API-03 setup. Org task agent/member, standalone task Team, stopped history not proven by a live root. |
| API-07, API-09 | Two clients, production mobile and isolated desktop | Isolated peers | Next Round | Need corrected clocks, updated web fixtures and built peers. Verify competing taps, stale model, W7, poll and notice. |
| API-08 | Integration, gates, demo and fresh macOS clone | Final source | Next Round | New fix and test changes pending; no fresh-release proof. |

### F-771-02 — startup can outlive the proposal window

**Fail, reproduced** for UC-001 REQ-003, AR-002, V2, V22 timing invariant, contract §§5–7. The router answer is due 35 s after the failure (not 35 s from startup), leaving 5 s for persistence. The stop-asking behavior itself works. A router already started but silent yields a stored node fallback at +35000 ms. With only run creation held unresolved, the card stops asking at +40000 ms without a stored proposal; the record appears at +41000 ms when creation is released. The timer never bounded that await. API-03D-clock.log also shows the silent-case reason still says “no valid answer within 40 seconds” at +35000; do not treat that text as the clock.

Independent wall clock (API-03W-wall.log): +34004 ms asking; +40101 ms ready, showing a computed node fallback with no failure explanation, log null. Invoking PersonSwitchRecorder directly with this displayed selection as if committed records proposedBy:null/accepted:null. That is expected recorder behavior without a proposal, not a second recorder defect. At +41001 ms the run was released; +41002 ms the proposal appeared with a busy reason. The resulting race can miss feedback and give a later screen a different explanation. No claim that a real provider took 41 s, that a person switched, or that a late model answer was accepted.

**Why:** src/model-routing/services/model-router.ts carry() awaits agent.ensureRun before installing the budget timeout or enqueuing. ModelRouterAgent.ensureOnce awaits the creation or restoration of a command-ready run. AgentRunService.createAgentRun includes preparation and activation; a cold launch is not a guaranteed synchronous operation. When readiness finally resolves, RoutingRequestQueue discards the expired request correctly, but only then can FallbackChooser return and SwitchProposals append. The deadline was passed correctly. This is a startup wait, not a slow disk, missing model, busy CI, or a stale fixture. The durable regression uses the real routing services and disk store, stubbing the agent-run port, failure facts and runtime data. The wall probe uses the same service boundary without a simulated clock. No product edits.

Reproduce at worktree root on Node 22, E1 with private HOME, clean env, installed dependencies and pnpm -C autobyteus-server-ts prepare:source (if needed):

    pnpm -C autobyteus-server-ts exec vitest run tests/unit/model-routing/usage-limit-router-deadline.test.ts --no-watch

Optional wall-clock probe: extract source after marker in API-03W-wall.log as specified in its header and remove after running. No provider required for either. First diagnostic silent double omitted isActive; fixed before comparison. Final regression explicitly drains an observed append before inspecting durable state.

### Acceptance-Criteria Proof — current delta

- **F-771-01 resolved at source**, UC-008 DEC-021: API-02P-fixed.log, IMP-15/16 show both addresses, retry action and no pending ID. Original diagnostic inspected a private field no longer propagated after formatting; moved observation to the pre-format return and kept tool assertion. W11/W12 and paired acceptance still Not Proven; RC-771A now checks addresses, guidance and no false setting claim.
- **UC-001 REQ-003 fails** timing as above. API-03D silent control proves the normal deadline at this boundary. V2 startup, V22 shared deadline not satisfied; V22 three-way burst itself Not Proven. REQ-004 only direct recorder observation without a stored proposal, not a full switch. V7 restart Not Proven.
- UC-004 scoped local W9/W18 proof unchanged. Other UC, REQ and V/W statuses from round 1 remain Not Proven for the same reasons, pending outstanding cases above. No user-only or accepted unverified risk.
- Durable additions: 1e944ab0cf tests/unit/model-routing/usage-limit-router-deadline.test.ts; ed9cd7b0b0 server tests/e2e/{model-routing/model-routing-delegation,remote-collaboration/remote-delegation-two-server}.e2e.test.ts (future reset, RC-04/09/26/39–41, stronger RC-771A and shared approval helper). Collection only on these E2Es. Persisted-data policy unchanged; the proposal store's ordinary current reader was used, not a compatibility branch.

### Confidence and result

| Category | Repository | Final | Basis / remaining proof |
|---|---:|---:|---|
| Requirements | 50% | 50% | Explicit refusal fixed, deadline fails. |
| Directness | 50% | 50% | Real services and store, outstanding actual clients/peers. |
| Integration realism | 50% | 50% | Wall time confirmed, control over startup, missing live provider and transport. |
| Environment | 75% | 75% | Isolated current source, not a paired production environment. |
| Failure/lifecycle | 50% | 50% | Late store reproduced; restart and first action still outstanding. |
| User surfaces | 50% | 50% | Service card reads, no new browser/app proof. |
| Durable regressions | 50% | 50% | New red regression; stale UL/browser harness work outstanding. |

**Fail, 53.6%** (375/7 both phases). **Broader validation Required** after rework, not performed. Host load limited heavy runs, not the reason for the failure. No permanent environment exemption needed. Preliminary Implementation Defect for implementation_engineer after code_reviewer focused failure-origin review. Temporary sources removed; test-owned clock state removed by tests. SDK outputs restored to private round-1 scratch after use. No live sessions or process left by this round.
