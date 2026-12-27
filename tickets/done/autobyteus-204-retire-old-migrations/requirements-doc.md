# Requirements Document — autobyteus-204: retire the old data migrations

## Document Status

- Status: `Approved`
- Current solution revision ID: SR-006
- Requested by: `/project_task_manager`, run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`
- Requirements owner: Solution Designer
- Date: 2026-12-27
- Approved by and reference: the user, in the Solution Designer conversation, 2026-12-27: "You will decide which version is the best. So then we will do this hard cut ... If you think of 5.14 is the best version, then let's go for it."
- Exact approved baseline: this document at SR-002, plus REQ-007 and AC-009, a test repair the Task gained on 2026-12-27 (Task comment of `/project_task_manager`; approved by the Solution Designer within the direction, no product behavior changes)
- Behavior-defining supplements: None

## Problem And Desired Outcome

- Problem: about 75,000 lines serve upgrades from older versions, and every new migration must reason about all earlier ones.
- Desired outcome: the migrations up to v1.5.14, and all code that exists only for them, are gone. New installs and updates from v1.5.14 or later work as before.
- The user, 2026-12-27: "if the auto migrations are being removed, we can keep a lot of code clean in our codebase. And also, the user, if we release a new stable version, and then the application still works". And: "For people who haven't upgraded, we don't care about them. That's their problem ... we have a community ... So then we will do this hard cut".

## Use Cases

| UC ID | Kind | Trigger | Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior | Desired Behavior | Validity And Evidence |
|---|---|---|---|---|---|---|---|---|
| UC-001 | System | A new install starts (desktop, Docker, standalone application) | The app works | Same as current | Passing through | Every migration runs on empty data | Same as current, with 10 migrations | Supported Normal Scenario |
| UC-002 | System | An install on v1.5.14 or later updates | Runs, Teams, Orgs, Projects, settings, keys, node ID and Memory Sync continue | A migration that fails is logged; the app opens | Passing through | The migrations after v1.5.14 run | Same as current | Supported Normal Scenario; guideline section 4 |
| UC-003 | User | Opens the data upgrades in Settings | Lists only migrations that exist | A retry of a removed migration is refused as unknown | Changed | A Retry of `20260814_team_run_execution_tree_v1` with warnings empties the Team history | No such entry, no Retry | Supported Normal Scenario; autobyteus-982 |
| UC-004 | Operational | The owner of data older than v1.5.14 wants it in the new version | Opens it once with v1.5.21, then updates | Updating without that step is not supported | Changed | Every version updates directly | The release notes and RELEASE.md say so | Supported Explicit Edge Scenario; the user's hard cut |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why |
|---|---|---|
| Data older than v1.5.14 is opened directly by the new version | Technically Possible but Unsupported | The user: "that's their problem". No detection, notice, conversion, backup or repair |
| v1.5.21 opened after the new version already ran on older data | Technically Possible but Unsupported | It worked in one probe, but a new node ID or new Projects written meanwhile can conflict |

## Scope Guardrail

- In scope: UC-003, UC-004, and the removal of code that only the removed migrations need, the "waiting for its data migration" states of node identity, Memory Sync, custom providers and Projects included. Also the two failing Team cases of `context-file-storage-runtime.e2e.test.ts` (REQ-007).
- Out of scope: the 10 migrations after v1.5.14, except their references to removed ones; Prisma schema migrations and tables; client-side migrations (desktop, browser, phones); the migration runner's behavior; changes to v1.5.21; a release; a product fault in attachment delivery to Team members, if AC-009 shows one; the parked autobyteus-708 Round 2.
- Non-goals: any help inside the app for data older than v1.5.14.
- Preserved: UC-001, UC-002.
- Prerequisites: None. The v1.5.21 tag, which the merge waited for, is out (2026-12-27).
- Review authority: a blocking finding cites a requirement, criterion or use case here. A finding that asks for support of data older than v1.5.14 contradicts the user's decision and is rejected.

## Requirements

| ID | Requirement | Use Cases | Source |
|---|---|---|---|
| REQ-001 | The 72 migrations v1.5.14 shipped (`evidence/retired-ids-v1.5.14.json`) and the frozen shapes, tests and fixtures only they use are removed | UC-001, UC-002 | Task; DEC-001 |
| REQ-002 | New installs and updates from v1.5.14 or later behave as before | UC-001, UC-002 | Task |
| REQ-003 | Current code that can only act while a removed migration is pending is removed: node identity, Memory Sync, custom providers and Projects no longer have a "waiting for its data migration" state | UC-001, UC-002 | The user: keep the code base clean; DESIGN rule 11 |
| REQ-004 | A removed migration is not listed in Settings and cannot be run | UC-003 | autobyteus-982 |
| REQ-005 | RELEASE.md, the migration guideline and the release notes say: v1.5.14 is the oldest version that updates directly; open older data once with v1.5.21 first | UC-004 | Task |
| REQ-006 | The change adds no code that changes or deletes older data | UC-004 | Task constraint |
| REQ-007 | The two Team cases of `context-file-storage-runtime.e2e.test.ts` check attachment delivery to a Team member as the app works today: the reply comes on the member's own stream | UC-002 | Task comment, 2026-12-27 (was FU-004) |

## Acceptance Criteria

| ID | REQ | Use Cases | Condition | Expected | Verification |
|---|---|---|---|---|---|
| AC-001 | REQ-001 | UC-001 | Registry, folders, frozen layer, recorded order | Exactly the 10 later migrations (and any released since) remain, in their released order; nothing unused is left in the frozen layer | Order, boundary and unit tests; search for the 72 IDs in source |
| AC-002 | REQ-002 | UC-001 | New data folder, server and standalone application host | All migrations `SUCCEEDED`; creating a run and a Project works; a second start changes nothing | E2E on the built server |
| AC-003 | REQ-002 | UC-002 | A test data folder written by the released v1.5.14 server: an agent run, a Team, an Org, a delegated run, a Project with a Task, a custom provider, token usage, a paired peer, a Memory Sync source | After the update all are listed and open; the node ID is unchanged; every remaining migration `SUCCEEDED` | E2E on the built server |
| AC-004 | REQ-002 | UC-002 | The existing upgrade tests of the 10 remaining migrations, `application-short-folders-upgrade.e2e.test.ts` with a real v1.5.15-beta.11 included (Task, 2026-12-27) | Pass with their assertions unchanged, except those about removed migrations | Test run; the short-folders one gated, on both built servers |
| AC-005 | REQ-003 | UC-001, UC-002 | Node identity, Memory Sync, custom providers, Projects, on the server, between peers and in the web app | Work as before from the first request; the four waiting states and their texts are gone | Unit and E2E; search |
| AC-006 | REQ-004 | UC-003 | A ledger holding `20260814_team_run_execution_tree_v1` with warnings and another removed one as FAILED | Neither is listed; a retry request is refused as unknown; the Team history is unchanged | E2E through GraphQL |
| AC-007 | REQ-005 | UC-004 | Test data in the shape before v1.5.13, opened with the released v1.5.21, then with this version | The old runs, Teams and Org are listed and open | E2E, with v1.5.21 built from its tag |
| AC-008 | REQ-005 | UC-004 | Documents and release notes | State the minimum and the v1.5.21 step | Review |
| AC-009 | REQ-007 | UC-002 | The file with `RUN_CONTEXT_FILE_PROCESS_E2E=1` on the built server | Every case passes, with the checks of the Team cases kept: bytes over HTTP, the provider request, the Team stream's member input, the trace after a restart. If a Team case still fails when it reads the member's own stream, the work on it stops and it is reported as a product fault | Gated E2E |

UI: no new screen. One node connection message (`identity_pending`) is removed. Product design: N/A.

## Data Continuity

- Supported data (v1.5.14 or later): no loss.
- Older data: not supported in this version. No code deletes it; v1.5.21 is the way in.

## Assumptions

| ID | Assumption | Validation | Status |
|---|---|---|---|
| ASM-001 | v1.5.21 ships every migration | Its order file at the tag `d6fab8c979` holds the same 82 IDs as the base | Confirmed 2026-12-27 |

## Decisions

| ID | Question | Reasoning | Owner | Status |
|---|---|---|---|---|
| DEC-001 | Oldest version that updates directly | v1.5.14: it covers every heavy conversion, about 46,000 of 53,000 counted lines. v1.5.16 would remove about 4,000 more lines and cut off versions two weeks old | User (left to the Solution Designer, v1.5.14 accepted) | Decided |
| DEC-002 | What older data gets | Hard cut. No notice, no kept small migrations, no backup step | User | Decided |
| DEC-003 | Whether the waiting states go too | Yes: with no migration behind them they can never apply, and they are what makes current code less clean | Solution Designer | Decided |

## Traceability

REQ-001 AC-001; REQ-002 AC-002, AC-003, AC-004; REQ-003 AC-005; REQ-004 AC-006; REQ-005 AC-007, AC-008; REQ-006 AC-007; REQ-007 AC-009.

## Readiness Check

Content ready for approval: Yes. Approved 2026-12-27.
