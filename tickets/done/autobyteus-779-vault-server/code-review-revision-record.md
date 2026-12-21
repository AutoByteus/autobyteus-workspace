# Code Review Revision Record

The latest `code-review-report.md` or `api-e2e-test-review-report.md` is authoritative for its current result.

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation Review, round 1 (IR-001, source through `3419d9633f`, handoff `7b0dd0a604`) | N/A | Fail, 9.5 overall | CR-001 to CR-004 new |
| CRR-002 | `code-review-report.md` | Implementation Review, round 2 (IR-002, `f362e96c8e..306d6d04e7`, evidence `437ec70912`) | Fail, 9.5 | Pass, 9.95 | CR-001, CR-002, CR-003 resolved; CR-004 open Low (passed with) |
| CRR-003 | `code-review-report.md` | API/E2E Failure-Origin Review, round 3 (API-REV-001, API-F01; `893692109b`, `34402f79a1`) | Pass (CRR-002) | Design Impact | CR-005 new; CR-004 still open Low |
| CRR-004 | `code-review-report.md` | Implementation Review, round 4 (IR-003 + IR-004, `a9d72ae6f6..c664113f97`, evidence `2c7eed4922`) | Design Impact (CRR-003) | Pass, 10 | CR-004, CR-005 resolved |
| CRR-005 | `code-review-report.md` | API/E2E Failure-Origin Review, round 5 (API-REV-002, API-F02; evidence `492b7a0797`) | Pass (CRR-004) | Requirement Gap (prerequisite) | CR-006 new |
| CRR-006 | `code-review-report.md` | Implementation Review, round 6 (IR-005 merge intersection; `08450c177b`, `58b7928b5c`, evidence `bfd99794a4`) | Requirement Gap (CRR-005) | Pass, 10 | CR-006 satisfied in source (882), live rerun pending |
| CRR-007 | `code-review-report.md` | API/E2E Failure-Origin Review, round 7 (API-REV-003, API-F03; `dd3105ac9e`, `c3927930b0`) | Pass (CRR-006) | Design Impact | CR-007 new; CR-006 resolved by API-08h-r3 per API/E2E |
| CRR-008 | `code-review-report.md` | Implementation Review, round 8 (IR-006, `d6089a39b2..31c37f4ffa`, evidence `2fff2fe560`) | Design Impact (CRR-007) | Pass, 10 | CR-007 resolved in source |
| CRR-009 | `api-e2e-test-review-report.md` | API/E2E Test-Code Review, round 1 (API-REV-005; eight test commits `893692109b..988b5fd221`) | Pass (CRR-008) | Fail (test code) | TR-001 to TR-004 new |
| CRR-010 | `api-e2e-test-review-report.md` | API/E2E Test-Code Review, round 2 (API-REV-006; fix `4f47aebf99`, evidence `3f639f071c`) | Fail (CRR-009) | Pass | TR-001 to TR-004 resolved |
| CRR-011 | `code-review-report.md` | Implementation Review, round 9 (IR-007, DR-001 merge; `08ec816f3a`, `5a3af08238`, `b711fb347e`, handoff `81c9b3ef8f`) | Pass (CRR-008 source, CRR-010 tests) | Pass, 10 | none |
| CRR-012 | `api-e2e-test-review-report.md` | API/E2E Test-Code Review, round 3 (API-REV-007 after the DR-001 merge; `4d8b4d0b97`) | Pass (CRR-010) | Not Applicable; the Pass of CRR-010 holds | none |

## Revision Entries

### CRR-001 — Key Vault IR-001 first source review

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 1
- Review scope: `Full Review` (both steps: Keys `deafd36340`; Sharing `da871dfc91` to `3419d9633f`)
- Triggering role, report path, and finding or case IDs: Implementation Engineer, `implementation-handoff.md`, IMP-01 to IMP-14
- Relevant solution revision IDs: SR-029
- Relevant architecture-review revision IDs: ARCH-REV-003
- Relevant implementation revision IDs: IR-001
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: N/A
- Current authoritative result: Fail; overall 9.5; category 1 = 7, category 10 = 9.5, category 11 = 8
- What changed in the review result and why: first result. Architecture of both steps holds; one High protection gap (CR-001, case-sensitive C8 deny check), stale unchanged tests of picked groups (CR-002), test plan misses five groups (CR-003), one error text names a removed setting (CR-004).
- Supported product scenario / material-premise basis changes: None; both gates Pass.

#### Prior Finding Resolution

None

- New or remaining finding IDs: CR-001 (High), CR-002 (Medium), CR-003 (Low), CR-004 (Low)
- Material score or classification changes: N/A (baseline); all four `Local Fix`, implementation
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: C-07 note for the Solution Designer (key-problem text in the application stream); picked groups' integration layer not run by the reviewer; E2E/harness migration (IMP-12, IMP-13) and packaged marker (IMP-14) stay with API/E2E; real-key live checks open until provisioning (DEC-042).

### CRR-002 — Key Vault IR-002 targeted re-review

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 2
- Review scope: `Targeted Delta Review` (production changes only in the CR-001 and CR-004 files; tests and catalog for CR-002/CR-003; one baseline test title)
- Triggering role, report path, and finding or case IDs: Implementation Engineer, `implementation-handoff.md` (IR-002), IMP-15 to IMP-20, CR-001 to CR-004
- Relevant solution revision IDs: SR-029, SR-030, SR-031
- Relevant architecture-review revision IDs: ARCH-REV-003
- Relevant implementation revision IDs: IR-002
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail, 9.5 (CRR-001)
- Current authoritative result: Pass, 9.95; category 10 = 9.5 (CR-004)
- What changed in the review result and why: the C8 comparison now uses on-disk case and folds case on macOS/Windows; stale tests updated and the picked groups' unit/integration layers run; plan and catalog corrected. The Vertex text no longer names the removed setting but now reads "like like".
- Supported product scenario / material-premise basis changes: None.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001 | Open, High | Resolved | IR-002, `80655e0a32` | `workspace-path-utils.ts:27,30`; case-variant test red then green (IMP-15); reviewer run 17 passed |
| CR-002 | Open, Medium | Resolved | IR-002, `5798316a1d`, `306d6d04e7` | IMP-16 (8 cases pass), IMP-17/18 (selected unit and integration layers) |
| CR-003 | Open, Low | Resolved | IR-002, `5798316a1d` | handoff Test Impact Plan, IMP-19 (126 paths mapped), catalog check IMP-20 |
| CR-004 | Open, Low | Open, Low (passed with) | IR-002, `80655e0a32` | setting name removed; doubled "like" at `vertex-ai-search-strategy.ts:20` |

- New or remaining finding IDs: CR-004 (Low)
- Material score or classification changes: category 1 7 → 10, category 11 8 → 10; overall 9.5 → 9.95
- Recommended recipient: `/api_e2e_engineer`, then `/implementation_engineer` (informational)
- Remaining risks or uncertainty: C-07 note for the Solution Designer; E2E/harness migration and packaged marker with API/E2E; native case comparison exercised on macOS only; live checks open until provisioning (DEC-042).

### CRR-003 — API-F01 failure origin: key problem `message`

- Canonical review report updated: `code-review-report.md` (section at the top)
- Review entry point and round: API/E2E Failure-Origin Review, round 3
- Review scope: `N/A` (failure-origin)
- Triggering role, report path, and finding or case IDs: API/E2E Engineer, `api-e2e-execution-coverage-report.md`, API-F01 (API-04g, API-04h)
- Relevant solution revision IDs: SR-029, SR-030, SR-031
- Relevant architecture-review revision IDs: ARCH-REV-003
- Relevant implementation revision IDs: IR-002
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass, 9.95 (CRR-002)
- Current authoritative result: Design Impact (CR-005)
- What changed in the review result and why: for `KEY_REJECTED_BY_PROVIDER`, `AgentTurnFailures` keeps the provider's raw `message` (`agent-turn-failures.ts:110`), unlike the missing-key path. The direct fix would carry label and vault address into the application stream, which `design-spec.md:418` forbids; the missing-key path already does (C-07). The design must decide.
- Supported product scenario / material-premise basis changes: none; scenario valid (C11, 401 rule).

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-004 | Open, Low (passed with) | Open, Low | IR-002 | unchanged at `306d6d04e7` |

- New or remaining finding IDs: CR-005 (Design Impact), CR-004 (Low)
- Material score or classification changes: none to the round 2 scorecard (failure-origin round); round 1 review gap recorded (refusal-path `message` not traced against C11)
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: none beyond the decision; the failing test API-04h is the reproduction for the later fix.

### CRR-004 — IR-003/IR-004: key problem texts for owners and applications

- Canonical review report updated: `code-review-report.md` (section at the top)
- Review entry point and round: Implementation Review, round 4
- Review scope: `Full Re-Audit` of the delta (many owners beyond the prior findings; shared data shapes gain `keyProblem`)
- Triggering role, report path, and finding or case IDs: Implementation Engineer, `implementation-handoff.md` (IR-003, IR-004), IMP-24 to IMP-28; CR-004, CR-005
- Relevant solution revision IDs: SR-032, SR-033, SR-034, SR-035
- Relevant architecture-review revision IDs: ARCH-REV-004 to ARCH-REV-007
- Relevant implementation revision IDs: IR-003, IR-004
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Design Impact (CRR-003)
- Current authoritative result: Pass, 10/10
- What changed in the review result and why: owner `message` is `keyProblemText` on every failed turn and `ERROR` with a key problem; applications get `keyProblemTextForApplication` at every sink the design lists, through one boundary file; errors and refusals carry `keyProblem` (cause chain). Vertex text fixed.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-004 | Open, Low | Resolved | IR-003, `cd0eeb16f5` | text and test read; 22 passed |
| CR-005 | Design Impact | Resolved in source | SR-032–035, IR-003/IR-004 | code read per sink; 302 server cases passed; API-04h rerun pending with API/E2E |

- New or remaining finding IDs: none
- Material score or classification changes: category 10 9.5 → 10; overall 10
- Recommended recipient: `/api_e2e_engineer`, then `/implementation_engineer` (informational)
- Remaining risks or uncertainty: a stale `RunKeys` problem relabels an unrelated `ERROR` until the next good key request (per SR-034); API-04h rerun; live step 2 (DEC-042).

### CRR-005 — API-F02 failure origin: Grok 2.0 MCP readiness

- Canonical review report updated: `code-review-report.md` (section at the top); probe `evidence/code-review/CRR-005-grok-mcp-probe.{mjs,log}`
- Review entry point and round: API/E2E Failure-Origin Review, round 5
- Review scope: `N/A` (failure-origin)
- Triggering role, report path, and finding or case IDs: API/E2E Engineer, `api-e2e-execution-coverage-report.md`, API-F02 (API-08h to API-08h4)
- Relevant solution revision IDs: SR-035 (latest known)
- Relevant architecture-review revision IDs: ARCH-REV-007
- Relevant implementation revision IDs: IR-004
- Relevant API/E2E revision IDs: API-REV-002
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass, 10 (CRR-004)
- Current authoritative result: Requirement Gap (prerequisite), CR-006
- What changed in the review result and why: Grok 2.0.25 sends no `_x.ai/mcp/server_status` and an empty `_x.ai/mcp_initialized` for working and failed MCP servers alike (reproduced without AutoByteus); the unchanged Grok adapter requires the per-server status, so no Grok run starts. Outside Key Vault, blocks AC-015.
- Supported product scenario / material-premise basis changes: premise "Grok reports per-server MCP readiness through `_x.ai/mcp/server_status`" no longer holds for Grok 2.0.x.

#### Prior Finding Resolution

None (no open findings after CRR-004).

- New or remaining finding IDs: CR-006 (prerequisite)
- Material score or classification changes: none (failure-origin round)
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: whether Grok 2.0 offers another per-server signal is not known; the probe saw none in 25 s without a prompt.

### CRR-006 — IR-005 merge intersection (PRE-001 by autobyteus-882)

- Canonical review report updated: `code-review-report.md` (section at the top)
- Review entry point and round: Implementation Review, round 6
- Review scope: `Targeted Delta Review` of the 17 files changed on both sides of merge `08450c177b`, and `58b7928b5c`
- Triggering role, report path, and finding or case IDs: Implementation Engineer, `implementation-handoff.md` (IR-005), IMP-29 to IMP-33; CR-006
- Relevant solution revision IDs: SR-035 (PRE-001 records)
- Relevant architecture-review revision IDs: ARCH-REV-007
- Relevant implementation revision IDs: IR-005
- Relevant API/E2E revision IDs: API-REV-002
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Requirement Gap, prerequisite (CRR-005)
- Current authoritative result: Pass, 10/10
- What changed in the review result and why: the merge keeps 882's tool-list readiness and session-side model selection with this ticket's per-run relay routing; usage limits stay off for an API-key choice; 143's narrowed exports reconciled (`PassHolder`).
- Supported product scenario / material-premise basis changes: readiness premise now 882's tool-list read

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-006 | Open, prerequisite | Satisfied in source; live evidence pending | PRE-001, autobyteus-882 `7d95038b99`, IR-005 | merged launcher read; 286 intersection cases passed; API-08h rerun with API/E2E |

- New or remaining finding IDs: none in source
- Material score or classification changes: none
- Recommended recipient: `/api_e2e_engineer`, then `/implementation_engineer` (informational)
- Remaining risks or uncertainty: incoming `grok-build-real-versions.e2e.test.ts` (+1 type gate) has an inert disposable-vault guard and removed mutation; API/E2E owns it. Live Grok 2.x through the relay not yet proven.

### CRR-007 — API-F03 failure origin: a saved MCP secret and running owners

- Canonical review report updated: `code-review-report.md` (section at the top)
- Review entry point and round: API/E2E Failure-Origin Review, round 7
- Review scope: `N/A` (failure-origin)
- Triggering role, report path, and finding or case IDs: API/E2E Engineer, `api-e2e-execution-coverage-report.md`, API-F03 (API-03f, API-03g)
- Relevant solution revision IDs: SR-035
- Relevant architecture-review revision IDs: ARCH-REV-007
- Relevant implementation revision IDs: IR-005
- Relevant API/E2E revision IDs: API-REV-003
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass, 10 (CRR-006)
- Current authoritative result: Design Impact, CR-007
- What changed in the review result and why: the save writes vault, file and config cache but closes no running instance; the gateway's single scope (`mcp-gateway/default`) keeps its instance until the node stops, so "next use" never sees the new value. C12 left this timing unvalidated; the lifetime rule is a design decision.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-006 | Satisfied in source, live pending | Resolved | API-REV-003 | API-08h-r3 (Grok 2.0.25 real), API-08k, as reported by API/E2E |

- New or remaining finding IDs: CR-007 (Design Impact)
- Material score or classification changes: none (failure-origin round); partial round 1 review gap recorded
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: the same question for a running application worker after an application secret save is open and untested.

### CRR-008 — IR-006: a saved MCP server reaches the gateway

- Canonical review report updated: `code-review-report.md` (section at the top)
- Review entry point and round: Implementation Review, round 8
- Review scope: `Targeted Delta Review` (only CR-007's area: MCP save and instance lifetime)
- Triggering role, report path, and finding or case IDs: Implementation Engineer, `implementation-handoff.md` (IR-006), IMP-34 to IMP-38; CR-007
- Relevant solution revision IDs: SR-036
- Relevant architecture-review revision IDs: ARCH-REV-008
- Relevant implementation revision IDs: IR-006
- Relevant API/E2E revision IDs: API-REV-003
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Design Impact (CRR-007)
- Current authoritative result: Pass, 10/10
- What changed in the review result and why: every committed save closes the gateway's instance of that server (detach, then close); the next gateway call starts it with the new value; a late session after close is discarded; native runs keep theirs.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-007 | Design Impact | Resolved in source | SR-036, ARCH-REV-008, IR-006 | code read; 103 TS and 100 + 21 server cases passed; API-03f rerun pending |

- New or remaining finding IDs: none
- Material score or classification changes: none
- Recommended recipient: `/api_e2e_engineer`, then `/implementation_engineer` (informational)
- Remaining risks or uncertainty: E2E import (+1 type gate) owned by API/E2E; API-03f live rerun.

### CRR-009 — Durable tests of API-REV-005

- Canonical review report updated: `api-e2e-test-review-report.md` (new)
- Review entry point and round: API/E2E Test-Code Review, round 1
- Review scope: `N/A` (test-code review)
- Triggering role, report path, and finding or case IDs: API/E2E Engineer, `api-e2e-execution-coverage-report.md`, API-REV-005
- Relevant solution revision IDs: SR-036
- Relevant architecture-review revision IDs: ARCH-REV-008
- Relevant implementation revision IDs: IR-006
- Relevant API/E2E revision IDs: API-REV-005
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass, 10 (CRR-008, source); no earlier test review for part 2
- Current authoritative result: Fail, test code only
- What changed in the review result and why: the executed tests are sound. Several gated live suites were left on the old Claude setting or value, or use a private HOME without the vault access file, so they stop before their first check. `TESTING.md` still describes the removed folder vault.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-007 | Resolved in source, live rerun pending | Resolved | API-REV-005 | API-03f-r4 4/4 with the unchanged test |

- New or remaining finding IDs: TR-001, TR-002, TR-003, TR-004 (Local Fix, API/E2E)
- Material score or classification changes: none; the source result of CRR-008 stands
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: the affected live suites were not run; accepted beta risks FU-006, FU-007, FU-008 unchanged.

### CRR-010 — Corrections of TR-001 to TR-004

- Canonical review report updated: `api-e2e-test-review-report.md`
- Review entry point and round: API/E2E Test-Code Review, round 2
- Review scope: `N/A` (test-code review, only the four findings)
- Triggering role, report path, and finding or case IDs: API/E2E Engineer, `api-e2e-execution-coverage-report.md` Round 6, API-REV-006, API-09
- Relevant solution revision IDs: SR-036
- Relevant architecture-review revision IDs: ARCH-REV-008
- Relevant implementation revision IDs: IR-006
- Relevant API/E2E revision IDs: API-REV-006
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail, test code (CRR-009)
- Current authoritative result: Pass
- What changed in the review result and why: the affected live suites use the current setting, get a relay and install the vault access file before reading it; `TESTING.md` describes the sharing node.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| TR-001 | Open | Resolved | API-REV-006 | diff; API-09a |
| TR-002 | Open | Resolved | API-REV-006 | diff; API-09b |
| TR-003 | Open | Resolved | API-REV-006 | diff; API-09c |
| TR-004 | Open | Resolved | API-REV-006 | diff; API-09f |

- New or remaining finding IDs: none
- Material score or classification changes: none; the source result of CRR-008 stands
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty: full live scenarios not run; accepted beta risks FU-006, FU-007, FU-008; older documents left for delivery's documentation sync.

### CRR-011 — IR-007: merge of `personal` for delivery (DR-001)

- Canonical review report updated: `code-review-report.md` (section at the top)
- Review entry point and round: Implementation Review, round 9
- Review scope: `Targeted Delta Review` (merge intersection and `5a3af08238`)
- Triggering role, report path, and finding or case IDs: Implementation Engineer, `implementation-handoff.md` (IR-007), IMP-39 to IMP-43; DR-001
- Relevant solution revision IDs: SR-036
- Relevant architecture-review revision IDs: ARCH-REV-008
- Relevant implementation revision IDs: IR-007
- Relevant API/E2E revision IDs: API-REV-006 (before the merge)
- Relevant delivery revision IDs: DR-001
- Prior authoritative result: Pass, 10 (CRR-008, source); Pass (CRR-010, tests)
- Current authoritative result: Pass, 10/10
- What changed in the review result and why: nothing in behavior. Four shared files combine the incoming narrower exports with this ticket's status and run grant; every other file equals its own side.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| None open | N/A | N/A | IR-007 | the merge touches no earlier fix |

- New or remaining finding IDs: none
- Material score or classification changes: none
- Recommended recipient: `/api_e2e_engineer`, then `/implementation_engineer` (informational)
- Remaining risks or uncertainty: API/E2E decides on reusing the synthetic relay evidence; `personal` moved to `61c1561f6d` with a ticket document only.

### CRR-012 — API-REV-007: no test change after the merge

- Canonical review report updated: `api-e2e-test-review-report.md`
- Review entry point and round: API/E2E Test-Code Review, round 3
- Review scope: `N/A` (test-code review)
- Triggering role, report path, and finding or case IDs: API/E2E Engineer, `api-e2e-execution-coverage-report.md` Round 7, API-REV-007, API-01r7
- Relevant solution revision IDs: SR-036
- Relevant architecture-review revision IDs: ARCH-REV-008
- Relevant implementation revision IDs: IR-007
- Relevant API/E2E revision IDs: API-REV-007
- Relevant delivery revision IDs: DR-001
- Prior authoritative result: Pass (CRR-010, tests); Pass, 10 (CRR-011, source)
- Current authoritative result: Not Applicable for this round; CRR-010 and CRR-011 stand
- What changed in the review result and why: nothing; none of the 91 reviewed test paths changed since CRR-010, and the reuse reasons match the merge.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| None open | N/A | N/A | API-REV-007 | `git diff` over the 91 paths: empty |

- New or remaining finding IDs: none
- Material score or classification changes: none
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty: beta-only gaps DEC-043, DEC-044, DEC-045 (FU-006, FU-008, FU-007).
