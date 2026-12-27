# API/E2E Revision Record: configure-switches-running-98

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code Reviewer, `code-review-report.md`, round 1 | SR-009, ARCH-REV-007, IR-003, CRR-002 | N/A | `Fail` / 73% |

## Revision Entries

### API-REV-001 — Baseline: Configure switches the conversations of an application

- Triggering role, report path, and round: Code Reviewer, `code-review-report.md` (CRR-002 passed), validation round 1
- Triggering finding or case IDs: `N/A`
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-009, ARCH-REV-007, IR-003, CRR-002
- Why this baseline or coverage/execution revision was recorded: first completed validation result
- Coverage decisions or durable test paths changed: `SV-07` added and `SV-06` corrected in `application-agent-conversation-switch.e2e.test.ts`; phone case `MSP-98-1` added (`mobile-applications-98-cases.mjs`, run by `mobile-shell-probe.mjs`)
- Cases added, changed, removed, or rechecked: `API-01` to `API-42`; `API-08` rerun after its reuse of `IMP-01` proved wrong; `API-12` and `API-37` not run (next round)
- Commands, environment, fixture, or broader-validation delta: server suites on the built server; web app with Chrome, a paired phone, real Codex, Claude and Antigravity programs, an old-build to new-build run; the probes in `probes/api-e2e/` are the rerun scripts

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md`, `api-e2e-execution-coverage-report.md`, `api-e2e-test-progress.md`
- Prior result and confidence (`N/A` for `API-REV-001`): `N/A`
- Current result and confidence: `Fail`, 73%
- New or remaining failure IDs:
  - `F-1` (`API-23`, `API-23b`; AC-004, REQ-007): after a model picked in a single agent's application chat, the open chat stops following the conversation
  - `F-2` (`API-32`; AC-003): a Save ends a Codex agent's background command
  - `F-3` (`API-08`; AC-016 b): a conversation nobody has spoken in gets a hand-over after a model change on AutoByteus's own runtime
- Recommended owner: Solution Designer (`Design Impact` for all three), after failure-origin review; observation `O-1` for the same owner
- Remaining risks, blocked evidence, or untested scope: no answer from the real Antigravity model (`API-37`, quota); no fresh-start build (`API-12`, waits for the fixed code); one unexplained node shutdown error seen once
