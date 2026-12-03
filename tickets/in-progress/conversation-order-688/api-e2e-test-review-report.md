# API/E2E Test Review Report — autobyteus-688 Part B

## Review Meta

- Review Round: 8 (round 8: API-REV-013, CRR-025; round 7: API-REV-012, Not Applicable, CRR-023; round 6: API-REV-011, CRR-021; round 5: API-REV-010, CRR-019; round 4: API-REV-009, Not Applicable, CRR-018; round 3: API/E2E rounds 5-7 test commits, CRR-016; round 2: the AGY proof, CRR-010; round 1: post-API/E2E proportional test-code review, after API-REV-005 Pass)
- Trigger: `/api_e2e_engineer`, API/E2E round 4 (API-REV-005) Pass on `605a13ff9d`. The round is finished, and nothing of API/E2E's is running.
- Requirements Doc Reviewed As Context: [requirements-doc.md](requirements-doc.md) (DEC-014…DEC-019)
- Investigation Notes Reviewed As Context: [investigation-notes.md](investigation-notes.md) (as needed)
- Solution Revision Record Reviewed As Context: [solution-revision-record.md](solution-revision-record.md) (to SR-020)
- Design Spec Reviewed As Context: [design-spec.md](design-spec.md) (C-1…C-8, DEC-014 rewrite, DEC-016, DEC-018)
- Supplemental Task Artifacts Reviewed As Context: [follow-ups.md](follow-ups.md) (FU-003, FU-004), `evidence/IMP-18…19` (DEC-014 lists), `evidence/API-B…API-B3`
- Architecture Review Revision Record Reviewed As Context: [architecture-review-revision-record.md](architecture-review-revision-record.md) (ARCH-REV-004)
- Implementation Revision Record Reviewed As Context: [implementation-revision-record.md](implementation-revision-record.md) (IR-006…IR-009)
- Original Code Review Report: [code-review-report.md](code-review-report.md) (latest: round 8 Pass, CRR-008)
- Code Review Revision Record: [code-review-revision-record.md](code-review-revision-record.md)
- Current Code Review Revision ID: `CRR-025`
- Coverage Investigation: [api-e2e-coverage-investigation.md](api-e2e-coverage-investigation.md)
- Execution Coverage Report: [api-e2e-execution-coverage-report.md](api-e2e-execution-coverage-report.md). Round 4 is on `codex/conversation-order-688-api-e2e` (`4ae70313f6`), for the branch owner to cherry-pick.
- API/E2E Revision Record Reviewed As Context: [api-e2e-revision-record.md](api-e2e-revision-record.md) (API-REV-002…API-REV-005)
- Delivery Revision Record Reviewed As Context: N/A
- API/E2E Result: Pass
- Final Validation Confidence: high for the server, the web and the phone. The open items are SDV-06 (FU-003, autobyteus-696) and the delegated background-task gate (FU-004); both fail on the base too.
- Prior unresolved test-review findings rechecked: none (first test review of Part B)
- Project testing guideline(s) applied: [TESTING.md](../../../TESTING.md): `env -i`, the test vault for live suites, own worktree per stage, `--maxWorkers`. No conflicts.
- Supported Product Scenario Basis Confirmed: `Yes`

## Changed Durable Test Scope

There are 11 API/E2E test commits, all test files only (no source file):
- `c335d858bb`: the DEC-014 rewrite, 128 files, +1,016/−1,137;
- `511d082d47`;
- `6602b5d004`;
- `0e172b6fa1`: the web probes;
- `b7a81a256e`, `2fad16dc49`, `a935932b73`, `3b253269bc`, `6cfcfc3e59`, `ee977578dc`, `3a0b399447`.

| Durable Test Path | Change | Related Scenario / Requirement | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| 94 server e2e suites (`autobyteus-server-ts/tests/e2e/**`) and 43 web probes (`autobyteus-web/tests/e2e/**`) on the IMP-18/IMP-19 lists | Updated | DEC-014: stored history is read through `agentRunHistoryPage` and the agent stream snapshot (C-1, C-4, C-5) | Each suite keeps its own scenario; only the read changed | Case counts unchanged in the largest suites (`recent-run-projection-graphql` 9→9, `agy-team-inter-agent-roundtrip` 2→2, `run-projection-toolcalls-graphql` 6→6) |
| `autobyteus-server-ts/tests/helpers/history-entries.ts`, `autobyteus-web/tests/e2e/history-entries.mjs` | Added / Updated | DEC-014 | A test reader of the product's own frames as stored rows | Reads `historyFrames` output; does not re-implement the fold for UI claims. Round 2: `result` read on every outcome (F-API-4) |
| `tests/e2e/projects/delegated-team-lazy-member-activation.e2e.test.ts` | Updated | DEC-018, SR-004 (DTL-003) | A failed copy-member start | The card is asserted on the member's own stream, unnumbered, absent from the Team stream and not stored |
| `tests/e2e/remote-collaboration/*-two-server*.e2e.test.ts`, `message-sender-built-server`, `agy-*-live`, `autobyteus-anthropic-stored-config-resume` | Updated | C-6 peers, DEC-017 live per family | Their own scenarios | Order-aware member turn end; live AGY on the copy's own streams |
| `autobyteus-web/tests/e2e/fixtures/agent-stream-emulation.mjs` | Added | C-6, DEC-016 | The emulated `/ws/agent` for web probes | A refusal is emulated as the node does it (ERROR AGENT_NOT_FOUND, close 4004, `occurred_at`) |
| `task-agent-sibling-sidebar-probe.mjs` (+ fixture page), `agent-org-draft-retention`, `delegated-copies-large-hub`, `large-runs-load-less-cases`, `mobile-live-reconnect-cases`, `event-monitor-file-preview`, `interrupt-result-presentation`, `person-avatar`, `response-blocks`, `message-sender`, `task-closure-tree` | Updated | DEC-016, F-API-6…9, C-5, C-6 | Their own surfaces | SIBLING-001…004 assert refusal with Retry, loading until the first snapshot, and the earlier selection kept |

- No durable test file changed: `No`

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | Pass | Names state the new contract ("reads the newest whole turns holding 100 rows…", "the card is live and unnumbered (DEC-018)"). SIBLING-001 combines tree layout with the DEC-016 member open, which is broad but follows the probe's established scenario style. |
| Assertions prove approved requirements instead of incidental implementation details | Pass | Each removed projection assertion (event and visual ids, `activities`) has an equivalent on frames or rows. The whole-turn window and pages assert exact row ranges (`range(175, 274)`…) and `earlier` presence. DEC-018 asserts the absence on the Team stream and in storage. Across the diff, `expect(` lines are +88/−106. The net removals are projection-only fields that no longer exist (DEC-014). |
| Fixtures, setup, helpers, and data builders reuse meaningful repetition | Pass | One frame-to-row helper per package (server TS, web mjs) and one emulated agent stream for the web probes. |
| Test isolation and determinism are appropriate for the exercised boundary | Pass | Own worktree, builds and temp data. Live AGY isolates its Claude coordinator (TESTING.md). Round 2 fixed the MS-E2E-003 walker race. |
| Large files remain coherent and navigable rather than mixing unrelated scenarios | Pass | Large suites stay one surface each. |
| No stale, duplicated, disabled-without-reason, or compatibility-only tests remain | Pass | No skip, `.fails` or todo was added. The one `it.skip` in the touched area (`task-existing-copy-assignment` EXC-E2E-006) predates this ticket (`75bcb39c81`, autobyteus-tasks) and carries its reason. |
| Added, updated, and removed coverage agrees with the coverage investigation and execution evidence | Pass | It matches the IMP-18 (94) and IMP-19 (43) lists. `agy-delegated-background-task` was rewritten in round 3; its remaining refusal is FU-004, which also fails on the base. |
| Test callers and fixtures exercise an independently established supported scenario rather than proving one by themselves | Pass | Every changed assertion traces to C-1…C-8, DEC-014…DEC-018 or a preserved behavior (SR-004, REQ-010). |
| Each test enters through its scenario's real trigger and follows the real actor's or event's steps, without a setup real use does not produce | Pass | Server suites go through the GraphQL read and real WebSockets. Web probes click rows and Retry. DTL-003 sets up the failing member only in the Org root (the only root that places a copy member's configuration). The case is recorded rather than staged for the other roots. |

## Findings

None.

## Follow-ups

- Follow-ups this review added: None. FU-003 and FU-004 are already recorded and sent as urgent.

## Round 2 — The AGY proof (`aa866e1753`)

- Trigger: `/api_e2e_engineer`. The AGY proof the Solution Designer asked for completes round 4's result, which still passes on `605a13ff9d`. Nothing of API/E2E's is running.
- Changed durable test: `autobyteus-server-ts/tests/e2e/runtime/agy-background-task-live.e2e.test.ts` (Updated, +28/−1; DEC-017, autobyteus-706 context).

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Assertions prove the requirement | Pass | What ran is read from the run's own record (`getAgentRunResumeConfig`: stored `runtimeKind`, `llmModelIdentifier`, `runtimeReference`), not from the test's input. It is asserted as `antigravity_cli` with the chosen model in SCN-001, SCN-002 and the Stop case. That catches a silent fallback to another runtime. |
| Real trigger, no setup real use does not produce | Pass | The same live runs. The record is read through the public GraphQL read. |
| Determinism and isolation | Pass | The `agy` process count (`pgrep` + `lsof` on the run's capsule cwd, filtered by run id) is recorded as evidence only, not asserted. It is macOS-specific, which is acceptable for evidence. Model choice comes from `AGY_E2E_MODEL`; `agy models` today offers `gemini-4-hydrogen-low` (`evidence/API-B4/AGY-models-offered.txt`). |
| No stale or disabled tests | Pass | None added. |

Findings: none.

## Round 3 — Test commits of API/E2E rounds 5-7 (API-REV-008 Pass on `20e6791725`)

- Trigger: `/api_e2e_engineer`, API-REV-008 Pass. The round is finished, and nothing of API/E2E's is running. It covers F-API-2…11, all closed.
- Changed durable tests since round 2 of this review:

| Commit | Durable Test Path | Change | Review |
| --- | --- | --- | --- |
| `e68aae8e43` | `agy-background-task-live.e2e.test.ts` | Updated | The cherry-pick of `aa866e1753` (`git range-diff`: identical), already passed in round 2 (CRR-010) |
| `41a5bc5cb4` | `delegated-copies-large-hub-probe.mjs` | Updated | Reads pending input from the run's tray (`context.state.pendingMessages`), the CR-688-05 owner. It asserts the product's state, not the old row placement. |
| `41a5bc5cb4` | `send-delivery-probe.mjs` (SDD-10) | Updated | The refused-socket check leaves out a mounted Team's member streams. Under C-6 the shown member has its own stream, retried with its Team's; the check still proves that the new run is not opened while the path is down. |
| `c5507c73c7` | `send-delivery-probe.mjs` (SDD-15) | Updated | A bounded wait (30 s) for the member's message after the recovery, before the unchanged assertion `after.count >= 1`. It matches C-6 (the member's stream reopens on the rebuilt view). |
| `c5507c73c7` | `delegated-launch-defaults-probe.mjs` | Updated | Records every page's console and the Org root stream's frames with timestamps (evidence only; no assertion changed). It made F-API-10's path decidable. Desktop pages carry no credential, so nothing secret is logged; gitleaks is clean. |

| Check | Result |
| --- | --- |
| Assertions prove the requirement | Pass |
| Real triggers, no setup real use does not produce | Pass |
| Isolation and determinism | Pass. The waits are bounded, and the evidence capture is passive. |
| No stale, disabled or weakened tests | Pass. No assertion was loosened; SDD-10's filter is scoped to the member streams C-6 adds. |

Findings: none.

## Round 4 — API/E2E round 8 on the second base refresh (API-REV-009 Pass, `649ed9c482`)

- Trigger: `/api_e2e_engineer`, API-REV-009 Pass. The round is finished, and nothing of API/E2E's is running.
- Durable test change this round: none. The commits `b7119a0f35` and `47ea375c53` are reports and evidence only.
- The three hand-resolved test files of the merge (`agy-delegated-background-task`, `message-sender-upgrade`, `large-runs-load-less-cases`) were reviewed as merge hunks in the source review's round 14 (CRR-017).
- They now pass on their real triggers:
  - LRL-001;
  - UP-001 and UP-002 against a v1.5.15-beta.4 build;
  - the AGY delegated gate in 701's version, with a live Claude delegator on the test vault and an AGY worker (the gate FU-004 named).
- Result: `Not Applicable` (no durable test changed). No findings.

## Round 5 — The base's browser probes on the merged tree (API-REV-010 Pass, `649ed9c482`)

- Trigger: `/api_e2e_engineer`, API-REV-010, delivery's request (`/tmp/del688b/probe-gap.md`). The round is finished, and nothing of API/E2E's is running.
- Changed durable test: `autobyteus-web/tests/e2e/runtime-switch-members-probe.mjs` (`3bc865078f`, +10/−2).
  - `talkTeam` waited for a member's turn end on the Team stream. Since C-6, that stream carries only the member's status.
  - It now waits, in frame order, for the member's `AGENT_STATUS` `running` followed by `idle` (`memberTurnEnded`). An idle from before the run does not count.

| Check | Result | Notes |
| --- | --- | --- |
| Assertions prove the requirement | Pass | The wait follows what the Team stream carries under C-6. The cases' own assertions (RSM-01, RSM-05) are unchanged. |
| Real trigger | Pass | The same Team-stream sends |
| Determinism | Pass | Ordered over recorded frames; bounded by `WS_TIMEOUT` |
| Readability | Pass | `ended` is a function carrying an `overFrames` property so that `socketSend` takes either form. That is unusual but local and commented. |

- RSM-02, RSM-03 and RSM-07 fail on the base, for a tree-file shape change (`1c77d18f56`). They are recorded as urgent FU-006, already sent, and not this ticket's (the Solution Designer).
- SDV-06 passes now that 696 has landed (FU-003 closes).
- Findings: none.

## Round 6 — The fourth base refresh's live suites (API-REV-011 Pass, `7542ae019b`)

- Trigger: `/api_e2e_engineer`, API-REV-011 Pass. The round is finished, and nothing of API/E2E's is running.
- Cherry-picks reviewed earlier: `6a6e64239c` is `3bc865078f` (`git range-diff`: identical; passed in round 5). The other cherry-picks are reports only.
- Changed durable test: `autobyteus-server-ts/tests/e2e/runtime/claude-self-turn-input.e2e.test.ts` (live Claude, test vault).

| Commit | Change | Review |
| --- | --- | --- |
| `7ae1e5b8aa` | The Team cases (STI-02, STI-03 team) read the lead's own stream, `/ws/agent/<lead>?root_kind=agent_team&root_run_id=<team>`, and send on the Team stream, as the app does (C-6). The per-member `mine` filter is gone, since the member stream is the member's only. The wake turn's `origin: "provider"` check now applies in every case (before, the Team cases skipped it). | Pass: it follows C-6, and the check is stronger |
| `ba177da1cc` | `inputRowPlaces` asserts 695's rule in C-3's row step on live frames. There is exactly one `USER_MESSAGE` per message sent, in the order sent, and no other, so a provider turn gets none. A message's own turn (origin input, its first row) shows the row right after its start, with no `SEGMENT_START` of that turn before it. A joined message's row is inside its turn, before its turn's end. Each reply comes only after its row. | Pass: these are the decided behavior's observable points |

| Check | Result |
| --- | --- |
| Assertions prove the requirement | Pass |
| Real trigger | Pass: a real Claude CLI with a background command, which makes Claude start its own turn |
| Determinism | Pass: the ordered indexes are over recorded frames; the existing bounded waits are unchanged |
| No weakened or disabled test | Pass: the check is stronger, not weaker |

- **Residual (recorded by API/E2E):** live, every joined message reached its turn before that turn's first output, so the case "after that turn's earlier output" was not observed live. The order gate's unit case covers it.
- Findings: none.

## Round 7 — API/E2E round 11 on the last base refresh (API-REV-012, Pass by reach, `41dc2ade92`)

- Trigger: `/api_e2e_engineer`, API-REV-012. There is no test change and no live run; the round is finished, and nothing is running.
- Durable test change this round: none.
  - API/E2E's re-applied test commits are identical to those already reviewed (`git range-diff`): `3dc639b42f` = `7ae1e5b8aa` and `d843199116` = `ba177da1cc` (round 6, CRR-021).
  - The runtime-switch-members change (`3bc865078f`) is not re-applied; 725's merged version supersedes it (source review round 16).
  - The six report commits touch only ticket documents.
- API/E2E's reach argument agrees with the merge review: the merge changed no Part B source, and the base's changes are off every path it ran.
- Result: `Not Applicable` (no durable test changed). No findings.

## Round 8 — API/E2E round 12 on the seventh base refresh (API-REV-013 Pass, `b730f7fbdf`)

- Trigger: `/api_e2e_engineer`, API-REV-013 Pass. The round is finished, and nothing is running.
- Re-applied test commits identical to reviewed ones (`git range-diff`): `8e89710af2` = `7ae1e5b8aa`, and `a1a9aa68db` = `ba177da1cc` (CRR-021).
- Changed durable test: `autobyteus-server-ts/tests/e2e/runtime/claude-self-started-turn-lifecycle.e2e.test.ts` (`0b95f30d00`, +8/−1).
  - The in-process live suite now calls `initializeLiveServerVault()` in `beforeAll` and `closeLiveServerVault()` in `afterAll`, inside its gated `describeLiveClaudeRuntime`. That is the rule in TESTING.md ("an in-process suite calls `initializeLiveServerVault()`") and the pattern of `mixed-delegation-live.ts`.
  - The vault then gives the CLI the test vault's key, so the suite can run on a test-owned Claude, not only the user's signed-in one.
  - No assertion changed. Live result: 4/4 (path-claude and sdk-bundled, idle and loaded).

| Check | Result |
| --- | --- |
| Assertions | Pass (unchanged) |
| Isolation | Pass (better): the key comes from the test vault, never from `.env` or the environment (AGENTS.md) |
| Real trigger | Pass: a real Claude with a background task |
| No stale or disabled test | Pass |

- FU-007 (the org probe's precondition on the agents package's moved references) fails on the base too. It is outside this ticket, sent at once as autobyteus-725 D3.
- Findings: none.

## Latest Authoritative Result

- Result: `Pass` (round 8)
- Changed durable test paths reviewed:
  - rounds 1-7 as listed;
  - round 8: `claude-self-started-turn-lifecycle.e2e.test.ts` (`0b95f30d00`).
- Unresolved finding IDs: none
- Recommended Recipient: `delivery_engineer`
- Notes:
  - Code: merge `b730f7fbdf` (+ documents `c6065e8c64`). Source review round 17 Pass (CRR-024, 9.4). API/E2E round 12 Pass.
  - Cherry-pick onto `codex/conversation-order-688` from `codex/conversation-order-688-api-e2e`:
    - the rounds 7-11 reports and FU-006 (re-applied on the reset branch);
    - `8e89710af2`, `a1a9aa68db` (claude-self-turn-input);
    - `0b95f30d00`, `ec1dcb3aac`, `a7ca6d8aa5`.
    The runtime-switch-members probe stays as merged (725's).
  - Outside the ticket: FU-005 and FU-007 (urgent, sent).
  - The `origin/personal` merge freeze is in place.
