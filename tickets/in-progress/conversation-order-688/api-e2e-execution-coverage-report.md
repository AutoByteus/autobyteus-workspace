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
