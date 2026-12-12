# Code Review Revision Record

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation Review, round 1 (IR-001) | N/A | Fail (Local Fix) | CR-001, CR-002 |
| CRR-002 | `code-review-report.md` | Implementation Review, round 2 (IR-002, targeted delta) | Fail (Local Fix) | Pass | CR-001, CR-002 (resolved) |
| CRR-003 | `code-review-report.md` | API/E2E Failure-Origin Review (API/E2E round 1 Fail, F-1..F-4) | Pass | Fail (Design Impact + Local Fix) | CR-003, CR-004, CR-005, CR-006 |
| CRR-004 | `code-review-report.md` | Implementation Review, round 4 (IR-003, full re-audit of the delta) | Fail (CRR-003) | Pass | CR-003..CR-006 (resolved) |
| CRR-005 | `code-review-report.md` | API/E2E Failure-Origin Review (API-REV-002, F-6 only) | Pass (CRR-004) | Fail (Local Fix) | CR-008 |
| CRR-006 | `code-review-report.md` | Implementation Review, round 6 (IR-004: CR-008 fix + SR-012 base merge) | Fail (CRR-005) | Pass (one Low) | CR-008 (resolved), CR-009 (Low) |
| CRR-007 | `api-e2e-test-review-report.md` | Proportional test-code review after API-REV-003 Pass (cumulative, 27 durable paths) | Pass (CRR-006) | Pass | none (CR-009 Low carried from source review) |
| CRR-008 | `code-review-report.md` | Implementation Review, round 7 (IR-005: SR-013 folder-cycle repair for delivery DR-001, targeted delta) | Pass (CRR-006/007) | Pass (one Low carried) | CR-009 (Low, open); C-R7-1 → FU-011 |
| CRR-009 | `api-e2e-test-review-report.md` | Proportional test-code review after API-REV-004 Pass (one delta: `b62fe26077`) | Pass (CRR-008) | Pass | none (CR-009 Low carried from source review) |
| CRR-010 | `code-review-report.md` | API/E2E Failure-Origin Review (API-REV-005 F-7, delivery DR-003) | Pass (CRR-008/009) | Fail (Local Fix, implementation) | CR-010 (High, category 1); CR-009 (Low, open) |
| CRR-011 | `code-review-report.md` | Implementation Review, round 9 (IR-006: CR-010 fix, targeted delta) | Fail (CRR-010) | Pass (one Low carried) | CR-010 (resolved); CR-009 (Low, open); FU-014 |
| CRR-012 | `api-e2e-test-review-report.md` | Proportional test-code review after API-REV-006 Pass (Lead Radar `2bab84a`) | Pass (CRR-011) | Pass | none (CR-009 Low carried from source review) |

## Revision Entries

### CRR-001 — Initial source review of IR-001: agent tool selection missing

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 1
- Review scope: `Full Review`
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md` (IR-001)
- Relevant solution revision IDs: `SR-005`
- Relevant architecture-review revision IDs: `ARCH-REV-002`
- Relevant implementation revision IDs: `IR-001`
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: N/A
- Current authoritative result: Fail, Local Fix, implementation-owned
- What changed in the review result and why: baseline. Both branches reviewed (AutoByteus `a8d348cd22..c7bb93bcc9`, Lead Radar `bbf2ced..8ae4532`). The Lead Finder agent's `toolNames` do not select the new `rank_leads` and `rewrite_drafts`, so chat re-rank and rewrite cannot work (CR-001, High). One dead constant (CR-002, Low). Dependency graph (madge base/head), sizes and unused-code checks pass.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: CR-001 (High, category 1), CR-002 (Low, category 10)
- Material score or classification changes: overall 9.7; category 1 = 7, category 10 = 9.5
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: Claude background-task case of `shutDownIfIdle` (Known Risk 1); live ACs for API/E2E.

### CRR-002 — Targeted delta review of IR-002: CR-001 and CR-002 resolved

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 2
- Review scope: `Targeted Delta Review` (Lead Radar `8ae4532..7f027b8`: `agent-config.json`, `tests/manifest.test.ts`, `lead-radar-model.ts`, `DESIGN.md`; no AutoByteus code changed, `480e1a8b23` is docs and a log)
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md` / `implementation-revision-record.md` (IR-002), CR-001, CR-002
- Relevant solution revision IDs: `SR-005`
- Relevant architecture-review revision IDs: `ARCH-REV-002`
- Relevant implementation revision IDs: `IR-002`
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail, Local Fix (CRR-001)
- Current authoritative result: Pass
- What changed in the review result and why: both findings verified resolved in the committed code; scores for categories 1 and 10 raised to 10; others carried from CRR-001.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001 | Open (High, category 1) | Resolved | IR-002, Lead Radar `7f027b8` | `git show 7f027b8:src/agents/lead-radar/agent-config.json` selects all nine declared tools incl. `rank_leads`, `rewrite_drafts`; new manifest test asserts `toolNames` equal `agentTools`; IMP-14 log: 249 passed, packed config lists nine tools, `validate` passes |
| CR-002 | Open (Low, category 10) | Resolved | IR-002, Lead Radar `7f027b8` | `TAVILY_TIME_RANGES` removed; `git grep -w TAVILY_TIME_RANGES 7f027b8` empty |

- New or remaining finding IDs: none
- Material score or classification changes: overall 9.7 → 10; category 1 7 → 10, category 10 9.5 → 10
- Recommended recipient: `/api_e2e_engineer` (informational note to `/implementation_engineer`)
- Remaining risks or uncertainty: Known Risk 1 (Claude background-task case of `shutDownIfIdle`); live ACs (AC-003, AC-007, AC-011 on a real node, phone devices); stale Lead Radar gated E2E suites.

### CRR-003 — Failure-origin review of API/E2E round 1 (F-1..F-4)

- Canonical review report updated: `code-review-report.md` (section "Failure-Origin Review (CRR-003)")
- Review entry point and round: API/E2E Failure-Origin Review, round 3
- Review scope: `N/A` (failure-origin)
- Triggering role, report path, and finding or case IDs: API/E2E engineer, `api-e2e-execution-coverage-report.md`; F-1 (API-17, API-80-02), F-2 (CONV-06), F-3 (API-09), F-4 (CONV-03)
- Relevant solution revision IDs: `SR-005`
- Relevant architecture-review revision IDs: `ARCH-REV-002`
- Relevant implementation revision IDs: `IR-002`
- Relevant API/E2E revision IDs: API/E2E round 1 (`e573930f8a`; Lead Radar `34405a4`)
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-002)
- Current authoritative result: Fail. Design Impact (CR-005, CR-006) to the Solution Designer, with Local Fixes CR-003 and CR-004 in the same package
- What changed in the review result and why: F-2 is a mapper defect (`turnGroupId` used as `beforeTurnId`; `history-window.ts:93-95` wraps it again) that review missed. F-1 is the Lead Radar launch watching after the first input; the design's own rule at line 974 applies to launch too, and review missed it. F-3 fired the design's escalation trigger. F-4 contradicts the design premise at line 94: runtimes send `TURN_FAILED`, and the projector maps only `ERROR`.
- Supported product scenario / material-premise basis changes: design premise at line 94 ("a failed turn sends ERROR") reclassified as contradicted (CR-006).

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001 | Resolved (CRR-002) | Still resolved | API-10 live Codex | `rank_leads` / `rewrite_drafts` called live (API-10 logs) |
| CR-002 | Resolved (CRR-002) | Still resolved | — | — |

- New or remaining finding IDs: CR-003 (High, category 1, Local Fix), CR-004 (High, category 1, Local Fix), CR-005 (Design Impact), CR-006 (Design Impact)
- Material score or classification changes: category 1 10 → 7 (CR-003, CR-004)
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: whether F-1 reproduces with 1.1.0 on the base node was not established; this does not change the owner. FU-005 urgent (release file).

### CRR-004 — Implementation review of IR-003 (SR-008/SR-009): all CRR-003 findings resolved

- Canonical review report updated: `code-review-report.md` (section "Implementation Review Round 4 (CRR-004)")
- Review entry point and round: Implementation Review, round 4
- Review scope: `Full Re-Audit` of the IR-003 delta (event spine, shared `TeamAgentEvent`, native restore, Lead Radar launch and run-end rules)
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md` (IR-003); CR-003..CR-006, AR-009
- Relevant solution revision IDs: `SR-008`, `SR-009`
- Relevant architecture-review revision IDs: `ARCH-REV-003`, `ARCH-REV-004`
- Relevant implementation revision IDs: `IR-003` (AutoByteus `42c2c678ee`, `339712526f`; Lead Radar `ca6e1a3`)
- Relevant API/E2E revision IDs: API/E2E round 1 (context)
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail (CRR-003)
- Current authoritative result: Pass
- What changed in the review result and why: each CRR-003 finding was verified in the code, and the deadlock fix was checked against the worker's event queue and every user of the search queue. The madge delta adds only planned edges, with no SCC growth.
- Supported product scenario / material-premise basis changes: CRR-003's contradicted premise (ERROR on a failed turn) is replaced by the design's "Turn ends" contract (SR-009) and implemented.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-003 | Open (High, Local Fix) | Resolved | IR-003 `42c2c678ee` | `toCursor` unwraps with `turnIdOfReplayTurnGroup`; real-group-ID paging tests through `readHistoryByTurns` |
| CR-004 | Open (High, Local Fix) | Resolved | IR-003 Lead Radar `ca6e1a3`; SR-008 DS-L1 | launch: `startAgent` → watch → `sendInput` in the search queue; refused send → `failLaunch` + terminate + unwatch |
| CR-005 | Open (Design Impact) | Resolved as designed | SR-008, DEC-017 | bootstrapper replaces the system message before repair and persist |
| CR-006 | Open (Design Impact) | Resolved as designed | SR-008, SR-009 (AR-009) | `TURN_FAILED` → `ERROR`; per-subscription turn-end filter; panel settles on ERROR; monitor without pairing |

- New or remaining finding IDs: none
- Material score or classification changes: category 1 7 → 10; all categories 10
- Recommended recipient: `/api_e2e_engineer` (informational note to `/implementation_engineer`)
- Remaining risks or uncertainty: Known Risk 6 (newest-page read before `whenPersisted`); AC-011 on Codex live; the Codex failed-turn case; Claude Known Risk 1. Docs sync: `application_communication_model.md` should describe the new `ERROR` turn-end rule.

### CRR-005 — Failure-origin review of API-REV-002 F-6: the first search's stop texts block the chat

- Canonical review report updated: `code-review-report.md` (section "Failure-Origin Review Round 5 (CRR-005)")
- Review entry point and round: API/E2E Failure-Origin Review, round 5 (F-6 only)
- Review scope: `N/A` (failure-origin)
- Triggering role, report path, and finding or case IDs: API/E2E engineer, `api-e2e-execution-coverage-report.md` (API-REV-002); F-6, case API-10n (AC-003, AC-007)
- Relevant solution revision IDs: `SR-009`, `SR-011` (DEC-019, F-5 withdrawn)
- Relevant architecture-review revision IDs: `ARCH-REV-004`
- Relevant implementation revision IDs: `IR-003`
- Relevant API/E2E revision IDs: `API-REV-002` (AutoByteus `992cd115a4`; Lead Radar `9ba0f15`)
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-004)
- Current authoritative result: Fail, Local Fix (CR-008), implementation-owned
- What changed in the review result and why: the native real-model chat stops silently because two 1.1.0 texts, kept by this ticket, forbid action after the first search: the `submitDrafts` reply "The search is complete; do not call any more tools." (`search-result-service.ts:217`) and `agent.md:55` "write nothing after it". They contradict the chat section this ticket added. A replay that limits only those two texts to the first turn produces tool calls (`API-10n-reverse.log:170-175`). Review gap in CRR-001.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-003..CR-006 | Resolved (CRR-004) | Still resolved | API-REV-002 | F-1..F-4 resolved on recheck by API/E2E, including the Codex upgrade |

- New or remaining finding IDs: CR-008 (High, category 1, Local Fix). (CR-007 not used.)
- Material score or classification changes: category 1 10 → 7
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: the replay proves the cause, not a fix. The rerun of API-10n on native, plus the Codex chat case, decides. Model adherence beyond the contradiction remains a model matter (as DEC-019 decided for ages).

### CRR-006 — Implementation review of IR-004: CR-008 resolved; the autobyteus-810 base merge verified

- Canonical review report updated: `code-review-report.md` (section "Implementation Review Round 6 (CRR-006)")
- Review entry point and round: Implementation Review, round 6
- Review scope: `Targeted Delta Review` (CR-008's files) plus the base-merge review (conflict resolutions, meeting-point edits, rerun plan against the four places the sides meet)
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md` (IR-004); CR-008; SR-012
- Relevant solution revision IDs: `SR-012`
- Relevant architecture-review revision IDs: `ARCH-REV-004`
- Relevant implementation revision IDs: `IR-004` (Lead Radar `6d7e094`; AutoByteus `4eabec4962`, merge `9615304e19`, `5016c5cb52`)
- Relevant API/E2E revision IDs: `API-REV-002` (context)
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail (CRR-005)
- Current authoritative result: Pass with one Low
- What changed in the review result and why: the CR-008 wording now ends only the first search's turn, is pinned by tests, and changes no behavior. The merge keeps 810's typed client and adds this ticket's conversation members. The contract-7 fixture decision follows the approved clean cut (no contract-6 declaration remains). The reruns cover all four meeting places. The SDK version deferral to the release step holds. A new Low: CR-009, a doc comment separated from its function.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-008 | Open (High, Local Fix) | Resolved | IR-004 Lead Radar `6d7e094` | `agent.md:55` and `FIRST_SEARCH_COMPLETE` limit the stop to the first turn; `agent-instructions.test.ts` forbids the old phrases; live proof on native is API-10n (API/E2E) |

- New or remaining finding IDs: CR-009 (Low, category 8, open; passes the bar)
- Material score or classification changes: category 1 7 → 10; category 8 10 → 9.5
- Recommended recipient: `/api_e2e_engineer` (informational note to `/implementation_engineer`)
- Remaining risks or uncertainty: model adherence on native is shown only by the API-10n rerun. Release notes must tell contract-6 projects to declare "7". The SDK version bump belongs to the release step.

### CRR-007 — Proportional test-code review after API-REV-003 Pass

- Canonical review report updated: `api-e2e-test-review-report.md` (new; the source review stays in `code-review-report.md`)
- Review entry point and round: Successful API/E2E test-code review, round 1 (cumulative over API/E2E rounds 1–3)
- Review scope: the 27 durable test paths API/E2E added or changed. AutoByteus commits `7bc072f712`, `e573930f8a`, `99b2ee8482`, `2f53131bcc`, `3be7e2db06`, `8449f8823e`, `927801d105`, `aeb6f88677`, `d2cf0d95c4`; Lead Radar `b984dd5`, `f8313b9`, `9ba0f15`, `01b4d07`. No rerun.
- Triggering role, report path, and finding or case IDs: API/E2E engineer, `api-e2e-execution-coverage-report.md` (API-REV-003, Pass 96%)
- Relevant solution revision IDs: `SR-012` (context; DEC-017, DEC-018, DEC-019)
- Relevant architecture-review revision IDs: N/A
- Relevant implementation revision IDs: `IR-004`
- Relevant API/E2E revision IDs: `API-REV-003`
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass with one Low (CRR-006)
- Current authoritative result: Pass
- What changed in the review result and why: the tests check the approved behavior through real triggers. They wait with bounded, labelled waits for what the product writes, and their fixed sleeps are absence checks. Two baseline fixes are labelled (devkit signed-out host and PTY; MSP-83-5), and MSP-83-5 now holds the phones' real frames to force the race. UI-789-01 got stricter. Two non-blocking timing observations are recorded (CONV-08 12 s wait; MSP-789-1 focus read after 400 ms).
- Supported product scenario / material-premise basis changes: none.
- New or remaining finding IDs: none from this review. CR-009 (Low) is carried from the source review.
- Material score or classification changes: none (no scorecard for this entry point)
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty:
  - AC-002 real Tavily is open (DEC-009/015/016).
  - FU-005 packing must be fixed before the 1.2.0 release.
  - The API-17 ERROR docs sync is due in `application_communication_model.md`.
  - Release notes must cover contract 6 → 7.
  - The SDK 0.4.0 bump is made at release.
  - The branch workflow and the published consumer are not yet confirmed.

### CRR-008 — Implementation review of IR-005: the DR-001 folder-cycle repair

- Canonical review report updated: `code-review-report.md` (section "Implementation Review Round 7 (CRR-008)")
- Review entry point and round: Implementation Review, round 7
- Review scope: `Targeted Delta Review` of `4718ef655c` (8 files, type and file moves only), with category 5 re-scored from the module-cycle checker's output (`ir005-module-cycles.log`, `--ticket` and strict, base and target `ef4ec629c4`)
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md` (IR-005, IMP-31..IMP-39); delivery DR-001
- Relevant solution revision IDs: `SR-013`
- Relevant architecture-review revision IDs: `ARCH-REV-005`
- Relevant implementation revision IDs: `IR-005` (AutoByteus `4718ef655c`, docs `8df182beca`; Lead Radar unchanged `01b4d07`)
- Relevant API/E2E revision IDs: `API-REV-003` (context)
- Relevant delivery revision IDs: DR-001
- Prior authoritative result: Pass (CRR-006 source; CRR-007 tests)
- Current authoritative result: Pass, with one Low carried
- What changed in the review result and why: the two placements behind DR-001's four reciprocal pairs moved as SR-013 designed. The agent-chat entry is now inside its folder, and the conversation history port is declared beside its asker. The checker reports 0 new pairs in both modes, and no stale name or path is left.
- Supported product scenario / material-premise basis changes: one design premise was off ("group membership unchanged 77/240/273"; actual 77/241/274). C-R7-1 rejects it as a finding: the cycle is closed by five pre-existing edges, verified on the base, so Case 45 makes it a follow-up (FU-011 with FU-010). The design table needs a doc correction.
- New or remaining finding IDs: CR-009 (Low, category 8, open)
- Material score or classification changes: none (category 8 = 9.5, others 10)
- Recommended recipient: `/api_e2e_engineer` (informational note to `/implementation_engineer`)
- Remaining risks or uncertainty:
  - API/E2E reruns only where the files meet: the subpath import from the packed SDK and the conversation read.
  - Delivery reruns strict mode on the integrated commit.
  - The implementation checks ran at high machine load (recorded).

### CRR-009 — Proportional test-code review after API-REV-004 Pass

- Canonical review report updated: `api-e2e-test-review-report.md` (section "Round 2 (CRR-009)")
- Review entry point and round: Successful API/E2E test-code review, round 2
- Review scope: the one durable test delta since CRR-007/CRR-008. AutoByteus `b62fe26077`, a labelled baseline fix: `application-agent-conversation.e2e.test.ts` +2, `PRAGMA busy_timeout = 5000` on the test's read-only journal observer. No rerun.
- Triggering role, report path, and finding or case IDs: API/E2E engineer, `api-e2e-execution-coverage-report.md` (API-REV-004, Pass 96%); API-05 CONV-03 observer errcode 5
- Relevant solution revision IDs: `SR-013` (context)
- Relevant architecture-review revision IDs: N/A
- Relevant implementation revision IDs: `IR-005`
- Relevant API/E2E revision IDs: `API-REV-004`
- Relevant delivery revision IDs: DR-001 (context)
- Prior authoritative result: Pass (CRR-008)
- Current authoritative result: Pass
- What changed in the review result and why:
  - The cause was found before the fix (`API-05-r4-busy-control.log`): a read-only observer's default `busy_timeout` of 0 makes it fail at once while the live node writes.
  - The wait is bounded and limited to the test's own connection. No assertion, HTTP wait or product file changed.
  - The affected cases passed 6/6 (`API-05-journal-r4.log`).
- Supported product scenario / material-premise basis changes: none.
- New or remaining finding IDs: none from this review. CR-009 (Low) is carried from the source review.
- Material score or classification changes: none
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty:
  - Delivery reruns strict `check:module-cycles` on the integrated commit in a clean checkout. The inherited `.tmp-tests` made setup exit 2 in this worktree (FU-012).
  - AC-002 real Tavily is still open (DEC-009/015/016).
  - Release items carried as in CRR-007.

### CRR-010 — Failure-origin review of API-REV-005 F-7 (delivery DR-003)

- Canonical review report updated: `code-review-report.md` (section "Failure-Origin Review Round 8 (CRR-010)")
- Review entry point and round: API/E2E Failure-Origin Review, round 8
- Review scope: F-7 only. Read the panel controller `agent-chat.ts` (connect, close, settle, send), the SDK connection's refusal close, and the node session's `failBeforeReady`, together with the wire trace `API-07-r5-delay.log` and `API-07-r5-full.log`. Not rerun: the trace and the code settle the cause.
- Triggering role, report path, and finding or case IDs: API/E2E engineer, `api-e2e-execution-coverage-report.md` (API-REV-005, Fail 77%, F-7); UI-789-01 (round 5), UI-789-02; delivery DR-003
- Relevant solution revision IDs: `SR-013` (context; DS-F4, SR-009)
- Relevant architecture-review revision IDs: N/A
- Relevant implementation revision IDs: `IR-001` (panel origin `cf6643c5eb`), `IR-005` (current)
- Relevant API/E2E revision IDs: `API-REV-005`
- Relevant delivery revision IDs: DR-003
- Prior authoritative result: Pass (CRR-008 source, CRR-009 tests)
- Current authoritative result: Fail, `Local Fix` owned by implementation
- What changed in the review result and why: after an accepted custom send, a fast failed turn plus Lead Radar's idle shutdown can end the binding before the panel attaches. The node then refuses the attach (`TARGET_NOT_AVAILABLE` → `ESTABLISHMENT_FAILED`). The panel swallows that rejection, settles only on `BINDING_ENDED`, and so stays Working without reading the stored `TURN_FAILURE`, against DS-F4's catch-up rule.
- Supported product scenario / material-premise basis changes: none. This is a supported explicit edge (a fast provider refusal on a chat send) under AC-005 and AC-014.
- New or remaining finding IDs: CR-010 (High, category 1, open); CR-009 (Low, category 8, open)
- Material score or classification changes: category 1 10 → 7
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty:
  - The fix needs a new SDK patch release (0.4.0 is published and not overwritten), and Lead Radar must depend on it before its v1.2.0 tag.
  - The controller lifecycle has no unit test yet; the required action adds one.
  - Review gap acknowledged: the same "turn ends before its observer attaches" shape as CR-004.

### CRR-011 — Implementation review of IR-006: CR-010 resolved

- Canonical review report updated: `code-review-report.md` (section "Implementation Review Round 9 (CRR-011)")
- Review entry point and round: Implementation Review, round 9
- Review scope: `Targeted Delta Review` of `5520d355c8`: the `onClose` handler in `agent-chat.ts`, the new controller tests with their fake DOM, and the test script. All of it is within CR-010's file and behavior.
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md` (IR-006, IMP-40..IMP-43); CR-010
- Relevant solution revision IDs: `SR-013` (context; DS-F4)
- Relevant architecture-review revision IDs: N/A
- Relevant implementation revision IDs: `IR-006` (`5520d355c8`, docs `f01a14bc09`)
- Relevant API/E2E revision IDs: `API-REV-005`
- Relevant delivery revision IDs: DR-003
- Prior authoritative result: Fail (CRR-010)
- Current authoritative result: Pass, with one Low carried
- What changed in the review result and why: every close of the panel's connection now runs the catch-up read (`settle(true)`), so a refused attach or a dropped transport ends the turn from the stored page. The panel's own disconnect still does not settle, and there is no reconnect, resend or timer. Before the fix, the controller tests failed (IMP-40); with it, they pass (IMP-41).
- Supported product scenario / material-premise basis changes: none
- New or remaining finding IDs: CR-009 (Low, category 8, open). Follow-up added: FU-014 (reconnect policy; Known Risk 8).
- Material score or classification changes: category 1 7 → 10
- Recommended recipient: `/api_e2e_engineer` (informational note to `/implementation_engineer`)
- Remaining risks or uncertainty:
  - Known Risk 6: the race with the native failure recorder. API/E2E checks it.
  - SDK patch release (0.4.1) and Lead Radar's dependency bump before its v1.2.0 tag.
  - Strict module-cycles on the refreshed base (`origin/personal` `5e81330a61`) is delivery's.

### CRR-012 — Proportional test-code review after API-REV-006 Pass

- Canonical review report updated: `api-e2e-test-review-report.md` (section "Round 3 (CRR-012)")
- Review entry point and round: Successful API/E2E test-code review, round 3
- Review scope: Lead Radar `2bab84a`, `tests/e2e/lead-radar.ui.e2e.test.ts` (+81/−14). This adds UI-789-02 and the scoped Stop and running-search targeting for UI-80-01/02 and the run view. AutoByteus `8fb0e34690..bb71c77b68` holds evidence and reports only. No rerun.
- Triggering role, report path, and finding or case IDs: API/E2E engineer, `api-e2e-execution-coverage-report.md` (API-REV-006, Pass 96%); F-7 resolved
- Relevant solution revision IDs: `SR-013` (context; DS-F4)
- Relevant architecture-review revision IDs: N/A
- Relevant implementation revision IDs: `IR-006`
- Relevant API/E2E revision IDs: `API-REV-005`, `API-REV-006`
- Relevant delivery revision IDs: DR-003
- Prior authoritative result: Pass (CRR-011)
- Current authoritative result: Pass
- What changed in the review result and why: UI-789-02 drives the real send and holds the real reply in transit until the failed turn is stored and the binding has ended, so the refused-attach case happens every time. It was red before the fix and is green after (9/9 in the ordered file). The Stop and delete targeting now binds to the active detail and the intended running ID, and no assertion was loosened.
- Supported product scenario / material-premise basis changes: none
- New or remaining finding IDs: none from this review. CR-009 (Low) is carried from the source review.
- Material score or classification changes: none
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty:
  - SDK patch release (0.4.0 stays) and Lead Radar's dependency on it before the v1.2.0 tag.
  - Strict module-cycles after delivery's base refresh.
  - Known Risk 6 was not observed in two five-turn runs. Known Risk 8 is FU-014. FU-007 and DEC-018 are unchanged.
