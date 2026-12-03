# API/E2E Revision Record — autobyteus-22

The latest coverage investigation (`api-e2e-coverage-investigation.md`) and execution coverage report (`api-e2e-execution-coverage-report.md`) remain authoritative.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code reviewer, `code-review-report.md` CRR-001 Pass (9.5/10), round 1 | SR-001..SR-003, ARCH-REV-003, IR-001, CRR-001 | N/A | `Fail` / 87% final |

## Revision Entries

### API-REV-001 — Baseline: items A, B, C, D.1, D.2, E validated; Antigravity's delegated not-signed-in text fails

- Triggering role, report path, and round: `/code_reviewer`, `code-review-report.md` (CRR-001), round 1, 2026-12-03
- Triggering finding or case IDs: none (baseline); failure found: API-07b
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-003 (design), ARCH-REV-003, IR-001, CRR-001
- Why this baseline or coverage/execution revision was recorded: first completed API/E2E result
- Coverage decisions or durable test paths changed: `grok-build-runtime-replay.e2e.test.ts` AC-012 updated (made untrue by B); `server-settings-graphql.e2e.test.ts` relay login-token case added; `codex-not-signed-in.e2e.test.ts` added (gated `RUN_CODEX_E2E=1`); commit `4caada6c88`
- Cases added, changed, removed, or rechecked: API-01 (Reused IMP rows), API-02..10, API-13..16 run; API-11, API-12 `Next Round`
- Commands, environment, fixture, or broader-validation delta: ENV-1..ENV-5 in the report; real `codex`, `grok`, `agy` signed out (agy and grok only in disposable containers); two paired container nodes; fresh-start Linux build in a disposable container; isolated instance of that build with the E doc's steps

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: investigation (validated commit, deviations, reroute trigger, decision); report (all sections); progress log; `follow-ups.md` FU-005; evidence folder
- Prior result and confidence (`N/A` for `API-REV-001`): N/A
- Current result and confidence: `Fail`; post-repository 73%, final 87%
- New or remaining failure IDs: API-07b (AC-B5 delegated form, AC-B6 Antigravity agent on another node)
- Recommended owner: Solution Designer (preliminary `Design Impact`), pending failure-origin review by `/code_reviewer`
- Remaining risks, blocked evidence, or untested scope: AC-D2a at this computer's Tailscale address (Only The User Can Check); same-node Antigravity delegated form read from code; API-11/API-12 wait for the fixed commit; safety deviation: one `docker image prune -f --filter dangling=true` during API-13
