# API/E2E Coverage Investigation — agy-lost-conversation-718

## Investigation Meta

- Requirements: `requirements-doc.md` (REQ-001..007, AC-001..009). Design: `design-spec.md`. Implementation: `implementation-handoff.md` (IR-001). Code `849850edb1` (red-first tests), `9402a94e93` (fix); documents `a8deb3315d`; base `156d677c8e` (706's held branch).
- Design review / code review: `N/A — not applicable` (direct route, Small/Low). API/E2E revision `API-REV-001`, round 1.

## Basis

- A pre-init `result` becomes `AgyStartupRefusedError`, carrying the CLI's reason (REQ-003).
- Exactly `conversation "<restored id>" not found` for the restored ID becomes `SavedRuntimeSessionMissingError`, so the 599 renewals run for standalone runs and Team members (REQ-001, REQ-002).
- Other failures stay failures (REQ-004), and the agy 1.5.14 branch is kept.

## Review Findings

- **Product diff** (`agy-stream-process.ts`, `agy-startup-refused-error.ts`, `agy-agent-run-backend-factory.ts`):
  - Only a pre-init `result` changes class; other pre-init events keep `AGY_STREAM_BEFORE_INIT`.
  - `lostSessionOr` maps only an exact reason for the restored ID, with no prefix or pattern match.
  - The 1.5.14 `stderrShows` branch is unchanged.
- **The fixture** (`agy-failure-cli.mjs` `gone:<id>`) writes exactly the measured 1.5.22 answer (`evidence/IMP-agy-unknown-conversation-probe-706.txt`): stderr `error: conversation "<id>" not found`, a stdout `result` ERROR with the same fields, then exit 1.
- **Build:** `dist` was built at 07:28, after the fix commit (07:27); no `src` file is newer; it contains `AgyStartupRefusedError`.

## Reuse

The code is unchanged since `9402a94e93`.

| Check | Decision |
| --- | --- |
| IMP-01..03 (red on base) | Reused: clear and on the base |
| IMP-05 typecheck, IMP-07 unit 417 | Reused; the changed unit files are rerun (cheap) |
| IMP-08 scripted LS-01..05 | Rerun (independent, no inference) |
| IMP-10 `agy-restore-live`, IMP-11 LC-04 | Rerun once each: the product fix's live proof (AC-006, AC-007) |
| IMP-09 pre-init probes (AC-008 drift list) | Reused (read) |

## Planned Cases

| Case | Criteria | Steps |
| --- | --- | --- |
| API-01 | AC-001..003, AC-009 | `vitest run` `agy-stream-process.test.ts`, `agy-agent-run-backend-factory.test.ts` |
| API-02 | AC-004, AC-005 | `RUN_AGY_FAILURE_E2E=1 ANTIGRAVITY_CLI_COMMAND=<fixture> … lost-session-renewal-built-server.e2e.test.ts` |
| API-03 | AC-006 | `AGY_LIVE=1 … agy-restore-live.test.ts` |
| API-04 | AC-007 | `RUN_AGY_E2E=1 … lost-session-renewal-live.e2e.test.ts -t LC-04` |
| API-05 | AC-008 | review of the handoff's before/after and drift list |

Each live run starts only at a load of 40 or less (701 DEC-005), one at a time; the smoke window has ended. Nothing is pushed while the merge freeze holds.

## Decision

- Proceed: `Yes`. Durable coverage changed by API/E2E: `No`.
