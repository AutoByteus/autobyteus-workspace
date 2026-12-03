# Design Spec

## Solution And Approval Basis

- SR-001 · Requirements SR-001 approved (Solution Designer within the direction, user informed 2026-12-03) · Design approval: `Not required` · Status: `Ready`
- Authorities read (2026-12-03): architecture-design, design-principles, `DESIGN.md`, `TESTING.md` · Conflicts: none

## Current-State Read

`AgyStreamProcess` owns the CLI's stream protocol: it resolves `start` on `init` and fails on anything else before it. The factory owns restore semantics: it decides that a restore's answer means "this conversation is lost" and raises the typed missing-session error the renewals key on. agy 1.5.22 moved "not found" from "a new conversation plus a stderr warning" to "a pre-init `result` ERROR and exit", which the stream owner reports generically, so the factory never sees it.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Small` — two product files in the AGY backend (stream process, factory) and possibly one error type, the fixture, unit and e2e tests.
- Architectural risk: `Low` — no contract, persistence or ownership change; the renewal mechanism is 599's, unchanged; the change is confined to how the AGY backend reads a CLI refusal.
- Escalation trigger: probes show a pre-init event kind that is not a refusal but normal output on some flows (then REQ-003's rule needs revisiting); a renewal that does not start for the member path though the error is raised.

## Intended Change

1. **Stream owner** (`agy-stream-process.ts`): a pre-init `result` event fails the start with a startup refusal that carries the CLI's `status` and `error` (a small error class in the AGY backend, e.g. `AgyStartupRefusedError`, message `AGY_STARTUP_REFUSED: <error>`); any other pre-init event kind keeps `AGY_STREAM_BEFORE_INIT`. The first failure wins (the exit that follows does not replace it).
2. **Factory** (`agy-agent-run-backend-factory.ts` `launch`): when restoring `expectedId`, a startup refusal whose reason is exactly `conversation "<expectedId>" not found` becomes `SavedRuntimeSessionMissingError(ANTIGRAVITY_CLI, expectedId, { cause })`; any other refusal is rethrown. The 1.5.14 branch (another conversation + stderr warning) stays (DEC-001).
3. Nothing else in the renewal path changes.

## Change Scope (Mandatory)

- In scope: the two AGY backend files (+ the refusal error type where the backend keeps its errors), `tests/fixtures/agy-failure-cli.mjs` (a 1.5.22 not-found mode, e.g. a lost-file line `gone:<id>` emitting the probe's exact shape and exit 1), unit tests (stream process, factory), `lost-session-renewal-built-server.e2e.test.ts` (new cases on the 1.5.22 shape for standalone and member; LS-01..LS-03 unchanged), `lost-session-renewal-live.e2e.test.ts` (an AGY case LC-04), `agy-restore-live.test.ts` (last step expects the missing-session error; the 706 "red until 718" comment removed).
- Deliberately left alone: the renewal planner and lifecycle services; other runtimes; 706's other files.
- Follow-ups: none at design time.

## Task Design Health Assessment (Mandatory)

- Posture: `Bug Fix`. Root cause: `Local Implementation Defect` against a changed external protocol: the stream owner drops the CLI's reason. Refactor: `No`. Triggers: **Several kinds or forms** (Principle 1): two CLI shapes for one fact, both mapped by the one owner that knows the restored ID (the factory); **Behavior by absence** checked: the renewal starts from an explicit refusal with the exact ID, never from "no init".

## Data Contract

`Not Affected` (no stored or exchanged shape of ours changes; the CLI's message is read, as received).

## Spines

- DS-001: `restore → factory.launch(expectedId) → AgyStreamProcess.start → agy → pre-init result ERROR "not found" → AgyStartupRefusedError(reason) → factory: reason names expectedId → SavedRuntimeSessionMissingError → lifecycle (standalone) / activation (member) → beginSessionRenewal → fresh session + lost-session notice → message answered`.

## Removal / Decommission Plan

| Item | Why | Replaced By |
| --- | --- | --- |
| `agy-restore-live`'s old expectation (`AGY_CONVERSATION_ID_CONFLICT|AGY_STARTUP_TIMEOUT`) and 706's "red until 718" comment | Superseded by the 1.5.22 behavior | Expect `SavedRuntimeSessionMissingError` for its ID |

## Backward-Compatibility Rejection Log

| Candidate | Decision |
| --- | --- |
| Drop the 1.5.14 branch | Rejected for now: external CLI versions vary and no minimum version is enforced (DEC-001); not a compatibility path between our own versions |

## Change Sequence

1. Red first: the unit cases (AC-001..003) and the scripted 1.5.22 cases (AC-004) against the base, recorded.
2. Fix (two files); unit and scripted green; LS-01..LS-03 green (AC-005); existing AGY unit suites green; typecheck.
3. Probes (no inference) for other pre-init refusals; list them (AC-008).
4. Live, outside the release's pre-tag smoke (the PM signals it), load ≤ 40, one at a time: `agy-restore-live` (`AGY_LIVE=1`), then the LC-04 renewal (AC-006, AC-007).
5. Before/after text for the person (base red vs fix), standalone and member; release-note line.

## Guidance For Implementation

- Base is 706's held branch; do not merge or push anything to `personal` (release freeze); 718 merges after 706.
- No live or heavy run while the release's pre-tag smoke runs; the Solution Designer relays the PM's start/end signals.
- Founder's rules: one result per round then stop; stop background tasks before routing; evidence only in `evidence/`; delete only your own files by exact name.
