# Round 11 · The server's node visibility stops importing the settings service

## Document Status

- Status: **Approved** (SR-001, 2026-12-14). Approved by the Solution Designer within the user's direction (DEC-001); the user is informed.
- Task **autobyteus-106** (part of autobyteus-98). Base origin/personal `5b7bc71aea`.
- Evidence: investigation-notes.md E1–E7.

## Problem And Desired Outcome

`NodeVisibility` (whether other nodes may find this node) needs two settings methods, but names the whole `ServerSettingsService` type to describe them (E1, E2). The settings service imports the visibility setting keys from private-network, as it does for other features (E3). The type import makes private-network ↔ services a two-way pair (E5).

Desired: private-network imports nothing from services; the composition passes what it passes today; behavior identical; the pair disappears at depths 1–3 with none added.

## Stakeholders, Actors And Outcomes

- Server maintainers: one-way layering between features and the settings service.
- Node owners: no change in visibility behavior.

## Use Cases

| ID | Kind · status | Actor and trigger | Current behavior (evidence) | Desired | Validity · basis |
| --- | --- | --- | --- | --- | --- |
| UC-001 | Structure · Changed | Maintainer follows server folder dependencies | private-network → services (type, E1); services → private-network (E3) | private-network → nothing in services; pair removed at D1–D3; none added | Supported Normal Scenario · 106 done-when |
| UC-002 | System · Refactored | Owner reads visibility | `state()`: both off unless the stored setting is true (E1, E6) | Identical | Supported Normal Scenario · E6 |
| UC-003 | System · Refactored | Owner changes visibility | `set()`: local on refused with `LOCAL_NETWORK_NOT_ALLOWED` while not allowed; only booleans written; `changed` told the new state (E1, E6) | Identical | Supported Normal Scenario · E6 |

### Rejected Or Unclear Scenarios

- Moving the setting keys into services: the settings service collects keys from features (E3); moving them would break that pattern.

## Scope Guardrail (Mandatory)

### In Scope

- NodeVisibility's settings input type in `private-network/node-visibility.ts` (removing the import); direct tests.

### Out Of Scope

- The composition, the settings service, the setting keys, GraphQL, docs, rule files, publish, version or tag; any run against the user's node or real data.

### Non-Goals

- Restructuring how settings are read or stored.

### Preserved Behavior Boundary

- Same defaults, keys, refusal (code, message, timing), writes, `changed` call and frozen state.

### Prerequisites

- None.

### Review Authority

- Standing user rule (DEC-004): architecture review and independent code review.

## Requirements

| ID | Use cases | Requirement | Basis |
| --- | --- | --- | --- |
| REQ-001 | UC-001 | `private-network/` imports nothing from `services/`, including type imports. NodeVisibility's `settings` input is a type defined in node-visibility.ts listing only `getBooleanSetting(key: string): boolean \| null` and `setBooleanSetting(key: string, enabled: boolean): void`. The composition keeps passing the server settings service unedited; no other file changes behavior. | E1–E4 · DEC-002 |
| REQ-002 | UC-001 | The 98 module-cycle check shows private-network ↔ services removed at depths 1, 2 and 3 and no pair added. | E5 |
| REQ-003 | UC-002, UC-003 | Behavior identical, with direct tests where the existing ones don't cover it. | E6 |

## Acceptance Criteria

| ID | Requirement · use case | Condition → expected outcome | Verification intent |
| --- | --- | --- | --- |
| AC-001 | REQ-001 · UC-001 | `git grep -n -E "from ['\"](\.\./)+services/" -- autobyteus-server-ts/src/private-network` finds nothing. The diff under `autobyteus-server-ts/src` touches only `private-network/node-visibility.ts`, and only the import and the `settings` type. The server typecheck passes (production 0 errors; test-file errors at baseline), showing the composition and tests still fit. | Source inspection, typecheck |
| AC-002 | REQ-002 · UC-001 | `pnpm check:module-cycles --ticket` (and strict on the integrated merge): private-network ↔ services gone at D1–D3, 0 new, no finding; compared with evidence/SD-01. | Graph check |
| AC-003 | REQ-003 · UC-002, UC-003 | The existing private-network unit tests pass unchanged (node-info :33, :42; local-network :168; and the rest of `tests/unit/private-network`). New direct NodeVisibility tests in `tests/unit/private-network/node-info.test.ts`, with a plain settings store: (a) a stored `null` reads as off, and `state()` returns a frozen object; (b) `set({ privateNetwork: null, localNetwork: undefined })` writes nothing and still calls `changed` with the unchanged state; (c) a refused local switch writes nothing (also not a private switch given in the same call) and does not call `changed`; (d) turning only the private switch on does not call `localNetworkAllowed`. Each also passes against the base's module (recorded). | Unit tests; base parity run |
| AC-004 | REQ-001–003 | No package.json version, publish or tag change; docs/modules/private_network.md stays true (no edit); nothing runs against the user's node or real data. | Gates, doc check |

## UI, Interaction, And Experience Requirements

- None.

## Quality And Non-Functional Requirements

- private-network stays free of services imports.

## Data Continuity And Acceptable Loss

- The stored switches are untouched; zero loss.

## External Contracts And Dependencies

- GraphQL `nodeVisibility` / `setNodeVisibility` unchanged.

## Supplemental Artifacts

None.

## Assumptions

- None beyond E5.

## Decisions

| ID | Reasoning and decision | Owner · status |
| --- | --- | --- |
| DEC-001 | User, 2026-12-14: "Next round please", within "you decide … slowly and steady". analysis rank 4 type-only leaves; the smallest server pair. Task autobyteus-106's done-when and constraints adopted verbatim. No release, publish, version or tag. | User; Task 106 · Decided |
| DEC-002 | Narrow the input (as in Round 9) rather than move the setting keys: services collecting feature keys is the established direction (E3); NodeVisibility depends only on what it calls. | Solution Designer · Decided |
| DEC-003 | Direct tests go into `tests/unit/private-network/node-info.test.ts`, next to the existing NodeVisibility cases. | Solution Designer · Decided |
| DEC-004 | Standing user rule: architecture review and code review, "no matter how small". | User · Applies |
| DEC-005 | Standing user rule: finalize without asking once reviews and validation pass; no release. Per Task 106: re-fetch before the merge; tell the Project Task Manager the merge commit. | User; Task 106 · Applies |

## Traceability

UC-001 → REQ-001, REQ-002 → AC-001, AC-002; UC-002/003 → REQ-003 → AC-003; all → AC-004.

## Architecture Phase Input

- DEC-002, DEC-003, E5 (measured).

## Readiness Check

### Content Ready For Approval

- Effect measured; callers, tests and docs mapped.

### Approved Basis Ready For Design

- Yes. SR-001.
