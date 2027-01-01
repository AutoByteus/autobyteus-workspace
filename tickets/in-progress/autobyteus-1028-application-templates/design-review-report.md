# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (SR-005, approved by the user 2027-01-01)
- Upstream Investigation Notes: `investigation-notes.md`
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md` at SR-006, commit `dbaaac3aa1`
- Supplemental Task Artifacts Reviewed: `evidence/design-prototype/` (structure only), `follow-ups.md`, `handoff.md`
- Relevant Solution Revision IDs: SR-005 (requirements), SR-006 (design)
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1
- Trigger: `Architecture Design Complete`, SR-006. The review of SR-004 was paused by the user and replaced; its evidence on the unchanged parts is used here.
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Current-State Evidence Basis: base `e2b11d6e4c`. Code read at the cited lines; three checks run in a scratch clone outside the repository (reload of a refused and of a repaired package; module-cycles with the planned package; module-cycles with the planned edges as stubs). Nothing in the worktree was changed except these documents and `follow-ups.md`; the user's own AutoByteus was not touched.

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Classification rationale reviewed: yes
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none. A new request on the node's local control socket and a contract between separately released programs are `High` on their own. User approval of the design: `Not required`.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: yes
- Relevant existing behavior and evidence confirmed: yes, apart from the statement in AR-003
- Scope guardrail confirmed: yes
- Approved change, preserved behavior, and outside scope understood: yes. UC-009, UC-011 and UC-016 are preserved.
- Every prospective blocking `Design Impact` finding is traceable: `Yes`
- Remaining material ambiguity: none that needs the user
- Use cases missing from the design: none as a whole. Two outcomes of UC-014 (AR-001, AR-002), one of UC-017 (AR-004) and one of UC-001/UC-002 on Windows (AR-008) are not carried through.
- Statements about existing code, opened at their lines: one is false. `lifecycle.awaitReady()` does not wait during the start (AR-003). The others hold.

| UC ID | UC Status | Design Alignment | Trigger And Current-State Evidence | Target Path / Spine Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001, UC-002 | New | Pass | Pass | Fail | Needs Correction | AR-008 |
| UC-004 | Changed | Pass | Pass | Pass | Confirmed | None |
| UC-005 | Changed | Pass | Pass | Pass | Confirmed | None |
| UC-006 | Changed | Pass | Pass | Pass | Confirmed | None |
| UC-007 | Changed | Pass | Pass | Pass | Confirmed | None |
| UC-008 | New | Pass | Pass | Pass | Confirmed | None |
| UC-014 | New | Pass | Pass | Fail | Needs Correction | AR-001, AR-002, AR-003 |
| UC-015 | Changed | Pass | Pass | Fail | Needs Correction | AR-001, AR-002 |
| UC-017 | Changed | Pass | Pass | Fail | Needs Correction | AR-004 |
| UC-009 | Passing through | Pass | Pass | Pass | Confirmed | None (FU-006) |
| UC-010 | New | Pass | Pass | Pass | Confirmed | None |
| UC-011 | Passing through | Pass | Pass | Pass | Confirmed | None |
| UC-012 | Changed | Pass | Pass | Fail | Needs Correction | AR-005 |
| UC-013 | Changed | Pass | Pass | N/A (documents) | Confirmed | None |
| UC-016 | Passing through | Pass | Pass | Pass | Confirmed | None |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose Clear? | Linked? | Complete? | Consistent? | Status Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/design-prototype/react`, `vue` | Pass | Pass | Pass | Pass (replaced sample is named) | Pass | None |
| `evidence/design-prototype/devkit-src.patch`, `vite-frontend-builder.ts` | Pass | Pass | Pass | Pass (superseded parts are named) | Pass | None |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment is present for the current task posture | Pass | `design-spec.md`, Task Design Health Assessment | None |
| Root-cause classification is explicit and evidence-backed | Pass | Two small causes, both seen in the code | None |
| Refactor decision is explicit | Pass | `project-tools/`, page build split, HTTP client removed | None |
| Refactor decision is supported | Pass | Three users of the tool start; second page builder | None |

## Data Contract Verdict

| Record / Message | Field Meaning, Writer, Reader | Identities, Lifecycle | Flows Walked, Examples | Checked Against Real Dependencies | Layers Above Follow It | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| Config field `frontend` | Pass | Pass | Pass | Pass (P-1 to P-6) | Pass | Pass |
| `create`, `install`, `dev` options; `npm_config_user_agent` | Pass | Pass | Pass | Pass (P-13) | Pass | Pass |
| Local install request and answer | Pass | Pass | The refused second install is not walked: counted once, in AR-001 | Pass | Pass | Pass |
| `package.json` naming `vue-tsc` | Pass | Pass | Pass | Pass (P-4) | Pass | Pass |

The contract's place in `application-sdk-contracts` is right: it is what two separately released programs share, and a change there raises the devkit's minimum AutoByteus version by itself. Its rights are right too: the account that can open the socket can already get an access code with every right (NA-5).

## Persisted-Data Transition Verdict

| Area | Approved Decision | Evidence Sufficient? | Proportionate? | Migration Safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Package records, package format | `Not Affected` | Pass | Pass | N/A | Pass | The same record as the page's own install |

## Spine Inventory Verdict

| Spine ID | Scope | Readable | Narrative | Facade Vs Owner | Naming | One Owner Per Node, In Order | Off-Spine Stays Off | Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-002 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-003 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-004 | Bounded local | Pass | Pass | N/A | Pass | Pass | Pass | Pass | Pass |
| DS-005 | Primary | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |
| DS-006 | Primary | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |
| DS-007 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-008 | Primary | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |

`create` running the project's own `install:app` keeps one way to install, which is the right shape.

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Point Clear | Internals Stay Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `buildFrontendAssets` | Pass | Pass | Pass | Pass | The union is read in one place |
| `project-tool.ts` | Pass | Pass | Pass | Pass | |
| `installInLocalAutoByteus` | Pass | Pass | Pass | Pass | |
| `ApplicationPackageCommandService` | Pass | Pass | Pass | Pass | The socket never reaches the registry or the transition |
| Create package | Pass | Pass | Pass | Pass | One exported function |

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked | Decision Sound | New Piece Justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| A way to the node without a credential | Pass | Pass | N/A | Pass | Extends the existing socket |
| Install or reload a folder | Pass | Pass | N/A | Pass | Extends the package service |
| Questions in the terminal | Pass | Pass | Pass | Pass | |
| npm or pnpm | Pass | Pass | Pass | Pass | See AR-008 for Windows |
| Read the list again | Pass | Pass | N/A | Pass | |

## Ownership Overlap Verdict

| Item | Owners (`path:line`) | Design's Verdict | Holds? | Problem |
| --- | --- | --- | --- | --- |
| Finding and starting a project tool | `project-type-check.ts:18`, `-watch.ts:31` | One owner | Pass | — |
| Template list | `application-templates.ts`, scripts, module-cycles | Separate owners | Pass | — |
| Sample application's files | Two templates | Separate copies by decision | Pass — deviation recorded, reason holds | `design-spec.md`, Deliberate deviations; a byte comparison stops drift |
| First install into AutoByteus | `create`, `install` | One owner | Pass | — |
| The socket's path | Contract constant; `local-control-socket.ts:50`; **`computers/computer-pairing.ts:11`** | One owner | Fail | AR-006 |
| May this folder be used for a new project | `template-materializer.ts` (`assertTargetDirectoryReady`); planned `commands/create.ts` | Not in the check | Fail | AR-006 |

## Dependency Graph Verdict

Module graph: `scripts/module-cycles/check.mjs --base e2b11d6e4c`, type-only imports included, in a scratch clone with the planned edges as stubs. Base: 248 reciprocal folder pairs at depth 3 (server 122, `autobyteus-web` 79, `autobyteus-ts` 46, frontend SDK 1, devkit 0). With the planned edges: **no new pair**, devkit still 0 (12 to 15 modules). One planned edge, `application-packages/services -> application-platform/runtime`, falls inside an existing cyclic group of the server. The pairs already there belong to the project's own gate and are not repeated as a follow-up.

The planned graph is explicit: `Fail` (AR-007).

| Common Dependency Break | Added Or Extended? | Evidence | Ownership Cause And Move | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules | No new pair | Check above | — | Pass |
| An edge pointing back against a spine | No | — | — | Pass |
| A shared module depending on a feature | No | The contract file imports nothing | — | Pass |
| A boundary bypass | No | Forbidden rows cover the likely ones | — | Pass |
| A hidden dependency | No | `startNodeAccess` gets the install as an input; nothing between the old and the new place of the call uses node access (`build-studio-server.ts:347-449`) | — | Pass |
| An unused or missing edge | Yes | Edges missing from the table | AR-007 | Fail |

Claims about imports: `Pass`.

## Interface Boundary Verdict

| Interface | Subject | Singular | Identity | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| Project tool functions | Pass | Pass | Pass | Low | Pass |
| `installInLocalAutoByteus` | Pass | Pass | Pass | Low | Pass |
| `LocalApplicationInstall.install` | Pass | Pass | Pass | Low | Pass |
| `installOrReloadFolder` | Pass | Pass | Pass | Low | Pass |
| Create functions, `runCreateCommand` | Pass | Pass | Pass | Low | Pass |
| `readInstalled` | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `Pass`. `LocalApplicationInstall` translates and words; the create package is an entry npm requires.

## Subsystem / Capability-Area Allocation Verdict

| Area | Allocation | Decision | Right Owners | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Devkit `create/`, `project-tools/`, `local-autobyteus/` | Pass | Pass | Pass | Pass | |
| Server `node-access/`, `application-packages/` | Pass | Pass | Pass | Pass | |
| Web Applications page and its store | Pass | Pass | Pass | Pass | |
| `autobyteus-create-app/` | Pass | Pass | Pass | Pass | Its layout: AR-005 |

## Reusable Owned Structures Verdict

| Repeated Structure | Evaluated | File Sound | Ownership Clear | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Tool start | Pass | Pass | Pass | Pass | |
| Install request and answer | Pass | Pass | Pass | Pass | |
| The two sample applications | Pass | N/A | Pass | Pass — deviation recorded, reason holds | |

## Shared Structure Tightness Verdict

| Structure | One Meaning | Redundancy Removed | Overlap Controlled | Core Vs Variant | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `frontend` union | Pass | Pass | Pass | Pass | Pass | Entry fields exist only where they mean something |
| `ResolvedApplicationProjectPaths` | Pass | Pass | Pass | N/A | Pass | Both entry paths have one reader, `frontend-builder.ts` |

Derived consumers listed: `Pass` for the config and the templates; the socket path's reader is in AR-006.
Each domain word keeps one meaning: `Pass`.

## File Responsibility Mapping Verdict

| File | Singular | Matches Owner | Re-Tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| All rows of the target mapping | Pass | Pass | Pass | Pass | No touched source file passes 500 lines through this change |

## Subsystem / Folder / File Placement Verdict

| Path | Placement Clear | Matches Boundary | Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Devkit, server, web paths | Pass | Pass | Low | Pass | |
| `autobyteus-create-app/bin/create-app.js` | Pass | Pass | Low | Pass | The layout collides with two repository checks: AR-005 |

## Removal / Decommission Completeness Verdict

| Item | Named | Replacement | Scope Explicit | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `templates/basic`, `TEMPLATE_ROOT` | Pass | Pass | Pass | Pass | `dist/templates` is never written, confirmed |
| HTTP client, `--studio-url` | Pass | Pass | Pass | Pass | No `applications/*` script passes `--studio-url` |
| `resolveProjectTypeScript`, page entry paths | Pass | Pass | Pass | Pass | |

## Legacy / Backward-Compatibility Verdict

| Area | Retention Exists? | Clean Cut | Verdict | Notes |
| --- | --- | --- | --- | --- |
| `create`, Studio mode, page builder | No | Pass | Pass | The esbuild builder is a supported builder, not a fallback |

## Change / Refactor Safety Verdict

| Area | Realistic | Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| The eight steps | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed | Present | Bad Shape | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Terminal journey, request, config, Vite call | Yes | Pass | Pass | Pass | |

## Design Walk Verdict

`Fail`. Walks that did not reach their outcome:

- UC-014, a second install of a package AutoByteus refuses: AR-001.
- UC-014 and UC-015, a second install that repairs the application: AR-002.
- UC-014, an install while AutoByteus starts: AR-003.
- UC-017, a failed read: AR-004.
- UC-012, the repository's checks over the fifth package: AR-005.
- UC-001 and UC-002 on Windows: AR-008.

All other walks reach their outcome, among them: Ctrl-C at a question, a non-empty folder, a failed package install, AutoByteus not running, an older AutoByteus (an over-long request still gets `UNKNOWN_REQUEST`), a slow install past 5 s, closing during an install, an access code and a VPN start.

## Material Premise Validation (Only When Needed)

### MP-001 — The new build holds something AutoByteus refuses and the devkit did not see

- Related approved requirement: AC-018 ("a package it refuses"), AC-017, AC-020
- Relevant use case(s): UC-014, UC-015
- Initiating basis kind: `User`
- Independent trigger: a developer edits the agent and installs again. REQ-008 tells new developers to change the agent's runtime and model and to try changing the agent's instructions and a tool first.
- Support evidence: these are edits of `src/agents/brief-writer/agent.md`, `agent-config.json` and the tools. The devkit copies `agents/` and never reads it (`application-root-validator.ts`); AutoByteus parses it (`file-application-bundle-provider.ts`, `validateApplicationOwnedRecord`).
- Forward path: edit → `npm run install:app` → type check, pack and validation pass → request → `installOrReloadFolder` → reload.
- Who does the whole sequence, and why: the developer the README addresses, with one slip (a trailing comma, a misspelled tool name), who then corrects it and installs again because he sees it does not work. No coincidence needed.
- Lifecycle preconditions and consequence: the folder is installed already. Measured below (AR-001, AR-002).
- Reachability: `Reachable`
- Review consequence: AR-001, AR-002

### MP-002 — An install request arrives before the application side has started

- Related approved requirement: REQ-011, AC-018
- Relevant use case(s): UC-014
- Initiating basis kind: `User`
- Independent trigger: the command told the developer "AutoByteus is not running on this computer. Start it, then run this again", and he does.
- Forward path: desktop app starts its server → the socket opens inside `buildStudioServer` → `lifecycle.prepareBeforeListen` → hosts and `app.listen` → `recoverAfterListen` (`server-runtime.ts:216-270`). A request between the socket's opening and `recoverAfterListen` meets the state in question.
- Lifecycle preconditions and consequence: one coincidence, the request falling into that time. It was about 0.15 s with an empty data folder on this computer; with real data it is longer, not measured.
- Reachability: `Reachable`, rare
- Review consequence: the finding stands mainly because the design decided to cover this case, tests it, and names a method that does not do it (AR-003).

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Fail`

## Findings

All findings: type `Design Impact`; scope status `Within Approved Scope`; the required update changes no approved behavior (`No`); recommended recipient `/solution_designer`.

### AR-001 — A second install that AutoByteus refuses is reported as "Reloaded"

- Severity and category: `High`; 11 Design Walk
- Protects: AC-018 ("a package it refuses … exit 1, one plain message"), REQ-011, UC-014, UC-015
- Problem: for a folder already installed, `installOrReloadFolder` uses the package reload. The reload does not validate first and does not fail on an invalid package: it commits what it found and resolves. The application disappears from the usable ones, and the command prints `Reloaded "My App" in AutoByteus. Open it again to see the new build.` with exit 0. The first install does not have this problem, because the import validates before it starts.
- Evidence:
  - `application-package-command-service.ts:74-94` (reload, no validation) against `:287-313` (import calls `validatePackageRoot`); `application-bundle-service.ts:204-221` (an invalid package becomes a diagnostic, not an error).
  - Run in a scratch clone at the base commit, with a real in-process node and the repository's probe package. After a trailing comma in `agents/…/agent-config.json`, the reload resolves; the catalog then has 0 usable applications and 1 `INVALID`.
  - The repository's own test relies on it: `application-reinstall.integration.test.ts` (damaged `application.json`, reload resolves, application `INVALID`).
  - A misspelled tool name also resolves; the application is then blocked with "Application setup is required: … tool 'read_breif' is not registered".
  - When a reload does fail, the service throws "Application package '<id>' transition and rollback failed." and hides the cause in `AggregateError.errors` (`application-catalog-transition-service.ts`), so passing its message on is not a plain reason either.
- Premise: MP-001
- Required update: decide what the answer says for each result of an import and of a reload: usable; refused by AutoByteus with its reason; installed but blocked until something is fixed. `installOrReloadFolder` drives it: it runs the import or the reload, then reads what became of this package's application and returns that outcome with the reason; `LocalApplicationInstall` words it, and the command exits 1 when the application cannot be used. If the contract's two answers do not hold this, extend them. Add the cases to the walk and the tests.
  - Validating before the reload is not enough by itself: the devkit has already swapped the folder, so the catalog would keep the old entry over the new files, and after the next start of AutoByteus the application would be refused.
- Proportionate because: one result read and returned by the service that already owns the operation.

### AR-002 — After the developer repairs the application, installing again leaves it blocked

- Severity and category: `High`; 11 Design Walk
- Protects: AC-020 ("the fix is installed"), AC-017, REQ-011, REQ-012, UC-014, UC-015
- Problem: a package reload does not bring back an application that was not active before it. Once a build with a definition error was installed, correcting it and running `install:app` again, or saving it under `dev:studio`, answers "Reloaded" while the application stays blocked with the old reason.
- Evidence:
  - `application-reentry-service.ts:145-158` keeps a previously inactive application quarantined unless `recoverPreviouslyInactive` is set; only the single-application repair sets it (`application-catalog-transition-service.ts:101`), not the package transition.
  - Same run as AR-001: misspelled tool name, reload, blocked; corrected, reload, still blocked with the message about `read_breif`; a further reload, the same.
  - The server's own end-to-end test (RE-03b) uses the repair route for this, and I found nothing in `autobyteus-web` that calls that route.
  - An `INVALID` package (the trailing comma) does come back after the fix.
- Premise: MP-001
- Required update: decide that, and how, the reload this request runs returns a repaired application to service. The package service drives the transition and the option exists already, so it may be one value passed along; state which callers get it. The Applications page's own **Reload** has the same behavior today. UC-009 preserves it, so either leave it and keep FU-006, or change it knowingly and say so. Add the case to the walk and the tests: broken definition, installed, corrected, installed again, usable.
- Proportionate because: it uses the recovery that exists; no new mechanism.

### AR-003 — `lifecycle.awaitReady()` does not wait while AutoByteus starts

- Severity and category: `Medium`; 11 Design Walk
- Protects: REQ-011, AC-018, UC-014; also the design's own test "install before the start is complete"
- Problem: the design says the install "first waits for `lifecycle.awaitReady()`" and that an early request "waits until the application side is ready". In the states before the recovery begins that method throws: "Application platform lifecycle is not recovering (state '…')." The developer gets a technical refusal at the moment the design meant to cover.
- Evidence: `application-platform-lifecycle.ts:148-165`. The method the design's evidence row cites, `application-orchestration-startup-gate.ts:53`, is another one with the same name. That one does wait, but it never settles when the lifecycle is `held` or its preparation fails.
- Premise: MP-002
- Required update: name one wait that holds in every state before ready and ends with a reason when the lifecycle is held, failed or stopping, and name its owner (the lifecycle is the natural one, since it knows all its states). Or choose the simpler answer: the request replies that AutoByteus is still starting, and the command says "try again in a moment". Correct the evidence row.
- Proportionate because: it is the decision the design already meant to take.

### AR-004 — A failed read on focus hides the applications that were listed

- Severity and category: `Medium`; 11 Design Walk
- Protects: AC-022 ("A failed read: shown as today, the applications already listed stay"), REQ-014, UC-017
- Problem: `readInstalled` calls `fetchApplications(true)`. When it fails, that sets the store's `error`, and the page then shows the error box *instead of* the whole list. Until now only opening the page or pressing Refresh could cause this; now each return to the window can. "As today" and "stay" contradict each other, and the design does not decide.
- Evidence: `autobyteus-web/pages/applications/index.vue` (`v-else-if="error"` comes before the list's `v-else`); `stores/applicationStore.ts:182-231` (`error` set in the `catch`; the records stay in the store).
- Who and why: a person comes back to the window after the computer slept, or while a node on another computer cannot be reached for a moment. One coincidence, and the criterion names the case.
- Required update: decide how the page shows a failed read when it already has applications (for example the message above the list, or nothing for a read nobody asked for), name the file that changes, and include it in the component test.
- Proportionate because: one condition on one page.

### AR-005 — The fifth package, as laid out, stops two repository checks

- Severity and category: `Medium`; 11 Design Walk (change inventory)
- Protects: REQ-009, UC-012, AC-001, AC-013
- Problem: the create package is "plain JavaScript, no build" in `bin/`. Two checks assume every such package has `src/` or `dist/`, and the inventory describes their changes only for the templates.
- Evidence:
  - `scripts/module-cycles/source-index.mjs` gives every `autobyteus-*` package the scope `<package>/src` and refuses a scope without source files. Run with the planned package: "cannot compare (exit 2): … the scope autobyteus-create-app/src … has no source files". With the file in `src/` instead, the check passes.
  - `scripts/application-sdk/verify-packed-packages.mjs`, for every entry of `SDK_PACKAGES`: refuses to pack without `dist/index.js`; requires `package/dist/index.js` in the tarball; reports any file outside `dist/`; reads `dist/`; expects every package of the set inside the created project; and overrides only the contracts package, while the create package needs the packed devkit at its exact, unpublished version.
  - The workflow and its test, `check_licensing.py` and `SDK_PACKAGES` are in the inventory already.
- Required update: decide the package's layout so that it fits these rules, or say which rule changes and how: where its file lies, what its tarball must hold, that it is not part of a created project, and that the devkit is overridden too. Put this in the two scripts' rows.
- Proportionate because: one layout decision and two inventory rows.

### AR-006 — Two facts keep a second owner the overlap check did not see

- Severity and category: `Medium`; 5 Ownership Overlap And Reuse
- Protects: REQ-011 and UC-016 (the socket), REQ-013 and UC-001 (the folder)
- Problem and evidence:
  - *The socket's path.* The check says "one owner, `application-sdk-contracts`". `autobyteus-server-ts/src/computers/computer-pairing.ts:11` holds its own copy, `` `${DATA_IN_COMPUTER}/node-access/local-control.sock` ``, in the same program. It is also missing from the derived consumers. A later change of the constant would break the pairing of new computers, with nothing to point at it. (The Docker launcher scripts keep copies too; they are not TypeScript and cannot import it.)
  - *May this folder take a new project.* `commands/create.ts` is to decide the "folder check", and the materializer keeps its own, private rule (`assertTargetDirectoryReady`, with `force`). The materializer needs it, being exported API; the command needs it before the questions. The design names no shared function, so the rule would be written twice.
- Required update: `computer-pairing.ts` uses the constant (add the file to the inventory), and the launcher scripts are named as copies that stay. The materializer exports its folder rule and the command calls it. Add both items to the overlap check.
- Proportionate because: one import and one export.

### AR-007 — The dependency table leaves out edges the change needs

- Severity and category: `Medium`; 6 Dependency Graph
- Protects: REQ-011 and UC-014, REQ-013 and UC-001, REQ-005 and UC-006
- Problem: the table is the plan that the code review and the checker compare with. It lacks these edges, so correct code would differ from the plan. One of them is a new edge inside the server's existing cyclic group and needs a decision, not only a row.
- Evidence (from the file mapping and the prose):
  - `application-packages/services/local-application-install.ts` → the lifecycle in `application-platform/runtime`. This is the edge inside the cyclic group; module-cycles lists it for a recorded disposition.
  - `compositions/build-studio-server.ts` → `local-application-install.ts`.
  - `commands/install.ts` → `development/application-development-project-state.ts` or whatever else gives it the output folder and the application's name.
  - `commands/create.ts` → `validation/local-application-id.ts`, for the id from the folder name.
  - `package/esbuild-frontend-builder.ts` → `paths/application-project-paths.ts` (`resolveOptionalChildPath`).
  - `src/index.ts` → `commands/create.ts`, the new export.
- Ownership cause of the edge inside the group: what the install needs is an answer to one question, "is the application side ready?". When the asking file declares that one-method interface and the composition root passes the lifecycle in, the edge does not exist (Principle 11, a check the asking owner needs). This goes together with AR-003.
- Required update: add the rows, with the spine step of each, and decide the first one.
- Proportionate because: table rows and one small decision.

### AR-008 — On Windows the packages would not install

- Severity and category: `Medium`; 11 Design Walk
- Protects: REQ-013 ("installs the packages with the package manager that started it … On Windows it does not ask to install into AutoByteus"), UC-001, UC-002
- Problem: REQ-013 gives `create` a Windows journey that ends after the package install. There `npm` and `pnpm` are `.cmd` files, which Node does not start without a shell: `spawn('npm', …)` fails. `project-package-install.ts` "decides npm or pnpm, runs its install" and says nothing about it. No acceptance run is on Windows, so nobody would notice.
- Evidence: the repository's own script handles exactly this (`verify-packed-packages.mjs`: `shell: process.platform === 'win32'`); the devkit has no such start today. Not run on Windows here.
- Required update: say in the Ownership Map how the package manager is started on Windows, and how a test covers that choice without Windows (for example the command and options it would use, for a given platform).
- Proportionate because: one rule in one new file.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | |
| 2 | Data Contract And Persisted Data | 10 | |
| 3 | Data-Flow Spines | 10 | |
| 4 | Boundary Encapsulation | 10 | |
| 5 | Ownership Overlap And Reuse | 8 | AR-006 |
| 6 | Dependency Graph | 8 | AR-007 |
| 7 | Interface Boundaries | 10 | |
| 8 | Shared Structures | 10 | |
| 9 | Owner-To-File Mapping | 10 | |
| 10 | Removal And Legacy | 10 | |
| 11 | Design Walk | 7 | AR-001, AR-002, AR-003, AR-004, AR-005, AR-008 |

- Pass bar: `9.5` in every applicable category. Not met in 5, 6 and 11.
- Overall: `9.4/10` (average, for the summary only)

## Classification

`Design Impact`. No finding needs a new decision from the user.

## Recommended Recipient

`/solution_designer`

## Residual Risks

- R-1 stays: the request end to end and the small Brief Studio have not run together. AC-003 to AC-005, AC-017 and AC-021 run them.
- Suggestion, not a finding: the text for a failed package install names `npm install`; with pnpm it should name `pnpm install`, as the other texts do.
- Suggestion, not a finding: `create` now asks for a name and writes it into `application.json` by text replacement. A name with a double quote would give a broken file. Nobody is likely to type one; if it costs nothing, write the name as JSON there.
- Suggestion, not a finding: the real runs need a short isolated data folder path, because a socket path may have at most 103 bytes.
- Follow-up added: FU-006 (the page's **Reload** leaves a repaired application blocked).

## Latest Authoritative Result

- Review Decision: `Fail` (`Design Impact`)
- Material-Premise Gate: `Pass`
- Score: overall `9.4/10`; 5 Ownership Overlap `8` (AR-006); 6 Dependency Graph `8` (AR-007); 11 Design Walk `7` (AR-001 to AR-005, AR-008)
- Notes: the direction is sound. The local install request and its rights, the contract's place, the later `startNodeAccess`, the two template copies, the config union, one module-cycles rule for templates, `create` running the project's own `install:app`, and the focus read all hold. What is missing are outcomes of the second install and a few decisions.
