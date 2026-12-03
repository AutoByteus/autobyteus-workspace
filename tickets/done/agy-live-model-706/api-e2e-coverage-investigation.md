# API/E2E Coverage Investigation — agy-live-model-706

## Investigation Meta

- Requirements: `requirements-doc.md` (SR-003; REQ-001..008, AC-001..010). Design: `design-spec.md`. Investigation notes: `investigation-notes.md`. Solution revision record: `solution-revision-record.md`.
- Design review / code review: `N/A — not applicable` (direct route, Medium/Low).
- Implementation handoff: `implementation-handoff.md` (IR-001), code `8323e56037`, documents `39a8854b53`, base `ca6f2adb64`.
- API/E2E revision record: `api-e2e-revision-record.md`, current `API-REV-001`. Round 1.

## Basis

- One shared live AGY model, `AGY_LIVE_MODEL` = `gemini-4-hydrogen-medium`, with `AGY_E2E_MODEL` as the only override.
- A preflight fails a suite when `agy` does not offer the model, and a launch check names the fallback.
- **Every** path that runs the real `agy` uses it (REQ-002).
- A sample runs green; a retired model is red at the preflight.
- What a person sees is answered (REQ-005).
- The two stale samples are fixed (REQ-007/008).

## Review Findings Before Execution

- **The helper** (`tests/e2e/helpers/agy-live-model.ts`) is clear. The preflight reads the server's Antigravity catalog, or without a server the product's own `agy models` reader. `expectAgyLaunch` names the fallback layer and reason.
- **701's helper:** an AGY copy is checked with `expectAgyLaunch` against the worker's model; other runtimes as before.
- **Team suites not run** (`agy-team-inter-agent-roundtrip`, `agy-background-task-updates-live`): `expectAgyLaunch(member)` on `flattenE2eConfiguredAgentExecutions` rows. Those rows carry `runtimeKind` and `llmModelIdentifier` (`team-run-metadata-helpers.ts:44-63`), so the check reads real fields.
- **No `AGY_E2E_TOOL_MODEL` or `TPS_LIVE_AGY_*`** remains in `autobyteus-server-ts/tests` (`git grep`).
- **Finding F-01 (REQ-002, AC-002, REQ-001):**
  - The handoff's classification files the `tests/unit/…` hits under "Historical data: … unit tests".
  - But four of them run the real `agy` when `AGY_LIVE=1`, with a hard-coded retired model:
    - `tests/unit/agent-execution/backends/antigravity/agy-production-live.test.ts:27,77`: `"gemini-3.8-flash-low"`;
    - `agy-restore-live.test.ts:45` and `agy-mcp-team-live.test.ts:46`: `"gemini-3.8-flash-low"`;
    - `agy-image-input-live.test.ts:67`: `process.env["AGY_LIVE_MODEL"] ?? "gemini-3.8-flash-low"`, a second override name.
  - `docs/modules/antigravity_cli_runtime.md:192` documents `AGY_LIVE=1 … vitest run` as a live check.

## Reuse Decisions

The code is unchanged since `8323e56037`.

| Implementation check | Decision |
| --- | --- |
| IMP-typecheck, IMP-unit, IMP-dlc-copy-notes, IMP-green-* samples | Reused. The live sample reruns are `Next Round`: the fix for F-01 does not touch them, so they wait for the round that can pass |
| IMP-red-retired | Rerun (cheap; no run is created) |
| IMP-uv (new scripted suite) | Rerun |

## Planned Cases

| Case ID | Criteria | Kind | Steps |
| --- | --- | --- | --- |
| API-01 | AC-001, AC-004 | Unit | `tests/unit/e2e-helpers/agy-live-model.test.ts` |
| API-02 | AC-006 | Scripted E2E | `agy-unoffered-model-user-view`, `RUN_AGY_FAILURE_E2E=1` with the fixture CLI |
| API-03 | AC-003 | Live preflight (no run) | `agy-background-task-live`, `RUN_AGY_BACKGROUND_E2E=1 AGY_E2E_MODEL=gemini-3.8-flash-high` |
| API-04 | AC-002 (F-01) | Live unit | `agy-restore-live.test.ts` with `AGY_LIVE=1` |
| API-05 | AC-002, REQ-001 | Review | `git grep` (above) |
| API-06 | AC-005, AC-009, AC-010 | Live | Next round: `agy-context-files-live`, `agy-background-task-live`, 701 gate |

## Investigation Decision

- Proceed: `Yes`. Durable coverage changed by API/E2E: `No`. Reroute: `No`. F-01 goes to the code reviewer as an execution and review failure.
