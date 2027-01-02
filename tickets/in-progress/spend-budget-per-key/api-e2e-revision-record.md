# API/E2E Revision Record · autobyteus-1097

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code review pass (`code-review-report.md`), round 1 | SR-021, IR-003, CRR-002 | N/A | Pass / 96.0% |

## Revision Entries

### API-REV-001: Baseline validation of part A, provider organizations

- Triggering role, report path, and round: code reviewer, `code-review-report.md` (CRR-002 pass), round 1
- Triggering finding or case IDs: none
- Related revision IDs: SR-021 (design), IR-003 (implementation), CRR-002 (code review)
- Why this baseline was recorded: first completed API/E2E result
- Coverage decisions or durable test paths changed: five new server test files (`provider-organizations-startup`, its `labelled-vault-install` helper, `shared-organization-lifetime`, `organization-key-removal`, `gemini-organization`); `provider-api-key-save-probe.mjs` extended; two probe faults fixed (`token-statistics-ui-probe.mjs` race, `agent-runtimes-now-probe.mjs` socket in its file scan)
- Cases added, changed, removed, or rechecked: API-01 to API-14, none removed
- Commands, environment, fixture, or broader-validation delta: built servers in a scratch clone; released `v1.5.24-beta.7` server for the cross-release journey; Chrome for the owning node's and a connected node's pages
- The run moved from Codex to Claude during the round; API-11, then running, had no result and was run again

#### Prior Failure Resolution

None

- Canonical artifacts and sections updated: investigation, execution report, test progress log, `follow-ups.md` (FU-002), `evidence/api1/`
- Prior result and confidence: N/A
- Current result and confidence: Pass, 96.0%
- New or remaining failure IDs: none
- Recommended owner: N/A
- Remaining risks, blocked evidence, or untested scope: target branch 75 commits ahead of the merge base (no merged result validated); no live provider, no packaged-app UI run, macOS arm64 only
