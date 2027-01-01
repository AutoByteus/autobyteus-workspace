# API/E2E Coverage Investigation · autobyteus-162 `application-folder-reinstall`

## Investigation Meta

- Requirements Doc: [requirements-doc.md](requirements-doc.md) (Approved, SR-001)
- Investigation Notes: [investigation-notes.md](investigation-notes.md) (E1–E13)
- Solution Revision Record: [solution-revision-record.md](solution-revision-record.md)
- Design Spec: [design-spec.md](design-spec.md) (SR-003)
- Supplemental Task Artifacts: `evidence/SD-01` to `SD-05`, `AR-01`, [follow-ups.md](follow-ups.md)
- Design Review Report: [design-review-report.md](design-review-report.md) (ARCH-REV-002 Pass)
- Implementation Handoff: [implementation-handoff.md](implementation-handoff.md); [implementation-revision-record.md](implementation-revision-record.md) (IR-002)
- Code Review Report: [code-review-report.md](code-review-report.md); [code-review-revision-record.md](code-review-revision-record.md) (CRR-002 Pass)
- API/E2E Revision Record: [api-e2e-revision-record.md](api-e2e-revision-record.md), `API-REV-001` after the first result
- Current Investigation Round: 2 (the merged tree; "Round 2" below). The sections above it are round 1's plan
- Trigger: code review passed, CRR-002
- Commit under test: `df63240059` (last code commit `52eb9d7ce4`); base `9e355bd872`

## Current Requirement And Design Basis

Installing a folder that is already installed asks "Replace …?" and, agreed, takes the package from its folder again under the same identity (REQ-001, REQ-002). A failed folder install never removes an install that was there (REQ-003). A reload whose folder is gone or unreadable is refused, naming it, before anything is stopped or forgotten (REQ-004); Remove works without the folder and takes keys, link trust and computers (REQ-005). The container suite runs in a container (REQ-006). Nothing stored changes its shape.

## Supported Scenarios And Real Usage

- Designer use cases covered: UC-001 to UC-008.
- Real-use scenarios added from investigating the implemented behavior:
  - the developer's rebuild loop: one folder, rebuilt, installed again while the application runs with conversations open (under UC-001);
  - a build that failed half-way, then install again or Reload (UC-002). The devkit's `pack` deletes the output folder, writes `application.json` first and then builds (`package-assembler.ts`);
  - the path typed again with a trailing slash (UC-001);
  - a folder whose read permission was taken away, for a user who is not root, also across a restart (UC-003 to UC-005);
  - a folder installed with the previous code, then installed again with this one (UC-001, data already stored).
- Scenarios that fit no listed use case: `None`.

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 install again | Changed | E1, AC-001 to AC-003 | built server; browser |
| UC-002 broken folder | Changed | AC-004 | built server with a real failed build |
| UC-003, UC-004 reload of a gone folder | Changed | E2, E11, AC-005 to AC-007 | built server, also as a user who is not root |
| UC-005 remove without the folder | Changed | E10, AC-008 | existing E2E; built server |
| UC-006, UC-007 | Passing through | — | existing suites; head against base |
| UC-008 container suite | Changed (test) | E5, AC-009 | run it |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | command service, transition service and plan, bundle service | IMP-07, IMP-17 | a running application with conversations under folder Replace | built server |
| API / transport | Yes | `importApplicationPackage` new refusal; `backend/reload` 409 | ALL-162-01, ALL-162-02, API-31 | other steps of the same journey behaving as before | built server, head against base |
| Frontend | Yes | dialog text and name, card wrap | web specs; IMP-22, IMP-26 | the page as built from the final head | browser |
| File system / identity | Yes | readable-folder check | unit cases (3 skip as root) | a real unprivileged server | built server as `nobody` |
| Build input | Yes | `autobyteus-web/generated/graphql.ts` | IMP-28 to IMP-33 | a release runner's fresh clone (TESTING.md "Fresh-start build"); not in the Test Impact Plan | fresh clone, Linux ARM64 desktop job |
| Persisted-data transition | No (`Not Affected`) | — | — | data stored by the old code read by the new | built server, base then head |
| Desktop shell, distributed | No | — | — | — | — |

## Project Execution Discovery

- Assigned task worktree: `/home/autobyteus/workspace/.codex/worktrees/application-folder-reinstall`
- Project type and runtime stack: pnpm monorepo; Node 22 server, Nuxt web; Linux aarch64 container
- Project testing guideline: `TESTING.md` with `TEST-CATALOG.md`, repository root
- Conflicting, missing, or unclear project instructions: none
- Changed build-input paths: `autobyteus-web/generated/graphql.ts`
- Required environment variables or secrets available: `N/A` (no provider or token is used)
- Safety: throwaway data roots and ports only; never the user's node or data.

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` "Fresh-start build" | build-input proof | fresh clone, frozen install, the release job's commands in order |
| `TESTING.md` "Browser probes" | probe rules | own stack, fresh headless Chrome, fails on browser errors |
| `TESTING.md` "Rules" | safety | `env -i`, never the running AutoByteus |
| Review request | ticket constraints | one heavy job at a time; no release or tag; never commit `dist/` |

## Independent Group Pick

Not independent: I read the whole implementation handoff, its Test Impact Plan included, before picking. I checked the plan's groups against the catalog's `Code:` lines and a search for suites that start the built standalone host.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `app-catalog` | packages, registry, bundle service, install, replace, remove | 1, 3 |
| `app-runtime` | catalog transition, `backend/reload` | 1, 3 |
| `app-config` | removal takes keys; standalone configuration | 1 |
| `app-pages` | dialog, card | 3 |
| `extensions` | the container suite's preload | — |
| `others` | every ticket | — |
| `autobyteus-runtime`, `remote-collaboration`, `migrations` | one suite each starts the built standalone host, which builds the changed bundle service | 1 |

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| the plan's six | Both | reuses the implementer's runs; reruns the container suite and the listing probe |
| `autobyteus-runtime`, `remote-collaboration`, `migrations` | My search only | run the standalone-host suites on the final head (REPO-01) |

### Group Evaluation

Evaluated after the cases ran. The ticket adds no test file and moves none; the implementer changed the files below. I added no durable coverage.

| Group | Tests the ticket changes in it | Still one feature? | Reason |
| --- | --- | --- | --- |
| `app-catalog` | lifecycle E2E; `unit/application-packages` (import path, command service ×2); packages store spec | Yes | installing, replacing, reloading and removing application packages |
| `app-runtime` | `unit/application-orchestration` (transition plan, transition service, event journal recovery) | Yes | how applications run on the server; the catalog transition is part of it |
| `app-config` | configuration E2E; `integration/application-configuration` transition secrets | Yes | an application's configuration and what happens to its secrets |
| `app-pages` | `unit/api/rest/app-pages` (pages, phone pass); card and install-dialog specs | Yes | how applications appear to the user; the Applications page and its dialog are listed there |
| `extensions` | the container suite, with the fixture `tests/fixtures/outside-container-node.mjs` | Yes | what extensions give agents; the fixture only lets the suite run in a container |

Compared with the plan's pick: no difference. No group needed a correction.

Round 2: `IR-003` added cases in `integration/application-packages` (local install) and `unit/application-packages` (command service). Both are in `app-catalog`, which still holds one feature: installing, replacing, reloading and removing application packages, now also through the terminal tool's socket request. `app-sdks` has no test the ticket changed.

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `application-listing-lifecycle.e2e.test.ts` (ALL-162-01, ALL-162-02, API-31, API-46-15) | folder asks, replaces, never loses; reload of a moved folder; removal | UC-001 to UC-006 | Still Valid | IMP-07, IMP-17 | reuse |
| unit suites of packages, orchestration, import path | the same, per owner | AC-001 to AC-008 | Still Valid | IMP-17, IMP-12 | reuse |
| `ApplicationInstallDialog.spec.ts`, `ApplicationCard.spec.ts` | question and name | AC-003 | Still Valid | IMP-18, IMP-25 | reuse |
| `application-update-reaches-agents.e2e.test.ts` | replaced while running reaches agents (file replace) | UC-001 | Still Valid; it does not use a folder | SD-04 | base of the probe API-02 |
| `computer-container` suite (EAA-01 to EAA-04) | container suite | AC-009 | Still Valid | IMP-07 | rerun on final head |
| `application-listing-probe.mjs` | the page: list and files | UC-007 | Still Valid | IMP-22 (before the last web commits) | rerun (REPO-02) |

## Planned Cases

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| REU-01 | AC-001, 002, 004 to 008; UC-007 | No user sequence | server suites | Reused | IMP-07, IMP-11, IMP-12, IMP-17 | server source unchanged since `b55fc6459c` |
| REU-02 | AC-003 | No user sequence | web specs, architecture, demo | Reused | IMP-08, 18, 21, 25, 29, 32, 33 | web source unchanged since |
| REU-03 | AC-010 | No user sequence | typecheck, cycles, gates | Reused | IMP-30, 31, 34 | only documents changed since |
| REU-04 | AC-001 to 009 "fails before" | No user sequence | the old source | Reused | SD-03 | base unchanged |
| REPO-01 | UC-007, UC-008 · AC-009 | UC-*, as written | built server and standalone host | Existing Test | the container suite and the five standalone-host suites | final head; three groups outside the plan |
| REPO-02 | UC-007 · AC-003 | UC-*, as written | browser | Existing Test | `test:e2e:application-listing` | page and dialog changed since IMP-22 |
| API-01 | UC-001, UC-007 · AC-001, AC-002, AC-004, AC-005 | Passed | built server, head against base | Temporary Probe | one packages journey: list, file, folder; install again with a trailing slash; replace; moved folder; restart; remove | nothing else changed, and what did |
| API-02 | UC-001, UC-003 · AC-002, AC-005 | Passed | built server, real workers and agents, stand-in model | Temporary Probe | the autobyteus-87 suite with one folder rebuilt per version: ask, replace while running and during a turn, moved folder while running, remove | the reviewer's attention point |
| API-03 | UC-003 to UC-005 · AC-007, AC-005, AC-006, AC-008 | Passed | built server run as `nobody` | Temporary Probe | `chmod 000` on `applications/` and on the folder: Reload, the REST route, install again, restart, Remove; base control | unit level only so far |
| API-04 | UC-002 · AC-004 | Passed | the real devkit `pack` output, built server | Temporary Probe | break a source file, `pack` fails, install again and Reload; fix, `pack`, Replace | a realistic broken folder |
| API-05 | UC-001 · AC-002, data continuity | Passed | built server, base then head on one data root | Temporary Probe | base installs a folder and saves a key; head on the same data: ask, replace, key kept | stored data read by new code |
| BRW-01 | UC-001 to UC-003 · AC-003 | UC-*, as written | browser, built server, Nuxt | Temporary Probe | question for one and two applications, running sentence, Cancel, Replaced, broken folder, Reload of a moved folder, zh-CN | AC-003 asks for the page |
| REL-01 | all | No user sequence | fresh clone, release job | Temporary Probe | Linux ARM64 desktop job after a frozen install | changed build input |
| API-09 | UC-001, UC-003 · REQ-003 (added during the run, after API-01's control showed that a broken other folder fails a transition) | Passed | built server run as `nobody`, two linked folders | Temporary Probe | the second folder becomes unreadable; Reload and Replace of the first; permission back | does a new path (folder Replace) keep the install when the old transition failure hits it |
| REPO-03 | UC-001 to UC-007 (added during the run) | No user sequence | server application E2E, web application specs | Existing Test | `vitest run tests/e2e/applications`; web `components/applications`, `stores/__tests__/app-catalog` | the dead-code commit came after the implementer's run of these E2E directories |
| REPO-04 | UC-005 to UC-007 (added while finishing) | No user sequence | server unit, integration, architecture; memory-search E2E | Existing Test | the 19 test files outside the later runs that import the three server modules `b55fc6459c` touched, and `search-memory-owners.e2e.test.ts` with the scripted CLI | their last run (IMP-07, IMP-11 on `1a57177326`) is older than that commit |
| API-06 | all | No user sequence | repository gates after my commits | Existing Test | secret scan, hygiene, licensing, catalog | evidence committed |

- Test progress log needed: `Yes`

### Reality Checks

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts | Result | For `Drop` |
| --- | --- | --- | --- | --- | --- | --- |
| API-01 | A user installs from the list, a file and a folder, installs the folder again, moves it, restarts, removes | A user of the Applications page | 0 | a local listing publisher | Passed | |
| API-02 | A developer has his application open with conversations, rebuilds it, installs the folder again; later moves his project and presses Reload | The developer of an application | 0 | the model is a stand-in; one answer is held so the replace lands during a turn | Passed | |
| API-03 | The folder's permissions change (copied or rebuilt under another account), the user presses Reload, later restarts and removes | A user on a shared machine or server | 0 | `chmod 000` stands for the changed owner | Passed | |
| API-04 | A developer changes code, `pack` fails, he installs the folder again or presses Reload, fixes the code, packs, replaces. Measured in the run: a type or syntax error stops `pack` before it touches the output; only a failure in bundling (an import the type check accepts and the bundler cannot load) leaves a half-written folder. Both are run | The developer of an application | 0 | nothing | Passed | |
| API-05 | A folder installed before the update; after updating AutoByteus the user installs it again | Any folder user | 0 | the old node is the base build | Passed | |
| API-09 | A user has two linked application folders; one loses read permission (copied or rebuilt under another account); he presses Reload on the other one, or installs the other one again and agrees to Replace | A developer or user with more than one linked folder | 0 | `chmod 000` stands for the changed owner | Passed | |
| API-07 | A package folder that only the node setting `AUTOBYTEUS_APPLICATION_PACKAGE_ROOTS` names is installed from the dialog | An operator who sets the variable by hand | the variable is documented nowhere for operators; only the app writes it | — | Drop | no supported way to reach it |
| API-08 | One application's subfolder alone loses read permission, then Reload | nobody: a build or a copy sets permissions for the whole folder | a change to one inner folder only | — | Drop | contrived |

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| — | None | ALL-162-01, ALL-162-02, API-31 and the unit cases already guard the changed behaviour; replace-while-running is the reload path API-46-15 and the autobyteus-87 suite guard; the unreadable case cannot run as root |

## Live Environment And Fixture Plan

- Startup order: build head; base control (the 10 changed server files compiled from `9e355bd872` into a copy of `dist`); existing suites; probes one heavy job at a time.
- Environment: `env -i`, scratch `HOME` under `/var/tmp/api162`.
- Evidence: probe outputs (head, base, difference), suite output, browser screenshots and recorded texts, build log.
- Cleanup: probe servers, data roots, base control, fresh clone, scratch; nothing of the user's.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| Windows, macOS | Linux only here | low: `stat` and `opendir` as used today | No | none |
| Real Claude and Codex, Docker computers, released-build upgrade suites | need accounts, hosts or releases; no changed path is specific to them | low | No | none |
| The merged tree with today's `origin/personal` | delivery integrates | one conflict and one unflagged break found by reading the trial merge (`02fd3a1d79`); see the execution report | No | resolve, then delivery's rerun plan |

## Ambiguities Or Reroute Triggers

None.

## Round 2: The Merged Tree

- Trigger: code review `CRR-003` Pass, after delivery `DR-001` and implementation `IR-003`
- Commit under test: `2c1b144566` (last code commit `a3a70e7606`); merged base `02fd3a1d79`. Old-code control: the 10 changed server files compiled from `02fd3a1d79`
- The guideline and catalog changed on the base (`TESTING.md`, `TEST-CATALOG.md`): the added parts concern the Application SDK and devkit release checks; `IMP-40` checked the catalog on the merged tree
- New upstream behaviour that reaches this ticket: `autobyteus-app install` and `dev --host studio` (autobyteus-1028) put a folder into a running node over its local control socket
- Group pick: round 1's groups, and `app-sdks` for the tool that now calls the changed command
- Rerun plan: the implementation's, in its handoff. Reused as recorded: `IMP-35` to `IMP-46` (all on `a3a70e7606` or later; only documents since). What it leaves unrun, and what this round runs:

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| REU-05 | AC-010 | No user sequence | gates, codegen, typechecks | Reused | IMP-35 to IMP-40, IMP-46 | merged tree |
| REU-06 | AC-001 to AC-006, AC-008, AC-009 | No user sequence | server suites, devkit, web specs, the merged page | Reused | IMP-41 to IMP-45 | merged tree |
| REPO-01 | UC-007 | UC-*, as written | standalone host | Existing Test | the container suite and the five standalone-host suites, as round 1 | not in the rerun plan |
| REPO-02 | UC-007, AC-003 | UC-*, as written | browser | Existing Test | `test:e2e:application-listing` | not run on the merged tree |
| REPO-03 | UC-001 to UC-007 | No user sequence | server application E2E | Existing Test | `tests/e2e/applications` without the two files IMP-41 ran | not in the rerun plan; the base changed much around it |
| REPO-04 | UC-005 to UC-007 | No user sequence | server unit, integration, architecture | Existing Test | the 20 files of round 1 | merged code under them |
| REPO-05 | UC-001 (the Replace question's names) | UC-*, as written | browser | Existing Test | `test:e2e:application-name-language` | not run on the merged tree |
| API-02 | UC-001 · AC-002 | Passed (round 1) | built server, real workers and agents, stand-in model | Temporary Probe | as round 1: one folder rebuilt per version, Replace while running with conversations | Replace now also recovers, and the base changed the agent runtime around it |
| API-03 | UC-003–UC-005 · AC-005–AC-008 | Passed (round 1) | built node as `nobody` | Temporary Probe | as round 1, and the terminal install request for the same folder | added while running: `IMP-41` ran as root (3 skipped), and the merge changed the command service, so AC-007 had no direct proof as a user who is not root |
| API-09 | UC-001, UC-003 · REQ-003 | Passed (round 1) | built server as `nobody` | Temporary Probe | as round 1, inside the API-10 node | FU-005 may be fixed by the merge; AC-007 as a user who is not root on the merged tree |
| API-10 | UC-001 · AC-001, AC-002, 1028 UC-014 | Passed | the real `autobyteus-app install` and the page's API on one built node | Temporary Probe | tool installs, page asks and replaces; page installs, tool reloads; tool again while the application runs; restart | the reviewer's first point |
| API-11 | UC-001 · AC-002, 1028 UC-018 | Passed | same node | Temporary Probe | a build the node cannot use arrives by the tool; corrected and packed; installed from the page, Replace | the reviewer's third point |

### Round 2 Reality Checks

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts | Result | For `Drop` |
| --- | --- | --- | --- | --- | --- | --- |
| API-10 | A developer installs from the terminal, later picks the same folder on the page; an owner who linked a folder on the page later runs the tool on it | A developer who uses both | 0 | nothing | Passed | |
| API-11 | His new build names a tool that does not exist; the tool says AutoByteus cannot use it; he corrects it, packs, and installs the folder on the page | The same developer | 0 | nothing | Passed | |
| API-12 | A build without `applications/` arrives by `autobyteus-app install` for an application with a saved key | nobody: `install` and `dev` pack into a staging folder and rename it into place, and stop before sending when the pack fails; `pack` and `release` never contact a node | the folder would have to lose `applications/` between the rename and the request | — | Drop | no supported way through the tool. The page's Reload of such a folder is `ALL-162-02`; the integration step of IMP-41 covers the refusal on the socket |

- Durable coverage added by me in round 2: none planned; `local-application-install.integration.test.ts` and the command-service cases of IR-003 guard the meeting point
- Not rerun: `REL-01`. The ticket's only build input is seven lines of `generated/graphql.ts`, and `codegen:check` and both typechecks passed on the merged tree (`IMP-36`, `38`, `39`). `API-01`, `04`, `05` and `BRW-01`: their code paths are guarded on the merged tree by `IMP-41`, `IMP-44`, API-09 and API-10; the folder check and stored shapes are unchanged by the merge

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Moved / Removed: `No`
- Reroute Required Before Validation Execution: `No`
