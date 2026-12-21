# API/E2E revision record — runtime-accounts-498

## Revision index
| ID | Trigger | Upstream | Prior | Result |
|---|---|---|---|---|
| API-REV-001 | Code Reviewer, code-review-report.md CRR-006 round 6 | SR-009–012, ARCH-REV-007–009, IR-006–008 | N/A | Fail, 79.1% |

### API-REV-001 — Switch ends the application's binding

- First completed validation. Earlier CRR-003 work paused for merge; redesign superseded that checkpoint. Large / High, reviewed. CR-012 led to independent API-05a beyond the service stub.
- Updated runtime-management GraphQL, harness, fake CLI, API-20 and Settings probe; added account-failure-cases. See api-e2e-execution-coverage-report.md, Durable coverage changed and Cases. Replaced label, hints and old auth assertions after base 4f85e08da4. Reused IMP-17–24 only in scope. API-01–12 include real node PTYs/WS, Linux, two-node Chrome, fenced Grok 2, local Codex/Claude responders and clean unsigned Electron build. Exact invocations in evidence.
- Prior failure resolution: None. See api-e2e-coverage-investigation.md for planned deltas and api-e2e-test-progress.md for execution.
- Current result Fail (79.1%, prior N/A). API-05a, UC-004, AC-005: BINDING_ENDED on accepted input; next command 500. Preliminary Design Impact, Solution Designer if confirmed by focused Code Review. First rerun: API-05a with 011, 010 and 000, checking subscription and status, not just thread ID.
- Remaining: pending reviewed Grok SR-013 / DEC-010, lifecycle rework, AC-014/015, production phone. DEC-004 agy tool/reply unverified. No live credentials. DEC-009 and ASM-001–003 still open. No release.
