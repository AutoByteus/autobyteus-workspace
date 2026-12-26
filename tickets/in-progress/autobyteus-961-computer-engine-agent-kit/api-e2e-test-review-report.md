# API/E2E Test Review Report: autobyteus-961

## Review Meta

- Review Round: 1
- Trigger: `/api_e2e_engineer`, API/E2E `Pass`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (DEC-007, DEC-009 and DEC-010 are new since CRR-001: evidence and release only)
- Investigation Notes, Solution Revision Record, Design Spec Reviewed As Context: `investigation-notes.md`, `solution-revision-record.md` (SR-008, SR-009), `design-spec.md`
- Supplemental Task Artifacts Reviewed As Context: `release-request.md`, `linux-check-request.md`
- Architecture Review / Implementation Revision Record Reviewed As Context: `ARCH-REV-003`, `IR-001`
- Original Code Review Report: `code-review-report.md`
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-002`
- Coverage Investigation: `api-e2e-coverage-investigation.md`
- Execution Coverage Report: `api-e2e-execution-coverage-report.md`
- API/E2E Revision Record Reviewed As Context: `API-REV-001`
- API/E2E Result: `Pass`
- Final Validation Confidence: 96%
- Prior unresolved test-review findings rechecked: none exist
- Project testing guideline(s) applied: `TESTING.md`; no conflict
- Supported Product Scenario Basis Confirmed: `Yes`

## Changed Durable Test Scope

- No durable test file changed: `Yes`. `git diff 3b1ad430c5..0bb5d8df21` holds files of this ticket's folder only. In autobyteus-extensions, `1d26e8f` equals the automatic merge of `fa44233` and `86347b6` (same tree); the test changes in it are autobyteus-935's
- Review result when no durable test file changed: `Not Applicable`

The Proportional Test-Code Checks do not apply.

## The Three Recorded Observations

| Observation | My Judgement |
| --- | --- |
| After an untick, a running conversation hears that the skill is gone one message after the tools are gone | No finding. The tools are gone on the next turn, as AC-001 asks. One notice per message is the existing rule (autobyteus-460) for every skill |
| The list behind "Show settings" was not opened on engine 1.0.0 | No finding. Its routes answered on 1.0.0, and the change does not touch that screen |
| Agent Package Creator's kept names are logged at `ERROR` level | No finding. The agent gets all five tools and the skill. The names stay by decision (DEC-005) and go with `FU-961-01` |

## Findings

None.

## Follow-ups

- Follow-ups this review added: None

## Notes For Delivery

Trial merge with `git merge-tree`, nothing changed, 2026-12-26. `personal` is at `611f31392b`, 74 commits ahead. It got autobyteus-965 (tools set on a Team reach every member) after `release-request.md` was written, so that document's list is out of date.

| Conflict | What To Keep |
| --- | --- |
| `claude-session-bootstrapper.ts`, `codex-thread-bootstrapper.ts` (`src/agent-execution/backends/`) | Both sides: this ticket's second argument `profileKindOf(runContext.config)` and `personal`'s `await` before `resolveRuntimeAgentToolExposure`. Without the argument an application's agent loses the rule of AC-006 |
| `src/agent-execution/runtime/process-run-supervisor.ts` | `personal`'s imports, without `AgentRunExecutionProfileKind`: this ticket moved that type to `domain/agent-run-config.ts` and the file no longer uses its name |
| `src/compositions/extensions-composition.ts` | Both sentences of the comment |
| `tests/unit/agent-execution/backends/autobyteus/application-agent-tools/application-agent-tool.test.ts` | This ticket's case and assertions, with `await` before each `composed(...)`, which is now async |
| `docs/design-cases.md` | Both cases; this ticket's Case 80 takes the next free number |

- **File size:** no split is needed. The limit counts non-empty lines: `build-studio-server.ts` merges to 497 and `process-run-supervisor.ts` to 494 with the imports above. The 502 in `release-request.md` counts empty lines too.
- **No hidden break found:** in the merged tree every skill and kit lookup outside the conflicts passes the run's kind. The merged source was not compiled.
- **Contract version 10** is still free on `personal`.
- **autobyteus-965 and this ticket do not contradict each other:** a Team's list holds tool names, not extensions. A Team that names one of the five computer tools gets nothing from it any more, as an agent's own list (UC-010).
- **autobyteus-extensions `main`** has Desktop Control 2.0.1; no conflict.
- **Rerun after the merge,** where the sides meet: the type check; the unit tests of the runtime backends, the MCP catalog, `skills` and `extensions`; `extension-agent-kit-application-runs`, `extension-agent-kit-built-server` and autobyteus-965's own E2E on the merged build; `npm test` of the extensions repository.
- **Documentation sync:** the five lines of CR-001 in `code-review-report.md`.

## Latest Authoritative Result

- Result: `Not Applicable`
- Changed durable test paths reviewed: none
- Unresolved finding IDs: none in tests. CR-001 (`Low`, documents) goes to delivery's documentation sync
- Recommended Recipient: `/delivery_engineer`
