# API/E2E Coverage Investigation · autobyteus-152 `dead-exports-sweep-4`

## Investigation Meta

- Upstream: [requirements-doc.md](requirements-doc.md) (Approved, SR-001 revised by SR-003), [design-spec.md](design-spec.md), [investigation-notes.md](investigation-notes.md), [solution-revision-record.md](solution-revision-record.md), [follow-ups.md](follow-ups.md), `evidence/SD-*`, `evidence/IMP-*`
- Reviews: [design-review-report.md](design-review-report.md), [code-review-report.md](code-review-report.md) (CRR-001 Pass), [code-review-revision-record.md](code-review-revision-record.md)
- Implementation: [implementation-handoff.md](implementation-handoff.md), [implementation-revision-record.md](implementation-revision-record.md) (IR-001)
- API/E2E revision record: [api-e2e-revision-record.md](api-e2e-revision-record.md), `API-REV-001`
- Round 1; trigger: code review CRR-001 Pass
- Commit under test: head `c40c68caa1` (last code commit `51170bb4f2`, merged base `7c1708ef9f`)

## Current Requirement And Design Basis

Twenty source files of `agent-org-definition`, `agent-package-definitions` and the feed composition lose code nothing in
production uses; 8 test files follow. No behaviour change (REQ-002): definitions load, reload and are read as before; a
broken AgentOrg file is refused or listed with the same message and the code `DEFINITION_CONTRACT_INVALID`.

## Supported Scenarios And Real Usage

- Designer use cases covered: UC-001 to UC-004.
- Real-use scenarios added from the implemented behaviour: none beyond them.
- Scenarios that fit no listed use case: none.
- Rejected by the designer: `parseOrgMd` without a file path.

## Changed Behavior Summary

| UC ID | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 | Changed (structure) | E2-E9 | names are gone (greps, scans) |
| UC-002 | Passing through | SD-02 | unchanged reading of definitions, on a built server, against base |
| UC-003 | Passing through | SD-05 | unchanged reaction to file and folder changes, against base |
| UC-004 | Passing through | SD-06 | unchanged reason, code and no write, against base |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence | Not exercised by it | Broader validation |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | store, reloader, watcher, parsers, service | unit, integration, e2e suites | the built JavaScript after a real edit | built-server probe |
| API / transport / contract | No (preserved) | GraphQL reads and Org refusals | none asserts the client's code for a refused Org save | the client's view of UC-004 | built-server probe |
| Process / lifecycle | Yes (small) | the feed composition at server start | composition and startup tests | | a server start in the probe |
| Persisted data | No | | | | |
| Web, desktop, external | No | | | | |

## Project Execution Discovery

- Worktree `/home/autobyteus/workspace/.codex/worktrees/dead-exports-sweep-4`, branch `codex/dead-exports-sweep-4`
- Guidelines: `TESTING.md`, `TEST-CATALOG.md`; `autobyteus-server-ts/AGENTS.md`; no conflict found
- Rules that shape the runs: `env -i` with a scratch HOME; one heavy run at a time; 2 workers; API/E2E runs the module-cycle check
- Changed build-input paths (TESTING.md "Fresh-start build"): none
- Secrets: none needed; no live suite
- The user's node runs on port 8000 with `/home/autobyteus/data`: never touched

| Component | Start | Readiness | Stop |
| --- | --- | --- | --- |
| Built server (test) | shared starter `startBuiltTestServer`, its own data folder under `autobyteus-server-ts/tests/.tmp`, free loopback port | the starter waits for it | `stop()`, then the data folder is removed |
| Base build | the 20 base source files compiled in a scratch folder, put into a copy of `dist/`, bind-mounted over `dist/` in a private mount namespace | a marker only base has | the namespace ends with the run |

## Independent Group Pick

Written 2026-12-29T16:56:59Z from requirements-doc.md, design-spec.md, the diff `7c1708ef9f..c40c68caa1`, TEST-CATALOG.md and
a search of all tests for the removed and renamed names, **before** opening the implementation handoff.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `agent-packages` | owns `src/agent-package-definitions`: store, reloader, watcher, readers; 6 of its test files changed | — |
| `team-org-definitions` | owns `src/agent-org-definition`: the config and `org.md` parsers, create/save/delete and their refusals | — |
| `agent-definitions` | definitions are read from the package store and avatar files it serves; one changed test is in this group | — |
| `server-lifecycle` (startup cases) | `composeAgentPackageDefinitionFeed`, part of the server composition, lost an option | 9 |
| `others` | every ticket | — |
| not picked whole: `migrations`, `projects`, `nodes`, `remote-collaboration`, `app-runtime` (kind 9) | the one production caller passes the same arguments as before and startup order is unchanged; a server start through the composition is what the change can break, and `server-lifecycle` plus any built-server case shows it | 9 |
| not picked: skill-update-notices' group | its `settleQuietMs`/`settleCapMs` are its own options (FU-004), not these | — |

Search result: no test still names a removed member of these two folders. `orgDir` hits are fixture fields;
`reloadAgentPackageDefinitions` hits call `AgentDefinitionService` or the GraphQL mutation, not the removed Org service
method; the shared helper `tests/helpers/agent-package-definitions-test-support.ts` passes only `appConfig`.

Union, after reading the Test Impact Plan (2026-12-29):

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| `agent-packages` | Both | reuse IMP-07/08; API-01, API-02, API-03 |
| `team-org-definitions` | Both | reuse IMP-07/08; API-01, API-04, API-05 |
| `agent-definitions` | Both | reuse IMP-07/08; API-03 |
| `others` | Both | reuse IMP-09 to IMP-15; API-06. The handoff's `test:conversation-order` (TESTING.md: server modules it imports) I had missed |
| `server-lifecycle` | API/E2E only | API-07: its composition and startup tests. The handoff did not pick kind 9 (no caller passes the removed input); running these few files costs little and settles it |

## Existing Durable Coverage Inventory

| Path / Test | Validity | Action |
| --- | --- | --- |
| the 8 changed test files | Still Valid | reused runs; API-02 asks whether they still catch faults |
| the 44 suites of SD-03 and the other files of the picked groups | Still Valid | reuse IMP-07, IMP-08 |
| 4 cases that root skips | Still Valid, not run on this base | API-01 |
| composition and startup tests of `server-lifecycle` | Still Valid | API-07 |

No durable coverage is added: the change adds no behaviour, and no test became stale. The client's view of UC-004
(no test asserts the code through GraphQL, on base either) is checked with a temporary probe against base and head.

## Planned Cases

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| REU-IMP-01/05 | UC-001; AC-001 | `No user sequence` | source | Reused | IMP-01, IMP-05 | code unchanged since |
| REU-IMP-02 | UC-002-004; AC-002 | `No user sequence` | emitted JavaScript | Reused | IMP-02 | code unchanged since |
| REU-IMP-03/04/06/11/15 | AC-003 | `No user sequence` | cycles, typechecks, build, gates | Reused | IMP-03, 04, 06, 11, 15 | only ticket documents since |
| REU-IMP-07/08 | UC-002-004; AC-003 | `No user sequence` | 44 suites and the picked groups | Reused | IMP-07, IMP-08 | only ticket documents since |
| REU-IMP-09/10/12/13/14 | UC-002 | `No user sequence` | `others` | Reused | IMP-09, 10, 12, 13, 14 | only ticket documents since |
| API-07 | UC-002; AC-003 | `No user sequence` | server composition and start | Existing Test | `tests/unit/compositions`, `tests/unit/server-lifecycle`, `tests/unit/startup/server-lifecycle`, `tests/e2e/startup` | catalog kind 9 |
| API-01 | UC-002-004; AC-003 | `No user sequence` | the 4 cases root skips | Existing Test | their 4 files as uid 65534 | not run on this base |
| API-02 | UC-002, UC-003; AC-004 | `No user sequence` | do the head's tests still catch the designer's faults | Temporary Probe | put M1-M4 and R1-R6 of SD-05 into the source one at a time, run the named test files, restore | 3 of the test files changed after SD-05; a mutation is not kept |
| API-03 | UC-002, UC-003; AC-002 | `UC-003, as written` | built server: a registered local package, files and folders changed on disk | Temporary Probe | import the package, edit, add, remove definitions, move the package folder away and back; read over GraphQL; base and head | compares the built servers; the suites run in-process or head only |
| API-04 | UC-004; AC-002 | `UC-004, as written` | built server: broken `org.md` and `org-config.json` in a package, listed with the reason | Temporary Probe | break, read, fix; base and head | same |
| API-05 | UC-004; AC-002 | `Passed` | built server: an AgentOrg save the server refuses, through its GraphQL API | Temporary Probe | create and update with a blank name; compare the Org folders before and after; delete; base and head | no test asserts the client's code |
| API-06 | all; AC-003 | `No user sequence` | cycle check and repository gates on the evidence commit | Existing Test | `check:module-cycles --ticket`, secrets, hygiene, licensing, test catalog | TESTING.md |

- Test progress log needed: `Yes`

### Reality Checks

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts | Result | For `Drop` |
| --- | --- | --- | --- | --- | --- | --- |
| API-05 | A client sends an AgentOrg save with a blank name; the server refuses it | No current form of the product: the web form refuses a blank name before sending (`AgentOrgExperience.vue:468`) and it generates member names, so only a direct API request reaches this refusal. UC-004 and AC-002 name it: the refusal keeps its code and message and writes nothing to the Org | 0 | nothing is held or delayed; the request is one call | `Passed` (the requirements name it) | |

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? |
| --- | --- | --- | --- |
| live GitHub package import | needs GitHub; the change does not edit it | none from this change | No |
| web and desktop | no web code or wire shape changes; web typecheck reused | none | No |

## Ambiguities Or Reroute Triggers

None. Follow-up FU-003 says the Org form sends an empty name; the form at this head does not (see the Reality Checks row).

## Investigation Decision

- Proceed: `Yes`. Durable coverage changed: `No`. Reroute before execution: `No`.
