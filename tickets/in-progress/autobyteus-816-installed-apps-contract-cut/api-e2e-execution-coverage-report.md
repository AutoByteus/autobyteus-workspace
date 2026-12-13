# API/E2E execution coverage — autobyteus-816
## Round
API-REV-001, initial validation in progress. Plan: api-e2e-coverage-investigation.md. Log: api-e2e-test-progress.md.
## Routing Classification
Reviewed Medium / High. Proportional durable test-code review required.
## Tested Builds And Environments
macOS arm64 Node 22. AB 1d1d02fef0; Proofline 546bdc0. Test-owned instances only.
## Cases
| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | AC-008, ASM-002 | vault | pnpm test-vault status with prescribed AUTOBYTEUS_TEST_VAULT | isolated macOS | Live provider Not Tested | logs/API-01-vault.log | Ready, no Nebius ID | Requested evidence decision. Proceed with local model stand-in. |
