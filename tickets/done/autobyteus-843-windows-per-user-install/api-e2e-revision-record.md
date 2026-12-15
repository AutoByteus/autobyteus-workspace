# API/E2E revision record — autobyteus-843

| Revision | Trigger | Upstream | Prior | Result |
|---|---|---|---|---|
| API-REV-001 | Code reviewer, code-review-report.md rounds 1 and 3 | SR-002/005, ARCH-REV-002/005, IR-001/003, CRR-001/003 | N/A | Pass, 95% |
| API-REV-002 | Code reviewer, CRR-005 after DR-001 / P-9 | SR-006, ARCH-REV-006, IR-004 | API-REV-001 | Pass, 95% |

## API-REV-001 — Windows per-user install and mirrored WSL network classification

First validation. The installer review and revised classifier review arrived in the same round. CRR-002 CR-2 was resolved upstream, not an earlier API/E2E failure. No prior API/E2E failures. This round covers API-843-01 through 17. No durable test changes by API/E2E; keep the two installer and two server test changes reviewed upstream.

- Moved from repository checks to the actual desktop builds and Windows journeys. The PC had updated to released beta.1; match its version on a build-only branch and prove replacement by hashes. Prompt timeout and retry observed. See execution report for the active-PC testing deviation, split all-users uninstall, prior Remove proof and restore.
- Added real mirrored WSL service and authenticated packaged server checks; isolated the negative adapter control to the test process. Restored desktop, removed test resources and temporary branch.
- No outstanding in-scope failure. DEC-6 residual retained. Phone reachability and the user's own post-beta view require user access. No beta tagged here. Next: Code Review (Small / High).
- Canonical [investigation](api-e2e-coverage-investigation.md), [cases, proof and scorecard](api-e2e-execution-coverage-report.md), [progress](api-e2e-test-progress.md), [evidence](evidence/).

## API-REV-002 — mirrored Windows Tailscale readiness and peer pairing

2026-12-15. Repeat scope: P-9 after beta.2; previous node-only evidence could not prove the desktop path. No earlier failed API case to rerun. Keep 01–17 for unchanged changes 1–6. New cases 18–25 on 8a56e6876f (product 0ffa2532f8), [plan](api-e2e-coverage-investigation.md), [cases, proof, scores](api-e2e-execution-coverage-report.md), [evidence](evidence/). No durable tests added, removed or altered here; reuse the three IR-004 specs.

Broader validation required and completed. In the packaged isolated app, the PC recommended Tailscale and the Mac successfully used the scanned IP, then lost access after revocation. See cases 21–24 for peer controls and cleanup. P-9 resolved in this build. Final confidence unchanged at 95% over the expanded pre-release scope. No remaining in-scope failure or evidence decision. Reviewed Small / High → Code Review. AC-11 remains Delivery’s after beta.3.
