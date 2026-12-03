# Requirements Document — Build an application outside the AutoByteus repository

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-006`
- Package identifier: `application-sdk-npm-publishing`
- Request / ticket: Project Task `autobyteus-45` (Project `project_f34a9537-07d7-449a-b78f-16368f1aa619`)
- Requested by: `/project_task_manager` (run `project_task_manager_5def73d0ea524e15bf96b1b228286a1b`), at the request of the autobyteus-36 Solution Designer, at Ryan's direction
- Requirements owner: Solution Designer
- Date: 2026-12-02
- Approved by and reference: REQ-001..REQ-012 and the SR-003 refinements: `Solution Designer within the direction (user informed)`, messages to Ryan 2026-12-02 (SR-001, SR-003). REQ-013 / DEC-007: `User` (Ryan, 2026-12-02: "Yeah your suggestion should be reasonable because it's not like sometimes refactor is needed or yeah we want to achieve the best architecture", after asking for the designer's suggestion)
- Exact approved requirements baseline / solution revision: this document at SR-004 (SR-004: text corrections to DEC-005, DEC-008 and the verification intent of AC-005 and AC-009, Solution Designer within the direction, Ryan informed; no intended behavior changed; SR-006: AC-005's verification intent adds terminal close, which REQ-006 and QR-003 already name, Solution Designer within the direction, Ryan informed; no intended behavior changed)
- Behavior-defining supplements and their approved versions: none

## Problem And Desired Outcome

- Problem: an AutoByteus application can only be built inside the `AutoByteus/autobyteus-workspace` repository. The four packages the docs tell developers to install are not on npm (E404; the `@autobyteus` npm scope does not even exist), and the devkit cannot be published as it is: it imports the AutoByteus server (`autobyteus-server-ts`) in-process for its standalone host and its standalone package check. The server is unpublished, AGPL-licensed, and 521 MB to 1.1 GB once packaged with per-platform native modules.
- Affected actors or systems: application developers, the AutoByteus release owner (Ryan), the in-repository sample applications, an application repository's CI, the autobyteus-36 Lead Radar repository.
- Desired outcome: a developer creates an application in an empty folder or a new repository, installs the SDKs and the devkit from npm, and packs, validates and develops it (standalone or inside a running AutoByteus) with no checkout of the AutoByteus repository. The devkit uses the engine that the developer's AutoByteus installation already carries. The packages have a recorded versioning and publishing process, and the docs and the starter show the whole path.
- Observable definition of success: from a clean empty folder on a machine with an AutoByteus installation and no repository checkout, `npx`/`pnpm dlx` creates a starter, `npm install` succeeds from the public registry, and `autobyteus-app pack`, `validate` and `dev` succeed.

## Relevant Current And Desired Behavior

| Behavior ID | Kind | Related Scenario IDs | Evidence-Backed Current Behavior | Desired Behavior | Intentionally Preserved Behavior | Investigation Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | Contract | SCN-001 | The four packages and the `@autobyteus` scope are absent from npm | Published publicly under `@autobyteus`, one shared version, Apache-2.0, no unpublished dependency | Package names, Apache-2.0 | Source log: `npm view`, registry org query |
| BEH-002 | User | SCN-001 | `autobyteus-app create` via `pnpm dlx`/`npx` fails (package missing) | Creates the starter from the published devkit | Starter layout and files | Docs l.49-56 |
| BEH-003 | User | SCN-002 | `pack` needs the server source (in-process standalone check) | `pack` works with only the npm packages; no AutoByteus installation needed | Package layout, atomic publication, devkit validation in `pack` | `package-assembler.ts` |
| BEH-004 | User | SCN-003 | `validate` runs the devkit check, then the server's standalone check in-process | Same checks; the standalone check runs in the AutoByteus installation's engine | When the standalone check runs (standalone enabled, or `--target standalone`); diagnostics and exit code | `validate.ts` |
| BEH-005 | User | SCN-004 | `dev` (standalone) runs the host in-process from the server source | The host runs in the installation's engine as a child process | Pack, start, browser open, rebuild-and-restart on change, data dir, flags, Ctrl-C | `standalone-development-session.ts` |
| BEH-006 | User | SCN-005 | `dev --host studio` needs only a running AutoByteus | Unchanged, works from the npm install | All | `studio-development-session.ts` |
| BEH-007 | User | SCN-004 | `start` runs the host in-process | Runs in the installation's engine | Validation before start, data dir, flags | `start.ts` |
| BEH-008 | Operational | SCN-006 | In-repo samples use `workspace:*` and the repository's built server | Unchanged: build/validate/dev/start keep working in the repository | All | app `package.json`s |
| BEH-009 | Operational | SCN-007 | No publishing process | Versioning and publishing recorded in `RELEASE.md`; publishing runs without exposing the credential | Existing `v*` release workflows | `RELEASE.md` |
| BEH-010 | Contract | SCN-001..SCN-004 | Contract versions: manifest `5`, frontend SDK `6`, backend definition `7`, backend bundle `1` | Recorded per published version | The versions themselves | `manifests.ts`, contracts `index.ts` |
| BEH-011 | User | SCN-003, SCN-004 | No host identity or compatibility message (host was the same source) | The devkit says which installation and AutoByteus version it uses, and explains a failure caused by an engine too old for the package | — | RSK-003 |

## Stakeholders, Actors, And Outcomes

| Actor / Stakeholder | Goal Or Responsibility | Required Outcome | Important Constraint |
| --- | --- | --- | --- |
| Application developer | Build an application in its own repository | Install from npm; pack, validate, develop, import | Needs Node.js and an AutoByteus installation (for validate/dev/start) |
| Ryan (owner) | Own the npm organization and the publish credential | Minimal steps; credential never exposed | Credential never printed, committed or sent to an agent |
| Delivery / release owner | Publish a version | A recorded, repeatable process | Must not interfere with `v*` app releases |
| autobyteus-36 (Lead Radar) | Own repository | Unblocked | — |

## Scope Guardrail (Mandatory)

### In-Scope Use Cases

| Use-Case ID | Use Case | Related Scenario IDs |
| --- | --- | --- |
| UC-001 | Create an application project outside the repository and install the packages from npm | SCN-001 |
| UC-002 | Pack an application without an AutoByteus installation | SCN-002 |
| UC-003 | Validate an application, including the standalone check, using an AutoByteus installation | SCN-003 |
| UC-004 | Develop and run an application standalone using an AutoByteus installation (`dev`, `start`) | SCN-004 |
| UC-005 | Develop an application inside a running AutoByteus (`dev --host studio`) from the npm install | SCN-005 |
| UC-006 | Keep in-repository applications working | SCN-006 |
| UC-007 | Version and publish the four packages | SCN-007 |

### Out Of Scope

- Distributing an application to end users to run standalone without AutoByteus (an end-user standalone runtime). Standalone here means the devkit's standalone host for development and operation, as today.
- The Applications catalog (autobyteus-46) and Lead Radar's own repository (autobyteus-36).
- Publishing the server, `autobyteus-ts`, `repository_prisma` or the three stream contract packages to npm.
- New contract versions or contract changes.
- FW-012 (the second offline `pnpm install` inside the monorepo before the `autobyteus-app` bin exists): in-repository workflow, recorded as a follow-up (FU-001).
- autobyteus-39's `autobyteus-app config` command: it belongs to autobyteus-39; RSK-002 covers the merge overlap.

### Non-Goals

- Supporting a Docker node as the devkit's local engine (developers use a desktop install or a path; Docker-based CI may use the image later).
- Running the packed Linux AppImage directly where the system has no FUSE (an extracted AppImage is given by path).

### Preserved Behavior Boundary

- BEH-006, BEH-008, BEH-010 entirely; the preserved columns of BEH-003, BEH-004, BEH-005, BEH-007.
- The server's own behavior (Studio import validation, the standalone host itself) and the desktop, Docker, Android and iOS releases are unchanged.

### Prerequisites

None. (Owner actions by Ryan are listed under External Contracts And Dependencies; they are not other functionality.)

### Review Authority

- Every blocking `Design Impact` or implementation-correction finding must cite an approved requirement, acceptance criterion, or preserved-behavior ID that it protects.
- A finding that would introduce new product behavior, policy, threat model, migration obligation, compatibility promise, or operational contract is a `Requirement Gap`; it requires explicit user approval before becoming authoritative.
- An adjacent concern outside the approved boundary may be recorded as a non-blocking risk, recommendation, or follow-up. It is not a required design correction, unless it is a prerequisite (Prerequisites above).
- A downstream reviewer comment does not amend this requirements basis. The Solution Designer must update the canonical requirements and obtain renewed user approval before a scope-changing proposal can govern design or implementation.

## Requirements

| Requirement ID | Requirement | Related Behavior IDs | Priority / Criticality | Rationale | Feasibility Evidence | Source / Decision Reference |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | `@autobyteus/application-sdk-contracts`, `-frontend-sdk`, `-backend-sdk` and `-devkit` are published publicly on npm, Apache-2.0, installable with npm and pnpm in an empty folder. No published package depends on an unpublished package (`workspace:` ranges resolved; no `autobyteus-server-ts`). | BEH-001, BEH-002 | Must | The docs' install path must work | N/A | Task outcome 1 |
| REQ-002 | The devkit contains no AutoByteus server code and no dependency on the server. Work that needs the AutoByteus engine (the standalone package check, the standalone host) runs in the engine of an AutoByteus installation, in a separate process. | BEH-003..BEH-005, BEH-007 | Must | Server is unpublished, AGPL, 0.5–1.1 GB with per-platform native modules; every installation carries it | Probe: v1.5.14 engine validated and hosted a manifest-5 package from outside any checkout | DEC-001 |
| REQ-003 | The devkit finds the installation in this order: an explicit location (the `--autobyteus <path>` option, then the `AUTOBYTEUS_INSTALLATION` environment variable: an installed app, an extracted AppImage, or a built server folder such as a repository checkout's `autobyteus-server-ts`); then the AutoByteus desktop app at its standard install location (macOS `/Applications` or `~/Applications`; Windows: the installer's per-user default). Linux AppImages are given by explicit path after extraction. In-repository applications name the repository's server explicitly in their scripts (SR-003). Without one, the command fails with a message that says how to install AutoByteus or point to one. | BEH-004, BEH-005, BEH-007, BEH-008, BEH-011 | Must | Predictable, works for developers, CI and the repository | `process.resourcesPath` measured; `docs/isolated-app-instances.md` precedent | DEC-005 |
| REQ-004 | `autobyteus-app pack` needs no AutoByteus installation. It builds and runs the devkit's own package checks and produces the same package layout as today. | BEH-003 | Must | A build step should work in any CI and on any machine | N/A | DEC-002 |
| REQ-005 | `autobyteus-app validate` runs the devkit's checks and, in the same cases as today (standalone enabled, or `--target standalone`), the engine's standalone package check, with the same pass/fail result and the engine's diagnostics. `--target package` runs only the devkit's checks and needs no installation. | BEH-004 | Must | Keeps the authoritative check, moves it to the right command | Probe (validate) | DEC-002 |
| REQ-006 | `autobyteus-app dev` (standalone, the default) and `start` behave as today (pack, start the host, print the URL, open the browser for `dev`, rebuild and restart on change, data dirs, port and host flags), with the host in the installation's engine. Stopping the command (Ctrl-C, terminal close) stops the host; no host process is left running. `dev --host studio` is unchanged. | BEH-005..BEH-007 | Must | Same developer experience | Probe (start, page 200, clean close) | Task outcome 1 |
| REQ-007 | Before engine work the devkit prints which installation it uses (location and AutoByteus version). Each devkit version records the minimum AutoByteus version it works with; an installation older than that is refused before any engine work, with a message naming both versions and telling the developer to update AutoByteus. A built server folder (repository checkout) has no version check. | BEH-011 | Should | Developers will have varied AutoByteus versions | v1.5.14 runs manifest-5 packages; configuration fields need ≥ v1.5.15-beta.5 | RSK-003 |
| REQ-008 | The four packages share one version number, follow semantic versioning, and are always published together. Each published version records the contract versions it carries (manifest, frontend SDK, backend definition, backend bundle) and the minimum AutoByteus version that can run its packages. A contract version change is a breaking version change. The first published version is `0.1.0` (manifest 5, frontend SDK 6, backend definition 7, backend bundle 1). | BEH-009, BEH-010 | Must | Compatibility is by contract version, not app version | N/A | DEC-003, Task outcome 2 |
| REQ-009 | `RELEASE.md` records the publishing process: when a version is published, the checks before publishing (build, tests, a pack-and-install check from an empty folder), the publishing step, a dry run that publishes nothing, provenance, where the credential lives and that it is never printed, committed or sent to anyone, and recovery (deprecate and publish a fix; never rely on unpublish). The process is separate from the `v*` app releases. | BEH-009 | Must | Repeatable, safe | npm docs | DEC-004, Task outcome 2 |
| REQ-010 | `docs/custom-application-development.md`, the devkit README and the starter's README show the outside-project path end to end: prerequisites (Node.js, an AutoByteus installation for validate/dev/start), create, install, pack, validate, dev (standalone and Studio), start, a CI recipe (pack, and validate with an extracted Linux AppImage), and importing into AutoByteus. The starter's dependencies point at the published version. Docs no longer say publishing "may still be handled separately". | BEH-002, BEH-009 | Must | Task outcome 4 | N/A | Task outcome 4 |
| REQ-011 | In-repository applications (`applications/*`) build, validate, develop and start as today from a repository checkout; contract versions are unchanged. | BEH-008, BEH-010 | Must | Task constraint | N/A | Task constraints |
| REQ-012 | Ryan's part is limited to: create the npm organization `autobyteus`; store the publish credential where the publishing process reads it (by himself, not through an agent); and give the go for the first publish. Everything else is prepared before he is asked. | BEH-009 | Must | Task constraint | N/A | Task constraints |
| REQ-013 | The boundary between a published devkit and the installed AutoByteus engine it runs (the engine entry R2 in the design spec: the server's exported `validateStandaloneApplicationPackage` and `startStandaloneApplicationHost` with their current inputs and result, the installation's `resources/server` location, Node-mode start, and the version in `app.asar/package.json`) is a contract kept stable across versions: it grows only by optional fields, nothing is renamed or removed. When a refactor needed for the right architecture must break it, the break is deliberate: a new major devkit version with a raised minimum AutoByteus version (REQ-007), never a silent break. DESIGN.md rule 9 records it as a third exception. Every other contract, including the application package format, stays as rule 9 says. | BEH-004, BEH-005, BEH-007, BEH-011 | Must | A devkit from npm meets whatever AutoByteus the developer has installed; rule 9 forbids that without an exception | Probe: the entry is unchanged since v1.5.14 and works from a released install | DEC-007 (Needs user) |

## Acceptance Criteria

| Acceptance-Criteria ID | Related Requirement IDs | Related Behavior / Scenario IDs | Preconditions / Trigger | Observable Expected Outcome | Important Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-008 | BEH-001, BEH-002 / SCN-001 | Packages packed (before publishing: local tarballs; after: the registry); clean empty folder; no repository checkout on the path | `create` makes a starter; `npm install` and `pnpm install` succeed; the installed packages carry the shared version and no `workspace:` or `autobyteus-server-ts` dependency | — | Pack-and-install check in an empty temp folder; after publishing, the same against the registry |
| AC-002 | REQ-004 | BEH-003 / SCN-002 | Starter installed; no installation discoverable (environment variable unset, none at standard locations) | `pack` succeeds and produces `dist/importable-package/applications/<id>/…` as today | A devkit check failure fails `pack` as today | Run in the empty-folder starter |
| AC-003 | REQ-005, REQ-003 | BEH-004 / SCN-003 | Starter packed; an installation given or found | `validate` passes; output names the installation and version | A package with a defect only the engine detects (e.g. a non-portable `defaultLaunchConfig`) fails with the engine's message and exit code 1; `--target package` passes without an installation | Empty-folder starter + extracted released AppImage |
| AC-004 | REQ-003 | BEH-011 / SCN-003, SCN-004 | No installation discoverable | `validate` (standalone), `dev`, `start` fail with exit 1 and a message saying how to install AutoByteus or point to one; no stack trace | — | Empty-folder starter |
| AC-005 | REQ-006, REQ-002 | BEH-005, BEH-007 / SCN-004 | Installation available | `dev` prints the URL and the page loads (HTTP 200, app renders); a source edit rebuilds and the restarted host serves the change; Ctrl-C ends the command and leaves no host process; `start` serves an existing build | A failing rebuild keeps the previous package and reports the error, as today | Empty-folder starter + extracted AppImage: host log shows `close()` ran after IPC stop, after Ctrl-C (SIGINT to the process group) and after terminal close (SIGHUP to the process group with the terminal gone; SR-006); process list empty after stop |
| AC-006 | REQ-006 | BEH-006 / SCN-005 | A running AutoByteus | `dev --host studio` imports or reloads the package, as today | — | Empty-folder starter against a running AutoByteus |
| AC-007 | REQ-007 | BEH-011 / SCN-003 | An installation older than the devkit's recorded minimum (e.g. the released v1.5.14) | `validate`/`dev`/`start` refuse before engine work: the message names the installation's version and the minimum and says to update AutoByteus; exit 1 | — | Released v1.5.14 install + a configuration-declaring package |
| AC-008 | REQ-011 | BEH-008, BEH-010 / SCN-006 | Repository checkout, setup as TESTING.md says | `build`, `validate`, `dev`, `start` in `applications/brief-studio` and `applications/socratic-math-teacher` work as before; contract tests pass; contract version constants unchanged | — | Repository run |
| AC-009 | REQ-009, REQ-012 | BEH-009 / SCN-007 | Ticket branch | `RELEASE.md` has the publishing section; the dry run publishes nothing and passes; no credential appears in the repository, logs or messages | Dry run fails on a missing build or a `workspace:` leak | The workflow's `verify` run triggered by pushing the ticket branch (publishes nothing); Secret Gate |
| AC-010 | REQ-010 | BEH-002 / SCN-001..SCN-005 | Docs as merged | Following the docs literally from an empty folder reaches a running standalone app and an import into AutoByteus | — | Walkthrough by API/E2E |
| AC-011 | REQ-001, REQ-012 | BEH-001 / SCN-007 | Ryan has done his owner actions | The four packages at `0.1.0` are on npm (`npm view` shows them, public); AC-001..AC-005 pass against the registry from a clean empty folder | — | Delivery after publishing |

## Relevant Scenarios And Journeys

| Scenario ID | Kind | Actor / Initiator / Governing Contract | Coherent Goal Or Governing Event | Supported Trigger / Entry Surface | Starting Condition | Product-Level Steps Or Event Sequence | Expected Outcome | Supported Alternate / Error Behavior | Scenario Validity | Independent Evidence / Decision Reference | Related Requirement / AC IDs |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SCN-001 | User | Application developer | Start an application in its own repository | `npx`/`pnpm dlx` the devkit's `create`, then install | Empty folder, Node.js | create → install | Starter installed from npm | — | Supported Normal Scenario | Task; docs | REQ-001, REQ-010 / AC-001, AC-010 |
| SCN-002 | User / Operational | Developer or CI | Build the importable package | `autobyteus-app pack` (`pnpm build`) | Starter installed | pack | Package produced | Check failure | Supported Normal Scenario | Docs | REQ-004 / AC-002 |
| SCN-003 | User / Operational | Developer or CI | Check before distribution | `autobyteus-app validate` | Packed | validate → engine check | Pass/fail with diagnostics | No installation; engine too old | Supported Normal Scenario | Docs | REQ-003, REQ-005, REQ-007 / AC-003, AC-004, AC-007 |
| SCN-004 | User | Developer | Develop or run the app standalone | `autobyteus-app dev` / `start` | Installation available | pack → host starts → browser → edit → rebuild/restart → stop | App served; changes picked up; clean stop | No installation; rebuild failure | Supported Normal Scenario | Docs | REQ-006 / AC-005 |
| SCN-005 | User | Developer | Develop inside AutoByteus | `autobyteus-app dev --host studio` | Running AutoByteus | pack → import/reload | Package in Studio | Studio unreachable (as today) | Supported Normal Scenario | Docs | REQ-006 / AC-006 |
| SCN-006 | Operational | Repository maintainer | Work on in-repo samples | `pnpm` scripts in `applications/*` | Repository checkout | as today | Unchanged | — | Supported Normal Scenario | Task constraint | REQ-011 / AC-008 |
| SCN-007 | Operational | Release owner (Ryan / delivery) | Publish a version | Publishing process in `RELEASE.md` | Merged on `personal`; credential stored by Ryan | checks → dry run → publish | Packages on npm with provenance | Failure before publish publishes nothing | Supported Normal Scenario | Task outcome 2 | REQ-008, REQ-009, REQ-012 / AC-009, AC-011 |

## UI, Interaction, And Experience Requirements

- Applicable: `No` (command-line and documentation only).
- Product Design fields: `N/A — not applicable`.

## Quality And Non-Functional Requirements

| Quality ID | Related Requirement / AC IDs | Area | Measurable Requirement Or Constraint | Conditions / Scope | Verification Intent |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-009, REQ-012 / AC-009 | Security | The publish credential never appears in the repository, a log, a message or an agent's environment | Every publishing run | Secret Gate; workflow review |
| QR-002 | REQ-001 / AC-001 | Compatibility | Published packages carry no AGPL code; each keeps Apache-2.0 | Every version | `npm pack` contents check; `check_licensing.py` |
| QR-003 | REQ-006 / AC-005 | Reliability | No host process survives the end of `dev`/`start` | Ctrl-C, terminal close, host crash | Process list after stop |

## Data Continuity And Acceptable Loss

- Persisted or external data affected: `No` (the developer's standalone data dirs keep their location and format; the writer is the installation's engine instead of the repository's).
- Data that must be preserved: existing `.autobyteus/standalone-data` and `.autobyteus/dev/data` stay usable.
- Acceptable loss: none needed.
- Unknowns: a data dir migrated by a newer engine and opened by an older one follows the server's existing rules.

## External Contracts And Dependencies

| Contract / Dependency | Required Behavior Or Constraint | Evidence / Authority | Uncertainty Or Risk |
| --- | --- | --- | --- |
| npm organization `autobyteus` | Created and owned by Ryan (**owner action, urgent: the scope is unclaimed today**) | Registry: "Scope not found" | Scope squatting until created |
| Publish credential | An npm automation/granular token stored by Ryan as a GitHub Actions secret of a protected environment (or trusted publishing once the packages exist) (**owner action**) | Task constraint; npm docs | First publish needs it |
| AutoByteus installation | Desktop v1.5.14 or later carries an engine that validates and hosts manifest-5 packages; configuration fields need v1.5.15-beta.5 or later | Probe; release tags | macOS/Windows paths not run here (DEC-006) |
| Licensing | Devkit and SDKs Apache-2.0; they do not include the AGPL engine; they run the user's installed one | `LICENSING.md` | — |

## Supplemental Artifacts

| Artifact Path | Purpose | Related Requirement / AC IDs | Status | Approval Applicability / State |
| --- | --- | --- | --- | --- |
| None | — | — | — | — |

## Assumptions

| Assumption ID | Assumption | Why It Is Necessary | Validation Plan / Owner | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | Developers of AutoByteus applications have AutoByteus installed | The engine comes from the installation | The app runs inside AutoByteus; Studio mode already needs it | Accepted |
| ASM-002 | The desktop's run-as-node mode stays available in later desktop releases | The devkit relies on it | The desktop itself starts its server this way (`serverRuntimeEnv.ts` l.137) | Accepted |

## Decisions

| Decision ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Decision Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | How does the devkit get its standalone host without the server's source? | Unblocks publishing the devkit | (a) publish the server to npm as the devkit's dependency; (b) bundle it into the devkit; (c) download a per-platform host artifact; (d) use the engine of the developer's AutoByteus installation, in a separate process | (a)/(b): 0.5–1.1 GB per install, per-platform native modules built for a specific runtime, `autobyteus-ts` and `repository_prisma` would also need publishing, and AGPL code would enter the Apache devkit. (c): no such artifact exists for macOS/Windows; new release work for every version. (d): every installation already carries the engine for its platform, the version matches what the app will run on, nothing new is released, and the probe proved it with v1.5.14. **Recommend (d).** | Solution Designer (Task leaves it to the worker) | Decided |
| DEC-002 | Which commands need the installation? | CI and first-run friction | Keep the engine check in `pack`, or move it to `validate` | `pack` is a build step; requiring AutoByteus for a build makes CI and new contributors depend on a 500 MB app. The authoritative engine check stays in `validate` (same cases as today) and `--target package` stays engine-free. **`pack` needs no installation; `validate` (standalone), `dev`, `start` do.** | Solution Designer | Decided |
| DEC-003 | How are the packages versioned? | Compatibility for developers | Lockstep with the AutoByteus app version; independent per package; one shared SDK version | App versions change many times a week (betas) while the SDKs rarely change; per-package versions make compatible sets hard to know. **One shared semver version for the four, published together, starting at `0.1.0`, with a recorded contract-version and minimum-AutoByteus table; a contract change is a breaking change.** | Solution Designer | Decided |
| DEC-004 | How are they published without exposing the credential? | Task constraint | Publish from an agent's machine with a token; publish from GitHub Actions with a secret Ryan stores; trusted publishing (OIDC) | An agent never holds the token if GitHub Actions publishes it from a secret Ryan sets himself; provenance comes for free there. Trusted publishing removes the token later but needs the packages to exist first. **GitHub Actions on its own tag prefix (not `v*`), with a dry-run mode, provenance, and the credential in a protected environment secret; switch to trusted publishing after the first publish.** | Solution Designer | Decided |
| DEC-005 | Where does the devkit look for the installation? | Predictability | Explicit only; standard locations only; ordered | Explicit first (`--autobyteus`, then `AUTOBYTEUS_INSTALLATION`: CI, Linux, unusual installs, and the in-repo samples, whose scripts name the repository's server, which keeps REQ-011); then the standard desktop locations. No repository detection in the published devkit (SR-003). Linux AppImages have no standard location and may need FUSE: explicit path to the extracted image, as `isolated-app` already does. **Ordered as REQ-003.** | Solution Designer | Decided |
| DEC-006 | Evidence for macOS and Windows install discovery (this team runs on Linux arm64) | AC-003..AC-005 on those OSes | Ask Ryan to check on his Mac; unit-test the locating rules and accept the rest | The locating rules are simple path checks; the run-as-node mechanism is the one the desktop itself uses on every OS; an explicit path always works as a fallback; a wrong default is fixed with a patch version. Risk low and bounded. **End-to-end on Linux (extracted AppImage); macOS/Windows rules by unit tests; untested scope: default discovery on macOS/Windows.** Ryan may check on his Mac at delivery; not required. | Solution Designer | Decided |
| DEC-007 | May the devkit ↔ engine boundary be frozen across versions (a third exception to DESIGN.md rule 9)? | Rule 9 forbids version checks and cross-version contracts except the node-update and extension contracts; a published devkit must work with the AutoByteus a developer has installed | (a) Third exception, narrow: only the engine entry R2 is frozen; (b) no exception: the devkit requires exactly the AutoByteus version it was published with and refuses others; (c) drop DEC-001 and publish the server with the devkit (rejected in DEC-001) | (b) makes every AutoByteus update (several betas a week) break developers' tooling until a matching devkit is published, and it is itself a version check. (c) costs 0.5–1.1 GB installs and puts AGPL code in the Apache devkit. (a) freezes two functions that have not changed since v1.5.14, follows the extension precedent (released separately, frozen, grows by optional fields, "needs a newer AutoByteus" message), and leaves the package format a clean cut. **Recommend (a).** | Ryan (a project rule set by the founder) | Decided by Ryan, 2026-12-02: (a), with the condition that the freeze must not block a refactor needed for the best architecture (recorded in REQ-013) |
| DEC-008 | How is the minimum AutoByteus version of a devkit version set and enforced? | REQ-007; the old engine refuses newer fields with an unrelated-looking message | Warn only; refuse below a recorded minimum; per-feature table | A per-feature table is complex and drifts; a warning still lets the engine fail with a confusing message. **Refuse below a recorded minimum: the earliest AutoByteus release (`v*` tag, beta or stable) from which the three SDK packages' `src` (contracts, frontend SDK, backend SDK) are unchanged at the SDK release commit, written into the devkit by the release step and checked by the publishing workflow on the release tag; between releases the committed value is the last one written (initially `1.5.15-beta.7`, a development value the first release replaces), and branch runs do not check it (SR-005, AR-006).** The devkit's `src` is not compared: its own changes (CLI, runner, locator) do not change what the engine must understand, it writes the package format only through the contracts' types and versions (so a format change is a contracts change), and the release commit writes the minimum into it (SR-004, ARCH-REV-001 AR-002). AutoByteus updates itself, so the cost to a developer is one update. | Solution Designer | Decided |

## Traceability

| Requirement ID | Use-Case IDs | Behavior IDs | Acceptance-Criteria IDs | Scenario IDs | Supplemental / Product Design Evidence |
| --- | --- | --- | --- | --- | --- |
| REQ-001 | UC-001 | BEH-001, BEH-002 | AC-001, AC-011 | SCN-001 | — |
| REQ-002 | UC-003, UC-004 | BEH-003..BEH-005, BEH-007 | AC-003, AC-005 | SCN-003, SCN-004 | Probe |
| REQ-003 | UC-003, UC-004, UC-006 | BEH-004, BEH-005, BEH-007, BEH-008, BEH-011 | AC-003, AC-004 | SCN-003, SCN-004 | — |
| REQ-004 | UC-002 | BEH-003 | AC-002 | SCN-002 | — |
| REQ-005 | UC-003 | BEH-004 | AC-003 | SCN-003 | — |
| REQ-006 | UC-004, UC-005 | BEH-005..BEH-007 | AC-005, AC-006 | SCN-004, SCN-005 | — |
| REQ-007 | UC-003, UC-004 | BEH-011 | AC-007 | SCN-003 | — |
| REQ-008 | UC-007 | BEH-009, BEH-010 | AC-001, AC-011 | SCN-007 | — |
| REQ-009 | UC-007 | BEH-009 | AC-009 | SCN-007 | — |
| REQ-010 | UC-001..UC-005 | BEH-002, BEH-009 | AC-010 | SCN-001..SCN-005 | — |
| REQ-011 | UC-006 | BEH-008, BEH-010 | AC-008 | SCN-006 | — |
| REQ-012 | UC-007 | BEH-009 | AC-009, AC-011 | SCN-007 | — |
| REQ-013 | UC-003, UC-004 | BEH-004, BEH-005, BEH-007, BEH-011 | AC-003, AC-005, AC-007 | SCN-003, SCN-004 | Design spec R2 |

## Architecture Phase Input

- Approved scenario IDs: SCN-001..SCN-007.
- Constraints: Apache/AGPL boundary; no contract change; in-repo apps unchanged; credential never with an agent; `v*` releases untouched.
- Deferred to design: the devkit ↔ engine invocation contract (runner in the devkit importing the install's `dist/index.js`, or a dedicated server entry); child-process lifecycle; compatibility detection for older installs; locating rules per OS; the publishing workflow and its dry run; `workspace:` range rewriting at publish; template version pins.
- Technical facts to verify: Windows install path and executable name; whether `process.resourcesPath` is set in run-as-node on macOS/Windows; how the installation's AutoByteus version can be read; npm stage publish for a first publish.
- Known risks: RSK-001 (scope unclaimed), RSK-002 (autobyteus-39 overlap), RSK-003 (old installs).

## Readiness Check

### Content Ready For Approval

- Relevant current behavior is evidence-backed: `Yes`
- Desired and preserved behavior are explicit: `Yes`
- Scope and non-goals are clear: `Yes`
- Requirements and acceptance criteria are testable and traceable: `Yes`
- Applicable scenarios are covered with validity and evidence: `Yes`
- Product design and supplemental evidence is integrated consistently: `N/A`
- Applicable UI/UX approval and final visual-reference basis are recorded: `N/A`
- Material assumptions and decisions are visible, each decision with reasoning and recommendation: `Yes`
- Content ready for approval: `Yes`
- Remaining content blocker: None

### Approved Basis Ready For Design

- Approval recorded: `Yes` (SR-003)
- Exact requirements and supplement approval basis recorded: `Yes`
- Approved requirements package ready for architecture design: `Yes`
- Remaining blocker: None (owner actions are needed before publishing, not before design)
