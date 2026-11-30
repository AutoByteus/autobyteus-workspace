# Requirements Document

## Document Status

- Status: `Approved` (Solution Designer within the direction; user informed in the Solution Designer's conversation, 2026-11-30)
- Current solution revision ID: `SR-001`
- Package identifier: `test-maintenance-546`
- Request / ticket: Project Task `autobyteus-546` (with the merged items of 573, 613, 625, 643, 442, 465, 637)
- Requested by: `/project_task_manager`
- Requirements owner: Solution Designer
- Date: 2026-11-30
- Approved by and reference: Solution Designer within the direction (the Task: "the fix is the test, not the product, unless a real defect shows (then say so before changing the product)"; items 7 and 11 are named as small product changes by the Task); the founder informed in my conversation.
- Supplements: `investigation-notes.md` (verification table), `evidence/SD-verify/`

## Problem And Desired Outcome

- Problem: server E2E suites, web probes and test tooling drift from the current product, so full runs are not green on the base and some probes crash or test removed shapes.
- Desired outcome: every open item either fixed (the test follows its owner's current behavior, or a real defect is fixed and reported) or proven already fixed and dropped, with proof lines; the full server E2E run of the named suites green on the base.

## Scope Guardrail (Mandatory)

### In-Scope Use Cases

| Use-Case ID | Use Case |
| --- | --- |
| UC-001 | An engineer runs the server E2E suites, web probes and specs on the base and they pass for the current product |
| UC-002 | A probe that fails stops its isolated instance and reports, never leaves a process behind |
| UC-003 | Test-only production surfaces are removed (DESIGN.md rule 11) |

### Out Of Scope

- New product behavior beyond items 7 and 11 (small, named by the Task) and any defect a round finds (reported before the product changes).
- Releases (only on the founder's word).

### Non-Goals

- Making load-only flakes impossible; the goal is a test that measures the right thing or labels the environment (TESTING.md).

### Preserved Behavior Boundary

All product behavior, except items 7 and 11 and any reported defect fix.

### Prerequisites

None.

### Review Authority

Every blocking finding must cite a REQ/AC here; new product behavior is a `Requirement Gap`.

## Requirements

| Requirement ID | Requirement | Items | Priority |
| --- | --- | --- | --- |
| REQ-001 | Items verified as already fixed are recorded with their proof and dropped | 500 FU-09 (all four), FU-12 (CPW, SM, configured-skill), FU-13 OT-2, 14, 16 | Must |
| REQ-002 | Each failing suite on the base passes for its owner's current behavior, or a real defect is fixed after being reported | FU-12 request-origin, OT-1 (new), RR-10/RR-11 (10) | Must |
| REQ-003 | Suites that fingerprint `memory/` exclude the derived `memory/episodic/`; TESTING.md says so | FU-13 | Must |
| REQ-004 | Load-sensitive tests use the shared load probe and limit, or measure the work itself, with the reason stated; root-only cases are labelled or skipped for root | FU-14, 3, 6 | Must |
| REQ-005 | Fixtures and assets follow the current registry and platform (AGY tool names; iOS 17 icon slots) | 9, 4 | Must |
| REQ-006 | Web probes read current shapes, stop their instance on a crash, and pass (or are retired when covered) | 2, 5, 12 (confirm), 13 | Must |
| REQ-007 | Startup migration E2E files use the faithful upgrade ledger, or record why an empty ledger models that release | 8 | Must |
| REQ-008 | Phone probe case IDs cannot collide between parallel tickets; the guard stays; TESTING.md has the rule | 17 | Must |
| REQ-009 | The test-only GraphQL fields `restoreAgentRun` and `agentRunCollaborationMemberProjection` are removed; their callers use product paths or service-level helpers; docs updated | 1 | Must (Round B) |
| REQ-010 | A Team view's accepted SEND_MESSAGE gets `AGENT_COMMAND_ACK` after its summary is recorded, as the Org stream does, and the client waits for it | 7 | Must (Round C, product) |
| REQ-011 | A Codex run that never had a turn starts a fresh thread at activation without the lost-session renewal line | 11 | Must (Round C, product; reproduce first) |
| REQ-012 | `task-copy-idle-lifetime` under load: cause found from the frame order and fixed by cause; the founder told which | 15 | Must (Round C) |
| REQ-014 | Opening a delegated Team copy's member loads its conversation once: one `GetTeamMemberRunProjection` and one `GetTeamMemberFileChanges` per open (large-runs-load-less; large-hub probe L-010) | FU-004 (found in Round A) | Must (Round C, product defect) |
| REQ-015 | The file-preview probe's journey opens the copy as its own Team run (resume config and member hydration since 461), and N-001..N-009 pass | 5 (rest of A13) | Must (Round B) |
| REQ-013 | Live Codex restart probes RUN-X-CODEX-TERM/KILL run on isolated data; pass or fail with evidence; a failure opens a bug Task | 18 | Should (Round C, last) |

## Acceptance Criteria

| AC ID | REQ | Expected Outcome | Verification |
| --- | --- | --- | --- |
| AC-001 | REQ-001 | Verification table with proof logs | `investigation-notes.md`, `evidence/SD-verify/` |
| AC-002 | REQ-002 | request-origin 11/11; open-task-tree OT-1..3 pass gated; RR-10/RR-11 pass (RR-11 with its base build or recorded as skipped with reason) | Run the files |
| AC-003 | REQ-003 | `standalone-unreadable-tree-containment` and OT-2 exclude `episodic/`; TESTING.md rule | Diff + run |
| AC-004 | REQ-004 | watcher and screenshot cases pass under synthetic load or label `ENVIRONMENT`/`INCONCLUSIVE` via the shared probe; root-only cases skip with a reason for uid 0 | Run under load |
| AC-005 | REQ-005 | `agy-tps-cli` lists the eight registry names; no `AGY_CAPSULE_TOOL_NOT_IN_REGISTRY` from it; `ios-icon:check` and the contract check green with iOS 17 slots | Run |
| AC-006 | REQ-006 | probes 2, 5, 12, 13 run to a result; a forced crash leaves no instance running | Run |
| AC-007 | REQ-007 | the 12 files use the ledger or carry the recorded reason; all pass | Run |
| AC-008 | REQ-008 | two IDs from different tickets cannot be equal by construction; guard still refuses a duplicate | Unit check of the guard + TESTING.md |
| AC-009..013 | REQ-009..013 | per their rounds' designs | Rounds B and C |

## Decisions

| Decision ID | Question | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- |
| DEC-001 | Rounds | Smallest and safest first: **Round A** test-only and probe items (REQ-001..008, items 2–6, 8–10, 12–14, 16, 17 and the 500 FUs); **Round B** item 1 (55 files) and the rest of A13 (REQ-015, DEC-006); **Round C** product items 7, 11, L-010 (REQ-014, DEC-005) and the live items 15, 18. Each round its own branch and delivery | Solution Designer | Decided |
| DEC-002 | FU-500-13: write a pending catalog refresh on stop? | The catalog is derived and the start pass rebuilds it by design; writing on stop adds shutdown work and a new failure point for no user gain. Keep `stop()` dropping the pending refresh; tests treat `memory/episodic/` as derived (REQ-003) | Solution Designer | Decided |
| DEC-003 | Items 7 and 11 change the product | The Task names both as small product changes and asks to say so in the report; both make existing behavior consistent (Team ACK as Org; no false "session lost" line); no visible new behavior | Solution Designer | Decided |
| DEC-005 | L-010: a Team copy's member opened on a fresh page loads its conversation twice (Round A, FU-004) | A real product defect against the one-projection-per-open requirement (large-runs-load-less), reproduced at load ~38; the Task allows fixing a real defect once said; it belongs with the other product items: **Round C** (REQ-014), cause first. Round A keeps L-010 failing (not loosened) and records it | Solution Designer | Decided 2026-11-30 |
| DEC-006 | A13: the file-preview probe needs its journey rebuilt (a copy opens as its own Team run since 461) | More than the three repairs Round A designed; the same area as item 1 (test callers to product paths): **Round B** (REQ-015). Round A keeps the fixture, tree-row and instance-stop repairs | Solution Designer | Decided 2026-11-30 |
| DEC-004 | The request-origin 403 and OT-1 | Unknown cause; Round A finds it first; if it is a product defect, the implementation reports it and the Solution Designer decides or asks before the product changes | Solution Designer | Decided |
