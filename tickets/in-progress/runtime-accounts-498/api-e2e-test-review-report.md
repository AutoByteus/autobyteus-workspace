# API/E2E Test Review Report — runtime-accounts-498

## Review Meta

- Review Round: 3
- Trigger: `/api_e2e_engineer`, API-REV-005, after CR-018's fix
- Requirements Doc Reviewed As Context: `requirements-doc.md` (UC-003 to UC-007, UC-011; AC-005, 006, 009, 014, 015)
- Investigation Notes Reviewed As Context: N/A for this round
- Solution Revision Record Reviewed As Context: SR-015, SR-016, SR-018
- Design Spec Reviewed As Context: the parts on Switch, hand-over and applications
- Supplemental Task Artifacts Reviewed As Context: `evidence/API-REV-005-repository.txt`, `evidence/DEC-009-real-accounts-with-fix.txt`; earlier rounds: `API-05-switch-suites.txt`, `API-05e-no-outside-call.txt`, `API-06-gates.txt`, `API-12s-linux.txt`
- Architecture Review Revision Record Reviewed As Context: ARCH-REV-013
- Implementation Revision Record Reviewed As Context: IR-011, IR-012
- Original Code Review Report: `code-review-report.md` (CRR-014, Pass)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-015`
- Coverage Investigation: `api-e2e-coverage-investigation.md`
- Execution Coverage Report: `api-e2e-execution-coverage-report.md`
- API/E2E Revision Record Reviewed As Context: API-REV-001 to API-REV-005
- Delivery Revision Record Reviewed As Context: DR-001 (held)
- API/E2E Result: Pass
- Final Validation Confidence: 96.7% (theirs)
- Prior unresolved test-review findings rechecked: none open
- Project testing guideline(s) applied: `TESTING.md`; no conflict
- Supported Product Scenario Basis Confirmed: `Yes`

## Changed Durable Test Scope

Round 3: commit `e6334366a8`, four files, +57/−4, all read. Round 2: `78e7eb898a..0127a5a8f2`, one file. Round 1: `0fc70fe9e1..4e76a2be57`, nine files. The earlier results carry over. API-REV-001 failed before its tests were reviewed, so its changes were read in round 1, in their state then.

Paths are relative to `autobyteus-server-ts/tests/` unless they start with `autobyteus-web`.

| Durable Test Path | Change | Related Use Case / Requirement | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `e2e/runtime/runtime-management/runtime-account-switch-every-runtime.e2e.test.ts` | Added; updated in round 3 | UC-003 to 005, 007; AC-005, 006, 014 | One conversation through Switch, back while working, Remove and Stop | Same steps for each runtime; one Antigravity case with a background command. **Round 3:** a Claude command stopped by a Switch, read from the journal that the hand-over names; the new sentence at every hand-over |
| `e2e/runtime/agent-runs/lost-session-renewal-built-server.e2e.test.ts` | Updated in round 3 | AC-005, SR-018 | The hand-over after a lost session | The new sentence, in two places |
| `e2e/runtime/runtime-switch/runtime-switch-members-built-server.e2e.test.ts` | Updated in round 3 | AC-005, SR-018 | The hand-over after a changed runtime | The new sentence |
| `e2e/runtime/runtime-management/runtime-account-switch-org-units.e2e.test.ts` | Added | AC-005, 006 | An Org's Agent and its Team's Agent | — |
| `e2e/runtime/runtime-management/runtime-account-switch-restart-built-server.e2e.test.ts` | Added | AC-005, 014 | The choice and the conversation's account after a restart | CR-017 fixed in 0127a5a8f2 |
| `e2e/runtime/runtime-management/runtime-account-first-sign-in.e2e.test.ts` | Added | UC-011, AC-015 | First sign-in, ended, somebody else | — |
| `e2e/runtime/runtime-management/application-account-switch.e2e.test.ts` | Updated | AC-005, 006, 009, 014 | An application's Agent and Team | Three more runtimes; the ten Codex cases keep their assertions |
| `e2e/runtime/runtime-management/runtime-account-switch-agents.e2e.test.ts` | Updated | AC-005, 006, 009 | Codex and Claude agents at a Switch | Helpers moved only |
| `e2e/helpers/runtime-accounts-e2e-node.ts` | Updated | — | What a person does on the page and in a chat | — |
| `fixtures/agent-runtimes-fake-cli.mjs` | Updated; again in round 3 | — | The stand-in for the four vendor programs | **Round 3:** `claude-turn=command` answers a stopped command in the real program's words. The other modes answer as before |
| `autobyteus-web/tests/e2e/runtime-management/account-failure-cases.mjs` | Updated | AC-005 to 008 | Limit card, Switch, chat composer in the browser | — |
| API-REV-001: `runtime-accounts-graphql`, `agent-runtimes-graphql`, `agent-runtimes-sign-in-before-check`, `available-agent-runtimes-graphql`, `agent-runtimes-e2e-harness`, `agent-runtime-update-notifications`, `agent-runtimes-settings-probe.mjs` | Updated | AC-001 to 004, 008 to 013, 016 | Unchanged | No assertion was weakened: where an email is now allowed, only Settings and the private file are exempt |

- No durable test file changed: `No`

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | Pass | Each file has one subject, and each name says what the person sees |
| Assertions prove approved requirements instead of incidental implementation details | Pass | One arrival, the account, the hand-over, the same or a new conversation, one line in the chat, nothing private in it. Round 3: what the next conversation reads of the stopped command; without the fix this case fails with "rejected by the user" |
| Fixtures, setup, helpers, and data builders reuse meaningful repetition | Pass | The page's client now serves an in-process and a built server. The short setup in each file has to stay there, because `vi.hoisted` runs per file |
| Test isolation and determinism are appropriate for the exercised boundary | Pass | The restart test's built server now stays on this machine; the other five switch suites were checked with the same recorder |
| Large files remain coherent and navigable | Pass | — |
| No stale, duplicated, disabled-without-reason, or compatibility-only tests remain | Pass | Antigravity is left out on Linux with its reason, ASM-003 |
| Added, updated, and removed coverage agrees with the coverage investigation and execution evidence | Pass | Round 3's four files are the ones its plan names. In LS-02 the new assertion is not reached, because the case fails earlier, as on the base (FU-013); a temporary copy that reads the member's own stream reached it and passed |
| Test callers and fixtures exercise an independently established supported scenario | Pass | AC-005, 006, 014, 015; TESTING.md Rule 10 |
| Each test enters through its scenario's real trigger and follows the real steps | Pass | Page mutations, the sign-in terminal, WebSocket messages, the application's own setup. Round 3: message, running command, Switch, next message |

## Findings

No open findings.

### Prior Finding Verified

| Finding ID | Status | Evidence |
| --- | --- | --- |
| CR-017 | Resolved | The vendor stand-in is loaded into the built server, Prisma's version check is off and the list of extensions points to a closed local port. A recorder that refuses outside connections saw nothing outside after the fix; before it, it saw three vendors, GitHub's list of extensions and Prisma (`API-05e-no-outside-call.txt`). x.ai was not asked, so my finding named one address too many and missed two. `recheck()` now waits, and the test asserts that each newest version is the stand-in's, so it fails if the stand-in is not used for these checks |

## Follow-ups

- Follow-ups this review added: None. FU-009, FU-010, FU-013 and FU-014 are API/E2E's; I agree that all are outside this ticket. FU-013 fails in the same way on the base. For FU-014, the file that starts Antigravity is unchanged by this ticket.

## Latest Authoritative Result

- Result: `Pass`
- Changed durable test paths reviewed: all in the scope table
- Unresolved finding IDs: None
- Recommended Recipient: `/delivery_engineer`
- Notes: product source is still 8ea9e3270e, as reviewed in `CRR-014`. API-13k, which led to CR-018, now passes on the user's real accounts: 6 of 6 journals say `interrupted` and 6 of 6 Claude agents went on. Linux was not run again this round.
