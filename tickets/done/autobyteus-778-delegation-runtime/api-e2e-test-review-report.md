# API/E2E Test Review Report — autobyteus-778

## Review Meta

- Review Round: 2 (integrated delta, API-REV-005). Round 1 covered API-REV-001..004 cumulatively.
- Trigger: API-REV-005 Pass from `/api_e2e_engineer` after CRR-011 (merge bfaeb3a7cc, product ddab42d541, reports e550747ced)
- Requirements Doc Reviewed As Context: [requirements-doc.md](requirements-doc.md) (SR-007, DEC-011 amended)
- Investigation Notes Reviewed As Context: [investigation-notes.md](investigation-notes.md) (as cited)
- Solution Revision Record Reviewed As Context: [solution-revision-record.md](solution-revision-record.md)
- Design Spec Reviewed As Context: [design-spec.md](design-spec.md) (UC-001..013, DS-001..007)
- Supplemental Task Artifacts Reviewed As Context: `evidence/API-*` logs named in the execution report
- Architecture Review Revision Record Reviewed As Context: ARCH-REV-004
- Implementation Revision Record Reviewed As Context: IR-001..IR-005
- Original Code Review Report: [code-review-report.md](code-review-report.md)
- Code Review Revision Record: [code-review-revision-record.md](code-review-revision-record.md)
- Current Code Review Revision ID: `CRR-012`
- Coverage Investigation: [api-e2e-coverage-investigation.md](api-e2e-coverage-investigation.md)
- Execution Coverage Report: [api-e2e-execution-coverage-report.md](api-e2e-execution-coverage-report.md) (ad10751c49)
- API/E2E Revision Record Reviewed As Context: [api-e2e-revision-record.md](api-e2e-revision-record.md) (API-REV-004)
- Delivery Revision Record Reviewed As Context: N/A
- API/E2E Result: `Pass` — round 2: API-REV-005 on the merged product ddab42d541. Round 1: API-REV-004 on 0c4216d01b. AC-001..009 proven; MSP-28 out of scope as FU-005 per CRR-009.
- Final Validation Confidence: as the execution report records (95 % scoped); not re-scored here
- Prior unresolved test-review findings rechecked: none (first test review)
- Project testing guideline(s) applied: repository `TESTING.md` (clean `env -i` HOME for E2E, scripted CLIs, no real provider keys, typecheck baseline gate, machine-load rule). No conflicts found.
- Supported Product Scenario Basis Confirmed: `Yes`

## Changed Durable Test Scope

Commits reviewed: f5b0a8853d, ac3cf237fb, 4e1ee6f7fc, 98580c7e2e, 1a29d1d81e, f6831b5a41, 7654d94991, cbddc6aef7 (non-`tickets/` diff only). Implementation-owned tests were covered in the source reviews (CRR-001..008).

| Durable Test Path | Change | Related UC / AC | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| server `tests/e2e/projects/delegation-runtime-choice.e2e.test.ts` | Added | UC-004/005/007/008/009/012/013; AC-002..005, AC-008 | Local choices through scoped MCP against a scripted Codex app-server: block refusal with reset, invalid settings refused before any start, high and omitted effort at `turn/start`, Settings tree source, whole and named-exception team choices across stop/restore and delayed first messages, AGY linked-skill delegation (live = stored receipt) | Gated `RUN_AGY_FAILURE_E2E` + `ANTIGRAVITY_CLI_COMMAND`; own temp HOME, `vi.stubEnv`/`unstubAllEnvs`, cleanup in `afterAll` |
| server `tests/e2e/model-routing/model-routing-delegation.e2e.test.ts` | Updated | UC-007, DEC-010; AC-004 | MR-778: discover team members, refuse a wrong member model as a whole call with no run, then start; router requests and decisions unchanged; the late member's first session uses the chosen model | `delegator(definition)` parameter, no other case changed |
| server `tests/e2e/runtime/autobyteus-anthropic-stored-config-edit-launch.e2e.test.ts` | Updated | UC-004/013; AC-002/003, DEC-004 | AC-778 native (non-MCP) delegation overrides the saved default: Codex effort at the first turn; API runtime reports "usage not reported" note | `it.each(["codex","api"])`; envs stubbed and restored |
| server `tests/e2e/projects/task-existing-copy-assignment.e2e.test.ts` | Updated | UC-008/011; AC-005/006, REQ-008 | EXC-778: each refusal leaves project files and run tree unchanged; start once, then an assignment refuses `runtime_model` and succeeds without it with exactly today's result (`toEqual`). Existing EXC exact keys gain `launches` for new starts | — |
| server `tests/e2e/remote-collaboration/remote-delegation-two-server.e2e.test.ts` | Updated | UC-010; AC-007 | RC-09: `runtime_model` with `node` refused before any file transfer; RC-26 peer launches with sources; RC-21 exact keys include `launches`; RC-03 stale peers.json keys gain `provider` (baseline fix) | RC-03 fix is a pre-existing staleness, not 778 behavior |
| server `tests/e2e/app-data-migrations/remove-retired-built-in-agents-startup.e2e.test.ts` | Updated | Suite gate (baseline fix) | `CHECKPOINT_DISABLE=1` keeps Prisma's detached checkpoint writer from racing the test HOME removal | Commented; test-environment only |
| server `tests/fixtures/agy-failure-cli.mjs` | Updated | AC-008, UC-013 | Scripted AGY turn for `[proof-778]`: reads the linked skill's policy, then calls the two read tools and `delegate_task` through the real Agent Tools MCP | Policy comes from the real skill capsule, not hard-coded |
| server `tests/fixtures/codex-usage-limit-app-server.mjs` | Updated | AC-003, DEC-004 | Adds `credits` mode (0 % but paid credits) and logs `effort` per `turn/start` | Header doc updated |
| server `tests/unit/.../collaborator-admission-launch-defaults.test.ts` | Updated | UC-005/007; AC-004 | Four-member matrix (named, whole, agent default, team default) with routing on/off; a blocked configured default is overridden; `openDelegation` never called | — |
| server `tests/unit/standalone-application-host/standalone-application-host-delegation.test.ts` | Updated | UC-009 (baseline fix) | Typed placement fixture (removes `as never`) and parses input with the real parser; the launch receipt is asserted | Removed `peerRunLinked` stub; typecheck baseline shrank accordingly |
| web `components/conversation/__tests__/ToolCallIndicator.spec.ts` | Updated | UC-009; AC-008, REQ-009 | AGY wrapper renders three launch rows; old wrapped call without `launches` renders none | Exposed API-F01 (CR-005) |
| web `tests/e2e/mobile-delegated-launches-cases.mjs` | Added | UC-009/013; AC-008 | MSP-778-1: a skill picks one member's launch from a phone composer request; rows, sources, fit to width, stored order of tool calls, fold, fresh-document reopen, chevron path change and restore | — |
| web `tests/e2e/mobile-shell-probe.mjs` | Updated | AC-008 | Registers MSP-778-1 in the shared phone probe | 3 lines |
| web `tests/e2e/mobile-turn-failure-cases.mjs` | Updated | Suite gate (baseline fix, MSP-83-5) | Holds only this run's `CONTINUE_TURN` frames in each phone until both clicks have sent, asserts one plain and one switching command for the same turn, then releases them unchanged in the case's order | `finally` restores `WebSocket.prototype.send` |

- No durable test file changed: `No`

## Round 2 — integrated delta (API-REV-005)

- No API/E2E test edits this round: `git diff --stat 37dc681805 HEAD -- . ':!tickets'` is empty.
- Of the 14 paths, only `autobyteus-web/tests/e2e/mobile-shell-probe.mjs` and `mobile-turn-failure-cases.mjs` differ since 2bfccf8753, and only through the merge:
  - **Probe:** versus origin/personal, the merged probe differs only by this ticket's 3-line MSP-778-1 registration, placed beside the incoming Configure cases.
  - **MSP-83-5:** the conflict resolution was reviewed in CRR-011 (upstream's per-phone gate plus run/turn scope and a Continue/Switch check before either release).
- Execution confirms the resolved gate on real phones (API-08-r5): MSP-83-5 passes in both orders, with one `accepted` and one `already_continued` each time and exactly one continuation. MSP-778-1, MSP-781-6 and MSP-789-1/2 pass as well.
- Result: `Pass`, with no new finding.

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | Pass | Case IDs (MR-778, EXC-778, AC-778, MSP-778-1, RC-09/26) and `it` names state the requirement; `it.each` variants name what differs. |
| Assertions prove approved requirements instead of incidental implementation details | Pass | Assertions sit at the product boundary: tool results, refusal fields (`settings.<field>`, `members[x].model`, "Omit node"), Settings tree source, the `turn/start` model and effort, router requests and decisions unchanged, unchanged files and runs after refusals, an exact existing-run result (`toEqual`). Exact-key updates add only `launches` on new starts. |
| Fixtures, setup, helpers, and data builders reuse meaningful repetition | Pass | Reuses `startCollaborationHarness`, `callTool`, `readRunTree`/`delegatedRunsOf`, `until`, `storedWindowEntries`, the shared phone probe and the existing scripted Codex and AGY fixtures (extended, not copied). |
| Test isolation and determinism are appropriate for the exercised boundary | Pass | Temp HOME per suite, stubbed env restored, runs terminated in `finally`, the reset time is derived from the clock and rounded, `until` waits for conditions instead of sleeping. MSP-83-5 now orders real frames deterministically instead of racing two clicks on loopback. |
| Large files remain coherent and navigable | Pass | New cases are appended as their own `it` blocks or case modules (`mobile-delegated-launches-cases.mjs`) beside the surfaces they cover. |
| No stale, duplicated, disabled-without-reason, or compatibility-only tests remain | Pass | Stale pins fixed (RC-03 `provider`, RC-21 and EXC exact keys); nothing disabled; gates are the suites' existing ones. |
| Coverage agrees with the coverage investigation and execution evidence | Pass | Each AC row of the execution report maps to these cases; red-first evidence for API-F01 (API-08W) and the reruns (API-08W-r2, 04R-r3, 08-r4, 08D-r4) match. |
| Test callers and fixtures exercise an independently established supported scenario | Pass | Every case traces to REQ/AC or to an existing suite gate. The AGY and Codex fixtures script external CLIs, as TESTING.md asks; the delegation itself runs through real HTTP/WS/GraphQL/MCP. |
| Each test enters through its scenario's real trigger and follows the real actor's steps | Pass | Delegations enter through a user message to an agent (linked skill → read tools → `delegate_task`) or a scripted tool call on the real tool path. MSP-778-1 uses the phone composer and a fresh document for the reopen. MSP-83-5 still clicks the real buttons; the held frames are delivered unmodified. |

## Findings

None.

Observations, not findings:
- The AC-004 matrix computes the expected source inline (`launchSource ?? defaultLaunchSource`) rather than through `effectiveMemberLaunchSource`. Restating the rule keeps the assertion independent of the helper it checks.
- The MSP-83-5 frame hold patches `WebSocket.prototype.send` in the page and only for this run's `CONTINUE_TURN` frames. It is commented and restored in `finally`. It makes a real near-simultaneous two-phone scenario deterministic rather than inventing one.

## Follow-ups

- Follow-ups this review added: None. FU-005 (MSP-28, recorded by API/E2E, confirmed in CRR-009) stays open as a follow-up.

## Latest Authoritative Result

- Result: `Pass` (round 2, CRR-012; round 1 CRR-010)
- Changed durable test paths reviewed: the 14 paths above (8 commits); round 2 rechecked the two merged phone files
- Unresolved finding IDs: none
- Recommended Recipient: `delivery_engineer`
- Notes: I reran nothing. Round 1 evidence is at 0c4216d01b; round 2 at the merged ddab42d541 (API-REV-005). Large / High unchanged. origin/personal has since advanced to a8269cb0ed (an SDK release touching seven paths, none overlapping), which this tested merge doesn't include. Delivery owns the latest integration, its reached checks, the strict cycle gate and the SR-008 beta.
