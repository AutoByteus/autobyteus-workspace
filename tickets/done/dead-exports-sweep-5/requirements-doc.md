# Round 36 · Dead-exports sweep part 5: agent packages, definition admission, personal settings, skill update notices

## Document Status

- Status: **Approved** (SR-001, revised by SR-003, 2026-12-29) by the Solution Designer, within the user's standing direction for Task 98 and Task autobyteus-159's saved text. No decision needs the user.
- Task **autobyteus-159** (part of autobyteus-98). Requested by /project_task_manager. Base origin/personal `f32d3d37a1`.
- Evidence: investigation-notes.md E1–E13. S = `autobyteus-server-ts`.

## Problem And Desired Outcome

- **The problem.** The four folders have 30 dead-export flags: 21 names nobody outside their file uses, and 9 only tests use (E1). Reading the files and scanning every member finds more: fields nobody reads, branches that cannot run, and options that only tests set (E3–E6).
- **Desired.** None of it remains. The tests that used it check the same behaviour through what production really runs. Nothing the node does changes.

## Use Cases

| ID | Kind · status | Actor and trigger | Current behavior (evidence) | Desired | Validity · basis |
| --- | --- | --- | --- | --- | --- |
| UC-001 | Structure · Changed | A maintainer reads the four modules' interfaces | Unused exports, unread fields, test-only options (E1–E6) | None remain, apart from those listed with a reason (E8) | Task text |
| UC-002 | Behaviour · Passing through | The user imports, checks, updates or removes an agent package (a folder or a GitHub repository, on Linux, macOS or Windows) | As today: download, unpack with `tar`, replace, roll back on failure, keep his edits as personal settings and a backup | Unchanged | Task text |
| UC-003 | Behaviour · Passing through | The user saves an agent, Team or Org, or opens a list with a broken one | A stale draft is refused; a broken definition is listed with its reason and path | Unchanged | Task text |
| UC-004 | Behaviour · Passing through | A skill's files change while an agent uses the skill | After 1 s of quiet, at most 3 s, the agent's next message carries one notice; versions seen are stored in the run's folder, with retries after 1, 5, 15 and 60 s when the folder is missing | Unchanged | Task text |
| UC-005 | Behaviour · Passing through | The node lists the agents of its registered packages | Folders starting with `_` are templates and not listed; the first package wins | Unchanged, now by the one rule Teams and Orgs use | Task text (Round 35 FU-002) |

### Rejected Or Unclear Scenarios

- A GitHub import whose installer returns no revision: the installer always has one (E4).
- A save without `expectedRevision`: every caller passes it (E5).

## Scope Guardrail (Mandatory)

### In Scope

- The 21 UNUSED names: drop `export`, or delete what nothing uses (E1, E2).
- The 9 TEST-ONLY names, judged one by one: 4 go, 5 stay (DEC-002).
- Unread fields, branches that cannot run, and optional parameters every caller supplies, in the touched files (E3, E4).
- Options and members only tests use (E5, E6): among them Round 35 FU-004 and autobyteus-158 FU-002.
- Round 35 FU-002: one folder-name rule instead of two (E7).
- The tests that used any of these, and two module docs that called the constants "injectable for tests".

### Out Of Scope

- Any behaviour or value.
- The five exports that stay (DEC-002).
- Flags in other folders (FU-001); the same patterns in `tool-list-updates` (FU-002) and in other services (FU-003).
- Rule files. `app-data-migrations/frozen/`. `…ForTests` hooks (autobyteus-135).

### Non-Goals

- Module pairs; a dead-exports tool in the repository.

### Preserved Behavior Boundary

- Emitted JavaScript as AC-002 states. File formats, GraphQL schema and notice text stay byte for byte.
- One internal label goes: `skill_update_notice: true` in the metadata of a skill notice message. Nothing reads it (E3, DEC-005).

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
| REQ-004 | All | Cycle totals stay 75/217/248 with 0 new pairs; typecheck at its baseline, which may only shrink. | Task text; E9 |

## Acceptance Criteria

| ID | Requirement · use case | Condition → expected outcome | Verification intent |
| --- | --- | --- | --- |
| AC-001 | REQ-001 · UC-001 | Flag tool: no UNUSED-EXPORT in the four folders and only `KEPT_BACKUPS`, `ManagedGitHubPackageReplacement`, `SkillUpdateNotices`, `SEEN_SKILL_VERSIONS_FILE_NAME` and `inlineCode` as TEST-ONLY; 1609 flags in `S/src` (1636 on the base). | `rank-dead.py` |
|  |  | The scans on the committed change give only the hits E8 rules on. | Scans |
|  |  | `--noUnusedLocals --noUnusedParameters` (build and tests configs) reports nothing in the touched files. | `tsc` |
| AC-002 | REQ-002 · UC-002–UC-005 | Emitted JavaScript differs per touched file only by the removals of In Scope. | Emitted-JS comparison (SD-02, section 7) |
| AC-003 | REQ-002, REQ-004 · All | `pnpm -C autobyteus-server-ts typecheck` passes: production 0, tests 711 in 242. The baseline file changes in one number (5 → 4, a test that now compiles better). | Typecheck gate |
|  |  | `check.mjs`: 75/217/248, 0 new pairs, no finding. | Cycle check |
|  |  | The 168 suites of SD-03: none fails; the six gated ones skip (one is AC-005's). | Suites, under `env -i` |
| AC-004 | REQ-003 · UC-002–UC-005 | Each of the 16 faults M01–M16 of SD-05 fails at least one test, and so do N01–N03: a record is retried after 1, 5, 15 and 60 s, and again after that. No fault of SD-05 that the base's tests catch gets past the new tests. | Mutants, run once and not kept |
| AC-005 | REQ-002 · UC-002 | The real public GitHub import works (no key needed): `RUN_GITHUB_AGENT_PACKAGE_E2E=1`. | One live run |

## Data Continuity And Acceptable Loss

- Nothing stored changes: package registry, personal settings, seen skill versions and backups keep their formats and names.

## External Contracts And Dependencies

- No HTTP, GraphQL, WebSocket, MCP, CLI or file contract changes. No env var changes.

## Decisions

| ID | Reasoning and decision | Owner · status |
| --- | --- | --- |
| DEC-001 | Part 5 of the sweep, as the Task text sets it. | User (standing Task 98 rule) · Applies |
| DEC-002 | Of the 9 TEST-ONLY exports, 5 stay: production runs them in their own file and the export only lets a test name a real value or type (Rounds 31–35 ruled the same). `extractTarGzArchive` and the two settle constants lose the export, because the tests now drive them through the installer and the clock. `buildTarExtractionCommandSpecs` goes: it exists only so a test can see the command order. | Solution Designer · Decided |
| DEC-003 | An option goes when only a test sets it to change a time, a platform, a command, a file read or a clock. A real archive, a fake clock, a scripted `tar.exe` on a temporary PATH and a spy do the same without production code (DESIGN.md rule 11; Round 35 DEC-005). | Solution Designer · Decided |
| DEC-004 | An option stays when it stands for the operating system's file events (`createWatch`) or the console (`logger`), or when it is a neighbouring object given in a constructor whose default production runs and that a test really replaces (`config`, stores, client, installer, skill service). Round 34 (AR-05) and Round 35 ruled the same. One that nobody sets, not even a test, goes (`packageFolderWatchStatus`, the watcher's `logger`). Corrected by SR-003 after AR-001. | Solution Designer · Decided |
| DEC-005 | The metadata label `skill_update_notice` goes. No code in the server, `autobyteus-ts` or the web has read it since its first commit (`02c1d8b92d`); a notice is recognised by its sender ID, which stays. | Solution Designer · Decided |
| DEC-006 | `code` on the errors stays: the GraphQL layer reads it from any error (`"code" in error`; Round 35 DEC-004). | Solution Designer · Decided |
| DEC-007 | No fresh-start proof (DESIGN.md rule 12): no build input changes. | Solution Designer · Decided |
| DEC-008 | Architecture review, then code review; finalization without asking; no release or tag. The secret scan runs before any push. | User, Project Task Manager · Applies |

## Traceability

- UC-001 → REQ-001, REQ-004 → AC-001, AC-003
- UC-002 → REQ-002, REQ-003 → AC-002–AC-005
- UC-003, UC-004, UC-005 → REQ-002, REQ-003 → AC-002–AC-004
