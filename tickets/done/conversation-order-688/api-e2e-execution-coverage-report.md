# API/E2E Execution Coverage Report — conversation-order-688 (autobyteus-688), Part A

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`. Revision record: `api-e2e-revision-record.md` (`API-REV-001`). Progress log: `api-e2e-test-progress.md`.
- Round 1. Trigger: IR-001, Part A on the direct route (`15a626a095`).
- Deviations from the plan:
  - **F-1 at the built boundary.** I added MS-E2E-005: a `send_message_to` between two standalone runs, with the receiver on the scripted Antigravity CLI. It passes, and two controls with the base's origin name (a native receiver, then an AGY receiver) pass too. On one node, this send goes through `CrossRunMessageDelivery`, which wrote `inter_agent_delivery` before 688. The direct post F-1 changed (`buildDirectAgentRunInputMessage`, `global-agent-run-message-router.ts:172`) is the router's last fallback. It is reached only by a sender with no collaboration context (helper and application-owned runs, `resolveCommandReadyAgentRun`) or a receiver the cross-run route declines. So:
    - F-1's line is proven by its unit test (IMP-02, fails on the base) and the harness (H-mixed);
    - MS-E2E-005 guards REQ-A5's outcome on the common path;
    - the user-visible F-1 symptom ("shows as the person's own after a reload") isn't on the common standalone path. The case's header says this.
  - **One load-rule slip:** the neighbouring server unit run (API-06) started at a load of 53, not below 40. It is a `--maxWorkers=2` unit run with no timing assertions, and it passed.
- Evidence folder: `tickets/in-progress/conversation-order-688/evidence/API/`. Test nodes' IDs are shortened; temp paths read `<tmp>`.

## Routing Classification

- As carried: direct route (task_size `Medium`, architectural_risk `Low`). Test-code review: not required by policy. Next: delivery.

## Tested Builds And Environments

| Env ID | Commit Tested | Platform | Runtime / Build | Other Settings |
| --- | --- | --- | --- | --- |
| ENV-1 | `15a626a095`; my test `16cd2d4d70` | macOS 26 (Darwin 25.5.0), arm64; shared machine, load 21–60 | Node 22. Server `dist` rebuilt from the branch source (after the controls). Phone bundle rebuilt. jsdom for the harness | `env -i` with real-path temp HOMEs; synthesized data; scripted LM Studio and AGY; no keys; the user's app and data untouched |

## Cases

| Case ID | Criteria | Boundary | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | AC-A1 | the invariant harness: real node writers/readers, real web parsers/handlers, no socket | `env -i … pnpm test:conversation-order --maxWorkers=2` | ENV-1 | Pass | `API-01-conversation-order.log` | `Tests 33 passed (33)` (`it.fails` F-2 ×2, F-3 ×2, F-4 ×1 included, as DEC-008) | The founder's case on v1.5.15-beta.5: IMP-03 (fails on his symptom), reused: harness and product unchanged since. I read the assertions: windows compared from the first shared row, only the oldest edge may differ; the founder's case asserts its precondition |
| API-02 | AC-A2; the AC-A4 spec | web specs | `vitest run services/agentStreaming/__tests__/agentStreamMessageProjector.spec.ts services/runHydration/__tests__/handOverReadingMemberLoad.spec.ts --maxWorkers=2` | ENV-1 | Pass | `API-02-specs.log` | `Tests 7 passed (7)` | Real frames carry the node times DEC-005 reads: the contract makes `occurred_at` (segments, tools, acks, notices, compaction), `received_at` (member input) and `accepted_at` (input state) required ISO datetimes (`serverTimeSchema`), parsed strictly by the web, so every live frame in API-05 carried them |
| API-03 | AC-A5 (REQ-A5's outcome) | built node; two standalone runs; AGY receiver | `env -i … MESSAGE_SENDER_E2E_EVIDENCE_DIR=<dir> pnpm exec vitest run tests/e2e/agent-collaboration/message-sender-built-server.e2e.test.ts --maxWorkers=2`; controls: `-t MS-E2E-005` with the builder on the base name, `dist` rebuilt, then restored and rebuilt | ENV-1 | Pass; controls also Pass (explained above) | `API-03-message-sender-suite.log`, `API-03-ms-e2e-005/message-sender-built-server.json`, `API-03-controls.log` | `Tests 5 passed (5)`. Receiver trace `trace_type: user`, `source_event: AgentRun.postUserMessage`, `sender_id` = the sender. Read back `[inter_agent_message, senderAgentRunId = sender]` | New MS-E2E-005; the suite's nodes now carry the scripted AGY CLI |
| API-04 | AC-A3 | doc against code | read `agent_execution_architecture.md` and `memory-file-store.ts` `readChatRawTraces` (`agent-memory-service.ts:74`) | — | Pass | — | The sentence: runtime-switch segments, then `raw_traces_active.jsonl`; compaction segments not read. The code: `boundary_type === "runtime_switch"` segments, then the active snapshot | — |
| API-05 | AC-A1 (phone), A-2 regression | the whole phone probe (phone and desktop pages, real nodes) | `pnpm -C autobyteus-web build:mobile-web`; `test:e2e:mobile-shell --output-dir=<dir>` | ENV-1 | Pass, 122/122 | `API-05-whole-phone-probe.log`, `API-05-whole-phone-probe/`, `API-05-build-mobile-web.log` | `122 cases, 122 Pass`. MSP-688-1: `storedHasEarlier: true`, `storedHoldsReading: false`; the last row is the summary turn's reply, after the reading turn's 4 tool cards | 12:47–13:44 UTC |
| API-06 | F-1 neighbours | server unit (`agent-communication`, `agent-memory`, `agent-collaboration`); hygiene | `env -i … vitest run tests/unit/agent-communication tests/unit/agent-memory tests/unit/agent-collaboration --maxWorkers=2`; `check_repository_artifact_hygiene.py` | ENV-1 | Pass | `API-06-server-unit-neighbours.log` | `Tests 809 passed (809)`; hygiene passed | Started at load 53 (rule slip, above) |
| Reused | AC-A1 (beta.5), AC-A5 unit, typechecks, fresh start | — | IMP-02, IMP-03, IMP-05, IMP-06 | — | Pass | (handoff) | — | code unchanged since |
| Not run | AC-A4 | — | — | — | Delivery's step | — | — | the merge after the PM's word (beta.6 is out, SR-011) |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By | Result | Note |
| --- | --- | --- | --- | --- |
| AC-A1 | Yes | API-01, API-05, IMP-03 (beta.5) | Proven | failing cases recorded as Part B evidence (DEC-008) |
| AC-A2 | Yes | API-02 (+ the contract's required node times, API-05 on real frames) | Proven | — |
| AC-A3 | No | API-04 | Proven | — |
| AC-A4 | No | — | Delivery | — |
| AC-A5 | Yes | IMP-02 (unit, fails on the base); API-01 (H-mixed E1 vs E2); API-03 (the outcome on the built node) | Proven | the direct post itself isn't reached by a standalone-to-standalone send on one node (above) |

## Observations For Review

- **For Part B (investigation notes, F-4):** the notes say "the F-1 fix made [F-4] reachable on standalone runs". On a real node, a message between two standalone runs already went through `CrossRunMessageDelivery` with `inter_agent_delivery`, which is the input F-4's split comes from. So F-4 was reachable on standalone runs before this ticket. This doesn't change Part A's result.
- F-1's user-visible symptom needs a sender without a collaboration context (helper or application-owned runs) or a declined cross-run route. The fix is correct either way, since there is now one name.

## Validation Confidence Scorecard (Mandatory)

| Category | Post-Repository | Final | Supports | Residual |
| --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 90% | 95% | API-01 … API-05 | F-1's direct post not driven on a built node |
| Changed-boundary execution directness | 85% | 92% | harness, built nodes, whole phone probe | F-1's line at unit/harness level |
| Cross-boundary integration realism and mock gap | 80% | 92% | real nodes and browsers; the contract's node times | the harness has no socket (by design) |
| Environment, configuration, identity, fixture fidelity | 90% | 95% | `env -i`, synthesized data, rebuilt builds | — |
| Failure, edge-case, lifecycle, recovery | 85% | 92% | controls, `it.fails` findings, mid-turn and boundary opens | eleven reads and a switch on the phone (DEC-010) |
| User-surface / browser | 85% | 95% | 122/122 | — |
| Durable regression coverage | 85% | 95% | the harness, MSP-688-1, MS-E2E-005 | — |

- Overall final confidence: 94%.
- Residual risks:
  - F-1's direct post isn't driven on a built node (only its rare senders reach it).
  - DEC-010's untested phone shapes.

## Broader Validation Decision (Mandatory)

- Decision: `Required`. Executed: the built-node suite and the whole phone probe. Blocked: none.

## Persisted-Data Transition Checks

- F-1: new direct messages store the sender. Traces stored before keep none, unchanged (REQ-A5). No other stored data changes.

## Compatibility / Legacy Scope Check

- None: the reader was not widened to the second name (REQ-A5).

## Durable Coverage Changed In The Codebase

| Path | Change | Case IDs |
| --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/agent-collaboration/message-sender-built-server.e2e.test.ts` | New MS-E2E-005; the nodes carry the scripted AGY CLI | API-03 |

## Dependencies Mocked Or Emulated

| Dependency | Method | Why | Limitation |
| --- | --- | --- | --- |
| Models and runtimes | scripted LM Studio, scripted AGY CLI | deterministic, no keys | — |
| GraphQL in the harness | two layers restated (handoff assumption) | the harness has no GraphQL server | covered by API-03 and API-05 on real servers |

## Temporary Methods And Cleanup

| Item | Owned | Cleanup | Result |
| --- | --- | --- | --- |
| F-1 controls (the builder on the base name, `dist` rebuilt) | Yes | the source restored from a copy, `dist` rebuilt from it; `git status` clean for `src` | done |
| Temp HOMEs, `/tmp/api688` | Yes | removed after the handoff | done |

## Latest Authoritative Result

- Result: `Pass` (94%). AC-A1, AC-A2, AC-A3 and AC-A5 are proven. AC-A4 is delivery's merge step.
- Evidence decisions requested: `None`.
- Next recipient from `get_handoff_rules`: `/delivery_engineer` (direct route, Medium/Low).

---

# Part B — API/E2E Execution Coverage Report, round 1 (API-REV-002)

## Round

- Trigger: CRR-002 Pass for Part B (code `6819358de4`). Route: Large / High (code review); test-code review required.
- Result: **Fail**. Four product findings (F-API-2 … F-API-5) need failure-origin review; the test rewrites DEC-014 asks for are done for the server and in part for the web (below).
- Test commits this round: `c335d858bb` (the bulk rewrite: 128 files) and the follow-up commit with this report (the stale suites found after it, the two-server fixes).
- Evidence folder: `tickets/in-progress/conversation-order-688/evidence/API-B/`.

## Tested Builds And Environments

| Env ID | Commit Tested | Platform | Runtime / Build | Other Settings |
| --- | --- | --- | --- | --- |
| ENV-B1 | code `6819358de4`; tests as committed | macOS 26 (Darwin 25.5.0), arm64; shared machine, load 4–60 | Node 22; server `dist` rebuilt at `6819358de4` (prebuild + build); integration prerequisites prepared (Brief Studio package); phone bundle rebuilt | `env -i` with real-path temp HOMEs; scripted AGY CLI and scripted LM Studio; test-owned data roots; no real provider |

## Cases

| Case ID | Boundary | Command | Result | Evidence | Notes |
| --- | --- | --- | --- | --- | --- |
| APIB-01 | 76 non-live suites of IMP-18 (scripted gates on) | `env -i … RUN_AGY_FAILURE_E2E=1 … vitest run <76 files> --maxWorkers=3` | first run: 51 passed, 12 failed, 8 skipped | `APIB-01-batch-76-suites-first-run.log` | every failure then classified: stale test (rewritten, rerun alone, passes) or a product finding |
| APIB-02 | each failing suite alone, after its rewrite | `vitest run <file>` | see below | `APIB-02-*.log` | collaboration-contract-stories 3/3; internal-agents 5/5; native-model-handover 5/6 (MH-01: F-API-2); runtime-switch-members 3/5 (MS-01: F-API-2, MS-02 cascades); runtime-switch-native 10/11 (RS-01: F-API-2); peer-runtime-switch 0/2 (live marker: F-API-2; header checks fixed); agy-mcp-tool-call 0/1 (F-API-4); agy-context-files 3/4 (CF-005: F-API-3); platform-notice-identity 2/3 (PNI-02: F-API-3); delegated-team-lazy-member-activation 1/2 (Org root: F-API-5) |
| APIB-03 | test typecheck | `tsc --noEmit -p tsconfig.tests.json`, per-file against `typecheck-baseline.json` | Pass | `APIB-03-tsc-tests.log` | total 929 (baseline 932); no file over its baseline. The first check after `c335d858bb` showed 3 errors in `peer-runtime-switch-two-server` (the rewrite dropped the `atAlpha`/`atBeta` evidence values); restored in the follow-up commit; rechecked 929, none over. In APIB-01 that suite failed earlier, on F-API-2, so no recorded run reached those lines |
| APIB-04 | phone, a new Team's member opened and its first message sent | `test:e2e:mobile-shell --cases=MSP-119` (bundle rebuilt) | Pass | `APIB-04-phone-msp-119.log` | F-API-3 does not show here (the phone opens the row after the member started) |
| APIB-05 | whole ungated server E2E | `env -i … pnpm test:e2e` | 132/133 files (596 tests passed); the 1 failing file was stale and is rewritten: 4/4 | `APIB-05-*.log` | `autobyteus-anthropic-stored-config-resume` was not on IMP-18 |
| APIB-06 | two built nodes (`remote-delegation-two-server`, 62 cases) | `env -i … RUN_AGY_FAILURE_E2E=1 … vitest run …` | run 1: 45/62; run 2 (receives reads the agent's input, peer reads through `/ws/peer-run`): 61/62; run 3 (RC-42: the agent's own CALL_TOOL text is no delivered message): **62/62** | `APIB-06-two-server-{first,second,third}-run.log` | test commit `511d082d47`; the peer projection route now answers 404 (asserted) |
| APIB-07 | recent-run history read (in-process GraphQL) | `vitest run tests/e2e/run-history/recent-run-projection-graphql.e2e.test.ts` | 9/9 | `APIB-02-recent.log` | rewritten: window, whole-turn pages, subject-bound cursor, expiry; metric: a 4.8 MB tool result makes a 4.86 MB window (DEC-004) |

## Product Findings (for failure-origin review)

| ID | Finding | Evidence | Affects |
| --- | --- | --- | --- |
| F-API-2 | An active run's view never shows a runtime-switch or model hand-over marker: its synthetic turn (`runtime_switch`) is neither in the activation's snapshot nor in the live frames (its echo is suppressed, CR-461-116); only a stopped run's snapshot or a page shows it | `F-API-2-runtime-switch-marker-live.txt` | RS-01, PRS-01/02, MS-01, MH-01 |
| F-API-3 | A Team member's own stream opened before that member's run starts never binds when it starts (an Org member's does); opened while active, it carries every frame | `F-API-3-team-member-stream-opened-before-start.txt` | CF-005, PNI-02 |
| F-API-4 | A stored failed tool call loses `result`, `arguments` and `provider_state` (its live frame carries them; the stored succeeded frame carries its result) | `F-API-4-stored-failed-tool-call-result.txt` | agy-mcp-tool-call-transport |
| F-API-5 | Under an Org root, a delegated Team copy's member that cannot start shows its error status but no error card on the copy's Team stream (Agent and Team roots: it does) | `F-API-5-org-root-member-error-card.txt` | delegated-team-lazy-member-activation (Org root) |

Closed: F-API-1 (a stored tool call's media and result summary are no rows): no recorder stores media on tool traces (`memory-recording-models.ts`: `media?: never`); the pre-688 page drew them from fixture fields only.

## Questions And Decisions Requested

- **Q-1 (upstream):** `task-agent-sibling-sidebar-probe` asserts that a failed member open shows an error with Retry and keeps the earlier focus. After Part B a member's view comes from its own stream (hydration reads no member). Is a member open's failure still a selection failure with Retry, or the stream's reconnection? The probe's emulated backend is reworked to the answer.
- **Evidence decision:** the live-provider suites (18 using the test vault: Codex, Claude, DeepSeek, LM Studio, live AGY) are rewritten and typecheck at baseline but are not run. The server's history read is runtime-independent (frames from the stored replay); the scripted AGY and native runtimes exercise it end to end. Running the live ones costs credits.

## Not Run This Round

- `message-sender-upgrade` (needs a released build's `dist`; its gate now stays closed without one).
- The live-provider suites (above).
- Web: the rewritten probes are not yet run as a set; the four mocked probes (`agent-org-draft-retention`, `event-monitor-file-preview`, `interrupt-result-presentation`, `task-agent-sibling-sidebar`) and `delegated-copies-large-hub` (its member-open request counts become stream counts) are reworked next round.

## Latest Authoritative Result

- Result: `Fail` (product findings F-API-2 … F-API-5). Next: `/code_reviewer` (failure-origin review). Test-rewrite work continues in round 2 with the fixes.

---

# Part B — API/E2E round 2 (API-REV-003)

## Round

- Trigger: CRR-004 Pass (code `dcd3419f89`, IR-007: F-API-2 … F-API-5 and DEC-018; review documents `dc76ec37c6`). Decisions since round 1: DEC-016 (Q-1), DEC-017 (live evidence), DEC-018 (F-API-5).
- Server `dist` rebuilt at `dc76ec37c6` (prebuild + build). Same environment as ENV-B1.
- Evidence folder: `evidence/API-B2/`.
- Base merged since the prior round: `No` (the branch is on `fd23fe4326` as in round 1). Results of round 1 on code IR-007 did not reach are reused; IR-007 changed shared paths (history frames, the member follow, the agent stream handler), so the server E2E reran in full (APIB-R2-09 … 12).

## Reruns of the round 1 findings

| Case ID | Finding | Suite | Result | Evidence |
| --- | --- | --- | --- | --- |
| APIB-R2-01 | F-API-5, DEC-018 | `delegated-team-lazy-member-activation` (DTL-003 restated: the card on the writer's own stream `/ws/agent/<writer>?root_kind=agent_team&root_run_id=<copy>`, once, unnumbered; none on the copy's Team stream; a member stream opened afterwards shows none: not stored) | 2/2 (+1 live skipped) | `APIB-R2-01-lazy-member.log` |
| APIB-R2-02 | F-API-2 | `runtime-switch-native-built-server` (RS-01 … RS-09) | 9/9 | `APIB-R2-02-runtime-switch-native.log` |
| APIB-R2-03 | F-API-2 | `runtime-switch-members-built-server` (MS-01 … MS-05) | 5/5 | `APIB-R2-03-runtime-switch-members.log` |
| APIB-R2-04 | F-API-2 | `native-model-handover-built-server` (MH-01 … MH-06) | 6/6 | `APIB-R2-04-native-model-handover.log` |
| APIB-R2-05 | F-API-3 | `agy-context-files-transport` (CF-005) | 4/4 | `APIB-R2-05-agy-context-files.log` |
| APIB-R2-06 | F-API-3 | `platform-notice-identity` (PNI-01 … 03; PNI-04 live skipped) | 3/3 | `APIB-R2-06-platform-notice-identity.log` |
| APIB-R2-07 | F-API-4 | `agy-mcp-tool-call-transport` (live and in reopened history) | first: Fail (the reopened failed call's `toolResult` null; quoted below, its log was overwritten by the rerun); then 1/1 | `APIB-R2-07-agy-mcp-tool-call.log` (the rerun) |
| APIB-R2-08 | F-API-2 | `peer-runtime-switch-two-server` (PRS-01/02) | 2/2 | `APIB-R2-08-peer-runtime-switch.log` |

## Regression After IR-007

| Case ID | Boundary | Command | Result | Evidence |
| --- | --- | --- | --- | --- |
| APIB-R2-09 | whole ungated server E2E | `env -i … pnpm test:e2e --maxWorkers=2` (repository root) | 132/133 files (597 tests); MS-E2E-003 failed on the test's file walker (an atomic write's temporary file renamed away between `readdirSync` and `statSync`: ENOENT); the walker now skips an entry gone by then; rerun 5/5 | `APIB-R2-09-server-e2e-ungated-whole.log`, `APIB-R2-09b-message-sender-rerun.log` |
| APIB-R2-10 | the 71 scripted-gate suites of APIB-01 (gates: the scripted AGY CLI, context-file process, peer background status, usage-limit peer, platform notice; no live gate) | `env -i … vitest run <71 files> --maxWorkers=2` | stopped by its 90-minute limit after 26 files (machine load 35-49, another worktree's full run alongside): 18 passed; the six built-server migration and message-sender files failed in their first second while my `pnpm test-vault status` rebuilt `dist` (its script builds first); each has a pass on this code: the five migration suites in APIB-R2-09 (no gate of their own), message-sender in APIB-R2-09b; `remote-delegation-two-server` 61/62: RC-12 failed after 58 minutes (152 s in round 1) | `APIB-R2-10-batch-71-stopped-at-limit.log` |
| APIB-R2-11 | `remote-delegation-two-server` alone (RC-12's failure in APIB-R2-10) | `env -i … RUN_AGY_FAILURE_E2E=1 … vitest run …` | 62/62; RC-12 151.7 s (152 s in round 1). Not reproduced: APIB-R2-10's RC-12 ran while `dist`, which the suite's two built nodes run from, was rebuilt under them, at load up to 49; the cause is not proven | `APIB-R2-11-two-server-alone.log` |
| APIB-R2-12 | the 45 files APIB-R2-10 did not reach, in groups of 15 (same gates; the lazy suite left out: APIB-R2-01) | `env -i … vitest run <group> --maxWorkers=2`, each started below load 40 | group A: 14/14 files (65 tests); group B: 12 passed, 3 skipped (the live AGY files without their live gate; 40 tests); group C (10 files: the five F-API suites already rerun alone left out): 5 passed, 5 skipped (live Codex, Claude, AGY and the AGY native image app chat without their gates; 17 tests). All 71 files: passed in a run on `dc76ec37c6` or skipped by a live gate | `APIB-R2-12{a,b,c}-batch-rest-group-*.log` |


APIB-R2-07's first failure was in the test: the shared helpers (`tests/helpers/history-entries.ts`, web `tests/e2e/history-entries.mjs`) read `result` only from a succeeded frame. Since IR-007 failed, denied and interrupted frames carry the stored `result` (F-API-4's fix, C-2); the helpers now read it from every outcome frame. No e2e suite expected a null result on such a call (searched).

DEC-018 for the Agent and Team roots: the suite sets up a member that cannot start only in the Org root, the one root that places a copy member's configuration (`agentOverrides`). Doing it in the Agent and Team roots would need a new mechanism (a retiring model saved to the copy after its delegation) in place of their DTL-004 branch. Not cheap; the delivery is one code path for every root (`agent-run-follower.ts`), and the unit spec covers it (`agent-stream-member-stream.test.ts`).

Load rule: RS, MS and MH were started back to back at loads 63, 50 and 47 (a slip against the package's rule; each run was one suite with 2 workers). The later runs were started below 40 only.

## Web Probes (IMP-19), round 2

| Case ID | Probe | Result | Notes |
| --- | --- | --- | --- |
| APIB-R2-W01 | `task-agent-sibling-sidebar` | Fail at SIBLING-001 (F-API-6) | reworked for C-6, the 461 tree and DEC-016; SIBLING-004 passed in a diagnostic run; SIBLING-002/003 not reached until F-API-6 is fixed |
| APIB-R2-W02 | `agent-org-draft-retention` | 003-A Pass; 003-B Fail (F-API-7) | first run (no file-change assertion yet): 003-A … E all Pass, the harness failing on the unanswered run-kind file-change reads that revealed F-API-7 |
| APIB-R2-W03 | `interrupt-result-presentation` | Pass (5/5; five member-stream connections) | baseline fix: `GetExtensions` answered (autobyteus-516, in the base) |
| APIB-R2-W04 | `delegated-team-default-collapse`, `internal-agents`, `model-routing-decisions`, `projects-left-navigation`, `remote-run-title`, `remote-runs-in-tree`, `standalone-messages` | Pass each | scripted AGY or LM Studio stand-in, real stacks |
| APIB-R2-W05 | `person-avatar` | first: Fail (a Team member's turn end waited for on the Team stream); restated to the member's status (running, then idle on the Team stream): Pass | |
| APIB-R2-W06 | `response-blocks` | first: RB-002 Fail (expected an earlier page in a one-turn window); restated to C-5 (the whole running turn in the window, no earlier page), rerun queued | 4/5 passed |
| APIB-R2-W07 | `stopped-delegator-views` | SDV-01 … 05, 07 Pass; SDV-06 Fail for the Org delegator (its Task row's root never openable; Agent and Team delegators open on all four paths); alone: the same | fails the same way on the base `fd23fe4326` (a base worktree, built): not this ticket's; urgent follow-up FU-003, told to the Solution Designer |

| APIB-R2-W08 | `task-closure-tree` | BR-002 … 004, 006 … 016 Pass; BR-001 Fail (the root's "Team" tab not found after Task A's closure); BR-005 needs BR-001 | BR-001 is the Agent root: its tab is "Messages" since autobyteus-565 DEC-003 (in the base), the probe still looked for "Team"; baseline fix in the probe; BR-001 … 005 rerun queued |
| APIB-R2-W09 | `chat-entry-live` | the cases that need no model Pass (C01 … C03, C05, C11 … C13, C21); the model cases time out | its default runtime is the signed-in Codex CLI (live, DEC-017 scope); run here with a throwaway HOME, so no model answered; not a finding |

Not run (DEC-017, live providers): `agy-actual-solution-designer-skill-org-probe`, `agy-process-restart-focus-continuation-probe` (real AGY), `chat-draft-rows-live-probe` and `chat-entry-live-probe`'s model cases (real Codex by default), `cross-scope-agent-mentions-live-probe` (real Claude by default): rewritten (history read only), not run. `native-video-node`: serves the native phone apps (simulator or device), not run here.

## Product Findings (round 2)

| ID | Finding | Evidence | Affects |
| --- | --- | --- | --- |
| F-API-6 | DEC-016 not met: a Team member's open commits at once (no loading until the member stream's first snapshot), and an open the stream refuses (AGENT_NOT_FOUND) moves the focus and drops the earlier shown run, with no error or Retry (at the base the open awaited the member's read and a failure rejected the selection) | `evidence/API-B2/F-API-6-member-open-before-first-snapshot.txt` | `task-agent-sibling-sidebar` SIBLING-001; the large-hub L-011 (queued) |
| F-API-7 | A Team or Org member's file changes are read as a standalone run's (`fetchRunFileChanges({ kind: 'run' })` on every snapshot), which the node answers with none for a member; no member-kind read is made any more (design-spec C-6 line 287 names the member-kind read) | `evidence/API-B2/F-API-7-member-file-changes-read-as-run.txt` | `agent-org-draft-retention` 003-B; `large-runs-load-less` LRL-001/002 (queued) |

Prior findings F-API-2 … F-API-5: fixed (APIB-R2-01 … 08).

## Latest Authoritative Result (round 2, interim)

- Result: `Fail` (F-API-6, F-API-7). Next: `/code_reviewer` (failure-origin review), sent while the rest of the web probes, the phone probe and DEC-017's live suites run; their results follow in this report.
- Server: every IMP-18 suite and the whole server E2E pass on `dc76ec37c6` (live gates aside).
- Follow-ups: FU-003 (urgent; SDV-06 fails on the base), told to the Solution Designer. It is now its own Task, autobyteus-696; its base worktree (`autobyteus-worktrees/base-688-sdv06-check`) and log are kept until the PM closes 696.
- DEC-019 (merge hold): Part B is validated as planned; its merge waits for the stable v1.5.15; delivery reports to the Solution Designer and does not merge.

---

# Part B — API/E2E round 3 (API-REV-004)

## Round

- Trigger: CRR-006 Pass (F-API-6, F-API-7 rechecked; review `b9a238fc5e`). Code validated: `c9572600a4` (IR-008, web only).
- Tree: my own worktree `autobyteus-worktrees/conversation-order-688-api-e2e`, branch `codex/conversation-order-688-api-e2e` = `c9572600a4` + my commits (tests and this report; listed at the end). Its own `pnpm install --frozen-lockfile`, server prebuild + build, `nuxt prepare`, integration prerequisites and phone bundle; test-owned temp data; every server and probe under `env -i`. Nothing ran from the ticket worktree.
- Round 2's runs in the ticket worktree after 10:48Z are discarded (implementation's uncommitted web edits from 10:52Z): task-closure BR-001 … 003, person-avatar, BR-001 … 005 (stopped). Round 2's web probe runs are all rerun here.

## Rerun Plan (reusing-test-results)

- Base merged since the prior round: `No`.
- `git diff --name-only dcd3419f89 c9572600a4 -- autobyteus-server-ts/src` is empty: the server is unchanged since round 2's server runs (on `dc76ec37c6`, whose server code is `dcd3419f89`'s). Server results APIB-R2-01 … 12 stand (they ran on committed `src` and a `dist` built from it, before any implementation edit; APIB-R2-10's overlap with my rebuild was already no result and is covered by APIB-R2-11/12). The one server test changed since, `agy-delegated-background-task` (live), runs below under DEC-017.
- Web: IR-008 changed the web's member open and snapshot application, so every IMP-19 web probe reruns on this tree, plus the phone probe.
- DEC-017 live suites run on this tree: Claude and Codex through `lost-session-renewal-live` (test-owned homes, the vault), live AGY through `agy-delegated-background-task`.

## Web Probes (round 3, my worktree)

| Case ID | Probe | Result | Notes |
| --- | --- | --- | --- |
| APIB-R3-W01 | `task-agent-sibling-sidebar` | Pass (SIBLING-001 … 004) | F-API-6: before the Worker's first snapshot the open is loading (`aria-busy`) with the earlier selection (task B) shown; its refused first open shows an error with Retry and keeps task B; the Retry opens it at its first snapshot. Probe fixes: SIBLING-003's level (461 tree), `/ws/run-status` and `GetPersonProfile` answered (baseline), the emulated refusal's `occurred_at` |
| APIB-R3-W02 | `agent-org-draft-retention` | Pass (003-A … E) | F-API-7: each shown Org member reads its file changes as an Org member, none as a standalone run |
| APIB-R3-W03 | `interrupt-result-presentation` | Pass (5/5) | |
| APIB-R3-W04 | `delegated-team-default-collapse`, `internal-agents`, `model-routing-decisions`, `remote-run-title`, `standalone-messages`, `person-avatar`, `response-blocks`, `projects-left-navigation`, `remote-runs-in-tree` | Pass each | started at 1-minute loads 19-60 (`summary.txt`); none has a time assertion |
| APIB-R3-W05 | `stopped-delegator-views` | SDV-01 … 05, 07 Pass; SDV-06 Fail | SDV-06 is FU-003 / autobyteus-696 (fails on the base); not this ticket's |

| APIB-R3-W06 | `task-closure-tree` | BR-001 … 005 Pass (window); BR-006, BR-008 … 016 Pass; BR-003 + BR-007 Pass (BR-007 needs BR-003 in its run) | baseline fix: an Agent root's tab is "Messages" (autobyteus-565) |
| APIB-R3-W07 | `chat-entry-live`, cases needing no model (C01 … 03, C05, C11 … 13, C21) | Pass each | C04 (pulled in as C05's prerequisite) sends to a model: live, not run (DEC-017 scope) |
| APIB-R3-W08 | `delegated-launch-defaults` cases DCR-001/003, SIR-001/002, LRL-001, LRL-003 … 005 | Pass each | LRL-001 restated: going back reads the member's file changes by its kind once (design C-6, the IR-008 fix); its first combined run also loaded a member of SIR-002's Team at the cold open (cross-case state); alone: Pass |
| APIB-R3-W09 | `delegated-launch-defaults` DCR-002, LRL-002 (Org roots) | Fail: F-API-8 | alone too (loads 61, 45) |
| APIB-R3-W10 | `delegated-copies-large-hub` non-timed cases S-ROWS, L-002 … 005, L-007 … 009, L-011, L-012 | Pass each (over three runs) | L-004 reads a copy member's input state on its own stream (C-6); L-011 (DEC-016 for a delegated copy row: its refused first open is logged with its identity, not loaded; another copy opens; reopening loads it with one stream and one file-change read) sets its route before the page loads (test fix) |
| APIB-R3-W11 | `message-sender` | Pass | a Team member's turn end by its status on the Team stream (test fix) |
| APIB-R3-W12 | `event-monitor-file-preview` (packaged Electron from my worktree) | Pass N-001 … 009 | the copy members' conversations from their own streams in the copy; the build needs `CI=true` (pnpm refuses a non-TTY modules removal); the renderer reloads after the stream route (test fix) |

| APIB-R3-W13 | the whole phone probe (`mobile-shell`, phone bundle from this worktree) | 119 Pass; MSP-21 … 23 Fail (test), then Pass after the fix; MSP-32 Fail: F-API-9 | the node-side client of MSP-21 … 23 listened for the Team lead's replies on the Team stream; under C-6 they are on the lead's own stream (test fix) |

## Product Finding (round 3)

| ID | Finding | Evidence | Affects |
| --- | --- | --- | --- |
| F-API-9 | A Team member's own stream keeps reconnecting after the node refuses its credential: the phone revoked in MSP-13 reopened two members' streams 3,004 times in 26 minutes, each closed 4401 (MSP-32: no stream reconnects after a credential-refusal close). Member streams are new in 688; standalone and root streams passed MSP-32 at Part A | `evidence/API-B3/F-API-9-member-stream-reconnects-after-4401.txt`, `APIB-R3-MSP-32.json` | the whole phone probe MSP-32 |
| F-API-8 | An Org member's view loses its conversation. LRL-002: after the manager's second composer turn, its view holds only that turn (the first turn and its answer are gone; the Org tab still lists both messages). DCR-002: after the stopped Org is edited and the manager selected again, its conversation is empty and the next send ends "The connection to the node was lost while sending". Team members in the same flows keep every turn. No browser error | `evidence/API-B3/F-API-8-org-member-view-drops-earlier-turn.txt` and its screenshots | `delegated-launch-defaults` LRL-002, DCR-002 |

## DEC-017 Live Suites (round 3)

| Case ID | Suite | Result | Notes |
| --- | --- | --- | --- |
| APIB-R3-L01 | `lost-session-renewal-live` (Claude: LC-01, LC-02) | Pass 2/2 | test-owned HOME and CLAUDE_CONFIG_DIR, api-key mode with the test vault's Anthropic key; the reopened run's stream snapshot is the history read; load 13 at start |
| APIB-R3-L02 | `lost-session-renewal-live` (Codex: LC-03) | Pass 1/1 | throwaway CODEX_HOME with a link to the host's auth.json; load 18 at start |
| APIB-R3-L03 | `agy-delegated-background-task` (live AGY + live Claude coordinator, the delegated background-task gate) | Fail, not this ticket's: FU-004 (urgent, sent) | twice in the window: the coordinator's `delegate_task` to `/worker` (its own Team member) is refused by the collaboration contract (`COLLABORATION_SELF_TARGET_REJECTED`), so no copy exists and the case times out; the Claude coordinator ran on the vault key in a throwaway config (that part of the rewrite works) |
| APIB-R3-L04 | `agy-background-task-live` (live AGY, `gemini-4-hydrogen-low`) | Pass 3/3 (SCN-002 and Stop in one run; SCN-001 in a rerun after a test fix) | SCN-001 reads the run's stored history through `agentRunHistoryPage` (the daemon row). Baseline fixes: `AGY_E2E_MODEL` (agy 1.5.22 retired gemini-3.8-*); a SEGMENT_CONTENT_BATCH is unpacked (autobyteus-461) |

DEC-017 coverage: Claude (L01), Codex (L02), live Antigravity (L04) each read stored history on this tree with a real runtime. The delegated background-task gate (L03) cannot run as written: FU-004.

## Quiet Window (13:30 – 14:15 CET, the PM's)

| Case ID | Probe | Start (1-min load) | Result |
| --- | --- | --- | --- |
| APIB-R3-T01 | `run-history-read-budget` (seeded before: 40 Agent, 200 Team, 10 Org runs) | 13:30:00 (46) | Pass |
| APIB-R3-T02 | `delegated-copies-large-hub` timed cases S-API, S-001 … 003, L-001, L-006, L-010 (seeded before) | 13:30:31 (34) | Pass 7/7 |
| APIB-R3-T03 | `task-closure-tree` BR-001 … 005 (leave duration, reduced motion; BR-001's tab label: baseline fix) | 13:31:46 (29) | Pass 5/5 |
| — | the live AGY runs above (L03, L04) | 13:33 – 13:57 | see above |

The window was not fully quiet (loads 29 – 74 at starts); the timed probes passed within their budgets regardless.

## Not Run (round 3)

- Live probes outside DEC-017: `agy-actual-solution-designer-skill-org-probe`, `agy-process-restart-focus-continuation-probe` (real AGY), `chat-draft-rows-live-probe` and `chat-entry-live-probe`'s model cases (signed-in Codex), `cross-scope-agent-mentions-live-probe` (signed-in Claude): rewritten (history read only).
- `native-video-node` (serves the native phone apps; a simulator or device).
- `agy-delegated-background-task`: FU-004.

## Test Commits (my branch `codex/conversation-order-688-api-e2e`, on `c9572600a4`)

- `671e326d8b` test(688): live AGY delegated background task on the copy's own streams; task-closure Agent root tab
- `cad7102e31` docs(688): API/E2E report notes (DEC-019, person-avatar, BR-001 diagnosis)
- `513d903416` test(688): sidebar probe's retained level, run-status and profile reads; emulated refusal carries occurred_at
- `a20161d394` test(688): live AGY suites: current model, content batches unpacked, coordinator steps on a timeout
- `a936eb1f2e` test(688): LRL-001 going back reads the member's file changes; L-004 reads input state on the member's stream; message-sender Team turn end
- `27bf3d109d` test(688): large-hub L-011 sets its member-stream route before the page loads; a timeout records refusals and streams
- `86d71c6a58` test(688): file-preview probe reloads the renderer after routing member streams
- `d4ead438f3` test(688): phone live-reconnect cases hear the Team lead's replies on its own stream
- the commit carrying this report, its evidence and FU-004 (the branch's last)

They reach `codex/conversation-order-688` by a cherry-pick, in this order, by the branch's owner. Besides tests they carry this report, its evidence (`evidence/API-B3/`) and the FU-004 row of `follow-ups.md` (Sent filled in as the Solution Designer asked).

## Latest Authoritative Result (round 3)

- Result: `Fail` (F-API-8, F-API-9). Next: `/code_reviewer` (failure-origin review).
- F-API-6 and F-API-7 are fixed on `c9572600a4` (APIB-R3-W01, W02, W10's L-011, W08's LRL-001).
- Server: unchanged since `dcd3419f89`; round 2's server results stand. DEC-017: Claude, Codex and live Antigravity read stored history on this tree with real runtimes (L01, L02, L04).
- Every run started from my worktree; every background task stopped before routing.

---

# Part B — API/E2E round 4 (API-REV-005)

## Round

- Trigger: CRR-008 Pass (F-API-8, F-API-9 rechecked; review `e152d66b82`). Code validated: `605a13ff9d` (IR-009, web only), which sits on my nine round 3 commits, cherry-picked (`b7a81a256e..610b6647ea`).
- Tree: my own worktree, branch `codex/conversation-order-688-api-e2e` reset to `605a13ff9d`. `pnpm-lock.yaml`, package manifests and `autobyteus-server-ts/src` are unchanged since `c9572600a4`: the install and the server `dist` stand; `nuxt prepare` and the phone bundle were rebuilt on this commit.
- Base merged since the prior round: `No`.

## Rerun Plan (reusing-test-results)

- F-API-8 (the Org view's rebuild keeps each agent's own-stream state) reaches every Org view: DCR-002, DCR-003 (Org launch overrides), LRL-002; `agent-org-draft-retention`; the probes with Org members or roots (`response-blocks` RB-004, `person-avatar`, `stopped-delegator-views`, `task-closure-tree` BR-003/007/010/014).
- F-API-9 (no reconnect after a credential refusal; every member stream closes at session end) acts only where a credential is refused, which only the phone carries: the whole phone probe (MSP-32 and every phone case).
- No browser probe exercises an Org agent's compaction; the updated `nativeOrgCompactionTermination.spec.ts` and `agentOrgComposerSubmission.spec.ts` are implementation's and the reviewer's (IMP-24, CRR-008), reused.
- Every other round 3 result stands: the change does not reach Team-only, standalone or server paths except through the credential guard.

## Cases (round 4, my worktree on `605a13ff9d`; start loads in `evidence/API-B4/APIB-R4-run-summary.txt`)

| Case ID | Probe / cases | Result | Notes |
| --- | --- | --- | --- |
| APIB-R4-01 | `delegated-launch-defaults` DCR-002, DCR-003, LRL-002 | Pass 3/3 | F-API-8 fixed: the Org manager keeps every turn; the reselected manager shows its conversation and sends |
| APIB-R4-02 | `agent-org-draft-retention` | Pass (003-A … E) | |
| APIB-R4-03 | `response-blocks` (RB-004: an Org member) | Pass 5/5 | |
| APIB-R4-04 | `person-avatar` (an Org member's messages) | Pass 9/9 | |
| APIB-R4-05 | `stopped-delegator-views` | SDV-01 … 05, 07 Pass; SDV-06 Fail | SDV-06: autobyteus-696 (fails on the base) |
| APIB-R4-06 | `task-closure-tree` Org cases BR-003, BR-007, BR-010, BR-014 | Pass 4/4 | |
| APIB-R4-07 | phone: MSP-13, MSP-21 … 23, MSP-32 | Pass 5/5 | F-API-9 fixed: after MSP-13 revoked the phone, it opened no socket and the node refused nothing (round 3: 3,004 refused member-stream opens, 450 of them during MSP-21 … 23) |

The whole phone probe was started and stopped (the user asked to finish sooner); its other cases stand from round 3 (119 Pass on `c9572600a4`): IR-009's credential guard acts only on a credential refusal, and its session-end close only when the phone's session ends, both of which MSP-13 and MSP-32 with the reconnect cases exercise.

## Latest Authoritative Result (round 4)

- Result: `Pass`. Next: `/code_reviewer` (proportional test-code review; Large / High).
- Every finding F-API-2 … F-API-9 is fixed on `605a13ff9d`. Open outside this ticket: FU-003 (autobyteus-696, SDV-06) and FU-004 (the delegated background-task gate's scenario), both urgent and sent.
- Not run: the live probes outside DEC-017; `native-video-node` (a simulator or device).
- No test change this round; every run started from my worktree; no background task left running.

## AGY Proof (the Solution Designer's request, autobyteus-706), on `605a13ff9d` + `4ae70313f6`

- `agy models` today (agy 1.5.22): `evidence/API-B4/AGY-models-offered.txt`; it offers `gemini-4-hydrogen-low` (and no `gemini-3.8-*`).
- `agy-background-task-live` now reads each run's own record (`getAgentRunResumeConfig`: stored `runtimeKind`, `llmModelIdentifier`, `runtimeReference`) and the `agy` processes working in the run's capsule, and asserts the runtime and model (test change in this round's commit).
- Run with `AGY_E2E_MODEL=gemini-4-hydrogen-low` (17:46, load 16): SCN-001, SCN-002 and Stop during a daemon turn: Pass 3/3. Each run's record: `runtimeKind: antigravity_cli`, `llmModelIdentifier: gemini-4-hydrogen-low`, `runtimeReference.runtimeKind: antigravity_cli` (`AGY-run3-*.json`; their `agyProcessesInWorkspace: 0` is a wrong first check: `agy` works in the run's capsule, not its workspace).
- With the check corrected (the capsule names the run), the Stop case again (17:55, load 76): Pass; its record as above and `agyProcessesForRun: 1` during the live turn (`AGY-stop-rerun-live-bg-003-stop.json`).
- The AGY proof is done: the runs ran on Antigravity with the model chosen, by their own record and a live `agy` process.

---

# Part B — API/E2E round 5 (API-REV-006)

## Round

- Trigger: CRR-012 Pass (review `f490aef56f`). Code validated: `012a434a38` = IR-010 (merge of `origin/personal` `9a77fba5bc`: `f0011483bd`, `1cd9e9122d`) + IR-011 (CR-688-05 pending tray, CR-688-09 DEC-009 focus, CR-688-06…08 cleanup).
- Tree: my own worktree, branch `codex/conversation-order-688-api-e2e` reset to `012a434a38`, plus `61e2317c00` (my AGY-proof commit `aa866e1753`, which had not reached the branch, cherry-picked). Fresh `pnpm install --frozen-lockfile` (the merge changed the lockfile), server prebuild + build, `nuxt prepare`, integration prerequisites, phone bundle.
- Base merged since the prior round: Yes. The rerun plan used is implementation's, recorded in the handoff "Merge of origin/personal 9a77fba5bc (IR-010)" with IMP-25 (its four groups); my layer reruns what it reached (below) and reuses the rest.

## Rerun Plan (reusing-test-results)

- Merge group 2 (files resolved by hand), server e2e: `recent-run-projection-graphql` (with the base's D1 case moved to the one read), `project-change-feed`, `list-running-agents-native-and-mcp`, `remote-delegation-two-server`; phone MSP-685-1, MSP-685-2, MSP-124.
- Merge groups 1, 3, 4: implementation's IMP-25 on the merged tree stands (typechecks at baseline, server unit and integration, the foundation-changed server e2e and web specs); the server is unchanged after the merge (IR-011 is web only).
- IR-011 (the pending tray, every surface): desktop standalone and Team member `send-delivery` (SDD-01 … 17: queued, held across a rebind, lost own sends, reopened by a snapshot); forwarded input `message-sender` D-004; the Org agent: MSP-684-1 (desktop Org composer), DCR-002 and LRL-002 (Org composer turns), `agent-org-draft-retention`; the phone: MSP-85 … 88 (own sends lost and returned), MSP-685-3 (queued), MSP-688-1/2, MSP-21 … 23 (reopened views mid-turn), MSP-82.
- CR-688-06's `copyLoaded`: large-hub L-004, L-005, L-008, L-009, L-011; the sidebar probe (its fixture's `shown` field removed).
- DEC-009 (CR-688-09): DEC-020, the spec is the evidence (below).
- Every other round 4 result stands: IR-011 does not reach the server, and the merge's reach is the plan above.

## Cases (round 5)

| Case ID | Boundary | Result | Evidence |
| --- | --- | --- | --- |
| APIB-R5-01 | server e2e, merge-resolved: `recent-run-projection-graphql` (10, incl. 685 D1), `project-change-feed` (8), `list-running-agents-native-and-mcp` (2), `remote-delegation-two-server` (61) | Pass 81/81 (start load 48) | `evidence/API-B5/APIB-R5-server-merge.log` |
| APIB-R5-02 | the pending tray, desktop standalone + Team member: `send-delivery` SDD-01 … 17 (queued SDD-04, held across a rebind SDD-03/11, own sends lost SDD-05 … 10, Team SDD-02/08/09/12 … 17) | 15 Pass; SDD-10 Fail (test: a Team member's own stream counted as the new run's; restated, Pass); SDD-15 Fail once: F-API-11 (Pass when rerun with SDD-10) | `APIB-R5-send-delivery-full.log`, `-sdd10-15-rerun.log` |
| APIB-R5-03 | forwarded input: `message-sender` (D-004: a peer owner's message pending as queued, then forwarded) | Pass | `APIB-R5-message-sender.log` |
| APIB-R5-04 | the Org agent: `delegated-launch-defaults` DCR-002, LRL-002; `agent-org-draft-retention` | LRL-002 Pass, draft retention Pass; DCR-002 Fail once: F-API-10 (Pass alone right after) | `APIB-R5-launch-defaults-org.log` |
| APIB-R5-05 | the phone: MSP-82, MSP-85 … 88, MSP-684-1, MSP-688-1/2, MSP-21 … 23, MSP-685-1; MSP-124, MSP-685-2, MSP-685-3 (own group) | Pass 15/15 | `APIB-R5-mobile-g1.log`, `-g2.log` |
| APIB-R5-06 | CR-688-06 `copyLoaded`: large-hub L-004, L-005, L-008, L-009, L-011 | first: L-004 Fail (test: read pending input from the rows; the tray holds it, CR-688-05); then Pass 5/5 | `APIB-R5-large-hub.log` |
| APIB-R5-07 | `task-agent-sibling-sidebar` (fixture's `shown` removed) | Pass | `APIB-R5-run-summary.txt` |

DEC-009 (CR-688-09): **DEC-020** (the Solution Designer's evidence decision): `AgentStreamingService.spec` is the evidence (both cases; the unseen case fails with the fix stashed, IMP-26, CRR-012). Accepted untested scope: a rendered or real check of the right panel and the packaged app's browser bridge.

## Product Findings (round 5, intermittent)

| ID | Finding | Evidence | Affects |
| --- | --- | --- | --- |
| F-API-10 | A send to a resumed Org's agent is reported lost ("The connection to the node was lost while sending"), its text back in the box, no turn for it. DCR-002: Fail in the combined run (load 30), Pass alone (load 17); round 3 Fail twice (loads 107, 61), round 4 Pass (41). Cause not found (candidates in the evidence) | `evidence/API-B5/F-API-10-org-send-after-resume-reported-lost.txt`, its screenshot | `delegated-launch-defaults` DCR-002 |
| F-API-11 | After a Team stream's exhausted recovery succeeds, the member's view lacks another window's message (count 0). SDD-15: Fail in the full run (load 42), Pass rerun (load 20). Cause not found (candidates in the evidence) | `evidence/API-B5/F-API-11-team-recovery-member-view-misses-message.txt` | `send-delivery` SDD-15 |

## Latest Authoritative Result (round 5)

- Result: `Fail` (F-API-10, F-API-11: intermittent, user-visible, each reproduced once on this tree and passing on a rerun; causes not found). Next: `/code_reviewer` (failure-origin review).
- Passes on `012a434a38`: the merge-resolved server suites (81/81, with 685 D1); the tray on the desktop (agent, Team), forwarded input, the Org's composer turns (LRL-002, draft retention), the phone (15/15, incl. MSP-685-1/2/3, MSP-85 … 88); large-hub's `copyLoaded`; the sidebar.
- Reused: implementation's IMP-25 groups 1, 3, 4 on the merged tree; every round 4 result IR-011 does not reach.
- Test commits this round (on my branch, after `012a434a38`): `61e2317c00` (the AGY proof `aa866e1753`, which had not reached the branch), the send-delivery / large-hub fix, and the commit carrying this report.
- Every run started from my worktree; no background task left running.

---

# Part B — API/E2E round 6 (API-REV-007)

## Round

- Trigger: CRR-013 (failure-origin review of API-REV-006, review `6ed5445998`): F-API-11 and F-API-10 are API/E2E Local Fixes for now. Code: `012a434a38` (unchanged), my worktree.
- F-API-11: SDD-15 waits (bounded) for the other window's message after the recovery, as CRR-013 asked.
- F-API-10: delegated-launch-defaults records the page console and the Org root stream's frames with timestamps; DCR-002 + LRL-002 rerun under load until it failed (the first run of up to four).

## Cases (round 6; start loads in `evidence/API-B6/APIB-R6-run-summary.txt`)

| Case ID | Boundary | Result | Evidence |
| --- | --- | --- | --- |
| APIB-R6-01 | `send-delivery` SDD-01 … 17, the full run (the order SDD-15 failed in), start load 51 | Pass 17/17: F-API-11 was the test's timing | `evidence/API-B6/APIB-R6-send-delivery-full.log` |
| APIB-R6-02 | `delegated-launch-defaults` DCR-002 + LRL-002 under load (start load 59) | DCR-002 Fail (run 1): the path is found | `evidence/API-B6/F-API-10-path.txt`, `-console-timeline.log`, `-run-backend-tail.log`, screenshot |

## F-API-10, the path (for classification)

- The send that restores the stopped Org (20:59:21.360) is rejected by `failClosed` (agentOrgStreamingService.ts:345-358) on a frame-sequence gap of the Org root stream: "Expected change sequence 41, received 42", 244 ms after the send, right after the base-40 snapshot of the stopped Org; the page closes the socket itself and reopens at base 50; the send is not run.
- Not the socket closing before the acknowledgement; not the hidden-page re-sync.
- No mode-switch failure precedes it: the five "A run view could not switch modes: AgentOrg status identity mismatch" lines of the run's backend log are in the LRL-002 part, after DCR-002 ended. The gap appears when the stopped Org's view session switches from stored to live mode (org-view-session.ts).

## Latest Authoritative Result (round 6)

- Result: `Fail` (F-API-10: a frame-sequence gap on the Org root stream at a stopped Org's restore rejects the send; F-API-11 resolved as test timing). Next: `/code_reviewer` (classification, as CRR-013 asked).
- Test commit this round: the SDD-15 wait and the launch-defaults console capture (on my branch after `3bf14ecfd5`), and the commit carrying this report.
- Every run started from my worktree; no background task left running.

---

# Part B — API/E2E round 7 (API-REV-008)

## Round

- Trigger: CRR-015 Pass (F-API-10 rechecked; review `3f46b25f6f`). Code validated: `20e6791725` (IR-012, server only: a root view numbers only the events it sends a frame for), which carries my five round 5-6 commits (`e68aae8e43..3ac2830a79`).
- Tree: my worktree, branch reset to `20e6791725`; the server rebuilt (prebuild + build). No web or lockfile change: the web builds and the phone bundle stand.
- Base merged since the prior round: `No`.

## Rerun Plan (reusing-test-results)

- IR-012 reaches the Org and Team root views' sequences: DCR-002 + LRL-002 repeated (a stopped Org restored by a send); the Team cases that exercise a membership change (lazy member start, delegated copies, a definition change) and the Team stream's sequence (send-delivery's Team cases, SDD-14/15's gap and recovery; LRL-003/005's live Team view).
- Every other round 5-6 result stands: no web file changed; the server change is confined to the root views' numbering.

## Cases (round 7; start loads in `evidence/API-B7/APIB-R7-run-summary.txt`)

| Case ID | Boundary | Result | Evidence |
| --- | --- | --- | --- |
| APIB-R7-01 | server e2e: `delegated-team-lazy-member-activation`, `task-existing-copy-assignment`, `delegated-copy-member-contact-host`, `team-run-follows-definition` | Pass 22 (3 skipped: live gates) | `APIB-R7-server-membership.log` |
| APIB-R7-02 | DCR-002 + LRL-002, four runs (start loads 18, 19, 23, 79) | Pass 4/4 each; no "Expected change sequence" line in any run's recorded console | `APIB-R7-dcr002-lrl002-x4.log` |
| APIB-R7-03 | LRL-003, LRL-005 (a live Team view: messages while the stream is down, the reload rule) | Pass 2/2 | `APIB-R7-lrl-team.log` |
| APIB-R7-04 | `send-delivery` Team cases SDD-02, 08, 09, 12, 14, 15, 16, 17 | Pass 8/8 | `APIB-R7-send-delivery-team.log` |

## Latest Authoritative Result (round 7)

- Result: `Pass`. Next: `/code_reviewer` (the post-API/E2E test review of my test commits since round 4).
- F-API-10 is fixed on `20e6791725`. Every finding F-API-2 … F-API-11 is closed. Open outside this ticket: FU-003 (autobyteus-696), FU-004, FU-005 (all urgent, sent).
- Accepted untested scope: DEC-020 (DEC-009's rendered check); the live probes outside DEC-017; `native-video-node`.
- No test change this round; every run started from my worktree; no background task left running.

---

# Part B — API/E2E round 8 (API-REV-009)

## Round

- Trigger: CRR-017 Pass (review `177305ab05`): the second base refresh, merge `649ed9c482` (`origin/personal` `f50a80e57e` into Part B); implementation's documents `634b1d67b6`, IMP-28.
- Tree: my worktree, branch reset to `649ed9c482`, my round 7 report (`cddae3bbdd`, not on the branch) cherry-picked. Fresh frozen install (the lockfile changed), server prebuild + build, `nuxt prepare`, `test:integration:prepare` (the base changed `integration-test-prerequisites.mjs`: it ran and reported the prerequisites present).
- Base merged since the prior round: Yes. The plan used is CRR-017's: rerun only what the three hand resolutions touch; the base changed no Part B source; IMP-28 covers the whole-tree checks; everything else stands.

## Cases (round 8; start loads in `evidence/API-B8/APIB-R8-run-summary.txt`)

| Case ID | Boundary | Result | Evidence |
| --- | --- | --- | --- |
| APIB-R8-01 | LRL-001 (the base's `ownTeam` filter with Part B's MemberStream and file-change operations) | Pass (load 26) | `APIB-R8-lrl001.log` |
| APIB-R8-02 | `message-sender-upgrade` UP-001, UP-002 (Part B's history read plus the base's `builtFileSetting`), with `MESSAGE_SENDER_UPGRADE_BASE_APP` = a `v1.5.15-beta.4` build made from its own temporary worktree (removed after) | Pass 2/2 (load 31) | `APIB-R8-upgrade.log`, `message-sender-upgrade.json` |
| APIB-R8-03 | the live AGY delegated background-task gate, autobyteus-701's version (a standalone Claude delegator in api-key mode on the test vault with a throwaway config; a catalog AGY worker on the host `agy` login) | Pass 1/1 (load 29, 4.5 min) | `APIB-R8-agy-delegated.log`, `ac-002-*.json` |

APIB-R8-03 is the gate FU-004 named: 701 reworked its scenario (no delegation to one's own Team member), and it passes on this tree.

## Latest Authoritative Result (round 8)

- Result: `Pass`. Next: `/code_reviewer`.
- No test change this round; the report commit only. Every run started from my worktree; no background task left running; the temporary release worktree is removed.

---

# Part B — API/E2E round 9 (API-REV-010)

## Round

- Trigger: delivery's evidence request (`/tmp/del688b/probe-gap.md`): six of the base's browser probes that reach surfaces Part B rewrote, and `stopped-delegator-views` after autobyteus-696, had not run on the merged tree (the merge plan's group 4 was computed from imports, which a probe has none of).
- Tree: my worktree on `649ed9c482` (+ my round 7-8 report commits); the builds of round 8. Every probe under `env -i`, one at a time, the load recorded at each start (`evidence/API-B9/APIB-R9-run-summary.txt`).

## Cases (round 9)

| Case ID | Probe | Start load | Result |
| --- | --- | --- | --- |
| APIB-R9-01 | `stop-generation-probe` (Stop and the next send on `/ws/agent` and `/ws/agent-team`) | 53 | Pass: SGD-01 … 08 |
| APIB-R9-02 | `runtime-switch-probe` | 79 | Pass: RSW-01, RSW-02 |
| APIB-R9-03 | `runtime-switch-members-probe` | 69; rerun 36 | RSM-04, RSM-06 Pass; RSM-01, RSM-05 Fail (test: a Team member's turn end awaited on the Team stream, which since C-6 carries its status only) → fixed (`3bc865078f`, by its status, in order) → Pass; RSM-02, RSM-03, RSM-07 Fail, not this ticket's: FU-006 (urgent, sent) |
| APIB-R9-04 | `team-status-live-probe` | 33 | Pass: TS-001 … 009 |
| APIB-R9-05 | `blocked-team-root-reason-probe` (its data root kept by `team-run-v1-production-upgrade` "keeps the server healthy") | 30 / 22 | Pass: BTR-01 |
| APIB-R9-06 | `owner-scoped-file-reads-probe` (seeded, then checked; its read bound QR-001 < 500 ms) | 27 / 34 | Pass: T-API, B-001 … 007 |
| APIB-R9-07 | `stopped-delegator-views-probe`, all cases | 47 | Pass: SDV-01 … 07, **SDV-06 included** (autobyteus-696's fix holds on the merged tree; FU-003 can close) |

FU-006: `runtime-switch-members-probe`'s Org cases read Org members from the Org tree file's pre-11-22 shape (`agentRunId` + `launchConfiguration` nodes); since org-teams-follow-definition (`1c77d18f56`, in Part B's base) the file holds `units`. They fail on the base by that cause (TESTING.md Rule 9: the cause decides).

## Latest Authoritative Result (round 9)

- Result: `Pass` (with FU-006, not this ticket's). Next: `/code_reviewer` (the test change `3bc865078f`), then delivery.
- Test commit: `3bc865078f`. Report commit: the one carrying this section, `follow-ups.md` FU-006 and `evidence/API-B9`.
- Every run started from my worktree; no background task left running; the one kept data root (RSM-02's, for the inspection) removed by its exact name.

---

# Part B — API/E2E round 10 (API-REV-011)

## Round

- Trigger: CRR-020 Pass (round 15; review commits `0e954a7262`, `b798b1322c`): the fourth base refresh, merge `2ee980e082` (`origin/personal` `c91d5ce471`), the contract dist rebuild `93c0f97868`, implementation's documents `7542ae019b` (IMP-29).
- Tree: my worktree, branch reset to `7542ae019b` (it contains `93c0f97868`; documents only on top), my round 7–9 commits cherry-picked (not on the ticket branch: the round 7–9 reports, `follow-ups.md` FU-006 and the runtime-switch-members test change `3bc865078f`, now `6a6e64239c`). Frozen install (no change), server build. Every run under `env -i`, one at a time, the load at each start in `evidence/API-B10/*.log` (first line).
- Base merged since the prior round: Yes. Plan: CRR-020's, the three live suites the merge reaches; IMP-29 covers the rest; everything else stands.
- Isolation (TESTING.md): Claude with a throwaway `HOME` and `CLAUDE_CONFIG_DIR`, `CLAUDE_AGENT_SDK_AUTH_MODE=api-key` and the test vault (`provider.anthropic.api-key`, state READY), the throwaway home removed after by its exact name. AGY on the host login with the **real `HOME`**: the installed `agy` 1.5.23 keeps no `antigravity-oauth-token` file, so a throwaway home would be signed out; these runs added their conversations to the user's `agy` history. Model `gemini-4-hydrogen-medium` (the suite default, offered: `agy-models.txt`); every AGY run stored `runtimeKind` `antigravity_cli` and that model.

## Cases (round 10)

| Case ID | Suite | Start load | Result | Evidence |
| --- | --- | --- | --- | --- |
| APIB-R10-01 | `claude-self-turn-input` as reviewed | 25 | STI-01 ×4, STI-03 ×2 standalone Pass; **STI-02 idle/loaded and STI-03 team Fail** (240 s timeout waiting for the first turn's end: the Team stream showed only AGENT_STATUS and TOKEN_USAGE_UPDATED for the lead) | `claude-self-turn-input.log`, `claude-self-turn-input/` |
| APIB-R10-02 | the Team cases after the test fix `7ae1e5b8aa` | 38 | Pass 3/3; origins input, provider, input | `claude-self-turn-input-team-rerun.log` |
| APIB-R10-03 | the whole suite with the row check `ba177da1cc` | 34 | **Pass 9/9**; every row placed by the rule (below) | `claude-self-turn-input-rows.log`, `claude-self-turn-input-rows/` |
| APIB-R10-04 | `agy-background-task-live` | 28 | Pass 3/3 (SCN-001, SCN-002, Stop), 8.8 min | `agy-background-task-live.log`, `agy-background-task-live/` |
| APIB-R10-05 | `agy-native-image-app-chat` | 11 | Pass 1/1 (native `generate_image`); the imported Codex package case skipped (`AGY_CODEX_PACKAGE_ROOT` not set; nothing in this ticket reaches it) | `agy-native-image-app-chat.log`, `agy-native-image-app-chat/` |

APIB-R10-01's cause (TESTING.md Rule 9): the test. Its Team cases read the lead's turn frames on the Team stream, which since C-6 carries only its members' AGENT_STATUS, TOKEN_USAGE_UPDATED and ERROR; the product did what C-6 decides. Fixed in the test (`7ae1e5b8aa`): the lead's own stream `/ws/agent/<lead>?root_kind=agent_team&root_run_id=<team>`, messages sent on the Team stream as the app sends them. That stream carries the turn origin, so the Team cases now also assert the wake turn is origin `provider` (skipped before for lack of it). Not loosened.

The decided behavior with a real Claude (APIB-R10-03, from the recorded `rows` of each case):

| Case | Rows (origin of the row's turn, place) |
| --- | --- |
| STI-01 ×4, STI-02 ×2 | setup: input, own turn right after its start; DURING (sent the moment Claude's own turn started): provider, **joined to that turn**, before its reply; AFTER: input, own turn right after its start |
| STI-03 path-claude, team | six own turns right after their start, one message joined to a provider turn |
| STI-03 sdk-bundled-claude | three own turns, four messages joined to provider turns |

No provider turn got a row of its own in any case (one row per message sent, in order, and no other). Residual: every joined message reached its turn before that turn's first output (`outputBefore` 0), so "after that turn's earlier output" was not seen live; the order gate's unit case (`agent-run-input-row-order.test.ts`, IMP-29) covers that order.

## Latest Authoritative Result (round 10)

- Result: `Pass`. Next: `/code_reviewer` (the test changes `7ae1e5b8aa`, `ba177da1cc`).
- Report commit: the one carrying this section and `evidence/API-B10`. Every run started from my worktree; no background task left running.

---

# Part B — API/E2E round 11 (API-REV-012)

## Round

- Trigger: CRR-022 Pass (round 16, review `afbbcb5654`): the last base refresh, merge `41dc2ade92` (`origin/personal` `bade199959`, merge base `c91d5ce471`), implementation's documents `d7df8e720e` (IMP-30). The resolutions are test-only.
- Tree: my worktree, branch reset to `d7df8e720e`, my commits re-applied (rounds 7–10: reports, FU-006, the two `claude-self-turn-input` test commits, now `3dc639b42f` and `d843199116`; none had reached the ticket branch) **except** the runtime-switch-members change (`3bc865078f` / `6a6e64239c`): 725's version of that probe supersedes it.
- Base merged since the prior round: Yes. Plan (reusing-test-results, after a merge): rerun only where the two sides meet in what API/E2E ran.

## Reach (evidence `evidence/API-B11/APIB-R11-reach.txt`)

| Group | Finding | Decision |
| --- | --- | --- |
| Part B only | No Part B source changed (agent execution, agent streaming, run history, the web's agent stores and streaming) | Rounds 2–10 stand |
| Base only | Applications, extensions, distribution, MCP file provider, node route permissions; `store-utils` gains one function; `build-studio-server` wires application packages; `extensionsStore` moves its refusal test (the `GetExtensions` query and types unchanged) | Not on the paths API/E2E ran; the emulated `GetExtensions` answers stand |
| Both | `runtime-switch-members-probe` (725's version, RSM-01…07 Pass in IMP-30); remote-delegation-two-server, live-refresh, toolcalls (IMP-30) | IMP-30's results reused; my RSM change not re-applied |
| Whole tree | IMP-30's gates and fresh-start build; my re-applied test commits: server typecheck PASS at baseline (925 in 291) | Done |

Round 10's live suites (`claude-self-turn-input` 9/9, `agy-background-task-live` 3/3, `agy-native-image-app-chat` 1/1) stand: their test files are byte-identical on this tree, their one changed helper (`studio-application-api-services`, an `applicationListing` stub) is not imported by them, and the merge changed nothing on the stream or row-step path they exercise. No live run this round.

## Latest Authoritative Result (round 11)

- Result: `Pass`. Next: `/code_reviewer`.
- For the ticket branch: my test commits `3dc639b42f`, `d843199116` (CRR-021 reviewed them as `7ae1e5b8aa`, `ba177da1cc`) and the report commits are on `codex/conversation-order-688-api-e2e` only, not yet on the ticket branch.
- No test change this round. No background task left running.

---

# Part B — API/E2E round 12 (API-REV-013)

## Round

- Trigger: CRR-024 Pass (round 17, review `07998a1f7f`): the seventh base refresh, merge `b730f7fbdf` (`origin/personal` `464bda0e9b`, merge base `bade199959`; 725 Round B and runtime-switch-delegated-restore), implementation's documents `c6065e8c64` (IMP-31). The `origin/personal` merge freeze started at this merge.
- Tree: my worktree, branch reset to `c6065e8c64`, my commits re-applied with no conflicts (rounds 7–11 reports, FU-006, the two `claude-self-turn-input` test commits, now `8e89710af2` and `a1a9aa68db`; none had reached the ticket branch). Frozen install, server build (the merge changed server source). Every run under `env -i`, one at a time, the load in each log's first line.
- Base merged since the prior round: Yes. Plan (reusing-test-results, after a merge): run where the two sides meet in live code; reuse IMP-31 for the rest.

## Reach

Each live-gated file the merge changed, by what each side changed since the merge base (`git diff --numstat`):

| File | Base | Part B | Decision |
| --- | --- | --- | --- |
| `claude-self-started-turn-lifecycle` | content read through `agentStreamFramesOf` (725 B1) | none | **Run**: the base's test meets Part B's rewritten self-started-turn path (695 in the row step); never run on Part B |
| `agy-process-restart-focus-continuation-probe`, `agy-actual-solution-designer-skill-org-probe` (the resolved conflicts) | the shared model picker, the server migrates its own database, the data folder made first (725 B3b) | `memberHistory` (DEC-014) | **Run to the model preflight** (the merge's reach: 725's lines inside Part B's file, on Part B's built server); Part B's `memberHistory` stays under DEC-017 (not run), as before; 725 proved the same preflight on the base |
| `agent-runtime-graphql`, `codex-single-agent-history-title`, `live-skill-definition-changes`, `skill-update-notice-live` | content read through `agentStreamFramesOf` (725 B1) | history reads (DEC-014) | Reuse: the merged lines are a reader, Part B's own helper (unchanged by the merge), proven on Part B's frames by this round's Claude run and round 10's; the suites stay under DEC-017 |
| `runtime-switch-native-built-server` | RS-10 (the delegated packet as saved conversation) | its reads | IMP-31: 10/10, RS-10 included |
| the other base-only live suites and probes (`agy-runtime-stop-recovery-live`, the Team roundtrips, `agy-large-org-launch-health-probe`, …) | the model import or the reader | none | Base-only test changes, validated by 725; Part B's source they reach is unchanged by the merge |

The base's product change (a delegated run's work packet counts as saved conversation) meets Part B in the recorder; IMP-31 traced every writer and RS-10 proves it end to end; the recorder is runtime-independent (DEC-017's reasoning), so no live run adds to it.

## Cases (round 12; evidence `evidence/API-B12/`)

| Case ID | Run | Start load | Result |
| --- | --- | --- | --- |
| APIB-R12-01 | `claude-self-started-turn-lifecycle` (real Claude: a throwaway `HOME` and `CLAUDE_CONFIG_DIR`, removed after, api-key mode, the test vault), after the test change `0b95f30d00` | 24 | **Pass 4/4** (path-claude and sdk-bundled-claude, idle and loaded): the self-started turn's text shown and recorded, status running, no lifecycle notice |
| APIB-R12-02 | `agy-process-restart-focus-continuation-probe`, `RUN_AGY_E2E=1 AGY_E2E_MODEL=gemini-3.8-flash-low` (retired) | 21 | **As intended**: Part B's built server started and migrated its own database, the catalog was read from the host `agy`, and the preflight stopped before any AGY turn ("… is not offered by the installed agy (offered: gemini-4-…)") |
| APIB-R12-03 | `agy-actual-solution-designer-skill-org-probe`, the same | 21 | **Not reached**: it stops at its own precondition before its server starts (the mounted skill's `design-examples.md` link is gone from the agents package; now under `references/`). The same on the base: **FU-007** (urgent, sent to the Solution Designer) |

APIB-R12-01's test change (`0b95f30d00`): the suite runs an in-process server but never initialized its vault, so it could run only on the user's signed-in `claude` and real `HOME`. It now initializes the live server vault (TESTING.md: an in-process live suite calls `initializeLiveServerVault()`); the log shows "Secret vault: test vault … (read-only)". The signed-in way is unchanged. No assertion changed.

## Latest Authoritative Result (round 12)

- Result: `Pass` (with FU-007, not this ticket's). Next: `/code_reviewer` (the test change `0b95f30d00`).
- For the ticket branch: my test commits `8e89710af2`, `a1a9aa68db` (CRR-021) and `0b95f30d00`, and the report commits, are on `codex/conversation-order-688-api-e2e` only.
- My throwaway Claude home removed by its exact name; no background task left running; nothing pushed.
