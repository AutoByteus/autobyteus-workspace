# autobyteus-149 · Isolate the update suites from the image host

The three server E2E suites now share user-install facts but use the real policy and desktop flag. The runtime suite waits for checks to finish before advancing the clock. It opens an empty application vault on its migrated scratch DB and restores the previous DB binding. No production code, assertion, test limit or skip changed.

Small / Low. Standing independent reviews ARCH-REV-003 and CRR-002 passed; direct API/E2E handoff, no additional test review. The 89-commit base advance to 37759a4616 merged at 4414cd4cd7 exposed an uninitialized vault (DR-001). SR-005/006 and IR-002 resolved it. API-REV-002 passed at 97.5%. Delivery verified all six criteria: 22/22 across three isolated processes, 249 passed-through fetches and 31 observed Node peers all loopback, five consecutive runtime passes and a separate empty-vault lifecycle probe. No physical desktop or live account claim. No accepted evidence gap.

[Delivery](release-deployment-report.md) · [Docs](docs-sync-report.md) · [Validation](api-e2e-execution-coverage-report.md) · [Follow-ups](follow-ups.md). Relay the merge SHA and FU-001–005 to the Project Task Manager via Solution Designer. No release, tag, publication or deployment.
