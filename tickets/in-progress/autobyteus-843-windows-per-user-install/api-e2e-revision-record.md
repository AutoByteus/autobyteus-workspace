# API/E2E revision record — autobyteus-843

| Revision | Trigger | Upstream | Prior | Result |
|---|---|---|---|---|
| API-REV-001 | Code reviewer, code-review-report.md rounds 1 and 3 | SR-002/005, ARCH-REV-002/005, IR-001/003, CRR-001/003 | N/A | Pass, 95% |

## API-REV-001 — Windows per-user install and mirrored WSL network classification

First validation. The installer review and revised classifier review arrived in the same round. CRR-002 CR-2 was resolved upstream, not an earlier API/E2E failure. No prior API/E2E failures. This round covers API-843-01 through 17. No durable test changes by API/E2E; keep the two installer and two server test changes reviewed upstream.

- Moved from repository checks to the actual desktop builds and Windows journeys. The PC had updated to released beta.1; match its version on a build-only branch and prove replacement by hashes. Prompt timeout and retry observed. See execution report for the active-PC testing deviation, split all-users uninstall, prior Remove proof and restore.
- Added real mirrored WSL service and authenticated packaged server checks; isolated the negative adapter control to the test process. Restored desktop, removed test resources and temporary branch.
- No outstanding in-scope failure. DEC-6 residual retained. Phone reachability and the user's own post-beta view require user access. No beta tagged here. Next: Code Review (Small / High).
- Canonical [investigation](api-e2e-coverage-investigation.md), [cases, proof and scorecard](api-e2e-execution-coverage-report.md), [progress](api-e2e-test-progress.md), [evidence](evidence/).
