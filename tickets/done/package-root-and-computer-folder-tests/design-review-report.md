# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/package-root-and-computer-folder-tests/requirements-doc.md` (SR-001, Approved)
- Upstream Investigation Notes: `tickets/in-progress/package-root-and-computer-folder-tests/investigation-notes.md` (E1–E5)
- Upstream Solution Revision Record: `tickets/in-progress/package-root-and-computer-folder-tests/solution-revision-record.md`
- Reviewed Design Spec: `tickets/in-progress/package-root-and-computer-folder-tests/design-spec.md` (SR-003 revision, head `ce9222a9ea`; SR-002 at `2e76cafd28` reviewed in round 1)
- Supplemental Task Artifacts Reviewed: `solution-handoff.md`, `evidence/SD-01-stand-in-feasibility.log`
- Relevant Solution Revision IDs: SR-001, SR-002, SR-003
- Architecture Review Revision Record: `tickets/in-progress/package-root-and-computer-folder-tests/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-002`
- Current Review Round: 2
- Trigger: Architecture Design Complete. Task autobyteus-109 (Task 98 Round 14, urgent), Small/Low, reviewed under the standing user rule DEC-004.
- Prior Review Round Reviewed: 1 (ARCH-REV-001, Pass, 10.0)
- Latest Authoritative Round: 2
- Current-State Evidence Basis:
  - base `origin/personal` `21ca4244b7` (moved from `6e92767800`, merged into the branch at `837f5d521d`; re-fetched, still the tip);
  - worktree `/home/autobyteus/workspace/.codex/worktrees/package-root-and-computer-folder-tests`, HEAD `ce9222a9ea` (the implementation is in; its diff against the tip, outside `tickets/`, is `unreadable-package-root.test.ts` +46 −2);
  - S = `autobyteus-server-ts`; this container runs as uid 0 and has no `/System`.

## Round 2 (SR-003): Reduction Re-Review

**Trigger.** The implementer raised a Design Impact: the base moved to `21ca4244b7`. That base includes autobyteus-27's `71f7cdc9c0`, which already made `computer-folder-refusals.test.ts` machine-independent. SR-003 therefore withdraws Intended Change 2 and DEC-003, records REQ-002 as met by the base, drops AC-003 and narrows AC-004 to the one file.

**What I verified at the current code.**
- **The base contains the upstream fix.** `21ca4244b7` is an ancestor of HEAD and is still `origin/personal` after a re-fetch.
- **The `/System` case is machine-independent at the tip:**
  - `computer-folder-refusals.test.ts:88` asserts the real `/System` only when `process.platform === "darwin"`;
  - `/dev` (`:87`) stays real everywhere;
  - the "platform policy on simulated folders" block (`:103–133`) tests the Linux system roots and the macOS exclusions (`/System`, `/dev`, `/cores`, `/home`, `/net`, `/.hidden`) on simulated folders, independent of the host.
  - Done-when (2), "an operating-system folder is refused: still tested", is therefore met by the base, with the real macOS case kept on macOS. Adding the withdrawn stand-in on top would be dead code. The withdrawal is correct.
- **The round-1 basis still holds.** Between `6e92767800` and `21ca4244b7` nothing changed in:
  - the five definition source folders;
  - the test helper `agent-package-definitions-test-support.ts`;
  - `computer-folder-refusals.ts`;
  - `unreadable-package-root.test.ts`.
  So my round-1 reader check (every reader these cases reach goes through the shared `fs.promises` object) still holds.
- **The ticket's diff matches the passed Intended Change 1.** The diff against the tip outside `tickets/` is `unreadable-package-root.test.ts` only:
  - a sync probe (`ignoresPermissions`);
  - `denyReads`, which spies on `readdir`, `opendir`, `readFile` and `open` for the folder and below, and on `stat`, `lstat`, `access` and `realpath` below it;
  - `chmod`, which installs the spies on `0o000` only when `ignoresPermissions`, and restores them otherwise;
  - `vi.restoreAllMocks()` in `afterEach`;
  - the comment names "through `fs.promises`", as asked in round 1.
  - No `expect` changed.
- **The amended documents are consistent.** The requirements doc's SR-003 amendment (`:9–15`) supersedes the rows it names. The design spec's SR-003 revision (`:9–13`) withdraws Intended Change 2. The solution revision record has SR-003.

**Effect on the round-1 verdicts.** The `/System` rows in the round-1 verdicts below (Use Cases "`/System`", UC-002, Boundary, Reuse, Ownership, the File Mapping row for the refusals test, the Design Walk and the placement detail) describe the withdrawn Intended Change 2. They are superseded: UC-002 is met by the base. All unreadable-folder verdicts stand unchanged.

**Findings.** None.

## Routing Classification Review

- Task size: `Small`
- Architectural risk: `Low`
- Classification rationale reviewed: two test files, with an optional helper, and no src, build, gate or data change.
- Independent Architecture Review required by the classification: `No` by size and risk, `Yes` by DEC-004. This is not a routing inconsistency.
- Classification evidence or correction required: none.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood:
  - REQ-001: a probe-gated `EACCES` stand-in for an unreadable folder.
  - REQ-002: a `/System` stand-in, only where the machine has none.
  - REQ-003: no src change, no changed assertion, and the real cases still run where the machine has the fact.

### Unreadable folder

- `unreadable-package-root.test.ts:29` makes `external/agents` unreadable with `chmod`. `:54` and `:62` set `0o000`; `:77` and `afterEach :48` set `0o755`.
- The cases go through `createDiskDefinitionServices` (`tests/helpers/agent-package-definitions-test-support.ts`), which wires:
  - the file providers for agents, teams and orgs;
  - the definition services, the source registry and admission;
  - `createAgentPackageDefinitions`.
- It wires no folder watcher, and its reloader methods are `vi.fn` stubs (`:29–31`).
- **The readers these cases reach (my check).** Grep across `src/agent-package-definitions`, `agent-definition`, `agent-team-definition`, `agent-org-definition` and `collaboration-definition-admission`:
  - every async reader imports the shared object (`import fs from "node:fs/promises"`, `import fsPromises from …` or `import { promises as fs } from "node:fs"`), never named functions;
  - two modules use `node:fs` directly:
    - `monitor/agent-package-folder-watcher.ts` (`fs.watch`, `existsSync`) is not wired by the helper;
    - `agent-org-owned-definition-source-index.ts:77–95` has a sync variant used only by `skills/services/skill-discovery.ts:86–87`, and it reads org roots, not `external/agents`.
  - So E2's claim holds for the code these cases reach; the two `node:fs` users are off their path (see Residual Risks).
  - `fs.promises` is one object across all three import forms, so spying its properties reaches every reader at call time. SD-01 trial 1 confirms this: 2 of 2 as root.

### `/System`

- `computer-folder-refusals.ts:1` imports `{ readdir, realpath, stat }` by name, so a module mock is the only test-side seam. DEC-003 is correct here, where the unreadable file's spy would not reach.
- How `checkShareable` (`:100–142`) answers `/System` with the stand-in:
  - `realpath("/System")` answers `/System`;
  - `stat` of the mapped folder says it is a directory;
  - `folderIdentity("/System")` stats `/System`, which is mapped, and `/`, which is real;
  - the home, credential, Library and app-data checks compare by identity chains. The stand-in folder is a sibling under the test root, not an ancestor of home, vault or appData, so none of these checks match it;
  - the never-list check (`:136–137`) finds `within("/System", "/System")`, so the answer is `system`.
  - That is the macOS never-list rule the case asserts (`:68`, `places.platform: "darwin"`).
- `/dev` (`:67`) stays real everywhere. The case's other paths are under the test root and do not touch `/System`.

### Gating

- The unreadable probe asks the real question, "does this process read a 0o000 folder?". It is true as root and false for an ordinary user, including on the user's macOS machine, so the real `chmod` refusal runs there.
- The `/System` gate (`existsSync("/System")` through the unmocked `node:fs`) is false on Linux and true on macOS, so the real folder decides there.
- Each stand-in is therefore inactive exactly where the machine provides the fact (done-when (2)). AC-002 and AC-003 require proof of the inactive branch.

### Scope

- In scope: the two test files and an optional helper.
- Out of scope: src, other tests and rule files (83 FU-014).
- Every prospective blocking `Design Impact` finding is traceable: `Yes` (none raised).
- Remaining material ambiguity: none.

| UC ID | UC Status | Design Alignment | Trigger / Evidence | Spines Coherent | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 (root) | Changed | Pass | Pass (E1, E2; SD-01 2 failed → 2 passed) | Pass | Confirmed | None |
| UC-002 (Linux) | Changed | Pass | Pass (E3; SD-01 1 failed → 7 passed) | Pass | Confirmed | None |
| UC-003 (non-root / macOS) | Preserved | Pass. Both stand-ins are gated off. | Pass (AC-002 non-root run; AC-003 probe) | Pass | Confirmed | None |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status/Approval | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/SD-01-stand-in-feasibility.log` | Pass | Pass (E1, E3, E5) | Pass | Pass | Pass | None |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | design-spec | None |
| Root cause explicit | Pass | Two machine facts, "permissions are enforced" and "`/System` exists", entered unit tests directly. | None |
| Decision explicit | Pass | DEC-002, DEC-003 | None |
| Decision supported | Pass | E2, E3, E5 and my reader check | None |

## Data Contract Verdict

`N/A`. The change is test-only.

## Persisted-Data Transition Verdict

`N/A`.

## Spine Inventory Verdict

| Spine ID | Readable | Narrative | Facade vs Owner | Naming | One Owner Per Node | Off-Spine Off Main | Secondary Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Unreadable: test → chmod (with the gated stand-in) → store reload → `fs.promises` → `markSourceUnavailable` | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |
| `/System`: test → `checkShareable` → `realpath`/`stat` (mapped when absent) → never-list | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Point Clear | Internals Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `fs.promises`, the I/O boundary of the definition store | Pass | Pass | Pass | Pass | The stand-in sits at the I/O boundary, so the store's own unavailability rule (`markSourceUnavailable`) still decides. |
| `node:fs/promises` as imported by `computer-folder-refusals.ts` | Pass | Pass | Pass | Pass | Only `/System…` is mapped, so every other path and every product rule stays real. |

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked | Decision Sound | New Piece Justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| An unreadable-folder stand-in | Pass | Pass. A spy on the shared object, because a src seam is excluded and a module mock is unnecessary when the readers use the shared object. | Pass | Pass | |
| A `/System` stand-in | Pass | Pass. A module mock, because the functions are bound by name. | Pass | Pass | |
| An optional `tests/helpers` helper | Pass | Pass | Optional. Each stand-in has one user, so keeping it in its file is equally fine. | Pass | |

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds Against The Code? | Problem It Causes, If Any |
| --- | --- | --- | --- | --- |
| "An unreadable folder is refused" | The real `chmod` path (an unprivileged user) and the stand-in (root) feed the same store rule | One product rule, with two ways of providing the fact, gated so that exactly one is active | Pass | None |
| "An OS folder is refused" | `/dev`, real everywhere; `/System`, real on macOS and the stand-in elsewhere | Same | Pass | None |

**DEC-002 and DEC-003 hold.** Each uses the narrowest seam the code allows: a spy on the shared object where the readers use the object, and a module mock where the functions are bound by name. The gating keeps the real case wherever the machine has it.

## Dependency Graph Verdict

`N/A`. The change is test-only. Tests and `tests/helpers` are outside the checker's `src` scope, and the change adds no src import, so AC-004's 0 new pairs follows.

Rule 12 is not triggered: `Pass`.

## Interface Boundary Verdict

`N/A`.

## Subsystem / Capability-Area Allocation Verdict

| Area | Allocation | Reuse/Create | Supports Spines | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `S/tests/unit/agent-package-definitions`, `S/tests/unit/computers` and optionally `S/tests/helpers` | Pass | Pass | Pass | Pass | |

## Reusable Owned Structures Verdict

`N/A`.

## Shared Structure Tightness Verdict

`N/A`.

## File Responsibility Mapping Verdict

| File | Singular | Matches Owner | Re-tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `unreadable-package-root.test.ts` | Pass | Pass | N/A | Pass | The stand-in is tied to the file's own `chmod` helper, and the spies are restored at `0o755` and in `afterEach`. |
| `computer-folder-refusals.test.ts` | Pass | Pass | N/A | Pass | The mock reaches only `computer-folder-refusals.ts` in this file's graph. The test itself uses sync `node:fs`, which is unmocked. |

## Subsystem / Folder / File Placement Verdict

`N/A`.

## Removal / Decommission Completeness Verdict

`N/A`.

## Legacy / Backward-Compatibility Verdict

`N/A`.

## Change / Refactor Safety Verdict

| Area | Realistic | Temporary Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| Stand-ins → root run, base run and mutations → non-root run (AC-002) and `/System` probe (AC-003) → folder suites, unit suite comparison and cycle check | Pass | Pass (none) | Pass. The spies are restored, and the stand-in folder lives under the test root. | Pass |

Two details for implementation:
- **Where the `/System` stand-in folder goes.** It must sit under the test root but not be an ancestor of `home`, `vault` or `appData`. Mapping it to `root` itself would read as `containsHome`. That mistake would fail loudly, not pass silently.
- **AC-002's non-root run.** It needs a uid that can read the worktree and write its temporary folders. If no such run is possible here, it is an evidence question for the Solution Designer, not a reason to skip.

## Example Adequacy Verdict

| Topic | Needed | Present | Bad Shape | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Both stand-ins and their comments | Yes | Pass | Pass (a skip, always standing in, replacing `/System` with `/dev`) | Pass | |

## Design Walk Verdict

`Pass`. My walk:
- **Root in a container:** the probe is true. `chmod 0o000` turns on the spies, so `readdir` of `external/agents` throws EACCES and `markSourceUnavailable` keeps `ext` with `DEFINITION_SOURCE_UNAVAILABLE` ("could not be read"). `alpha` and `crew` are unaffected, and `admission.scan` resolves. `chmod 0o755` restores the spies, and the reload clears the issue.
- **Non-root laptop:** the probe is false, and the real `chmod` path produces the same results.
- **Linux `/System`:** the mapped stat and the never-list check answer `system`.
- **macOS:** the real `/System` decides.
- **`/dev`:** real everywhere.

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
| 2 | Data Contract And Persisted Data | N/A (test-only) | — |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — |
| 6 | Dependency Graph | 10 (no graph effect; verified by scope) | — |
| 7 | Interface Boundaries | N/A | — |
| 8 | Shared Structures | N/A | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | N/A | — |
| 11 | Design Walk | 10 | — |

Overall: **10.0 / 10** (7 applicable categories).

## Classification

N/A (Pass).

## Recommended Recipient

`/implementation_engineer`, who forwards its existing handoff to `/code_reviewer` and `/api_e2e_engineer` (an independent code review before merge, DEC-004). An informational note goes to `/solution_designer`.

## Residual Risks

- **The EACCES stand-in covers `fs.promises` only.** Two modules in the area use `node:fs` directly, but these cases don't reach them:
  - the folder watcher (`fs.watch`, `existsSync`);
  - the skill catalog's sync org index.
  If a later case wires the watcher, or the store starts reading through `node:fs`, the root run would diverge from a real 0o000 folder. The non-root run (AC-002), and every run on the user's macOS machine, exercise the real path and would show it. The design's Key Tradeoffs already says this. A comment on the stand-in naming "through `fs.promises`" would make it visible to a later reader.

## Latest Authoritative Result

- Review Decision: `Pass` (round 2, SR-003)
- Material-Premise Gate: `Pass`
- Score: overall 10.0/10; no category below 10
- Notes:
  - The reduction is correct: the base already makes the `/System` case machine-independent, so DEC-003 and Intended Change 2 are withdrawn.
  - DEC-002 (a probe-gated spy on the shared `fs.promises`) stands, as implemented.
  - Next: the implementer's existing handoff goes to `/code_reviewer` and `/api_e2e_engineer` (DEC-004).
