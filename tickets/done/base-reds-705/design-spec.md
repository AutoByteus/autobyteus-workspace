# Design Spec

## Basis

`requirements-doc.md` SR-001 and `investigation-notes.md`.

## Task Size And Architectural Risk

- `task_size`: **Medium**. Three traces; one likely small product fix; probe or product fixes for two Team-row cases.
- `architectural_risk`: **Low**. These are fixes in existing owners. **Stop and report a Design Impact before building any product fix that is more than a small change in its owner** (for example, a change to how Team runs are listed).
- Route: **direct to implementation**.

## Design

1. **Reproduce first**, each case alone and in the whole probe, on an isolated instance with `env -i`.
2. **Bisect** each to the commit that turned it red, narrowing with `git log` of the code the case drives. Start from the case's last recorded green, in its own ticket's evidence.
3. **SIR-002 (likely product).** If the trailing newline comes from `removeEnvironmentAssignment` leaving the ending the append added, make removal the exact inverse of `upsertEnvironmentAssignment`'s append: when the removed line is the content's last line and has no line ending, also drop the preceding line's ending. Every other line keeps its own ending.
   - Red spec first (AC-002), then the fix. **Report it to me as an urgent product defect at once**, then continue.
   - If the cause is elsewhere (a fixture or another writer), say so with the evidence.
4. **DLP-006 and G5-001.** Find where the Team run's rows and row stop appearing. Check first whether they share one cause.
   - A product break: fix it in its owner if small, red test first, and report it urgent at once. Otherwise send a Design Impact.
   - A page changed on purpose: update the case and cite the change.

## Change Scope

- **Changed:** `autobyteus-server-ts/src/config/environment-assignment-lines.ts` (if confirmed) and its spec; the three case files or the product owners the traces name; specs.
- **Not changed:** project rule files.
