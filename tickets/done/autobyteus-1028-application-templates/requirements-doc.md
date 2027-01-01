# Requirements Document

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-009` (adds the release, REQ-015; everything else is as approved at SR-007)
- Package identifier: `autobyteus-1028-application-templates`
- Request / ticket: Task `autobyteus-1028` in Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a` (part of autobyteus-1069)
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`)
- Requirements owner: Solution Designer
- Date: 2027-01-01
- Approved by and reference: `User`, 2027-01-01, in the Solution Designer's conversation, after the journey (create with questions, install, improve, publish) was described to him step by step: "I'm satisfied with the process you described." Solution details are the Solution Designer's within that direction.
- Exact approved requirements baseline / solution revision: this document at SR-007. SR-005 is the user's approval; SR-007 adds what happens when AutoByteus cannot use a build (UC-018, DEC-013), decided by the Solution Designer within that direction, the user informed in the conversation on 2027-01-01
- Behavior-defining supplements and their approved versions: none. The prototype in `evidence/design-prototype/` is evidence, not a specification.
- **Release: part of this ticket since SR-009.** The Task left it to the user's word. The user, 2027-01-01, in the Solution Designer's conversation: "we need to do release in the [ticket]. I guess not just beta", and on the same day, to make it clear: "not just beta, but also application SDK itself". So the ticket ends with an AutoByteus beta and, after it, an application SDK release (REQ-015). A stable release is not asked for.

## Problem And Desired Outcome

- Problem: the application build tool (`@autobyteus/application-devkit`) writes one starter project. Its page uses no framework and only shows a status and an echo, and it has no agent. The tool cannot build Vue at all, and React only after settings made by hand that nobody had proven. A new developer has nothing that shows what an AutoByteus application is.
- Affected actors: a developer who builds an application for AutoByteus.
- Desired outcome, the user's words. Task: "with this template, and with those commands, they can immediately bring up a vertical AI application and install this application inside the software itself, then they can immediately experiment with it. ... It has a sample UI, and the fundamental things should always be there, the agent itself as well." And: "React with TypeScript, [Vue] with TypeScript". In the conversation, 2027-01-01: "the goal is that I can just from the terminal ... select template ... We can make the briefing as a template and it supports two, right? ... on the terminal, I can basically start one, use different templates. I remember earlier we can deploy, right? We can install to the software as well."
- Observable definition of success: from the terminal alone, a developer creates a React and a Vue application from a template, runs each, and installs it in the AutoByteus on their computer, where they use it with its agent; the guide explains both.

## Stakeholders, Actors, And Outcomes

| Actor / Stakeholder | Goal Or Responsibility | Required Outcome | Important Constraint |
| --- | --- | --- | --- |
| Application developer | Start an application in the framework they know, from the terminal | A working application with a page and an agent after a few commands, installed in AutoByteus by a command, easy to read and change | Has an AutoByteus with a signed-in agent runtime |
| User (product owner) | Attract developers; first building block of the Application Builder | Templates for React and Vue | Decides when an SDK release happens |
| SDK release owner | Publish the SDK packages (four today, five with this ticket) | The release checks cover every template | A release still is one version for all |

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | Developer runs `npm create @autobyteus/app@latest my-app` (or `pnpm create @autobyteus/app my-app`) in a terminal, chooses React and gives a name | A React + TypeScript project with a sample page, a backend, an agent and a test, its packages installed; with "Yes" to "Put it into AutoByteus now?" the application is installed there | A folder that is not empty: refused before any question. Ctrl-C at a question: nothing is written. The packages do not install, or AutoByteus cannot take it: the project stays, the reason and the command to repeat are shown | New | No current supported behavior; proposed trigger: this command | REQ-001, REQ-003, REQ-013 | Supported Normal Scenario: the Task and the user's messages |
| UC-002 | User | The same, choosing Vue | A Vue + TypeScript project with the same application | As UC-001 | New | No current supported behavior; proposed trigger: as UC-001 | REQ-001, REQ-003, REQ-013 | Supported Normal Scenario: the Task and the user's messages |
| UC-004 | User | A script, a CI job or a coding agent creates a project: `create <dir> --template react` | The project is written and nothing is asked, installed or sent to AutoByteus; name and id come from the folder unless given | No `--template` and no terminal to ask in, or an unknown template: nothing is written; the message names the two templates | Changed | `create` needs `--id` and `--name` and writes `basic` (`src/commands/create.ts`, `templates/basic/`) | REQ-002 | Supported Normal Scenario: `verify-packed` and CI create projects this way |
| UC-005 | User | Developer runs `typecheck`, or `build`/`release`, which check first | Types are checked in `.ts`, `.tsx` and `.vue` files, templates of Vue components included; an error names file and line and nothing is built | The error itself; no TypeScript installed (as today) | Changed | Only the project's `tsc -b` (`src/type-check/project-type-check.ts`); it cannot read `.vue` | REQ-004 | Supported Normal Scenario |
| UC-006 | User | Developer runs `build`, `validate`, `release` | An importable package whose page was built by the project's own Vite with its plugins | Vite not installed; no Vite config file; the page does not build: each says so and the command exits 1 | Changed | One fixed esbuild call without plugins (`src/package/frontend-builder.ts`) | REQ-005 | Supported Normal Scenario |
| UC-007 | User | Developer runs `dev` and edits the page, the backend, the agent or the Vite config | The running application shows the change; type errors appear beside it, also for `.vue` | A page that does not build: the reason is shown, `dev` keeps watching | Changed | Rebuilds on source and devkit config changes; does not watch a Vite config (`src/development/application-project-watch.ts`) | REQ-006 | Supported Normal Scenario |
| UC-008 | User | Developer opens the installed application in AutoByteus (or in `dev`) and uses it | They type a topic; the agent writes a brief, which appears on the page; they ask for changes in the chat and see the brief change; they approve it; the next brief has its own conversation | The agent cannot start: its reason is shown on the page | New | The starter has no agent to use | REQ-003, REQ-007 | Supported Normal Scenario: the Task and the user's message |
| UC-014 | User | Developer runs `autobyteus-app install` (script `install:app`) in the project | The project is checked and built, and the AutoByteus on this computer installs the built folder, or reloads it when it is installed already; the command says where to open it. The application's data stays at a reload | AutoByteus is not running or does not answer; it is too old to install from the terminal; it refuses the package (its reason); Windows: each says so and what to do | New | No such command; `dev --host studio` was the only way from the terminal and is refused with 401 (P-9) | REQ-011 | Supported Normal Scenario: the user's message |
| UC-015 | User | Developer runs `dev --host studio` (script `dev:studio`) | As UC-014, and again after each change, until Ctrl-C | As UC-014 at the start; later a build that fails keeps the installed one | Changed | Refused with HTTP 401 by every AutoByteus since nodes need a credential; asks for a `--studio-url` (P-9) | REQ-012 | Supported Normal Scenario: the same wish while working on the application |
| UC-017 | User | Developer goes from the terminal to AutoByteus, where the Applications page is already open | The page shows the application just installed or reloaded, without Refresh | As the page reports a failed read today | Changed | The list is read when the page opens and with **Refresh** (`autobyteus-web/pages/applications/index.vue`) | REQ-014 | Supported Normal Scenario: the user: "Then I can see it immediately" |
| UC-018 | User | A developer's change holds a mistake only AutoByteus sees (an agent file it cannot read, a tool name that does not exist). He installs it (UC-014, UC-015), reads the reason, corrects it and installs again, or chooses **Reload** on the Applications page | The command says that AutoByteus cannot use this build, and why, and exits 1. After the correction the application works again, its data kept | The correction is wrong too: the new reason | Changed | The reload answers as if it had worked, and a corrected application stays blocked with the old reason (design review AR-001, AR-002, both reproduced) | REQ-011 | Supported Normal Scenario: REQ-008 tells new developers to change exactly these files first |
| UC-009 | User | Developer installs the built folder, a file, or reloads it on the Applications page | As before | As AutoByteus reports today | Passing through | Works: reproduced with the prototype (P-6, P-7) | Same as current | Supported Normal Scenario |
| UC-016 | User | The owner gets an access code for this AutoByteus, or the cloud command starts its VPN, over the same local connection UC-014 uses | As before | As before | Passing through | `local-control-socket.ts`; node access model NA-5 | Same as current | Supported Normal Scenario |
| UC-010 | User | Developer without the default agent runtime (not signed in, or another one wanted) | The README says where the runtime and model are set; after the change the application runs | `dev` stops and names the agent's slot and the missing sign-in (as today) | New | No agent, so no such need | REQ-008 | Supported Normal Scenario: not every developer uses the default runtime |
| UC-011 | User | A project without `frontend.builder` (the repository's example applications, a project from an earlier starter) is checked, built, developed | Exactly as today | As today | Passing through | esbuild page build | Same as current | Supported Normal Scenario |
| UC-012 | Operational | The release owner sets the SDK version, or a branch push runs the SDK `verify` job | Every template gets the version ranges, and each is created, installed, checked, tested, built, validated and released from the packed packages | A template that fails stops the job and is named | Changed | Only `templates/basic` (`scripts/application-sdk/application-sdk-release.mjs:33`, `verify-packed-packages.mjs`) | REQ-009 | Supported Normal Scenario: RELEASE.md, Application SDK packages |
| UC-013 | User | Developer reads the guide or the devkit README | They find the commands from nothing to an installed application, for React and for Vue, and what to change first | — | Changed | Guide describes one starter and a hand-made React setup (`docs/custom-application-development.md`, Create a starter, TypeScript) | REQ-010 | Supported Normal Scenario: the Task |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence, Or What Would Settle It |
| --- | --- | --- | --- |
| A page built by Webpack, Svelte, Solid or another tool or framework | Technically Possible but Unsupported | Nobody asked; the Vite builder takes any Vite plugin, but only React and Vue are promised and tested | The Task names React and Vue |
| One project that builds its page with both esbuild and Vite | Contrived | A page has one entry | — |
| Installing from the terminal into an AutoByteus on another computer or in a Docker container | Technically Possible but Unsupported | The user speaks of the software he works in, on his computer. A package file already installs anywhere through the Applications page | `release` and Install from file or folder |
| An application page without a framework as a template | Contrived | The user names two; nobody asked for a third | User message 2027-01-01. Such a page still builds (UC-011) |
| Hot module replacement in `dev` | Technically Possible but Unsupported | `dev` rebuilds and reloads; a page build takes 0.1 to 0.8 s (measured) | — |
| A command that uploads the package file and asks for the listing entry | Technically Possible but Unsupported here | The user, 2027-01-01: "We keep it like it is, but ... we can create a follow-up ticket" | FU-003 |

## Scope Guardrail (Mandatory)

### In Scope

The use cases above whose status is `New` or `Changed`.

### Out Of Scope

- Rewriting existing applications, the repository's examples included (Task constraint).
- A stable AutoByteus release: the user asked for a beta and the application SDK.
- Installing from the terminal into an AutoByteus on another computer, in a container, or on Windows (FU-004).
- Publishing: `release` and the public application list stay as they are (FU-003); the guide explains them.
- Changes to AutoByteus beyond answering the local install request (REQ-011) and the Applications page reading its list again (REQ-014); the chat panel; the SDK's runtime contracts.
- The Application Builder (autobyteus-1069).

### Non-Goals

- Frameworks other than React and Vue; routers, state libraries, component libraries or CSS frameworks in the templates.
- Compatibility with today's `create`: nobody uses the tool yet (Task).

### Preserved Behavior Boundary

UC-009 (except that **Reload** brings a corrected application back, UC-018), UC-011 and UC-016. The package AutoByteus reads does not change in shape: no manifest or contract change. Who may do what on a node does not change: only the person whose account runs AutoByteus can use its local connection, and that person can already get an access code with full rights there.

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
| REQ-001 | `create` writes the React or the Vue template as a complete TypeScript application project. Its packages install with npm and with pnpm 10, 11 and the latest. | UC-001, UC-002, UC-004 | Must | The Task | Installed with npm 10.9.8 and pnpm 10.28.2, 11.29.2, 12.31.0 (P-3) | Task; DEC-001 |
| REQ-002 | With `--template`, `create` asks nothing and only writes the project. Without `--template` and without a terminal, or with an unknown template, it writes nothing and names the templates. `--id` and `--name` are optional: both come from the folder name. | UC-004 | Must | Scripts and coding agents must not wait for an answer | N/A | DEC-002 |
| REQ-003 | Both templates hold the same small application, a little Brief Studio: briefs and an agent that writes them. The user types a topic; the agent writes a short brief with a title, and the page shows it as soon as it is written; the user asks for changes in the chat, and the agent reads and rewrites the same brief; the user approves it. The page lists the briefs; each has its own conversation; both stay when the application is reopened; a brief can be deleted with its conversation. It shows each basic part of an application once: page, typed backend calls, application database, agent, agent tools, notification, chat, test. Names and data are invented. | UC-001, UC-002, UC-008 | Must | "We can make the briefing as a template"; "the fundamental things should always be there, the agent itself as well"; "really easy" | The same parts ran in both hosts with a real model (P-5, P-6) | User 2027-01-01; Task; DEC-003 |
| REQ-004 | `typecheck`, and the check before `build` and `release` and beside `dev`, covers the page in `.tsx` and `.vue` files, expressions in Vue templates included. | UC-005, UC-007 | Must | "React with TypeScript, [Vue] with TypeScript" | Errors reported with file and line in both (P-4) | Task |
| REQ-005 | A project can have its page built by its own Vite, with its own Vite config and plugins. The package works in the isolated application page of AutoByteus and standalone. A missing Vite, a missing Vite config or a failing page build stops the command with its reason. | UC-006 | Must | The fixed esbuild call has no place for a framework | Ran under origin `null` in AutoByteus 1.5.24-beta.1 (P-6) | Task |
| REQ-006 | `dev` also rebuilds when the Vite config changes. | UC-007 | Must | Otherwise a change there silently does nothing | N/A | DEC-006 |
| REQ-007 | `create`, `build` and `install` end by saying what to do next, in plain words: `create` names the folder, `dev:studio` and `dev`, and `install:app` when the application is not in AutoByteus yet; `build` names `install:app` and the built folder; `install` names where the application is in AutoByteus. | UC-001, UC-002, UC-004, UC-008, UC-014 | Must | "within a few commands" | N/A | Task |
| REQ-008 | The project's README says, for a new developer: the commands, what each folder is, which agent runtime and model the agent uses and where to change them, and three first changes to try (the agent's instructions, a tool, the page). | UC-010, UC-013 | Must | "continue to iterate" | N/A | Task comment |
| REQ-009 | Setting the SDK version and the packed-package check cover every template and the new create package, which is published with the other SDK packages under the same version. | UC-012 | Must | An untested template breaks at the developer's | N/A | RELEASE.md |
| REQ-010 | The guide and the devkit README describe the two templates, the terminal commands from nothing to an installed application, and for React and for Vue what the page build and the type check use and how to add a plugin. They describe installing from the terminal and what it needs (Node.js, which the developer installs; macOS or Linux), and, in plain steps, how an application is shared as a file and how it gets into the public list. | UC-013, UC-014, UC-015 | Must | The Task; the user's message | N/A | Task; DEC-005 |
| REQ-011 | `autobyteus-app install` checks and builds the project and has the AutoByteus running on this computer install the built folder, or reload it when that folder is installed already. It needs no password, code or address. It creates and stores no credential. A refusal says what is wrong and what to do. When AutoByteus cannot use the new build, the command says so with the reason and exits 1; since AutoByteus uses the folder itself, the application then stays unusable, with its data, until a corrected build is installed. A corrected build makes it usable again, by this command and by **Reload** on the page. AutoByteus takes this request only from the computer account it runs under. | UC-014 | Must | "I can just from the terminal ... We can install to the software as well" | The local connection exists in every AutoByteus and answers only that account (NA-5); the install service exists (Source Log) | User 2027-01-01; DEC-005, DEC-008 |
| REQ-012 | `dev --host studio` does the same at its start and after each change, and no longer takes `--studio-url`. | UC-015 | Must | The command is broken; the same wish while working | As REQ-011 | DEC-005 |
| REQ-013 | `npm create @autobyteus/app@latest <dir>` and `pnpm create @autobyteus/app <dir>` start `create`. In a terminal without `--template` it asks for the framework and the application name (suggested from the folder), then whether to put the application into AutoByteus now. It installs the packages with the package manager that started it, then, after "Yes", does what `install:app` does. A step that fails keeps the project and says what happened and which command repeats it. It ends with the next commands. On Windows it does not ask to install into AutoByteus and says how to do it by hand. | UC-001, UC-002 | Must | "select template ... Give my application name. And then I can install this application in the software. Then I can see it immediately" | `npm create` and `pnpm create` run a package named `create-app` in the scope; a tool starts this way on npm 10 and pnpm 10, 11, 12 (P-13) | User 2027-01-01; DEC-002, DEC-009 |
| REQ-014 | When the AutoByteus window gets the focus while the Applications page is open, the page reads the installed applications again. It does not download the public list for that. | UC-017 | Must | "Then I can see it immediately" | The page already has the two reads (Source Log) | User 2027-01-01; DEC-010 |
| REQ-015 | The finished change is released: first an AutoByteus beta that contains it, then the five application SDK packages in one new version, `@autobyteus/create-app` among them for the first time. After that `npm create @autobyteus/app@latest` works for everyone from the public registry. | UC-001, UC-002, UC-014 | Must | Developers get the templates only with an SDK release, and the terminal install only with an AutoByteus release | `RELEASE.md` gives order, checks and versions | User 2027-01-01; DEC-007 |

## Acceptance Criteria

| AC ID | REQ | UC | Preconditions / Trigger | Observable Expected Outcome | Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | UC-001, UC-002 | From the packed SDK packages in an empty folder, each template × npm, pnpm 10, pnpm 11, latest pnpm | `create`, install, `typecheck`, `test`, `build`, `validate --target package` and `release` all succeed; no install step asks for an approval the project does not carry; the package install does not run `install:app` | — | Real installs (`verify-packed`) |
| AC-002 | REQ-002 | UC-004 | `create my-app --template vue` without a terminal; `create my-app` without a terminal; `--template svelte`; a folder name that gives no valid id | The first writes the project with id `my-app` and name "My App" and does nothing else; each other exits 1 with one plain message, and the folder is not created | — | Executable test |
| AC-003 | REQ-003, REQ-005, REQ-011 | UC-008, UC-014 | React project, real runtime, an isolated AutoByteus | From a terminal: the create command from the packed packages, React, a name, "Yes". In AutoByteus: open it → type a topic → the brief appears → ask in the chat for a shorter text → the brief on the page changes → approve → write a second brief, which has its own conversation → leave, reopen: both briefs and conversations are there → delete one | — | Real run in the desktop app, with screenshots |
| AC-004 | REQ-003, REQ-005 | UC-008 | The same with the Vue package | As AC-003 | — | As AC-003 |
| AC-005 | REQ-003 | UC-008 | Each template in `dev` (standalone), real runtime | The same use as AC-003, also after stopping and starting `dev` | — | Real run |
| AC-006 | REQ-003 | UC-008 | The agent cannot start when the user sends the topic | The page shows the reason; the topic is still in the box; no empty brief is left | — | Executable or real run with a runtime that fails to start |
| AC-007 | REQ-003 | UC-008 | Page narrower and wider than 900 px with the chat open | Wide: the brief and the chat are side by side, nothing is covered. Narrow: the whole brief can be scrolled into view above the chat | — | Rendered screenshots |
| AC-008 | REQ-004 | UC-005 | A wrong backend input name in `App.tsx`; the same in `App.vue`'s script; a wrong type in `App.vue`'s template | `typecheck` and `build` exit 1 naming file, line and column; `build` writes no package | — | Executable test per template |
| AC-009 | REQ-004, REQ-006 | UC-007 | `dev` running; then a type error in the page; its fix; a change in `vite.config.ts`; a page that does not build; its fix | The error and its disappearance are printed with `[typecheck]`; the config change rebuilds; the failed build prints Vite's reason and `dev` keeps running; the fix is shown | — | Executable test for the watch paths; real `dev` run for React and Vue |
| AC-010 | REQ-005 | UC-006 | Vite not installed; no `vite.config.*`; an unknown `frontend.builder`; `entryPoint` together with the Vite builder | Each: exit 1, one plain line that says what is wrong and how to fix it | — | Executable tests |
| AC-011 | REQ-007 | UC-001, UC-008, UC-014 | `create`, both ways; `build`; `install` | The next steps as REQ-007 says, correct when followed literally | — | Follow them |
| AC-012 | REQ-008 | UC-010 | Set another runtime and model where the README says, run `dev` | The chat shows that model | Codex not signed in: `dev` exits and names the slot and the missing sign-in; the README covers it | Real run |
| AC-013 | REQ-009 | UC-012 | `application-sdk:version` in a scratch copy; `application-sdk:verify`; one template given a wrong range | Every template carries `^<version>`; the wrong range is refused and its template named | — | Release script tests |
| AC-014 | REQ-003 | UC-001, UC-002 | The two templates compared | Files that are the same application are byte-identical | A difference fails the devkit's tests and names the file | Executable test |
| AC-015 | — | UC-011 | The repository's three example applications and the 0.2.0 starter fixture | Type-check, test, build and validate as before, sources unchanged | — | Existing tests and commands |
| AC-016 | REQ-010 | UC-013 | A reader follows the guide literally for React and for Vue | They get to the installed application from the terminal; every command in the text works | — | Follow it in AC-003/AC-004's runs |
| AC-017 | REQ-011 | UC-014 | The installed application, a changed page and a changed backend answer, `install:app` again | AutoByteus shows both changes after opening it again; the briefs are still there; one entry on the Applications page, not two | — | Real run |
| AC-018 | REQ-011 | UC-014, UC-018 | AutoByteus not running; still starting; an AutoByteus without this request; a package it refuses, at the first install and at a later one (an `agent-config.json` with a trailing comma); a tool name that does not exist; a type error in the project; Windows | Each: exit 1, one plain message with the reason and what to do; never "Installed" or "Reloaded" alone for an application that cannot be used. At a first install that is refused, nothing is installed | — | Executable tests with a real node for the refused cases; one real run against a released AutoByteus without the request |
| AC-019 | REQ-011 | UC-014, UC-016 | The local connection of a node | Only the account that runs it can open it (as today); the request takes an absolute folder and nothing else; the access-code and VPN requests answer as before; no credential appears in the answer, a file or a log; the node's "Controlled by" list is unchanged by an install | — | Executable tests on the node |
| AC-020 | REQ-012 | UC-015 | `dev:studio` running against an isolated AutoByteus; change the page; break the build; fix it | Installed at the start; the change is there after opening again; the broken build says so and leaves the installed one; the fix is installed; Ctrl-C ends it and the application stays | `--studio-url`: refused, saying it is gone | Real run; executable test |
| AC-021 | REQ-013 | UC-001, UC-002 | In a terminal, from the packed packages, with npm and with pnpm; an isolated AutoByteus running | The questions of REQ-013; the packages are installed by the package manager that started it; after "Yes" the application is in AutoByteus; after "No" nothing is sent there | Folder not empty: refused before a question. Ctrl-C at each question: no folder. Package install fails; AutoByteus not running: the project is there, the message names the cause and the command to repeat | Executable tests of the order and the outcomes with given answers; one real terminal run per package manager |
| AC-022 | REQ-014 | UC-017 | The Applications page open; `install:app` of a new application from the terminal; then focus the window | The application is on the page without Refresh; no download of the public list is caused by it | A failed read: the message of today appears above the applications already listed, which stay and can be opened; the next successful read removes it. With nothing listed: as today | Component test; seen in AC-003's run |
| AC-023 | REQ-011, REQ-012 | UC-018 | An installed application whose new build names a tool that does not exist, installed; then corrected | After `install:app`, after a save under `dev:studio`, and after **Reload** on the page: the application is usable, its data is there, the old reason is gone | Still wrong: the new reason | Executable test with a real node for the three ways |
| AC-024 | REQ-015 | UC-014 | The merged change, tagged as the next beta | The checks before tagging passed, all four workflows succeeded and the release has all its files; it is a pre-release, and "Latest" is unchanged | A failed workflow: a partial release, reported as such; no SDK release before the beta is published | Release report: runs, files |
| AC-025 | REQ-015 | UC-001, UC-002 | The SDK tag after that beta | The five packages are on npm in the same new version, equal to the files the `verify` job made; the minimum AutoByteus is that beta; the compatibility table has the row; `verify-packed --registry` passes | A failed `publish` job is rerun; nothing is unpublished | Release report: run, registry, command output |
| AC-026 | REQ-015, REQ-013, REQ-011 | UC-001, UC-002, UC-014 | An empty folder, a throwaway home, the public registry, an isolated AutoByteus of the published beta; one template is enough | `npm create @autobyteus/app@latest` creates the project and the application is installed in that AutoByteus from the terminal | — | One real run |

## UI, Interaction, And Experience Requirements

- Applicable: `Yes`, a deliberately small sample page inside the templates.
- Linked UI/UX supplement, design repository, product ticket, confirmation reference, approved visual baseline: `N/A — not applicable`. The user asked for a very simple sample, not for a page design; the page uses the SDK's existing chat panel.
- Required states: no brief yet (one question, one text box, one button); starting; the agent is writing and the brief is still empty; a brief with its chat open; an approved brief; several briefs to choose from; a failed call with its reason.
- Illustrative evidence: the prototype's screenshots in `evidence/` show an earlier sample (a task list) with the same layout and chat. Wording and styling may vary within the states above.
- The sample's styles must not change the chat panel, which is part of the same page.
- Accessibility: labelled inputs, real buttons, usable by keyboard.

## Quality And Non-Functional Requirements

| Quality ID | Related | Area | Measurable Requirement Or Constraint | Conditions / Scope | Verification Intent |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-003 | Other (readability) | The sample's own code stays small: page, backend and agent files together at most about 400 lines per template, each file readable alone | Without config files, styles and README | Code review |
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
| Local control socket of a node | Exists in the desktop app's node; only its account can open it; today it answers `access-code` and `vpn-start` | Node access model NA-5; `local-control-socket.ts` | An AutoByteus released before this ticket answers `UNKNOWN_REQUEST`: installing from the terminal needs the next AutoByteus release as well as the next SDK release |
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
| DEC-001 | Which templates? | Each one is kept working | React and Vue; or also today's page without a framework | Two: the user says "it supports two". `basic` goes away as a template; it has no agent and nobody uses it. The devkit keeps building a page without a framework for projects that have one. | User (two); Solution Designer (`basic` goes) | Decided |
| DEC-002 | What does `create` do without `--template`? | The first command a developer types | Default to one; ask; refuse and name them | Ask, in a terminal: the user wants to select a template and give a name. With `--template` nothing is asked, so there is one clear rule for scripts and coding agents. Without a terminal it refuses instead of waiting. | User (the questions); Solution Designer (the rule) | Decided |
| DEC-003 | Which sample application? | It is what the developer learns from | Brief Studio as it is; a small Brief Studio; a task list (SR-001) | The user proposed the briefing. The repository's Brief Studio is about 4,000 lines with two agents, GraphQL, five migrations and artifact recovery: a teaching sample for advanced cases, not "very simple" and "really easy". So its idea, rebuilt small: one agent, one table, one page, about 400 lines. One agent instead of researcher and writer, because a second one adds handoffs the developer must understand first and doubles the wait. The full Brief Studio stays as it is, as the next thing to read. | User (the briefing); Solution Designer (small, one agent) | Decided |
| DEC-004 | Which runtime and model does the agent start with? | It must work right after the install | The examples' `codex_app_server` with `gpt-5.6-luna`; the same runtime with `gpt-6.1-terra` | Keep the runtime all examples use. `gpt-5.6-luna` is the oldest model the runtime still offers, so a template with it breaks first; `gpt-6.1-terra` is the cheapest current one (TESTING.md) and answered in 5 to 7 s. The user can change it in AutoByteus or in the file. | Solution Designer | Decided |
| DEC-005 | How does a developer install from the terminal? | The user's goal | (a) The developer pastes an access code and the devkit keeps an owner credential; (b) the devkit asks AutoByteus over its local connection, and AutoByteus installs the folder itself; (c) only the Applications page | (b). One command, nothing to paste. (a) would leave a full-rights credential in a developer tool's files; (c) is not the terminal. (b) needs a small addition to AutoByteus, so it reaches developers with the next AutoByteus release. `dev --host studio` uses the same way, which repairs it. | Solution Designer | Decided |
| DEC-006 | Hot reload of the page's modules, or rebuild and reload? | Speed of iteration | Vite's own dev server; today's rebuild | The rebuild builds what ships, in the real host, and the page part takes under a second. A dev server would be a second way to serve the page, outside the isolation AutoByteus applies. | Solution Designer | Decided |
| DEC-007 | Release? | Developers get this only with an SDK release, and the terminal install also with an AutoByteus release | None; beta; stable; each with or without the SDK | An AutoByteus beta, then the application SDK. This order is forced: the SDK names the first AutoByteus release that has the new contract as its minimum. SDK version `0.12.0`, not `0.11.1`: the `basic` template and `--studio-url` are gone, which breaks for who used them, and below 1.0 that is a new minor. | User 2027-01-01 (beta and SDK); Solution Designer (SDK version) | Decided |
| DEC-008 | May a command install an application without the page's question? | Installing runs code | The page asks only for a package file ("AutoByteus has not checked it"), not for a folder | The command takes only the folder it has just built, which the person started on purpose, from the account that already controls this AutoByteus. So no question, as for a folder on the page. A package file is refused here. | Solution Designer | Decided |
| DEC-009 | How is `create` started? | The very first line a developer types | `npx --package @autobyteus/application-devkit autobyteus-app create …` (today); `npx @autobyteus/application-devkit create` (works today); `npm create @autobyteus/app` | `npm create` is the form React and Vue developers know, and it was shown to the user. It needs one more published package, `@autobyteus/create-app`, which only starts the devkit's `create`; the release handles it as the fifth of the set. | User (the journey shown); Solution Designer (how) | Decided |
| DEC-010 | How does an open Applications page learn of an install? | "See it immediately" | A message from the node to every open page; the page reads again when its window gets the focus | The focus. The developer comes from the terminal, so it always happens at the right moment, and it needs no new connection between node and page. | Solution Designer | Decided |
| DEC-011 | Publishing in one command? | The user asked how it works | Part of this ticket; later | Stays manual; a later Task (FU-003). | User 2027-01-01 | Decided |
| DEC-012 | Windows? | Terminal install does not work there | Part of this ticket; later | AutoByteus for Windows runs in its own Linux, and the devkit's `dev` does not work with it either. The user, after hearing that two small changes should make the terminal inside AutoByteus work: "only for Windows, let's create follow-up tickets" (FU-004). | User 2027-01-01 | Decided |
| DEC-013 | What when AutoByteus cannot use the build, and who brings a corrected application back? | The README's first changes are agent files and tools, which only AutoByteus checks | Refuse and keep the old build; take it and say so. Return a corrected application only for the command; or for every reload | AutoByteus uses the developer's folder itself, so the old build is gone when the request arrives: it takes the new one and says plainly that it cannot be used. Every reload brings a corrected application back: a reload that leaves it blocked has no use, and two meanings of Reload would be worse. | Solution Designer | Decided |

## Traceability

| Requirement ID | Use-Case IDs | Acceptance-Criteria IDs | Evidence |
| --- | --- | --- | --- |
| REQ-001 | UC-001, UC-002, UC-004 | AC-001 | P-1, P-3 |
| REQ-002 | UC-004 | AC-002 | — |
| REQ-003 | UC-001, UC-002, UC-008 | AC-003–007, AC-014 | P-5, P-6 |
| REQ-004 | UC-005, UC-007 | AC-008, AC-009 | P-4 |
| REQ-005 | UC-006, UC-008 | AC-003, AC-004, AC-010 | P-2, P-6 |
| REQ-006 | UC-007 | AC-009 | — |
| REQ-007 | UC-001, UC-002, UC-008, UC-014 | AC-011 | — |
| REQ-008 | UC-010, UC-013 | AC-012 | P-8 |
| REQ-009 | UC-012 | AC-013, AC-001 | — |
| REQ-010 | UC-013, UC-014, UC-015 | AC-016 | — |
| REQ-011 | UC-014, UC-016, UC-018 | AC-003, AC-004, AC-017, AC-018, AC-019, AC-023 | P-9, Source Log, design review |
| REQ-012 | UC-015, UC-018 | AC-020, AC-023 | P-9 |
| REQ-013 | UC-001, UC-002 | AC-003, AC-021 | P-13 |
| REQ-014 | UC-017 | AC-022 | Source Log |
| REQ-015 | UC-001, UC-002, UC-014 | AC-024, AC-025, AC-026 | User 2027-01-01, `RELEASE.md` |
| Preserved | UC-009, UC-011, UC-016 | AC-015, AC-019 | P-6, P-7 |

## Architecture Phase Input

- Use cases architecture must map: UC-001, UC-002, UC-004 to UC-018 (UC-003 was the third template of SR-001 and is withdrawn).
- Constraints to preserve: the package shape AutoByteus reads; projects without the Vite builder; the devkit depends on no framework; the local connection keeps its access rule.
- Deferred to design: the config field, how Vite and the type checker are started, how two templates share one application, the local install request.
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
