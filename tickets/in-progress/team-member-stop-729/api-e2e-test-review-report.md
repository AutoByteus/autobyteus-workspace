# API/E2E Test Review Report — autobyteus-729

## Review Meta

- Review Round: 1 (round 8 of all reviews)
- Trigger: `/api_e2e_engineer`, API-REV-003 Pass, 95.0%
- Requirements Doc Reviewed As Context: [requirements-doc.md](requirements-doc.md), [agent-tools-proposal.md](agent-tools-proposal.md)
- Investigation Notes Reviewed As Context: [investigation-notes.md](investigation-notes.md)
- Solution Revision Record Reviewed As Context: [solution-revision-record.md](solution-revision-record.md) (SR-020)
- Design Spec Reviewed As Context: [design-spec.md](design-spec.md)
- Supplemental Task Artifacts Reviewed As Context: [follow-ups.md](follow-ups.md)
- Architecture Review Revision Record Reviewed As Context: [architecture-review-revision-record.md](architecture-review-revision-record.md) (ARCH-REV-005)
- Implementation Revision Record Reviewed As Context: [implementation-revision-record.md](implementation-revision-record.md) (IR-005); Test Impact Plan in [implementation-handoff.md](implementation-handoff.md)
- Original Code Review Report: [code-review-report.md](code-review-report.md) (CRR-007, Pass)
- Code Review Revision Record: [code-review-revision-record.md](code-review-revision-record.md)
- Current Code Review Revision ID: `CRR-008`
- Coverage Investigation: [api-e2e-coverage-investigation.md](api-e2e-coverage-investigation.md)
- Execution Coverage Report: [api-e2e-execution-coverage-report.md](api-e2e-execution-coverage-report.md)
- API/E2E Revision Record Reviewed As Context: [api-e2e-revision-record.md](api-e2e-revision-record.md) (API-REV-003)
- Delivery Revision Record Reviewed As Context: N/A
- API/E2E Result: Pass
- Final Validation Confidence: 95.0%, as reported
- Prior unresolved test-review findings rechecked: none
- Project testing guideline(s) applied: `TESTING.md`; no conflict
- Supported Product Scenario Basis Confirmed: `Yes`

## Changed Durable Test Scope

Reviewed: every e2e change from `d7f22c4af6` (included) to `b36b758b47`. All nine files are updated; none is added or removed.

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

- No durable test file changed: `No`

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | Pass | Each case names its behavior and its AC |
| Assertions prove approved requirements | Pass | They read the saved tree, the CLI's launch arguments, cancels and prompts, focus and the confirmation's text |
| Fixtures, setup, helpers reuse meaningful repetition | Pass | `stopMember`, `showTeam`, `exerciseBusyTeam`, `holdChoice` |
| Isolation and determinism | Pass | Write gates are released and spies restored in `finally`; waits are bounded and labelled. The gates only delay; the one injected fault (release refused) is stated |
| Large files remain coherent | Pass | — |
| No stale, duplicated, disabled or compatibility-only tests remain | **Fail** | TR-001, TR-002 |
| Coverage agrees with the investigation and the execution evidence | **Fail** | The handoff's Test Impact Plan gives both stale probes to API/E2E as "Needs Update". The investigation does not name the first, and says of the second only that its unsaved edits stay valid. R07 is reported openly as not run |
| Callers and fixtures exercise an independently established scenario | Pass | UC-011 and UC-017, MP-001, MP-003 |
| Each test enters through its scenario's real trigger | Pass | Real tool calls, WebSocket messages, GraphQL and clicks |

The new and changed cases themselves are sound; nothing in them needs rework. The findings are about probes that were left behind.

## Findings

| Finding ID | Test Path / Scenario | Evidence | Required Action | Classification / Owner |
| --- | --- | --- | --- | --- |
| TR-001 | `autobyteus-web/tests/e2e/run-settings/existing-run-model-config-probe.mjs`, API-E2E-004-B and -F | Run by me at `a4c9ef4a8b`: 5 of 6 cases fail. **B** waits for "Saved. Changes apply when this run resumes."; the product says "Saved. reviewer uses the new settings from its next message." **F** still asserts the reversed rule: a Team change leaves a member with its own saved setting out, and no confirmation. REQ-009, REQ-011 and AC-017 say the opposite. **F** also expects a Team's runtime to be locked; at the base it was, now it can be changed. **A** and **E** expect a locked runtime for a stopped agent, which the base already did not show; **D** fails because A's save never happened | Update B and F to the approved rule: the confirmation names the reviewer, and the save reaches it. Correct the older locked-runtime steps of A and E in the same file, labelled as a baseline fix (`TESTING.md`, Rule 9). Run the probe. If a page error remains, find its cause: my run also logged connections refused by the browser to the fixture's port 9 and an Apollo error | `Local Fix`, `/api_e2e_engineer` |
| TR-002 | `autobyteus-web/tests/e2e/settings/switch-settings-cases.mjs:197`, kinds `crew` and `draft` | Read, not run. The check wants "Stop this copy" for every running copy. For a member of a Team copy the product now says "Stop <name> to change its settings." (`RunSubjectCard.vue:33`, `delegatedLaunchRows.ts:137-148`). The kind `copy` keeps the old sentence | Expect the sentence that fits: the new one with the member's name for `crew` and `draft`, the old one for `copy`. Run those three kinds | `Local Fix`, `/api_e2e_engineer` |
| TR-003 (Low) | How the new cases are started and described | `package.json:136` (`test:e2e:agent-settings-focused`), which the case file's header gives as "Run alone", lists AFS-001 to AFS-003 only, so it skips AFS-729 without a word. The headers of the AFS and MSP files and the probe's list do not describe AFS-729 and MSP-729-1, and the DCM header has no line for DCM-733 to DCM-736. RSM-05's header (`runtime-switch-members-probe.mjs:18-19`) still says that a Team's runtime is locked in the app | Add AFS-729 to the script, one line for each new case, and correct RSM-05's sentence | `Local Fix`, `/api_e2e_engineer` |

Not findings, checked: "Stop this copy" in AFS-001, AFS-002 and DCP-001 is about a single agent copy and still right. MSP-61 to MSP-65, SSR-001, SSR-003, SSR-004, R08 and the other RSM cases do not depend on the changed rules.

## Checks Run By This Review

| Check | Commit | Result |
| --- | --- | --- |
| The whole `delegated-copy-model-change.e2e.test.ts`. The evidence had only filtered runs of DCM-729 to DCM-736, though older cases changed too | `a4c9ef4a8b` | 20 passed, 0 skipped |
| `existing-run-model-config-probe.mjs`, once, 40 s limit | `a4c9ef4a8b` | Fail, see TR-001; its temporary page was removed |

Nothing else was run again.

## Follow-ups

- Follow-ups this review added: None. Every finding is about a test of this ticket's behavior in a file its test plan already names.

## Latest Authoritative Result

- Result: **Fail**, a small test-only correction
- Changed durable test paths reviewed: the nine above
- Unresolved finding IDs: TR-001, TR-002, TR-003 (Low)
- Recommended Recipient: `/api_e2e_engineer`
- Notes: no product defect was found, and the acceptance results of API-REV-003 stand. Only the corrected probes need to run; no live manager chat needs repeating. DEC-022 stays the founder's decision before any merge of the manager branch.
