# autobyteus-150 · Dead-exports sweep part 3 (Task 98 Round 34)

**What changed.** Unused exports and dead members are removed from `src/agent-definition`, `src/agent-team-definition` and `src/skills`: 37 files, +94 −194 against `08e2a74b86`, including ten test files and two module docs. The node behaves as before. One call that looks unused is kept on purpose: saving an agent inside a team still reads the team's `team.md`, so that an unreadable file stops the save before anything is written.

**Route.** Small / Low. Standing user rules: architecture review (ARCH-REV-005, Pass 10) and code review (CRR-002, Pass 10/10), then API/E2E → Delivery. API/E2E changed no durable test, so no test-code review.

**Proof.** API-REV-001 Pass, 96%. AC-001 to AC-004 proven; delivery verified them from the evidence. No accepted unverified risk, nothing left for the user to check. The built server gave identical results before and after the change.

**Not executed.** The live-gated `github-agent-package-import.integration.test.ts`; its one removed cleanup line is type-checked only.

**Known failures, not from this change.** E-002/E-004 of the retired built-in removal test (root only), NAS-86, and `test:native-input-history` failing to load.

**Release.** None: no tag, version, publication or deployment (standing user rule, DEC-005). A release is available when wanted.

**To relay through the Solution Designer (DEC-005).** The merge commit and [follow-ups.md](follow-ups.md) (FU-001 to FU-006) go to the Project Task Manager. FU-006 is a question for the user.

[Delivery](release-deployment-report.md) · [Docs](docs-sync-report.md) · [Validation](api-e2e-execution-coverage-report.md) · [Revision record](delivery-revision-record.md)
