# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/module-dependency-r8-devkit-close-timeout/requirements-doc.md` (SR-001, Approved)
- Upstream Investigation Notes: `tickets/in-progress/module-dependency-r8-devkit-close-timeout/investigation-notes.md` (E1–E8)
- Upstream Solution Revision Record: `tickets/in-progress/module-dependency-r8-devkit-close-timeout/solution-revision-record.md`
- Reviewed Design Spec: `tickets/in-progress/module-dependency-r8-devkit-close-timeout/design-spec.md` (SR-002, commit `9a4c68875d`)
- Supplemental Task Artifacts Reviewed: `solution-handoff.md`, `follow-ups.md` (none yet), `evidence/SD-01-split-experiment-cycle-check.log`
- Relevant Solution Revision IDs: SR-001, SR-002
- Architecture Review Revision Record: `tickets/in-progress/module-dependency-r8-devkit-close-timeout/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1
- Trigger: Architecture Design Complete. Task autobyteus-101 (Task 98 Round 8), Small/Low, reviewed under the standing user rule DEC-004.
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Current-State Evidence Basis:
  - base `origin/personal` `0de9c32a7c`;
  - worktree `/home/autobyteus/workspace/.codex/worktrees/module-dependency-r8-devkit-close-timeout`, HEAD `9a4c68875d` (ticket documents only);
  - K = `autobyteus-application-devkit`.

## Routing Classification Review

- Task size: `Small`
- Architectural risk: `Low`
- Classification rationale reviewed: 27 lines move verbatim, two import edits and direct tests. No public API, build, gate or data change.
- Independent Architecture Review required by the classification: `No` by size and risk, `Yes` by DEC-004. This is not a routing inconsistency.
- Classification evidence or correction required: none.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood:
  - REQ-001: the primitive is defined once, in an import-free `engine/` module; `engine/` imports nothing from `development/`.
  - REQ-002: `development ↔ engine` is removed at D1–D3, with 0 new pairs.
  - REQ-003: identical behavior, meaning the same default, error class and name, message, force-kill, pass-through of other errors, and timer clearing.
- Relevant existing behavior confirmed:
  - `K/src/development/development-process-lifetime.ts:1–27`: `ProcessShutdownTimeoutError` and `closeWithinTimeout`, with no imports. A `Promise.race` with a timer cleared in `finally`.
  - `:29–66`: `ignoreOutputErrors` and `waitForDevelopmentShutdown`, the development policy for SIGINT, SIGTERM, SIGHUP and terminal write errors.
  - `K/src/engine/autobyteus-engine-controller.ts:4–7` is the only `engine/ → development/` import (`git grep` over `src/engine`). It is used in `stopNow` (`:257–268`): on `ProcessShutdownTimeoutError` it logs and sends SIGKILL; other errors are rethrown.
  - `waitForDevelopmentShutdown`'s users (`commands/start.ts`, `development/*-session.ts`, `tests/helpers/engine-host-parent.mjs` via `dist/development/…`) are unaffected.
- Scope guardrail confirmed:
  - In scope: the new module, two import edits and the tests.
  - Out of scope: `waitForDevelopmentShutdown`, exports, version, publish and tag, and rule files. `DESIGN.md:504` concerns the shutdown, which stays where it is.
- Every prospective blocking `Design Impact` finding is traceable: `Yes` (none raised).
- Remaining material ambiguity: none.

| UC ID | UC Status | Design Alignment | Trigger / Evidence | Spines Coherent | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | Pass | Pass (E1, E4, E5) | Pass (DS-001) | Confirmed | None |
| UC-002 | Refactored | Pass | Pass (`engine.test.mjs:239`) | Pass (DS-002) | Confirmed | None |
| UC-003 | Refactored | Pass | Pass (helpers and pty paths) | Pass (DS-003) | Confirmed | None |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status/Approval | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/SD-01-split-experiment-cycle-check.log` | Pass | Pass (E5) | Pass | Pass. My `--ticket` run at `9a4c68875d` reproduces its base side: devkit `src` 12/29/2 at each depth; totals 94/229/263. | Pass | None |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | design-spec | None |
| Root cause explicit | Pass | Cause L: a generic primitive sits in the policy file of the upper folder | None |
| Decision explicit | Pass | Split at line 27; the primitive goes to the lower side | None |
| Decision supported | Pass | E1–E5 | None |

## Data Contract Verdict

`N/A`.

## Persisted-Data Transition Verdict

`N/A`.

## Spine Inventory Verdict

| Spine ID | Readable | Narrative | Facade vs Owner | Naming | One Owner Per Node | Off-Spine Off Main | Secondary Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 (direction) | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |
| DS-002 (engine stop → budget → force-kill) | Pass | Pass | N/A | Pass | Pass (the controller decides force-kill; the primitive only times) | Pass | N/A | Pass |
| DS-003 (signal → development shutdown → budget → exit) | Pass | Pass | N/A | Pass | Pass (development decides exit(1) and signal handling) | Pass | N/A | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Point Clear | Internals Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `engine/close-within-timeout.ts` | Pass | Pass | Pass. No re-export from `development`, so there is one home. | Pass | It is not in the package `exports`, and `src/index.ts` exports neither folder (E6). |

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked | Decision Sound | New Piece Justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| A home for a generic close budget below both users | Pass | Pass | Pass (a new file, by moving the code, not copying it) | Pass | I checked the devkit's folders. None is a generic lower-level module that both `development` and `engine` already import. `engine/` imports nothing else, so after the change it is a leaf folder, and `development` and `commands` already depend on it (E4). A new `process/` or `common/` folder is rightly rejected. |

## Ownership Overlap Verdict

| Item | Owners (`path:line`) | Design's Verdict | Holds Against The Code? | Problem It Causes, If Any |
| --- | --- | --- | --- | --- |
| Close-within-budget primitive | `development-process-lifetime.ts:1–27` only | One owner, moved to `engine/` | Pass. Its only users are the two files (E3). | None |
| Shutdown policy (signals, terminal, exit) | `development-process-lifetime.ts:29–66` | Stays with `development` | Pass. The engine needs none of it; its force-kill policy lives in the controller. | None |

The split line at 27 is right. Lines 1–27 decide nothing about signals, logging or exit: they only race a close against a timer and raise one typed error. Each caller decides what a timeout means: the engine logs and force-kills, development prints and exits(1). That is exactly the boundary between a mechanism and its two policies (DEC-002).

## Dependency Graph Verdict

Module graph of the current code: `node scripts/module-cycles/check.mjs --ticket`, which I ran at `9a4c68875d` after `corepack pnpm install --frozen-lockfile --ignore-scripts`. Devkit `src` is 12/29/2 at D1–D3; totals 94/229/263; 0 new; exit 0. This equals SD-01's base.

SD-01 measured the actual split: devkit 12/29/2 → 12/28/1 at each depth. Exactly `development ↔ engine` is gone at D1, D2 and D3, with 0 new pairs.

This also follows from the structure:
- The new module imports nothing.
- `engine/`'s only cross-folder import was the one being removed, so `engine/` becomes a leaf folder.
- `development → engine` already existed (`standalone-development-session.ts:2`).

The planned graph is explicit: `Pass`. It says `engine/` imports nothing from `development/`, and the new module imports nothing.

| Common Dependency Break | Adds/Extends | Evidence | Ownership Cause / Move | Verdict |
| --- | --- | --- | --- | --- |
| Cycle between modules | No (removes one at D1–D3) | SD-01; my baseline run | Cause L: the mechanism sat in the upper folder's policy file and moves to the lower side | Pass |
| Back-edge against a spine | No (removes `engine → development`) | E1 | Same | Pass |
| Shared/lower depending on higher | No (removes it) | — | — | Pass |
| Boundary bypass | No | — | — | Pass |
| Hidden dependency | No | Static imports | — | Pass |
| Unused or missing edge | No | — | — | Pass |

Import claims checked: "the only engine → development edge" (`git grep` over `src/engine`) and "lines 1–27 have no imports" (source). Result: `Pass`.

Rule 12: not triggered. There is no script, tsconfig or cross-package import change, and the devkit `test` script already builds `dist` before running. `Pass`.

## Interface Boundary Verdict

| Interface | Subject | Singular | Identity Shape | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `closeWithinTimeout(close, label, timeoutMs = 15_000)`, `ProcessShutdownTimeoutError`, both unchanged | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `N/A`.

## Subsystem / Capability-Area Allocation Verdict

| Area | Allocation | Reuse/Create | Supports Spines | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `K/src/engine` | Pass | Move, no copy | Pass | Pass | |

## Reusable Owned Structures Verdict

`N/A`.

## Shared Structure Tightness Verdict

`N/A`. Principle 9: `Pass` (the file is named after its function).

## File Responsibility Mapping Verdict

| File | Singular | Matches Owner | Re-tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `engine/close-within-timeout.ts` (new) | Pass | Pass | N/A | Pass | |
| `development/development-process-lifetime.ts` | Pass (now only the shutdown policy) | Pass | Pass | Pass | |
| `engine/autobyteus-engine-controller.ts` | Pass | Pass | N/A | Pass | Import path only |
| Test file (DEC-003) | Pass | Pass | N/A | Pass | DEC-003 and AC-003 require a file the `test` script already runs, or a new file added to it. `tests/autobyteus-engine.test.mjs` is the natural home: it is listed in the script and is where the controller's timeout path is already tested (`:239`). The design leaves the exact file to implementation, which is fine because either choice is checked by the script listing. |

## Subsystem / Folder / File Placement Verdict

| Path | Clear | Folder Matches | Mixed/Over-split Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `development-process-lifetime.ts:1–27` → `engine/close-within-timeout.ts` | Pass | Pass | Low | Pass | |

## Removal / Decommission Completeness Verdict

| Item | Named | Replacement | Scope Explicit | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Lines 1–27 in `development-process-lifetime.ts` | Pass | Pass | Pass | Pass | No re-export. A re-export was rejected, and nothing outside needs one (E6). |

## Legacy / Backward-Compatibility Verdict

| Area | Compat Path | Clean Cut | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Old import location | No | Pass | Pass | |

## Change / Refactor Safety Verdict

| Area | Realistic | Temporary Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| New module → trim and import → engine import → tests (also run against the base module) → gates | Pass | Pass (none) | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed | Present | Bad Shape | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Import line | Yes | Pass | Pass (re-export; whole-file move; `process/` folder) | Pass | |

## Design Walk Verdict

`Pass`. My walk:
- **UC-002, engine stop past its budget:** the same race produces the same error class and message, and the controller logs "… It was force-stopped." and sends SIGKILL (`engine.test.mjs:239`).
- **UC-003, Ctrl-C in `dev`:** `waitForDevelopmentShutdown` (unchanged, same file) calls the primitive with its own budget; on timeout it prints the message and calls `exit(1)`.
- **The new direct tests** pin what was not pinned before: no timer left pending after a fast close (thanks to `finally clearTimeout`), other errors passed through as the same object, the error `name`, and the 15 000 default with no 15 s wait. All of these match the source exactly.
- **Graph:** `development ↔ engine` is gone at D1–D3.

## Material Premise Validation

None.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`.

## Findings

None.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | N/A (no data) | — |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 10 | — |

Overall: **10.0 / 10** (10 applicable categories).

## Classification

N/A (Pass).

## Recommended Recipient

`/implementation_engineer`. An independent code review is required before merge (DEC-004). An informational note goes to `/solution_designer`.

## Residual Risks

- **The devkit's other remaining pair (observation only).** `development ↔ standalone` remains: `development/standalone-development-session.ts:10` → `standalone/standalone-application-target.ts`, and `standalone-application-target.ts:2` → `development/application-development-project-state.js`, a type import. This is outside this round, and the plan's later cuts can take it. It is not a finding and not a new follow-up unless the Solution Designer finds it untracked.
- **The `test` script runs a fixed list of files.** If the new tests go into a new file, that file must be added to the list. AC-003 already requires this.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10.0/10; no category below 10
- Notes:
  - DEC-002 (split at line 27, home `engine/`) separates the mechanism from both shutdown policies and makes `engine/` a leaf folder.
  - DEC-003 is sound; the suggested file is `tests/autobyteus-engine.test.mjs`.
