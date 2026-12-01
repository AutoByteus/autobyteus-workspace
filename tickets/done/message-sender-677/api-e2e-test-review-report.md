# API/E2E Test Review Report

## Review Meta

- Review Round: 1 (CRR-004)
- Trigger: API/E2E Pass, API-REV-002 (round 2 on IR-002, `c70c65247f`); durable test code from `f05efb973a`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (REQ-001…005, AC-001…005)
- Investigation Notes Reviewed As Context: as in CRR-001
- Solution Revision Record Reviewed As Context: SR-003
- Design Spec Reviewed As Context: `design-spec.md` (S-1…S-7)
- Supplemental Task Artifacts Reviewed As Context: `migration-checklist.md`
- Architecture Review Revision Record Reviewed As Context: ARCH-REV-002
- Implementation Revision Record Reviewed As Context: IR-001, IR-002
- Original Code Review Report: `code-review-report.md` (CRR-001…CRR-003)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-004`
- Coverage Investigation / Execution Coverage Report: `api-e2e-execution-coverage-report.md`
- API/E2E Revision Record Reviewed As Context: `api-e2e-revision-record.md` (API-REV-001, API-REV-002)
- API/E2E Result: Pass, 96% confidence (API-REV-002)
- Prior unresolved test-review findings rechecked: none (first test review)
- Project testing guideline applied: `TESTING.md`. Built-server E2E tests are gated on their build, and a fake model stands in for the provider. No conflicts.
- Supported Product Scenario Basis Confirmed: `Yes`. S-1 to S-3 come from the design. The upgrade's input is written by the released build itself through its real entry points.

## Changed Durable Test Scope

| Durable Test Path | Change | Related Scenario / Requirement | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/agent-collaboration/message-sender-upgrade.e2e.test.ts` | Added (489 lines) | S-3; REQ-004, AC-004 (plus AC-002 and AC-003 read back after the upgrade) | Upgrading data written by the released build, in place: UP-001 (convert, keep every other byte, idempotent) and UP-002 (a failed rewrite, then the retry) | Gated on `MESSAGE_SENDER_UPGRADE_BASE_APP` and this checkout's `dist/app.js` |
| `autobyteus-web/tests/e2e/message-sender-probe.mjs` | Updated (+103/−6) | S-1, S-2; AC-001…AC-003 on desktop and phone | The rendered probe: O-001 (Org task agent), O-002 (Org manager), D-004 (a peer owner's pending message), phone rows for the Org and pending cases, and the Org send's stored check by entry content | `HOLD-TURN` in the fake model and a `raw` send that doesn't wait for the turn |

- No durable test file changed: `No`

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | Pass | The header comment of each file says what is proven. Case IDs (UP-001/002, O-001/002, D-004) map to acceptance criteria, and assertion messages name the property |
| Assertions prove approved requirements instead of incidental implementation details | Pass | `compareUpgraded` checks line by line: every untouched line is byte-identical; every converted line keeps every original field (only an empty `media` or `file_attachments`, or the notice shape's `dedupe_key`, may go, as the conversion defines); packets become notices from `system.task_delegation`; headings gain `peer_owner_node: "alpha"`. Exact counts (5 packets, 2 headings), the ledger status, no leftover backup, the planted unparseable file and Memory Sync import byte-identical, and the read-back through GraphQL. D-004 checks the label, icon, peer node and pending status, both pending and after forwarding |
| Fixtures, setup, helpers, and data builders reuse meaningful repetition | Pass | `Node` (start/stop/gql/open/ledger), `snapshot`, `compareUpgraded`, `delegatedTrace` and `copyRoot` in the E2E. The probe reuses `channel`, `desktopCase`, `waitRows` and `checkRows`; `raw` is the one new send helper |
| Test isolation and determinism are appropriate for the exercised boundary | Pass | Own temporary data roots (real paths), free ports, a scripted fake model, a minimal `env` for the children, and cleanup in `afterAll` (folders made writable first; `KEEP` is opt-in). UP-002 restores the released state from a pristine copy, and its `chmod` is undone in `finally`. One fixed `wait(3_000)` before the graceful SIGTERM stop is acceptable at this boundary. In the probe, D-004 holds the turn for 20 s, and its waits catch the timeout and fall through to asserts with full details |
| Large files remain coherent and navigable | Pass | The 489-line E2E is one behavior (the upgrade), with setup in `beforeAll` and two cases |
| No stale, duplicated, disabled-without-reason, or compatibility-only tests remain | Pass | The probe's earlier Org stored check (a JSON string of the whole conversation, so escaped quotes never matched) is replaced, not kept beside the new one. The phone locator widens from `[data-speaker="user"]` to `[data-speaker]` because an Org task agent's only row is a notice |
| Added, updated, and removed coverage agrees with the coverage investigation and execution evidence | Pass | `API-006-round2/message-sender-upgrade.json`: 5/2/29 identical, no problems, beta `SUCCEEDED_WITH_WARNINGS`, alpha `SUCCEEDED`. UP-002: `FAILED`, target byte-identical, copy kept, 4 others converted, then `SUCCEEDED` with attempts 2, and the third start leaves attempts unchanged. My re-run is below |
| Test callers and fixtures exercise an independently established supported scenario | Pass | The upgrade's input comes from the released build (`/tmp/api677/base`, the base commit) through its own delegation, Org and `/ws/peer-run` paths, not from hand-written traces. Only the unparseable file and the import are planted, and those are the negative controls |
| Each test enters through its scenario's real trigger and follows the real actor's steps | Pass | Node start is the trigger for the migration. Delegations go through `delegate_task` tool calls, the peer owner through alpha's `/ws/peer-run`, and the person's turns through the run's WebSocket. D-004's busy turn is a real person's message held by the model, so the peer message waits as a real pending input |

### My re-run

`message-sender-upgrade.e2e.test.ts` with API/E2E's released base build (`/tmp/api677/base/autobyteus-server-ts/dist/app.js`) and this checkout's build of `ff9d725104`, in `env -i` with a throwaway `HOME`: both cases pass (2/2, 38 s). The receipt matches API/E2E's: 5 packets, 2 headings and 29 identical lines, with no problems; beta `SUCCEEDED_WITH_WARNINGS`, alpha `SUCCEEDED`, no backup left. In UP-002 the attempt fails (`FAILED`, target byte-identical, copy kept, 4 others converted, health 200), the retry succeeds (`SUCCEEDED`, attempts 2), and a third start leaves attempts unchanged. The data roots were removed. Evidence: `evidence/code-review/CRR-004/`.

### Notes (not findings)

- N-1: `compareUpgraded` checks that every original field survives but does not reject an added key. The migration's spec pins the whole converted record with `toEqual` (`message-sender-marks-app-data-migration.test.ts:80-81`), so that is covered.
- N-2: if `MESSAGE_SENDER_UPGRADE_BASE_APP` is set to a path that doesn't resolve, the suite is skipped rather than failed. This matches the sibling built-server E2E's gating; the run command in the header and the receipt make a skip visible.

## Findings

None.

## Follow-ups

- Follow-ups this review added: None

## Latest Authoritative Result

- Result: `Pass`
- Changed durable test paths reviewed: `autobyteus-server-ts/tests/e2e/agent-collaboration/message-sender-upgrade.e2e.test.ts`, `autobyteus-web/tests/e2e/message-sender-probe.mjs`
- Unresolved finding IDs: None
- Recommended Recipient: `/delivery_engineer`
- Notes:
  - FU-001 and FU-002 stand.
  - The held source notes C-2 and C-3 stand.
  - Pre-existing environment failures, unrelated to this change: the base Org-root e2e tests (IMP-07) and the live LM Studio tests (CRR-003).
