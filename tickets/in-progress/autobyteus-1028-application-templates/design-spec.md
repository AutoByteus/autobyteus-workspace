# Design Spec

## Solution And Approval Basis

- Current solution revision ID: `SR-002`
- Approved requirements baseline: `requirements-doc.md` at SR-001, approved by the Solution Designer within the direction; reference: its message to the user in its conversation, 2027-01-01
- Behavior-defining supplements: none
- User approval of the design: `Not required` (the Task does not ask for it)
- Design status: `Ready`
- Canonical investigation notes: `investigation-notes.md` (same folder)
- Authorities read (2027-01-01): `references/design-principles.md`; repository `DESIGN.md`
- Conflicts between project and general principles: none

## Current-State Read

`autobyteus-app create` copies one folder, `templates/basic`, into a new project and replaces three placeholders. `pack` type-checks with the project's own `tsc -b`, then `package-assembler.ts` builds `ui/` (one esbuild call over the page entry, other files copied), `backend/` (esbuild), copies agents and validates. `dev` repeats that on each change and runs `tsc -b --watch` beside it. AutoByteus and the standalone host read only the finished package; nothing after `ui/` exists depends on how the page was built.

The structure is healthy. Two facts shape the design: the page build is one function with no choice in it, and "find a tool of the project and run it" exists inside the type check only. Besides the devkit, five places read `templates/basic` (release script, `verify-packed`, module-cycles, the server's boundary test, devkit tests), and each treats a template as a complete project.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Medium`
- Size rationale: about 12 source files in one package (`autobyteus-application-devkit/src`), three template folders (content), three repository scripts and their tests, five documents. No runtime of AutoByteus changes. The many template files are content, not architecture.
- Architectural risk: `High`
- Risk rationale: the devkit's public contract changes (a new field of its config type, a required option of `create` and of the exported `materializeApplicationTemplate`), and the release check that guards what developers install is changed. No persistence, security, concurrency or deployment change.
- Escalation trigger: a change of the application package, its manifest or a runtime contract turns out to be needed; or Vite cannot run as a child process in one of the supported setups.

## Architecture Investigation Evidence

| Source / Probe | Observation | Design Decision Supported | Remaining Uncertainty |
| --- | --- | --- | --- |
| Notes P-2 | In-process Vite sets `NODE_ENV=production` in the devkit's process, which then starts the host; as a child it costs 0.3 to 0.8 s | Child process | None |
| Notes P-3 | Both templates with vitest 5.1.2 on npm 10 and pnpm 10, 11, 12 | Versions | None |
| Notes P-4, Architecture Investigation Findings | `vue-tsc` takes the same arguments as `tsc`; packages resolve upward from a project | The checker is chosen by what `package.json` names | None |
| Notes P-6 | Vite's `--base ./` output runs in the opaque-origin page | Page build arguments | None |
| Notes P-10, P-12 | What the repository's checks accept | Change inventory | None |
| `src/paths/application-project-paths.ts`, search of all readers | The two page entry paths are used only by `frontend-builder.ts` | They move into the esbuild builder | None |

## Intended Change

A developer chooses a template at `create`. A project may say that its own Vite builds its page. The type check uses `vue-tsc` where the project has it. Each template is a complete small application with an agent.

## Change Scope (Mandatory)

- In scope: UC-001 to UC-008, UC-010, UC-012, UC-013; the devkit's `create`, config, page build, type check and watch; the templates; the release scripts that read them; guide, READMEs, `TESTING.md`, `RELEASE.md`, `GLOSSARY.md`.
- Derived consumers of the changed structures:
  - resolved config `frontend`: `application-project-paths.ts` (loses the two entry paths), `frontend-builder.ts` (chooses), `application-project-watch.ts` (watches the Vite config). No other reader.
  - template list: release script, `verify-packed`, module-cycles, server boundary test, devkit tests; the licensing check and the test catalog already cover any folder there.
- Deliberately left alone: the validators and the package format (same for both builders); the backend build; `dev`'s rebuild-and-restart (DEC-006); `applications/*` and `tests/fixtures/starter-0.2.0` (UC-011); `dev --host studio`'s code.
- Follow-ups: FU-001, FU-002.

## Terminology

- **Application template:** a complete application project in `autobyteus-application-devkit/templates/<name>/` that `create` copies. Added to `GLOSSARY.md` (Applications). What `create` writes is the developer's **project**. Texts this ticket touches stop saying "starter" for it: the glossary's Starter is the program in a Docker image.
- **Page builder:** what turns `src/frontend` into the package's `ui/`: `esbuild` or `vite`.

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Production Path (Evidence) | Target Production Path | Spine IDs |
| --- | --- | --- | --- | --- |
| UC-001, UC-002, UC-003 | New / Changed | `cli.ts` → `commands/create.ts` → `template-materializer.ts` (one folder) → declarations writer | The same path; the command reads the template name first and the materializer copies that template | DS-001 |
| UC-004 | Changed | Writes `basic` | `create` → template name refused before anything is written | DS-001 |
| UC-005 | Changed | `commands/typecheck.ts`, `pack.ts`, `release.ts` → `runProjectTypeCheck` → `tsc -b` | The same; `tsc` or `vue-tsc` | DS-002 |
| UC-006 | Changed | `pack.ts` → `packApplicationProject` → `buildFrontendAssets` (esbuild) → backend → validate | The same; `buildFrontendAssets` uses the project's page builder | DS-002 |
| UC-007 | Changed | watcher → atomic pack → host restart; `tsc -b --watch` beside | The same, plus the Vite config as a watched input | DS-003, DS-004 |
| UC-008 | New | Applications page → install from folder → page → backend → agent | Unchanged path in AutoByteus; new content of the templates | DS-005 |
| UC-009, UC-011 | Passing through | Reload; projects without the new field | Unchanged | DS-002, DS-003 |
| UC-010 | New | `dev` → host refuses the slot with its reason | Unchanged path; README text | DS-003 |
| UC-012 | Changed | `application-sdk-release.mjs` and `verify-packed-packages.mjs` over one template | The same over every folder in `templates/` | DS-006 |
| UC-013 | Changed | Guide, README | Rewritten sections | N/A (documents) |

## Relevant Supplemental Task Artifacts

| Artifact Path | Purpose | Related IDs | Relationship To This Design | Status |
| --- | --- | --- | --- | --- |
| `evidence/design-prototype/react/`, `vue/` | Tested projects | REQ-001, REQ-003 | Starting point for the templates; their package.json has the versions to use | Evidence |
| `evidence/design-prototype/devkit-src.patch`, `vite-frontend-builder.ts` | Prototype of the devkit change | REQ-004, REQ-005 | Shows the Vite call; this spec replaces its structure (`common` folder, checker by resolvability, choice inside the assembler) | Evidence, superseded where different |

## Task Design Health Assessment (Mandatory)

- Change posture: `Feature`
- Current design issue found: `Yes`, two small ones
- Structural triggers:
  - *Third use of the same mechanism:* `project-type-check.ts` and `project-type-check-watch.ts` each start a tool with `process.execPath`; Vite would be the third. Response: one owner, `project-tools/project-tool.ts`.
  - *A second variant behind one call:* the page build gains a second kind. Response: a union in the config and one place that chooses, `frontend-builder.ts`; the variants live in their own files.
  - *File size:* not reached (largest touched source file is under 200 lines; `tests/application-devkit.test.mjs` is 878 lines and gets no new tests, they go in new files).
- Deliberate deviations: **Principle 14 (shared structures)**: the sample application's backend, agent, migration, styles and base configs exist three times, once per template. Every reader treats a template as a complete project, a maintainer can open and type-check it as one, and a developer reading the repository sees what they will get. A merge step at `create` would need every reader to know it. The copies cannot drift: a test compares them byte by byte (AC-014).
- Root cause classification: `No Design Issue Found` for the feature; `File Placement Or Responsibility Drift` (minor) for the two above
- Refactor needed now: `Yes`, limited to those two
- Evidence: notes, Source Log
- Design response and rationale: both extractions are needed for the feature itself; nothing else is restructured
- Intentional deferrals: none

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

- Contract location: this section. Two contracts change: the devkit config (written by the developer, read by the devkit) and the `create` command.
- Shown to the user: the template choice, in the message of 2027-01-01. The config field is an implementation detail of the templates.

**1. `autobyteus-app.config.ts`, field `frontend`**

```ts
/** The devkit's own build of a page without a framework plugin (the default). */
export type ApplicationDevkitEsbuildFrontendConfig = {
  builder?: 'esbuild' | null;
  entryPoint?: string | null;   // default 'app.ts'
  entryHtml?: string | null;    // default 'index.html'
};
/** The project's own Vite, with the project's `vite.config.ts` and plugins. */
export type ApplicationDevkitViteFrontendConfig = {
  builder: 'vite';
  entryPoint?: never;           // the page starts at index.html in source.frontendDir
  entryHtml?: never;
};
export type ApplicationDevkitFrontendConfig =
  ApplicationDevkitEsbuildFrontendConfig | ApplicationDevkitViteFrontendConfig;

// resolved
frontend: { builder: 'esbuild'; entryPoint: string; entryHtml: string } | { builder: 'vite' };
```

| Record / Message | Boundary It Crosses | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- |
| Devkit config | Developer's project → devkit | `frontend.builder` | Who builds the page; left out: `esbuild` | Developer (the template sets it) | `application-devkit-config.ts` |
| Devkit config | As above | `frontend.entryPoint`, `entryHtml` | Inputs of the esbuild builder only | Developer | As above |
| `create` command | Terminal → devkit | `--template <react\|vue\|basic>` | Which application template to copy; required | Developer | `commands/create.ts` through `application-templates.ts` |
| Project `package.json` | Project → devkit | `dependencies` / `devDependencies` naming `vue-tsc` | The project's types are checked with `vue-tsc` | Developer | `project-type-check.ts` |

**2. Refusals** (exit 1, one line, nothing written)

| Case | Text |
| --- | --- |
| `create` without `--template` | `create requires --template <react\|vue\|basic>: react (React page), vue (Vue page) or basic (page without a framework).` |
| Unknown template | `There is no application template 'svelte'. Choose react (React page), vue (Vue page) or basic (page without a framework).` |
| Unknown builder | `frontend.builder must be 'esbuild' or 'vite', not 'webpack'.` |
| `vite` with an entry field | `frontend.entryPoint and frontend.entryHtml belong to the esbuild builder. With frontend.builder 'vite' the page starts at index.html in source.frontendDir.` |
| No Vite config file | `frontend.builder is 'vite', but <project> has no vite.config.ts (or .mts, .js, .mjs).` |
| A tool is missing | `Vite is not installed in <project>: add it with "npm install --save-dev vite" (or pnpm add -D vite).` The same sentence for TypeScript (today's text) and `vue-tsc` |
| The page does not build | Vite's own error, then `The page build failed (Vite).` |

- Identities: a template is identified by its folder name.
- Invariants: a template named in the list has a folder and the reverse (test); the two entry fields exist only with esbuild (types and the refusal).
- Examples: React and Vue templates: `frontend: { builder: 'vite' }`. Basic and every existing project: field left out.

### Data Contract Validation

| UC ID | Flow Step | Reads | Writes | Served? |
| --- | --- | --- | --- | --- |
| UC-001–003 | `create` | `--template` | Project | Yes |
| UC-004 | Refusal | Missing or unknown name | Nothing | Yes |
| UC-005 | Choose the checker | `package.json` | — | Yes (first draft used "is it installed"; changed, see notes) |
| UC-006, UC-007 | Choose the page builder | `frontend.builder` | `ui/` | Yes |
| UC-011 | Existing config without `builder`, with or without the entry fields | Defaults | — | Yes: same values as before |

- Checks run: the prototype ran the `builder` field in both templates (P-1 to P-6).
- Changes the validation caused: the checker choice.

## Persisted Data / State Transition Decision

`Not Affected`: no stored AutoByteus data or package format changes. A template's `001_create_tasks.sql` creates a new application's own database.

## Data-Flow Spine Inventory

| Spine ID | Scope | Use Case(s) | Attached At | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary End-to-End | UC-001–004 | - | `create` command | Project folder | `template-materializer.ts` | The first thing a developer does |
| DS-002 | Primary End-to-End | UC-005, UC-006, UC-011 | - | `typecheck`, `pack` or `release` command | Validated package | `package-assembler.ts` | Carries both page builders |
| DS-003 | Primary End-to-End | UC-007, UC-010, UC-011 | - | `dev` command | Page in the host | `development/` session | Iterating |
| DS-004 | Bounded Local | UC-007 | DS-003 at the project watcher | File change | New package | `application-project-watch.ts` | Gains one input |
| DS-005 | Primary End-to-End | UC-008 | - | Goal typed in the page | Task list updated | The template's backend | What the developer learns |
| DS-006 | Primary End-to-End | UC-012 | - | Release script | Every template checked | `scripts/application-sdk/` | No template is published unchecked |

**Area:** `autobyteus-application-devkit/src/{cli.ts,commands,config,paths,package,type-check,template,development,project-tools}`, `templates/*`, `tests/`; `scripts/application-sdk/`, `scripts/module-cycles/source-index.mjs`; the server's boundary test; the documents.

## Primary Execution Spine(s)

- DS-001: `cli.ts → runCreateCommand → readApplicationTemplateName → materializeApplicationTemplate → writeApplicationDeclarations → next steps printed`
- DS-002: `cli.ts → runPackCommand → runProjectTypeCheck (project tool: tsc | vue-tsc) → packApplicationProject → buildFrontendAssets → (esbuild builder | Vite builder → project tool: vite) → buildBackendBundle → validate → next step printed`
- DS-003: `cli.ts → runDevCommand → session → atomic pack (DS-002 from packApplicationProject) → host → browser`
- DS-005: `GoalForm → backend command start → agentExecution.startAgent(initialInput) → agent → add_tasks tool → task store → notification tasks.changed → page → query board`; afterwards `chat panel → agent → list_tasks / change_task → …` and `checkbox → command setDone → …`
- DS-006: `application-sdk:version → every templates/*/package.json`; `verify-packed → per package manager: install the packed devkit once → per template: create → install → typecheck → test → type error refused → build → validate → release`

## Return Or Event Spine(s)

The application's own notification (`tasks.changed`, DS-005 at the task store's callers) is the existing `publishNotification` → `notifications.subscribe` path of the SDK.

## Bounded Local / Internal Spines

DS-004 at `watchApplicationProject`: `change → onChange (atomic pack) → refresh the watched paths`. The watched paths come from the config, so switching `frontend.builder` during `dev` adds or drops the Vite config files at the next refresh, as a changed `frontendDir` does today.

## Spine Narratives (Mandatory)

| Spine ID | Short Narrative | Main Nodes | Governing Owner | Off-Spine Concerns |
| --- | --- | --- | --- | --- |
| DS-001 | The command reads its options and the template name; an unknown or missing name ends it before the target folder is touched. The materializer copies that template's folder, renames `gitignore` and replaces the placeholders in text files. | create command, materializer | Materializer | Template list |
| DS-002 | The type check runs the project's checker. The assembler then asks for the page; the frontend builder clears `ui/` and calls the builder the config names. The Vite builder finds the config file, runs the project's Vite into `ui/`, and turns a non-zero exit into an error. The rest is unchanged. | type check, assembler, frontend builder | Assembler | Project tool |
| DS-003/004 | As today; a failed page build keeps the previous package, because the atomic pack only swaps a finished one. | session, watcher | Session | Type check watch |
| DS-005 | The page has no list before the first goal. `start` starts the agent with the goal as its first message, so a conversation exists before the chat opens. The agent's tools and the user's ticks change the same table and publish one notification; the page reads the board again. *Start over* ends the conversation and empties the table. | page, backend, agent | The template's backend | Chat panel |
| DS-006 | The script finds the templates by folder, so a new one is checked without a change. | release script, verify script | Scripts | — |

## Spine Actors / Main-Line Nodes

Create command, template materializer, project type check, package assembler, frontend builder, esbuild and Vite builders, project watcher.

## Ownership Map

```text
template/application-templates.ts (planned)
- Decides: which templates exist, their one-line descriptions, whether a name is one of them
- Holds or writes: APPLICATION_TEMPLATES, the type ApplicationTemplateName
- Creates / Starts / Publishes: none
- Used by: DS-001 (create command, materializer); cli.ts HELP
- Does not own: copying (materializer)

template/template-materializer.ts (existing, modified)
- Decides: Now: file names, which files are text, the package name. After: the same, for the template it is given
- Creates: the project folder
- Used by: DS-001; package API
- Does not own: the list of templates

project-tools/project-tool.ts (planned)
- Decides: how a tool of the project (TypeScript, vue-tsc, Vite) is found and started, and the sentence when it is missing
- Starts: the tool, with this Node, in the project root
- Used by: type check, its watch, the Vite builder
- Does not own: which tool is used, its arguments, what its result means

type-check/project-type-check.ts (existing, modified)
- Decides: Now: whether a project is checked, finding tsc. After: whether it is checked, and which checker (vue-tsc when package.json names it, else TypeScript)
- Used by: DS-002 and the watch

type-check/project-type-check-watch.ts (existing, modified)
- Decides: how the checker's output is shown beside dev; unchanged otherwise

package/frontend-builder.ts (existing, modified)
- Decides: Now: the esbuild build. After: which page builder runs; clears ui/ for it
- Used by: package-assembler.ts

package/esbuild-frontend-builder.ts (planned; code moved)
- Decides: the esbuild call, copied files, its entry point and entry HTML
package/vite-frontend-builder.ts (planned)
- Decides: Vite's arguments and which files are a Vite config
- Used by: frontend-builder.ts; application-project-watch.ts (config file names)

config/application-devkit-config.ts (existing, modified)
- Decides: defaults and refusals of the config; After: also frontend.builder
development/application-project-watch.ts (existing, modified)
- Decides: which paths rebuild the application; After: also the Vite config with that builder
```

## Thin Entry Facades / Public Wrappers

| Facade | Governing Owner | Why It Exists | Must Not Own |
| --- | --- | --- | --- |
| `buildFrontendAssets` | The two builders | Chooses the builder and clears `ui/`; the assembler has one call | Build arguments |

## Off-Spine Concerns Around The Spine

| Concern | Spine | Serves | Responsibility | Why It Exists | Risk If Misplaced |
| --- | --- | --- | --- | --- | --- |
| Project tool | DS-002, DS-004 | Type check, Vite builder | Find and start a tool of the project | Three users | Three ways to find and start tools |
| Template list | DS-001 | Create, help | Names and descriptions | One list for refusal, help and types | The refusal and the help disagree |
| Next-step texts | DS-001, DS-002 | The developer | Printed by the commands | REQ-007 | In the assembler they would also appear in `dev` and `release` |

## Existing Capability / Subsystem Reuse Check

| Need | Search Terms | Places Searched | Existing Holder(s) | Decision | If New, Why |
| --- | --- | --- | --- | --- | --- |
| Find and start a tool of the project | `createRequire`, `process.execPath`, `spawn(` | devkit `src` | `type-check/project-type-check.ts:18-27,40`, `-watch.ts:31`; `engine/` starts AutoByteus's engine, not a project tool | Create New from the existing code | The page build cannot depend on the type check |
| Config file candidates | `resolveApplicationDevkitConfigCandidatePaths` | devkit `src/config` | That function, for the devkit's own config | Same shape, new function in the Vite builder | Other file |
| Template list | `templates/basic`, `TEMPLATE` | devkit, `scripts/`, server tests | Path constants only | Create New in the devkit; scripts read folders | — |
| Chat with an agent in the page | `mountAgentChat` | frontend SDK | `agent-chat` | Reuse | — |

## Main Domain Subject Naming Check

| Subject | Name | Natural? | Same Everywhere? | Drift Risk | Corrective Action |
| --- | --- | --- | --- | --- | --- |
| What `create` copies | Application template | Yes | After this change: glossary, CLI, guide | "Starter" | Replaced in the texts this ticket touches, and in `scripts/application-sdk/` where code is edited |
| Template without a framework | `basic` | Yes | Yes | None | Keep |
| Who builds the page | `frontend.builder` | Yes | `frontend` is the config's word for the page | None | — |
| The sample's agent | Planner | Yes | `planner` slot, agent id and chat name | None | — |

## Ownership Overlap Check (Mandatory)

| Pass | Item | Owners | Verdict | Owner Chosen / Reason | What Changes |
| --- | --- | --- | --- | --- | --- |
| 1 | Finding and starting a project tool | `project-type-check.ts:18`, `-watch.ts:31`, planned Vite builder | One owner | `project-tools/project-tool.ts` | Both type-check files use it |
| 1 | Clearing `ui/` | esbuild builder, Vite's `--emptyOutDir` | One owner | `frontend-builder.ts` clears and creates it; `--emptyOutDir` stays in the call only because Vite otherwise warns about an output folder outside its root | As stated |
| 1 | The page's entry names | `application-project-paths.ts:132-137`, esbuild builder | One owner | The esbuild builder; they mean nothing with Vite | Two fields leave `ResolvedApplicationProjectPaths`. Their "stay inside the frontend folder" check moves with them |
| 1 | The list of templates | `application-templates.ts`, folders read by the scripts, module-cycles' reviewed list | Separate owners | The devkit's list is its public choice. The scripts check whatever would be packed. The module-cycles list is a reviewed rule by that tool's design. A test makes the first two equal; module-cycles stops on an unknown folder by itself | Test |
| 1 | The sample application's files | Three templates | Separate copies by decision | Task Design Health Assessment | Test AC-014 |
| 2 | Which files are a Vite config | Vite builder, watcher | One owner | Vite builder exports the candidate paths | Watcher imports them |
| 2 | "Is the page type-checked with Vue support" | `project-type-check.ts`, its watch | One owner | `project-type-check.ts` | Watch calls it |
| 3 | — | — | Nothing new | — | — |

## Ownership Boundaries

The assembler sees one page build and never Vite or esbuild. The builders know the project only through `ResolvedApplicationProjectPaths` and their own resolved config. The devkit has no dependency on Vite, React or Vue: the project brings them.

## Boundary Encapsulation Map

| Boundary | Encapsulates | Callers | Forbidden Bypass | If Too Thin |
| --- | --- | --- | --- | --- |
| `buildFrontendAssets` | The two builders | `package-assembler.ts` | The assembler importing a builder or reading `frontend.builder` | Extend its input |
| `project-tool.ts` | `createRequire`, the tool's `bin`, `spawn` | Type check, watch, Vite builder | A second `createRequire` on a project | Extend the tool table |
| `readApplicationTemplateName` | The template list | `create.ts` | Building a path from an unchecked name | — |

## Dependency Rules

| From | To | Used By | Allowed / Forbidden |
| --- | --- | --- | --- |
| `commands/create.ts`, `cli.ts` (help) | `template/application-templates.ts` | DS-001 | Allowed |
| `template/template-materializer.ts` | `template/application-templates.ts` | DS-001 | Allowed |
| `package/package-assembler.ts` | `package/frontend-builder.ts` | DS-002 | Allowed |
| `package/frontend-builder.ts` | the two builders | DS-002 | Allowed |
| `package/vite-frontend-builder.ts` | `project-tools/project-tool.ts` | DS-002 | Allowed |
| `type-check/*` | `project-tools/project-tool.ts` | DS-002, DS-004 | Allowed |
| `development/application-project-watch.ts` | `package/vite-frontend-builder.ts` (config candidates) | DS-004 | Allowed (`development` already imports `package`) |
| `project-tools/` | `package`, `type-check`, `config`, `development` | — | Forbidden |
| `package/` | `type-check/`, `development/` | — | Forbidden |
| devkit `src` | `vite`, `react`, `vue`, `vue-tsc` | — | Forbidden; dev dependencies for tests only |

Runtime contracts: none new. Process-wide bindings: none.

## Interface Boundary Mapping

| Interface | Subject | Responsibility | Identity Shape | Notes |
| --- | --- | --- | --- | --- |
| `resolveProjectTool(projectRoot, tool: 'tsc' \| 'vue-tsc' \| 'vite'): string` | A tool of the project | The path of its executable script; throws the "not installed" sentence | Tool name from a closed table (package, `bin` name, display name) | Reads the package's `package.json` `bin`, so no inner path is assumed |
| `spawnProjectTool({ projectRoot, toolPath, args, stdio }): ChildProcess` | As above | Starts it with this Node in the project root | — | Used by the watch (pipes) |
| `runProjectTool({ projectRoot, toolPath, args }): Promise<number \| null>` | As above | Starts it with inherited output and waits | — | Type check, Vite |
| `resolveProjectTypeChecker(projectRoot): Promise<string>` | The project's checker | `vue-tsc` when the project's `package.json` names it, else `tsc` | Project root | Replaces `resolveProjectTypeScript` |
| `buildFrontendAssets({ paths, frontend, sourceMaps })` | The page | As above | `frontend`: the resolved union | |
| `resolveViteConfigCandidatePaths(projectRoot): string[]` | Vite config files | `vite.config.ts`, `.mts`, `.js`, `.mjs`, in this order; the first that exists is used | Project root | Also watched |
| `readApplicationTemplateName(value: string \| null): ApplicationTemplateName` | Template name | Returns it or throws the refusal | — | |
| `materializeApplicationTemplate({ template, … })` | A new project | As today; `template` is required | `ApplicationTemplateName` | Exported API |

## Interface Boundary Check

| Interface | Singular? | Identity Explicit? | Ambiguity Risk | Corrective Action |
| --- | --- | --- | --- | --- |
| All above | Yes | Yes | Low | None |

## Subsystem / Capability-Area Allocation

| Area | Owns | Spines | Decision |
| --- | --- | --- | --- |
| `template/` | Template list, creating a project | DS-001 | Extend |
| `package/` | Building the package, now with two page builders | DS-002 | Extend |
| `type-check/` | Checking types | DS-002, DS-004 | Extend |
| `project-tools/` | The project's own tools | DS-002, DS-004 | Create New |
| `templates/` | The application templates | DS-005 | Extend |
| `scripts/application-sdk/` | Release and packed checks | DS-006 | Extend |

## Draft File Responsibility Mapping

The final mapping below is the first draft; no file was merged or split after it.

## Reusable Owned Structures Check

| Repeated Structure | Shared File | Why Shared | Redundant Attributes Removed? | Overlaps Removed? | Must Not Become |
| --- | --- | --- | --- | --- | --- |
| Finding and starting a tool | `project-tools/project-tool.ts` | Three users | Yes | Yes | A general process helper |
| Resolved `frontend` config | `config/application-devkit-config.ts` | One type | Yes: entry fields only with esbuild | Yes | A bag of optional builder settings |

## Shared Structure Tightness Check

| Structure | One Meaning Per Field? | Redundant Removed? | Overlap Risk | Corrective Action |
| --- | --- | --- | --- | --- |
| `frontend` union | Yes | Yes | Low | — |
| `ResolvedApplicationProjectPaths` | Yes, after the two page entry paths leave | Yes | Low | — |

## Final File Responsibility Mapping

See Target Subsystem / Folder / File Mapping.

## Applied Patterns

A discriminated union with one place that chooses (`frontend-builder.ts`). Nothing else.

## Target Subsystem / Folder / File Mapping

Devkit, `autobyteus-application-devkit/`:

| Path | Kind | Change | Owner / Boundary | Responsibility | Must Not Contain | Replaced By |
| --- | --- | --- | --- | --- | --- | --- |
| `src/project-tools/project-tool.ts` | File | Add | Project tool | The table of three tools; find, start, run | Which tool to use | |
| `src/template/application-templates.ts` | File | Add | Template list | `APPLICATION_TEMPLATES` (`react`, `vue`, `basic` with descriptions), `ApplicationTemplateName`, `readApplicationTemplateName` | File access | |
| `src/template/template-materializer.ts` | File | Modify | Materializer | Copies `templates/<template>`; text files also `.tsx`, `.vue`, `.sql` | The list | `TEMPLATE_ROOT` and `resolveExistingTemplateRoot` removed |
| `src/commands/create.ts` | File | Modify | Command | `--template`; next steps as in the example below | | |
| `src/commands/pack.ts` | File | Modify | Command | Next step: install or Reload | | |
| `src/cli.ts` | File | Modify | CLI | HELP: `create … --template <react\|vue\|basic>`; type check and page build wording; what `dev --host studio` needs | | |
| `src/config/application-devkit-config.ts` | File | Modify | Config | The union, its defaults and refusals | | |
| `src/paths/application-project-paths.ts` | File | Modify | Paths | Without the two page entry paths; export `resolveOptionalChildPath` for the esbuild builder | | `esbuild-frontend-builder.ts` |
| `src/package/frontend-builder.ts` | File | Modify | Page build | Clears `ui/`, chooses the builder | Build arguments | |
| `src/package/esbuild-frontend-builder.ts` | File | Add (moved code) | esbuild builder | Today's build, unchanged in effect | | |
| `src/package/vite-frontend-builder.ts` | File | Add | Vite builder | Config candidates, arguments, failure text | | |
| `src/package/package-assembler.ts` | File | Modify | Assembler | Passes `config.frontend` | A builder's name | |
| `src/type-check/project-type-check.ts` | File | Modify | Type check | Chooses the checker; uses the project tool | `createRequire`, `spawn` | |
| `src/type-check/project-type-check-watch.ts` | File | Modify | Watch | Uses the project tool | | |
| `src/development/application-project-watch.ts` | File | Modify | Watcher | Adds the Vite config candidates with that builder | | |
| `src/index.ts` | File | Modify | Public API | Exports the new types, `APPLICATION_TEMPLATES` | | |
| `src/package/backend-builder.ts`, `resource-copier.ts`, `backend-bundle-manifest-writer.ts`, `src/validation/*`, `src/commands/{typecheck,release,validate,dev,start,config}.ts`, other `src/development/*` | File | Keep | | | | |
| `templates/react/`, `templates/vue/` | Folder | Add | Template | From `evidence/design-prototype/`, plus `README.md` and `vite.config.ts` as there | A private name, a router, a UI library | |
| `templates/basic/` | Folder | Modify | Template | The same application with `app.ts` (plain TypeScript); same backend, agent, styles, base configs | | Echo backend, status page, `.gitkeep` files |
| `package.json` | File | Modify | Package | devDependencies for the tests: `vite`, `@vitejs/plugin-react`, `@vitejs/plugin-vue`, `react`, `react-dom`, their types, `vue`, `vue-tsc`, in the templates' ranges; new test files in `test` | New `dependencies` | |
| `tests/application-templates.test.mjs` | File | Add | Tests | AC-002, AC-014, the list equals the folders, no placeholder left in any created file, every template checks, packs and validates, AC-008 per template | | |
| `tests/vite-frontend-builder.test.mjs` | File | Add | Tests | AC-010, output and source maps, watched config paths (AC-009) | | |
| `tests/*.test.mjs` that create a project (8 files) | File | Modify | Tests | Pass `template: 'basic'`; the icon's new place where named | | |
| `README.md` | File | Modify | Docs | Commands, templates, builders | | |

Every template holds: `README.md`, `application.json`, `autobyteus-app.config.ts`, `package.json`, `gitignore`, `pnpm-workspace.yaml`, four `tsconfig` files, `src/agents/planner/{agent.md,agent-config.json}`, `src/backend/{index.ts,task-store.ts,index.test.ts,migrations/001_create_tasks.sql}`, `src/frontend/{index.html,styles.css,…}`. React adds `vite.config.ts`, `main.tsx`, `App.tsx`; Vue `vite.config.ts`, `main.ts`, `App.vue`; basic `app.ts`. The icon is `src/frontend/public/icon.svg` with Vite and `src/frontend/icon.svg` in basic (both become `ui/icon.svg`). `tsconfig.backend.json` includes `*.config.ts`, so it is the same file in all three.

Files that may differ between templates: `README.md`, `package.json`, `autobyteus-app.config.ts`, `tsconfig.frontend.json`, `vite.config.ts`, `src/frontend/index.html` and the page's own source files. Every other file must exist in all three and be identical; the icon is compared by content.

Repository:

| Path | Kind | Change | Responsibility | Must Not Contain |
| --- | --- | --- | --- | --- |
| `scripts/application-sdk/application-sdk-release.mjs` | File | Modify | Reads every `templates/*/package.json`: sets and checks the ranges, names the template in a problem; no template found is a problem | A list of names |
| `scripts/application-sdk/application-sdk-release.test.mjs` | File | Modify | Two templates in the fixture, one wrong (AC-013) | |
| `scripts/application-sdk/verify-packed-packages.mjs` | File | Modify | Per package manager: the tools folder once, then every template. Required tarball files for each template folder. The type-error probe goes into `app.ts`, `App.tsx`, or the script block of `App.vue` | |
| `scripts/module-cycles/source-index.mjs` and its test | File | Modify | `templates/react` and `templates/vue` in `NESTED_SRC_PACKAGES`; a manifest whose name is a placeholder (`__…__`) is not registered as an importable package. **Not** in `REQUIRED_ROOTS`: the base revision lacks them and the comparison would stop (P-12) | |
| `autobyteus-server-ts/tests/architecture/others/application-framework-boundaries.test.ts` | File | Modify | `.vue` count 35 and the `templateProfiles` number, measured after the change | A weaker assertion |
| `pnpm-lock.yaml` | File | Modify | The devkit's new devDependencies | |
| `docs/custom-application-development.md` | File | Modify | See Documents below | |
| `TESTING.md` (rows at :53, :85), `RELEASE.md` (Application SDK packages) | File | Modify | "every application template" instead of "a starter" | |
| `GLOSSARY.md` (Applications) | File | Modify | **Application template** | |
| `scripts/test-catalog/`, `scripts/check_licensing.py`, `LICENSING.md`, `applications/*` | File | Keep | Already cover the new folders, or out of scope | |

**Documents.** The guide gets, near its start, "From nothing to an application in AutoByteus": the commands for React and for Vue, install from the folder, Reload. "Create a starter" becomes "Create an application from a template" with the three templates and what the sample shows. "React or other JSX" becomes "The page with React", "The page with Vue" and "A page without a framework": builder, config, type check, adding a plugin, where static files go. Node.js 22.12 or later (Vite 8 and vitest 5 need it). The Studio mode text says that it needs an AutoByteus that accepts requests without a credential, which a current one does not, and points to the folder install; `:1137` the same. The template README covers REQ-008.

## Folder Boundary Check

| Folder | Depth | Clear? | Risk | Justification |
| --- | --- | --- | --- | --- |
| `src/project-tools/` | Off-Spine Concern | Yes | Low | One file, but it serves `package/` and `type-check/`, which must not import each other |
| `templates/<name>/` | Content | Yes | Low | Each a complete project |

## Derived Layering

`commands → development → package | type-check → project-tools`; `config` and `paths` below them, as today.

## Legacy Removal Policy (Mandatory)

- Obsolete in this scope: the status-and-echo starter; `create` without a template; the unreachable template root.
- Compatibility wrappers kept: `None`. The default `esbuild` builder is not a fallback: it is the builder of the `basic` template and of pages without a framework.

## Removal / Decommission Plan (Mandatory)

| Item | Why It Becomes Unnecessary | Replaced By |
| --- | --- | --- |
| `TEMPLATE_ROOT`, `resolveExistingTemplateRoot` | Dead: `dist/templates` is never written (`tsconfig.build.json` compiles only `src`; the package ships `templates/`) | `templates/<template>` |
| `resolveProjectTypeScript` | Replaced | `resolveProjectTypeChecker`, `resolveProjectTool` |
| `sourceFrontendEntryPoint`, `sourceFrontendEntryHtml` in the paths | Only the esbuild builder needs them | `esbuild-frontend-builder.ts` |
| `templates/basic`: echo query, status page, `dev:studio` script, `.gitkeep` files, README text on JSX by hand | The sample application; FU-001 | The new content |
| Guide: "React or other JSX" settings by hand | The React template | New section |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Why Considered | Decision | Clean-Cut Replacement |
| --- | --- | --- | --- |
| `create` without `--template` writes `basic` | Today's command | `Rejected` (DEC-002) | The refusal names the three |
| Optional `template` in `materializeApplicationTemplate` | Exported | `Rejected` | Required |
| Keep the entry paths in the paths type as nullable | Exported type | `Rejected` | Removed |

## Concrete Examples / Shape Guidance

**The Vite call** (proven, P-2), in the project root with inherited output:

```text
node <vite bin> build <frontendDir> --config <vite.config.ts> --base ./ --outDir <package ui folder>
     --emptyOutDir --logLevel warn [--sourcemap inline]
```

**The end of `create`:**

```text
Created a React application at /…/my-app
Next:
  cd my-app
  npm install       (or pnpm install)
  npm run dev       try it on its own; needs AutoByteus installed
  npm run build     build it for AutoByteus
```

**The end of `build`** (`pack`; not in `dev` or `release`):

```text
Generated importable package at /…/my-app/dist/importable-package
In AutoByteus: Applications → Install from file or folder, with that path.
Installed from there already? Choose Reload in the application's ⋯ menu.
```

| Topic | Good | Avoided | Why |
| --- | --- | --- | --- |
| Choosing the checker | `package.json` names `vue-tsc` | "`vue-tsc` can be resolved" | A parent folder's `vue-tsc` would change how a React project is checked, and every template would be checked with it in the devkit's tests |
| Styles | Every rule below `.page` | `button { … }` | The chat panel is in the same page |
| Narrow pages | `.page.chatting` leaves 60 % of the height free below 900 px | No padding | The chat covers the end of the list |

## Change / Refactor Sequence

1. `project-tools/project-tool.ts`; type check and watch on it. No behavior change; existing tests stay green.
2. Split the page build; move the entry paths; config union with refusals; Vite builder; watcher.
3. Template list, `create`, materializer; `templates/react`, `templates/vue` from the prototype; `templates/basic` rewritten; tests pass `template`.
4. Messages and HELP.
5. Scripts, module-cycles, boundary test, lockfile.
6. Documents.
7. Real runs: AC-003 to AC-005, AC-009 and AC-012, in `dev` and in an isolated AutoByteus.

## Key Tradeoffs

- Three copies of the sample application against a merge step at `create`: see the deviation above.
- Vite as a child process costs about half a second per rebuild against in-process, and keeps the devkit's environment clean and the project in charge of its Vite version.
- The devkit's own install grows by the test tools of three templates; only in the repository.

## Risks

- `verify-packed` grows from 4 runs to 12: about 2 to 3 minutes more in the SDK `verify` job. Acceptable; the tools folder is installed once per package manager.
- The basic page with the sample application was not prototyped (R-1); AC-005 runs it.
- A dependency's new minor can break a template between releases (R-2), as with today's starter.

## Design Walk (Mandatory)

| Walk | Result | What Failed And What Changed |
| --- | --- | --- |
| UC-001–003 create | `Fixed` | `.sql`, `.tsx` and `.vue` were not text files for the materializer: added, with a test that no placeholder is left |
| UC-004 refusal | `Pass` | The name is read before the target folder is touched |
| UC-005 type check | `Fixed` | Checker by resolvability replaced by `package.json` |
| UC-006 build, missing Vite, missing config, failing page | `Pass` | The atomic pack keeps the old package |
| UC-007 dev | `Fixed` | Vite config files were not watched |
| UC-008 use | `Pass` | Ran in both hosts; the goal stays in the box when `start` fails (the form is only replaced once a conversation exists) |
| UC-009 reload, UC-010 signed out | `Pass` | — |
| UC-011 existing projects | `Pass` | No `builder`: same resolved values, same esbuild call |
| UC-012 release checks | `Fixed` | `REQUIRED_ROOTS` must not grow (P-12); the type-error probe cannot be appended to a `.vue` file |
| UC-013 documents | `Fixed` | Node 22.12, and the computer section at `:1137` |
| Overlap check, dependencies, inventory | `Pass` | Every template reader listed; each removal has its replacement |

## Guidance For Implementation

- Reproduction to start from: none. Start the templates from `evidence/design-prototype/`.
- Sample texts are English and plain. The sample's agent starts with `codex_app_server` and `gpt-6.1-terra` (DEC-004).
- Real runs use an isolated instance (`docs/isolated-app-instances.md`) and a throwaway `CODEX_HOME`, never the user's AutoByteus or CLI settings.
- Before the merge, push the ticket branch so the SDK `verify` job runs (`RELEASE.md`, Dry run), after the Secret Gate.
- No SDK version change, no compatibility-table row and no tag in this ticket.
