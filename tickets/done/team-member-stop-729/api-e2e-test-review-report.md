# API/E2E Test Review Report — autobyteus-729

## Review Meta

- Review Round: 2 (round 9 of all reviews); the correction `9bbbd0988b..0cd729246c` only
- Trigger: `/api_e2e_engineer`, API-REV-004 Pass, 95.0%, answering CRR-008
- Requirements Doc Reviewed As Context: [requirements-doc.md](requirements-doc.md), [agent-tools-proposal.md](agent-tools-proposal.md)
- Investigation Notes Reviewed As Context: [investigation-notes.md](investigation-notes.md)
- Solution Revision Record Reviewed As Context: [solution-revision-record.md](solution-revision-record.md) (SR-020)
- Design Spec Reviewed As Context: [design-spec.md](design-spec.md)
- Supplemental Task Artifacts Reviewed As Context: [follow-ups.md](follow-ups.md)
- Architecture Review Revision Record Reviewed As Context: [architecture-review-revision-record.md](architecture-review-revision-record.md) (ARCH-REV-005)
- Implementation Revision Record Reviewed As Context: [implementation-revision-record.md](implementation-revision-record.md) (IR-005); Test Impact Plan in [implementation-handoff.md](implementation-handoff.md)
- Original Code Review Report: [code-review-report.md](code-review-report.md) (CRR-007, Pass)
- Code Review Revision Record: [code-review-revision-record.md](code-review-revision-record.md)
- Current Code Review Revision ID: `CRR-009`
- Coverage Investigation: [api-e2e-coverage-investigation.md](api-e2e-coverage-investigation.md)
- Execution Coverage Report: [api-e2e-execution-coverage-report.md](api-e2e-execution-coverage-report.md)
- API/E2E Revision Record Reviewed As Context: [api-e2e-revision-record.md](api-e2e-revision-record.md) (API-REV-003, API-REV-004)
- Delivery Revision Record Reviewed As Context: N/A
- API/E2E Result: Pass
- Final Validation Confidence: 95.0%, as reported
- Prior unresolved test-review findings rechecked: TR-001, TR-002, TR-003, all resolved
- Project testing guideline(s) applied: `TESTING.md`; no conflict
- Supported Product Scenario Basis Confirmed: `Yes`

## Changed Durable Test Scope

Reviewed in round 1: every e2e change from `d7f22c4af6` (included) to `b36b758b47`, nine files. Reviewed in round 2: the correction. No test file is added or removed.

| Durable Test Path | Related Use Case / Requirement | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/projects/projects/delegated-copy-model-change.e2e.test.ts` | UC-011, UC-015…018; AC-015, AC-027…033, AC-035…038 | A delegated copy's model changed by the user or the delegating agent | DCM-729…736 are new; older cases have corrected descriptions |
| `autobyteus-server-ts/tests/e2e/run-history/stopped-run-model-config-graphql.e2e.test.ts` | UC-002, UC-004; AC-008, AC-011 | Exact scopes over GraphQL, disk and restart | A member stopped twice and saved in a live Team |
| `autobyteus-web/tests/e2e/collaboration/delegated-copy-own-file-cases.mjs` | AC-009, AC-017 | Copies restore from their own files | DCR-003 follows the new Team rule |
| `autobyteus-web/tests/e2e/collaboration/delegated-launch-defaults-probe.mjs` | AC-009, AC-017 | Copies in desktop Settings | DCP-002, DCP-005 |
| `autobyteus-web/tests/e2e/fixtures/settings-refresh-desktop.mjs` | Fixture | Connects the isolated desktop to the probe's node | Uses the current Nodes form and a setup code; the code is kept out of error texts |
| `autobyteus-web/tests/e2e/phone/mobile-every-run-settings-cases.mjs` | AC-010, AC-013, AC-018, AC-020, AC-022 | Phone Settings | MSP-67, MSP-70 changed; MSP-729-1 is new |
| `autobyteus-web/tests/e2e/run-settings/run-settings-live-probe.mjs` | AC-018…023 | Settings with logged-in CLIs | R07, changed but not run |
| `autobyteus-web/tests/e2e/settings/agent-settings-focused-cases.mjs` | AC-008, AC-011…014, AC-016, AC-018, AC-019, AC-022, AC-023 | Settings of the focused agent and its Team | AFS-003 extended; AFS-729 is new |
| `autobyteus-web/tests/e2e/settings/settings-saved-model-refresh-cases.mjs` | AC-017 | Saved choices shown again | SSR-002 rewritten for the confirmation |
| `autobyteus-web/tests/e2e/run-settings/existing-run-model-config-probe.mjs` | AC-017, REQ-009, REQ-011 | Settings editor against fixed GraphQL answers | Round 2: B and F follow the new rule; older steps and fixture answers repaired |
| `autobyteus-web/tests/e2e/settings/switch-settings-cases.mjs` | AC-009, DC-12 | Desktop and phone Settings after a runtime switch | Round 2: the right lock sentence per kind; the router's reason read from the record and the notice |
| `autobyteus-web/package.json`, `autobyteus-web/tests/e2e/phone/mobile-shell-probe.mjs`, `autobyteus-web/tests/e2e/runtime-switch/runtime-switch-members-probe.mjs` | — | Script and descriptions | Round 2: AFS-729 in the script, new case lines, RSM-05's sentence. Three of round 1's files got description lines too |

- No durable test file changed: `No`

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | Pass | Each case names its behavior and its AC |
| Assertions prove approved requirements | Pass | They read the saved tree, the CLI's launch arguments, cancels and prompts, focus and the confirmation's text |
| Fixtures, setup, helpers reuse meaningful repetition | Pass | `stopMember`, `showTeam`, `exerciseBusyTeam`, `holdChoice` |
| Isolation and determinism | Pass | Write gates are released and spies restored in `finally`; waits are bounded and labelled. The gates only delay; the one injected fault (release refused) is stated |
| Large files remain coherent | Pass | — |
| No stale, duplicated, disabled or compatibility-only tests remain | Pass (was Fail) | TR-001 and TR-002 resolved |
| Coverage agrees with the investigation and the execution evidence | Pass (was Fail) | TR1b, TR2, TR2b, TR3 and TR3catalog cover the correction. R07 is reported openly as not run |
| Callers and fixtures exercise an independently established scenario | Pass | UC-011 and UC-017, MP-001, MP-003 |
| Each test enters through its scenario's real trigger | Pass | Real tool calls, WebSocket messages, GraphQL and clicks |

## Findings

None open.

| Finding ID | Resolution | Evidence |
| --- | --- | --- |
| TR-001 | Resolved. B expects the reviewer's own "Saved" sentence. F expects the preview on the reviewer, the confirmation that names it, no write before the yes, one save with all four scopes, and the lead's same-edit exception kept. A, D and E follow the runtime choice that the base already offered. The page errors had two causes in the fixture, a missing `modelListReadable` answer and three startup calls that left it; both are answered now, not hidden | `06cf2e1d45`, `cdc9b0912c`, `cc554df6cd`; TR1b: 6 of 6, no page or console error |
| TR-002 | Resolved. `copy` expects the single agent's sentence; `crew` and `draft` expect "Stop <name> to change its settings." | `cdc9b0912c`; TR2: `copy` and `draft` pass; TR2b: `crew` passes |
| TR-003 | Resolved | `0cd729246c`; TR3, TR3catalog |

**A reversed assertion, checked:** `crew` used to require the Model Router's reason on the member's card and now requires that it is not there. This is the approved design, not a weakened test: "Member lines and the member card show no source label" (`ui-ux-spec.md:202`, DC-12). The case now also reads the source and the reason from the saved record, and the reason in the live and the replayed notice.

## Checks Run By This Review

| Check | Commit | Result |
| --- | --- | --- |
| The whole `delegated-copy-model-change.e2e.test.ts`. The evidence had only filtered runs of DCM-729 to DCM-736, though older cases changed too | `a4c9ef4a8b` | 20 passed, 0 skipped |
| `existing-run-model-config-probe.mjs`, once, 40 s limit | `a4c9ef4a8b` | Fail, see TR-001; its temporary page was removed |

Both are of round 1. In round 2 nothing was run again: the correction's own runs cover it, and `delegated-copy-model-change` changed in comments only.

## Follow-ups

- Follow-ups this review added: None

## Latest Authoritative Result

- Result: **Pass**
- Changed durable test paths reviewed: all in the table above
- Unresolved finding IDs: none
- Recommended Recipient: `/delivery_engineer`
- Notes: the software source at `33757900d1` is unchanged since CRR-002. DEC-022 stays the founder's decision before any merge of the manager branch (`ae70cd6`). R07 was changed and not run, because it needs personal logins. The strict module graph check is due at integration.
