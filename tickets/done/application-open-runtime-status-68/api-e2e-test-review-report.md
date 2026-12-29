# API/E2E Test Review Report

`T/` = this folder; `S/` = `autobyteus-server-ts/tests/`; `W/` = `autobyteus-web/tests/e2e/`.

## Review Meta

- Review Round: 1
- Trigger: API/E2E round 1 Pass (API-REV-001), tests in commit `d0d6312166`
- Context reviewed: `T/requirements-doc.md` and `T/design-spec.md` (SR-006), `T/investigation-notes.md`, `T/solution-revision-record.md`, ARCH-REV-004, IR-001
- Original Code Review Report: `T/code-review-report.md` (CRR-001, Pass)
- Code Review Revision Record: `T/code-review-revision-record.md`. Current Code Review Revision ID: CRR-002
- Coverage Investigation: `T/api-e2e-coverage-investigation.md`. Execution Coverage Report: `T/api-e2e-execution-coverage-report.md`. API/E2E Revision Record: `T/api-e2e-revision-record.md`
- Delivery Revision Record: N/A
- API/E2E Result: Pass. Final Validation Confidence: 96%
- Prior unresolved test-review findings rechecked: none
- Project testing guideline applied: `TESTING.md`, `TEST-CATALOG.md`. Conflicts: none. One rule not fully met by the execution report, outside the test code: see Follow-ups
- Supported Product Scenario Basis Confirmed: Yes

## Changed Durable Test Scope

| Durable Test Path | Change | Use Case / Criteria | Responsibility |
| --- | --- | --- | --- |
| `S/e2e/applications/app-config/application-setup-asks-no-runtime-built-server.e2e.test.ts` | Added | UC-001, 006, 007; AC-005 | counts runtime programs and model lists over setup actions |
| `S/e2e/applications/app-runtime/application-codex-not-installed-built-server.e2e.test.ts` | Added | UC-004; AC-006 | a node without Codex, and the start after it is installed |
| `S/e2e/applications/app-runtime/application-sign-in-and-send-again-built-server.e2e.test.ts` | Added | UC-004, 005; AC-003 | the same conversation before and after a sign-in, agent and team member |
| `S/e2e/applications/app-config/standalone-application-configuration.e2e.test.ts` | Updated | UC-008; AC-008 | the standalone host's start with a signed-out runtime |
| `S/fixtures/agent-runtimes-fake-cli.mjs` | Updated | — | new state `codex-reply`, off by default |
| `W/phone/mobile-applications-68-cases.mjs` | Added | UC-001, 003; AC-001, 004, 011 | the phone's list and opening |
| `W/phone/mobile-applications-781-cases.mjs` | Updated | — | one helper exported, `runtimeKind` passed on |
| `W/phone/mobile-shell-probe.mjs` | Updated | — | registers the two cases |
| `W/app-config/application-setup-without-default-runtime-probe.mjs` | Updated | UC-002; AC-002 | S07, a `codex` that never answers |

- No durable test file changed: No

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | Pass | each name states the outcome and its criterion; each file header names its boundary and what is scripted |
| Assertions prove approved requirements | Pass | AC-005: the counts are checked after every step, and a real start at the end shows that they are live. AC-006: the sentence, no technical text, the server answering after each of the 20 starts, and that the program really ran. AC-003: the sentence and the code in both places, then the answer in the same thread. S07 records the pickers' model-list read and does not assert it, as the Scope Guardrail leaves the pickers out |
| Fixtures, helpers and builders reuse repetition | Pass | the package fixture, the scripted CLI, the product's own `shimText`, the phone's import helper. The small REST and GraphQL client is written in each file; 40 of the 77 built-server e2e files do the same, so this is a suggestion for a later cleanup, not a finding |
| Isolation and determinism | Pass | own runtime root, port, `HOME` and state folder each; polling with labelled limits. The one fixed wait (3 s, `MSP-68-2`) comes after the unreadable choice is marked and gives a wrong mark time to appear. The silent program is stopped by its recorded pid and command. The second sign-in test builds on the first and says so with an assertion |
| Large files remain coherent | Pass | the longest new file has 201 lines |
| No stale, duplicated, disabled or compatibility-only tests | Pass | none. The earlier signed-out cases stop at the failure; the new one adds the recovery |
| Coverage agrees with the investigation and evidence | Pass | API-68-10 to 15 name these files. The files of 10, 11, 12 and 14 fail on the base for the changed behavior: programs started, "command … is not available", "authentication is unavailable", `not_set_up`. In 11 the case after installing passes on both, as it should |
| Reality check and real trigger | Pass | starts go through the application's backend, sign-in through the server's own `startAgentRuntimeSignIn`, opening through a tap or Enter. The one sequence outside the listed use cases (Codex installed after the refusal) is what the sentence tells the person to do |
| Catalog: folder and name of each added test | Pass | `app-config/application-setup-asks-no-runtime-built-server`, `app-runtime/application-codex-not-installed-built-server`, `app-runtime/application-sign-in-and-send-again-built-server`, `phone/mobile-applications-68-cases`: folder right, name right |
| Catalog: changed tests within the picked groups | Pass | None outside; `app-config`, `app-runtime` and `phone` are in both picks |
| Catalog: check | Pass | `pnpm check:test-catalog`: 3763 files in 80 groups, OK (`API-68-01-light-gates-with-new-tests.log`) |
| Catalog: Group Evaluation | Pass | an answer for all seven groups the ticket's tests touch; for the three this round changed, the group folders bear out "still one feature" |

## Findings

None.

## Follow-ups

- Added by this review: FU-004 (`T/follow-ups.md`), not urgent. A Claude account-switch case failed once in API-68-07 and passed when run alone. `TESTING.md` rule 9 asks for the cause or an item of its own, and it had none.
- Already held elsewhere: the one miss of `MSP-986-9` (API-68-17) is FU-003 of autobyteus-1001 on `origin/personal`, sent to the Project Task Manager on 2026-12-29. There it also fails on the base in the group's order.

## Latest Authoritative Result

- Result: Pass
- Changed durable test paths reviewed: the nine above
- Unresolved finding IDs: none from this review. CR-001 (Low, source review) stays open for delivery's documentation sync
- Recommended Recipient: Delivery Engineer
- Notes: I ran no test; the diff and the recorded runs were enough. Nothing has run on a tree merged with the current `origin/personal`.
