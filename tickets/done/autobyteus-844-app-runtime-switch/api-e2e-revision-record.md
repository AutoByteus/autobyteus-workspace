# API/E2E revision record — autobyteus-844

| ID | Trigger | Basis | Prior | Result |
|---|---|---|---|---|
| API-REV-001 | Code reviewer, code-review-report.md, CRR-002 | SR-002, SR-006, ARCH-REV-003, IR-002 | N/A | Pass, 95% |

## API-REV-001 — Studio, standalone and released combinations

- Baseline after CR-001…003 resolved. Direct server, queue, real app and client evidence was needed beyond the original component and route checks. No prior API/E2E failures.
- API-01…12: see api-e2e-coverage-investigation.md (group union and refinements), api-e2e-execution-coverage-report.md (Cases, Acceptance-Criteria Proof, scores, risks and cleanup), api-e2e-test-progress.md and evidence/api-e2e/. Added only autobyteus-server-ts/tests/e2e/applications/app-pages/standalone-conversation-switch.e2e.test.ts, commit ef8b56b473.
- Compared old and new SDK/server combinations. Used isolated builds, scripted CLI/model services, browser and phone, two members and actual packaged desktop. No production service or installed app used. Corrected setup-only findings including known 789 FU-005 on local macOS tar; no unresolved failure.
- Large / High, reviewed: code reviewer next for proportional test-code review. Fresh-build and integration evidence applies to this branch before target refresh, not a future 771 proposal integration or a published release. Repeat affected checks at delivery, including the 771 agreement if present. No credentials, real provider continuity, signing or remote release claim.
