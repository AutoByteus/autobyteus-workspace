# Round 9 · The devkit standalone target stops importing development

## Document Status

- Status: **Approved** (SR-001, 2026-12-14). Approved by the Solution Designer within the user's direction (DEC-001); the user is informed.
- Task **autobyteus-103** (part of autobyteus-98). Base origin/personal `2bd95c6998`.
- Evidence: investigation-notes.md E1–E8.

## Problem And Desired Outcome

The standalone target resolver (which package and data dir `start`, `config` and `dev` work on) types its input with development's `ApplicationDevelopmentProjectState`, though it reads only the manifest id and the output package root (E1, E2). Development's standalone session calls the resolver (E3). The type import makes development ↔ standalone the devkit's last two-way folder pair (E5).

Desired: standalone imports nothing from development; callers pass what they pass today; behavior identical; the pair disappears at depths 1–3 with none added, which leaves the devkit with no reciprocal folder pair.

## Stakeholders, Actors And Outcomes

- Devkit maintainers: one-way layering; the resolver states what it needs.
- Application developers using `autobyteus-app start`, `config`, `dev`: no change.

## Use Cases

| ID | Kind · status | Actor and trigger | Current behavior (evidence) | Desired | Validity · basis |
| --- | --- | --- | --- | --- | --- |
| UC-001 | Structure · Changed | Maintainer follows devkit folder dependencies | standalone → development (type, E1); development → standalone (E3) | standalone → nothing in development; pair removed at D1–D3; none added | Supported Normal Scenario · 103 done-when |
| UC-002 | System · Refactored | `autobyteus-app start` / `config` (no `--dev`) | packageRoot = `--package-root` or the state's output package root; appDataDir = `--data-dir` or `<project>/.autobyteus/standalone-data`; id = manifest id (E2, E6) | Identical | Supported Normal Scenario · E6 |
| UC-003 | System · Refactored | `autobyteus-app dev` / `config --dev` | `<project>/.autobyteus/dev/package` and `/dev/data`; id = manifest id; with `--package-root` or `--data-dir` → "--dev cannot be combined with --package-root or --data-dir." (E2, E6) | Identical | Supported Normal Scenario · E6 |

### Rejected Or Unclear Scenarios

- Moving `ApplicationDevelopmentProjectState` out of development: larger (5 importers, a test path) for the same pair (E4). Not needed this round.

## Scope Guardrail (Mandatory)

### In Scope

- The resolver's `state` input type in `standalone/standalone-application-target.ts` (removing the import); direct resolver tests.

### Out Of Scope

- Any change to callers, paths, flags, messages or the project-state module; public exports; rule files; devkit publish, version or tag (Task 103 constraint); the `.tmp-tests` fix (autobyteus-49).

### Non-Goals

- Restructuring how project state is resolved or shared.

### Preserved Behavior Boundary

- Same packageRoot, appDataDir and localApplicationId for start and dev, same overrides and relative-path resolution, same refusal message, frozen result.

### Prerequisites

- None.

### Review Authority

- Standing user rule (DEC-004): architecture review and independent code review.

## Requirements

| ID | Use cases | Requirement | Basis |
| --- | --- | --- | --- |
| REQ-001 | UC-001 | `standalone/` imports nothing from `development/`, including type imports. The resolver's `state` input is a type owned by the standalone module and lists only what it reads (`manifest.id`, `outputPackageRoot`). The three callers are not edited and still pass the project state they resolve. No other file changes behavior. | E1–E3 · DEC-002 |
| REQ-002 | UC-001 | The 98 module-cycle check shows development ↔ standalone removed at depths 1, 2 and 3 and no pair added. | E5 |
| REQ-003 | UC-002, UC-003 | Resolver behavior identical in both modes, with direct tests where the existing ones don't cover it. | E2, E6 |

## Acceptance Criteria

| ID | Requirement · use case | Condition → expected outcome | Verification intent |
| --- | --- | --- | --- |
| AC-001 | REQ-001 · UC-001 | `git grep -n "development/" -- autobyteus-application-devkit/src/standalone` finds nothing. The diff under `src/` touches only `standalone/standalone-application-target.ts`, and only its import and the `state` input type (plus a comment if any). `commands/start.ts`, `commands/config.ts`, `development/standalone-development-session.ts` are unchanged and the devkit build (tsc) passes, showing they still type-check. | Source inspection, build |
| AC-002 | REQ-002 · UC-001 | `pnpm check:module-cycles --ticket` (and strict on the integrated merge), run before the devkit tests or with `.tmp-tests/` removed: development ↔ standalone gone at D1–D3, 0 new, no finding; compared with evidence/SD-01. | Graph check |
| AC-003 | REQ-003 · UC-002, UC-003 | K's `test` script passes. New direct resolver tests in a file the `test` script already runs, importing the built module and passing a plain object state (`{ manifest: { id }, outputPackageRoot }`): (a) start, no overrides → packageRoot = resolved `outputPackageRoot`, appDataDir = `<projectRoot>/.autobyteus/standalone-data`, localApplicationId = id; (b) start with `packageRoot` and `dataDir` → those, resolved to absolute (a relative one resolved against the process's working directory); (c) dev → `<projectRoot>/.autobyteus/dev/package` and `/dev/data`, id; (d) dev with `packageRoot` only, and with `dataDir` only → throws `--dev cannot be combined with --package-root or --data-dir.`; (e) the result is frozen. Each also passes against the base's module (recorded). `test:engine-config` (application-config-command :188 etc.) passes too, or, if it cannot run, the run is recorded with the reason. | Devkit tests; base parity run |
| AC-004 | REQ-001–003 | Devkit build passes; no package.json version, publish or tag change; no doc names the module (E8), so no doc edit; GLOSSARY.md:545 and K/README.md:72 stay true. | Gates, doc check |

## UI, Interaction, And Experience Requirements

- None.

## Quality And Non-Functional Requirements

- The standalone module stays free of development imports.

## Data Continuity And Acceptable Loss

Not applicable.

## External Contracts And Dependencies

- Published devkit API unchanged (E7).

## Supplemental Artifacts

None.

## Assumptions

- None beyond E5.

## Decisions

| ID | Reasoning and decision | Owner · status |
| --- | --- | --- |
| DEC-001 | User, 2026-12-14: "Next round please", within "you decide … slowly and steady". The devkit's last pair (Round 8 ARCH-REV observation). Task autobyteus-103's done-when and constraints adopted verbatim. No release, publish, version or tag. | User; Task 103 · Decided |
| DEC-002 | Narrow the input rather than move the project-state type: the resolver depends only on the two facts it reads, owned where it is used; callers stay assignable structurally (E2–E4). | Solution Designer · Decided |
| DEC-003 | Direct tests go into `tests/application-devkit.test.mjs` (script-listed), importing the built module. | Solution Designer · Decided |
| DEC-004 | Standing user rule: architecture review and code review, "no matter how small". | User · Applies |
| DEC-005 | Standing user rule: finalize without asking once reviews and validation pass; no release. Per Task 103: re-fetch before the merge; tell the Project Task Manager the merge commit. | User; Task 103 · Applies |

## Traceability

UC-001 → REQ-001, REQ-002 → AC-001, AC-002; UC-002/003 → REQ-003 → AC-003; all → AC-004.

## Architecture Phase Input

- DEC-002 (narrow input), DEC-003 (test placement), E5 (measured).

## Readiness Check

### Content Ready For Approval

- Effect measured; callers and coverage mapped; public surface checked.

### Approved Basis Ready For Design

- Yes. SR-001.
