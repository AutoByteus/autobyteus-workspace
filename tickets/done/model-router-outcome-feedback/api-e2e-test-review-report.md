# API/E2E Test Review Report — Model Router leftovers (autobyteus-314)

## Review Meta

- Review Round: 1
- Trigger: `/api_e2e_engineer` API-REV-004 PASS, after CRR-007 (IR-004).
- Requirements, design, solution and architecture records reviewed as context: `requirements-doc.md` (AC-008…030, D-25, D-26, D-27), `design-spec.md` (SR-017, Contract F), `solution-revision-record.md`, `architecture-review-revision-record.md`.
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md` (IR-001…IR-004).
- Original Code Review Report: `code-review-report.md` (CRR-007 Pass).
- Code Review Revision Record: `code-review-revision-record.md`.
- Current Code Review Revision ID: `CRR-008`.
- Coverage Investigation: `api-e2e-coverage-investigation.md`.
- Execution Coverage Report: `api-e2e-execution-coverage-report.md` (API-REV-004).
- API/E2E Revision Record Reviewed As Context: `api-e2e-revision-record.md`.
- API/E2E Result: Pass. Final validation confidence 97.6%; broader validation Required, completed.
- Prior unresolved test-review findings rechecked: none; this is the first test review on 314.
- Project testing guidelines applied: `TESTING.md`, including the new web-icons gate row (`a4d8cdb826`). No conflicts with the skill.
  - Catalog check, run by me: "3656 test files in 65 groups, 718 folder lines; OK".
  - The `--settings=all` probe module keeps its single `test-catalog-run` line.
- Supported Product Scenario Basis Confirmed: `Yes`.

## Changed Durable Test Scope

The diff is `d3474a7b99..68e3808e98` (commits `9ed50d9f91`, `2c2608a91a`, `c9fb71d829`, `1c1928b67b`, `f62fbeabab`, `3b759c0392`, `68e3808e98`): 14 files, +1001/−352.

| Durable Test Path | Change | Related UC / AC | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `server tests/e2e/model-routing/blocked-router-live.e2e.test.ts` | Added | UC-001, AC-021 (D-25) | Opt-in live check: classified block → router → card / auto switch, one answered record | Reads limits first. Only classified runtimes count (Codex, Claude, AGY, and ACP: DeepSeek harness, Grok Build). Otherwise `ctx.skip("Not Tested …")`, per D-25 |
| `server tests/e2e/model-routing/stored-router-launch.e2e.test.ts` | Added | UC-007, AC-018 (ASM-001) | Real owner switch of the stored router run, with routing on and off | Process, PID and journal proof |
| `server tests/e2e/model-routing/model-routing-delegation.e2e.test.ts` | Updated | UC-002…005 | Delegation with live blocks; request records instead of decisions | `taskKind` removed |
| `server tests/e2e/remote-collaboration/remote-delegation-two-server.e2e.test.ts` | Updated | UC-003 | The handling node records the request; no downstream synthetic record | — |
| `server tests/e2e/run-events/turn-failure-continue-built-server.e2e.test.ts` | Updated | UC-016 | Continue drops the state | Small |
| `server tests/e2e/run-events/usage-limit-switch-built-server.e2e.test.ts` | Updated | UC-001, 006, 009, 016; AC-014, 017, 024, 026, 028; UL-33, UL-19, UL-21, UL-25/26 | Built-server usage-limit and Contract F scenarios; migration | Retired file oracles replaced by requests, events and reads. Revisions asserted relatively (safe integer, > 2^31, increasing across restarts) |
| `server tests/e2e/run-events/usage-limit-switch-peer-run.e2e.test.ts` | Updated | UC-001 (peer) | A peer-run switch without remembered exhaustion | — |
| `server tests/fixtures/agy-failure-cli.mjs` | Updated | — | The fake AGY router plan no longer emits `taskKind` | — |
| `web tests/e2e/agent-runs/turn-failure-desktop-probe.mjs` | Updated | AC-030 | Adds `--settings=settle`, which loads the listener-hold fixture | — |
| `web tests/e2e/fixtures/hold-usage-limit-listener.mjs` | Added | AC-030 | Fault injection: the listener makes no state | Documented and loaded only by the settle probe's disposable child |
| `web tests/e2e/fixtures/switch-settings-model.mjs` | Updated | UL-33 path | The fake provider can refuse the router (HTTP 400); `taskKind` removed | — |
| `web tests/e2e/llm-providers/model-routing-decisions-probe.mjs` | Updated | UC-004…006, AC-013…016 | Requests list, 45 days of seeded records, filters, cursor, failure line, See, zh-CN | Overview, View-decision and task-kind cases removed. Environment is now an allowlist |
| `web tests/e2e/phone/mobile-delegation-card-cases.mjs` | Updated | UC-011 | `taskKind` removed | One line |
| `web tests/e2e/settings/switch-settings-cases.mjs` | Updated | UC-016, AC-026, 027, 030 | Event without polling, one snapshot per late screen, settling read, router failure | — |

- No durable test file changed: `No`.

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | Pass | Case IDs and names state the AC (for example "UL-33 failed router turn: event, card and newest request agree…", "SW-settle", "MRD-02 Requests, filtering and cursor paging…") |
| Assertions prove approved requirements | Pass | Requirement-level assertions: one `answered` record with the router's choice; `TURN_FAILED` detail on the request, status, event and read; one settling read after `askMsLeft + 3 s` (tolerance 2.5–10 s) with no proposal events and no request started; read counts unchanged while events arrive (no polling); revisions compared, not literal |
| Fixtures and helpers reuse repetition | Pass | `proposalCycle` and `proposalEvents`, `scriptedProposal`, `seedRequests`, the shared bootstrap and `executeGraphql` |
| Isolation and determinism suit the boundary | Pass | Private roots and HOME. The decisions probe now passes an env allowlist (it replaces a denylist), which is safer for secrets. Fake providers and a scripted router. Live cases are opt-in and gated (`RUN_BLOCKED_ROUTER_LIVE`, `LIVE_ROUTER`) and read the test vault only. Timing windows are tolerant |
| Large files coherent | Pass | `usage-limit-switch-built-server` (about 500 changed lines) stays one surface: built-server usage-limit and switch-proposal behavior |
| No stale, duplicate or compatibility tests | Pass | Decision, Overview, task-kind, switch-record, proposal-file and exhaustion oracles are removed. Retired file names appear only in the migration case's seeded input and its "none left" assertion |
| Coverage agrees with investigation and evidence | Pass | Matches the API-REV-004 Cases and A/M list. The F-314-02, 03 and 04 rechecks and AC-030 are in `API-05-settle.log` and `API-03-SR017.log`. AC-021 is Not Tested per D-25 (`API-01-D25.log`) |
| Fixtures exercise established scenarios | Pass | The hold fixture simulates the design's named premise, "a listener that failed before making a state" (`design-spec.md:308`). The router HTTP 400 is UC-001's router-failure row. Neither establishes a scenario on its own |
| Real triggers and steps | Pass | Entry is through GraphQL, WS commands, real built servers, the browser and the phone layout. The UL-19 test double now answers the latest of two router inputs that the runtime combined after a refusal. The earlier request had already failed, so the real model's expected behavior matches and no product defect is masked |

## Findings

None.

Observations (not findings):
- `blocked-router-live` hard-codes the list of classified runtimes. If FU-004 adds native classification, update the list.
- The listener-hold fixture patches `UsageLimitListener.prototype.handle` in the built `dist`. If the listener's entry method is renamed, the fixture will silently stop holding. The probe's stderr marker "AC-030 held listener for …" would then be missing, which makes the break detectable.

## Follow-ups

- Follow-ups this review added: None. FU-004 and FU-005 are unchanged.

## Latest Authoritative Result

- Result: `Pass`
- Changed durable test paths reviewed: 14 (above).
- Unresolved finding IDs: none.
- Recommended Recipient: `delivery_engineer`.
- Notes:
  - No merge or release has happened. D-26 packaging has passed.
  - Delivery runs the post-integration `pnpm check:module-cycles` (without `--ticket`) on the integrated commit, per TESTING.md.
