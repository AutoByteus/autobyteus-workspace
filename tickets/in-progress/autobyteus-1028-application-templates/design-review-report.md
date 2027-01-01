# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (SR-007; the user approved SR-005 on 2027-01-01, the Solution Designer added UC-018, AC-023 and DEC-013 within that direction, the user informed)
- Upstream Investigation Notes: `investigation-notes.md`
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md` at SR-007, commit `4f3cc8815a`
- Supplemental Task Artifacts Reviewed: `evidence/design-prototype/` (structure only), `follow-ups.md`, `handoff.md`
- Relevant Solution Revision IDs: SR-007
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-002`
- Current Review Round: 2
- Trigger: SR-007, which answers AR-001 to AR-008
- Prior Review Round Reviewed: 1 (`ARCH-REV-001`, Fail)
- Latest Authoritative Round: 2
- Current-State Evidence Basis: base `e2b11d6e4c`; the commits `origin/personal` has gained since touch none of this design's files. Round 1's evidence stays valid for the unchanged parts. New in this round: the design's server part (the reload's recovery and `packageProblem` as described) built in a scratch clone outside the repository and run against a real in-process node through each row of the answer table. Nothing in the worktree was changed except this report and its record; the user's own AutoByteus was not touched.

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Classification rationale reviewed: yes
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none. A new request on the node's local control socket and a contract between separately released programs are `High` on their own. User approval of the design: `Not required`.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: yes
- Relevant existing behavior and evidence confirmed: yes, apart from the statement in AR-001
- Scope guardrail confirmed: yes
- Approved change, preserved behavior, and outside scope understood: yes. UC-009 (except **Reload**, DEC-013), UC-011 and UC-016 are preserved.
- Every prospective blocking `Design Impact` finding is traceable: `Yes`
- Remaining material ambiguity: none that needs the user
- Use cases missing from the design: none
- Statements about existing code, opened at their lines: one is false. After a reload, the availability record does not hold the reason for an application that has just become invalid (AR-001). The others hold.

| UC ID | UC Status | Design Alignment | Trigger And Current-State Evidence | Target Path / Spine Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001, UC-002 | New | Pass | Pass | Pass | Confirmed | None |
| UC-004 | Changed | Pass | Pass | Pass | Confirmed | None |
| UC-005 | Changed | Pass | Pass | Pass | Confirmed | None |
| UC-006 | Changed | Pass | Pass | Pass | Confirmed | None |
| UC-007 | Changed | Pass | Pass | Pass | Confirmed | None |
| UC-008 | New | Pass | Pass | Pass | Confirmed | None |
| UC-014 | New | Pass | Pass | Fail | Needs Correction | AR-001 |
| UC-015 | Changed | Pass | Pass | Fail | Needs Correction | AR-001 |
| UC-017 | Changed | Pass | Pass | Pass | Confirmed | None |
| UC-018 | Changed | Pass | Pass | Fail | Needs Correction | AR-001 |
| UC-009 | Passing through | Pass | Pass | Pass | Confirmed | None |
| UC-010 | New | Pass | Pass | Pass | Confirmed | None |
| UC-011 | Passing through | Pass | Pass | Pass | Confirmed | None |
| UC-012 | Changed | Pass | Pass | Pass | Confirmed | None |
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
| Local install request and answer | Pass | Pass | Pass: a table of every result | The shape serves every result; where one value is read is AR-001 | Pass | Pass |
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
| npm or pnpm | Pass | Pass | Pass | Pass | |
| Read the list again | Pass | Pass | N/A | Pass | |

## Ownership Overlap Verdict

| Item | Owners (`path:line`) | Design's Verdict | Holds? | Problem |
| --- | --- | --- | --- | --- |
| Finding and starting a project tool | `project-type-check.ts:18`, `-watch.ts:31` | One owner | Pass | — |
| Template list | `application-templates.ts`, scripts, module-cycles | Separate owners | Pass | — |
| Sample application's files | Two templates | Separate copies by decision | Pass — deviation recorded, reason holds | `design-spec.md`, Deliberate deviations; a byte comparison stops drift |
| First install into AutoByteus | `create`, `install` | One owner | Pass | — |
| The socket's path | Contract constant; `local-control-socket.ts:50`; `computers/computer-pairing.ts:11` | One owner | Pass | One copy that stays is not named (AR-006, `Low`) |
| May this folder take a new project | `template-materializer.ts:53`; planned `commands/create.ts` | One owner | Pass | — |
| Is the application side ready | Lifecycle; startup gate; the request | One owner | Pass | — |
| Can the package's application be used | Availability record; the catalog's diagnostics | One owner, the availability record | Fail | The record holds another reason for an invalid application: counted once, in AR-001 |

## Dependency Graph Verdict

Module graph: `scripts/module-cycles/check.mjs --base e2b11d6e4c`, type-only imports included, with the planned edges as stubs (carried from `ARCH-REV-001`, base unchanged). Base: 248 reciprocal folder pairs at depth 3 (server 122, `autobyteus-web` 79, `autobyteus-ts` 46, frontend SDK 1, devkit 0). With the planned edges: **no new pair**, devkit still 0. The edge that fell inside the server's cyclic group is gone from the plan: `local-application-install.ts` declares the one-method interface it asks, and the composition passes the lifecycle. The pairs already there belong to the project's own gate and are not repeated as a follow-up.

The planned graph is explicit: `Pass`. The edges AR-007 named are in the table, each with its spine step.

| Common Dependency Break | Added Or Extended? | Evidence | Ownership Cause And Move | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules | No new pair | Check above | — | Pass |
| An edge pointing back against a spine | No | — | — | Pass |
| A shared module depending on a feature | No | The contract file imports nothing | — | Pass |
| A boundary bypass | No | Forbidden rows cover the likely ones | — | Pass |
| A hidden dependency | No | `startNodeAccess` gets the install as an input; nothing between the old and the new place of the call uses node access (`build-studio-server.ts:347-449`) | — | Pass |
| An unused or missing edge | No | Table compared with the file mapping | — | Pass |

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
| `packageProblem`, `readiness`, `packageManagerCommand` | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `Pass`. `LocalApplicationInstall` translates and words; the create package is an entry npm requires.

## Subsystem / Capability-Area Allocation Verdict

| Area | Allocation | Decision | Right Owners | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Devkit `create/`, `project-tools/`, `local-autobyteus/` | Pass | Pass | Pass | Pass | |
| Server `node-access/`, `application-packages/` | Pass | Pass | Pass | Pass | |
| Web Applications page and its store | Pass | Pass | Pass | Pass | |
| `autobyteus-create-app/` | Pass | Pass | Pass | Pass | Laid out as the other SDK packages |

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

Derived consumers listed: `Pass`.
Each domain word keeps one meaning: `Pass`.

## File Responsibility Mapping Verdict

| File | Singular | Matches Owner | Re-Tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| All rows of the target mapping | Pass | Pass | Pass | Pass | No touched source file passes 500 lines through this change |

## Subsystem / Folder / File Placement Verdict

| Path | Placement Clear | Matches Boundary | Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Devkit, server, web paths | Pass | Pass | Low | Pass | |
| `autobyteus-create-app/src/index.ts` | Pass | Pass | Low | Pass | Module-cycles passes with a source file in `src/` (run in round 1) |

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

`Fail`, for one walk: UC-018 (and UC-014, UC-015 through it), a second install of a package AutoByteus finds invalid, ends with a wrong reason (AR-001).

The answer table, run with the design's server part in a scratch clone:

| Sequence (one application) | Answer as designed | Right? |
| --- | --- | --- |
| First install, good | `installed`, no problem | Yes |
| First install, trailing comma in `agent-config.json` | `REFUSED`, "Invalid JSON in application-owned agent config …", nothing installed | Yes |
| First install, tool name that does not exist | `installed`, "Application setup is required: … tool 'read_breif' is not registered" | Yes |
| Good, then a trailing comma | `reloaded`, problem "Application is no longer present in the current catalog." | **No** |
| Blocked by a tool name, then a trailing comma | `reloaded`, problem "… tool 'read_brif' is not registered" (the earlier mistake, already gone) | **No** |
| Trailing comma, installed once more unchanged | `reloaded`, "Invalid JSON …" | Yes |
| Wrong tool name, then another wrong one | `reloaded`, the new name | Yes |
| Each mistake, then corrected | `reloaded`, no problem, application usable | Yes |

All other walks reach their outcome: the start (`STARTING`), a failed read on focus, the repository's checks over the fifth package, the package install on Windows, and those of round 1.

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
- Review consequence: AR-001 (AR-002 is resolved)

### MP-002 — An install request arrives before the application side has started

- Established in round 1 (`Reachable`, rare). The design now answers `STARTING` from the lifecycle's own state; nothing waits. No open finding rests on it.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Fail`

## Findings

Both findings: type `Design Impact`; scope status `Within Approved Scope`; the required update changes no approved behavior (`No`); recommended recipient `/solution_designer`. AR-002 to AR-005, AR-007 and AR-008 are resolved; see the revision record.

### AR-001 — A second install of an invalid build gives the wrong reason

Open since round 1, narrowed. The false success is resolved: the command now says that AutoByteus cannot use the build, and exits 1.

- Severity and category: `High`; 11 Design Walk
- Protects: AC-018 ("one plain message with the reason", for "an `agent-config.json` with a trailing comma" at a later install), AC-023 ("still wrong: the new reason"), REQ-011, UC-018
- Problem: `packageProblem` reads the reason from the application's availability record, "invalid ones included". For an application that has just become invalid, that record does not hold the reason. The developer with a trailing comma reads: `AutoByteus has the new build of "My App" but cannot use it: Application is no longer present in the current catalog.` If the application was blocked before, he reads the earlier mistake, which he has already corrected.
- Evidence:
  - `application-reentry-service.ts:101-114`: a participant that is not in the new catalog is quarantined with its earlier reason, or with "Application is no longer present in the current catalog." This runs after the reconciliation, which had written the right message (`application-availability-service.ts:73-80`), and replaces it.
  - The run above. In each of these cases the catalog's own diagnostic for the application held the right text: "Invalid JSON in application-owned agent config '…/agent-config.json': Expected double-quoted property name in JSON at position 160 (line 8 column 1)".
  - The statement "the application's availability record then holds state and reason" (`investigation-notes.md`, Source Log; `design-spec.md`, Data Contract Validation and overlap check) is therefore true for a blocked application and false for one that has just become invalid.
- Premise: MP-001
- Required update: decide where the reason of an invalid application comes from, and correct the three statements. Either `packageProblem` takes it from the catalog's diagnostic of this package and uses the availability record only for applications the catalog lists, or the recovery stops replacing the diagnostic's message. The first touches only the new method; the second also changes what other readers of the record see. Add the two sequences marked "No" to the tests with a real node.
- Proportionate because: the transition service already holds the catalog service; it is one more read in the new method.

### AR-006 — One copy of the socket path that stays is not named

Resolved except for this line.

- Severity and category: `Low`; 5 Ownership Overlap And Reuse
- Protects: UC-016
- Problem: the design lists the copies that stay because they cannot import the constant, and leaves one out. Someone who changes the path by that list would miss the Windows launcher.
- Evidence: `scripts/public/docker/autobyteus-docker.d/powershell/Commands.ps1:111`, and its test `scripts/tests/windows/docker.ps1:110`.
- Required update: add both to the list.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | |
| 2 | Data Contract And Persisted Data | 10 | |
| 3 | Data-Flow Spines | 10 | |
| 4 | Boundary Encapsulation | 10 | |
| 5 | Ownership Overlap And Reuse | 9.5 | AR-006 (`Low`) |
| 6 | Dependency Graph | 10 | |
| 7 | Interface Boundaries | 10 | |
| 8 | Shared Structures | 10 | |
| 9 | Owner-To-File Mapping | 10 | |
| 10 | Removal And Legacy | 10 | |
| 11 | Design Walk | 7 | AR-001 (`High`) |

Categories 3, 4, 8, 9 and 10: carried from `ARCH-REV-001`, with the changed rows checked again.

- Pass bar: `9.5` in every applicable category. Not met in 11.
- Overall: `9.7/10` (average, for the summary only)

## Classification

`Design Impact`. No finding needs a new decision from the user.

## Recommended Recipient

`/solution_designer`

## Residual Risks

- R-1 stays: the request end to end and the small Brief Studio have not run together. AC-003 to AC-005, AC-017, AC-021 and AC-023 run them.
- The package install on Windows is covered by a test of the chosen command only, not by a run on Windows.
- Suggestion, not a finding: the real-node test of AC-023 should go through the application's data as well, as the criterion says; the run here looked at state and reason only.
- Open with the user and not reviewed: the terminal inside AutoByteus on Windows.

## Latest Authoritative Result

- Review Decision: `Fail` (`Design Impact`)
- Material-Premise Gate: `Pass`
- Score: overall `9.7/10`; 5 Ownership Overlap `9.5` (AR-006, `Low`); 11 Design Walk `7` (AR-001)
- Notes: six of the eight findings are resolved, AR-006 is down to one `Low`, and the recovery of a corrected application was confirmed by a run. What is left is one read: the reason of an application that has just become invalid.
