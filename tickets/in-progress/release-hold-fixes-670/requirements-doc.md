# Requirements Document

## Document Status

- Status: `Approved`
- Current solution revision ID: SR-001
- Requested by: `/project_task_manager` (the release hold)
- Approved by: Solution Designer within the direction (the Task fixes both outcomes); user informed 2026-11-28.

## Scope Guardrail

- **In scope:** the demo's coverage list; the one font class in `NodeRow.vue`.
- **Out of scope:**
  - any behavior change;
  - the router text (autobyteus-667);
  - the load-dependent Electron test (FU-001);
  - any release.
- **Preserved:**
  - the phone's behavior;
  - the Nodes row's look at the default Text size;
  - every check's rule. No check is loosened.

## Requirements

| ID | Requirement | Basis |
| --- | --- | --- |
| REQ-001 | The demo's coverage holds: `SetUsageLimitSwitchEnabled`, which the phone never sends, is listed with the reason `settings` | Task item 1 |
| REQ-002 | The Nodes row's sandbox label sizes by the app's rem scale (`text-[0.6875rem]`), not by pixels | Task item 2 |

## Acceptance Criteria

| AC | REQ | Expected | Verification |
| --- | --- | --- | --- |
| AC-001 | 001 | The coverage spec passes; `autobyteus-ios/scripts/prepare-demo-web.sh --build` from a fresh clone (`pnpm install --frozen-lockfile` only) runs to the end, its own check included | Spec; the script's log |
| AC-002 | 002 | The font audit passes; the label renders at 11 px at the default Text size | Audit; NodeRow spec or a computed-style check |
| AC-003 | both | `test:nuxt --run` and `test:electron --run` green on the merged base, or each remaining red item named with its cause. Guards, the literal audit, the typecheck and `check:contract-dist` unchanged | Suites |
