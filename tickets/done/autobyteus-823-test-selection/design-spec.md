# Design Spec — autobyteus-823 (test catalog and organized test library)

## Solution And Approval Basis

- **Current solution revision:** SR-011. It revises SR-010 after ARCH-REV-006 (Fail, AR-014: `web-probe-case`'s command did not run modules a probe gates behind a flag). SR-010 revised SR-009 after code review CRR-003 (CR-004, a Design Impact found by API/E2E: a key whose command does not run its files; DEC-016). SR-009 revised SR-008 after ARCH-REV-004 (Fail, AR-012: 28 Android tests still outside the definition; AR-013: DEC-015's key name). SR-008 revised SR-007 after code review CRR-001 (CR-001, a Requirement Gap: DEC-015 widens the test-file definition). SR-007 revised SR-006 after ARCH-REV-002 (Fail, AR-009 to AR-011), which revised SR-005 after ARCH-REV-001. ARCH-REV-003 passed SR-007; SR-008 changes only the definition, two `layerOf` rows, six folder lines and one group (see "SR-008 delta" below).
- **Approved requirements:** [requirements-doc.md](requirements-doc.md) at SR-011.
  - Approved by the Solution Designer within the founder's direction: DEC-006 to DEC-008, DEC-011, and his words of 2026-12-13.
  - The founder is told in the conversation.
- **Behavior-defining supplement:** [testing-md-proposal.md](testing-md-proposal.md), approved with SR-011. It is a set of additions to TESTING.md as it stands on `personal` since `de78c96233`.
- **User approval of the design:** `Not required`.
- **Design status:** `Ready`.
- **Base:**
  - The worktree branch was fast-forwarded to `origin/personal` at `2da2ce0824` on 2026-12-13.
  - The catalog, move list and folder lines are recomputed there (R14, SR-006).
- **Investigation notes:** [investigation-notes.md](investigation-notes.md), findings R1 to R19.
- **Authorities read (2026-12-13):**
  - `design-principles.md`, in full;
  - the worktree's `DESIGN.md`, in full (rule 12 applies, see Risks);
  - TESTING.md on `2da2ce0824` ("Choosing the path" 82-110, "Cheap gates and whole suites" 196-236, "Test layers" 28).
- **Conflicts with the general principles:** none.

## Current-State Read

**Where tests live and how suites find them.** Tests sit in layer folders. Suites discover them by folder:
- server: `vitest.config.ts:18`, and `package.json:25-26`;
- web: `vitest.config.mts` default discovery;
- electron: `electron/vitest.config.ts:12`;
- web probes: named by `autobyteus-web/package.json` scripts.

**How tests are chosen today.** TESTING.md on `personal` (`de78c96233`, the founder's impact-based testing):
- "Choosing the path" steps 1–4: investigate the impact, search tests in every layer, record keep/update/add/replace/remove "in the ticket's coverage investigation", and check for gaps;
- whole suites run "only for a stated reason" (TESTING.md:230).

Nothing tells an engineer which tests prove which feature, and the record has no defined place for the implementation engineer.

**What exists already.**
- The catalog exists as a ticket-folder list (`catalog/`), proved by blind replay (R11).
- Two owners hold the Studio API services name list: `tests/helpers/studio-reads.ts:3-6`, and `tests/e2e/helpers/studio-application-api-services.ts:54-98`, which has its own throwing fill at `:28-35`.
- Six tests hand-build the object; two more use `studio-reads.ts`.

## Task Size And Architectural Risk (Mandatory)

**Task size: `Large`.**
- 1,151 test files move, each one level down in its own folder, across server, web and `autobyteus-ts`.
- About 1,000 of them have relative imports and 214 have file-relative paths. Both are rewritten mechanically and verified.
- Live path references must change: 256 files, 546 lines. These include web `package.json` (90 lines), the typecheck baselines (82 + 8), `nuxt.config.ts`, `tsconfig.cross-package-tests.json`, an architecture test, release scripts and docs.
- 4 library modules move into `autobyteus-web/tests/e2e/helpers/` (DEC-014), and 1 snapshot file moves with its test.
- New work: one tool, a services-builder change, TESTING.md additions, and three skills plus three templates in a second repository.

**Architectural risk: `High`.**
- **Blast radius:** every open branch meets the moves.
- **Gate inputs:** the moves change files the gates read (DESIGN.md rule 12).
- **Team process:** the change alters the team's testing process contract.
- **No product runtime** is touched.

**Escalation trigger.** Return a Design Impact when:
- a moved test cannot keep its behavior without changing what it asserts;
- a before/after difference has no recorded rewrite to explain it;
- the move tool cannot read a path use and review cannot settle it;
- the final replay falls below 94%.

## Architecture Investigation Evidence

| Source / Probe | Reference | Observation | Design Decision Supported | Remaining Uncertainty |
| --- | --- | --- | --- | --- |
| R16 path uses invisible to equality (SR-007, ARCH-REV-002 AR-009/AR-010) | `git ls-files '*__snapshots__*'` matched against the move list; `autobyteus-web/tests/e2e/mobile-shell-case-ids.mjs:16-17`, `mobile-shell-probe.mjs:356`, `tests/e2e/__tests__/mobile-shell-case-ids.spec.ts:27-30`; reviewed search below; root `.mjs` modules imported by other probes | 1 of 2 snapshot files belongs to a moved test (`tests/unit/agent-execution/prompt/__snapshots__/collaboration-prompt-sections.test.ts.snap`). `caseModulesOf` reads only `from './x-cases.mjs'` and its callers join the name to the probe's folder. Exactly 4 root modules are libraries, not probes. At SR-007: 3,498 test files, 1,151 moves, 706 lines, 0 nested, 0 wrong, 0 stranded | Snapshots move with their tests, and the after-run writes none; `caseModulesOf` reads relative sub-paths; library modules go to `helpers/` | None |
| R14 folder-line probe (SR-006) | `probes/catalog_folder_lines.py`, `catalog/move_list.py` (no-nesting rule), at `2da2ce0824` | 3,502 test files (36 Python/Go now included). 1,155 moves out of 69 folders. 706 lines, none nested. 0 files resolve wrongly. No folder outside the lines holds its own tests. 108 line-free containers. At most 34 lines per group, median 11. No clashes | Lines never nest (DEC-013); every move goes one level down | None |
| R14 what moving breaks | Same probe | Moved files: 1,004 have relative imports, 60 relative `vi.mock`, 214 `__dirname`/`import.meta.url`. Shapes: `createRequire(import.meta.url)` (package resolution, unaffected one level down inside the same package); `path.resolve(<dir of this file>, '<rel>')`; a `const` holding the file's directory, used later; `new URL('<rel>', import.meta.url)` | Mechanical rewrite with target equality (DEC-012) | Uses through a stored directory constant in template strings: listed for review |
| R14 live references | `git grep -F -f <moved subpaths>`, excluding historical records | 256 files, 546 lines (see Task Size) | Change inventory | None |
| ARCH-REV-001 MP-001 | Reviewer resolver over 11 tests added on `personal` | Under SR-005's nested lines, none was refused and 3 were misgrouped | Lines never nest; incoming tests are assigned at each refresh | None |
| TESTING.md on `personal` | `de78c96233`; TESTING.md:82-110, 230-236 | Impact procedure; decisions recorded "in the ticket's coverage investigation"; "Expand only for a stated reason" | The catalog is the map of steps 2–3; records go in named template sections (DEC-011) | None |
| Role templates | autobyteus-agents: implementation-handoff template "Checks Run" (:95-105); api-e2e coverage investigation "Existing Durable Coverage Inventory" (:99-113, validity words) and "Durable Coverage To Add/Update/Remove"; code-review report "Structural / Design Checks" (:149) | Places a plan can go already exist | One plan shape (AR-004) | None |
| Services object | `tests/helpers/studio-reads.ts:3-15`; `tests/e2e/helpers/studio-application-api-services.ts:28-98`; `src/api/graphql/studio-application-api-services.ts:19-45` | Two name lists, two fills. `runViewChildren` is not in the source type. Construction sites: 6 hand-built, 2 via `studio-reads`, 30 via the E2E helper, plus the container's own unit test | One owner (AR-005) | None |
| Layer survey | `assignment.tsv` by top folder | Server: unit, integration, e2e, app-data-migrations (integration-suffixed tests inside), architecture, agent-work-journal, real-release, docker/starter. Web: nuxt folders, electron, probes, phone cases, linux-install (Go). Packages. `test-support` harnesses. `scripts` (node, Python) | Ordered layer-key rule (AR-006) | None |

## Intended Change

- Publish the proved catalog as `TEST-CATALOG.md`.
- Move tests so that every folder line covers a one-group subtree and lines never nest.
- Add a check and a listing tool.
- Make the catalog the map of TESTING.md's impact investigation, with a defined record per role.
- Give the Studio services object one owner.

## Change Scope (Mandatory)

**In scope:** UC-001 to UC-008. UC-009 was already removed upstream and is kept as it is.
- `autobyteus-web/tests/e2e/helpers/` (new): the 4 library modules (`catalog/helper-moves.tsv`) and their importers' specifiers.
- `autobyteus-web/tests/e2e/helpers/mobile-shell-case-ids.mjs` `caseModulesOf`, its two callers (`mobile-shell-probe.mjs`, `tests/e2e/__tests__/mobile-shell-case-ids.spec.ts`), and a spec case for a case module in a sub-folder.
- `TEST-CATALOG.md` and `scripts/test-catalog/` are new. SR-008 and SR-009 widen the definition to type tests, `node:test` files, iOS XCTest and Android JUnit files (DEC-015): two new groups, eight new folder lines, four new layer keys, no move. SR-010 keys case modules and package files by their runner and adds the template and release-tool rows (DEC-016).
- The root `package.json` gets two scripts.
- The 1,151 moved files, the files that reference them, and the typecheck baselines change.
- In the server tests: `tests/helpers/studio-services.ts` (replaces `studio-reads.ts`), the E2E services helper, and 8 test files.
- `TESTING.md` gets additions only.
- In `autobyteus-agents`:
  - the implementation-engineer, api-e2e-engineer and code-reviewer `SKILL.md` files;
  - the implementation-handoff template, the api-e2e coverage-investigation template, the code-review-report template and the api-e2e testing-guideline template;
  - `shared/reusing-test-results.md`, under "Whole suites".

**Derived consumers of the catalog:**
- the check;
- the files command;
- the role records;
- the replay probe (`probes/catalog_replay.py`, re-pointed at `TEST-CATALOG.md` for AC-011).

**Deliberately left alone:**
- **TESTING.md's `de78c96233` procedure and whole-suite rule.** DEC-011 keeps them as they are.
- **Single-group folders keep their names** (DEC-010).
- **Release workflows** do not run the check.
- **Historical records** are not rewritten.
- **Suite speed-ups** are out of scope.

**Follow-ups:** none.

## Terminology

- **Group:** one product feature's tests. `others` is the group every ticket runs.
- **Folder line:** a catalog entry that gives one folder, whose subtree is all one group, to that group. Lines never nest.
- **Test file:** any one of these, outside `tickets/` and any `/tickets/` folder:
  - `*.test|spec.(js|jsx|ts|tsx|mjs|mts)`;
  - a `.mjs` under `autobyteus-web/tests/e2e/`, outside `fixtures/` and `helpers/`;
  - `test_*.py`;
  - `*_test.go`;
  - `*.type-test.ts` (a type test: compiled by its package's `test`, DEC-015);
  - `*.node-test.mjs` (a `node:test` file, DEC-015);
  - `*Tests.swift` under `autobyteus-ios/` (an XCTest file, DEC-015);
  - `*Test.kt` under `autobyteus-android/app/src/test/` or `autobyteus-android/app/src/androidTest/` (a JUnit file, DEC-015, SR-009).
- **Layer key:** the name of the command family that runs a test file; its command must run every file listed under it (DEC-016). TESTING.md "Test layers" owns each key's command.
- **Test Impact Plan, Independent Group Pick, Test Plan And Placement:** the three template sections defined below.

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Path (Evidence) | Target Path | Spine IDs |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | TESTING.md:82-110 impact steps; no map, no defined record | Same steps; groups and search from `TEST-CATALOG.md`; recorded in the handoff's Test Impact Plan; `test-catalog:files`; layer commands | DS-001 |
| UC-002 | Changed | Coverage investigation | Independent Group Pick first, then union, then the existing inventory and planned cases | DS-001 |
| UC-003 | Changed | Code review | Test Plan And Placement check | DS-001 |
| UC-004 | New | — | Librarian places the test or adds a group or line, then runs `check:test-catalog` | DS-002 |
| UC-005 | New | — | Check → catalog → files → resolve → report and exit | DS-002 |
| UC-006 | New | — | Files → catalog → files → resolve → layer keys → print | DS-003 |
| UC-007 | Refactored | Suites find tests by folder | Same discovery; mechanically rewritten paths | DS-004 |
| UC-008 | Changed | Merge reruns | Before the moves land: recompute and assign at each refresh. After: the check refuses misplaced incoming tests | DS-005 |
| UC-009 | Removed upstream | `de78c96233` | Unchanged | — |

## Relevant Supplemental Task Artifacts

| Artifact | Purpose | IDs | Relationship | Status |
| --- | --- | --- | --- | --- |
| `testing-md-proposal.md` | TESTING.md additions | REQ-008 | Copied into TESTING.md | Approved SR-007 |
| `catalog/test_catalog.py`, `build_catalog.py` | Group definitions and assignment rules; runtime ids renamed `<name>-runtime`; test-file definition widened | REQ-001, 002 | Generate the first `TEST-CATALOG.md`; rerun at each pre-move refresh | Input |
| `catalog/assignment.tsv`, `move-list.tsv` (from, to, group), `folder-lines.tsv` (trailing `/`) | At `2da2ce0824` | REQ-002, 006 | Input to the move tool and the generator | Input |
| `catalog/reviewed-overrides.tsv` | Librarian corrections | REQ-002 | Incoming tests' corrections are added here | Input |
| Replay probes and cases | AC-011 | REQ-010 | Rerun on the finished catalog | Reused |

## Task Design Health Assessment (Mandatory)

- **Change posture:** `Refactor` (the library) plus `Behavior Change` (where test plans are recorded).
- **Current design issue found:** `Yes`.
  - Folders mix groups.
  - Nothing maps tests to features.
  - The services name list has two owners and one dead entry.
- **Triggers that fire, and the response to each:**
  - **Data contract:** the catalog and the plan record (designed below).
  - **Responsibility overload:** mixed folders, resolved by the moves.
  - **Derived data:** a test's group is derived only by `catalog.mjs`.
  - **Ownership overlap:** the services list and the services fill (one owner); the plan shape (one shape).
  - **Several kinds or forms:** test files of several kinds and layers (the ordered layer rule).
  - **Example clarity:** handled by the examples below.
- **Not firing:** persisted data, hidden dependency, backward dependency.
- **Deliberate deviations:** none.
- **Root cause:** `File Placement Or Responsibility Drift` and `Duplicated Policy Or Coordination`.
- **Refactor needed now:** `Yes`. Evidence: R9–R14 and ARCH-REV-001.

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

### Contract 1: `TEST-CATALOG.md`

**Location:** the repository root. Its "How to use" section restates the format for librarians.

| Record | Where In The File | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- |
| Group | heading `` ### `<id>`: <title> `` under `## Groups` | id | `[a-z0-9-]+`, unique | Librarians (first version generated) | `catalog.mjs`, engineers, replay |
| Group | same | title | The feature | Librarians | Engineers, replay |
| Group | `- Proves:` | proves | What its tests prove | Librarians | Engineers, replay |
| Group | `- Needed when:` | needed when | Which changes need it | Librarians | Engineers, replay |
| Group | `- Code:` | code | Where the feature's source lives (prose) | Librarians | Engineers, replay |
| Folder line | under `- Folders:`, items `` - `<path>/` `` | path | Repository-relative folder ending in `/`. It covers every test file under it. Lines never nest | Librarians | `catalog.mjs` |
| Cross-cutting list | `## Changes that reach other features`, a numbered list | — | Kinds of change and the groups each adds | Librarians | Engineers, replay |

**Invariants.** `check:test-catalog` enforces each of these, with exit 1:
- every test file sits under exactly one line;
- every line names an existing folder, not a file;
- every line covers at least one test;
- no path repeats;
- no line lies inside another line's folder;
- every group has a line;
- every group id is unique;
- every line belongs to a defined group;
- every catalog line parses.

The check exits 2 when it cannot read the catalog or run git.

**Lifecycle.**
- The first version is generated once by a ticket-folder script, from `test_catalog.py` (`GROUPS`, `CROSS_CUTTING`, `code_areas`) and `folder-lines.tsv`.
- From then on it is edited by hand. The ticket-folder Python is kept as evidence only.
- `scripts/test-catalog/` gets its own line under `others`, beside `scripts/module-cycles/`.

**Example.** A test added at `autobyteus-web/stores/__tests__/x.spec.ts` after the moves: `stores/__tests__/` holds only group sub-folders and has no line, so the check refuses the file. The engineer puts it in `stores/__tests__/<group>/`.

```markdown
### `work-journal`: Work journal
- Proves: a run's Work Journal is written, rendered and searched
- Needed when: journal rendering, its tool-result content or its storage changes
- Code: `autobyteus-server-ts/src/agent-work-journal/`
- Folders:
  - `autobyteus-server-ts/tests/agent-work-journal/rendering/work-journal/`
  - `autobyteus-server-ts/tests/agent-work-journal/storage/`
```

### Contract 2: the test plan record (AR-004)

There is one shape. The words are the ones the api-e2e template already uses for validity, mapped to TESTING.md step 3:

| TESTING.md step 3 word | Template word |
| --- | --- |
| keep | `Still Valid` |
| update | `Needs Update` |
| replace | `Replace` |
| remove | `Stale / Remove` |
| add | `Add` |

| Record | Where | Fields | Written By, When | Read By |
| --- | --- | --- | --- | --- |
| Test Impact Plan | Implementation handoff, a new section before "Checks Run" | **Picked groups** (Group, Reason, Cross-cutting kind or `—`). **Unaffected areas** (the groups not picked, grouped by one reason each). **Search** (Name or owner, Command, Tests found). **Coverage decisions** (Test path or case, Group, Decision, Behavior / AC IDs, Reason). **Selected to run** (Check IDs in Checks Run) | Implementation engineer, before changing code; updated when the change grows | API/E2E (after its own pick), code reviewer |
| Independent Group Pick | API/E2E coverage investigation, a new section before "Existing Durable Coverage Inventory" | **Picked groups** (same columns). **Union** (Group, In which pick, What API/E2E does with it) | API/E2E, before it reads the handoff's Test Impact Plan | Code reviewer |
| Test Plan And Placement | Code-review report, a new row block in "Structural / Design Checks" | Tests changed outside the union of picked groups (path, finding or `None`); added, moved or renamed tests (path, folder right, name right); catalog entries changed or needed; `check:test-catalog` result | Code reviewer | Engineers, delivery |

The existing "Existing Durable Coverage Inventory" and "Durable Coverage To Add/Update/Remove" sections keep their roles for API/E2E's coverage. The handoff's coverage decisions use the same words.

When a project has no test catalog, each section says `N/A — no test catalog` and the TESTING-guided plan goes in its existing places.

### Data Contract Validation

| UC ID | Step | Reads | Writes | Served? |
| --- | --- | --- | --- | --- |
| UC-001 | Pick, search, decide, select | Catalog fields, search output | Test Impact Plan | Yes |
| UC-002 | Independent pick, union | Catalog, then the handoff's plan | Independent Group Pick | Yes |
| UC-003 | Compare picks with the diff; placement | Both records, diff, check | Test Plan And Placement | Yes |
| UC-005 | Each refusal | Lines, file list | Report | Yes |
| UC-006 | List with layer keys | Lines, file list | stdout | Yes |
| UC-008 | Incoming test in a split folder | Lines | Refusal | Yes. The probe checks that no folder outside the lines holds its own tests. Under the SR-005 lines the reviewer's 11-file walk showed 0 refused and 3 misgrouped |

- **Checks run:** `probes/catalog_folder_lines.py` at `2da2ce0824`, read-only (R14, SR-006 row).
- **Contract changes made by the validation:**
  - lines never nest (AR-001);
  - the test-file definition covers Python, Go and probes in sub-folders;
  - the plan record gets one shape (AR-004).

## Persisted Data / State Transition Decision

`Not Affected`. The change touches no app data.

## Data-Flow Spine Inventory

| Spine ID | Scope | Use Case(s) | Attached At | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | UC-001, 002, 003 | - | Ticket documents | Tests run; review verdict | TESTING.md procedure, through the template sections | Choosing tests |
| DS-002 | Primary | UC-004, 005 | - | `pnpm check:test-catalog` | Exit and report | `check.mjs` | Library stays organized |
| DS-003 | Primary | UC-006 | - | `pnpm test-catalog:files <ids>` | List with layer keys | `files.mjs` | Exact files and commands |
| DS-004 | Primary | UC-007 | - | Suite command | Same tests and results | Suite configs | Moves preserve behavior |
| DS-005 | Primary | UC-008 | - | Base merge | Catalog true on the merged tree | The engineer who merges | Base drift |
| DS-006 | Bounded local | UC-005, 006 | DS-002 and DS-003 at "resolve" | Lines and files | file → line, problems | `catalog.mjs` | One resolver |

**Area:**
- `TEST-CATALOG.md`;
- `scripts/test-catalog/*`;
- the root `package.json`;
- TESTING.md;
- the skills and templates;
- the moved files and their references;
- the services helpers and their 8 users plus the E2E helper.

## Primary Execution Spine(s)

- **DS-001:** `Ticket docs -> TEST-CATALOG.md -> Picked groups + cross-cutting -> Search -> Coverage decisions (handoff Test Impact Plan) -> test-catalog:files -> layer commands`; then `API/E2E Independent Group Pick -> union -> its inventory and planned cases`; then `Code review: Test Plan And Placement`.
- **DS-002:** `pnpm check:test-catalog -> check.mjs -> parseCatalog -> listTestFiles -> resolve -> problems, plus a case module no probe imports (runnersIn, SR-010) -> exit 0/1/2`.
- **DS-003:** `pnpm test-catalog:files <ids> -> files.mjs -> parseCatalog -> listTestFiles -> resolve -> runnersIn (SR-010) -> layerOf each file with the runners -> print by group, then layer key, then path (unknown id -> exit 1)`.
- **DS-004:** `suite command -> unchanged config -> layer folder discovery -> moved file -> rewritten paths -> same assertions`.
- **DS-005:**
  - Before the moves land: `merge personal -> build_catalog.py -> diff new test files -> librarian assigns (reviewed-overrides.tsv) -> move_list.py -> catalog_folder_lines.py -> reference search -> regenerate TEST-CATALOG.md`.
  - After the moves land: `merge personal -> check:test-catalog -> fix refusals (move the incoming test, or add a line)`.

## Return Or Event Spine(s)

N/A.

## Bounded Local / Internal Spines

**DS-006** (`catalog.resolve`): `for each test file, the line whose path prefixes it (at most one, since lines never nest) -> unmatched files -> lines with no files -> nested and repeated lines`.

## Spine Narratives (Mandatory)

| Spine | Narrative | Owner |
| --- | --- | --- |
| DS-001 | The impact investigation uses the catalog as its map. Each role records its part in one named section; the API/E2E engineer picks before reading the implementation pick | TESTING.md, via the templates |
| DS-002 | The check reports every broken invariant | `check.mjs` |
| DS-003 | Lists each picked group's files with the key whose command runs them | `files.mjs` |
| DS-004 | Suites run unchanged over the moved files | Suite configs |
| DS-005 | Before the moves land, the catalog follows the base by recomputation; after, the check is the net | The merging engineer |

## Spine Actors / Main-Line Nodes

The engineer and their records, `TEST-CATALOG.md`, `catalog.mjs`, `check.mjs`, `files.mjs`, and the suite configs.

## Ownership Map

```text
TEST-CATALOG.md (planned)
- Decides: groups, their descriptions, their folders. Creates: group ids. Holds: the text.
- Used by: DS-001, DS-002, DS-003, DS-006. Does not own: test-file definition, resolution, layer keys (catalog.mjs); commands (TESTING.md).

scripts/test-catalog/catalog.mjs (planned)
- Decides: the catalog format parse; the test-file definition; prefix resolution and every invariant problem; the layer key of a file (layerOf, ordered rule below).
- Holds: none (pure functions; listTestFiles runs `git ls-files --cached --others --exclude-standard` in the root it is given).
- Used by: DS-002, DS-003, DS-006. Does not own: output text, exit codes.

scripts/test-catalog/check.mjs, files.mjs (planned)
- Decide: arguments, output layout, exit codes:
  - check: 0 clean; 1 problems, catalog parse problems included; 2 unreadable catalog or git failure;
  - files: 0; 1 unknown id or parse problems; 2 unreadable input.
- Hold: none.

tests/helpers/studio-services.ts (planned; replaces tests/helpers/studio-reads.ts)
- Decides: the service names, as a `Record<keyof StudioServices, true>` literal, where
  StudioServices = Parameters<typeof configureStudioApplicationApiServices>[0]. A missing or extra key fails the typecheck.
- Also owns the one throwing fill, unavailableService(name), whose message names the service and the property.
- Exports:
  - studioServicesWith(given) -> the full object, with every service not given set to the throwing fill;
  - withStudioServices(given, run), the scoped form that registers, runs and closes.
- Used by: 6 hand-built sites, 2 former studio-reads users, and the E2E helper.
- Does not own: the services.

tests/e2e/helpers/studio-application-api-services.ts (existing, modified)
- Now: its own list and fill (:28-98).
- After: configureE2eStudioApplicationApiServices registers studioServicesWith({...its defaults, ...overrides}), with its defaults
  (definition services, NO_DELEGATIONS readers and streams) unchanged. Its own fill and list go.

TESTING.md (existing, modified): additions only (testing-md-proposal.md).
Role templates (existing, modified): the three sections of Contract 2.
```

### Layer-key rule (`layerOf`, first match wins)

`layerOf(path, runners)` reads the path and, for rows 9 and 20, the runner that `runners` gives (SR-010, DEC-016):
`runners.probeOf(caseModule)` (the probe that imports it, directly or through another case module, or null),
`runners.runArgsOf(caseModule)` (the probe arguments its `// test-catalog-run:` line declares, or null; SR-011),
`runners.scriptsOf(dir)` (the `scripts` of `<dir>/package.json`) and `runners.hasPackageJson(dir)`. `files.mjs` and
`check.mjs` build `runners` once with `runnersIn(root, files)`, which reads the `.mjs` test files under
`autobyteus-web/tests/e2e/` for `from '…-cases.mjs'` and `import('…-cases.mjs')` specifiers and resolves each against its
importer's folder, and reads each case module's `// test-catalog-run: <arguments>` line.

| # | Path rule | Key | Command, owned by TESTING.md "Test layers" |
| --- | --- | --- | --- |
| 1 | `**/*.node-test.mjs` (SR-008) | `node-test` | `node --test <file>` |
| 2 | `autobyteus-server-ts/tests/real-release/` | `server-real-release` | `pnpm -C autobyteus-server-ts test:voice-input-real-release` (gated) |
| 3 | `autobyteus-server-ts/tests/release/` (SR-010) | `server-release-record` | Release only: `pnpm -C autobyteus-server-ts migrations:record-released` writes the released migration order (RELEASE.md); skipped in every other run, and a ticket does not run it |
| 4 | `autobyteus-server-ts/docker/starter/tests/` | `server-starter` | `pnpm -C autobyteus-server-ts test:starter` |
| 5 | `autobyteus-server-ts/tests/e2e/` | `server-e2e` | `vitest run <file>` under `env -i` |
| 6 | `autobyteus-server-ts/tests/integration/`, or `autobyteus-server-ts/tests/**/*.integration.test.ts` | `server-integration` | `test:integration` (prerequisites check) |
| 7 | other `autobyteus-server-ts/tests/` | `server-unit` | `test:unit`, or `vitest run <file>` |
| 8 | `autobyteus-web/electron/` | `web-electron` | `test:electron` |
| 9 | `autobyteus-web/tests/e2e/**/*-cases.mjs` (SR-010: by its importing probe) | `web-phone-case` when `probeOf` is `autobyteus-web/tests/e2e/phone/mobile-shell-probe.mjs`; otherwise `web-probe-case:<probe path> <arguments>`, the arguments from `runArgsOf` (SR-011) | `web-phone-case`: `test:e2e:mobile-shell --cases=<ids>`. `web-probe-case:<probe> <arguments>`: `node <probe> <arguments>`, exactly; no package script stands in for it |
| 10 | `autobyteus-web/tests/e2e/**/*.mjs` | `web-probe` | `node <file>` |
| 11 | `autobyteus-web/linux-install/` | `web-linux-install` | `go test ./...` in that folder |
| 12 | other `autobyteus-web/` | `web-nuxt` | `test:nuxt <file> --run` |
| 13 | `test-support/<name>/` | `harness:<name>` | `pnpm test:<name>` |
| 14 | `scripts/tests/test_*.py` | `scripts-python` | `python3 -m unittest <file>` |
| 15 | other `scripts/` | `scripts-node` | `node --test <file>` |
| 16 | `autobyteus-android/app/src/test/` (SR-009) | `android-unit` | in `autobyteus-android`: `./gradlew :app:testDebugUnitTest --tests <class>` |
| 17 | `autobyteus-android/app/src/androidTest/` (SR-009) | `android-device` | in `autobyteus-android`, emulator or device: `./gradlew :app:connectedDebugAndroidTest` |
| 18 | `autobyteus-ios/` (SR-008) | `ios` | `xcodebuild … -only-testing:<target> test` (macOS + Xcode; `<target>` is the file's first folder under `autobyteus-ios/`) |
| 19 | `autobyteus-application-devkit/templates/` (SR-010) | `devkit-template` | `pnpm application-sdk:verify-packed --installed-pnpm-only`: it creates a starter from the packed template and runs its `test` (the template has no install of its own) |
| 20 | anything else: the nearest folder `<dir>` with a `package.json` (or `.`), and the file's path relative to it | `package:<dir>` when `scripts.test` names that relative path or no script names it; `package-script:<dir>#<script>` when a script other than `test` names it and `test` does not (the first such script by name) (SR-010) | `package:<dir>`: `pnpm -C <dir> test`. `package-script:<dir>#<script>`: `pnpm -C <dir> <script>` |

A script "names" a path when the path occurs in its text bounded by a space, a quote or the text's start or end.

### SR-008 delta (code review CRR-001 CR-001, DEC-015; Android added at SR-009)

The approved SR-007 design stands; SR-008 and SR-009 change only what a test file is and where the new kinds go. The
definition is checked against a search by test-framework marker, which finds no other kind (R18).

- **`isTestFile`** (`scripts/test-catalog/catalog.mjs`) also accepts `*.type-test.ts`, `*.node-test.mjs` and
  `^autobyteus-ios/.*Tests\.swift$` and `^autobyteus-android/app/src/(test|androidTest)/.*Test\.kt$`, with the same
  `tickets/` exclusion. Its doc comment states the widened definition.
- **`layerOf`** gains row 1 (`*.node-test.mjs` → `node-test`, decided first because the file name, not the folder,
  decides the runner) rows 15 and 16 (`autobyteus-android/app/src/test/` → `android-unit`, `…/androidTest/` → `android-device`) and row 17
  (`autobyteus-ios/` → `ios`), all before the `package:` walk, since neither folder has a `package.json`. Type tests need no row: the `package:` walk reaches their SDK package, whose `test` compiles them.
  `catalog.test.mjs` gets one case per new row and `isTestFile` cases for each new kind (both Android source sets) and
  for helpers that are not tests (`autobyteus-ios/AutoByteusMobileCoreTests/Media/StubNodeProtocol.swift`,
  `autobyteus-android/app/src/test/java/org/autobyteus/mobile/media/TinyHttpServer.kt`,
  `autobyteus-android/app/src/androidTest/java/org/autobyteus/mobile/media/RangeFileServer.kt`).
- **`TEST-CATALOG.md`:** the definition paragraph lists the three kinds; a new group `ios-app` (title "iOS app (native
  wrapper)"; Proves: the native wrapper's core logic, its hosted transport-security decision and its simulator UI
  smoke; Needed when: changes to `autobyteus-ios/`, or to a phone screen or the demo build its UI tests drive; Code:
  `autobyteus-ios/`) with three folder lines; `build-release` gains the three `autobyteus-web/scripts/*/__tests__/`
  lines; a new group `android-app` after `ios-app` (title "Android app (native wrapper)"; Proves: the Android
  wrapper's connection, pairing, media, web-shell policies and data migration on the JVM, and its window, insets,
  downloads and media player on a device; Needed when: changes to `autobyteus-android/`, or to a phone screen its
  device tests drive; Code: `autobyteus-android/`) with lines `autobyteus-android/app/src/test/` and
  `autobyteus-android/app/src/androidTest/`. R17 and R18: 73 files resolve, 8 new lines (715 in all), none nested,
  no file moves; 3,573 test files.
- **TESTING.md** (proposal section 2) lists the `node-test`, `android-unit`, `android-device` and `ios` keys with their commands, and says that
  `package:<dir>`'s `test` compiles the type tests.
- **Not in this ticket:** a package script or workflow that runs the 13 `node-test` files (FU-009; all 78 tests pass
  by hand, R17) and iOS or Android runs (Xcode and a simulator; Gradle with the Android SDK, and an emulator or device for
  `android-device`; the keys name the commands, the catalog only places the files).

### SR-010 delta (code review CRR-003 CR-004, DEC-016)

The SR-009 design stands; SR-010 changes how three kinds of file get their key, adds two path rows, and adds one check.

- **Cause.** A key was decided by the path alone. That holds for most layers, whose command selects by folder. It
  fails where the runner is not the folder: a case module runs only inside the probe that imports it, and a package
  file named in a script runs only through that script. R19: 13 desktop case modules, 4 devkit files, the devkit
  template's test and the server's release recording tool had keys whose command does not run them.
- **`catalog.mjs`:** `layerOf(path, runners)` replaces `layerOf(path, hasPackageJson)` (rows 3, 9, 19 and 20 above).
  A new `runnersIn(root, files)` builds `probeOf`, `scriptsOf` and `hasPackageJson`; `packageJsonIn` folds into it.
  `probeOf` follows a case module imported by another case module up to its probe; a case module with several probes
  takes the phone probe when it is one, else the first by path (R19: none has several today).
- **`check.mjs`:** refuses, with exit 1, a `*-cases.mjs` test file that no probe imports ("case module `<path>` is
  imported by no probe; no command runs it"), and (SR-011) a case module of a probe other than the phone probe that has
  no `// test-catalog-run:` line or more than one ("case module `<path>` does not declare the arguments of
  `<probe>` that run it"). R19: none orphaned today; the 13 desktop modules gain their line in this ticket.
- **The run declaration (SR-011, AR-014).** A probe may run a case module only behind a flag, so an import is not a
  run. Each non-phone case module carries one line `// test-catalog-run: <arguments>`: the arguments of its probe
  that make every case of the module run (`(none)` when the plain `node <probe>` runs them all). The module's author
  keeps it true; the check enforces only its presence, the AC-004 proof its effect. Values at `843d3ec180` (R19):
  `settings/switch-settings-cases.mjs` `--settings=all`; `projects/projects-voice-cases.mjs` `--voice-input`; each of
  the 9 modules of `collaboration/delegated-launch-defaults-probe.mjs` `--cases <its ids>` (required for SSR, RXM and
  WVC, which register only when selected; used for all 9 so each module runs alone);
  `collaboration/stopped-delegator-org-lookups-cases.mjs` `--cases SDV-08`;
  `projects/project-manager-ux-task-locator-cases.mjs` `--cases <the ids it defines>`. The implementing engineer reads
  each module's ids from the probe and the module, not from a name pattern.
- **Tests.** `catalog.test.mjs`: one case per changed or new row (3, 9 with the phone probe, with a desktop probe, through
  another case module and with none; 19; 20 with `test` naming the file, another script naming it, and no script
  naming it), `runnersIn` on a temporary tree (static and dynamic imports, a relative `../` specifier). `commands.test.mjs`:
  the check's refusals of an orphaned case module and of a non-phone case module with zero or two run lines; `runnersIn`
  reading the run line (SR-011).
- **TESTING.md** (proposal section 2): the keys `server-release-record`, `web-probe-case:<probe> <arguments>`, `devkit-template` and
  `package-script:<dir>#<script>` with their commands, in `layerOf` order.
- **Proof (AC-004).** After the change, repeat API-05's comparison over every key: each Vitest key's command selects
  every file listed under it (`vitest list --filesOnly`), each `package:` and `package-script:` file is named or
  selected by its script, each case module runs under its key's command (its case ids appear as run in the probe's results for that command, or the probe's gate is read and the declared arguments satisfy it; SR-011), and the keys for Go, Python,
  Android, iOS and the template are read against their commands. Expected: 0 files whose command does not run them.
- **Not in this ticket:** `test:e2e:mobile-shell --cases=<id>` passes silently for an id it does not know (older than
  this ticket; FU-010).

## Thin Entry Facades / Public Wrappers

`check.mjs` and `files.mjs` are CLI entries. Each owns only its arguments, output and exit codes.

## Off-Spine Concerns Around The Spine

| Concern | Spines | Serves | Responsibility |
| --- | --- | --- | --- |
| Git file listing | DS-002, 003 | `catalog.mjs` | Tracked and untracked, non-ignored files |
| One-time move tool (`probes/apply_moves.mjs`, ticket folder) | DS-004 | The build | Inputs: `move-list.tsv` and `helper-moves.tsv`. `git mv` each file, and each test's `__snapshots__/<file>.snap` to `<new folder>/__snapshots__/`. Rewrite relative specifiers and file-relative path literals in moved files and in their importers, with target equality. Resolution check. Report of uses it cannot read. Change log used by the comparison. Kept only in the ticket folder |
| One-time catalog generator (ticket folder) | DS-005 | The build | Writes `TEST-CATALOG.md`; reruns at pre-move refreshes |
| Suite comparison script (ticket folder) | DS-004 | AC-006 | Normalized before/after comparison |

## Existing Capability / Subsystem Reuse Check

| Need | Search Terms | Found | Decision |
| --- | --- | --- | --- |
| Catalog tool | `catalog`, `test-map`, `ls-files` in `scripts/`, `test-support/`, package scripts | None. `module-cycles` covers another subject | Create, in its pattern |
| Services builder | `SERVICE_NAMES`, `configureStudioApplicationApiServices`, `new Proxy`, `unavailableService` | `studio-reads.ts:3-15`; E2E helper `:28-98` | Extend into one owner |
| Plan record | "coverage investigation", "Checks Run", validity words | api-e2e inventory (:99-113); handoff Checks Run (:95-105); code-review structural checks (:149) | Extend with three sections; reuse the validity words |
| Whole-suite rule | "whole suite", "Expand only" | TESTING.md:230; reusing-test-results.md:56-62 | Reuse unchanged |

## Main Domain Subject Naming Check

| Subject | Name | Decision |
| --- | --- | --- |
| Catalog and commands | `TEST-CATALOG.md`, `check:test-catalog`, `test-catalog:files` | Keep |
| Runtime groups | `autobyteus-runtime`, `codex-runtime`, `claude-runtime`, `antigravity-runtime`, `acp-runtime`, `grok-runtime`, `deepseek-runtime` | Applied in `test_catalog.py`, `reviewed-overrides.tsv` and the move list (SR-006) |
| Services owner | `studio-services.ts` (was `studio-reads.ts`, which never held only reads) | Rename |
| Plan sections | Test Impact Plan / Independent Group Pick / Test Plan And Placement | New, one meaning each |

## Ownership Overlap Check (Mandatory)

| Pass | Item | Owners | Verdict | Change |
| --- | --- | --- | --- | --- |
| 1 | Group of a test file | `catalog.mjs`; `test_catalog.py` (pre-move only) | One owner after the build | — |
| 1 | Test-file definition | `catalog.mjs`; `build_catalog.py` regex | One owner; the regexes are identical at build time | — |
| 1 | Studio service names | `studio-reads.ts:3-6`; E2E helper `:54-98`; 6 tests | One owner | `studio-services.ts` |
| 1 | Throwing fill | E2E `unavailableService`; tests' Proxies | One owner | `studio-services.ts` |
| 1 | Test-selection procedure | TESTING.md `de78c96233`; SR-005 proposal | One owner (TESTING.md); the proposal adds a map only | DEC-011 |
| 1 | Plan record shape | api-e2e inventory; handoff; new sections | One shape, validity words | Contract 2 |
| 1 | Layer → command | TESTING.md "Test layers"; `layerOf` | Separate owners: `layerOf` decides the key, TESTING.md the command for the key | A command change touches only TESTING.md; a new layer folder touches only `layerOf` and adds a key row |
| 2 | Re-check | — | Nothing new | — |

## Ownership Boundaries / Boundary Encapsulation Map

- The commands depend only on `catalog.mjs`. Neither command re-parses the markdown or re-matches paths.
- Tests build the services object only through `studio-services.ts`, or the E2E helper that uses it. The container's own unit test (`tests/unit/api/graphql/studio-application-api-services.test.ts`) stays direct, because it tests the container.

## Dependency Rules

| From | To | Used By | Rule |
| --- | --- | --- | --- |
| `scripts/test-catalog/check.mjs`, `files.mjs` | `scripts/test-catalog/catalog.mjs` | DS-002, 003 | Allowed |
| `catalog.mjs` | `node:fs`, `node:path`, `node:child_process` | Listing, reading | Allowed; nothing else, and no build output |
| `scripts/test-catalog/*` | workspace packages, `tickets/` | — | Forbidden |
| `tests/e2e/helpers/studio-application-api-services.ts` | `tests/helpers/studio-services.ts` | REQ-007 | Allowed (one-way; `tests/helpers` imports nothing from `tests/e2e/helpers`) |
| 8 server tests | `tests/helpers/studio-services.ts` | REQ-007 | Allowed |
| `tests/helpers/studio-services.ts` | `src/api/graphql/studio-application-api-services.ts` (type and function) | REQ-007 | Allowed |

- **Contracts:** the catalog format, owned by `TEST-CATALOG.md` "How to use", read by `catalog.mjs`.
- **Process-wide bindings:** none.

## Interface Boundary Mapping

| Interface | Responsibility |
| --- | --- |
| `parseCatalog(text) -> { groups, lines, problems }` | Parse |
| `isTestFile(path)` | Test-file definition |
| `listTestFiles(root)` | Listing |
| `resolve(lines, files, statPath) -> { lineOf, problems }` | Invariants; `statPath` is passed in so tests use fixtures |
| `layerOf(path, runners)` | Layer key; the runners (case module → probe and its declared run arguments, package scripts, package folders) are passed in (SR-010, SR-011) |
| `runnersIn(root, files)` | Builds the runners once from the tree (SR-010) |
| CLI `check:test-catalog` | Exit 0/1/2 |
| CLI `test-catalog:files <id>…` | Exit 0/1/2 |

All interfaces are singular and explicit.

## Subsystem / Capability-Area Allocation

| Area | Owns | Decision |
| --- | --- | --- |
| `scripts/test-catalog/` | Tool | Create |
| Repository root docs | `TEST-CATALOG.md`; TESTING.md additions | Create / Extend |
| Server test helpers | Services owner | Extend and rename |
| autobyteus-agents skills and templates | Role records | Extend |

## Final File Responsibility Mapping

| File | Concern |
| --- | --- |
| `scripts/test-catalog/catalog.mjs` | Format, definition, listing, resolution, layer key |
| `scripts/test-catalog/check.mjs` | Check command |
| `scripts/test-catalog/files.mjs` | Files command |
| `scripts/test-catalog/catalog.test.mjs` | Parse, resolve, every refusal, the layer rule (one case per row) |
| `scripts/test-catalog/commands.test.mjs` | Both commands on a temporary git repository: exit codes 0/1/2, output, unknown id |
| `autobyteus-server-ts/tests/helpers/studio-services.ts` | Services name list, fill and builder |

## Target Subsystem / Folder / File Mapping

| Path | Change | Responsibility / Note |
| --- | --- | --- |
| `TEST-CATALOG.md` | Add | The catalog. SR-008/009: the definition paragraph widened (DEC-015); a new group `android-app` after `ios-app` with lines `autobyteus-android/app/src/test/` and `autobyteus-android/app/src/androidTest/`; a new group `ios-app` after `phone` with lines `autobyteus-ios/AutoByteusMobileAppHostedTests/`, `autobyteus-ios/AutoByteusMobileCoreTests/`, `autobyteus-ios/AutoByteusMobileUITests/`; `build-release` gains `autobyteus-web/scripts/electron-e2e/__tests__/`, `autobyteus-web/scripts/electron-launch/__tests__/`, `autobyteus-web/scripts/isolated-app/__tests__/`. The SDK type tests are already under `app-sdks` lines |
| `scripts/test-catalog/*` (5 files) | Add | The tool; folder line under `others`. SR-008: `isTestFile` and `layerOf` widened, with their test cases ("SR-008 delta"). SR-010: `layerOf(path, runners)`, `runnersIn`, the orphaned-case-module refusal, with their test cases ("SR-010 delta") |
| `package.json` (root) | Modify | `"check:test-catalog": "node scripts/test-catalog/check.mjs"`, `"test-catalog:files": "node scripts/test-catalog/files.mjs"` |
| 1,151 files in `catalog/move-list.tsv` | Rename/Move | One level down into `<folder>/<group>/`; renamed when a name misleads (recorded in the move tool's log) |
| Relative specifiers and file-relative path literals in moved files, and in files that import moved files | Modify | Same absolute targets |
| `autobyteus-web/package.json` (90), both `typecheck-baseline.json` (keys renamed, counts equal), `autobyteus-web/nuxt.config.ts`, `autobyteus-web/tsconfig.cross-package-tests.json`, `autobyteus-server-ts/tests/architecture/agent-provider-composition-boundaries.test.ts`, `scripts/release_smoke.py`, `scripts/tests/test_release_smoke.py`, `scripts/check_repository_artifact_hygiene.py`, `test-support/live-e2e/run-live-e2e.mjs`, `scripts/check-declared-imports.mjs`, docs (web `docs/*.md`, server `docs/modules/*.md`, READMEs), `TESTING.md` path mentions | Modify | New paths (the full list is from the reference search, rerun at each refresh) |
| `autobyteus-web/tests/e2e/{history-entries,mobile-shell-case-ids,token-statistics-seed,mobile-demo-probe-support}.mjs` | Rename/Move | To `autobyteus-web/tests/e2e/helpers/` (DEC-014); importers' specifiers rewritten; `scripts/check-declared-imports.mjs:36` path updated |
| `autobyteus-web/tests/e2e/helpers/mobile-shell-case-ids.mjs` | Modify | `caseModulesOf` returns every relative `*-cases.mjs` specifier (`from '(\.{1,2}/[^']*-cases\.mjs)'`); callers resolve it against the probe's own folder |
| `autobyteus-web/tests/e2e/phone/mobile-shell-probe.mjs`, `autobyteus-web/tests/e2e/__tests__/mobile-shell-case-ids.spec.ts` | Modify | Resolve the specifiers; the spec gains a case for a module in another folder |
| `autobyteus-server-ts/tests/unit/agent-execution/prompt/__snapshots__/collaboration-prompt-sections.test.ts.snap` | Rename/Move | With its test, to `prompt/collaboration/__snapshots__/` |
| `autobyteus-server-ts/tests/helpers/studio-reads.ts` | Remove | Replaced by `studio-services.ts` |
| `autobyteus-server-ts/tests/helpers/studio-services.ts` | Add | Services owner |
| `autobyteus-server-ts/tests/e2e/helpers/studio-application-api-services.ts` | Modify | Builds through `studioServicesWith` |
| `org-owned-cached-graphql.integration.test.ts`, `registered-package-team-update-graphql.integration.test.ts`, `run-file-changes-api.integration.test.ts`, `team-communication-api.integration.test.ts`, `reload-agent-package-definitions.test.ts`, `personal-settings-write-forms.test.ts`, `team-run-token-usage-rollup.test.ts`, `application-run-single-stop.integration.test.ts` | Modify | Use the builder; drop `runViewChildren` |
| `TESTING.md` | Modify | The three additions of the proposal |
| autobyteus-agents: `agents/implementation-engineer/skills/implementation-engineer/SKILL.md` and `templates/implementation-handoff-template.md` | Modify | Test Impact Plan |
| autobyteus-agents: `agents/api-e2e-engineer/skills/api-e2e-engineer/SKILL.md`, `templates/api-e2e-coverage-investigation-template.md`, `templates/testing-guideline-template.md` | Modify | Independent Group Pick; a guideline section for a test catalog |
| autobyteus-agents: `agents/code-reviewer/skills/code-reviewer/SKILL.md`, `templates/code-review-report-template.md` | Modify | Test Plan And Placement |
| autobyteus-agents: `shared/reusing-test-results.md` "Whole suites" | Modify | One sentence: a project's catalog groups bound a rerun |
| Historical records | Keep | — |

## Folder Boundary Check

- Every move stays in its folder, one level down, so layer discovery is unchanged.
- 108 containers hold no test files of their own.
- At most 34 lines per group.

## Legacy Removal Policy (Mandatory)

- **Removed:**
  - the duplicate services list and fill;
  - `runViewChildren`;
  - `studio-reads.ts`;
  - old test paths.
- **Compatibility kept:** `None`.

## Removal / Decommission Plan (Mandatory)

| Item | Why | Replaced By |
| --- | --- | --- |
| `tests/helpers/studio-reads.ts` | Second name for the services owner | `studio-services.ts` |
| E2E helper's `unavailableService` and list | Second owner | `studio-services.ts` |
| `runViewChildren` in the list and 4 tests | Dead: not in `StudioApplicationApiServices` (`src/api/graphql/studio-application-api-services.ts:19-40`) | — |
| Hand-built Proxies in 6 tests | Duplicate | Builder |
| Old test paths | Moved | New paths |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Decision | Replacement |
| --- | --- | --- |
| Alias scripts or symlinks at old probe paths | Rejected | Rename detection; the check refuses misplaced incoming tests |
| `rt-*` ids beside the new ids | Rejected | Evidence keeps the old ids as history |
| Re-exporting `studio-reads.ts` | Rejected | Importers updated |

## Concrete Examples / Shape Guidance

| Topic | Good | Avoided | Why |
| --- | --- | --- | --- |
| Moving a mixed folder | `stores/__tests__/agentRunStore.spec.ts` → `stores/__tests__/agent-runs/agentRunStore.spec.ts`; `stores/__tests__/` keeps no tests and has no line | Keeping a `stores/__tests__/` line for the main group (SR-005) | A new spec there would be absorbed |
| Path rewrite | In a moved file, `path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')` → `'../../..'`, checked to the same absolute folder | Text replace of `'../'` | Equality, not a guess |
| Test Impact Plan row | `agent-runs` — "the run status enum changes"; search `RunStatus.Lost` → 3 files; `…/agent-run-status.test.ts`, `Needs Update`, AC-002 | "Run the server unit suite" | Recordable and reviewable |
| Services | `studioServicesWith({ agentDefinitionService })` | A `new Proxy` per test with its own name list | One list |

## Change / Refactor Sequence

1. **Refresh** (DS-005). Merge the current `origin/personal`.
   - Rerun `build_catalog.py`. Every test file not in the last `assignment.tsv` is assigned by a librarian pick; a correction goes to `reviewed-overrides.tsv`.
   - Rerun `move_list.py`, `catalog_folder_lines.py` (0 clashes, 0 wrong, 0 stranded) and the reference search.
   - Record the commit.
2. **Generate `TEST-CATALOG.md`** (with `scripts/test-catalog/` under `others`). Add `scripts/test-catalog/` and its tests, plus the root scripts. On the pre-move tree the check refuses exactly the moved files' current folders: every folder line names its target folder, which does not exist yet, and the files outside the lines are the move list.
3. **Baseline.** On the recorded commit, run each Vitest and node-test suite with JSON output, one heavy run at a time, server E2E under `env -i`:
   - server `test:unit`, `test:integration`, `test:e2e` and `test:starter`;
   - web `test:nuxt` and `test:electron`;
   - `autobyteus-ts test`;
   - contract and gateway packages;
   - `test:conversation-order` and `test:native-input-history`;
   - `scripts` node and Python tests;
   - `go test` for linux-install.
4. **Reviewed search for pattern-based path use** (done at SR-007; repeat at each refresh). Search moved and unmoved code for:
   - code that parses import specifiers (`matchAll(/from '`, `caseModulesOf`);
   - code that joins sibling file names (`path.join(dirname, name)` over a list);
   - `__snapshots__`;
   - `readdir` over test folders;
   - regexes on test paths in guards (`guard-localization-boundary.mjs:54`, `localizationLiteralAudit.mjs:13`, `mobile-build-checks.mjs:47`, `typecheck.mjs:40-41`, `check-declared-imports.mjs:45`).

   Result at SR-007: the case-ID guard and its spec, and the one snapshot, need changes. The guards match `__tests__`, `tests/` or file suffixes, which still match one level down. The `readdir` uses read runtime data folders, not test folders. Record the search and its result in the implementation handoff.
5. **Move, one commit per area** (server unit; server integration and migrations; server E2E; web stores, composables, utils and services; web components; web `tests/`, probes and package scripts; electron, packages and scripts). Each commit:
   - runs the move tool: `git mv`, rewrite, verification and its report;
   - updates references and baselines;
   - reviews by hand each use the tool listed, recording each in the tool's log.

   `check:test-catalog` passes after the last commit.
6. **Services owner** (REQ-007).
7. **After-run and comparison.** Repeat step 3 on the branch with `CI=true` (Vitest then writes no snapshot) and compare (AC-006):
   - match files through the move list;
   - content must equal the old content after applying the move tool's recorded rewrites;
   - test full names and statuses must be equal;
   - Vitest's JSON snapshot summary must show `added` 0 and `unchecked` (obsolete) 0;
   - expected differences: the 8 REQ-007 tests and the E2E helper, compared by names and results only.
8. **Probes (AC-012):** the move tool's equality and resolution report, the case-ID guard spec, then runs of the phone probe (its guard must list every imported case module) and of the moved probes of three groups.
9. **Gates:**
   - web and server `typecheck`;
   - `test:e2e:real:preflight`;
   - a fresh-clone web typecheck (DESIGN.md rule 12);
   - delivery's `pnpm release:test --ref <branch>` before the merge.
10. **TESTING.md additions.**
11. **Skills and templates** in autobyteus-agents, on their own branch.
12. **Final replay** (AC-011) on `TEST-CATALOG.md`.
13. **Every later base merge until delivery:** steps 1 and 4 while any move is uncommitted; after that, `check:test-catalog`. The engineer who merges fixes its refusals (delivery routes a non-mechanical one to implementation).

## Key Tradeoffs

- **No-nesting lines cost 1,151 moves instead of 653.** In return they make the check refuse misplaced tests and make every move one level down, which is what makes the path rewrite mechanical.
- **Mechanical probe proof instead of running about 160 probes twice** (DEC-012).
- **Folder lines instead of renaming every folder** (DEC-010).

## Risks

- **Open branches:** edits to moved files merge by rename detection; a new test in a split folder is refused after its merge.
- **Path uses the tool cannot read:** reviewed one by one, and the code reviewer checks the log.
- **DESIGN.md rule 12:** the `tsconfig` and `nuxt.config.ts` include paths are gate inputs. The packages these gates read and the prepare scripts are unchanged. Proof: the fresh-clone run and the build-only release run.
- **Catalog size** (about 70 KB): covered by AC-011.
- **Heavy runs** (about 2 × 1 h, the load was 56 at 12:07): serial, capped, and never waiting for the machine to become quiet.

## Design Walk (Mandatory)

| Walk | Result | What Changed |
| --- | --- | --- |
| UC-004/005: the 11 tests added on `personal` | Fixed (AR-001) | Lines never nest. At `2da2ce0824` every folder holding its own tests is inside exactly one line; a test in a split folder is refused |
| UC-001/002/003 against TESTING.md `de78c96233` | Fixed (AR-002, AR-004) | One procedure; the catalog is its map; three named records with one shape |
| UC-006 across every kind of test | Fixed (AR-006) | Ordered layer rule; parse exit codes stated |
| UC-007 probes | Fixed (AR-007) | Mechanical equality, resolution, and three groups plus the phone probe run (AC-012) |
| UC-008 this ticket's base | Fixed (AR-003) | Step 1 and step 13 |
| UC-007 snapshots and the phone case-ID guard | Fixed (AR-009) | Snapshot files move with their tests; the after-run writes none; `caseModulesOf` reads sub-paths; reviewed search (step 4) |
| UC-006 library modules listed as probes | Fixed (AR-010) | Moved to `helpers/` (DEC-014) |
| Layer keys in two lists | Fixed (AR-011) | The proposal uses `layerOf`'s keys in order (20 rows since SR-010) |
| UC-001/005/006 across every test the repository has (SR-008, SR-009) | Fixed (CRR-001 CR-001, ARCH-REV-004 AR-012) | Definition widened to type tests, `node:test` files, iOS XCTest and Android JUnit files; each resolves to one line (R17, R18: 73 files, 8 new lines, none nested, no move) and gets a key with a real command. Walked again by framework marker, not file name: no other kind (R18) |
| UC-006: each key's command against the files listed under it (SR-010) | Fixed (CRR-003 CR-004) | Walked by runner, not by path: case modules by their importing probe and the arguments that make it run them (SR-011, AR-014: three probes gate modules behind `--settings`, `--voice-input` or `--cases`), package files by the script that names them, the template and the release tool by what runs them (R19); AC-004 now measures it over every key |
| REQ-007 construction sites | Fixed (AR-005) | One typed list and one fill; 8 tests plus the E2E helper |
| Overlap check | Pass | Pass 2 found nothing new |
| Dependencies | Pass | Each edge used by DS-002, DS-003 or REQ-007 |
| Change inventory | Pass | Every removal names its replacement |

## Guidance For Implementation

- **Start from:** `python3 -I tickets/in-progress/autobyteus-823-test-selection/probes/catalog_folder_lines.py . <assignment.tsv> <move-list.tsv>` after step 1. It must report 0 collisions, 0 wrong and 0 stranded.
- **Comparison normalization:** the move tool writes a log line for each rewrite (file, line, old, new, absolute target). The comparison applies the log to the old file and requires byte equality with the new one.
- **Standing rules:**
  - delete only your own files;
  - one heavy run at a time;
  - server E2E under `env -i PATH="$PATH" HOME=<temp> TMPDIR=…`;
  - real keys only through `AUTOBYTEUS_TEST_VAULT`.
