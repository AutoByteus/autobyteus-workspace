# Design Spec — autobyteus-839: one testing approach everywhere

## Solution And Approval Basis

- Current solution revision ID: SR-003 (CR-002 Design Impact: Lead Radar's What Runs; CR-001's `apps-page` group recorded)
- Approved requirements baseline: [requirements-doc.md](requirements-doc.md) SR-001, approved by the founder on 2026-12-14 in the conversation ("…I trust your solution go ahead").
- Behavior-defining supplement: [testing-approach-proposal.md](testing-approach-proposal.md), approved with SR-001 (DEC-001).
- User approval of the design: `Not required` (the Task asks for his approval of the approach, given; not of the design).
- Design status: `Ready`
- Canonical investigation notes: [investigation-notes.md](investigation-notes.md) (R1–R20).
- Authorities read (2026-12-14): `references/design-principles.md` (whole); Lead Radar `DESIGN.md`, Proofline `DESIGN.md`, website `DESIGN.md` (in full); their `RELEASE.md` sections that name tests; the main product's `TEST-CATALOG.md`, `scripts/test-catalog/catalog.mjs`, `TESTING.md` "Choosing the path" to "Cheap gates and whole suites"; `testing-guideline-template.md` and `shared/reusing-test-results.md` in `autobyteus-agents` `baa75f0852`. `design-examples.md`: not used (no runtime owners change).
- Project design-principle conflicts: none. The website's `DESIGN.md` rule "a change to a rule updates every hit in `DESIGN.md`, `TESTING.md`, `RELEASE.md`, `README.md` and `docs/`" is followed (R16).

## Current-State Read

- Each repository is one package with a few test runners, selected by folder: Lead Radar `tests/**/*.test.ts` (Vitest; `tests/e2e/` gated by `RUN_LEAD_RADAR_E2E=1`), Proofline `test/*.test.js` and `test/live/*.test.js` (`node --test`), website `tests/server/`+`tests/app/` (unit), `tests/built/`, `tests/browser/` (Vitest configs) (R3, R12–R14).
- No repository has a catalog; tests sit flat (Lead Radar unit, Proofline) or by layer (website), partly by feature (`tests/server/{auth,blog,downloads}/`) (R3).
- The role skills already follow a catalog when the testing guide has one (R1); without one they write `N/A — no test catalog`.
- Each TESTING.md has the template's sections (R10). None has the main product's steps; the slow-suite rules are path rules (Lead Radar: real-node suite for `src/backend/` or `application.json`; Proofline: node journey for `src/…`; website: whole browser layer where a change is visible) (R5, R6, R9).
- Constraints the target respects: tests only move (REQ-006); public repositories stay clean (REQ-007); the website's own document rule (R16); Proofline's macOS keychain hang under a scratch `HOME` (R7).

## Task Size And Architectural Risk (Mandatory)

- Task size: `Medium`.
- Size rationale: three repositories, each with the same mechanical delta: 21 / 24 / 41 test files moved (plus 2 website helpers), one new catalog, one new check (a reader of about 120 lines and its test), one runner-config line in two repositories, TESTING.md sections, and path updates in the documents that name moved files (R16). No product source file changes.
- Architectural risk: `Low`.
- Risk rationale: payload surfaces only (test locations, Markdown, a test-only reader); the one structural surface is the runner selection: Proofline's `npm test` glob and the website's unit `include`. A wrong glob would silently run fewer tests in CI and in Proofline's release workflow (`release.yml` calls `ci.yml`). The change sequence proves it: before/after counts and names for every layer, slow suites included without running them (R15), and the check's refusals by mutation. No contract, persistence, security, concurrency, deployment or runtime-ownership change.
- Escalation trigger: a moved test that needs an assertion change to pass; a layer whose count or names differ after the move; a runner that cannot select group folders as designed; anything that would change product source. Stop and return a `Design Impact`.

## Architecture Investigation Evidence

| Source | Path / Reference | Observation | Design Decision Supported | Remaining Uncertainty |
| --- | --- | --- | --- | --- |
| R1 | role skills `baa75f0852` | Skills run the catalog workflow when a guide has a catalog | No skill change; a catalog in each repository is the switch | None |
| R11 | main `scripts/test-catalog/catalog.mjs` | Core = test-file pattern + `parseCatalog` + `resolve`; the rest serves mixed-runner folders | Port only the core; no layer keys, no `files` command | None |
| R12 | Lead Radar configs | `tests/**/*.test.ts` already reaches any depth; tsconfig type-checks `tests/` | No config change; the check in TypeScript | None |
| R13 | Proofline scripts, Node probe | `test/!(live)/**/*.test.js` works on Node 22.23.1 | New `test` and `test:live` globs | Node 24 not probed locally; CI uses Node 22 |
| R14 | website configs | Layer globs reach group folders; one `include` for `tests/others/` | One config line | None |
| R15 | `vitest list` | Collects slow suites without running them | AC-005 evidence for slow suites | None |
| R16 | repository documents | The lines that name moved paths | The document updates in the inventory | None |
| R17 | release guides | Website has no whole-browser run before a tag | One `RELEASE.md` sentence in the website | Lead Radar's guides disagree already (FU-001) |
| R18 | website validators | Output checks, not test files | Validators stay; groups name them | None |
| R20 | `.gitignore`, Proofline Rules | A `git archive` copy has no `.git` | List test files by walking the tree, not with `git` | None |

## Intended Change

Give Lead Radar, Proofline and the website the main product's testing approach: a `TEST-CATALOG.md` in the same format, every test in its group's folder inside its layer folder, a check inside the normal test command, the main product's steps and words in TESTING.md, and a run rule (fast layers whole, slow layers by picked group, whole slow suites once per release candidate and for a stated reason).

## Change Scope (Mandatory)

- In scope: UC-001 to UC-006 in the three repositories:
  - `TEST-CATALOG.md` (new);
  - the test moves and their relative paths;
  - the check (`<test root>/others/test-catalog.*`);
  - Proofline `package.json` `test`/`test:live`;
  - website `vitest.config.ts` `include`;
  - TESTING.md (new sections, run rule, moved paths);
  - the moved paths in `DESIGN.md`, `RELEASE.md` and `README.md`;
  - the website `RELEASE.md` whole-browser line (R17).
- Derived consumers: the runners' globs (decision per repository below), CI (`check.yml`, `ci.yml`, unchanged: they call `npm test`), Proofline `release.yml` (calls `ci.yml`, unchanged), `tests/e2e/support/harness.ts` `repositoryRoot` (support file, does not move: unchanged).
- Deliberately left alone:
  - product source;
  - support files (`tests/support/`, `tests/e2e/support/`, `tests/e2e/live/`, `test/helpers/`, `test/page/harness-entry.js`, `tests/fixtures/`, `tests/stubs/`, `tests/setup.ts`, the layer-root helpers of `tests/built/` and `tests/browser/`);
  - the website validators (R18);
  - test contents beyond relative paths;
  - every existing layer, gate, credential and release rule;
  - Proofline's browser helper flags (autobyteus-830 FU-006);
  - the main product and the role skills.
- Follow-ups: FU-001, FU-002 ([follow-ups.md](follow-ups.md)).

## Terminology

- **Group**: one feature's tests, as in the main product; `others` holds checks of the whole repository.
- **Layer folder**: the folder a runner selects (`tests/`, `tests/e2e/`; `test/`, `test/live/`; `tests/server/`, `tests/app/`, `tests/built/`, `tests/browser/`, `tests/others/`).
- **Group folder**: `<layer folder>/<group>/`, the only place a group's test files of that layer sit; each is one folder line of the catalog.
- **Fast layer** / **slow layer**: as REQ-005 names them.
- **The check**: `<test root>/others/test-catalog.test.*`, run by the normal test command.

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Path (Evidence) | Target Path | Spine IDs |
| --- | --- | --- | --- | --- |
| UC-001 | New | Skill writes `N/A — no test catalog` (R1) | TESTING.md "Choosing The Path" → `TEST-CATALOG.md` → handoff "Test Impact Plan" | DS-001 |
| UC-002 | New | Same | Same catalog → "Independent Group Pick" before reading the plan | DS-001 |
| UC-003 | New | No catalog to compare | Diff vs picked groups; folders vs groups; check passes | DS-001, DS-002 |
| UC-004 | New | Nothing refuses a misplaced test | Normal test command → the check → refusal naming the file or line | DS-002 |
| UC-005 | Changed | Path rules (R5, R6, R9) | TESTING.md "What Runs": fast layers whole; slow layers' group folders of the picked groups; whole once per release candidate | DS-003 |
| UC-006 | Preserved | Tests in flat or layer folders | Same files moved; same counts, names, results | DS-004 |

## Relevant Supplemental Task Artifacts

| Artifact | Purpose | Related IDs | Relationship | Status |
| --- | --- | --- | --- | --- |
| [testing-approach-proposal.md](testing-approach-proposal.md) | Approved approach | REQ-001–008 | This design realizes it | Approved (DEC-001) |
| main product `TEST-CATALOG.md` / `catalog.mjs` | The format and check to copy | REQ-001, 003 | Format copied; core logic ported | Read-only reference |

## Task Design Health Assessment (Mandatory)

- Change posture: `Larger Requirement` (process unification).
- Current design issue found: `No` in product code. The test layout lacks the folder-per-group rule the approach needs. That is the requested change, not a defect.
- Structural triggers:
  - **Data contract** fires: `TEST-CATALOG.md` is a file format read by agents and by the check. Response: the main product's format unchanged (Data Contract below).
  - **Ownership overlap** considered:
    - Runner globs decide what runs; the catalog decides which group a file belongs to. They are separate items (Overlap Check).
    - The main product's `catalog.mjs` and the three copies hold the same format rules in separate repositories. Accepted: no shared package can serve them (Key Tradeoffs).
  - **Shared folder**: the reader sits in `others/`, the group of whole-repository checks, not in a common source folder.
  - Not fired: legacy cleanup, hidden dependency, backward dependency.
- Deliberate deviations: none.
- Root cause classification: `No Design Issue Found`.
- Refactor needed now: `No`. The moves are the requested reorganization, not a code refactor.
- Evidence: R3, R11–R14.
- Design response: the main product's catalog format and steps, cut to what each repository needs.
- Intentional deferrals: FU-001, FU-002.

## Data Contract

- Contract location: each repository's `TEST-CATALOG.md`, in exactly the main product's format (its "The format" block is copied word for word). Shown to the founder in the approved proposal.

| Record | Stored where | Field | Meaning | Written by | Read by |
| --- | --- | --- | --- | --- | --- |
| Group | `TEST-CATALOG.md` `## Groups` | `` ### `<id>`: <title> `` | id `a-z0-9-`, unique | librarians (implementation, API/E2E engineers) | agents; the check |
| Group | same | `- Proves:` / `- Needed when:` / `- Code:` | what the tests prove, which changes need them, where the code lives | same | agents |
| Folder line | same | `- Folders:` then `` - `<folder>/` `` | a repository-relative folder holding only this group's test files, sub-folders included | same | the check; agents |
| Test file | the tree | path | a file named `*.test.*` or `*.spec.*` (`js`, `jsx`, `ts`, `tsx`, `mjs`, `mts`), outside the skipped folders | anyone | the check |

- Invariants: as the main product's (R11): every test file under exactly one line, lines never nest, every line an existing folder ending in `/` that covers at least one test file, every group with all four fields and at least one line.
- Example, Proofline:

```markdown
### `sources`: Public databases
- Proves: PubMed parsing, the NCBI queue (key, pacing, HTTP 429, the link cache and its bound) and the LRU the caches use.
- Needed when: Changes to `src/backend/sources/`, `src/backend/lru.js` or `src/backend/fulltext/providers/ncbi-pmc.js`.
- Code: `src/backend/sources/`; `src/backend/lru.js`; `src/backend/fulltext/providers/ncbi-pmc.js`
- Folders:
  - `test/sources/`
```

### Data Contract Validation

| UC | Step | Reads | Writes | Served? |
| --- | --- | --- | --- | --- |
| UC-001/002 | pick groups | Proves, Needed when, "Changes that reach other features" | handoff / investigation | Yes |
| UC-003 | compare diff with groups | folder lines | review report | Yes |
| UC-004 | refuse a misplaced test or a wrong line | lines, the tree | test failure | Yes |
| UC-005 | run a picked group's slow files | folder lines under slow layer folders | — | Yes: a folder line under a slow layer folder is the argument of that layer's command |

- Checks run: the grouping below covers every file of R3 (41 + 24 + 21 files assigned, none twice); `vitest list` and the Node glob probe (R13, R15).

## Persisted Data / State Transition Decision

`Not Affected`: no stored data; files move in git.

## Data-Flow Spine Inventory

| Spine | Scope | UCs | Attached At | Start | End | Governing Owner | Why |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | UC-001–003 | - | ticket arrives | groups recorded in handoff / investigation / review | TESTING.md "Choosing The Path" | the shared steps |
| DS-002 | Primary | UC-003, UC-004 | - | normal test command | pass, or a failure naming file or line | the check | keeps the catalog true |
| DS-003 | Primary | UC-005 | - | picked groups | commands run per layer | TESTING.md "What Runs" | bounds slow layers |
| DS-004 | Bounded local | UC-006 | DS-002 at the move | file at old path | same tests at new path | the change sequence | nothing lost |

Area: `TEST-CATALOG.md`, `<test root>/others/test-catalog.{ts,js}` and its test, the runner configs, TESTING.md, and the documents naming moved paths.

## Primary Execution Spine(s)

- DS-001: `Ticket -> TESTING.md Choosing The Path (steps 1–4) -> TEST-CATALOG.md (groups + Changes that reach other features) -> name search -> Test Impact Plan / Independent Group Pick / Test Plan And Placement`
- DS-002: `npm test | yarn test -> runner -> others/test-catalog.test -> listTestFiles(root) -> parseCatalog(TEST-CATALOG.md) -> resolve(lines, files, statPath) -> assert no problems`
- DS-003: `picked groups -> fast layers whole -> for each slow layer: the picked groups' folder lines under it -> that layer's command with those folders`

## Spine Narratives (Mandatory)

| Spine | Narrative | Owner | Off-spine |
| --- | --- | --- | --- |
| DS-001 | The engineer investigates the impact, picks groups from the catalog and searches for renamed or removed names, then records keep/update/add/replace/remove per test before changing code; API/E2E picks independently; the reviewer compares. | TESTING.md | the skills' templates (unchanged) |
| DS-002 | The check walks the repository for test files, reads the catalog, maps each file to the one line whose folder holds it, and fails with every problem listed as `TEST-CATALOG.md:<line>: <message>` or the file's message. | the check | none |
| DS-003 | Fast layers run whole on every change. A slow layer runs only the folders its picked groups have in it; every slow suite runs whole once per release candidate and when a stated reason requires. | TESTING.md "What Runs" | release guides |
| DS-004 | Each file moves with `git mv`; its relative paths gain one `../` per new level; the counts and names before and after are equal. | the change sequence | none |

## Spine Actors / Main-Line Nodes

TESTING.md (steps and run rule), `TEST-CATALOG.md` (groups), the reader (`test-catalog.{ts,js}`), the check (`test-catalog.test.{ts,js}`), the runners' selection (`vitest.config.ts`, `package.json` scripts).

## Ownership Map

```text
TEST-CATALOG.md (each repository root; planned)
- Decides: which group each test folder belongs to; what each group proves; which changes reach which groups
- Holds: groups, folder lines
- Used by: DS-001, DS-002, DS-003
- Does not own: what a runner runs (runner configs), the format rules (the reader)

Reader: Lead Radar tests/others/test-catalog.ts, website tests/others/test-catalog.ts, Proofline test/others/test-catalog.js (planned)
- Decides: the test-file definition, the format rules, the resolution of files to lines and every refusal
- Holds: nothing (pure functions apart from the tree walk and the file read the caller passes in)
- Used by: DS-002 (the check)
- Does not own: the repository's skipped folders (the check passes them), output and assertions (the check)

The check: <test root>/others/test-catalog.test.{ts,js} (planned)
- Decides: the repository root, the folders the walk skips, the refusal cases it proves
- Used by: DS-002 through the normal test command
- Does not own: format rules (the reader)

Runner selection: Lead Radar vitest.config.ts (unchanged), Proofline package.json scripts (modified), website vitest*.config.ts (vitest.config.ts modified)
- Decides: which files each layer command runs
- Does not own: group membership

TESTING.md (each repository; modified)
- Decides: the steps, the catalog's use and upkeep, which layers run whole, how slow layers are chosen
- Does not own: groups (catalog), release checks (RELEASE.md, which refers to it)
```

## Off-Spine Concerns Around The Spine

| Concern | Spine | Serves | Responsibility | Why | Risk if misplaced |
| --- | --- | --- | --- | --- | --- |
| Tree walk | DS-002 | the reader | list test files without git | `git archive` copies (R20) | `git` failing in an archive copy |
| Skipped folders | DS-002 | the check | per-repository list | ignored build output must not count | a stale copy of a test in build output refused |

## Existing Capability / Subsystem Reuse Check

| Need | Search | Places | Found | Decision | Why new |
| --- | --- | --- | --- | --- | --- |
| Catalog reader | `parseCatalog`, `test-catalog` | main product; three repositories | main `scripts/test-catalog/catalog.mjs:116-230` | Extend (port the core) | Separate repositories without a shared package; the main tool's git listing and layer keys do not apply (R11, R20) |
| Test-file listing | `ls-files`, `readdir` | three repositories | none | Create new (walk) | R20 |

## Main Domain Subject Naming Check

| Subject | Name | Natural? | Same everywhere? | Drift risk | Action |
| --- | --- | --- | --- | --- | --- |
| group ids | `real-node`, `ask-and-full-text`, `homepage-*`… | Yes | Yes (each repository's own terms: DESIGN.md "Terminology"/"Terms") | Low | Group ids use the repository's own words (Lead Radar "search", "chat"; Proofline "dossier", "full text"; website "articles", "HTML articles") |
| the check | "the catalog's check" | Yes | Same as the main product's words | Low | — |

## Ownership Overlap Check (Mandatory)

| Pass | Item | Owners | Verdict | Reason / Owner | Change |
| --- | --- | --- | --- | --- | --- |
| 1 | which files are tests | reader's definition vs runner globs | Separate owners | The runner decides what a layer runs; the reader decides what must be in a group. The definition is broader on purpose: a misnamed or misplaced test is refused, not ignored. A requirement on catalog upkeep changes only the reader; adding a layer changes only a runner config | none |
| 1 | format rules | main `catalog.mjs`, three readers | One owner per repository | Each repository's reader is its one owner; the format text in each `TEST-CATALOG.md` names it | none |
| 1 | the run rule | TESTING.md "What Runs" vs "After A Merge And Whole Suites" vs RELEASE.md | One owner: "What Runs" | the other two sections refer to it; old path rules removed (Removal Plan) | Removal Plan rows |
| 2 | — | — | nothing new | — | — |

## Ownership Boundaries

The check calls only the reader. The reader reads only the tree and the catalog text it is given. Nothing in product source imports either.

## Boundary Encapsulation Map

| Boundary | Internal | Callers | Forbidden bypass | Fix |
| --- | --- | --- | --- | --- |
| reader exports | parsing and resolution | the check | a second parser in the check | extend the reader |

## Dependency Rules

| From | To | Used By | Rule |
| --- | --- | --- | --- |
| check (`<root>/others/test-catalog.test.*`) | reader (`<root>/others/test-catalog.*`) | DS-002 | Allowed |
| check | `node:fs`, `node:path`, `node:url`, the runner (`vitest` / `node:test`, `node:assert/strict`) | DS-002 | Allowed |
| reader | `node:fs`, `node:path` | DS-002 | Allowed; nothing else |
| reader or check | product source (`src/`, `app/`, `server/`, `shared/`) | — | Forbidden |
| product source | reader or check | — | Forbidden |

Contracts shared at run time: none. Collaborators are passed as arguments (`root`, `skip`, `statPath`, `read`); no global, no lookup.

## Interface Boundary Mapping

| Function (reader) | Subject | Responsibility | Identity shape |
| --- | --- | --- | --- |
| `isTestFile(path)` | a repository-relative path | the definition | path string |
| `listTestFiles(root, skip)` | the tree | every test file, repository-relative, sorted; skips dot-folders, every `node_modules` and `tickets` folder, and the `skip` paths | root path; `skip`: repository-relative folders |
| `parseCatalog(text)` | the catalog | `{groups, lines, problems}`, exactly the main product's rules and messages | catalog text |
| `resolve(lines, files, statPath)` | lines × files | `{lineOf, problems}`, exactly the main product's rules and messages | `statPath(path) -> 'dir' \| 'file' \| null` |
| `statIn(root)` | the tree | the `statPath` for `resolve` | root path |

No interface only forwards: each is a rule or the one side effect.

## Interface Boundary Check

| Interface | Singular | Identity explicit | Ambiguity | Action |
| --- | --- | --- | --- | --- |
| all five | Yes | Yes | Low | — |

## Subsystem / Capability-Area Allocation

| Area | Concerns | Spines | Decision |
| --- | --- | --- | --- |
| each repository's `others` group folder | the reader and the check | DS-002 | Create New |
| each TESTING.md | steps, catalog use, upkeep, run rule | DS-001, DS-003 | Extend |
| each `TEST-CATALOG.md` | groups | all | Create New |

## Draft File Responsibility Mapping / Final File Responsibility Mapping

| File | Owner | Concern | Why one file |
| --- | --- | --- | --- |
| `TEST-CATALOG.md` | catalog | groups and how to use them | the main product's one file |
| `<root>/others/test-catalog.{ts,js}` | reader | definition, format, resolution | one concern, the main product's `catalog.mjs` core |
| `<root>/others/test-catalog.test.{ts,js}` | the check | this repository's assertion plus the refusal cases | one concern: is the catalog true |

Lead Radar and the website get the same reader file, byte for byte (TypeScript, only `node:` imports). Proofline gets the same logic in JavaScript, with JSDoc types. Each repository's skipped folders live in its check, not in the reader.

## Reusable Owned Structures Check / Shared Structure Tightness Check

| Structure | File | Why shared | Tight |
| --- | --- | --- | --- |
| `Line {path, group, line}`, `Problem {line, file?, message}` | the reader | read by the check | Yes: the main product's shapes, no extra fields |

## Applied Patterns

None.

## Target Subsystem / Folder / File Mapping

Every move is `git mv`, followed by these edits only:
- relative imports and self-relative paths (`import.meta.url`, `import.meta.dirname`, `__dirname`, `new URL('../…')`, `join(root, 'test/…')`) get one more `../` per new level;
- comments and documents that name a moved path are updated (R16).

Nothing else in a moved file changes.

### Lead Radar (`autobyteus-839-lead-radar`)

| Path | Change | Note |
| --- | --- | --- |
| `TEST-CATALOG.md` | Add | groups below |
| `tests/others/test-catalog.ts`, `tests/others/test-catalog.test.ts` | Add | skip: `dist`, `release` |
| `tests/agent-instructions.test.ts` → `tests/agent/` | Rename/Move | |
| `tests/manifest.test.ts` → `tests/agent/` | Rename/Move | |
| `tests/search-settings.test.ts` → `tests/start/` | Rename/Move | |
| `tests/search-result-service.test.ts`, `result-rules.test.ts`, `quote-matcher.test.ts`, `read-and-decision.test.ts` → `tests/results/` | Rename/Move | |
| `tests/tavily.test.ts` → `tests/tavily/` | Rename/Move | |
| `tests/search-lifecycle-service.test.ts` → `tests/lifecycle/` | Rename/Move | |
| `tests/search-chat-service.test.ts`, `page-chat.test.ts` → `tests/chat/` | Rename/Move | |
| `tests/search-deletion-service.test.ts` → `tests/deletion/` | Rename/Move | |
| `tests/busy-database.test.ts`, `migration.test.ts` → `tests/database/` | Rename/Move | |
| `tests/search-style.test.ts` → `tests/page/` | Rename/Move | |
| `tests/secret-gate.test.ts` → `tests/others/` | Rename/Move | |
| `tests/e2e/lead-radar.e2e.test.ts` → `tests/e2e/real-node/` | Rename/Move | |
| `tests/e2e/lead-radar.ui.e2e.test.ts`, `lead-radar.phone.e2e.test.ts` → `tests/e2e/page/` | Rename/Move | |
| `tests/e2e/search-deletion.e2e.test.ts` → `tests/e2e/deletion/` | Rename/Move | |
| `tests/e2e/upgrade-from-1.1.0.e2e.test.ts` → `tests/e2e/database/` | Rename/Move | |
| `tests/support/`, `tests/e2e/support/`, `tests/e2e/live/`, `vitest.config.ts`, `tsconfig*.json`, `package.json`, `.github/workflows/check.yml` | Keep | `tests/**/*.test.ts` reaches the group folders |
| `TESTING.md` | Modify | new sections (Appendix A), What Runs (Appendix B), After A Merge, moved paths (lines 24, 25, 27, 28, 115) |
| `DESIGN.md` | Modify | line 37: `tests/agent/manifest.test.ts` |
| `RELEASE.md` | Modify | line 28: the three gitleaks hits are reported at the paths they were committed at (`tests/secret-gate.test.ts`, `tests/support/fake-app-context.ts`, `tests/tavily.test.ts`), now `tests/others/secret-gate.test.ts` and `tests/tavily/tavily.test.ts` (R16); no ticket ID |

### Proofline (`autobyteus-839-proofline`)

| Path | Change | Note |
| --- | --- | --- |
| `TEST-CATALOG.md` | Add | groups below |
| `test/others/test-catalog.js`, `test/others/test-catalog.test.js` | Add | skip: `dist`, `eval/data` |
| `test/dossier-route.test.js`, `event-sender.test.js`, `agent-unknown-target.test.js`, `grounding.test.js`, `verify.test.js`, `input.test.js` → `test/dossier/` | Rename/Move | |
| `test/pubmed.test.js`, `ncbi.test.js`, `lru.test.js` → `test/sources/` | Rename/Move | |
| `test/ask.test.js`, `commands.test.js`, `fulltext.test.js`, `fulltext-summary.test.js` → `test/ask-and-full-text/` | Rename/Move | |
| `test/settings.test.js`, `model-client.test.js`, `model-name.test.js`, `errors.test.js` → `test/model-and-settings/` | Rename/Move | |
| `test/page.test.js`, `isolation.test.js` → `test/page/` | Rename/Move | `test/page/harness-entry.js` stays; its path string in `page.test.js` is unchanged |
| `test/manifest.test.js`, `release-workflow.test.js` → `test/package/` | Rename/Move | |
| `test/check-secrets.test.js`, `browser-helper.test.js` → `test/others/` | Rename/Move | `browser-helper.test.js:15` `./helpers/` → `../helpers/` |
| `test/live/dossier.live.test.js` → `test/live/dossier/` | Rename/Move | `../helpers/` → `../../helpers/` |
| `package.json` | Modify | `"test": "node --test \"test/!(live)/**/*.test.js\""`, `"test:live": "node --test \"test/live/**/*.test.js\""` |
| `test/helpers/`, `.github/workflows/*`, `README.md:80` | Keep | `README.md:80` stays true |
| `TESTING.md` | Modify | Appendix A, What Runs (Appendix B), After A Merge, moved paths (lines 10, 11, 17–20, 48, 50, 87) |
| `DESIGN.md` | Modify | line 50: `test/page/isolation.test.js` |

### Website (`autobyteus-839-testing`, AutoByteus Website Project)

| Path | Change | Note |
| --- | --- | --- |
| `TEST-CATALOG.md` | Add | groups below |
| `tests/others/test-catalog.ts`, `tests/others/test-catalog.test.ts` | Add | skip: none beyond the defaults (`.nuxt`, `.output`, `.data` are dot-folders) |
| `vitest.config.ts` | Modify | `include` gains `'tests/others/**/*.test.ts'` |
| `tests/server/blog/article-import-service`, `article-media-store`, `article-service`, `article-source`, `markdown-renderer`, `missing-image-slot`, `package-paths`, `slugs-and-image-types` `.test.ts` → `tests/server/articles/` | Rename/Move | |
| `tests/server/blog/article-bundle-unpacker.test.ts`, `html-articles.test.ts` → `tests/server/html-articles/` | Rename/Move | |
| `tests/server/blog/migrations.test.ts` → `tests/server/migrations/` | Rename/Move | |
| `tests/server/blog/bundle-zips.ts`, `import-harness.ts` → `tests/server/` | Rename/Move | helpers to the layer root, like `tests/built/` and `tests/browser/`; importers in `tests/built/` and `tests/browser/frame-bundles.ts` follow |
| `tests/server/auth/` → `tests/server/admin-auth/` | Rename/Move | 2 files |
| `tests/server/client-ip.test.ts`, `trailing-slash.test.ts` → `tests/server/site/` | Rename/Move | |
| `tests/server/downloads/` | Keep | already the `downloads` group folder |
| `tests/app/admin-utils.test.ts`, `article-package-shapes.test.ts` → `tests/app/articles/` | Rename/Move | |
| `tests/app/html-article-import.test.ts` → `tests/app/html-articles/` | Rename/Move | |
| `tests/app/download-store.test.ts`, `visitor-os.test.ts` → `tests/app/homepage-downloads/` | Rename/Move | |
| `tests/app/jumping-frog-animation.test.ts` → `tests/app/homepage-animation/` | Rename/Move | |
| `tests/built/article-packages.test.ts`, `blog-publishing.test.ts` → `tests/built/articles/` | Rename/Move | |
| `tests/built/html-articles.test.ts` → `tests/built/html-articles/` | Rename/Move | |
| `tests/built/admin-auth.test.ts` → `tests/built/admin-auth/` | Rename/Move | |
| `tests/built/downloads.test.ts`, `download-release-window.test.ts` → `tests/built/downloads/` | Rename/Move | |
| `tests/built/site.test.ts`, `trailing-slash.test.ts` → `tests/built/site/` | Rename/Move | |
| `tests/browser/article-frame.test.ts` → `tests/browser/html-articles/` | Rename/Move | |
| `tests/browser/homepage-headline.test.ts`, `homepage-offers.test.ts` → `tests/browser/homepage-offers/` | Rename/Move | |
| `tests/browser/homepage-apps.test.ts` → `tests/browser/homepage-apps/` | Rename/Move | |
| `tests/browser/homepage-carousel.test.ts` → `tests/browser/homepage-tutorials/` | Rename/Move | |
| `tests/browser/homepage-motion.test.ts` → `tests/browser/homepage-animation/` | Rename/Move | |
| `tests/browser/homepage-diagrams.test.ts` → `tests/browser/homepage-diagrams/` | Rename/Move | |
| `tests/browser/homepage-downloads.test.ts`, `homepage-downloads-streamed.test.ts` → `tests/browser/homepage-downloads/` | Rename/Move | |
| layer-root helpers, `tests/fixtures/`, `tests/stubs/`, `tests/setup.ts`, `vitest.built.config.ts`, `vitest.browser.config.ts`, `scripts/validate-*.mjs` | Keep | |
| `TESTING.md` | Modify | Appendix A, What Runs (Appendix B), a new "After A Merge And Whole Suites" section before "Rules", moved paths (lines 39–42, 177, 193, 284, 290) |
| `DESIGN.md` | Modify | moved paths at lines 75, 78, 80–83 |
| `README.md` | Modify | lines 43 and 72 name the layer folders; add `tests/browser/`, `tests/others/` where the line lists folders |
| `RELEASE.md` | Modify | lines 46–47: add "and the whole browser layer once on the commit to tag (`TESTING.md`, "After A Merge And Whole Suites")" |

### The catalogs' groups

Each `TEST-CATALOG.md` has the main product's header, adapted:
- title "Test Catalog";
- the first paragraph;
- "How to use", with "List and run their tests" replaced by: "A group's folder lines are its test files. The layer folder at the start of each path gives the command that runs it (TESTING.md "Test Layers")";
- "**A test file** is any file named `*.test.*` or `*.spec.*` (`js`, `jsx`, `ts`, `tsx`, `mjs`, `mts`), outside `tickets/`, `node_modules/`, dot-folders and <the repository's skipped build folders>";
- "The format" block, word for word.

Then "Changes that reach other features" and "Groups". Each group's Proves, Needed when and Code are written from its test files' headers and the repository's DESIGN.md owners. The tables below fix the id, title, folders and the gist. The implementation engineer writes the sentences.

**Lead Radar**

| Id: title | Gist (Proves / Code) | Folders |
| --- | --- | --- |
| `start`: Settings and starting a search | settings read once and stored on the search; launch message; key required to start / `search-settings-service.ts`, `search-launch-service.ts`, `domain/` | `tests/start/` |
| `results`: Results the agent submits | profile, leads, companies, drafts, ranking, the quote check, reads and draft decisions / `search-result-service.ts`, `company-result-service.ts`, `quote-matcher.ts`, `search-read-service.ts`, `draft-*.ts`, `agent-tools/` | `tests/results/` |
| `tavily`: Tavily search and page reads | the key's handling, recorded queries, errors mapped to fixed messages / `tavily-*.ts`, `agent-tools/search-tavily.ts`, `read-web-page.ts` | `tests/tavily/` |
| `lifecycle`: A search's lifecycle | running, chat work, idle shutdown, run ends, the queue / `search-lifecycle-service.ts`, `search-run-monitor.ts`, `search-work-queue.ts`, `event-handlers/` | `tests/lifecycle/` |
| `chat`: Chatting with a search | `sendChatMessage`, reopening an ended run, the panel's words and change notes / `search-chat-service.ts`, `src/frontend/search-chat.ts`, `change-notes.ts` | `tests/chat/` |
| `deletion`: Deleting a search | run first, then rows in one transaction; refusals; on a node, everything the node removes / `search-deletion-service.ts` | `tests/deletion/`, `tests/e2e/deletion/` |
| `database`: The database, its schema and upgrades | busy timeout and write lock, migrations, upgrade from 1.1.0 / `repositories/`, `migrations/` | `tests/database/`, `tests/e2e/database/` |
| `page`: The page | styles; in Studio's web frontend and on a paired phone against a real node / `src/frontend/` | `tests/page/`, `tests/e2e/page/` |
| `agent`: The agent and the manifest | the agent's instructions; manifest, tool lists equal to `agent-config.json`, platforms / `application.json`, `src/agents/lead-radar/`, `domain/platforms.ts` | `tests/agent/` |
| `real-node`: Lead Radar on a real AutoByteus node | what only a node proves: import of the release file, configuration and vault, the worker, the native runtime calling the tools, failures, Stop, restarts, contention, the key's byte search / the whole backend as the node runs it. **Needed when** (write it this way): a change to anything the framework does between the application and the user or the agent, as TESTING.md "Choosing The Layer" says: a tool handler or its binding, run events and the lifecycle, the settings or the key's path, a database connection, `application.json`, the release file | `tests/e2e/real-node/` |
| `others`: Others (always run) | the secret gate's patterns; the catalog's check / `scripts/check_secrets.sh`, `TEST-CATALOG.md` | `tests/others/` |

Changes that reach other features (Lead Radar):
1. The search state machine, run events or the work queue (`search-lifecycle-service.ts`, `search-run-monitor.ts`, `search-work-queue.ts`): `lifecycle`, `start`, `results`, `tavily`, `chat`, `deletion`, `real-node`.
2. The fake context or sample results (`tests/support/`): every group with a folder under `tests/` outside `tests/e2e/`.
3. The real-node harness (`tests/e2e/support/`): `real-node`, `page`, `deletion`, `database`.
4. The schema, a migration or a repository: `database`, and every group whose service reads or writes the changed table.
5. A tool, its schema or description, or the tool lists (`application.json` `agentTools`, `agent-config.json`, `agent-tools/`): `agent`, the group whose rule the tool applies, `real-node`, and a live run (TESTING.md "Choosing The Layer").
6. The settings (`configurationFields`, `SearchSettingsService`): `start`, `tavily`, `page`, `real-node`.
7. A behavior removed or replaced (a limit, a refusal, a failure kind, a status, a default, the shape of a field): every group with a test that asserts the old behavior.

**Proofline**

| Id: title | Gist | Folders |
| --- | --- | --- |
| `dossier`: A dossier run | the `/dossier` session and event contract, the event sender, the pipeline (planner, fallback, writer), quote verification, grounding, input rules; live: a dossier and a chat answer through the page / `dossier-route.js`, `event-sender.js`, `agent.js`, `tools.js`, `verify.js`, `input.js` | `test/dossier/`, `test/live/dossier/` |
| `sources`: Public databases | as the Data Contract example | `test/sources/` |
| `ask-and-full-text`: Asking a question and reading full text | `ask` validation and answers, the commands `ask`/`readFullText`/`status`, full-text providers, passages and the page's full-text summary / `ask.js`, `commands.js`, `fulltext/`, `src/page/fulltext-summary.js` | `test/ask-and-full-text/` |
| `model-and-settings`: Settings, the model and errors | the configuration reader, the model client, model naming, the one error mapping / `settings.js`, `model-client.js`, `src/shared/model-name.js`, `errors.js` | `test/model-and-settings/` |
| `page`: The page | the rendered page in a headless browser; isolation rules in the source / `src/page/`, `src/frontend/` | `test/page/` |
| `package`: The package and its release | the manifest against the backend and `package.json`; the release workflow's steps / `application.json`, `package.json`, `.github/workflows/` | `test/package/` |
| `others`: Others (always run) | the key scan; the browser helper; the catalog's check / `scripts/check-secrets.mjs`, `test/helpers/browser.js`, `TEST-CATALOG.md` | `test/others/` |

Changes that reach other features (Proofline):
1. The error mapping or a message (`errors.js`): `model-and-settings`, `dossier`, `ask-and-full-text`, `page`.
2. The model client or the configuration reader: `model-and-settings`, `dossier`, `ask-and-full-text`.
3. The `/dossier` events or a command's result shape: `dossier` or `ask-and-full-text`, and `page` (its harness plays them).
4. The NCBI queue, a source module or the caches: `sources`, `dossier`, `ask-and-full-text`.
5. `src/shared/` (bundled into the backend and the page): `model-and-settings`, `package`, `page`.
6. A test helper (`test/helpers/fetch.js`, `test/helpers/browser.js`): every group whose tests import it; `browser.js` reaches `page`, `others` and the live suite.
7. The manifest, `package.json` or a workflow: `package`, and the Fresh-Start Build proof.
8. A behavior removed or replaced: every group with a test that asserts the old behavior.

**Website**

| Id: title | Gist (output check named in Proves where one applies) | Folders |
| --- | --- | --- |
| `articles`: Markdown articles | source reader, import service and its blockers, renderer, media and unused-image deletion, slugs and image types, package paths, editor utilities, publishing, Blog pages; `yarn validate:blog-output` / `server/blog/`, `app/utils/admin/`, `app/pages/blog/`, `shared/blog/` | `tests/server/articles/`, `tests/app/articles/`, `tests/built/articles/` |
| `html-articles`: HTML articles | bundle unpacking, import, bundle store and route, sandbox policy, the frame's fit; `yarn validate:blog-output` / `article-bundle-*.ts`, `html-article-import-service.ts`, `server/routes/article-bundles/`, `BlogArticleFrame.vue` | `tests/server/html-articles/`, `tests/app/html-articles/`, `tests/built/html-articles/`, `tests/browser/html-articles/` |
| `migrations`: Database migrations | migrations on databases shaped like earlier releases / `prisma/` | `tests/server/migrations/` |
| `admin-auth`: Admin login and sessions | hasher, throttle, sessions, the request-context rule, same-origin; guards on the built server / `server/auth/`, `server/utils/require-same-origin.ts` | `tests/server/admin-auth/`, `tests/built/admin-auth/` |
| `downloads`: Download routes and the offered release | catalog, service, rate limit and counter, GitHub client, routes; `yarn validate:download-count`, `validate:android-download` / `server/downloads/`, `server/routes/rest/` | `tests/server/downloads/`, `tests/built/downloads/` |
| `site`: Site routes and headers | trailing-slash plugin and its place, client IP, health, removed URLs, page metadata; `yarn validate:social-preview` / `server/plugins/trailing-slash.ts`, `server/utils/client-ip.ts`, `nuxt.config.ts` | `tests/server/site/`, `tests/built/site/` |
| `homepage-downloads`: The homepage download area | visitor classifier, download store, the dropdown and App Store badge, streamed first paint; `yarn validate:homepage-runtime-support` / `HeroDownloadPanel.vue`, `app/utils/visitorOs.ts`, `app/stores/downloadStore` | `tests/app/homepage-downloads/`, `tests/browser/homepage-downloads/` |
| `homepage-offers`: The homepage hero offers | headline layout and offers' behavior / `HeroOffers.vue` | `tests/browser/homepage-offers/` |
| `homepage-apps`: The homepage app gallery | fragments, timing, controls, screens / `HomeApps.vue`, `app/utils/homeAppSlides.ts` | `tests/browser/homepage-apps/` |
| `homepage-tutorials`: The homepage tutorial carousel | slides, timing, holds, play in place / `TutorialCarousel.vue`, `useAutoAdvance.ts`, `useSwipe.ts`, `app/utils/tutorialSlides.ts` | `tests/browser/homepage-tutorials/` |
| `homepage-animation`: The homepage animation | the background network's pauses and backing store; the frog layer / `AnimatedCollaborationNetwork.vue`, `JumpingFrogAnimation.vue`, `useMobileMenu.ts` | `tests/app/homepage-animation/`, `tests/browser/homepage-animation/` |
| `homepage-diagrams`: The homepage diagrams | network and team diagrams, player, holds, heights; `yarn validate:homepage-runtime-support` / `app/utils/flow/`, `agentTeams.ts`, `networkCase.ts` | `tests/browser/homepage-diagrams/` |
| `apps-page`: The Apps page (SR-003, CR-001: added on the website's `main` at `19b5f83` during implementation) | `/apps/` from the signed application listing: the server's verified listing, the page, arrival by fragment / `app/pages/apps/`, `server/api/applications.get.ts` and its listing logic (website DESIGN.md "Apps page") | the Apps-page tests' layer folders: `tests/server/apps-page/`, `tests/built/apps-page/`, `tests/browser/apps-page/` (from `tests/server/applications/`, `tests/built/applications.test.ts`, `tests/browser/apps-page.test.ts`) |
| `others`: Others (always run) | the catalog's check / `TEST-CATALOG.md` | `tests/others/` |

Changes that reach other features (website):
1. The homepage's layout, the CSS in its head, `app.vue`, the default layout or the head in `nuxt.config.ts`: every `homepage-*` group, since their browser tests measure positions, sizes and lines. Also the homepage speed rule (TESTING.md "Choosing The Layer").
2. The phone menu or the header (`useMobileMenu.ts`): `homepage-animation`, `homepage-tutorials`, `homepage-offers`, `homepage-diagrams`.
3. Shared timing and swipe (`useAutoAdvance.ts`, `useSwipe.ts`): `homepage-offers`, `homepage-apps`, `homepage-tutorials`.
4. The built-app or browser harness (`tests/built/load-built-app.ts`, `admin-client.ts`, `serve-built.mjs`, `tests/browser/site-browser.ts`): every group with a built or browser test built on it. `site-browser.ts` reaches every browser test.
5. The article service, the import identity rule or package paths: `articles`, `html-articles`.
6. The Prisma schema or a migration: `migrations`, and every group whose service reads or writes the changed table.
7. The admin session rule or the same-origin guard: `admin-auth`, `articles`, `html-articles`.
8. The download catalog or the offered release: `downloads`, `homepage-downloads`.
9. A route, an address or the slash policy: `site`, and every group with a built or browser test that requests it.
10. A behavior removed or replaced: every group with a test that asserts the old behavior.
11. The application listing or the app identities (`server/api/applications.get.ts` and its listing logic, `app/utils/homeAppSlides.ts`, the "All apps" link): `apps-page`, `homepage-apps` (SR-003).

The implementation engineer checks the folder names and item 11 against the merged `main` (the Apps-page tests' own imports and headers) and adjusts the names only, under the catalog's procedure.

## Folder Boundary Check

| Folder | Depth | Clear | Risk | Note |
| --- | --- | --- | --- | --- |
| `<layer folder>/<group>/` | test location | Yes | Low | the one rule a librarian needs; the check enforces it |
| layer folders | no line, no test file of their own | Yes | Low | helpers may stay at a layer's root (not test files) |

## Derived Layering

N/A.

## Legacy Removal Policy (Mandatory)

- Obsolete in scope: the path-based slow-suite rules, replaced by "What Runs".
- Compatibility kept: `None`. No old test path is kept, and no glob also runs the old flat locations.

## Removal / Decommission Plan (Mandatory)

| Item | Why unnecessary | Replaced by |
| --- | --- | --- |
| Lead Radar TESTING.md:97–99 "and for any change under `src/backend/` or `application.json`" | slow suites chosen by group | "What Runs" (Appendix B) and the "After A Merge" text below |
| Proofline TESTING.md:79 "the node journey reruns only when the package, `application.json`, `src/backend/`, `src/page/` or `src/shared/` changed" | same | "What Runs" and the "After A Merge" text below |
| Proofline `test` and `test:live` globs (one level) | group folders are one level deeper | the new globs |
| Website: the whole browser layer per visible change (TESTING.md:70–71 "plus the browser tests where the change is visible") | by group | "(plus the picked groups' browser folders where the change is visible, TESTING.md "What Runs")" |

Dead code: none in the touched files (only moves; the moved tests all run, R15).

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Why considered | Decision | Replacement |
| --- | --- | --- | --- |
| Keep the flat files and only list them in the catalog | fewer moves | Rejected (DEC-005) | group folders |
| `git ls-files` listing as in the main product | same code | Rejected (R20) | tree walk |
| A layer-key printer (`test-catalog:files`) | main product parity | Rejected: the layer folder in the path is the key | folder lines |

## Concrete Examples / Shape Guidance

| Topic | Good | Bad | Why |
| --- | --- | --- | --- |
| folder lines | `tests/e2e/deletion/` and `tests/deletion/` as two lines of `deletion` | a line `tests/e2e/` for `real-node` while `tests/e2e/page/` belongs to `page` | lines never nest |
| a new test | `tests/browser/homepage-apps/gallery-keyboard.test.ts` | `tests/browser/gallery-keyboard.test.ts` | the check refuses a test in a layer folder's root |
| a picked group's slow run | `yarn test:browser tests/browser/homepage-apps/ tests/browser/homepage-offers/` | `yarn test:browser` for a gallery change | bounded by the picked groups |

The check's failure message (one problem per line):

```text
TEST-CATALOG.md: 2 problems
  tests/browser/gallery-keyboard.test.ts: test file `tests/browser/gallery-keyboard.test.ts` is in no folder line's folder; put it in its group's folder or add a line
  TEST-CATALOG.md:60: `tests/e2e/page/` lies inside line 58 (`tests/e2e/`); lines never nest
```

## Change / Refactor Sequence

Per repository, one commit per step, in its own worktree:

1. **Before.** Record, in the ticket's evidence, with each command:
   - the fast layers' counts (files, tests, passed, skipped):
     - Lead Radar: `npm run typecheck`, `npm test`;
     - Proofline: `npm test`, with Chrome through `CHROME_BIN`, a short `TMPDIR` and the normal `HOME` (R7);
     - website: `yarn typecheck`, `env -u DATABASE_URL yarn test`, `yarn build`, `yarn test:built`;
   - the slow suites' test names, without running them:
     - Lead Radar: `RUN_LEAD_RADAR_E2E=1 npx vitest list tests/e2e/`;
     - website: `npx vitest list --config vitest.browser.config.ts`;
     - Proofline: `node --test test/live/*.test.js` (skips with its reason) for the live test's name.
2. **Move.** `git mv` per the tables; fix relative paths (rule above); update the runner globs.
3. **Check.** Add the reader and the check; write `TEST-CATALOG.md`.
4. **Documents.** TESTING.md (Appendices A and B, the replacements above, moved paths), then `DESIGN.md`, `RELEASE.md`, `README.md` as listed. Grep the repository, outside `tickets/`, for every old path: no hit remains.
5. **After.** Repeat step 1's commands. The before and after results must agree (AC-005):
   - every count equal, except that the fast layer has the new check file and its tests;
   - every test name equal;
   - every file has a new path and no other change apart from relative paths (`git diff -M --stat` shows renames).
6. **Refusals (AC-002).** In a scratch copy, never committed:
   - add `tests/stray.test.ts` (Proofline `test/stray.test.js`): the normal test command fails, naming it;
   - break one catalog line: it fails, naming the line;
   - restore: it passes.
7. **Proofline Fresh-Start Build** (its build-input rule; `package.json` and `test/` changed): the branch's `ci` run on GitHub is the Linux fresh-start proof. On this Mac, never run `npm test` under a scratch `HOME` with a browser present (R7). Run the local fresh-start steps with no browser on `PATH` and without `CHROME_BIN` (the page tests skip with their reason; `CI` unset), and prove the page tests with the normal `HOME` as in step 1.
8. **Public repositories (AC-006).** Search Lead Radar's and Proofline's diffs for private paths, accounts, keys and internal ticket paths or IDs: none added.

## Key Tradeoffs

- **Three copies of the reader (two TypeScript, one JavaScript) instead of one shared tool.** The repositories share no package, and two of them are public. A copy keeps each repository self-contained. The cost is that a format change must be made in four places. Each `TEST-CATALOG.md` states the format, and the main product's catalog is the reference.
- **The test-file definition is broader than any runner's glob.** A misnamed file in a group folder (a `.spec.ts` in Lead Radar) is accepted but not run. A narrow definition would instead let a misplaced file go unnoticed. Code review checks names against the layer's runner.
- **Group ids follow features, not run time.** Website browser per-file times are unknown. A picked group runs its own files, whatever they cost.

## Risks

- A runner glob that runs fewer files. Mitigated by the before/after counts and names (step 5).
- A self-relative path missed in a slow suite that `vitest list` does not execute. Mitigated by the grep rule in step 2 (`import.meta`, `__dirname`, `new URL(`, `'../`, `"../`, `'test/`, `'tests/`) over every moved file, and by code review.
- Node 24 support for the `!(live)` glob is unprobed. Proofline's CI and engines use Node 22. Record it if a Node 24 run shows otherwise.

## Design Walk (Mandatory)

| Walk | Result | What changed |
| --- | --- | --- |
| UC-001 | Pass | — |
| UC-002 | Pass | — |
| UC-003 | Pass | — |
| UC-004: a stray test file, a nested line | Fixed | First draft listed files with `git`; Proofline's `git archive` rule (R20) would fail it. Now a walk |
| UC-005: website, a gallery change | Pass | A change to `HomeApps.vue` picks `homepage-apps`. Touching selection by fragment adds `homepage-offers` (the hero's app links, website DESIGN.md "Homepage offers and app slides"); touching `useAutoAdvance.ts` adds `homepage-tutorials` (item 3). At most 4 of the 9 browser files, not all 9 |
| UC-005: Lead Radar, a lifecycle change | Pass | item 1 reaches `real-node`: the main suite runs; `page`, `database` and `deletion` e2e do not |
| UC-005: Proofline, a page change | Pass | `npm test` whole; the node journey, since `page` is in What Runs' node row |
| UC-005: release candidate | Fixed | the website had no whole-browser run before a tag (R17): `RELEASE.md` line added |
| UC-006 | Pass | `vitest list` covers the slow suites (R15) |
| UC-005: Lead Radar, a `database` or `page` change (SR-003, CR-002) | Fixed | The SR-002 command skipped the upgrade suite (missing `AUTOBYTEUS_BASE_SERVER_DIR`, `LEAD_RADAR_110_RELEASE_FILE`) and the phone suite (missing phone bundle), and still exited 0. It also ran the UI and phone suites together. Now each suite's inputs are named, a skipped suite counts as not run, and `--no-file-parallelism` runs one file at a time |
| Base drift (SR-003, CR-001) | Fixed | The website's `main` gained the Apps page during implementation. Group `apps-page` added, and item 11. Before each handoff, every role checks each repository's branch against a fresh `origin/main` |
| Overlap check | Pass | — |
| Dependencies | Pass | every edge used by DS-002 |
| Change inventory | Pass | every test file of R3 appears once; helpers and documents listed |

## Guidance For Implementation

- Reproduction to start from: `None` (no defect). Start with the "Before" step.
- Port `parseCatalog` and `resolve` from the main product's `scripts/test-catalog/catalog.mjs:116-230`, keeping the rules and messages. Port the refusal cases from `scripts/test-catalog/catalog.test.mjs` that apply: format errors, resolution errors, a stray file. Leave out the layer and case-module cases.
- `listTestFiles(root, skip)` walks with `readdirSync(dir, {withFileTypes: true})`. It does not follow symlinks; it skips dot-folders, every `node_modules` and `tickets` folder, and `skip`. It returns sorted, `/`-separated repository-relative paths.
- The check's repository test reads `TEST-CATALOG.md` from the root (two levels up from the check). It asserts that the problem list is empty, and the failure message lists each problem as in the example above.
- TESTING.md texts: Appendices A and B, word for word where marked.
- Commit each repository's change on its branch `codex/autobyteus-839-testing`. Merging follows each RELEASE.md at delivery. No tag, release or deployment (REQ-008).
- Evidence goes in this ticket's folder in the superrepo (`tickets/in-progress/autobyteus-839-testing-everywhere/evidence/`). Proofline's and the website's own guides also keep a ticket folder in the repository (`tickets/in-progress/<ticket>/`, moved to `tickets/done/` at the final commit): follow them there. Proofline is public, so its copy holds nothing private (REQ-007).

## Appendix A: TESTING.md sections common to the three repositories

Insert before "## Choosing The Layer". Headings use each file's Title Case. The text is the main product's (`TESTING.md` lines 113–186). The only changes are marked `[adapted]`; `{…}` is per repository (Appendix B).

```markdown
## Choosing The Path

**Investigate the full impact. Run the tests that prove it.** This applies from the
first round, not just to reruns. A folder name or a count of changed files is not a
test plan. [adapted: "A package name"]

1. Compare the ticket with its base. Include added, modified, renamed and deleted
   files, configuration, schemas, fixtures and build inputs. Identify the behavior
   that changed, what disappeared and what must still work.
2. Trace each affected path from its entry point through shared code to callers,
   consumers and stored or displayed results. Search tests across layers, including
   gated tests, for the old and new behavior, not just filenames or imports. Inspect
   what each candidate drives and asserts. A changed-file filter is a starting point
   only. [adapted: the sentence on other packages, run kinds and clients is left out]
3. (main product's step 3, word for word)
4. (main product's step 4, word for word)

### Using The Test Catalog

Every test belongs to one group of the [test catalog](TEST-CATALOG.md). A group is one
feature; its folders hold only its tests. `others` holds the checks that read the whole
repository; it runs on every ticket. The catalog is the map for steps 2 and 3 above:

- **Step 2, find the tests.** (main product's text), with the examples of names:
  ({names}) and every changed owner.
- **Step 3, record the decisions.** (main product's text up to "a new test goes into its
  group's folder.") A group's folder lines are its test files; the layer folder at the
  start of each path gives its command ([Test Layers](#test-layers)). [adapted: replaces
  the `pnpm test-catalog:files` sentence]
- **Where the record goes.** (main product's text, word for word)

**What this can miss.** (main product's text without its last sentence, the blind replay
of autobyteus-823) [adapted]

### Keeping The Catalog True

(main product's text and four bullets, word for word, with the check named in the third
bullet: "…is refused by the catalog's check (`{check path}`, which `{test command}` runs),
so a librarian adds the test to a group's folder or adds a line.") [adapted]

### What Runs

{Appendix B}
```

Add to "After A Merge And Whole Suites" (the website gets this section before "Rules"):

```markdown
**Expand only for a stated reason.** (main product's paragraph, TESTING.md lines 309–314,
without its last two sentences on machine load and Rule 9, which name main-product rules)
```

## Appendix B: per-repository values

| | Lead Radar | Proofline | Website |
| --- | --- | --- | --- |
| {names} | a tool name, a setting key, a failure kind, a status, a column, an exported function | an event type, an error code, a command or query id, a setting id, an exported function, a page element id | a route, a status code, a setting or environment key, a data attribute, an exported function or component, a CSS class a browser test reads |
| {check path} | `tests/others/test-catalog.test.ts` | `test/others/test-catalog.test.js` | `tests/others/test-catalog.test.ts` |
| {test command} | `npm test` (and CI) | `npm test` (and CI) | `env -u DATABASE_URL yarn test` |

**What Runs, Lead Radar** (SR-003: revised for CR-002; this replaces the SR-002 text word for word):

```markdown
- Every change: typecheck and `npm test`, whole (seconds; every unit group and `others`). Picking groups still
  decides which tests the ticket changes, adds or removes.
- By picked group: the real-node suites. For each picked group with a folder under `tests/e2e/`, run every suite in
  that folder, whole and one file at a time (Rules: one heavy run at a time; never filtered with `-t`):
  `RUN_LEAD_RADAR_E2E=1 AUTOBYTEUS_SERVER_DIR=<built autobyteus-server-ts> <the suite's inputs below> npx vitest run tests/e2e/<group>/ --no-watch --no-file-parallelism`.
  Every suite also needs the inputs every gated suite needs (Test Layers, "Gated suites": the release file, a Codex
  login). A suite whose inputs are missing is skipped, and the command still exits 0. **A skipped suite or case has not
  run:** read the summary, and supply the missing input, or record that suite as not run, with the reason.

  | Group folder | Suite | Inputs beyond the shared ones (the file's header has the rest) |
  | --- | --- | --- |
  | `tests/e2e/real-node/` | `lead-radar.e2e.test.ts` | none |
  | `tests/e2e/deletion/` | `search-deletion.e2e.test.ts` | none; run it as a user that cannot ignore folder modes (its one folder-mode case otherwise skips, saying so) |
  | `tests/e2e/page/` | `lead-radar.ui.e2e.test.ts` | `AUTOBYTEUS_WEB_DIR` (an `autobyteus-web` folder with `node_modules`) |
  | `tests/e2e/page/` | `lead-radar.phone.e2e.test.ts` | `AUTOBYTEUS_WEB_DIR` with the phone bundle built in it (`pnpm -C autobyteus-web build:mobile-web`, giving `dist/public/index.html`) |
  | `tests/e2e/database/` | `upgrade-from-1.1.0.e2e.test.ts` | `AUTOBYTEUS_BASE_SERVER_DIR` (a built server of the AutoByteus the upgrade starts from) and `LEAD_RADAR_110_RELEASE_FILE` (the 1.1.0 release file) |

  A ticket that adds a suite adds its row here.
- Whole: every real-node suite once per release candidate, with every input above, one file at a time, against a
  server built from the AutoByteus branch the release targets, and for a stated reason ("After A Merge And Whole
  Suites").
```

The skip conditions behind the table: `harness.ts:22` (`e2eEnabled`); upgrade `upgrade-from-1.1.0.e2e.test.ts:47` and header lines 15–17; phone `lead-radar.phone.e2e.test.ts:67` (`webDir` and the `dist/public/index.html` bundle); UI `lead-radar.ui.e2e.test.ts:168`; deletion `search-deletion.e2e.test.ts:367`. `--no-file-parallelism` is in Vitest 3.2's options (`npx vitest --help`). This table also covers FU-002 (the two of five suites in Test Layers): every real-node suite is now named with its group and inputs, and "Test Layers" stays as it was apart from moved paths (AC-003).
- "After A Merge And Whole Suites" becomes: "After every merge: typecheck, `npm test`, `npm run build`, `npm run package:release`. The real-node suites run once per release candidate, against a server built from the AutoByteus branch the release targets, and for a change by its picked groups (What Runs)." Then the "Expand only for a stated reason" paragraph.

**What Runs, Proofline:**
- Every change: `npm test`, whole (about 20 s; every group's `test/<group>/` and `others`).
- By picked group:
  - the live suite: `PROOFLINE_LIVE=1 PROOFLINE_LIVE_URL=<page URL> node --test "test/live/<group>/**/*.test.js"` for a picked group with a `test/live/` folder, when the change needs a real model ("Choosing The Layer");
  - the node journey: when the picked groups include `page`, `package` or `model-and-settings` (what only a node proves: the setup page, the vault, install from a file, the isolation frame, a restart);
  - the link journey: when `page` is picked and the change reaches how a source or citation link opens.

  The two journeys are not catalog tests: they live with their tickets (Node Validation).
- Whole: the node journey and the live suite once per release candidate (unchanged), and for a stated reason.
- "After A Merge And Whole Suites", first bullet becomes: "After the base branch is merged: `npm test`, `npm run build` and `validate` (cheap, offline); the node journey reruns only when the incoming change reaches a picked group that selects it (What Runs), or when `@autobyteus/application-*` or the engine release changed." Second bullet unchanged. Then the "Expand only for a stated reason" paragraph.

**What Runs, website:**
- Every change: `yarn typecheck`, `env -u DATABASE_URL yarn test`, `yarn build` and `yarn test:built`, whole (under a minute together). The output validators and the Docker, Nginx, speed and memory checks keep their own rules (Test Layers, Fresh-Start Build, Choosing The Layer).
- By picked group: the browser layer (about 26 minutes whole). Run the picked groups' folders under `tests/browser/`: `env -u DATABASE_URL yarn test:browser tests/browser/<group>/ …`. A change with no picked group that has a browser folder runs none.
- Whole: the whole browser layer once per release candidate, on the commit to tag, before the tag (`RELEASE.md`, Checks Before Tagging), and for a stated reason.
- New section "## After A Merge And Whole Suites" before "## Rules": "After a merge: the every-change layers above. The picked groups bound what reruns of the browser layer (the team's reuse rule). The whole browser layer runs once per release candidate." Then the "Expand only for a stated reason" paragraph.
