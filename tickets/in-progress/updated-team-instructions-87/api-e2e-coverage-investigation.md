# API/E2E Coverage Investigation

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (approved, SR-003 baseline with SR-005 to SR-007)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md` (SR-001 to SR-007)
- Design Spec (required on every route): `design-spec.md`
- Supplemental Task Artifacts: `follow-ups.md`, `probes/updated-instructions.mjs`
- Design Review Report: `design-review-report.md`
- Architecture Review Revision Record: `architecture-review-revision-record.md` (to ARCH-REV-004)
- Implementation Handoff: `implementation-handoff.md`
- Implementation Revision Record: `implementation-revision-record.md` (to IR-003)
- Code Review Report: `code-review-report.md` (CRR-003, Pass)
- Code Review Revision Record: `code-review-revision-record.md`
- Delivery Revision Record (delivery re-entry only): `N/A — not applicable`
- Relevant Delivery Revision IDs: `N/A — not applicable`
- API/E2E Revision Record (created after the first completed result): `api-e2e-revision-record.md`
- Current API/E2E Revision ID: `N/A` (first round)
- Current Investigation Round: 1
- Trigger: `/code_reviewer`, CRR-003 Pass, Medium size, High architectural risk
- Prior Investigation Reviewed: `None`
- Latest Authoritative Investigation: this file

## Current Requirement And Design Basis

Updated instructions and members reach the agents of an application without a restart of AutoByteus. To prove:

- A member is told the team's and its own instructions as they are when it starts (REQ-001; AC-001, AC-005).
- An install over a running application first stops it as Stop does; it stays stopped; open conversations go on after
  Enter; an application that was off is not marked stopped (REQ-002; AC-002, AC-003; DEC-002, DEC-006).
- The "Replace" question names the stop only when the application runs (REQ-003; AC-003).
- An application's team run follows its definition: members added and dropped, rules, the lead told; the binding lists
  current and former members; a member removed or replaced while it works finishes its turn, keeps its tools and its
  result still reaches the application (REQ-004, REQ-005; AC-004; DEC-001, DEC-008).
- A failed stop replaces nothing; a definition that cannot be used leaves the run as it is (REQ-006, REQ-007; AC-006,
  AC-007).
- Delivery Conditions: AC-001 to AC-005 proved in one running built server, replacing while stopped and while running,
  and editing a team.

## Supported Scenarios And Real Usage

- Designer use cases covered (`UC-*`): UC-001 to UC-011 and UC-014 (UC-012, UC-013 as listed by the requirements).
- Real-use scenarios added from investigating the implemented behavior (case IDs in Planned Cases): a user changes a team
  of his own that an application works with, while a member works (API-06, API-07); a user updates AutoByteus with an
  application conversation open and then installs a newer application version (API-10); a team inside an Org is edited
  (API-11); the replaced application's agent runs as its own process (API-14).
- Scenarios that fit no listed use case (recorded under Ambiguities Or Reroute Triggers): `None`
- Scenarios the designer rejected as `Technically Possible but Unsupported/Contrived` (not tested): an agent taking new
  instructions in the middle of an answer; package files edited by hand in the server's data folder.

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001, UC-002, UC-009 new and continued conversations after a replacement | Changed | requirements, DS-001 | new texts and members, built server |
| UC-003, UC-004, UC-010, UC-011, UC-014 replacement while running, working, off, failing | Changed | DEC-002, DEC-006, DS-002, DS-004 | stop, stays stopped, no process left, history |
| UC-005 the team's members or rules change | Changed | DEC-001, DEC-008, DS-003, DS-005 | binding, stream, tools, late file, whole-team Stop |
| UC-006 the user edits a team | Changed | DS-001 | new text in new and continued runs, also in an Org |
| UC-007, UC-008 open conversation; unusable definition | Passing through | requirements | unchanged behavior |
| Persisted binding and team run tree | Passing through (one optional field) | design spec, codec | existing data read by the new build |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | member context per start, membership follows for application runs, stop before replacement, team interrupt | unit and integration suites (IMP-19, API-01) | wiring in the built compositions | built server |
| API / transport / contract | Yes | SDK contract (`formerMembers`, `applicationMemberOfRun`), page stream producer, interrupt without member | contracts test (IMP-20), stream source units | real routes and frames | built server |
| Frontend component / state | Yes | one sentence in the Replace question | component spec (IMP-06), listing probe P08 (IMP-07) | none material | none |
| Browser integration / user journey | No | no page changed | — | — | none |
| Authentication / session / permissions | No | — | — | — | none |
| Desktop renderer / web-equivalent UI | No beyond the sentence | — | IMP-06, IMP-07 | — | none |
| Desktop shell / Electron-specific integration | No | — | — | — | none |
| Process / lifecycle | Yes | stop before replacement, take-up after restart | integration and built-server suites | agent processes of a process runtime | built server with a scripted CLI |
| Persisted-data transition | Yes (additive) | optional `formerMembers`; old application runs now follow | codec units | data written by the base build | upgrade journey, base build then this build |
| Worker / queue / distributed coordination | Yes | run observer, application engine stop | suites above | — | built server |
| External integration | No | provider calls unchanged | — | — | stand-in model |

## Project Execution Discovery

- Assigned task worktree / workspace: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-87-updated-team-instructions`, branch `fix/autobyteus-87-updated-team-instructions`, head `f8d55c93eb`
- Project type and runtime stack: pnpm monorepo; Node 22.23.2 (`/home/ryan-ai/.nvm/versions/node/v22.23.2/bin`); server (Fastify, GraphQL, Prisma, SQLite), Nuxt web, application SDKs and sample applications
- Project testing guideline path(s): `TESTING.md`, `TEST-CATALOG.md` at the repository root
- Conflicting, missing, or unclear project instructions: none found
- Changed build-input paths: `autobyteus-application-{sdk-contracts,backend-sdk,frontend-sdk}/**`, `autobyteus-server-ts/typecheck-baseline.json` (shrink only), one `package.json` test script line → fresh-start build case API-12
- Required environment variables or secrets available: `N/A` (no real provider is called)

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `AGENTS.md`, `TESTING.md` | repository and testing rules | built-server E2E under `env -i` with a scratch `HOME`; never the user's AutoByteus or `~/.autobyteus`; keys only from the test vault; `scripts/check_secrets.sh` after committing evidence; cheap gates after every change |
| `TEST-CATALOG.md` | test groups | a new test goes into its group's folder; `pnpm check:test-catalog` |
| `autobyteus-server-ts/vitest.config.ts` | runner | `fileParallelism: false`; one server vitest run at a time per worktree (shared test database) |
| `.github/workflows/release-desktop.yml`, `release-server-docker.yml` | release build order | used by API-12 |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Built server | `autobyteus-server-ts` | `pnpm -C autobyteus-server-ts build`, then the suites start it (`test-support/live-e2e/test-runtime-bootstrap.mjs`) | about 65 s to start on this disk | the bootstrap's wait | the suite stops it and removes its runtime root |
| Stand-in model | in the test process | OpenAI-compatible HTTP server on a loopback port, given as `LMSTUDIO_HOSTS` | drives the native AutoByteus runtime without accounts | model listed in the catalog | closed by the suite |
| Scripted AGY CLI | `tests/fixtures/agy-failure-cli.mjs` | `ANTIGRAVITY_CLI_COMMAND` | one process per turn; logs pids | pid log | checked by the case |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Application packages with versions | `tests/fixtures/application-configuration/build-package.mjs` | invented names and texts only | temp folders removed by the suite |
| Teams and agents of the user's own | GraphQL create mutations on the test node | test database only | removed with the runtime root |
| Base build | detached worktree at `9f784903c0` | no change to the user's checkout | worktree removed after the run |

## Persisted Data Transition Coverage Basis

- Approved decision: `Directly Usable — No Migration`
- Design-spec and implementation-handoff references: design spec (persisted data), handoff `Persisted Data Transition Check`
- Representative existing-data setup and required behavior: an application conversation (bundled team and a shared team) and its binding written by the base build; the new build reads them, continues them with history, and follows the updated team
- Evidence planned for the approved direct-use outcome: codec units (IMP-19) and the upgrade journey API-10
- Migration-specific completion/recovery scenarios: `N/A`
- Upstream ambiguity or reroute required: none

## Independent Group Pick

Written 2026-12-26 23:31, before reading the handoff's Test Impact Plan, from the requirements, the design, the
diff against `9f784903c0` and a search of the tests for removed names and changed owners.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `teams` | Member handle, context builder, membership planner scope, lifecycle report | 4 (stop, restore) |
| `orgs` | An Org's Teams start members through the same changed handle and builder; the planner's scope rule is shared | 1 |
| `collaboration` | `ConfiguredAgentExecutionHandle` takes a builder function instead of a finished context | 1 |
| `agent-runs` | Tests that construct that handle sit here (`root-recovery-command`) | 1 |
| `app-runtime` | Orchestration, platform, application stream source, standalone host | 1, 9 |
| `app-catalog` | Install and replace go through the changed package transition | — |
| `app-config` | The ticket changed a test here; launch and configure read the team's members | — |
| `app-pages` | The Replace question, the running feed, Stop | — |
| `app-sdks` | Contracts function, SDK exports, two sample applications | 3 |
| `computers` | The computer event relay names a member by the new function | — |
| `run-history` | Restoring an application's team run follows its definition; former members are located | 6 |
| `restart-resume` | Open conversations are taken up again on the path a server restart uses | — |
| `server-lifecycle` | Both server compositions wire a new notice source | 9 |
| `user-files` | A removed member's published artifacts stay readable | 6 |
| `others` | Every ticket | — |

Not picked: runtime groups (no backend and no prompt composer changed), `streaming` and `conversation-view` (what a
run streams to the window is unchanged; the application stream source is `app-runtime`), `migrations` (no migration:
one optional field, proven by the codec units and an upgrade case), `skills` (no skill code changed; UC-014 is proven
by the ticket's application e2e), `phone` (no phone code changed; a stopped application closes its page as before),
`composer`, `run-settings`, `memory`, `agent-definitions` (editing unchanged).

Union, after reading the Test Impact Plan:

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| `teams`, `orgs`, `collaboration`, `agent-runs`, `app-runtime`, `app-catalog`, `app-config`, `app-pages`, `computers`, `run-history`, `others` | Both | server unit and integration files (API-01, IMP-19 reused); built-server suites the change reaches (API-08, API-09) |
| `app-sdks` | Both | IMP-20 reused (API-03) |
| `restart-resume`, `server-lifecycle`, `user-files` | API/E2E only | their server unit and integration files run in API-01. The handoff leaves them out because their built-server tests restart or start a node without entering an application, and no stored file moves; the diff agrees, so their built-server files are not run |

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related Requirement / AC / Design | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `tests/e2e/applications/app-pages/application-update-reaches-agents.e2e.test.ts` | replacement and team edits reach agents on one built server | AC-001 to AC-005, DS-001 to DS-005 | Still Valid | read in full | rerun (API-08) |
| `.../app-pages/application-update-skill-folders.e2e.test.ts` | open conversations go on when a skill moves; renamed agent | AC-002, UC-014 | Still Valid | ticket test | rerun (API-08) |
| `.../app-catalog/application-listing-lifecycle.e2e.test.ts`, `.../app-config/application-configuration.e2e.test.ts`, `tests/e2e/runtime/app-pages/application-reload-repair.e2e.test.ts` | updated by the ticket for stop before replacement | REQ-002 | Still Valid | ticket diff | rerun (API-09) |
| `.../app-config/application-configuration.e2e.test.ts` API-20c, API-20d | the required fields and the secret's states | passing-through behavior | Needs Update (time limit only) | API-09 first run: both hit Vitest's 5 s default in a busy 29-file run and three later cases failed on what they left; 2.7 to 2.8 s alone (FU-004) | baseline fix, TESTING.md rule 9: 60 s limit, own commit |
| other application, team and org built-server suites | run control, conversations, team follows definition | passing-through behavior | Still Valid | catalog groups | rerun (API-09) |
| `tests/integration/application-orchestration/application-team-member-leaving.integration.test.ts`, `application-replacement-stop.integration.test.ts` | leaving member keeps tools, Stop, late file; stop before replace | AC-004, AC-006 | Still Valid | IMP-19 | reuse |
| `tests/integration/application-backend/brief-studio-imported-package.integration.test.ts` | Brief Studio takes a replaced writer's draft, live and by catch-up | AC-004 | Still Valid as a check of the application's code; see Ambiguities: no user sequence reaches it in Brief Studio | IMP-18 | reuse |
| `autobyteus-web/components/applications/__tests__/ApplicationInstallDialog.spec.ts` | the question names the stop only when running | REQ-003 | Still Valid | IMP-06 | reuse |

## Planned Cases

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| API-01 | picked groups | No user sequence | server unit and integration | Existing Test | `vitest run` on the picked groups' server unit and integration files outside IMP-19's folders, under `env -i` | cheap, covers the callers IMP-19's folders do not |
| API-02 | AC-004, AC-006, AC-007 | No user sequence | server unit and integration | Reused | IMP-19 (204 files, 1566 tests) | ran on the tree committed as `7c332d61bf`; no server code changed since (`2c591869f0` is iOS and records) |
| API-03 | AC-004 contracts, sample applications | No user sequence | SDKs, applications | Reused | IMP-20; IMP-06, IMP-07 for the dialog sentence | same commit; the code they exercise is unchanged |
| API-05 | UC-005, AC-004 | Passed | Brief Studio's team, the team editor's save | Temporary Probe | built server, install Brief Studio, `updateAgentTeamDefinition` with another writer | states what a user can do today; refusal is older behavior, not this ticket's |
| API-06 | UC-005, AC-004, REQ-004, REQ-005 | Passed | built server, team of the user's own used by an application | Durable | replace the agent of a working member; it calls the application's tool and publishes; the application receives the file as the former member's | reviewer gap 1; proven in process only |
| API-07 | UC-005, AC-004 | Passed | page's whole-team Stop | Durable | remove a working member, then interrupt the binding without a member | reviewer gap 2; proven in process only |
| API-08 | AC-001 to AC-005 | No user sequence | built server | Existing Test | the ticket's two suites | direct proof of the critical criteria on the delivered build |
| API-09 | picked groups | No user sequence | built server | Existing Test | the application, team and org built-server suites the change reaches | callers of stop, observe, bindings, member context |
| API-10 | UC-002, UC-005, AC-001, AC-004 | Passed | data written by the base build | Journey | base build: application conversations, stop; this build on the same data: continue, install a newer version, continue; edit the shared team | proves `Directly Usable — No Migration`; needs a base build, so not durable |
| API-11 | UC-006, AC-005 | UC-006, as written | a team inside an Org, built server | Temporary Probe | edit the team's instructions, stop the Org run's member, continue | the builder is shared with Org members; the team case is durable already |
| API-12 | build inputs | No user sequence | fresh clone | Temporary Probe | release jobs' install and build commands | guideline: build inputs changed |
| API-13 | gates | No user sequence | repository | Existing Test | server and web typecheck, licensing, artifact hygiene, test catalog, module cycles, secrets | after the durable test is added |
| API-14 | UC-004, AC-003 | UC-004, as written | process runtime (scripted AGY CLI) | Temporary Probe | replace while a turn is held; every logged agent process is gone | the durable AC-003 case uses the in-process runtime; process stop itself is Stop's, already covered |
| API-15 | AC-004 (the new durable cases) | No user sequence | the build of `305b61e3f5` (the ticket before the leaving-member fixes) | Temporary Probe | run the new file against that build; both cases must fail for the fixed faults | a new passing test has to be shown able to fail |

- Test progress log needed: `Yes`

### Reality Checks

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts | Result | For `Drop` |
| --- | --- | --- | --- | --- | --- | --- |
| API-05 | He uses Brief Studio, wants another agent as its writer, opens the application's team in the team editor, changes the writer, saves | the user, who wants another agent in that role; the editor offers Edit on the team | 0 | nothing held | Passed | |
| API-06 | An application works with a team of his own; while a member works he gives that role to another agent in the team editor and saves; the member finishes; the application shows its file | the user; he changes his team when he wants another agent in a role, and need not wait | 0 (a turn lasts minutes) | the stand-in model holds the member's answer until the save is applied; a real turn lasts minutes, a save seconds | Passed | |
| API-07 | As API-06 with the member removed; he sees it still working in the application's page and presses the page's Stop for the team | the user, to end work he removed | 0 (he presses because of what he sees) | the stand-in model holds the member's answer until Stop | Passed. Needs an application whose page offers a Stop for the whole team (public SDK `interrupt` without a member; no sample application offers one) | |
| API-10 | With an application conversation open he updates AutoByteus, later installs a newer application version, and continues | any user of an application across two updates | 0 | nothing held | Passed | |
| API-16 | Brief Studio's writer is drafting; the user gives the writer's role to another agent; the draft should appear in the brief (the reviewer's first gap as worded) | nobody can: Brief Studio works only with its own team, and saving a change to it is refused (API-05); a new application version stops the application before it replaces anything | — | — | Drop | Brief Studio's handling of a former member's file has no user sequence today; an application that works with a team of the user's own does (API-06) |

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| API-06, API-07 | `autobyteus-server-ts/tests/e2e/applications/app-runtime/application-team-member-leaving.e2e.test.ts` | the only built-server proof that a leaving member's tool call, file and Stop reach through the delivered compositions |

## Durable Coverage To Update

| Case ID | Test Path | Change | Why |
| --- | --- | --- | --- |
| API-09 | `autobyteus-server-ts/tests/e2e/applications/app-config/application-configuration.e2e.test.ts` | API-20c and API-20d get a 60 s limit | a test limit, not this change; TESTING.md rule 9 has it fixed in the branch |

## Durable Coverage To Remove

None

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| Real model providers | no prompt composer or provider path changed; what reaches the model is asserted at a stand-in | low | No | none |
| Grok Build and Antigravity continued conversations taking new instructions | out of scope (DEC-005, FU-001) | known | No | follow-up recorded |

## Ambiguities Or Reroute Triggers

| Issue | Classification | Evidence | Recommended Owner |
| --- | --- | --- | --- |
| AC-004's example "Brief Studio: the draft in the brief" for a writer replaced while drafting, and code review premise S-2 that the team editor saves an application-owned team: in source, saving an application's own team is refused (`assertDefinitionSourceWritableByRuntime`), and a package replacement stops the application first. Settled by API-05: refused on a built server | `Unclear` (wording only; no behavior change asked) | `file-agent-team-definition-provider.ts`, `definition-source-descriptor.ts` | report with the result |

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `Yes` (added; updated after API-09)
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: `N/A`
- Notes: API-04 is not used (IMP-18 is reused under the inventory; it is the implementation's check).
