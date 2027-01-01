# Requirements Document

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-001`
- Package identifier: `autobyteus-1028-application-templates`
- Request / ticket: Task `autobyteus-1028` in Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a` (part of autobyteus-1069)
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`)
- Requirements owner: Solution Designer
- Date: 2027-01-01
- Approved by and reference: `Solution Designer within the direction (user informed)`; reference: the Solution Designer's message in its conversation with the user, 2027-01-01 (SR-001)
- Exact approved requirements baseline / solution revision: this document at SR-001
- Behavior-defining supplements and their approved versions: none. The prototype in `evidence/design-prototype/` is evidence, not a specification.
- **Release: not part of this ticket.** The Task: "No release without the user's word; developers get this only with a new application SDK release." The ticket ends merged, verified and cleaned up.

## Problem And Desired Outcome

- Problem: the application build tool (`@autobyteus/application-devkit`) writes one starter project. Its page uses no framework and only shows a status and an echo, and it has no agent. The tool cannot build Vue at all, and React only after settings made by hand that nobody had proven. A new developer has nothing that shows what an AutoByteus application is.
- Affected actors: a developer who builds an application for AutoByteus.
- Desired outcome, the user's words (Task): "with this template, and with those commands, they can immediately bring up a vertical AI application and install this application inside the software itself, then they can immediately experiment with it. ... It has a sample UI, and the fundamental things should always be there, the agent itself as well." And: "React with TypeScript, [Vue] with TypeScript".
- Observable definition of success: a React and a Vue application are each created from a template, checked, built, installed in AutoByteus and used with their agent, with TypeScript; the guide explains both.

## Stakeholders, Actors, And Outcomes

| Actor / Stakeholder | Goal Or Responsibility | Required Outcome | Important Constraint |
| --- | --- | --- | --- |
| Application developer | Start an application in the framework they know | A working application with a page and an agent after a few commands, easy to read and change | Has an AutoByteus with a signed-in agent runtime |
| User (product owner) | Attract developers; first building block of the Application Builder | Templates for React and Vue | Decides when an SDK release happens |
| SDK release owner | Publish the four SDK packages | The release checks cover every template | A release still is one version for all |

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | Developer runs `autobyteus-app create <dir> --template react --id … --name …`, then installs its packages | A React + TypeScript application project with a sample page, a backend, an agent and a test | As today: a non-empty folder, a bad id | New | No current supported behavior; proposed trigger `--template react` | REQ-001, REQ-003 | Supported Normal Scenario: the Task |
| UC-002 | User | The same with `--template vue` | A Vue + TypeScript application project with the same application | As UC-001 | New | No current supported behavior; proposed trigger `--template vue` | REQ-001, REQ-003 | Supported Normal Scenario: the Task |
| UC-003 | User | The same with `--template basic` | The same application with a page that uses no framework | As UC-001 | Changed | `create` writes `templates/basic`: status and echo page, no agent (`src/template/template-materializer.ts`, `templates/basic/`) | REQ-003 | Supported Normal Scenario: today's only starter |
| UC-004 | User | Developer runs `create` without `--template`, or with an unknown one | Nothing is written; the message names the three templates and what each is | This is the refusal | Changed | `create` without it writes `basic` (`src/commands/create.ts`) | REQ-002 | Supported Normal Scenario: a developer typing the command the first time |
| UC-005 | User | Developer runs `typecheck`, or `build`/`release`, which check first | Types are checked in `.ts`, `.tsx` and `.vue` files, templates of Vue components included; an error names file and line and nothing is built | The error itself; no TypeScript installed (as today) | Changed | Only the project's `tsc -b` (`src/type-check/project-type-check.ts`); it cannot read `.vue` | REQ-004 | Supported Normal Scenario |
| UC-006 | User | Developer runs `build`, `validate`, `release` | An importable package whose page was built by the project's own Vite with its plugins | Vite not installed; no Vite config file; the page does not build: each says so and the command exits 1 | Changed | One fixed esbuild call without plugins (`src/package/frontend-builder.ts`) | REQ-005 | Supported Normal Scenario |
| UC-007 | User | Developer runs `dev` and edits the page, the backend, the agent or the Vite config | The running application shows the change; type errors appear beside it, also for `.vue` | A page that does not build: the reason is shown, `dev` keeps watching | Changed | Rebuilds on source and devkit config changes; does not watch a Vite config (`src/development/application-project-watch.ts`) | REQ-006 | Supported Normal Scenario |
| UC-008 | User | Developer installs the built package in AutoByteus (Applications → Install from file or folder), enters it and uses it | They say what they want to get done; the agent fills the task list; they tick tasks, ask the agent for changes in the chat, and start over | The agent cannot start: its reason is shown on the page | New | The starter has no agent to use | REQ-003, REQ-007 | Supported Normal Scenario: the Task |
| UC-009 | User | Developer rebuilds and chooses Reload in the application's ⋯ menu | AutoByteus shows the new build; the application's data is still there | As AutoByteus reports today | Passing through | Works: reproduced with the prototype (investigation notes, P-7) | Same as current | Supported Normal Scenario |
| UC-010 | User | Developer without the default agent runtime (not signed in, or another one wanted) | The README says where the runtime and model are set; after the change the application runs | `dev` stops and names the agent's slot and the missing sign-in (as today) | New | No agent, so no such need | REQ-008 | Supported Normal Scenario: not every developer uses the default runtime |
| UC-011 | User | A project without `frontend.builder` (the repository's example applications, a project from an earlier starter) is checked, built, developed | Exactly as today | As today | Passing through | esbuild page build | Same as current | Supported Normal Scenario |
| UC-012 | Operational | The release owner sets the SDK version, or a branch push runs the SDK `verify` job | Every template gets the version ranges, and each is created, installed, checked, tested, built, validated and released from the packed packages | A template that fails stops the job and is named | Changed | Only `templates/basic` (`scripts/application-sdk/application-sdk-release.mjs:33`, `verify-packed-packages.mjs`) | REQ-009 | Supported Normal Scenario: RELEASE.md, Application SDK packages |
| UC-013 | User | Developer reads the guide or the devkit README | They find the commands from nothing to an installed application, for React and for Vue, and what to change first | — | Changed | Guide describes one starter and a hand-made React setup (`docs/custom-application-development.md`, Create a starter, TypeScript) | REQ-010 | Supported Normal Scenario: the Task |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence, Or What Would Settle It |
| --- | --- | --- | --- |
| A page built by Webpack, Svelte, Solid or another tool or framework | Technically Possible but Unsupported | Nobody asked; the Vite builder takes any Vite plugin, but only React and Vue are promised and tested | The Task names React and Vue |
| One project that builds its page with both esbuild and Vite | Contrived | A page has one entry | — |
| `dev --host studio` installs into an installed AutoByteus | Supported, but broken today and not caused here | The node refuses it with 401 on every version since nodes need a credential; its fix decides how a developer tool gets access to a node | Follow-up FU-001 |
| Hot module replacement in `dev` | Technically Possible but Unsupported | `dev` rebuilds and reloads; a page build takes 0.1 to 0.8 s (measured) | — |

## Scope Guardrail (Mandatory)

### In Scope

The use cases above whose status is `New` or `Changed`.

### Out Of Scope

- Rewriting existing applications, the repository's examples included (Task constraint).
- An application SDK release (see Document Status).
- `dev --host studio` and how a developer tool gets access to a node (FU-001).
- Changes to AutoByteus itself, to the chat panel, or to the SDK's runtime contracts.
- The Application Builder (autobyteus-1069).

### Non-Goals

- Frameworks other than React and Vue; routers, state libraries, component libraries or CSS frameworks in the templates.
- Compatibility of `create` without `--template`: nobody uses the tool yet (Task).

### Preserved Behavior Boundary

UC-009 and UC-011. The package AutoByteus reads does not change in shape: no manifest, contract or minimum-version change.

### Prerequisites

None.

### Review Authority

- Every blocking `Design Impact` or implementation-correction finding must cite an approved requirement, acceptance criterion, or use-case ID that it protects.
- A finding that would introduce new product behavior, policy, threat model, migration obligation, compatibility promise, or operational contract is a `Requirement Gap`; it requires explicit user approval before becoming authoritative.
- An adjacent concern outside the approved boundary may be recorded as a non-blocking risk, recommendation, or follow-up. It is not a required design correction, unless it is a prerequisite.
- A downstream reviewer comment does not amend this requirements basis.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Priority | Rationale | Feasibility Evidence | Source / Decision Reference |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | `create` takes `--template react`, `vue` or `basic` and writes that complete, TypeScript application project. Its packages install with npm and with pnpm 10, 11 and the latest. | UC-001, UC-002, UC-003 | Must | The Task | Installed with npm 10.9.8 and pnpm 10.28.2, 11.29.2, 12.31.0 (P-3) | Task; DEC-001 |
| REQ-002 | `create` without `--template`, or with an unknown one, writes nothing and names the templates. | UC-004 | Must | The developer should know there is a choice | N/A | DEC-002 |
| REQ-003 | Every template holds the same small application: a task list and an agent, the Planner. The user says what they want to get done; the agent adds the tasks; the user ticks them off; the agent reads and changes the same list when asked in the chat; the page shows every change at once; tasks and conversation stay when the application is reopened; *Start over* deletes both. It shows each basic part of an application once: page, typed backend calls, application database, agent, agent tools, notification, chat, test. Names and data are invented. | UC-001, UC-002, UC-003, UC-008 | Must | "the fundamental things should always be there, the agent itself as well" | Ran in both hosts with a real model; 5 to 7 s to the first tasks (P-5, P-6) | Task; DEC-003 |
| REQ-004 | `typecheck`, and the check before `build` and `release` and beside `dev`, covers the page in `.tsx` and `.vue` files, expressions in Vue templates included. | UC-005, UC-007 | Must | "React with TypeScript, [Vue] with TypeScript" | Errors reported with file and line in both (P-4) | Task |
| REQ-005 | A project can have its page built by its own Vite, with its own Vite config and plugins. The package works in the isolated application page of AutoByteus and standalone. A missing Vite, a missing Vite config or a failing page build stops the command with its reason. | UC-006 | Must | The fixed esbuild call has no place for a framework | Ran under origin `null` in AutoByteus 1.5.24-beta.1 (P-6) | Task |
| REQ-006 | `dev` also rebuilds when the Vite config changes. | UC-007 | Must | Otherwise a change there silently does nothing | N/A | DEC-006 |
| REQ-007 | `create` and `build` end by saying what to do next, in plain words, up to having the application in AutoByteus: `create` names the install and `dev` commands; `build` names the folder and the place to install it (Applications → Install from file or folder; Reload after a later build). | UC-001, UC-002, UC-003, UC-008 | Must | "install this application inside the software itself", "within a few commands" | N/A | Task |
| REQ-008 | The project's README says, for a new developer: the commands, what each folder is, which agent runtime and model the agent uses and where to change them, and three first changes to try (the agent's instructions, a tool, the page). | UC-010, UC-013 | Must | "continue to iterate" | N/A | Task comment |
| REQ-009 | Setting the SDK version and the packed-package check cover every template. | UC-012 | Must | An untested template breaks at the developer's | N/A | RELEASE.md |
| REQ-010 | The guide and the devkit README describe the three templates, the commands from nothing to an installed application, and for React and for Vue what the page build and the type check use and how to add a plugin. They no longer recommend `dev --host studio` for installing, and say what it needs. | UC-013 | Must | The Task; FU-001 | N/A | Task; DEC-005 |

## Acceptance Criteria

| AC ID | REQ | UC | Preconditions / Trigger | Observable Expected Outcome | Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | UC-001–003 | From the packed SDK packages in an empty folder, each template × npm, pnpm 10, pnpm 11, latest pnpm | `create`, install, `typecheck`, `test`, `build`, `validate --target package` and `release` all succeed; no install step asks for an approval the project does not carry | — | Real installs (`verify-packed`) |
| AC-002 | REQ-002 | UC-004 | `create` without `--template`; with `--template svelte` | Exit 1, the message names `react`, `vue` and `basic`; the folder is not created | — | Executable test |
| AC-003 | REQ-003, REQ-005 | UC-008 | React package installed in an isolated AutoByteus from its folder, default model, real runtime | Enter → type a goal → tasks appear while the agent works → tick one → ask in the chat to mark one done and remove one → the list shows it → leave, reopen: list and conversation are there → *Start over* empties both and a new goal works | — | Real run in the desktop app, with screenshots |
| AC-004 | REQ-003, REQ-005 | UC-008 | The same with the Vue package | As AC-003 | — | As AC-003 |
| AC-005 | REQ-003 | UC-003, UC-008 | The same with the basic package, in either host | As AC-003 | — | Real run |
| AC-006 | REQ-003 | UC-008 | The agent cannot start when the user sends the goal | The page shows the reason; the goal is still in the box | — | Executable or real run with a runtime that fails to start |
| AC-007 | REQ-003 | UC-008 | Page narrower and wider than 900 px with the chat open | Wide: the list and the chat are side by side, nothing is covered. Narrow: the whole list can be scrolled into view above the chat | — | Rendered screenshots |
| AC-008 | REQ-004 | UC-005 | A wrong backend input name in `App.tsx`; the same in `App.vue`'s script; a wrong type in `App.vue`'s template | `typecheck` and `build` exit 1 naming file, line and column; `build` writes no package | — | Executable test per template |
| AC-009 | REQ-004, REQ-006 | UC-007 | `dev` running; then a type error in the page; its fix; a change in `vite.config.ts`; a page that does not build; its fix | The error and its disappearance are printed with `[typecheck]`; the config change rebuilds; the failed build prints Vite's reason and `dev` keeps running; the fix is shown | — | Executable test for the watch paths; real `dev` run for React and Vue |
| AC-010 | REQ-005 | UC-006 | Vite not installed; no `vite.config.*`; an unknown `frontend.builder`; `entryPoint` together with the Vite builder | Each: exit 1, one plain line that says what is wrong and how to fix it | — | Executable tests |
| AC-011 | REQ-007 | UC-001, UC-008 | `create`; `build` | The next steps as REQ-007 says, correct when followed literally | — | Follow them |
| AC-012 | REQ-008 | UC-010 | Set another runtime and model where the README says, run `dev` | The chat shows that model | Codex not signed in: `dev` exits and names the slot and the missing sign-in; the README covers it | Real run |
| AC-013 | REQ-009 | UC-012 | `application-sdk:version` in a scratch copy; `application-sdk:verify`; one template given a wrong range | Every template carries `^<version>`; the wrong range is refused and its template named | — | Release script tests |
| AC-014 | REQ-003 | UC-001–003 | The three templates compared | Files that are the same application are byte-identical | A difference fails the devkit's tests and names the file | Executable test |
| AC-015 | — | UC-011 | The repository's three example applications and the 0.2.0 starter fixture | Type-check, test, build and validate as before, sources unchanged | — | Existing tests and commands |
| AC-016 | REQ-010 | UC-013 | A reader follows the guide literally for React and for Vue | They get to the installed application; every command in the text works | — | Follow it in AC-003/AC-004's runs |

## UI, Interaction, And Experience Requirements

- Applicable: `Yes`, a deliberately small sample page inside the templates.
- Linked UI/UX supplement, design repository, product ticket, confirmation reference, approved visual baseline: `N/A — not applicable`. The user asked for a very simple sample, not for a page design; the page uses the SDK's existing chat panel.
- Required states: no goal yet (one question, one text box, one button); starting; the list with the chat open; an empty list while the agent works; a failed call with its reason.
- Illustrative evidence: `evidence/react-first-page.png`, `evidence/react-standalone-wide.png`, `evidence/vue-in-autobyteus-narrow.png`. Wording and styling may vary within the states above.
- The sample's styles must not change the chat panel, which is part of the same page.
- Accessibility: labelled inputs, real buttons and checkboxes, usable by keyboard.

## Quality And Non-Functional Requirements

| Quality ID | Related | Area | Measurable Requirement Or Constraint | Conditions / Scope | Verification Intent |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-003 | Other (readability) | The sample's own code stays small: page, backend and agent files together at most about 350 lines per template, each file readable alone | Without config files, styles and README | Code review |
| QR-002 | REQ-001 | Security | A fresh install reports no known vulnerability that comes from a version the template chooses | `npm audit` at delivery; those from the devkit's own dependencies are FU-002 | `npm audit` |
| QR-003 | REQ-003 | Privacy | No private application, customer or person is named in templates, docs, tests or ticket files | Public repository | Search before commit |

## Data Continuity And Acceptable Loss

- Persisted or external data affected: `No`. The templates create a new application's own database; no existing data changes.

## External Contracts And Dependencies

| Contract / Dependency | Required Behavior Or Constraint | Evidence / Authority | Uncertainty Or Risk |
| --- | --- | --- | --- |
| Vite 8 | `vite build <root>` with `--config`, `--base`, `--outDir`, `--emptyOutDir`, `--sourcemap inline` | P-2 | A later major may change flags; `verify-packed` runs the real one |
| vue-tsc 3 | Takes `-b` and `-b --watch` like `tsc` | P-4 | As above |
| Application page isolation | Page runs at origin `null`; module scripts and styles are fetched with CORS, which the node allows on page routes | P-6; `autobyteus-server-ts/src/api/security/node-access-plugin.ts` | None found |
| Agent runtime | The default runtime is signed in on the developer's AutoByteus | P-8 | UC-010 covers the others |

## Supplemental Artifacts

See the investigation notes' inventory.

## Assumptions

| ID | Assumption | Why It Is Necessary | Validation Plan / Owner | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | A developer has AutoByteus installed, as the guide already requires | `dev` and the install need it | Guide prerequisite | Accepted |

## Decisions

| ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | Which templates? | Each one is kept working | React and Vue only; or also today's page without a framework | The Task asks for React and Vue. `basic` stays as the choice without a framework, because some pages need none and it is today's only starter, but with the same application and agent: a template without an agent would contradict "the agent itself as well". | Solution Designer | Decided |
| DEC-002 | What does `create` do without `--template`? | The first command a developer types | Default to one; ask; refuse and name them | A silent default hides the choice the Task is about. A refusal that names the three costs one retype and also works in scripts. Nobody depends on today's default. | Solution Designer | Decided |
| DEC-003 | Which sample application? | It is what the developer learns from | Plain chat; task list with an agent; a larger sample | A plain chat shows nothing AutoByteus does not already have. In a task list the agent and the user work on the same data, which is what a vertical application is, and it needs one table, three tools and one page. | Solution Designer | Decided |
| DEC-004 | Which runtime and model does the agent start with? | It must work right after the install | The examples' `codex_app_server` with `gpt-5.6-luna`; the same runtime with `gpt-6.1-terra` | Keep the runtime all examples use. `gpt-5.6-luna` is the oldest model the runtime still offers, so a template with it breaks first; `gpt-6.1-terra` is the cheapest current one (TESTING.md) and answered in 5 to 7 s. The user can change it in AutoByteus or in the file. | Solution Designer | Decided |
| DEC-005 | How does a developer install while `dev --host studio` cannot reach a node? | The Task's outcome | Fix it here; or use the page's install from a folder | Installing from the folder works, keeps using the folder, and has Reload. Fixing the command means giving a developer tool owner access to a node, a security decision of its own (FU-001). So the templates carry no `dev:studio` script and the docs lead with the folder. | Solution Designer | Decided |
| DEC-006 | Hot reload of the page's modules, or rebuild and reload? | Speed of iteration | Vite's own dev server; today's rebuild | The rebuild builds what ships, in the real host, and the page part takes under a second. A dev server would be a second way to serve the page, outside the isolation AutoByteus applies. | Solution Designer | Decided |
| DEC-007 | Release? | Developers get this only with an SDK release | — | The Task says: not without the user's word. Nothing in this ticket releases. | User (Task) | Decided |

## Traceability

| Requirement ID | Use-Case IDs | Acceptance-Criteria IDs | Evidence |
| --- | --- | --- | --- |
| REQ-001 | UC-001–003 | AC-001 | P-1, P-3 |
| REQ-002 | UC-004 | AC-002 | — |
| REQ-003 | UC-001–003, UC-008 | AC-003–007, AC-014 | P-5, P-6 |
| REQ-004 | UC-005, UC-007 | AC-008, AC-009 | P-4 |
| REQ-005 | UC-006, UC-008 | AC-003, AC-004, AC-010 | P-2, P-6 |
| REQ-006 | UC-007 | AC-009 | — |
| REQ-007 | UC-001, UC-002, UC-003, UC-008 | AC-011 | — |
| REQ-008 | UC-010, UC-013 | AC-012 | P-8 |
| REQ-009 | UC-012 | AC-013, AC-001 | — |
| REQ-010 | UC-013 | AC-016 | — |
| Preserved | UC-009, UC-011 | AC-003, AC-015 | P-7 |

## Architecture Phase Input

- Use cases architecture must map: UC-001 to UC-013.
- Constraints to preserve: the package shape AutoByteus reads; projects without the Vite builder; the devkit depends on no framework.
- Deferred to design: the config field, how Vite and the type checker are started, how three templates share one application.
- Known risks: the release checks and the SDK `verify` job change (a push of the ticket branch runs it).

## Readiness Check

### Content Ready For Approval

- Every use case listed with status, evidence and desired behavior: `Yes`
- Scope and non-goals are clear: `Yes`
- Requirements and acceptance criteria are testable and traceable: `Yes`
- Supported scenario basis and rejected scenarios recorded: `Yes`
- Product design and supplemental evidence is integrated consistently: `N/A`
- Applicable UI/UX approval and final visual-reference basis are recorded: `N/A`
- Material assumptions and decisions are visible with reasoning: `Yes`
- Content ready for approval: `Yes`
- Remaining content blocker: none

### Approved Basis Ready For Design

- Approval recorded: `Yes`
- Exact requirements and supplement approval basis recorded: `Yes`
- Approved requirements package ready for architecture design: `Yes`
- Remaining blocker: none
