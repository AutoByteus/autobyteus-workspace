# API/E2E Coverage Investigation · autobyteus-158 `refused-definition-saves`

## Investigation Meta

- Requirements Doc: [requirements-doc.md](requirements-doc.md) (Approved, SR-001)
- Investigation Notes: [investigation-notes.md](investigation-notes.md) (F1–F10)
- Solution Revision Record: [solution-revision-record.md](solution-revision-record.md)
- Design Spec: [design-spec.md](design-spec.md)
- Supplemental Task Artifacts: `evidence/SD-01`, `evidence/SD-02`, [follow-ups.md](follow-ups.md)
- Design Review Report, Architecture Review Revision Record: `N/A — not applicable` (direct route)
- Implementation Handoff: [implementation-handoff.md](implementation-handoff.md); Implementation Revision Record: [implementation-revision-record.md](implementation-revision-record.md) (IR-001)
- Code Review Report and Revision Record: `N/A — not applicable` (direct route)
- API/E2E Revision Record: [api-e2e-revision-record.md](api-e2e-revision-record.md), `API-REV-001` after the first result
- Current Investigation Round: 1
- Trigger: implementation handoff, IR-001 (Small / Low, direct)
- Commit under test: `ab10965e4e` (source and tests last changed at `44b1a518ce`); base `1afe212b18`

## Current Requirement And Design Basis

A refused create or update of an AgentOrg or Team leaves no folder (REQ-001). A save while the definition's own file is broken or missing is refused with the file and reason, under the load issue's code, not a revision conflict (REQ-002). Nothing is overwritten; a readable but changed definition is still a conflict; valid and personal-only saves are unchanged (REQ-003). Mechanism: `DefinitionPackageTransaction.commit` removes its staging folder on any failure before the journal; both definition services pass a refused `fileStore.update` to the new `refuseDefinitionSave`.

## Supported Scenarios And Real Usage

- Designer use cases covered: UC-001 to UC-006.
- Real-use scenarios added from investigating the implemented behavior: the user fixes the named file and saves the same draft again (API-02, API-04); the web reloads its list because the refusal re-reads the folder, while the error is on screen (API-04).
- Scenarios that fit no listed use case: `None`.
- Rejected by the designer, not tested: saving an AgentOrg that has been broken since the node started.

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001, UC-002 refused create/update | Changed | AC-001 to AC-003, SD-01 | Durable unit (implementer); built server with watcher (API-01) |
| UC-003 save while a file is broken | Changed | AC-004, F4, F7 | Built server (API-02), web edit pages (API-04), durable GraphQL case (API-05) |
| UC-004 readable changed files | Passing through | AC-005 | Same as base on the built server (API-02, API-03) |
| UC-005 valid save | Passing through | AC-006 | Existing suites (IMP-06), API-03 |
| UC-006 personal-only save | Passing through | AC-006 | Unit case (implementer), built server (API-03) |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | folder write; two services; new refusal function | new unit file, 16 cases; 92 server files (IMP-06) | none known | — |
| API / transport / contract | Yes | `message`, `extensions.code` of the two update mutations | Team conflict code is pinned by e2e; no test sends a broken-file save through GraphQL | resolver mapping of the new error | built server GraphQL |
| Frontend component / state | No web file | the web shows the server's message | none for this message | list reload could reset the edit form and drop the message | browser run |
| Browser integration / user journey | Yes (UC-003) | Org and Team edit pages | none | as above; readability of a long path | browser run |
| Desktop renderer / shell | No | — | — | — | — |
| Authentication / session / permissions | No | — | read-only folder cases (IMP-15) | — | — |
| Process / lifecycle | Yes | staging folder appears briefly in a watched folder | unit tests run without a watcher | a watcher reaction that leaves a stale broken entry | built server |
| Persisted-data transition | No (`Not Affected`) | — | — | — | — |
| Worker / queue / distributed, external integration | No | — | — | — | — |

## Project Execution Discovery

- Assigned task worktree: `/home/autobyteus/workspace/.codex/worktrees/refused-definition-saves`
- Project type and runtime stack: pnpm monorepo; Node 22 server (`autobyteus-server-ts`), Nuxt web (`autobyteus-web`), Linux aarch64
- Project testing guideline: `TESTING.md` (with `TEST-CATALOG.md`), repository root
- Conflicting, missing, or unclear project instructions: none
- Changed build-input paths (`git diff --name-only 1afe212b18...HEAD`): `None` (no manifest, lockfile, config or generated file)
- Required environment variables or secrets available: `N/A` (no provider is called)

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `AGENTS.md`, `TESTING.md`, `TEST-CATALOG.md` | project rules | e2e under `env -i`; both typechecks for any TypeScript change; never the user's node |
| `test-support/live-e2e/test-runtime-bootstrap.mjs` | start a built test server | owner credential, own data folder, loopback port |
| `autobyteus-web/tests/e2e/agent-definitions/definition-avatars-probe.mjs`, `tests/e2e/fixtures/probe-node-access.mjs` | real stack for a browser probe | backend from `dist` with `AUTOBYTEUS_ALLOWED_ORIGINS`, `nuxi dev`, `attachToBrowserContext`, `/usr/bin/chromium` |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Server build | `autobyteus-server-ts` | `pnpm -C autobyteus-server-ts build` | about 35 s | exit 0 | — |
| Built test server | `autobyteus-server-ts` | `startBuiltTestServer` / `node dist/app.js` | data under `tests/.tmp/api158-*` | `/rest/health` | SIGTERM by the probe |
| Nuxt dev (API-04) | `autobyteus-web` | `pnpm exec nuxi dev --host 127.0.0.1 --port <free>` | one at a time | `waitForDevServerReady` | process group killed by the probe |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Definitions | GraphQL create mutations; a small local package written by the probe | test-owned data folders only | removed after the run; evidence kept |

## Independent Group Pick

Not independent this round: I had read the handoff's Test Impact Plan with the rest of the package before picking. The pick below is derived from the catalog's `Code:` lines and its "Changes that reach other features".

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `team-org-definitions` | `agent-team-definition`, `agent-org-definition`, `collaboration-definition-admission` changed | 3 (a refusal and its code replaced) |
| `agent-packages` | new file in `agent-package-definitions` | — |
| `others` | every ticket | — |

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| `team-org-definitions` | Both | reuses IMP-06; adds two GraphQL e2e cases (API-05) and runs that file |
| `agent-packages` | Both | reuses IMP-06 |
| `others` | Both | reuses IMP-07 to IMP-12; reruns the cheap gates after my test change (API-06) |

### Group Evaluation

Filled in the execution report's round, after the cases ran (below).

| Group | Test Files Now | Your Answer | Reason | The Plan's Answer | Where They Differ |
| --- | --- | --- | --- | --- | --- |
| `team-org-definitions` | 45 | Still one feature | Listed the 45 files of its folders: definition files and their services, what a save or a start is refused for, the tools a Team definition gives its members, the team and org pages. TDG-007 and TDG-008, added to an existing file, are save refusals. | Still one feature | None |

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `tests/unit/collaboration-definition-admission/refused-definition-saves.test.ts` | nothing left; broken/missing file named; conflict kept; package personal-only save | AC-001, 002, 004 to 006 | Still Valid | 16/16, 14 fail on base (IMP-14, IMP-01) | reuse |
| `tests/unit/collaboration-definition-admission/registered-package-definition-writes.test.ts` | writer's links, package Team save and conflict | REQ-003 | Still Valid | IMP-06 | reuse |
| `tests/e2e/agent-team-definitions/agent-team-definitions-graphql.e2e.test.ts` | Team/Org GraphQL contract, stale conflict code | UC-004, UC-005 | Still Valid; add a case | IMP-06 | API-05 |
| `tests/e2e/agent-team-definitions/registered-package-definition-edit.e2e.test.ts` | package saves, conflict, read-only refusal | UC-004 to UC-006 | Still Valid | IMP-06 | reuse |

## Planned Cases

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| REU-01 | AC-001, 002, 004, 005, 006 | No user sequence | unit | Reused | IMP-01, IMP-14, IMP-15 | source unchanged since; only the new test file moved on, and IMP-14 ran its last commit |
| REU-02 | UC-004 to UC-006 | No user sequence | server suites, harnesses | Reused | IMP-06 to IMP-11 | code they exercise is unchanged since `38832d2c55` |
| API-01 | UC-001, UC-002 · AC-003 | UC-*, as written | built server, GraphQL, watcher, change feed | Temporary Probe | refused create and update, Org and Team; follow the feed as the web does; settle; `definitionProblems`, lists, disk; head and base | a watcher journey on a built server; the disk contract is already durable |
| API-02 | UC-003, UC-004 · AC-004 | Passed | built server, GraphQL | Temporary Probe | break or remove `.md` / config, save at once and after the list reports it; then fix and save; head and base | same, both kinds; the code contract becomes durable in API-05 |
| API-03 | UC-004 to UC-006 · AC-005, AC-006 | UC-*, as written | built server, GraphQL, package files | Temporary Probe | valid create/update/delete; package personal-only save while broken; named refusal of a package file; head and base | pass-through proof against the base |
| API-04 | UC-003 | UC-*, as written | web Org and Team edit pages | Temporary Probe | edit, break the file, Save; read the message and the draft after the list reload; fix, Save | rendering of a server message; no web file changes |
| API-05 | AC-003, AC-004 | UC-*, as written | GraphQL contract | Durable | TDG-007 (AC-003) and TDG-008 (AC-004) in `agent-team-definitions-graphql.e2e.test.ts`; control on base source | no test pins the Org save's code or a broken-file save through GraphQL |
| API-06 | all | No user sequence | gates | Existing Test | both typechecks, cycle check, test catalog, secrets, hygiene, licensing on the committed head | after my test change |

- Test progress log needed: `Yes`

### Reality Checks

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts | Result | For `Drop` |
| --- | --- | --- | --- | --- | --- | --- |
| API-02 | A definition is open for editing; one of its files is damaged or removed on disk (a hand edit, an agent's edit, a git change); the user or an API client saves; the file is repaired; the same draft is saved again | The user who edits files and uses the app; the repair and the second Save follow from the message | 0 for a save after the app has noticed the break. 1 for the save-at-once variant (within the watcher's quiet window, or with the watcher unavailable); the design names it (F7) | nothing held or delayed; the probe writes the file, then calls the mutation | Passed | |

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| API-05 | `autobyteus-server-ts/tests/e2e/agent-team-definitions/agent-team-definitions-graphql.e2e.test.ts` (TDG-007, TDG-008; one case per criterion, so each fails on the base for its own reason) | the requirement speaks of the GraphQL refusal (`extensions.code`, message); the unit tests stop at the services |

## Live Environment And Fixture Plan

- Startup order: build server; probe starts its own server; for API-04 also `nuxi dev`, then Chromium.
- Environment: `env -i`, scratch `HOME` and `TMPDIR` under `/var/tmp/api158`; base control = a copy of `dist` with the three changed service and writer files compiled from `1afe212b18`, bind-mounted in a private mount namespace.
- Evidence: probe JSON lines (head and base), screenshots and DOM text for API-04, test output.
- Cleanup: the probes' servers and data folders; nothing of the user's.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| Desktop shell, phone | no web file changes; phone has no definition editing | none from this change | No | — |
| File events on macOS and Windows | Linux machine | watcher behaviour is not changed by this ticket | No | — |

## Ambiguities Or Reroute Triggers

None.

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Moved / Removed: `Yes` (two e2e cases added)
- Reroute Required Before Validation Execution: `No`
