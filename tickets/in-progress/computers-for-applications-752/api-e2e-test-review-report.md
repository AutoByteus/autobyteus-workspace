# API/E2E Test Review Report: Computers for applications (autobyteus-752)

## Review Meta

- Review Round: 1
- Trigger: `/api_e2e_engineer`, API-REV-001 Pass (round 1), commit `7a20ad2ff0` on `82e3f147aa`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (AC-001..011, DEC-004/008)
- Investigation Notes Reviewed As Context: from the CRR-001 review (unchanged since)
- Solution Revision Record Reviewed As Context: SR-003 (the working-tree change to `solution-revision-record.md` is not part of this round)
- Design Spec Reviewed As Context: `design-spec.md` (DS-001..009, UC-001..005)
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md` (FU-752-04, FU-752-05)
- Architecture Review Revision Record Reviewed As Context: ARCH-REV-002
- Implementation Revision Record Reviewed As Context: IR-002
- Original Code Review Report: `code-review-report.md` (CRR-002 Pass)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-003`
- Coverage Investigation: `api-e2e-coverage-investigation.md`
- Execution Coverage Report: `api-e2e-execution-coverage-report.md`
- API/E2E Revision Record Reviewed As Context: API-REV-001
- Delivery Revision Record Reviewed As Context (delivery re-entry only): N/A
- API/E2E Result: Pass
- Final Validation Confidence: 96%
- Prior unresolved test-review findings rechecked: none (first test review)
- Project testing guideline(s) applied: `TESTING.md` § Computers (test-owned host, exact-name container removal, no containers left), § Data (own runtime root). Discrepancy: see TR-001.
- Supported Product Scenario Basis Confirmed: `Yes`. SCN-001..007 and AC-001..010 from the approved requirements. The idle case's shortened limit is approved in AC-006 ("idle with a shortened limit").

## Changed Durable Test Scope

`git diff --stat 82e3f147aa 7a20ad2ff0 -- . ':!tickets'` shows exactly these five files. The probes `tickets/.../probes/api-l11..l13` are temporary evidence and were not reviewed.

| Durable Test Path | Change | Related Scenario / Requirement | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/applications/application-computers-live.e2e.test.ts` (679) | Added | AC-001..008, REQ-010, REQ-012, NAS-70/71 (CFA-01..10) | What an application sees of its agents' computers through the built Studio server, with real Docker computers | Gated (`RUN_COMPUTER_LIVE_E2E=1`, darwin). When skipped, it creates no folders (`home = READY ? … : ""`) |
| `tests/fixtures/application-computers/build-package.mjs` (171) + `.d.mts` (8) | Added | The probe application | An importable package: an agent and a one-member team with the computer tools; a backend that lists, removes and records every delivery | One line per delivery, so at-least-once repeats stay visible |
| `tests/fixtures/application-computers/short-idle-hook.mjs` (6) + `short-idle-loader.mjs` (11) | Added | AC-006 (`idle`) | Shortens the built server's `idleMinutes` in the test-owned child process only | Fails loudly if `idleMinutes: 30` is not found |

- No durable test file changed: `No`

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | Pass | Each `it` names its case ID, behavior and expected outcome. The header maps each case to its ACs. |
| Assertions prove approved requirements instead of incidental implementation details | Pass | CFA-01 checks the exact list shape, its match with `context.computers.list()` (AC-004), one READY per computer with binding and producer, and that the other application sees nothing. CFA-02 checks Chromium's tabs, not only the frames: View typing has no effect and Control typing opens the address. It also checks that `lastUsedAt` is unchanged after View and advanced after Control (REQ-012). CFA-04 and CFA-06..08 each assert their removal reason. CFA-06 asserts that the Stop event is held until Enter (`deliveredAt ≥ publishedAt`, 409 `APPLICATION_STOPPED` while stopped) and that a computer stopped while starting produces no event (AC-007). Reading `lastUsedAt` from the test's own runtime root is the only internal read; no route exposes it. |
| Fixtures, setup, helpers, and data builders reuse meaningful repetition | Pass | The suite reuses the shared `test-runtime-bootstrap.mjs` and the existing scripted CLI (`agy-failure-cli.mjs`, `CALL_TOOL:`, `AGY_FAKE_TOOL_LOG`, already in place). The local helpers (`appAgentComputer`, `removalEvent`, `refusalOf`, `distinct`) each serve several cases. The minimal RFB client is local and justified: no shared RFB test client exists. Minor: `buildComputerProbePackage`'s options `applicationId`, `name`, `runtimeKind` and `model` have no caller (the suite and the L11 probe pass only `destination`). They are not blocking; delivery may drop them. |
| Test isolation and determinism are appropriate for the exercised boundary | Pass | The suite owns its runtime root, port, HOME and data. Containers are removed by exact name (`autobyteus-<id>`) from `seen`, which records every computer the suite lists or creates (the user-run, starting, idle and restart computers included). Evidence: `cleanup.json` reports 8 computers seen and none left, and run3 recorded 0 labelled containers afterwards. The cases run in order and share state (X/Y from CFA-01, Z from CFA-05); the suite says so with a labelled `expect`. Timing waits have real reasons: the 61 s wait is the once-a-minute use throttle, and the polls at 50–250 ms sample states. The idle margin holds: Y exists for ~80 s of the 180 s limit before CFA-04 removes it (run3: CFA-01..04 took 82 s). |
| Large files remain coherent and navigable rather than mixing unrelated scenarios | Pass | 679 lines on one surface: application computers through the built server. The helpers come first, then one case per AC group. |
| No stale, duplicated, disabled-without-reason, or compatibility-only tests remain | Pass | The suite has one gate with its stated reason (Docker and macOS). TR-001 covers the inaccurate header citation and the stale loader default. |
| Added, updated, and removed coverage agrees with the coverage investigation and execution evidence | Pass | CFA-01..10 match API-L01..L10. Run3 passed 10/10, and its `CFA-*.json` files match the assertions (for example, CFA-10 shows 403 `NODE_ROUTE_NOT_PERMITTED` and 4403 `PHONE_ACCESS_ROUTE_REFUSED`). The deviations are recorded in the execution report: idle limit 3, not 2; restart by SIGTERM. |
| Test callers and fixtures exercise an independently established supported scenario rather than proving one by themselves | Pass | Every case traces to an approved SCN/AC. The probe backend uses only public backend-SDK surfaces (`agentExecution`, `computers`, `eventHandlers`). |
| Each test enters through its scenario's real trigger and follows the real actor's or event's steps, without a setup real use does not produce | Pass | Every computer comes from a real `create_computer` tool call of the application's agent, its team member or the user's own Studio run. Removal also goes through real triggers: the backend `remove`, the agent's `destroy_computer`, the Stop/Enter routes, a real server restart, the idle sweep and `removeApplicationPackage`. The page routes are driven over the real WebSocket with RFB, as noVNC does it. The only artificial setup is the idle limit, which AC-006 approves. |

Judgements asked by API/E2E:

- **Counting distinct `eventId`s, given FU-752-05.** Correct. The developer docs promise at-least-once delivery and tell the backend to deduplicate by `eventId`, so asserting one distinct event tests the contract. The raw count stays visible: the fixture logs every delivery, and CFA-08 records `removedDeliveries`. The duplicate itself is tracked in FU-752-05.
- **CFA-06 `if (toolEntry) expect(...)`.** Acceptable. The run usually ends before its tool result is logged, which is the documented reason. The behavior AC-007 requires is asserted unconditionally: `starting` at Stop, the container gone, no event and an empty list. The `COMPUTER_REMOVED_WHILE_STARTING` code is pinned in `tests/unit/computers/computer-manager.test.ts`.
- **CFA-10 accepts 403 or 4403.** Both are the gate's phone refusal (`gated-websocket-route.ts`), and the evidence shows 4403. Acceptable.
- **The short-idle module hook.** Acceptable as a test seam. It is test-only, enabled only through `NODE_OPTIONS` of the test-owned child process, and rewrites one constant of the built settings. It throws if the constant changes, so it cannot silently test the 30-minute rule. The product has no idle setting by design (the requirements leave the 739 idle rule unchanged).

## Findings

| Finding ID | Test Path / Scenario | Evidence | Required Action | Classification / Owner |
| --- | --- | --- | --- | --- |
| TR-001 (non-blocking) | Suite header line 31; `short-idle-loader.mjs` line 2 | The header shortens the idle limit "as TESTING.md § Computers allows", but `TESTING.md` § Computers (lines 493–501) says nothing about shortening the idle limit or module hooks. The authority is AC-006 ("idle with a shortened limit"). The loader defaults to `2` while the suite defaults to `3` and always passes the value. The execution report explains why 3 is used: with 2, other cases' computers could be removed mid-case. | Make the header cite AC-006, or let API/E2E (the owner of `TESTING.md`) add the rule to § Computers if the founder agrees. Align the loader default with 3, or remove it. A comment and a constant; nothing to rerun. | Local Fix, `api_e2e_engineer` content. It does not block, so delivery may make the two-line correction during doc sync |

## Follow-ups

- Follow-ups this review added: None. FU-752-04 and FU-752-05 were recorded by API/E2E.

## Latest Authoritative Result

- Result: `Pass`
- Changed durable test paths reviewed: the five above
- Unresolved finding IDs: TR-001 (non-blocking)
- Recommended Recipient: `delivery_engineer`
- Notes:
  - For delivery's doc sync:
    - the skill refusal table lacks `COMPUTER_REMOVED_WHILE_STARTING` (CRR-001 C-06);
    - an optional docs note on reconciling with `list()` after a restart or an interrupted removal (C-03, a residual risk);
    - docs "Versions" refers to an SDK release row after 0.1.2 that does not exist yet (DEC-006);
    - TR-001.
  - API/E2E observations:
    - a command's `ApplicationComputersError` reaches the page as 500;
    - `COMPUTER_REMOVED_WHILE_STARTING` cannot be observed live.
