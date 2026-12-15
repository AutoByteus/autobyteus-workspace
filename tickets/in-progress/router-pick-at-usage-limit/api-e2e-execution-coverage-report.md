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
