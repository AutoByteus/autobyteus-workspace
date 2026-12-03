# Design Spec

## Task Size And Architectural Risk

- `task_size`: **Small–Medium**. Two gated cases, one setup line, and possibly a small migration-side fix.
- `architectural_risk`: **Low**, unless (A) holds.
- **(A) touches a released, sealed migration.** A released migration stays as released (the Data Migration Guideline). A fix for runs it no longer converts would be a **new** registered migration, or a reader that tolerates the old shape. That is a **Design Impact: stop and report it to me before building**.
- Route: **direct to implementation**.

## Design

1. **Case 2 first.**
   - Run it with the gate (`RUN_CONTEXT_FILE_PROCESS_E2E=1`, `env -i`), with the server log kept.
   - Find out whether migration `20260926_team_context_file_execution_locators_v1` runs on this trace at all: its record, its log, and the trace's `media.images` after a normal start.
   - Then tell (A) from (B):
     - **(A)** the migration does not convert the old locator in a Team member's trace on the current model (since which commit?). That is a product matter: report it at once to me, as urgent, with evidence. Do not build a fix; I design it (see the risk note).
     - **(B)** the migration converts it, but through code the wrapper does not patch (another path or module instance of the frozen writer). Make the wrapper patch the writer the migration really uses, so the crash is injected. Then the resume half runs and must pass.
   - Bisect between the suite's last green (`5b943f62ed`, 2026-11-01, or its creating ticket) and the base.
2. **Case 1.** Bring the setup to the current model: a retained task is a run of its own; no `taskExecutions`. Keep every assertion about conversion and serving files. Name the commit (autobyteus-461's merge `d5d4fc7c81` is the suspect).
3. **FU-707-03.** Remove the two lines; use `serverDatabasePath` if a path is needed.

## Change Scope

- **Changed:** `tests/e2e/runtime/context-file-storage-runtime.e2e.test.ts`, `tests/e2e/helpers/context-file-process-fixture.ts`, `tests/e2e/token-usage/token-usage-ledger-provider-semantics.e2e.test.ts`.
- **Not changed:** a released migration; project rule files.
