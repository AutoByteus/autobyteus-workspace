# Code Review Revision Record — codex-client-cleanup-lock (autobyteus-43)

The latest `code-review-report.md` (or `api-e2e-test-review-report.md`) remains authoritative for its current result.

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation Review, round 1 / IR-001 handoff | N/A | Fail (Local Fix; 9.4/10) | CR-001 |
| CRR-002 | `code-review-report.md` | Implementation Review, round 2 (targeted delta) / IR-002 Local Fix | Fail (CR-001) | Pass (9.5/10) | CR-001 resolved |
| CRR-003 | `api-e2e-test-review-report.md` | Proportional API/E2E test-code review, round 1 / API-REV-001 Pass | Pass (CRR-002, source review) | Fail (Local Fix, API/E2E) | TR-001, TR-002 |
| CRR-004 | `api-e2e-test-review-report.md` | Proportional API/E2E test-code review, round 2 / API-REV-002 Pass | Fail (TR-001, TR-002) | Pass | TR-001, TR-002 resolved |

## Revision Entries

### CRR-001 — IR-001 implementation review: folder slot vs retiring generations, process-group stop and proof

- Canonical review report updated: `tickets/in-progress/codex-client-cleanup-lock/code-review-report.md`
- Review entry point and round: Implementation Review, round 1
- Review scope: `Full Review`
- Triggering role, report path, and finding or scenario IDs: `/implementation_engineer`, `implementation-handoff.md` (IR-001), branch `codex/codex-client-cleanup-lock` at `42dc8a4c11` (source `0ebd45c876`)
- Relevant solution revision IDs: `SR-003`
- Relevant architecture-review revision IDs: `ARCH-REV-003`
- Relevant implementation revision IDs: `IR-001`
- Relevant API/E2E revision IDs: `N/A`
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: N/A
- Current authoritative result: `Fail` (`Local Fix`, implementation)
- What changed in the review result and why: initial baseline. I traced the behavior, the concurrency interleavings and the tests, and they hold. The Windows graceful-stop deviation's reason holds. One Low finding: two unreachable guards in touched code (Principle 7).
- Supported product scenario / material-premise basis changes: None. SCN-006 (shutdown) was added from the requirements' Preserved Behavior Boundary; C-06 and C-07 were rejected as not reachable in supported deployments.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: CR-001
- Material score or classification changes: Cleanup Completeness 8.8
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: RSK-002, RSK-003; wrapper form on stand-ins only; AC-007/AC-008 for API/E2E.

### CRR-002 — Targeted delta review of the CR-001 fix

- Canonical review report updated: `tickets/in-progress/codex-client-cleanup-lock/code-review-report.md`
- Review entry point and round: Implementation Review, round 2
- Review scope: `Targeted Delta Review`. `4780fc71ea..e0f3159030` changes source only in `d42eee50cb`, and only the two CR-001 lines.
- Triggering role, report path, and finding or scenario IDs: `/implementation_engineer`, `implementation-handoff.md` (IR-002), `evidence/IMP-10-cr001-rerun.log`; CR-001
- Relevant solution revision IDs: `SR-003`
- Relevant architecture-review revision IDs: `ARCH-REV-003`
- Relevant implementation revision IDs: `IR-002`
- Relevant API/E2E revision IDs: `N/A`
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: CRR-001 `Fail` (Local Fix CR-001)
- Current authoritative result: `Pass`
- What changed in the review result and why: both unreachable guards are removed with no other change. The client's `close` handler always clears `process`, which is equivalent because the guard could never fire. `retire` deletes the slot unconditionally, with a comment stating the invariant. Dead-code checks and the Naming and Cleanup scores were updated; everything else is carried forward from round 1.
- Supported product scenario / material-premise basis changes: None.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001 | Open (Low, Local Fix) | Resolved | IR-002, `d42eee50cb` | `git diff 4780fc71ea..e0f3159030 -- autobyteus-server-ts/src` shows exactly the two edits. IMP-10: unit 26/26, client integration 6/6 (AC-006 a–d, live intentional close), server typecheck PASS at baseline. |

- New or remaining finding IDs: None
- Material score or classification changes: Cleanup Completeness 8.8 → 9.5; Naming 9.3 → 9.5; overall 9.4 → 9.5
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: RSK-002, RSK-003; wrapper form tested on stand-ins only; AC-007/AC-008 for API/E2E. Docs note for delivery (`docs/modules/codex_integration.md`).

### CRR-003 — Proportional review of the live lost-process suite

- Canonical review report updated: `tickets/in-progress/codex-client-cleanup-lock/api-e2e-test-review-report.md`
- Review entry point and round: Successful API/E2E test-code review, round 1
- Review scope: `N/A` (test review)
- Triggering role, report path, and finding or scenario IDs: `/api_e2e_engineer`, `api-e2e-execution-coverage-report.md` (API-REV-001 Pass, 95%); LP-01..LP-03; AC-007, AC-008, REQ-005
- Relevant solution revision IDs: `SR-003`
- Relevant architecture-review revision IDs: `ARCH-REV-003`
- Relevant implementation revision IDs: `IR-002`
- Relevant API/E2E revision IDs: `API-REV-001`
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: CRR-002 Pass (source review)
- Current authoritative result: `Fail` (test-code `Local Fix`, API/E2E)
- What changed in the review result and why: I reviewed `tests/e2e/runtime/codex-app-server-lost-process-live.e2e.test.ts`. The real triggers, the wrapper form and the regression proof are sound. Two Low findings:
  - TR-001: the N-1 "without any new message" claim is checked only after new messages in LP-01 and LP-03.
  - TR-002: the host-wide `sleep 127` match is used for readiness, and the teardown SIGKILLs every match.
- Supported product scenario / material-premise basis changes: None.

#### Prior Finding Resolution

None (first test review).

- New or remaining finding IDs: TR-001, TR-002
- Material score or classification changes: N/A
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: RSK-002, RSK-003. N-1, the forced close and the refusal paths are unit-only, because they are not reachable with real Codex (execution report).

### CRR-004 — Test review round 2: TR-001 and TR-002 resolved

- Canonical review report updated: `tickets/in-progress/codex-client-cleanup-lock/api-e2e-test-review-report.md`
- Review entry point and round: Successful API/E2E test-code review, round 2
- Review scope: `N/A` (test review). Delta `068b5ea5b2..24165c243c`: only the live suite file and the ticket documents changed.
- Triggering role, report path, and finding or scenario IDs: `/api_e2e_engineer`, API-REV-002; TR-001, TR-002
- Relevant solution revision IDs: `SR-003`
- Relevant architecture-review revision IDs: `ARCH-REV-003`
- Relevant implementation revision IDs: `IR-002`
- Relevant API/E2E revision IDs: `API-REV-001`, `API-REV-002`
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: CRR-003 `Fail`
- Current authoritative result: `Pass`
- What changed in the review result and why:
  - TR-001: the N-1 claim was removed from the header and the helper comment (option (b)). The reason for not moving the check holds: it would end the AE-06 base run before the incident symptom.
  - TR-002: the busy-command match is limited to the suite's folder (`/proc/<pid>/cwd`), and teardown kills only that set plus its own server's descendants (AE-08).
- Supported product scenario / material-premise basis changes: None.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| TR-001 | Open (Low) | Resolved | API-REV-002, `24165c243c` | Diff: header and the `expectLostProcessLogged` comment no longer claim N-1; they state it is unit-proven |
| TR-002 | Open (Low) | Resolved | API-REV-002, `24165c243c` | Diff: `busyCommands(folder)` with a cwd filter at every use; AE-08 foreign `sleep 127` survives; `AE-03-05-live-suite-round2-run.log` 3/3 |

- New or remaining finding IDs: None
- Material score or classification changes: N/A
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty: RSK-002, RSK-003. N-1, the forced close, the refusal, and four of the five log events are unit-only (not reachable with real Codex). Docs sync for `docs/modules/codex_integration.md`.
