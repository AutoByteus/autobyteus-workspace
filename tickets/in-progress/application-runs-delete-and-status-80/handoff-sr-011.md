# Handoff SR-011: Architecture Design Complete, revised after code review CRR-003 (autobyteus-80)

- From: Solution Designer, 2026-12-09.
- To: Architecture Reviewer (Large / High). The code reviewer runs a targeted delta review after implementation.
- Supersedes `handoff-sr-010.md`.
- Answers code review CRR-003 CR-004 (Medium, Dependency Graph And Direction): `application-orchestration` ↔ `run-history` two-way through the producer projector.
- File move and import paths only. No runtime path, behavior or design decision changes.

## Change (design-spec.md Dependency Rules and file mapping; use-case-spines.md §15)

- **The move.** `ApplicationExecutionProducerProjector` and `APPLICATION_EXECUTION_CONTEXT_KEY` move to `agent-execution/domain/application-execution-context.ts`:
  - The projector comes from `application-orchestration/domain/application-execution-producer-projector.ts`, which is removed.
  - The key comes from `application-orchestration/domain/models.ts:11`.
  - The new file sits beside `agent-run-config.ts`, which carries the context on every run. It imports only `@autobyteus/application-sdk-contracts`.
- **Importers updated:**
  - `run-history/store/agent-run-metadata-store.ts`;
  - `agent-tools/published-artifacts/publish-artifacts-tool.ts`;
  - `application-orchestration/stores/application-execution-event-journal-store.ts`;
  - `application-orchestration/services/application-agent-target-authorization-service.ts`;
  - the AutoByteus backend factory (the key).
- **The type comes from the contracts package.** `agent-execution` (`agent-run-config.ts:1`, `agent-run-provisioning-service.ts:25`, `agent-run-execution-profile.ts:7`) now reads `ApplicationExecutionContext` from `@autobyteus/application-sdk-contracts`, no longer through the `models.ts` re-export.
- **Forbidden rows (boundary test):**
  - `run-history/**` → `application-orchestration/**`, in full;
  - `agent-execution/**` and `agent-team-execution/**` → `application-orchestration/**`, in full;
  - the new file must import only the contracts package.
- **Graph.** No module edge is added: `run-history`, `agent-tools` and `application-orchestration` already depend on `agent-execution`. Expected after the move: no new two-way pair. The pre-existing `agent-execution` ↔ `application-orchestration` pair also goes; `agent-tools` → orchestration stays through `models.js` (pre-existing). Checked against the implementation engineer's head graph (`/tmp/ar80/graph/head.json`). The boundary test's AR-017 assertion (`application-framework-boundaries.test.ts:2895`) is rewritten to the full forbidden row.
- **Untouched:** the frozen migration copy keeps its own projector.
- **Not taken: the contracts package as the projector's home.** It is a published types package, so adding a runtime parser is an SDK release (DEC-003), with no outside reader.
