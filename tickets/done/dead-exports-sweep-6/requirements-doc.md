# Round 37 · Dead-exports sweep part 6: application packages, update notifications, tool list updates

## Document Status

- Status: **Approved** (SR-001, 2026-12-30) by the Solution Designer, within the user's standing direction for Task 98 and Task autobyteus-161's saved text. No decision needs the user.
- Task **autobyteus-161** (part of autobyteus-98). Requested by /project_task_manager. Base origin/personal `952947ea34`.
- Evidence: investigation-notes.md E1–E13. S = `autobyteus-server-ts`.
- Authorities read: requirements-engineering.md, ticket-scope.md, finding-the-cause.md, project-documents.md, handoff.md, `DESIGN.md`, `TESTING.md`.

## Problem And Desired Outcome

- **The problem.** The three folders have 35 dead-export flags: 23 names nobody outside their file uses, and 12 only tests use (E1). Reading the files finds more: values nobody reads, branches that cannot run, and options only tests set (E2–E6). Six services have a `resetInstance` or `getInstance` options for tests alone.
- **Desired.** None of it remains. The tests that used it check the same behaviour through what production really runs. Nothing the node does changes.

## Use Cases

| ID | Kind · status | Actor and trigger | Current behavior (evidence) | Desired | Validity · basis |
| --- | --- | --- | --- | --- | --- |
| UC-001 | Structure · Changed | A maintainer reads these modules' interfaces | Unused exports, unread values, test-only options (E1–E6) | None remain, apart from those listed with a reason (E8) | Task text |
| UC-002 | Behaviour · Passing through | The user installs, updates, reinstalls, lists or removes an application: from the listing, a file or a folder | Download with checksum, staging, swap, rollback; one record per package; a package that is busy refuses a second action | Unchanged | Task text |
| UC-003 | Behaviour · Passing through | The node looks for updates of packages, skill sources and agent runtimes, and installs them where automatic updates are on | First pass 1 to 2 minutes after start, then every minute; each kind on its own interval plus a random delay; a failed update is tried again after the interval | Unchanged | Task text |
| UC-004 | Behaviour · Passing through | An agent's tools change while it runs | One notice before its next input or in its running turn; the list it has seen is stored in the run's folder, with retries after 1, 5, 15 and 60 s when the folder is missing | Unchanged | Task text |
| UC-005 | Behaviour · Passing through | The user updates an agent package he edited; uses skills, MCP servers or media files | As today | Unchanged | Task text (Round 36 FU-003, FU-004) |

### Rejected Or Unclear Scenarios

- An import whose `sourceKind` is not `LOCAL_PATH`: the GraphQL enum has one value, so GraphQL refuses any other before the service is called (E4).
- An application package registry without an app root: the real config always has one (E4).

## Scope Guardrail (Mandatory)

### In Scope

- The 23 UNUSED names: drop `export`, or delete what nothing uses.
- The 12 TEST-ONLY names, judged one by one: 2 go, 10 stay (DEC-002).
- Values nobody reads, branches that cannot run, options and members only tests use, in the touched files (E3–E6).
- Round 36 FU-002, FU-003, FU-004 and FU-007.
- The tests that used any of these, and one module doc this change makes wrong.

### Out Of Scope

- Any behaviour or value.
- The exports and options that stay (DEC-002, DEC-004); `…ForTests` hooks (autobyteus-135).
- Flags in other folders and the finds of follow-ups.md.
- Rule files. `app-data-migrations/frozen/`.

### Non-Goals

- Module pairs; a dead-exports tool in the repository.

### Preserved Behavior Boundary

- Emitted JavaScript as AC-002 states. File formats, GraphQL schema, REST routes and notice text stay byte for byte.
- Two things nobody can see go: the label `tool_list_update_notice: true` in the metadata of a tool notice (DEC-005), and the package registry's internal diagnostics with the disk checks that filled them (DEC-006).

### Prerequisites

- None.

### Review Authority

- Standing user rule: architecture review, then an independent code review.

## Requirements

| ID | Use cases | Requirement | Basis |
| --- | --- | --- | --- |
| REQ-001 | UC-001 | Every item of In Scope is done. Afterwards no member, export, option or branch of a touched source file is without a production user, except those E8 lists with a reason. | E1–E8 |
| REQ-002 | UC-002–UC-005 | No behaviour change. | E9, E10 |
| REQ-003 | UC-002–UC-005 | No production behaviour loses its check. | DESIGN.md rule 11; E11 |
| REQ-004 | All | Cycle totals stay at 75/217/248 or lower with 0 new pairs; typecheck at its baseline. | Task text; E9 |

## Acceptance Criteria

| ID | Requirement · use case | Condition → expected outcome | Verification intent |
| --- | --- | --- | --- |
| AC-001 | REQ-001 · UC-001 | Flag tool: no UNUSED-EXPORT in the three folders, and only the ten TEST-ONLY names of DEC-002; 1582 flags in `S/src` (1609 on the base). | `rank-dead.py` |
|  |  | The scans on the committed change give only the hits E8 rules on. | Scans |
|  |  | `--noUnusedLocals --noUnusedParameters` (build and tests configs) reports nothing in the touched files. | `tsc` |
| AC-002 | REQ-002 · UC-002–UC-005 | Emitted JavaScript differs per touched file only by the removals of In Scope. | Emitted-JS comparison (SD-02, section 7) |
| AC-003 | REQ-002, REQ-004 · All | `pnpm -C autobyteus-server-ts typecheck` passes: production 0, tests 711 in 242. | Typecheck gate |
|  |  | `check.mjs`: 75/217/248, 0 new pairs, no finding. | Cycle check |
|  |  | The suites of SD-03: none fails that passes on the base; gated ones skip. In a container `extension-agent-kit-application-runs` fails on both (E10). | Suites, under `env -i` |
| AC-004 | REQ-003 · UC-002–UC-005 | No fault of SD-05 that the base's tests catch gets past the new tests. T01 to T03, the retry times that no test checked before, are caught. | Mutants, run once and not kept |

## Data Continuity And Acceptable Loss

- Nothing stored changes: application package registry, update notifications, seen tool names, settings, media folders and backups keep their formats and names.

## External Contracts And Dependencies

- No HTTP, GraphQL, WebSocket, MCP, CLI or file contract changes. The GraphQL field `sourceKind` of `ImportApplicationPackageInput` stays. No env var changes.

## Decisions

| ID | Reasoning and decision | Owner · status |
| --- | --- | --- |
| DEC-001 | Part 6 of the sweep, as the Task text sets it. | User (standing Task 98 rule) · Applies |
| DEC-002 | Of the 12 TEST-ONLY exports, 10 stay: production runs them in their own file and the export only lets a test name a real value or type (Rounds 31–36 ruled the same): `APPLICATIONS_LISTING_URL`, `APPLICATIONS_LISTING_PUBLIC_KEY_PEM`, `ApplicationListingEntryError`, `APPLICATION_LISTING_ICON_MAX_LENGTH`, `UpdateNotificationChangeMessageSchema`, `FIRST_TICK_DELAY_MS`, `TICK_INTERVAL_MS`, `SEEN_TOOL_NAMES_FILE_NAME`, `TOOL_LIST_UPDATE_NOTICE_HEADER`, and `resetUpdateNotificationChangeHubForTests`, which is autobyteus-135's. `isRunnableHere` goes: production calls `runnabilityHere`. `UpdatePassDependencies` loses the export: only the clock wrapper of a test named it. | Solution Designer · Decided |
| DEC-003 | An option goes when only a test sets it to change a time, a clock, a random number, a timer or a file read. A fake clock, a spy or a module mock does the same without production code (DESIGN.md rule 11; Round 36 DEC-003). | Solution Designer · Decided |
| DEC-004 | An option stays when it is a neighbouring object given in a constructor whose default production runs and that a test really replaces (settings service, rate-limit gate, stores, client, registries, logger, app data folder). Rounds 34 to 36 ruled the same. One that nobody sets goes (`loader` and `disabledStore` of `SkillService`). | Solution Designer · Decided |
| DEC-005 | The metadata label `tool_list_update_notice` goes, like its skill twin in Round 36. No code in the server, `autobyteus-ts` or the web reads it; a notice is recognised by its sender ID, which stays. | Solution Designer · Decided |
| DEC-006 | The package registry's `diagnostics` and `refreshedAt` go. No production code reads them, so nobody has ever seen those messages ("package root is missing" and four more). A broken application is reported by the catalog's own diagnostics, which stay. Showing the messages instead would be a change of behaviour, which this round may not make; the Project Task Manager is told. | Solution Designer · Decided |
| DEC-007 | `resetInstance` goes from eight services (Round 36 FU-003). The tests that need a new process-wide service use one test helper, `forgetProcessInstance`, which clears the private static `instance` and fails loudly when a class has none. A spy on `getInstance` does not fit there: those tests need the real service, built again on another data folder. | Solution Designer · Decided |
| DEC-008 | `code` on errors stays, and so does the empty `media/ingested_context` folder with its delete route: deleting from it is a REST behaviour. | Solution Designer · Decided |
| DEC-009 | No fresh-start proof (DESIGN.md rule 12): no build input changes. | Solution Designer · Decided |
| DEC-010 | Architecture review, then code review; finalization without asking; no release or tag. The secret scan runs before any push. | User, Project Task Manager · Applies |

## Traceability

- UC-001 → REQ-001, REQ-004 → AC-001, AC-003
- UC-002, UC-003, UC-004, UC-005 → REQ-002, REQ-003 → AC-002–AC-004
