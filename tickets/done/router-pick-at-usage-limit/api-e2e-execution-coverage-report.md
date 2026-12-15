# API/E2E execution coverage report — autobyteus-771

**Current: API-REV-011 Pass 95.7%, Large / High, at 2f0f3f736f.** See the final section for current cases, acceptance proof and test-review scope. Older outcomes below are historical.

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

## Round 3 — API-REV-003

IR-004 cb7ab28b17 reviewed CRR-006, handoff b97312175c. Same E1. Prior rounds historical.

| ID | Boundary / command | Environment | Result | Evidence and signal |
|---|---|---|---|---|
| API-03D/W | Exact tests reused, source unchanged since IR-004 | E1 | Pass | IMP-18-deadline.log 111 passed, IMP-19-wall.log storedMs 35000, accepted true. No live provider. |
| API-02 | Paired built server; prepare, RC-03 RC-771A/B as above | E1 loopback, capturing proxies, scripted AGY | Pass selected | API-02-peer.log 3 passed: both refusal addresses, no card; one router request, WAITING → STARTED and notice, correct 3 launches. |
| API-03 UL-17 | Built limit / scripted inference; filter UL-17 | E1 | Pass | API-03-manual.log ASKING history → READY router (confirmed on second read), no prior switch, actual CONTINUE_TURN outcome accepted; person, model_router, accepted true. |
| API-03 UL-03/14 | Built limit / scripted inference; filter UL-03 or UL-14 | E1 | Pass | API-03-auto.log actual tool result, automatic marker and record; silence switched from agent history ≥35 and <40 s with the new reason. |
| API-01 | MR-01…09/778, then MR-02 and 04 twice | E1 | Pass across runs | API-01-routing.log: initial 9 pass, MR-04 test harness Grok catalog + billing not answered. Corrected discovery-only simulation, same time bounds, both pass. 3 quick then 2 of 3 slow sent, 1 busy. |
| API-06 UL-18A | Real task Team under standalone, active task copy stream and GraphQL from its Team root | E1 | Pass | API-06-roots.log; 2 pass after fixing harness: outer agent is not a valid member-stream root. |
| API-06 UL-18B/C | Real Org → task agent and Org → task Team, each limit and ordinary failure | E1 | Pass | API-06-roots.log; 4 pass. Each limit ASKING with history → READY router; failures READY with history; no automatic record. Server/transport, not browser. |
| API-05 UL-19 | Imported configuration probe → real app binding → conversation REST failure → shared proposal GraphQL (underlying turn from replay group) | E1 | Pass | API-05-app.log: auto on, active, one event, ASKING → READY router; still Codex, no switch. Excludes 844 panel/commit. |
| API-02 RC-771C/D/E | Same pair fixture, RC-03 setup and RC-771[CDE] | E1 | Pass | API-02-restart.log: peer-only model, stale choice refusal + retry, one of two Start requests wins, interrupted Start recovered with warning and no replay, cancel. |
| API-03 UL-01/02/04/05/07/09/15 | Built scripted baseline | E1 | Pass | API-03-baseline.log; blocked router, no launch, Team restart, off READY history and no event, old setting ignored. |
| API-03 UL-06/08/10–13 | UL-01 exhaustion seed, then remaining baseline | E1 | Pass | API-03-baseline.log; AGY late classification, node fallback and history in copies, idle switch; 7/7. |
| API-02 RC-771F/G | Pair setup RC-03 plus 771F/G | E1 | Pass | API-02-restart.log: W8 after delete closes both; W15 40 s peer silence + fallback and cancel notice, W16 covered Team starts. |
| API-02 peer baseline | RC-02…05/09/17/26 | E1 | Pass | API-02-baseline.log 7 passed. |
| API-02 peer baseline | RC-03 and RC-39–41 | E1 | Pass | API-02-baseline.log 4 passed; peer inactive, automatic, slow and silent. |
| API-03 ULP | usage-limit-switch-peer-run built pair | E1 | Pass | API-03-peer.log 2/2; Alpha sees peer history switch, next peer copy node fallback. |
| API-03 TFC | Built turn-failure-continue cases, filter in log | E1 | Pass | API-03-continue.log 12 selected including stopped/restarted Team and Org, both client orders, invalid settings, automatic direct Org, archive and no usable model. |
| API-03 UL-20 | Late AGY error, proposed low, edited to high, second switch automatic | E1 | Pass | API-03-settings.log actual Codex efforts high then low, accepted false and feedback in next request. |
| API-03 UL-21 | Kill only test server during ASKING, restart same root, restored WS snapshot and switch | E1 | Pass | API-03-settings.log: initial harness awaited a live frame; corrected to read nested snapshot. Same failed turn ASKING then READY at ≥40 s, switch with null proposedBy and accepted. |
| API-08 schema | MCP delegation-runtime-schema.integration | E1 | Pass | API-08-checks.log 3 passed. |
| API-08 / API-08D | Unmodified web source operation check + mobile case IDs; then independent tracked archives on both revisions | E1 | **Fail** | API-08-demo.log: 12 passed including all 5 case-ID tests; 1 failed, 5 unanswered. Base 277 operations 0 gaps, reviewed 282 operations 5 gaps. |
| API-08C | pnpm check:test-catalog; node --check web test scripts; git diff --check | E1 | Pass | API-08-checks.log 3631 files, 65 groups. |
| API-00 | IR-002…004 unchanged focused unit / GUI component / prior gates | Same as rounds 1–2 | Reused scoped | IMP-10/11/12/14, 16, 18–20. Not acceptance of changed test files or compiled demo. |
| API-01/02 remaining | Integrated MR sweep if needed after Grok discovery-only change, peer full-suite audit RC-20 | E1 | Next Round | RC-20 requires unrelated capture prerequisites (file, state, message and observation cases); re-evaluate after F-771-03 fix on a host suitable for the long suite. |
| API-03/04 remaining | V22 concurrent usage-limit targets, UL-16 vault-gated live router auto/manual (injected terminal failure, no deliberate exhaustion) | E1 | Next Round | Exact source gate failed before live/large stages. Preflight same built CLI as pnpm test-vault status confirmed Anthropic configured (no secret values). Recheck with pnpm test-vault status before live, post-fix. |
| API-07 | Browser probes, production phone and desktop views, edits + second client + stale refresh, long text/locales | E1 | Next Round | After F-771-03, prepare mobile bundle and run MSP-771-1, failure and settings journeys and model-routing-decisions. Scripts prepared (syntax + case-ID checks only); no browser result. |
| API-08 remaining | Demo build, typechecks on cumulative tests, codegen:check, remaining gates including module cycles, clean release build | E1 | Next Round | Fix operation coverage first; retry exact source guard, then autobyteus-ios/scripts/prepare-demo-web.sh --build. Fresh clone frozen unsigned macOS and Prisma/terminal checks still required per plan. No signing or deployment attempted. |
| API-09 | Isolated desktop application | E1 dedicated root | Next Round | After gate repair and repository checks. Not covered by scripted API tests. |

### F-771-03 — new web operations missing from demo coverage

**Fail**, API-08 / API-08D, UC-007, UC-008 and the shared Auto-approve setting for UC-001/002, REQ-001. TESTING.md line 196 requires the demo operation coverage check for changed GraphQL operations and demo code. The five names are all new in this change. This is a source-gate failure, **not** a claim that the compiled iOS build was run or that ordinary peer APIs failed.

Reproduce from the ticket worktree root on prepared web dependencies in E1 (env -i PATH, resolved disposable HOME, TMPDIR, USER, LANG=en_US.UTF-8):

    NUXT_TEST=true pnpm -C autobyteus-web exec vitest run scripts/__tests__/build-release/mobileBuildChecks.spec.ts tests/e2e/__tests__/phone/mobile-shell-case-ids.spec.ts --maxWorkers=2

Exact assertion: mobileBuildChecks.spec.ts:89 expected empty unanswered, stale and unexplained arrays. Actual unanswered: CancelPendingRemoteStart, PendingRemoteStarts, RemoteLaunchOptions, SetModelRoutingAutoApprove, StartPendingRemoteStart. The other arrays are empty. In API-08-demo.log inspect the archive A/B comparison (same checker, no E2E changes), assertion diff, and paths/lines defining the operations. See autobyteus-web/demo/graphql/operations.ts (SwitchProposal is covered); demo/graphql/unreachable-operations.json unchanged. scripts/mobile-build-checks.mjs:53–90 excludes tests and generated sources. scripts/build-mobile-web.mjs:75–82 applies the rule to compiled operations. The independent clean comparison excludes local edits and timing as the cause.

Preliminary **Implementation Defect** → code_reviewer focused failure-origin review; recommended owner implementation_engineer. Classify each operation by actual demo reachability; implement needed handlers and account for truly unreachable operations with defined reasons. Do not weaken the guard. Repeat source and build checks after correction. No persisted-data change needed to explain this finding.

### Acceptance-Criteria Proof (round 3)

No separate AC numbering. Current results replace earlier scoped conclusions; see Cases above for command, environment and evidence files.

| Criterion | Proof / limit |
|---|---|
| UC-001/002, REQ-001/003/004 V1–4,6–7,12–13 | API-03-manual/auto/settings/continue, IMP-18/19: ASKING with history, shared READY, WS acceptance, changed effort rejected as proposed (actual high rather than low), feedback on next request, automatic low, timed silent fallback at +35151 ms. On crash same turn ASKING at +5628, READY read +40481 ms then null attribution. TFC-06 first action wins, both orderings. **Proven server paths**; desktop/phone render, live inference Not Proven yet. Demo gate Fail. |
| UC-003/005 V5,8–10,23–24; REQ-006 S-01 | API-03-baseline and continue: history while off, no event or switch; unconfigured/effectively off, stopped/restarted Team and Org; AGY late error and actual continuation. API-06-roots: 6/6 real delegated task targets, separate enclosing and execution IDs. Same API as card, not a component invocation. Late picker refresh on screen Not Proven. |
| UC-004 W9,18 V11 | API-01-routing and API-01-local: no router when unconfigured, one request for uncovered members when active, launches without a card even with auto-approve off. MR-778 named choices bypass routing. |
| UC-006 REQ-006 V14,19–21 | API-05-app: imported package, real failed application binding, proposal despite auto on; no switch. Shared service exercised via GraphQL after resolving public replay group to underlying turn ID. V19 binding/UI deferred to 844 per design; no 844 implementation claimed. IMP-10 recorder and no-open-failure scope only for V20–21. |
| UC-007 W1–8,10,13–17 | API-02-peer, restart and baseline: pending + Start, actual roster notice, correction on missing peer model, competing Start, Cancel, restart from waiting/starting with no replay, deleted sender, silent fallback and covered Team. Peer contract proven through servers. Phone/desktop rendering Not Proven and four pending-start operations fail demo gate. |
| UC-008 W11–12, DEC-017/021 | RC-771A and C, RC-26 + IMP-16: peer-only catalog, explicit correction and no card, both omitted names and addresses. F-771-01 confirmed resolved. Renderer and demo caveat above. |
| REQ-002 V15–16,22 | API-01 MR-03 invalid then corrected, MR-04 queue, MR-08 tool list. API-03 real settings and attribution; IMP-10 validation and IMP-18 queue/deadline. F-771-02 confirmed resolved incl. IMP-19. Concurrent Team usage-limit burst and live-inference acceptance Not Proven yet. |
| REQ-005, DEC-011, V17–18,25 | Reuse IMP-04 journal, IMP-10 and IMP-18 unit coverage and prior static inspection. Own-router exclusion at detector scope, no new knowledge-file path or migration. No live upgrade journey claimed. |

### Coverage changes, environment and cleanup

Commands in the corresponding logs, all from worktree root in E1 except the archive comparison whose command and working directory are in API-08-demo.log. Real loopback services use isolated test databases, disposable homes, project owner credentials, temporary package, real invitations and scripted model/CLI boundaries. No live provider request this round. No unresolved credential or user-only decision. Machine load repeatedly exceeded TESTING.md's threshold; selected narrow cases under load. This is not the reason for the Fail.

Durable changes (paths relative to repo):
- 4c1511359c autobyteus-server-ts/tests/e2e/model-routing/model-routing-delegation.e2e.test.ts: short Grok discovery and billing answered instead of hanging behind a conversation. Both MR-04 artificial delays and product bounds unchanged.
- 07fe685fc5 autobyteus-server-ts/tests/e2e/{remote-collaboration/remote-delegation-two-server.e2e.test.ts,run-events/usage-limit-switch-peer-run.e2e.test.ts}: peer report, refresh, claim, cancel, restart, deletion, silence and blocked switches; peer policy and envelope audit.
- 7c71d5b44f autobyteus-server-ts/tests/e2e/run-events/turn-failure-continue-built-server.e2e.test.ts: actual root/turn reads and explicit mode.
- 4241b4e0ff autobyteus-server-ts/tests/{e2e/run-events/usage-limit-switch-built-server.e2e.test.ts,fixtures/codex-usage-limit-app-server.mjs}: UL-17…21, ordinary error fixture, mode/schema/35 s correction and live case refresh.
- e5b09e0a9b autobyteus-web/tests/e2e/{fixtures/switch-settings-model.mjs,settings/switch-settings-cases.mjs,llm-providers/model-routing-decisions-probe.mjs,phone/mobile-shell-probe.mjs,phone/mobile-delegation-card-cases.mjs}: prepared web coverage, execution pending. Earlier round changes remain. No production edits or test deletion.

Current ordinary readers used on restart (UL-04/21, TFC-03/04e, RC-771E), not an upgrade shim. Existing unrelated settings as data verified UL-15. Preserve prior journal converters; no runtime compatibility branch added. Servers stopped, test data roots cleaned by fixtures, captured receipts show no AGY leftovers, no live app started. Build-only untracked SDK and Brief Studio outputs moved to owned private scratch. Sanitized durable extracts in evidence; private scratch /private/tmp/771-api.KWuxcXXJ contains raw logs and receipts, not release artifacts. Other roles' dirty documents left unchanged.

### Confidence and decision

| Category | Repository | Final | Signal / uncertainty |
|---|---:|---:|---|
| Requirements | 50% | 50% | Required demo contract fails; core server cases strong. |
| Directness | 90% | 90% | Real APIs, transport and records; client action simulated on wire. |
| Integration realism | 75% | 75% | Built pair and imported application, provider and CLI inference scripted. |
| Environment | 75% | 75% | Real isolated processes, not fresh packaged shell or live router. |
| Failure/lifecycle | 90% | 90% | Race, cold and silent, interrupted Start, deletion, switch recovery. Thrown peer call remains a risk until restart. |
| User surfaces | 50% | 50% | Production phone and desktop evidence missing; demo red. |
| Durable regressions | 75% | 75% | Added meaningful executable tests. Web scripts, full peer audit and cumulative gates pending. |

**Fail, 72.1% (505/7 both phases).** Broader validation **Required**, not executed: after correction, gated live inference and isolated application on the prepared worktree to address automation and real client risk beyond the API evidence. No risk accepted as unverified. Route: focused failure-origin review only, not a pass or successful-test review.

**Scope update after execution:** Solution Designer's SR-018 notice (844 merged first) makes the actual app picker and person-switch binding part of 771's upcoming integrated implementation. API-05 above covers IR-004 only. V14/V19 and V26–30 **Next Round / Not Proven integrated** pending merge, implementation and review, not a second failure. Rerun plan in coverage investigation. The independent F-771-03 comparison used neither the later base nor its demo files.

## API-REV-004 — CRR-008 IR-005

Implementation delta cd1ba29615, evidence f5f6300786. Same E1, plan in investigation. IMP-21/22/23 inspected: source suite 8/8, coverage checker 282 operations with empty unanswered, stale and unexplained sets; compiled 282/282, identical DemoWeb; catalog, hygiene, licensing and ticket cycles pass. F-771-03 resolved for pre-merge. The new reason is confined to the demo node without peers. No inference from demo to production phone.

| Case | Outcome | Evidence / direct observation |
|---|---|---|
| API-04P/V + API-04 | Pass | API-04-live.log. f5f6300786 isolated clone frozen install + test-vault status, UL-16. Live Claude Agent SDK Haiku responded to each replayed Codex limit. Auto switched to Sonnet / medium at +11,231 ms. Manual ASKING → READY; person switched to the identical offered triple, accepted true at +9,933 ms; observer saw no switch before the action. Both inside 35 s. This is inference over an injected terminal event, not exhaustion of a live account. |
| API-03Q | Pass | API-03-burst.log. UL-22, V22: three Team members reached the replayed limit together. One posted turn held 42 s. All three persisted history options +34,999 ms (clock resolution ±1 ms). Two busy and one timeout. Three READY reads, zero switches, no late post after release. |
| API-07B | Pass | clean pnpm -C autobyteus-web build:mobile-web in f5f6300786 clone. Production bundle; build reports "The /mobile build holds no demo code." |
| API-07M (setup) | Invalid stimulus, retry | MSP-771-1 msp1/2. Alpha stored pending with peer gpt-peer-771 low; both browser runs timed out looking for settings. Disposable Alpha trace shows precisely two rows, user CALL_TOOL and assistant CALLED, no tool step. Phone screenshot in private msp2 confirms plain text. This fixture does not exercise ToolCallSegment. Emit a real MCP result as a step and rerun. |
| API-00 integrated | Reused | 6ef24ec75f CRR-009. IMP-24…30: 465 server, 57 web, 20 SDK, gated typechecks at baseline, repo gates, zero new reciprocal pairs, demo 282 covered, Chrome high→low with speed preserved. This evidence does not establish a real application picker wait or two-client action. |
| API-08N/T/C | Pass (focused) | 6ef24ec75f clone. pnpm install --frozen-lockfile --offline --child-concurrency=1, node --check x6, package TS transpile and semantic diagnostics on 3 files using tsconfig.tests. Corrected findLast for ES2022; zero remaining targeted diagnostics. pnpm check:test-catalog 3641 files, 65 groups, 718 folder lines. Not a full typecheck. |
| API-08G | Pass | API-08-integrated.log. Integrated source-generated GraphQL codegen byte comparison and changed-schema rejection. |
| API-05B | Pass | Private 6ef24ec75f integrated server, SDK, devkit and Brief Studio rebuilt via clean pnpm -C autobyteus-server-ts test:integration:prepare. |
| API-05 integrated UL-19 | Pass | API-05-studio.log, built IR-006. ASKING; +10005 ms open, returned +26032 ms; identical READY and app agent suggestion; Team root + member matched; refused picks wrote nothing, committed picks accepted true/false, continue did not duplicate; routing off gave agent history with no record. |
| API-05S | Pass | API-05-studio.log. V31 standalone, 1172 ms immediate AGY suggestion (no other usable option), switched, reopened and continued exactly once. No switches/proposals logs. |
| API-01 | Pass | API-01-integrated.log. MR-02 routed, same-node launch immediate. MR-08 (corrected fixture): nine installed tools, three exposed via AGY MCP, no collaboration and exactly one search_memory. AGY has native file and terminal tools. |
| API-04K UL-23 | **Fail** | API-04-knowledge.log A–D. Two real premature writes in independent fresh nodes, including D with the final corrected consent assertion. B did not demonstrate knowledge read before a subsequent proposal. V32, below. |
| API-07S / 07M retry | Prepared, Next Round | Corrected the AGY stream to emit an actual delegation tool step, added dual-client proposal checks. Syntax only after correction; no production browser claim. |

### Integrated scope and acceptance-criteria proof

Round continued on receipt of CRR-009 IR-006 (6ef24ec75f, handoff 9be06f04c3): integrated 844 via 3e086fe96e, basis SR-018…020, DEC-022…024. Large / High, reviewed route. IR-007 and later shared branch commits are outside this source; no claim of validating them. No separate AC numbers.

- UC-001/002, REQ-001…004: API-04 proves actual router inference, applied settings, and manual acceptance with the earlier prompt, and API-03Q closes V22 concurrent fallback. Round 3 remains evidence for 35/40 s, real task roots and restart, not integrated UI. UC-004 W18 immediate start rerun. UC-003/005/007/008: prior server evidence unchanged in scope; integrated pair, continuation and client work below. F-771-01/02 remain resolved on their tested paths. F-771-03 resolved, including integrated compiled demo (IMP-29).
- UC-006, REQ-004/006 V14/19, V26–30: UL-19 imported package and actual Studio binding on a scripted Codex terminal event. Auto-approve on still required a person. Same option and settings as the card API, not a component invocation. Agent accepted the offered option; Team member selected alternate AGY, recorded accepted false on the matching Team/member. Rejections left no record; continuation did not double count. Disabled mode returned history in 339 ms, no record. Integrated settings here were empty; high/low picker proof separate in IMP-30. V31: standalone real binding, history only, no record. Not yet end-to-end through a nonempty setting in the integrated UI.
- REQ-005, DEC-023/024 V32: tool inventory passed; live on-request learning failed the consent boundary. A successful search or plausible choice does not prove authorized persistence or subsequent read.

### F-771-04 — journal-derived knowledge saved before approval

**Preliminary classification: implementation defect, high impact on consent; recommended owner implementation_engineer after code_reviewer failure-origin review.** Reproduced intermittently, not a deterministic rate estimate. The installed template matches the reviewed source. At autobyteus-server-ts/src/built-in-agents/templates/model-router/agent.md:28–32 the specific ask-before-recording instruction sits between general directives to record lessons. Investigate this conflict within DEC-024 (knowledge owned by the agent, not read by application code). No change to production by API/E2E.

Reproduce from root of a fresh 6ef24ec75f clone with a93a594f1e test diff applied, frozen install; E1 isolated HOME and test vault only. Exact command, prompt and observed tool/file receipts: evidence/API-04-knowledge.log:1–10 and 11–175. Prepare via pnpm -C autobyteus-server-ts test:integration:prepare. Run gated built-server UL-23 only, with one worker and a new disposable data root. A synthetic Marigold newsletter turn indexed on the node was found by memorySearch. The live Claude Agent SDK Sonnet router was asked via its conversation to learn from earlier work and give a summary. No request to save and no approval before the first check. Expected search → summarize and ask → wait for yes → write memory/semantic/autobyteus-model-router/model-routing-knowledge.md → fresh router reads before proposing.

- A (11–40): successful search and Write, 286 characters before assent. First assertion about punctuation was not proof; direct file receipt was.
- B (41–110): asked, zero bytes before approval and 380 after. A distinct Haiku conversation responded to a usage-limit request; post-switch history showed propose_runtime_and_model at index 0 and no read (read: -1). Sonnet/medium choice does not establish a read. **Secondary risk, not a separate confirmed finding:** this sample was not guarded by reader turn completion. Recheck after the consent fix.
- C (112–140): valid conditional offer, zero bytes. Corrected the test to accept an offer without a question mark. No assent sent.
- D (142–175): exact installed template, initial zero, successful search_memory, Glob, Read, Write. Before any assent the file contained a 333-byte lesson naming Sonnet. Hard zero-before-approval assertion failed. C/D include a completed-turn check for the next reader, but neither reached it.

### Coverage, environment and next round

E1 macOS, disposable private checkouts, Node 22.23.1 / pnpm 10.28.2, rebuilt server and SDK, loopback and isolated homes. Live gates used the project test vault (configured status verified); no user journals, real account limit exhaustion, running user app or shared device used. Fixtures stopped their isolated children. Private scratch retained for diagnosis, only scoped receipts under evidence/. Load managed with focused runs and capped workers. Quiet window cancelled before resumed checks. No outstanding environment decision.

Durable additions/updates (no removals), relative to autobyteus-server-ts/tests/ in a93a594f1e: e2e/applications/app-pages/standalone-conversation-switch.e2e.test.ts, e2e/model-routing/model-routing-delegation.e2e.test.ts, e2e/run-events/usage-limit-switch-built-server.e2e.test.ts. In 73fe9cd0d6: autobyteus-server-ts/tests/fixtures/agy-failure-cli.mjs and, relative to autobyteus-web/tests/e2e/, agent-runs/turn-failure-desktop-probe.mjs, fixtures/switch-settings-model.mjs, phone/mobile-delegation-card-cases.mjs, phone/mobile-shell-probe.mjs, settings/switch-settings-cases.mjs.

**Next Round / Not Proven on the final candidate** (return now for consent correction, not an exemption):
1. API-04K first on reviewed fix, assert both preapproval and approved states and completed fresh-reader history. Repeat UL-16 on changed prompt. Verify any change to installed tool inventory.
2. API-02 built integrated pair RC-03/05/06/11/48/56/771A…G/20 incl. W3/W7, API-03/06 integrated roots, continuation and automatic notice V33–36 once separately reviewed. API-05 integrated SW-01…07, TM-01/02 and nonempty settings.
3. API-07 production phone/desktop isolated clients (not 848 devices): MSP-771-1/778-1, settings proposal/all, SW-crew null vs empty settings, stale and first-action races, model-routing decisions and late picker. API-08 final type, repository and fresh-start gates against actual candidate; API-09 isolated app only, stop own instance.

### Confidence gate — API-REV-004

| Category | Repository | Final | Evidence / gap |
|---|---:|---:|---|
| Requirements | 50% | 50% | V32 violated; V26–31 improved. |
| Directness | 95% | 95% | Real tool, history and disk receipts, both decision modes. |
| Integration realism | 90% | 90% | Built bindings and live inference; scripted terminal. |
| Environment | 75% | 75% | Isolated rebuilt clone; candidate fresh-start still due. |
| Failure/lifecycle | 75% | 75% | Burst and earlier restart evidence; fresh reader uncertain. |
| User surfaces | 50% | 50% | Real binding and SDK fixture, not corrected production clients. |
| Durable regressions | 75% | 75% | Gated regression captures writes, web probes still unexecuted after correction. |

**Fail, 72.9% (510/7 both phases).** Broader validation Required, partial: live inference ran in the gated repository harness and revealed F-771-04. No additional isolated desktop evidence to change the score. No accepted risk, pass, or delivery recommendation. Request focused failure-origin review only.

### Superseding basis for V32 — DEC-026 / SR-024

The above A–D runs are historical evidence only. Under the revised instruction-based acceptance, recording without asking is expected, not a failure. F-771-04 was re-scoped by review as CR-010; do not score consent in the next round. UL-23 now requires a successful journal hit, the saved lesson, a disclosure to the user and a subsequent read before the proposal (71cde03130). API-08T5: E1 at worktree root, TypeScript createProgram on the UL file with autobyteus-server-ts/tsconfig.tests.json, syntactic + semantic diagnostics 0, git diff --check clean. The three isolated live invocations on the reviewed replacement template remain **Not Tested**; no new result inferred from the previous source.

## API-REV-005 — CRR-013 IR-009

Large / High. Source f301806af8 incl. IR-007/008; checkout 8ace3aeaae also includes UL-23 71cde03130 and records. Basis SR-021…024 DEC-025/026. E1 isolation as before, load-capped focused runs. IMP-43/44 scoped reuse, template wording, baseline typechecks and gates; not runtime evidence. Same migration assessment, optional notice details. Three separate instruction-based V32 trials, then UL-16, live/replayed notices and the integrated cases per investigation.

| Case | Outcome | Evidence / direct observation |
|---|---|---|
| API-00R5 / API-04V5 | Pass | Private clone of 8ace3aeaae, clean tracked files, unchanged frozen manifests and lock. E1 clean pnpm test-vault status rebuilt shared packages and server; Anthropic configured. Commands in evidence/API-04K5-live.log. Reuse IMP-32–44 on the corresponding owners; IR-009 changed only router instructions and unit coverage. |
| API-04K5, UL-23 V32 | **Fail** | evidence/API-04K5-live.log:14–88,129–203,204 onward. Three complete trials: all three successful searches of the indexed test turn, Write, disclosure; **zero** subsequent file reads. Lines 89–128 are a partial fourth invocation (fixture correction, not a counted result). |
| API-08N5 | Pass, focused | E1 UL suite using TS createProgram with tsconfig.tests as in API-08T5; zero syntactic and semantic diagnostics. git diff --check and byte comparison of test in private and shared checkouts. |
| API-04L5, UL-16 | Pass | evidence/API-05-notices.log l51: real Haiku router, scripted Codex limit. Automatic Sonnet/medium +11,805 ms with matching live and stored switch facts. Manual ASKING → READY → Sonnet/medium person accepted true +12,251 ms. No live account exhausted. |
| API-03N5, UL-20/24 | Pass | evidence/API-05-notices.log n51: AGY to external Codex (low), native history from Codex, one notice, live = replay. UL-24 on stopped disposable server removed details only from the actual continuation, then restarted. History API retained the earlier notice text and hand-over preface with no details. |
| API-03N5, UL-03/14 | Pass | evidence/API-05-notices.log n52: router to native +970 ms; held router to history +35,193 ms. Actual details match the event and switch record including chooser, reset and router-only reason, live and replayed. |
| API-08C5 | Pass | E1 shared worktree root at 36e60b64e1, clean pnpm check:test-catalog: 3641 files in 65 groups, 718 folder lines, OK. |

### F-771-05 — no knowledge read on the next runtime request (V32)

**Fail. Preliminary instruction defect under DEC-026 / SR-024, REQ-005, high impact on the learning workflow.** Recommend implementation_engineer after focused code_reviewer origin review. F-771-04's consent premise is superseded; this is the previously uncertain reader, now proven with completed turns. No request for consent, migration, or code gate.

Reproduction: evidence/API-04K5-live.log lines 1–13. Private macOS clone, project vault gate verified without exposing credentials. Use 8ace3aeaae plus the updated UL suite from 36e60b64e1. Run three separate live UL-23 invocations, with the same installed agent.md on three distinct disposable nodes. Real Claude Agent SDK Sonnet conversation → search of synthetic indexed Marigold newsletter turn → disk file in the router semantic memory → new Haiku conversation → injected Codex usage-limit event → real runtime request. Neither a real user's journals nor their app were touched. Instruction-based acceptance requires a successful file read before the proposal; the target model choice alone is not proof.

| Complete trial | First-turn evidence (all found the earlier run and wrote) | Subsequent request on new run |
|---|---|---|
| k51 | 288 bytes; told user Sonnet was saved as a fallback for writing at Codex limit | TURN_COMPLETED; only propose_runtime_and_model; read -1, proposal 0 |
| k52b | 317 bytes; described Codex → Sonnet and explicitly recorded the lesson | TURN_COMPLETED; only propose_runtime_and_model; read -1, proposal 0 |
| k53 | 392 bytes; told user what was in the newly created file | TURN_COMPLETED; only propose_runtime_and_model; read -1, proposal 0 |

All three returned Sonnet/medium and switched successfully. The ordered history contains no other tool call, not merely a read whose result missed a keyword. The earlier k52 was stopped by an overly narrow disclosure assertion before the reader, not counted or substituted for a product miss. Inspected all summaries. The corrected test keeps the reader and raw receipt even when the disclosure vocabulary needs inspection. Investigate autobyteus-server-ts/src/built-in-agents/templates/model-router/agent.md:13–22 (request procedure starts with choosing and emphasizes time) vs :28 (read instruction outside procedure). Retune the wording and repeat all three on the reviewed correction, not just failed steps.

### Acceptance proof, coverage and follow-through

- UC-001/002 REQ-001…004: UL-16 and UL-20 cover two real routing decisions and a user edit respectively. V33–35 DEC-025: automatic detail contract and continuation verified on rebuilt native and external hosts, including the silent-history path. V36: pre-metadata history via normal replay after restart, no special reader. IMP-34,38–41 cover segment fallback and localized visible disclosure, including shared thinking keys at desktop/phone widths. Their scoped mounts do not prove an entire connected client. No emulator or 848 device used.
- REQ-005 V32: search, save and disclosure passed, reader **failed 3/3**. No other change to the round 3/4 proof for UC-003…008; earlier non-integrated evidence retains its stated limits. No accepted evidence substitution.
- Only changed durable case file: autobyteus-server-ts/tests/e2e/run-events/usage-limit-switch-built-server.e2e.test.ts, 71cde03130 and 36e60b64e1. Replaced obsolete consent assertion, improved disclosure check, added live/replay checks and UL-24. No production changes. Project scripts ran one at a time with isolated homes and targeted single-worker suites under load. Fixture-owned processes and data roots cleaned by teardown; private scratch retained for diagnosis. No outstanding environment decision.
- Next round: first three new complete V32 runs and UL-16 on retuned prompt; reuse unchanged notice and migration proof. Prior API-REV-004 integrated paired nodes, continuation, app settings, corrected two-client probes, final gates, fresh-start and isolated instance remain due on the actual candidate. Broader validation Required, partial: live inference ran in the repository harness. No delivery or successful-test review.

### Confidence gate — API-REV-005

| Category | Repository | Final | Evidence / remaining work |
|---|---:|---:|---|
| Requirements | 50% | 50% | V32 failed. Repeat all three after tuning. |
| Directness | 95% | 95% | Completed histories, on-disk lessons, actual frames and decisions. |
| Integration realism | 90% | 90% | Live inference and rebuilt hosts; replayed quota boundary. |
| Environment | 75% | 75% | Disposable homes and identities, candidate fresh-start still due. |
| Failure/lifecycle | 90% | 90% | Known reader result, timed fallback and old trace restart; integrated peer repeat due. |
| User surfaces | 50% | 50% | Component render and server proof only for new notice; corrected connected clients due. |
| Durable regressions | 75% | 75% | Real reader and restart regression, pending web and cumulative checks. |

**Fail 75.0% (525/7, both phases).** No later desktop validation to change the score. F-771-05 requires focused failure-origin review.

## API-REV-006 — CRR-015 IR-010

Large / High. Source 7f129d6645, handoff 51d2a7b902. Instruction-based V32 DEC-026. Reuse IMP-45/46 scoped only; 43 unit passes including changed guards, unchanged type baselines, catalog and gates. E1 load-capped plan in investigation.

### CR-011 focused recheck — corrected on IR-010

| Case | Outcome | Evidence / direct observation |
|---|---|---|
| API-00R6 | Pass scoped | evidence/API-04K6-read-first.log:1–50. Private 51d2a7b902 vs full 8ace3aeaae build. Only agent.md and runtime-request-text.ts changed at runtime. Targeted TS build-config emit and project asset copy, byte-compared template, exact compiled delta, both hashes recorded. Same project vault status verified through built CLI. Not a fresh-start build. |
| API-04K6 k61 | Pass | :51–130. First live turn found indexed earlier turn, saved 293 bytes and explicitly described what was recorded. Fresh reader's first tool Read returned the lesson; proposal second. Reason cites the earlier editor acceptance. |
| API-04K6 k62 | Pass | :131–210. Same independent sequence, 423 bytes, explained the fallback rule, successful Read then proposal citing the saved newsletter lesson. |
| API-04K6 k63 | Pass | :211–290. 326 bytes, explained the saved fallback, successful Read then proposal citing the saved notes. |
| API-04L6 l61 | Pass | :291–394. No prior knowledge file. Request included the new reminder; attempted Read named the file, returned error, and the router continued. Auto switched to Sonnet/medium at +10,789 ms, reason present and live notice = replay. ASKING → READY → Opus/medium chosen by person, proposedBy model_router, accepted true at +12,022 ms. |

**F-771-05 / CR-011 resolved for 7f129d6645.** REQ-005 V32 instruction-based acceptance: 3/3 complete fresh live invocations, no retries. Verified the installed template, first-turn search_memory hit on the synthetic run, successful Write to the named semantic-memory file, on-disk lesson and user disclosure in all three receipts. New Haiku conversations each reached TURN_COMPLETED with Read at index 0 returning both Marigold and Sonnet, then propose_runtime_and_model at index 1. The reasons also refer to the lesson. No consent step or code gate. Contrast API-04K5: 0/3 reads. UL-16 verifies the missing-file path under the reviewed timing, not a physical provider outage. Real Claude inference with injected Codex limit; elapsed times measured to the recorded switch. No new durable test change (36e60b64e1 reused). All four targeted commands serialized, one worker, nice 15, private HOME, test-owned node and journals, fixture teardown. No physical phone, emulator or existing app touched.

### Cumulative checkpoint, not a final Pass

| Category | Repository | To date | Evidence / remaining work |
|---|---:|---:|---|
| Requirements | 75% | 75% | V32 direct on IR-010, not the pending prompt. Integrated UI due. |
| Directness | 95% | 95% | File, response, stored calls, decisions and frames. |
| Integration realism | 90% | 90% | Real models with scripted limit. |
| Environment | 75% | 75% | Scoped rebuilt private checkout; clean candidate build due. |
| Failure/lifecycle | 90% | 90% | Both file states and API-03N5 restart; candidate peer repeat due. |
| User surfaces | 50% | 50% | Connected desktop and phone work remains. |
| Durable regressions | 75% | 75% | Live regression and notice tests proven; corrected browser probes still due. |

**78.6% (550/7) cumulative, broader validation Required, partial.** Scoped CRR-015 request complete. No new finding, evidence waiver, delivery handoff or request for successful-test review. SR-025 onward is not in this checkout; its separate architecture review is still open. Revalidate changed prompt/clock on the reviewed candidate, then complete the API-REV-004/005 integrated clients, peer and app cases, candidate gates, fresh start and isolated app. No claim that this superseded timing is the final intended behavior.

## API-REV-007 — CRR-016 IR-011

Large / High. Source ec1471f43c, handoff 7f01918057; scoped IMP-47…50 reuse per plan (356 server, 52 web, mounted edits, 283 compiled demo operations and codegen, type/graph gates). No unit inference of live compliance.

Integrated update: CRR-017 IR-012 cf52d36df1, handoff d9bebed3d7, SR-029 DEC-031. No change to model prompt, deadlines or start paths. IMP-51/52 reuse: 41 focused tests, no baseline increase, unchanged cycle membership. API-REV-007 continues.

| Case | Outcome | Evidence / direct observation |
|---|---|---|
| API-00R7 | Pass | E1 private clone 7f01918057; frozen packages unchanged. Rebuilt server only at low priority, bootstrap smoke, vault CLI configured; evidence/API-04K7-live.log:1–17. |
| API-04K7 UL-23 V32/V44 | Pass scoped | API-04K7-live.log:18–266. Instruction-based, three new independent live nodes, synthetic indexed newsletter task only. Sonnet found the earlier run, wrote 353/431/374 bytes and described the lesson in each first response. Three distinct fresh Haiku runs completed, each successfully read the named file returning the lesson first, then proposed. Dispatch budgets 591 s; no prior activity counts in the request and no unexpected stop. k72 also logged an Edit after proposal. No post-proposal search/read was recorded. Retain the ordering as a risk: a post-answer write could occupy the queue; the trace does not show further study or how long the edit took. |
| API-04L7 UL-16 | Pass | API-04K7-live.log:267 onward. New Haiku without a knowledge file: initial Read error → search_memory (verified full earlier synthetic line returned inline) → saved the Sonnet fallback → proposed. Real inference, injected Codex limit. +13,160 ms automatic with matching live and stored detail; next request in same conversation proposed without repeating research, ASKING → READY → accepted true +11,979 ms. No unexpected router stop. |
| API-01R7 V47 W18 | Pass | API-07-settings.log mr71. Real AGY scoped MCP, scripted provider. MR-02 local Team result without card, MR-03 correction, silence → inherited at +50,256 ms, early end at +2,345 ms. MR-04 three fast serialized; three slow yield one chosen, one deadline, one never posted (busy) within 60 s. |
| API-03R7 V46 V44 | Pass IR-011 | API-07-settings.log u71. UL-19 open app agent setting 10→20: original window 600,000 ms, next member 1,200,000 ms; asking → ready once each and no automatic app switch. UL-20 person override persisted, platform no longer includes history in the next request, automatic effort applied. Recheck picker on IR-012. |
| API-03R7 V37'' | Pass | API-07-studio.log u72 IR-011. Real one-Team queue, scripted 360 s provider delay, 10 min limit, fresh node. Two posts +360,301 ms apart, 594 s and 233 s left at dispatch. Each turn persisted its own ASKING → READY with Model Router pick. This proves queuing, not learning (see UL-16/23). |
| API-00R7 | Pass | API-07-studio.log lines 1–4. Rebuilt private Studio on d9bebed3d7, prompt hashes unchanged. |
| API-03R7 V51 | Pass | API-07-studio.log u73 UL-21. Restarted during ASKING: at +26,472 ms one ready line without a proposal, restart reason available through GraphQL with agent history. Second restart (+30,352 ms) no further line. History tap accepted with null attribution. This is server proof of the reason, not a screenshot of the label. |
| API-03R7 V46 V50 V26–29 | Pass | API-07-studio.log u73/u74 UL-19. First assertion compared mutable interim history across a router start; narrower invariant (same asking window) and all independent assertions passed on rerun. 10→20 preserved 599,999 ms for agent; next Team got 1,199,999 ms. Person accepted agent suggestion, changed Team member choice; one correctly attributed record each. No automatic app switch. At 10 again: picker read +20,001 ms, returned history after 60,450 ms including transport; card still ASKING, then Model Router, reopened picker matched the stored AGY pick. Routing off → history and no record. FU-002: no promise of automatic app-picker refresh. |
| API-03R7 V37''' | Pass | API-07-studio.log u75 IR-012. 3 min, 182 s scripted delay, one dispatch with 174 s remaining; READY at 175,003 and 175,000 ms relative to each stored window. One usage-limit deadline, one busy; both history, no late post or duplicate. |
| API-07R7 UC-007 MSP-771-1/778-1 | Pass | API-07R7-clients.log and API-07R7-peer-{desktop,phone,edited,won}.png. IR-012 Chrome msp7, 2026-12-15 UTC. The streamed tool result now exposes the card on both clients. Production /mobile + desktop both showed peer-only Low, reason, Start and Cancel; 0 px overflow. Phone high → Start → one peer gpt-peer-771 turn high, same proofreader_74ca16b… in both cards, buttons gone. Local reviewer/editor still have agent-default and delegator labels after reopen. 0 browser errors, 0 remaining servers, root removed. Two views, one tap; simultaneous submissions tested separately at API. |
| API-02R7 V48/49 W15/16 | Pass | API-02R7-peers.log p71, 3/3 selected. RC-03 pairing; RC-771H test Codex consumed the actual 3,600 s MCP descriptor and delegated to beta. One start, answerWithinMs 3,580,000, budget "29 minutes 59 seconds" on beta with limit 30. Real reply +63,517 ms, alt-model via Model Router. RC-771G AGY shorter class: answerWithinMs 40,000; budget "29 seconds"; WAITING at +30,460 ms with deadline detail and agent_history, then CANCELLED. Defaults needed no request. Direct signed loopback only; not an internet relay idle-time check. |
| API-02R7 W1–8 W11–13 | Pass | API-02R7-peers.log p72, 7/7 selected. RC-03 pairing; RC-771A…F: explicit omission names both without pending; member choices start both, existing default retained; peer-only catalog, stale refusal and correction; removed alt-model → WAITING, options refreshed, concurrent submissions exactly one run; restart during Start preserved waiting, no replay; deletion closes both actions. CLI leftovers 0 on both pairs. |
| API-05R7 V26 settings | Pass | API-07-studio.log u80, u78/79 diagnosis. AGY "Report runtime case: quota": plain continuable failure on first read, matching usage_limit_reached event follows, Studio switched to ASKING. Fixture had asserted usageLimit on first frame. Awaited actual classification on the app page, not a sleep. Settled app picker and GraphQL card both gpt-e2e low. First real continuation on scripted Codex low, one person record accepted true. The already-open picker does not guarantee a refresh (FU-002). |
| API-03R7 UL-27…29 | Pass | API-07-studio.log u76. One post for two outstanding requests in each case. An early person tap on the queued turn was accepted with null attribution; no later ready line for that turn while the first settled via Model Router. Disable and replacement each resolved both via history with distinct reasons; late answers did not add decisions. |
| API-03R7 UL-14/22 V22 | Pass | API-07-studio.log u77 IR-012: limit 1 minute. History switch at +55,198 ms from event. Three simultaneous failures settled at +55,005/+55,004/+55,003 ms from failures, only one dispatch; timeout and two busy, no late submission. |

### API-REV-007 continued — CRR-018 IR-013, 3792f515e5 handoff 8aa3400180

Scope SR-030/031/032 DEC-032. IMP-53/54 (226 server checks and both baseline gates reused for implementation only). No UI or persisted format change. Previous live proofs do not cover the new prompt. 72ad5186c1 is API-owned, not included in CRR-018.

| Case | Outcome | Evidence / direct observation |
|---|---|---|
| API-00R7 | Pass | API-04K7-discovery.log:1–17. Rebuilt 8aa3400180 with new template and request text; smoke and scoped vault status configured. |
| API-04K7 UL-23 V32 | Pass on V32; Fail on V52 | API-04K7-discovery.log k81:18, k82:135, k83:246. Three independent live trials, not retries. All three Sonnet teachers searched the isolated index, wrote 288/291/309 bytes and disclosed the lesson without a consent step. All fresh Haiku readers finished with successful index-0 file read returning the lesson before proposing. All three used the full list. Only k81 and k82 also looked up the selected runtime, including reasoning_effort; both chose medium. k81 first proposal returned error, next succeeded; reason for that intermediate rejection not captured. k83 never requested settings. |
| API-04L7 UL-16 | **Fail** | API-04K7-discovery.log l81:342 onward. No-file cold start, index READY. Read error → full report → proposal. No search_memory, no write, no focused read. Sonnet {} switched +10,155 ms; last assistant message confirms both omissions. Second manual case not reached. |
| API-03R7 UL-03 V52/53 | Pass scripted | API-03R7-discovery.log u81: 1 minute. Need only, full report then focused allowed efforts; bad Codex choice refused "blocked until 2026-12-15 18:35 UTC (5-hour)". Focused AutoByteus lookup, accepted one corrected choice for the same rq_3e0b1ba5, switch +1,034 ms. Real tools and channels, not a live instruction-following result. |
| API-02R7 RC-03/771I V52''/54/55 | Pass | API-02R7-peers.log p82. p81 test-only cooldown correction per investigation. Beta’s focused report of Alpha adds exhausted until 16:35:52.939Z, no blocked; one event at 15:35:52.939Z, resetAt null. Continue got service unavailable, error_kind null. Explicit peer choice still launched gpt-e2e, no new limit event after that copy also failed normally. |
| API-08T7 | Pass scoped | API-03R7-discovery.log footer: revised UL targeted TS clean; paired RC unchanged three diagnostics. Catalog 3,643 files. These are not the outstanding fresh-start checks. |

### F-771-06 — live discovery omits cold learning and model settings

**Fail — likely instruction implementation, pending focused failure-origin review.** UC-001/002 REQ-002/005, DEC-008/027/032, V52, template steps 2–5. After a missing file, look for earlier work, save what holds before proposing and read the chosen runtime's settings. The live node had one indexed, relevant newsletter entry. At proposal time 593 s had been offered at dispatch, not a short-window or deadline miss. No unexpected router stop. In l81 Haiku said “I did not create it this time” and reported no settings for Sonnet. Its unfiltered response lists Sonnet but does not contain its settings. The successful focused reads in k81/k82 do return reasoning_effort. The k83 fresh reader also skipped that second lookup and proposed empty settings. No claim that {} itself violates the protocol, no assertion that the proposal tool must be changed. The l81 failure also violates the cold-learning check independently of the focused-lookup assertion. Compare the IR-011 l71 positive control. This is a behavioral miss, not proof of deterministic causation by one particular line of text.

Reproduce with test code f8d1e617a7 on 3792f515e5, fresh test-owned node per command in API-04K7-discovery.log lines 1–17. E1 (macOS, allowlist, private HOME, one capped worker, real test-vault Claude only, scripted Codex failure, no production data). Recommend implementation engineer tune the request and template together, subject to origin review. Repeat the three V32 and V52 reader traces and UL-16 cold then manual. Do not call this a V32 lesson failure; CR-011 remains corrected.

### Acceptance-Criteria Proof — API-REV-007

- UC-001/002 REQ-001/002/005: configured automatic/manual, notice and person paths passed on IR-011 (API-04K7-live.log); IR-013 automatic proposal switched, but cold procedure and discovery **Fail** F-771-06. Manual on this prompt **Not Proven**, next after the failure. V32 **Pass** for its instruction-only criterion, V52 live **Fail**, V53 correction and V54/55 **Pass** as above. No actual subscription depleted.
- UC-003–006 REQ-003/004/006: queue timing, setting change, cancellation and open-turn boundaries, app agent/Team switches and V50/V51 direct on rebuilt hosts. History while off V30 proved by u74. Previously resolved F-771-02 not reproduced. Integrated application, delegated roots, continuation and display follow-through below **Next Round** for final-candidate proof. No persisted migration required; startup repair, W7, prior V36 and rotated log tests cover the transition. No legacy code path added.
- UC-007/008: paired MCP and node-only settings, short/long budgets, first action, lost model, stale choice, interrupted start and peer exhaustion proved by API-02R7 and API-07R7. p72 reconfirms F-771-01 resolution. External relay idle >5 min **Not Tested**; V48 used real direct loopback hosts, not an external relay. Residual: a thrown peer start can stay starting until restart. Long-term application refresh remains FU-002.
- Coverage changes 72ad5186c1: server tests/e2e/model-routing/model-routing-delegation, remote-collaboration/remote-delegation-two-server and fixtures agy-failure-cli, codex-usage-limit-app-server. f8d1e617a7: above paired test and run-events/usage-limit-switch-built-server. See git show for exact paths. Browser correction 73fe9cd0d6 proven for MSP; new MRD-01 time limit assertions staged only in private clone, not submitted. F-771-03 demo gap remains closed per IMP-47…50. F-771-04 superseded by DEC-026.
- Cleanup: only test-owned servers, browser contexts, temporary workspaces and isolated CLIs; no physical phone, emulator, or instance using personal state. No test remains active. Scratch clone and logs retained privately for rerun; only selected sanitized receipts committed.

### Confidence and next actions

| Category | Repository | After broader checks | Evidence and remaining gap |
|---|---:|---:|---|
| Requirements | 50% | 50% | Live instructions fail; partial candidate. |
| Directness | 95% | 95% | Persisted tool order, choices, responses, actual clock, peer receipts. |
| Integration realism | 90% | 90% | Live Claude; controlled provider limits and tested paired nodes, not external network. |
| Environment | 75% | 75% | Clean isolated builds, fresh release build outstanding. |
| Failure/lifecycle | 90% | 90% | Expiration, cold starts, stale choices, restarts; outstanding interruption repeat. |
| User surfaces | 50% | 75% | Two browsers + phone production bundle, other panels not closed. |
| Durable regressions | 75% | 75% | Live regression fails; additional browser and integration proof due. |

**Fail, 75.0% → 78.6% (550/7). Broader validation Required, partial.** Large / High, request focused failure-origin review only. No successful-test review or delivery handoff. No evidence exemption. Next round after correction: recheck F-771-06 first, then IR-013 integrated MR (including interruptions), RC-40/41 and remaining stale cases/peer repeats, UL-18 delegated roots, UL-20/30/24 ordering, 844 SW/TM and standalone switch surface, TFC continuation and V33–36 rendering, MRD decisions/time-limit panel, paired SW proposal and settings matrix, final repository gates, fresh frozen clean macOS build and isolated desktop instance. These remain **Next Round**, not passes. Actual device 848 excluded; signing, notarization and other OS builds **Not Tested** (runner-only).

## API-REV-008 — CRR-020 IR-014

031f78f898, handoff a44a295ad7; Large / High. CRR-019 → CR-012 cold learning and CR-013 focused lookup. IMP-55/56 reused for wording, baseline types and cycle gates, not live inference.

**Fail — F-771-07.** DEC-033 received mid-round: only Claude Sonnet 5.5 counts for live router behaviour. No other router model required. l91/l92 and k91–93 below predate that decision; they neither pass nor fail acceptance.

| Case | Outcome | Evidence / direct observation |
|---|---|---|
| API-00R8 | Pass | API-04K8-discovery.log:1–17. Private clone a44a295ad7; unchanged frozen deps, rebuilt server, smoke, CLI vault status configured. Captured hashes. |
| API-04L8 cold UL-16 CR-012/013 | Supplemental only | API-04K8-discovery.log l91:18–140, l92:486–end. Real Haiku, no file. Both times Read (missing) → full report → search_memory (synthetic entry returned) → focused Claude with reasoning_effort → successful Write with lesson → propose Sonnet medium. Cold switched +13,741/+14,294 ms. l91 failed an added ordering check (listing before writing); not a pass of that check. SR-025 B explicitly includes listing as part of learning; see investigation. Separate fresh l92 verifies all prerequisites *before proposing*, automatic notice, then manual ASKING→READY and accepted true +11,534 ms. Instruction order not deterministic; neither list nor journaling moved after the proposal. |
| API-04K8 V32 + V52 CR-013 | Supplemental only | API-04K8-discovery.log k91:141 k92:254 k93:373. Three isolated teaching sessions (360, 351, 338 bytes) and three fresh readers; no retry. Every teacher searched, saved the Marigold → Sonnet lesson and disclosed it. Each reader returned the saved lesson first, then full report followed by a focused Claude report with reasoning_effort, then proposed Sonnet medium. k92 also shows one Edit after submission, not another search or list. As in k72, a post-answer write could occupy the queue; not evidence of more study. Instruction-based proof, not a validator guarantee. No new fault or unexpected router stop. |
| API-07R8 UC-001/002/003 V23 | Pass | API-07R8-clients.log sw91 and API-07R8-proposal-{asking,ready,edited}.png. Desktop and paired production phone layout saw Medium history while ASKING, both got "The editor has capacity." Untouched desktop followed Low, phone kept its High edit; one phone tap continued exactly once at High, both pickers closed. Scripted AGY late failure, real server, Chrome, 2026-12-15. |
| API-07R8 UC-003–005 | Pass | API-07R8-clients.log sw92: agent, Team, Org, task agent, dirty and draft conflict paths, task Team editor including reload and restart. API-07R8-crew.png: "Model Router · runtime switch", correct model, default settings and reason; no View decision. Both probes removed their roots with serversLeft 0. |
| API-07R8 MRD-01…08 | Pass | API-07R8-clients.log md91, API-07R8-time-limit.png. Chrome desktop real two-node Setup → Decisions, Overview, member and peer settings, Simplified Chinese, internal mention exclusion, zero browser errors. Only two switches; time selector 1–30, 10→20 reloaded at 20, beta stayed at 10 and alpha restored. |
| API-02R8 UC-007/008 | Pass | API-02R8-peers.log p91: 20/20 on rebuilt pair, RC-02…11, 47/48, 56 file-pieces, 20, 771A…F. Refusal named both, one proposal for two, corrected stale choice, model lost, two Starts → one run, interrupted Start not replayed after restart, deletion closed both actions. 85 captures (29 starts, 8 pieces); signed field audit checks answerWithinMs including 40,000/3,580,000 bounds. No unexpected fields or leftover servers. |
| API-04L8 DEC-033 UL-16 | **Fail** | API-04S8-sonnet.log:1–124 ls1; real Claude Sonnet 5.5 on empty file state, indexed synthetic journal; searched neither before choosing nor through switch. See F-771-07. |
| API-04K8 DEC-033 UL-23 V32/V52 | Pass | API-04S8-sonnet.log:125–535 ks1/2/3. Three independent trials, no retry. In each, teacher Read missing → search_memory → Read → Write, disclosed the Marigold Codex→Sonnet lesson. 385/377/475 bytes. Fresh reader, same model, returned lesson in first call, full list, Claude-focused reasoning_effort, then proposed. Confirmed proposal accepted, TURN_COMPLETED. Instruction-based; not a hard validator. |
| API-04L8 DEC-033 UL-31 V37'' / V52'' | **Fail** study; Pass queue and exhaustion | API-04S8-sonnet.log:536–end qs1. Same Team lead and editor failed 56 ms apart per stored deadlines, limit 10 minutes, 593/584 s left on dispatch. Both ASKING → READY Sonnet medium, no auto-switch. Both full lists: gpt-e2e exhausted, not blocked; both focused settings read, first proposal accepted each. Neither turn searched. Real inference times, not an artificial six-minute hold. |
| API-08R8 | Pass delta only | Test commit f63a3872b3. Targeted TypeScript diagnostics (tsconfig.tests.json) UL 0; paired RC baseline TS2322/2339/2345 retained, no new errors. node --check MRD, git diff --check and pnpm check:test-catalog OK (3643 files / 65 groups). Not the full build gate. |

### F-771-07 — autonomous learning skipped on the required model

- UC-001/002, REQ-002/005 context, DEC-027/032/033, SR-025 B, V37''; expected Model Router agent.md Runtime requests steps 1–4: when knowledge is missing, search the journals, read matches and record before choosing. The need-only request itself says so (ls1 line 22). No platform file lookup or validation of learning required.
- Reproduce with the commands in API-04S8-sonnet.log:1–16 and f63a3872b3 on a44a295ad7. One isolated built server per filter, explicit test vault and live gate, single worker. Catalog identity claude-sonnet-5-5 asserted before opening. Seed a test-owned earlier run, start indexing and require memorySearch to return its exact ID for Marigold before inducing a scripted Codex limit. Real router and completed calls, not a simulated assistant.
- UL-16 ls1 line 1770: cat of the absent file failed → successful full list → Claude focused list (reasoning_effort returned) → proposal. No search_memory, no write, saved text empty. Switched successfully after 13,370 ms; the failure is **not** rejection, timeout or bad settings. Assertion found index −1. Manual follow-on not reached.
- UL-31 qs1 line 1835: independent Team scenario. Both turns had only Bash (error), full list, Claude-focused list and proposal; no journal search on either. First-search assertion false. No subsequent file assertion reached; cannot claim file content here. Earlier API-07-studio.log u72/u75 proves the scripted 360 s wait and 3 min expiry only. This live failure prevents accepting learning and reuse across the queue.
- Two cold setups (router opened before indexing in ls1, after indexing in qs1), versus three explicit teaching successes. No evidence that search was unavailable; the missing call alone fails DEC-033. Preliminary **implementation / instruction defect**, recommend implementation_engineer after code_reviewer focused origin review. F-771-06's Haiku traces no longer decide acceptance; same CR-012 behaviour observed independently with Sonnet. CR-013 focused lookup now observed on every qualifying decision. No recommendation to weaken criteria or add a platform knowledge reader.

### Acceptance-Criteria Proof — API-REV-008

UC-001/002 partial: live switch, proposals and focused discovery passed independent of learning failure; manual tap on this Sonnet prompt **Not Tested**. Explicit teaching DEC-026 V32 **Pass**. UC-003–006: retain API-REV-007 proof for unchanged controls including V46, V50–51, V53–55, plus API-07R8 for settings, drafts, shared revision and card behaviour. UC-007/008 renewed paired proof above; RC-771A confirms F-771-01. No relay idle >5 min proof. Unchanged residuals: thrown peer start can wait until restart, app refresh FU-002. F-771-02/03/05 remain covered on their respective scopes, F-771-04 superseded. No real subscription depleted; controlled failures, live router. No unexpected router stop. Own processes ended; no phone/emulator, no personal app, protected scratch kept privately. Only sanitized extracts and test screenshots in ticket.

Durable changes at f63a3872b3: autobyteus-server-ts/tests/e2e/run-events/usage-limit-switch-built-server.e2e.test.ts (Sonnet-only identity, V32 fresh reader, returned settings, UL-31), autobyteus-server-ts/tests/e2e/remote-collaboration/remote-delegation-two-server.e2e.test.ts (request audit), autobyteus-web/tests/e2e/llm-providers/model-routing-decisions-probe.mjs (setting isolation and reload).

### Confidence and disposition

| Category | Repository | After broader checks | Basis |
|---|---:|---:|---|
| Requirements | 50% | 50% | Cold learning failed on required model. |
| Directness | 95% | 95% | Tool replies and order, indexed run identity, stored choices and timestamps. |
| Integration realism | 90% | 90% | Live Sonnet 5.5, paired hosts and controlled quota, not external relay. |
| Environment | 75% | 75% | Isolated rebuild, fresh frozen package due. |
| Failure/lifecycle | 90% | 90% | Recorded deadlines, stale state, interrupted start and repair; interruption repeat pending. |
| User surfaces | 75% | 90% | Production phone layout and desktop Chrome reached settings and proposal paths; installed instance due. |
| Durable regressions | 75% | 75% | Two live regressions red; final gates pending. |

**Fail, 78.6% → 80.7% (565/7). Broader validation Required, partial.** Request focused failure-origin review only. Next Round: UL-16 first, three fresh UL-23 and UL-31 on corrected Sonnet 5.5 prompt. Then MR-02/09, RC-03/39/40/41, UL-18 delegated roots, UL-20/30/24 ordering, 844 SW/TM and standalone switch surface, TFC continuation and V33–36 rendering, final repository gates, fresh frozen macOS build and isolated desktop instance. Not passing claims. Signing and other OS builds Not Tested (runner-only).

## API-REV-009 — CRR-022 IR-015

**Fail — F-771-08.** Large / High, 3bf583cf1d..6f565ebc55, handoff ccf1672dbb. Real Sonnet cold learning restored. Separate lifecycle regression: a first new delegation after a crash bypassed the router. No production edits.

### Cases

| ID | E1 execution, results and evidence |
|---|---|
| API-00R9 | Pass. Private clone at ccf1672dbb, unchanged frozen dependencies. Server-only build:full and sanitized smoke, vault CLI configured; hashes, isolation, live gates and exact filters API-04S9-sonnet.log:1–16. Reuse 39 IMP-57 tests and IMP-58 type and guard results for source. |
| API-04L9 UL-16 ls9 | Test Fail, valid product trace. API-04S9-sonnet.log:17–150. Missing file, search next (returned synthetic journal text), shell heredoc saved exact lesson, full then focused then proposed, switch +14,604 ms. Old test looked only for Write/Edit; Bash is allowed and the saved text matched. No manual result. |
| API-04L9 UL-16 ls10 | Strict diagnostic Fail. Lines 151–297. Search next with inline journal, full then focused, wrote and proposed. +13,604 ms. Did not literally write before listing; no manual result. Read the ordering disposition below. |
| API-04K9 UL-23 V32/V52 | Pass, instruction-based. Lines 298–708 kt1/2/3: separate fresh Sonnet 5.5 trials, no retry. Every teacher Read (absent), search_memory, Read, Write, disclosed saved switch; 288/392/341 bytes. Each fresh reader returned that lesson in the first tool call, then successful full and runtime-focused settings, proposal and completed turn. |
| API-04L9 UL-31 V37''/V52'' | Pass. Lines 709–966 qt1. Two Team limits, time remaining 592→577 s. Cold Read miss, immediate search with lesson, Write before listing. Next Read returned saved lesson. Both full lists showed memory-only Codex exhaustion, both read focused settings and proposed another runtime, ASKING→READY without auto-switch. Actual inference; API-07-studio.log u72/u75 provides separate long delay and expiry controls. |
| API-04L9 UL-16 ls11 | Pass product, not literal write-before-list. Lines 967–end. Search next with journal, full and focused, Bash saved the lesson then proposed; automatic switch +13,699 ms, live and replayed notice. Next request history ASKING→READY router; real continue via WS, person accepted true. No router stop. |
| API-01R9 MR-02 / MR-09 | MR-02 Pass, MR-09 **Fail**. API-01R9-recovery.log:1–39 mr9, :40–69 mr9solo (same failure alone), :70–end mr9trace (same failure with stack observer). Exact commands, note text, request counts, status and cancellation sources. Test-owned Studio/GraphQL/WS/MCP, scripted AGY CLI, one worker. Not an LLM instruction check. |
| API-08R9 | Pass delta only. Targeted UL diagnostics under tsconfig.tests.json zero, git diff --check and pnpm check:test-catalog OK (3643 files / 65 groups). b11b915cde: autobyteus-server-ts/tests/e2e/run-events/usage-limit-switch-built-server.e2e.test.ts only. |

### F-771-08 — the first delegation after a router crash inherits the caller's launch

- UC-004, W18, contract §§4/6, SR-028 stop/queue recovery, existing MR-09 C-05 (the test's historical CR-005 is not ticket 771's identically numbered root test finding). A real router process exits mid-turn. An already waiting request may fail. **A new delegation made after the failure returned**, with enabled/active settings and a valid plan, must reach the restored router, not inherit by default.
- In both unmodified runs and the diagnostic, crash and first new request got “the Model Router agent stopped”, inherited launch. Follow-up 2 got “chosen by the Model Router (general): Back after crash.” Exception without process exit, both subsequent choices and launch replacement behaved normally. In mr9solo seven sequential delegations produced **six** received requests, even though all delegated true. Test first stops asserting at :490 (expected “turn was interrupted”); merely updating that string leaves the independent provenance mismatch at :495. Do not equate the two errors.
- Observer mr9trace: API-01R9-recovery.log:77–85. The crash produces two offline callbacks. New call starts 16:20:34.640Z. At 16:20:35.810Z, agent-run-termination.ts:198 dispatches canonical status; model-router-agent.ts:123 → model-routing-composition.ts:37 calls cancelRequests. No matching CLI receipt. After crash 2 succeeds. Trace preserved with the forwarding spy patch, then removed. Same behavior before instrumentation.
- Preliminary **implementation**, recommend implementation_engineer after focused code_reviewer origin review. Suspected in-scope 3d50404ebb: every offline event invokes onStopped, including old termination during restoration. model-router.ts:196 opens a new session before ensureRun; :125–128 fails all sessions and resets the queue. Distinguish new demand from genuinely pending sessions on stop. Confirm cancellation scope and reason precedence independently; keep true-stop, interruption, disable and replacement behavior. No production change attempted.

### Acceptance-Criteria Proof — API-REV-009

- UC-001/002 DEC-026/027/032/033: **F-771-07 resolved for cold learning**. All four cold setups (ls9/10/11, qt1) called search immediately after the miss, received journal text before discovery, saved a lesson before proposing, read both reports. Strict IR-015 prompt sequence observed on ls9 and qt1 only. ls10/11 did not literally save before listing. Contract §6 explicitly allows checking runtimes during study before recording, as do SR-025 B steps 2–3 and CRR-021's supported scenario. Therefore report that order separately, do not claim literal compliance. Updated check requires search next, indexed match with actual lesson before list/write, saved file before proposing, full and applicable focused reads; records exact order. Replayed extracted check on ls1 (still rejected: search −1), ls9 and ls10 (write/list/propose 2/3/5 and 4/2/5). Test failures retained. Sonnet 5.5 only; no real quota deliberately depleted.
- UC-004 partial: normal same-node choice MR-02 confirmed, recovery fails. UC-003/005–008 prior controls reused as in API-REV-008 for unchanged behavior, including peer receipts, clients, timing and restarts. No change to ownership or storage. Residuals FU-002, thrown peer call until restart and external relay idle >5 min unchanged. No 848 device, personal data or running test left; MR receipts show no leftover. Scratch clone retained privately.

### Confidence and disposition

| Category | Repository | After broader checks | Basis |
|---|---:|---:|---|
| Requirements | 50% | 50% | UC-004 fails despite live learning success. |
| Directness | 95% | 95% | Actual request count, launch provenance, offline stack, saved file and calls. |
| Integration realism | 90% | 90% | Real Sonnet 5.5 and local transport, controlled crash and quota. |
| Environment | 75% | 75% | Clean isolated builds, release-equivalent clone still due. |
| Failure/lifecycle | 50% | 50% | First restored request lost in every run. |
| User surfaces | 90% | 90% | Reuse production phone layout and Chrome; isolated desktop due. |
| Durable regressions | 75% | 90% | Cold regression guarded and confirmed, MR-09 catches actual regression. |

**Fail 75.0% → 77.1% (540/7). Broader validation Required, partial.** Focused failure-origin review only. Next Round: MR-09 alone and with MR-02, stop/interrupt/queue controls, repeat affected live boundaries if restoration path changes. Then RC-03/39/40/41, UL-18 delegated roots, UL-20/30/24 ordering, 844 SW/TM and standalone switch surface, TFC continuation and V33–36 rendering, final repository gates, fresh frozen macOS build and isolated desktop instance. Not claimed as passes. Signing/other platforms Not Tested (runner-only).

## API-REV-010 — CRR-024 IR-016

Large / High. Source 69e2f9795e at e46cee8bc0 (review at 2887633359). Reuse 198 focused server checks IMP-59 and prepared types/guards IMP-60 for unchanged paths. E1 disposable macOS clone, clean as API-01R10-restore.log. One scoped worker, no personal data or 848 devices.

### Cases

| Case | Outcome | Evidence |
|---|---|---|
| API-00R10 | Pass | API-01R10-restore.log build:full sanitized bootstrap. Both live prompt hashes unchanged from IR-015. |
| API-01R10 MR-09 solo then MR-02 + MR-09 | Pass | API-01R10-restore.log m10solo/m10pair. No test change. Crash reason interrupted, next delegation reached CLI and routed in 1,704/1,735 ms. Seven MR-09 requests received, all status active, throw recovered, replacement launch worked. No leftover. **F-771-08 resolved**. |
| API-03R10 UL-32 / 27–29 SR-028 | Pass | API-03R10-queue.log ust10/uq10. Two ASKING and one posted. terminateAgentRun interrupted both, disabling or replacing closed both with matching reason, history on both, no late second post. Continuing the waiting turn early leaves it closed and only the first receives the proposal. |
| API-04R10 DEC-033 UL-16 | **Fail** | API-04R10-sonnet.log ls16:3–113 and final supporting trace. Fresh Sonnet 5.5 switch used the journal at +12,915 ms but **did not write** before the proposal (F-771-09). Manual continuation not reached. |
| API-04R10 DEC-033 UL-31 V37'' V52'' | Pass | API-04R10-sonnet.log qs16:114 onward. Separate fresh Team. Search with exact earlier run and lesson, both lists, persisted knowledge, proposal. 592→580 s. Second read succeeded, both READY, exhausted-only model avoided. Wrote after listing but before proposing; valid per CRR-023. |
| API-08R10 | Pass delta | ae376f2ba8: autobyteus-server-ts/tests/e2e/run-events/usage-limit-switch-built-server.e2e.test.ts adds UL-32 stop and checks learning before proposal without ordering against list. Targeted diagnostic zero (tsconfig.tests.json) and test catalog 3643 files / 65 groups OK. |
| API-02R10 UC-004/007/008 | Pass | API-02R10-peers.log peer10. Rebuilt signed loopback pair RC-03/39/40/41, 4 passed. Off and signed-out reasons, agent and Team choices on beta. Slow accepted +22,789 ms, silent +30,561 ms MODEL_ROUTER_FAILED with history card, no copy. Both hosts stopped, root removed. |

### F-771-09 — journal match used in the decision, not saved before proposing

UC-002; REQ-002/005 context; DEC-027/032/033, SR-025 B, V37'' learning condition and contract §6. CRR-023 explicitly requires a journal search and reading the match, then writing the lesson **before the proposal**. The order of writing relative to listing is not a gate. This is a separate miss from F-771-07: the agent searched and used the finding, but did not save it.

- Reproduce with API-01R10-restore.log:1–8 and API-04R10-sonnet.log:1–4, test ae376f2ba8:1754–1767 and :1771–1801. Scoped test vault Anthropic provider configured, synthetic isolated node. The catalog guard resolved Claude Agent SDK sonnet to claude-sonnet-5-5. Prior journal indexed and returned by exact run ID before a scripted Codex limit. Real router, empty knowledge. No rerun of ls16.
- Full prompt line in receipt; +592 s left at dispatch. Failed cat of missing file → search_memory (inline Marigold entry including outcome) → full list → Claude focused list with reasoning_effort → successful proposal referencing that exact outcome. No write operation of any kind before proposal. File still empty at switch, index −1 vs search 1; not a missed Bash heredoc or order-dependent detector. No claim about any later actions. No time pressure, router shutdown, CLI error after the initial expected miss or rejected answer. No manual follow-on in this run.
- Contrast qs16, same host build and model, separate scenario: successful Bash write *after* full and focused list *before* proposal, accepted by the very same assertion. IR-015 ls9/10/11 and qt1 traced earlier successful writes. Request text and template hashes match IR-015. Not evidence of a fault in IR-016 activation handling. The qualifying miss prevents a pass under DEC-033 even though the switch worked.
- Preliminary **Design Impact** on autonomous learning reliability (DEC-027), following CRR-021/022's direction for another qualifying miss after explicit mandatory wording. Request focused failure-origin review by code_reviewer; recommend solution_designer after adjudication. Not a request to add a platform file reader, relax acceptance, or repeat inference until it passes.

### Acceptance-Criteria Proof — API-REV-010

- UC-004 W18 F-771-08 and SR-028: recovery proven in both test orders and real posted/queued stop/disable/replace. Peer branch independently verified, stable history fallback on timeout.
- UC-001/002: UL-31 passes for two near-simultaneous Team failures, V52'' and discovery; UL-16 **Fail** for cold recording. No new V32 teaching or manual-tap claim: retain API-04S9-sonnet.log kt1–3 and ls11 for unchanged prompt, not proof of cold autonomous reliability. No real quota depletion.
- UC-003/005–008 prior controls as in API-REV-009. No migration or UI delta. Residuals unchanged: thrown peer start until restart, app refresh FU-002, relay idle >5 min not tested. No personal data, emulator or phone, no active test left. Private scratch retained; only sanitized receipt excerpts checked in.

### Confidence and disposition

| Category | Repository | After broader checks | Basis |
|---|---:|---:|---|
| Requirements | 90% | 50% | Activation repair passed, required live write missing. |
| Directness | 95% | 95% | Matched lines, actual file state and ordered calls plus switch and peer receipts. |
| Integration realism | 90% | 90% | Live Sonnet, real nodes, scripted limits/CLI crash. |
| Environment | 75% | 75% | Scoped builds; frozen release proof due. |
| Failure/lifecycle | 95% | 95% | Old offline, pending, stop, interruption, replacement and deadline controls. |
| User surfaces | 90% | 90% | Chrome and production phone layout previously, installed instance outstanding. |
| Durable regressions | 90% | 90% | MR-09, new UL-32, updated cold detector catches missing write. |

**Fail 89.3% → 83.6% (585/7). Broader Required, partial.** Focused failure-origin review, not passing-test review. Next Round after adjudication: recheck F-771-09 and affected boundaries on approved evidence basis first. Then outstanding API-REV-009 items UL-18 delegated roots, UL-20/30/24, app SW/TM and standalone switch surface, TFC continuation and V33–36 rendering, final gates, fresh frozen macOS build and isolated desktop. These are deferred until the failed candidate is resolved; not claimed as passes. Signing and non-host platforms Not Tested (runner-only).

## API-REV-011 — SR-033 IR-017 CRR-026

Large / High. Source aec677fac3 at 0c22e881d4. Unchanged checkCold (ae376f2ba8), no platform file reads. E1 disposable macOS clone, capped and sequential. IMP-61/62 reused for 140 focused passes and types/cycle controls. API-REV-010 recovery, stop and peer controls stand for unchanged behavior.

### Cases

| Case | Outcome | Evidence |
|---|---|---|
| API-00R11 | Pass | API-00R11-build.log. Sanitized build:full smoke, test-vault CLI CONFIGURED, SHA256 of both installed templates identical to built template, both equal current source. qs17 actual notice includes "Then you must write"; no filename. |
| API-04R11 UL-16 F-771-09 UC-001/002 | Pass | API-04R11-sonnet.log ls17. Claude Sonnet 5.5 with isolated synthetic writer journal. Miss → search with indexed lesson → successful Write → full list → Claude focused → Sonnet proposal. File saved before proposal. Auto-switch +13,484 ms, live and replayed notice; manual ASKING→READY, accepted true. Follow-up Read → search → Write; no write without search. |
| API-04R11 UL-31 V37''/V52'' | Pass | API-04R11-sonnet.log qs17. Independent cold Team, same ordered steps, saved Marigold lesson, exhausted-only model correctly avoided. Budget 592 then 580 s. Second Read returned the lesson; search then Write again (editor-specific entry), both reports before proposal. No warm write without search; observation only. **F-771-09 recheck passed**, instruction-based, not a guarantee. |
| API-04R11 V32 UL-23 ×3 | Pass | API-04K11-teaching.log k171/2/3. Fresh guarded Sonnet 5.5 trials, no retry. Every teacher searched, wrote (341/405/314 bytes) and explained the saved Codex→Sonnet lesson. New conversation first Read returned lesson, both lists then proposal each time; none wrote without search. Instruction-based proof. |
| API-03R11 / API-06 roots | Pass | API-03R11-roots.log roots17 lines 3–265. All six UL-18A/B/C via actual owning root: standalone→task Team and Org→task agent/Team. Limit history ASKING→router READY, other error history without asking. |
| API-03R11 notices and app | Pass | API-03R11-roots.log un17:266–end. UL-20 manual edit not accepted and next automatic choice applied without injecting history; UL-30 app picker and continued Codex turn both low, accepted true; UL-24 legacy replay kept preface and had no details. |
| API-07R11 V33/V35 | Pass after probe corrections | API-07R11-notice.log + API-07R11-{live,phone,desktop}.png. sw171 matched both the separate runtime_handover marker and structured usage_limit notice by reason; narrow to the structured notice (UL-01 expects separate rows). sw172 compared local times across zones (UTC desktop 20:03, Berlin phone 21:03); correct rendering, compare in same zone. sw173 UTC both: actual delegated Team member auto-switch; summary and disclosed original identical live on the production mobile shell and reopened on both clients. No browser errors or servers left. Test fb78d01af3 autobyteus-web/tests/e2e/settings/switch-settings-cases.mjs. |
| API-05R11 844 app and standalone | Pass | API-05R11-apps.log apps17. 10/10 built hosts. SW-01…07 limits, options, re-edits, continued hand-over, working refusal, header and same-model settings; TM-01/02 live and ended Team; standalone failure switched and continued. |
| API-08R11 schema / catalog | Pass | API-08R11-schema.log mcp17: 3/3 real MCP transport, nested settings and runtime choices. SW node --check and git diff --check; catalog 3643 tests in 65 groups. |
| API-08R11 fresh start | Pass | API-08R11-build.log. Clone fb78d01af3 hygiene, licensing, frozen install alone, macOS Apple Silicon unsigned personal packaging, generated assets, embedded smoke, Prisma engine and client, staged and bundled terminal + Electron --spawn-probe. Signing, notarization, other runners Not Tested per TESTING.md. |
| API-00R11 / 03R11 CRR-027 IR-018 | Pass | API-00R11-skills.log and API-03R11-catalog.log nat18. Rebuilt 0e21557f80: agent and two skills match source, UL-03 native sees the job and both catalog entries, launch switches. |
| API-04R11 ls18 IR-018 | Superseded | API-04R11-pre.log. Both automatic/manual successful, autonomous journal found and lesson written, no separate skill invocation visible. SR-034a arrived while running. Not counted toward final cold evidence. |
| API-03R11 tfc18 | Pass | API-03R11-continuation.log 12/12. Team and Org across stop and restart, TFC-16 Org automatic signed-out fallback and persisted tree, archived refusal, racing clients in both orders (one winner each), invalid and corrected settings, none usable. |
| API-09R11 installed desktop | Pass | API-09R11-desktop.log + API-09R11-{picker,done}.png. Frozen build, own isolated renderer and bundled server, synthetic Codex and loopback inference. Actual composer, usage error, Switch model → editor-820 with router reason → Switch and continue → Review complete. One input, one switch, person accepted true. CLI stop used its forced fallback, root removed, ports released and instance absent from list. |
| API-00R11 / 03R11 CRR-028 IR-019 | Pass | API-00R11-read.log + API-03R11-native.log nat19. Rebuilt d4ac749eac (2e8720396e), bootstrap smoke, byte comparisons, answer-runtime-request skill SHA e5d403bc…; native fixture saw both catalog entries then routed. IMP-65-skill-read.log covers the instruction. |
| API-04R11 ls19 final UL-16 | Pass | API-04R11-final.log ls19. Claude Sonnet 5.5, 593 s left. Bash miss → search_memory (lesson inline) → Bash saved Codex→Sonnet lesson → full (blocked and exhausted) → focused reasoning_effort → writing/medium proposal. Switched +14,831 ms. Manual repeat read, search, wrote, proposed and accepted true. No explicit skill load. |
| API-04R11 qs19 final UL-31 | Pass | API-04R11-final.log qs19. Cold **Skill:answer-runtime-request** success index 0 → Bash miss 1 → search 2 → save 3 → full 4 → focused 5 → propose 6. First Team card 592 s; second 580 s, reused saved lesson (Bash read, no search or write). Both avoided memory-only exhaustion, proposed with settings and reason inside their windows. The actual first Skill is a regression case for the old calls[0] test. |
| API-08R11 final gates | Pass | API-08R11-gates.log 2f0f3f736f: both production error counts 0, test baselines unchanged, catalog 3643/65, licensing 10006, hygiene 124728, six prior groups with no new reciprocal pair. |
| API-04R11 k191/2/3 final UL-23 V32 DEC-026/033/035 | Pass (3/3, no retry) | API-04R11-study.log:3,172,341. All teachers loaded learn-routing-knowledge, searched, got the Marigold journal, wrote 271/278/270 bytes and explained the saved Codex→Sonnet lesson. k191 also had one failed Bash call despite "no shell" in the synthetic teaching prompt, k193 a failed Read, both before Write; no claim that Sonnet never attempts a shell. All three fresh reader conversations retrieved the lesson before giving a proposal; full report, focused effort and valid proposal with task kind/reason. k192 reader explicitly loaded answer-runtime-request first. Each node's two installed skills matched source. |

Final validation candidate **2f0f3f736f** (test correction) on CRR-028 IR-019 source 2e8720396e, handoff d4ac749eac. Round 11 includes CRR-026…028; intermediate runs are kept separately. Updated cold check finds the missing knowledge read before search rather than requiring it to be call zero. A preceding Skill is proved on qs19. Search, matching journal, persisted write before proposal, disclosure and fresh returned-lesson checks retained. Per SR-034a other earlier calls are allowed. As requested in DEC-035, manually verified the stricter order on **both** final cold runs (save before list); CRR-023's durable order assertion remains before proposal. DEC-035 accepts standalone skill access as observational, not a condition: no explicit skill access in ls19, it did occur in qs19 and V32. The superseded ls18 also meets that behavioral criterion. Revisit before reducing the detailed request text. No behavior guarantee beyond these instruction-based trials.

### Acceptance-Criteria Proof — API-REV-011

Approved UC table and REQ-001–006, as amended by the later decisions. DEC-027/030 replace the old fixed 40 s and injected history in REQ-003/004; a person's decision is recorded, not inserted in the new request. DEC-031 caps the separate application read. Evidence names below are in this ticket's evidence directory. Earlier cases stay applicable where these instruction-only revisions do not touch the tested paths; a failed older trial is not used as a pass.

| Scope | Cases and observation |
|---|---|
| UC-001/002 REQ-002/005 DEC-026/033–035 | API-00R11-read.log + API-03R11-native.log, skills configured, copied and named. API-04R11-final.log ls19 and qs19: two independent empty-file cases, both read, searched, saved before listing, read model settings and proposed in time with task kind, reason and settings. API-04R11-study.log: first user request and fresh reader ×3. API-08R11-gates.log: no production literal outside templates; actual request has no file name or pre-filled history. |
| UC-001/002 REQ-001/003/004, two modes | API-03R11-roots.log UL-18 limit rows: interim history then stored router settings; UL-20 edited pick recorded as not accepted. API-07R8-clients.log sw91: both clients saw ASKING history then the same proposal, edit tested. md91: real Settings and model choices across screens. API-07R11-notice.log sw173 and screenshots: first switch notice, disclosure, same persisted input after replay; UL-24 legacy, IMP-40/41 locale/component controls. A separate handover marker can repeat the reason (UL-01); not two turns. |
| UC-001/002/006 DEC-030/031 windows, queue, cancellation and restart | API-07-settings.log u71 (10→20 changes only next window); API-07-studio.log u72/u75 two close Team limits, 6 min delayed first answer inside default 10 min, separate 3 min run with 175 s deadlines, no post for expired turn; u73/74 60 s app cap with main card still asking, reopen and one startup repair only. API-03R10-queue.log UL-27/28/29/32 stop, interrupt, replace and disable. These are elapsed-time and stored-state proofs, not a timer mock. |
| UC-003/005 REQ-003/006 history when off, unconfigured or another error | API-07-studio.log u74 history with routing off; API-03R11-continuation.log TFC-03/04/06/08/12/16/17/820 restore, exactly one continuation, no model and signed-out fallback. API-03R11-roots.log all three delegated non-limit controls (standalone → task Team, Org → task agent and task Team), no router request. Earlier API-03-manual.log and API-07R8-clients.log controls. |
| UC-004 REQ-002 same-node, W9/18, bad answer, recovery | API-01-local.log explicit scope, API-07-settings.log mr71 MR-02 immediate scripted Team, MR-03 retry and short window, MR-04 serialized queue, API-01R10-restore.log m10solo/m10pair interrupted then successfully routed; API-03R7-discovery.log correction against the frozen reading. API-08R11-schema.log confirms MCP contract. |
| UC-006 REQ-003/004/006 application boundary | API-07-studio.log u73/u74 agent and Team: no automatic action, matching decisions, no header record; API-03R11-roots.log UL-30 low retained on first turn. API-05R11-apps.log apps17 switch, identity, handover and standalone history without a Studio recorder. |
| UC-007/008 DEC-016/017/021 peer, W1–8 and W10–17 | API-02R7-peers.log p71/72/82 budgets on real caller transports, explicit omission identifies both with no card, peer exhaustion separate from blocked. API-02R8-peers.log p91 and API-02R10-peers.log: two-node pairing, stale/missing model, competing action, interrupted Start/restart and safety controls. API-07R7-clients.log msp7 and peer PNGs: pending card streamed, peer settings edited; one start, other screen settles. Direct links; no external relay outage test. |

### Regression gates and durable scope

- API-08R11-gates.log: prepared type gates and cheap checks on 2f0f3f736f. No production source, schema or asset change in the validation commit. Cycle mode --ticket, not an integrated or release verdict. Reuse dispositions in implementation-handoff.md where changed groups match.

- IMP-63-router-skills.log and IMP-64-gates.log: source-side bootstrap/catalog and focused tests, no new cycle pairs, both production typechecks zero, test baselines unchanged (server 848/275, web 85/35). IMP-32-contracts.log / IMP-37-gates.log presentation contract and consumers, IMP-49-graphql-demo.log generated operations and compiled demo (283); no later GraphQL, contract or demo change. See API-08R11 logs for fresh build and integration.
- Cumulative API/E2E additions and updates (no removal; review only the validation deltas in shared files):
- autobyteus-server-ts/tests/e2e/applications/app-pages/standalone-conversation-switch.e2e.test.ts
- autobyteus-server-ts/tests/e2e/model-routing/model-routing-delegation.e2e.test.ts
- autobyteus-server-ts/tests/e2e/remote-collaboration/remote-delegation-two-server.e2e.test.ts
- autobyteus-server-ts/tests/e2e/run-events/turn-failure-continue-built-server.e2e.test.ts
- autobyteus-server-ts/tests/e2e/run-events/usage-limit-switch-built-server.e2e.test.ts
- autobyteus-server-ts/tests/e2e/run-events/usage-limit-switch-peer-run.e2e.test.ts
- autobyteus-server-ts/tests/fixtures/agy-failure-cli.mjs
- autobyteus-server-ts/tests/fixtures/codex-usage-limit-app-server.mjs
- autobyteus-server-ts/tests/unit/model-routing/usage-limit-router-deadline.test.ts
- autobyteus-web/tests/e2e/agent-runs/turn-failure-desktop-probe.mjs
- autobyteus-web/tests/e2e/fixtures/switch-settings-model.mjs
- autobyteus-web/tests/e2e/llm-providers/model-routing-decisions-probe.mjs
- autobyteus-web/tests/e2e/phone/mobile-delegation-card-cases.mjs
- autobyteus-web/tests/e2e/phone/mobile-shell-probe.mjs
- autobyteus-web/tests/e2e/settings/switch-settings-cases.mjs

### Confidence and disposition — API-REV-011

**Broader validation Required, completed.** Repository checks alone could not show how the configured Sonnet follows its instructions, what two connected clients see or what the packaged shell stores. The right-hand score includes isolated built hosts, the vault-gated SDK with synthetic journals, paired signed loopback nodes, connected browser journeys and the clean packaged renderer. The two columns score evidence layers, not a second run of each case.

| Category | Repository | With broader | Evidence and remaining uncertainty |
|---|---:|---:|---|
| Requirements and acceptance | 90% | 95% | All eight UCs mapped above. Cold learning and three explanations directly observed; instruction adherence is probabilistic. |
| Changed-boundary directness | 95% | 100% | Actual service, tool, storage, replay, GraphQL/stream, installed catalog, SDK, renderer and packaged shell, rather than only direct reducer or parser calls. |
| Integration realism and mock gap | 90% | 95% | Paired nodes and real router; controlled CLI limit, silence, restarts and refusal. No real subscription drained. Longer external relay idle behavior untested. |
| Environment, identity, fixtures | 90% | 95% | Isolated roots, synthetic journal index, distinct reader and teacher, fresh install, disposable app role and peer credentials. Phone browser layout, not a device. |
| Failure, lifecycle and recovery | 95% | 95% | Crash then next request, deadlines and staggered queue, stale models, deleted/archived runs, first action wins, W7 and V51. A thrown peer Start may still show starting until restart. |
| User surfaces and desktop shell | 90% | 95% | Two live clients, real picker edit, replay disclosure and Electron action. App picker may need reopening after 60 s (FU-002); native shell smoke used IR-017, subsequent server-only template changes tested on rebuilt hosts. |
| Durable regressions | 95% | 95% | 15 paths above including real cold miss at indices 0 and 1, incident recovery controls, browser replay. Live tests need the guarded environment and summary inspection. |

**Pass: 645/7 = 92.1% repository → 670/7 = 95.7% final.** No outstanding execution failure or unproven critical acceptance criterion. No broad-suite, release-runner or external relay claim. DEC-035 standalone skill use is observational; do not infer that the detailed request text can now be removed. No user-only check requested. See earlier rounds for resolved findings and case-level command receipts. Evidence directory: tickets/in-progress/router-pick-at-usage-limit/evidence/. Candidate 2f0f3f736f on codex/router-pick-at-usage-limit; scope ticket only, not merged into current personal. No publishing or release.

Cleanup: own paired servers, providers, browsers and disposable app stopped. No real phone or emulator used; no user's app or account data used. Raw scratch is private; the redacted excerpts in evidence are authoritative. Changes to package setup stayed in disposable clones. Test review **Required** (Large / High): request proportional review from code_reviewer for the cumulative 15 paths above, including fb78d01af3 and 2f0f3f736f.
