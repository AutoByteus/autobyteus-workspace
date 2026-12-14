# Round 8 · The devkit engine stops importing development

## Document Status

- Status: **Approved** (SR-001, 2026-12-14). Approved by the Solution Designer within the user's direction (DEC-001); the user is informed.
- Task **autobyteus-101** (part of autobyteus-98). Source: analysis rank 4, "devkit process lifetime". Base origin/personal `0de9c32a7c`.
- Evidence: investigation-notes.md E1–E8.

## Problem And Desired Outcome

In the application devkit, the development folder uses the engine, but the engine controller reaches back into development for one generic primitive: close something within a time budget, or fail with `ProcessShutdownTimeoutError` (E1, E2). That single import makes development ↔ engine a two-way pair at every depth (E5).

Desired: the primitive lives in a leaf under engine/; the engine imports nothing from development; development imports the primitive from engine; behavior is identical; the pair disappears at depths 1–3 with none added.

## Stakeholders, Actors And Outcomes

- Devkit maintainers: one-way layering between development sessions and the engine.
- Application developers using `autobyteus-app dev` / `start`: no change.

## Use Cases

| ID | Kind · status | Actor and trigger | Current behavior (evidence) | Desired | Validity · basis |
| --- | --- | --- | --- | --- | --- |
| UC-001 | Structure · Changed | Maintainer follows devkit folder dependencies | engine → development (E1); development → engine (E4) | engine → nothing in development; pair removed at D1–D3; none added | Supported Normal Scenario · 98 rank 4; 101 done-when |
| UC-002 | System · Refactored | The engine is stopped and does not end in time | `closeWithinTimeout` rejects with `ProcessShutdownTimeoutError`; the controller logs "… did not close within Nms. It was force-stopped." and SIGKILLs (E1, E7) | Identical | Supported Normal Scenario · E7 |
| UC-003 | System · Refactored | A developer stops `dev`/`start` with Ctrl-C, SIGTERM or terminal close | `waitForDevelopmentShutdown` closes within its budget via the primitive (E2) | Identical | Supported Normal Scenario · E3 |

### Rejected Or Unclear Scenarios

- Moving the whole development-process-lifetime.ts: its development shutdown (signals, terminal) is development policy, not the engine's (E2, E8).
- Rank 4's core endpoint leaf: a later round (E-notes "Initial Request").

## Scope Guardrail (Mandatory)

### In Scope

- New K/src/engine/close-within-timeout.ts with lines 1–27 of development-process-lifetime.ts, verbatim; the two import edits; direct tests of the primitive.

### Out Of Scope

- Any behavior, message, default or signal change; `waitForDevelopmentShutdown`; public exports; rule files (DESIGN.md:504 stays true); devkit publish, version or tag (Task 101 constraint).

### Non-Goals

- A generic shared folder; renaming the primitive.

### Preserved Behavior Boundary

- Same timeout default (15 000 ms), error class and name, message text, force-kill path and rethrow of other errors.

### Prerequisites

- None.

### Review Authority

- Standing user rule (DEC-004): architecture review and independent code review.

## Requirements

| ID | Use cases | Requirement | Basis |
| --- | --- | --- | --- |
| REQ-001 | UC-001 | `closeWithinTimeout` and `ProcessShutdownTimeoutError` are defined once, in an import-free module under K/src/engine/. engine/ imports nothing from development/. development-process-lifetime.ts imports the primitive from engine. No other file changes behavior; no copy remains. | E1–E4 · DEC-002 |
| REQ-002 | UC-001 | The 98 module-cycle check shows development ↔ engine removed at depths 1, 2 and 3 and no pair added. | E5 |
| REQ-003 | UC-002, UC-003 | Behavior is identical: timeout default, error class and name, message, force-kill path, pass-through of other close errors, and the timer cleared after close. | E2, E7 |

## Acceptance Criteria

| ID | Requirement · use case | Condition → expected outcome | Verification intent |
| --- | --- | --- | --- |
| AC-001 | REQ-001 · UC-001 | `git grep "from '../development/" -- autobyteus-application-devkit/src/engine` finds nothing. The new module has no import statements and its text equals the old lines 1–27. development-process-lifetime.ts imports both names from `../engine/close-within-timeout.js` and no longer defines them. `git grep` finds one definition of each name. | Source inspection |
| AC-002 | REQ-002 · UC-001 | `pnpm check:module-cycles --ticket` (and strict on the integrated merge): development ↔ engine gone at D1–D3, 0 new, no finding; compared with evidence/SD-01. | Graph check |
| AC-003 | REQ-003 · UC-002, UC-003 | The devkit `test` script passes unchanged, including autobyteus-engine.test.mjs:239 (400 ms force-stop) and autobyteus-cli-engine.test.mjs:306 (15000 ms default). New direct tests of the moved primitive, in a file the `test` script already runs: (a) a close that resolves in time resolves, and no timer remains pending; (b) a close that does not finish rejects with `ProcessShutdownTimeoutError`, `name` `'ProcessShutdownTimeoutError'`, message `<label> did not close within <ms>ms.`; (c) a close that rejects with another error rejects with that same error object, not wrapped; (d) omitted `timeoutMs` uses 15 000 (shown without waiting 15 s, for example with mock timers or by checking the error message produced by an injected timer). Each also passes against the base's module (recorded). | Devkit tests; base parity run |
| AC-004 | REQ-001–003 | Devkit build and type check pass; server and web typechecks unchanged; DESIGN.md:504 still true (no edit); no package.json version, publish or tag change. | Gates, doc check |

## UI, Interaction, And Experience Requirements

- None (CLI output identical).

## Quality And Non-Functional Requirements

- The new module stays import-free.

## Data Continuity And Acceptable Loss

Not applicable.

## External Contracts And Dependencies

- Published devkit API unchanged (E6).

## Supplemental Artifacts

None.

## Assumptions

- None beyond E5's measurement.

## Decisions

| ID | Reasoning and decision | Owner · status |
| --- | --- | --- |
| DEC-001 | User, 2026-12-14: "you decide … follow the same approach and do it slowly and steady". Rank 4's devkit process-lifetime leaf chosen as the smallest remaining rank-4 cut. Task autobyteus-101's done-when and constraints adopted verbatim. No release, publish, version or tag. | User; Task 101 · Decided |
| DEC-002 | Home `engine/close-within-timeout.ts`: engine is the lower side (E4), the primitive is generic and the engine uses it for its own stop. Only lines 1–27 move; the development shutdown stays (E2, E8). Name follows the function. | Solution Designer · Decided |
| DEC-003 | New tests go into an existing, script-listed devkit test file (or a new file plus its `test`-script entry), importing the built module, so no catalog or script drift. | Solution Designer · Decided |
| DEC-004 | Standing user rule: architecture review and code review, "no matter how small". | User · Applies |
| DEC-005 | Standing user rule: finalize without asking once reviews and validation pass; no release. Per Task 101: re-fetch before the merge; tell the Project Task Manager the merge commit. | User; Task 101 · Applies |

## Traceability

UC-001 → REQ-001, REQ-002 → AC-001, AC-002; UC-002/003 → REQ-003 → AC-003; all → AC-004.

## Architecture Phase Input

- Home and split line (DEC-002); test placement (DEC-003); measured effect (E5).

## Readiness Check

### Content Ready For Approval

- Effect measured; users and coverage mapped; public surface checked.

### Approved Basis Ready For Design

- Yes. SR-001.
