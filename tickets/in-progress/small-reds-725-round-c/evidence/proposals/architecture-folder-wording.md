# Proposal: run `tests/architecture` after any server `src` change (for the one founder question at the end of autobyteus-725)

Author: delivery engineer, autobyteus-725 Round C, 2026-12-03. A proposal only: no rule file is changed (DEC-B1; Round C
requirements REQ-C7, DEC-D5). `TESTING.md` is owned and changed by its owner (API/E2E) after the founder decides.

## Why

autobyteus-688 Part B merged into `personal` with `tests/architecture/application-framework-boundaries.test.ts` red: a new
`src` file (`agent-run-follower.ts`) called `getAgentRunService`, and the guard approves its importers by a list of paths.
688's delivery chose its reruns by import (its group 4 ran only `tests/architecture/node-access-boundaries.test.ts`). These
guards read source text by path, so no import-based selection reaches them: a new importer or call passes every other
test and turns a guard red only on `personal` (found by the PM on 2026-12-04, fixed here as D5).

`TESTING.md` says only (line 119-124): "Tests under `autobyteus-server-ts/tests/architecture/` read source text by path, so
moving, renaming or splitting a source file marks them **Rerun**". An added file or an added call is not named.

The folder is cheap: 14 files, 73 tests, 33 to 36 s at a 1-minute load of 18 to 45 (`evidence/api/API-03-architecture.log`,
`evidence/D5/IMP-D5-01-architecture-folder.log`).

## Proposed wording (exact text)

In "Cheap gates and whole suites" (the paragraph beginning "**Cheap gates** (after every change and every merge)"), add
this sentence after the `pnpm check:contract-dist` clause:

> `pnpm -C autobyteus-server-ts exec vitest run tests/architecture` when `autobyteus-server-ts/src` changed on either
> side. Its guards read source text by path (a list of approved importers, a scan for forbidden calls), so no rerun
> chosen by imports reaches them, and an added file or an added call can turn one red without touching any other test.

And in "Rerun by impact", change the sentence at line 122-124 from "... so moving, renaming or splitting a source file marks
them **Rerun**, even when no behavior changed." to:

> ... so adding, moving, renaming or splitting a source file, or adding a call a guard scans for, marks them **Rerun**,
> even when no behavior changed.

## Option not recommended

Selecting the architecture guards by the changed paths (a path-to-guard map) would need a map nobody keeps current; the
whole folder takes about half a minute, so it is simpler to run it all.
