# API/E2E Coverage Investigation · autobyteus-150 (Task 98 Round 34) `dead-exports-sweep-3`

## Investigation Meta

- Requirements Doc: [requirements-doc.md](requirements-doc.md) (Approved, SR-001 to SR-008)
- Investigation Notes: [investigation-notes.md](investigation-notes.md)
- Solution Revision Record: [solution-revision-record.md](solution-revision-record.md)
- Design Spec: [design-spec.md](design-spec.md)
- Supplemental Task Artifacts: [solution-handoff.md](solution-handoff.md), [follow-ups.md](follow-ups.md)
- Design Review Report: [design-review-report.md](design-review-report.md)
- Architecture Review Revision Record: [architecture-review-revision-record.md](architecture-review-revision-record.md)
- Implementation Handoff: [implementation-handoff.md](implementation-handoff.md)
- Implementation Revision Record: [implementation-revision-record.md](implementation-revision-record.md) (IR-002)
- Code Review Report: [code-review-report.md](code-review-report.md) (CRR-002, Pass)
- Code Review Revision Record: [code-review-revision-record.md](code-review-revision-record.md)
- Delivery Revision Record / Revision IDs: N/A
- API/E2E Revision Record: [api-e2e-revision-record.md](api-e2e-revision-record.md), current `API-REV-001`
- Current Investigation Round: 1
- Trigger: code review CRR-002 Pass, handed to API/E2E on 2026-12-22
- Prior Investigation Reviewed: none
- Latest Authoritative Investigation: this file

## Current Requirement And Design Basis

A behaviour-preserving removal of unused exports and members in `src/agent-definition`, `src/agent-team-definition`
and `src/skills` (25 source files, one of them in `src/agent-package-definitions`). Nothing the node does may change.
Two places are more than deletion: saving an agent inside a team still reads the team's `team.md` before writing
(REQ-004, AC-004), and GitHub skill add and update go through `inspectGitHubSkillSource` (inspect, then name check).
AC-001 to AC-003 are structural, emitted-JavaScript, typecheck and suite criteria.

## Supported Scenarios And Real Usage

- Designer use cases covered: UC-001, UC-002, UC-003.
- Real-use scenarios, each with its trigger:
  - UC-003: the user saves an edit to an agent inside a team (`updateAgentDefinition`), with `team.md` readable,
    malformed, unreadable or absent (the user's or a tool's own edit of the team folder).
  - UC-002: the user adds a GitHub skill source, updates it, adds a local skill folder, with and without name
    conflicts; the user's own runtime-default skill folder is one of the sources.
  - UC-002: the Agents, Teams and Orgs pages list and read shared, team-local, application-owned and Org-owned
    definitions; the user saves or deletes one; presses Reload after editing a Team folder.
  - UC-002: a running Org follows its definition; a running agent is told a skill changed after a source update.
- Scenarios that fit no listed use case: `None`.
- Rejected by the designer (not tested as behaviour): deleting a team-local agent (the service refuses it first;
  the journey only shows the refusal is the same on both builds).

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 module interfaces | Changed (structure) | E4, E5, E12, E15, E16 | Reuse the greps, scans, emitted-JS and cycle checks; compile base and head myself for the control build |
| UC-002 runtime behaviour | Passing through | E8, E10, E18, E20, E21 | Prove unchanged: same journey on a base build and on the candidate, plus the suites |
| UC-003 save an agent inside a team | Preserved | E17 | Prove every state of `team.md` before and after, and that the check would catch the lost read |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | definition providers, team source paths, skill service | IMP-26, IMP-27 | before/after for the readable and malformed `team.md` states (designer's probe was not kept) | Live API on the built server |
| API / transport / contract | Passing through | no GraphQL change; resolvers call the changed services | e2e suites in IMP-26 (in-process schema) | built server, real request path | Live API |
| Frontend component / state | No | no web source changed | IMP-30, IMP-31 | none | None |
| Browser integration / user journey | No | none | none needed | none | None |
| Authentication / session / permissions | No | none | none | none | None |
| Desktop renderer / web-equivalent UI | No | none | none | none | None |
| Desktop shell | No | none | none | none | None |
| Process / lifecycle | No | no startup or composition change | server build smoke (IMP-25) | built server start | covered by API-01 |
| Persisted-data transition | No | Not Affected (design) | none | none | None |
| Worker / queue / distributed | No | none | none | none | None |
| External integration | Passing through | GitHub HTTP through the skill source services | stubbed e2e (IMP-26) | built server with the same stub; real GitHub is not changed by this ticket | Live API, GitHub emulated |

## Project Execution Discovery

- Assigned task worktree: `/home/autobyteus/workspace/.codex/worktrees/dead-exports-sweep-3`, branch `codex/dead-exports-sweep-3`
- Project type: pnpm monorepo; Node server (TypeScript, GraphQL, built to `dist/`), Vitest
- Testing guideline: `TESTING.md` (root) and `TEST-CATALOG.md`; `autobyteus-server-ts/AGENTS.md`
- Conflicting, missing or unclear instructions: none for this change
- Changed build-input paths (TESTING.md "Fresh-start build" list against `git diff --name-only 08e2a74b86...HEAD`): `None`
- Secrets needed: N/A (no live provider case; no key read)

| Instruction Path | Authority | Learned |
| --- | --- | --- |
| `TESTING.md` | project | independent group pick first; `env -i` with scratch HOME/TMPDIR; one heavy job at a time, 2 workers; one run per case; conversation-order for changed transitive imports; cycle check on clean commits |
| `TEST-CATALOG.md` | project | groups and folders |
| `test-support/live-e2e/test-runtime-bootstrap.mjs` | project | start the built server on an owned runtime under `autobyteus-server-ts/tests/.tmp` |
| headers of the two scripted-AGY e2e files | project | `RUN_AGY_FAILURE_E2E=1`, `ANTIGRAVITY_CLI_COMMAND=<fixture>` |

| Component | Working Directory | Start | Notes | Readiness | Stop |
| --- | --- | --- | --- | --- | --- |
| Built server | `autobyteus-server-ts` | `startBuiltTestServer` | loopback port, owned runtime root | "Server listening" line | `stop()` then `removeOwnedTestRuntime` |
| Base control build | `autobyteus-server-ts/tests/.tmp/api150-build` | `tsc -p` on a copy of `src` with the 25 changed files at `08e2a74b86` | bind-mounted over `dist` only inside a private mount namespace | build marker read by the probe | delete the folder |
| Controlled GitHub | scratch | `--import` preload wrapping `fetch` | only github hosts; network is loopback only | preload line in the server log | ends with the server |

| Data Need | Mechanism | Safety | Cleanup |
| --- | --- | --- | --- |
| Agent, Team, Org folders; skill folders; repository archives | written by the probe in the owned runtime root and scratch HOME | synthetic; no user data | removed |
| Application package | copy of `applications/brief-studio/dist/importable-package` in scratch | the worktree copy is not written | removed |

## Existing Durable Coverage Inventory

| Path / Test | Assertion Or Intent | Related | Validity | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `tests/unit/agent-definition/team-local-agent-discovery.test.ts` (changed; new REQ-004 case) | owner values on the listed agent; unreadable `team.md` writes nothing | AC-004, AC-003 | Still Valid | IMP-26, IMP-32 | reuse |
| The other eight changed test files | same behaviour through the remaining members | AC-003 | Still Valid | IMP-26, IMP-27 | reuse |
| `github-agent-package-import.integration.test.ts` (changed, live-gated) | private-repository package import and remove | none of this change's behaviour | Still Valid, not executed | IMP-23 type check | see Not Tested |
| `tests/e2e/skills/github-skill-sources-graphql.e2e.test.ts`, `tests/unit/skills/github/*` | add, update, self-exclusion, conflicts | UC-002 | Still Valid | IMP-26, IMP-27 | reuse |
| `tests/unit/agent-memory/memory-group-members.test.ts`, `application-launch-team-scope-projection.test.ts`, `tests/unit/agent-org-definition/` | callers of member resolution; Org definitions | UC-002 | Still Valid, not in the implementer's lists | group search | run (API-02) |
| `tests/e2e/agent-org-runs/org-follows-definition.e2e.test.ts` | a running Org follows definition edits | UC-002 | Still Valid, not run before | built server | run (API-03) |
| `tests/e2e/runtime/antigravity-runtime/agy-skill-update-notice-roots.e2e.test.ts` | GitHub source import and update reach running agents | UC-002 | Still Valid, not run before | real server boundary | run (API-04) |
| `tests/unit/update-notifications/update-pass*.test.ts`, `agent-runtime-update-automation.test.ts` | automatic updates, with `updateGitHubSkillSource` mocked | UC-002 | Out Of Scope | the changed method is the mock | none |

## Planned Cases

Union of my group pick and the handoff's Test Impact Plan. API-01 started (17:30Z) before this table was written; the
group pick below it was written before any execution.

| Case ID | UC / Criteria | Boundary | Kind | Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| REU-IMP-20, 21, 22 | UC-001, AC-001, AC-002 | source, emitted JS, module graph | Reused | IMP-20, IMP-21, IMP-22 | same source as `c43540ed21` |
| REU-IMP-23, 24, 25, 30 | UC-002, AC-003 | typecheck, build | Reused | IMP-23, IMP-24, IMP-25, IMP-30 | same source; `dist` checked against my own compile |
| REU-IMP-26, 27, 29 | UC-002, UC-003, AC-003, AC-004 | suites | Reused | IMP-26, IMP-27, IMP-29 | same source and tests |
| REU-IMP-28, 31, 33, 10, 13, 14 | every ticket | gates, `others` | Reused | IMP-28, IMP-31, IMP-33, IMP-10, IMP-13, IMP-14 | same commit, or code they exercise untouched |
| REU-IMP-32 | AC-004 | the new case is sensitive | Reused | IMP-32 | same commit |
| API-01 | UC-002, UC-003, AC-002, AC-004, REQ-002, REQ-004 | built server GraphQL, before and after | Temporary Probe | same journey on the candidate, a base build and a mutant without the `team.md` read | a base build cannot be a durable test; REQ-004's unreadable state already has a durable case |
| API-02 | UC-002, AC-003 | unit | Existing Test | vitest on the three extra unit paths | not in the implementer's lists |
| API-03 | UC-002 | built server, scripted AGY | Existing Test | `org-follows-definition.e2e` | not run before |
| API-04 | UC-002 | server boundary, scripted AGY, controlled GitHub | Existing Test | `agy-skill-update-notice-roots.e2e` | not run before; adds and updates a GitHub source for running agents |
| API-05 | UC-001 | incoming base | Temporary Probe | fetch; search incoming commits for removed names | handoff's target-drift risk |
| API-06 | AC-001, REQ-003 | repository gates on the evidence commit | Existing Test | cycle check, catalog, licensing, hygiene, secrets | TESTING.md gates (added during the run) |
| API-07 | UC-002, AC-002 | built server, broken definition files | Temporary Probe | same broken files on both builds | added during the run: API-01 had no broken `agent.md`; the parse errors lost a field |

- Test progress log needed: `Yes`

## Durable Coverage To Add

None. The one new behaviour guard (unreadable `team.md`) has its case; readable and malformed states are unchanged
behaviour already proven here before and after.

## Durable Coverage To Update

None.

## Durable Coverage To Remove

None by API/E2E. The one removed case (`getSkills`) is the implementation's, approved in DEC-006.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Follow-Up |
| --- | --- | --- | --- | --- |
| `github-agent-package-import.integration.test.ts` (and six other live-gated files IMP-26 skipped) | need live GitHub or provider access; the changed line only drops a second reload after `AgentDefinitionService`'s reload of the same store | negligible: type-checked; the same pair of calls is exercised in four e2e files in IMP-26 | No | none |
| Real GitHub and real provider runtimes | this change does not alter a request, response or provider input | negligible | No | none |

## Ambiguities Or Reroute Triggers

None.

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-resident durable coverage added, updated or removed: `No`
- Reroute required before execution: `No`

## Independent Group Pick

Written 2026-12-22 from requirements-doc.md, design-spec.md, the diff `08e2a74b86..c7bf5cc295` and TEST-CATALOG.md,
**before** reading the implementation handoff's Test Impact Plan (TESTING.md "Using the test catalog").
S = `autobyteus-server-ts`.

| Group | Why the change reaches it |
| --- | --- |
| `agent-definitions` | `S/src/agent-definition`: source paths lose the ownership fields, team-local discovery and application-owned source lose one field each, parser errors lose `filePath` |
| `teams` | `S/src/agent-team-definition`: source paths lose `localTeamId`, the Team service loses its full reload, member resolution loses `ownerApplicationId`, dead validator removed |
| `skills` | `S/src/skills`: `inspectSkillSource` becomes `inspectGitHubSkillSource` (add and update of a GitHub source), name check returns `void`, two getters removed |
| `agent-packages` | `agent-org-folder-reader.ts` builds the Org-owned Team source; the Reload buttons and package changes reload through `AgentDefinitionService` only |
| `orgs` | Org-owned Team source paths (`findTeamSourcePaths`, Org folder reader) |
| `updates` | Automatic updates call `updateGitHubSkillSource`, which uses the renamed method |
| `extensions`, `node-access` (integration catalog only) | GitHub integrations add and update skill sources through the same two methods |
| `memory` (`memory-group-members` cases), `app-config` (launch baseline, runtime readiness) | Callers of `buildScopedMemberResolutionContext`; one changed test file |
| `others` | Every ticket |

Not picked: runtime groups, `streaming`, `conversation-view`, `composer`, `run-*`, `compaction`, `token-usage`,
tools/MCP groups, `memory-sync`, `work-journal`, `collaboration` (no handoff or delivery code changed), `projects`,
`context-files`, `user-files`, explorer/workspace/terminal, `computers`, remote groups, `llm-providers`, `settings`,
`migrations`, `server-lifecycle` (no startup, storage, GraphQL or composition change), `phone`/`ios`/`android`,
desktop/web shell, gateway, `autobyteus-ts`, contracts, build-release: none of these reads a removed or renamed name
(repo-wide search), and no web source changed.

Search for removed and renamed names over all packages (outside `tickets/`): no test, web, `test-support`, script or
application file still uses `getLocalTeamIdFromSourcePaths`, `validateFlatTeamDefinition`, `getDisabledSkills`,
`inspectSkillSource`, or the Team service's `reloadAgentPackageDefinitions`. The web's `getSkills` is its own Pinia
getter. `localAgentId`/`localTeamId` elsewhere are the application-bundle identity's own names. The GraphQL
`reloadAgentPackageDefinitions` mutation (Reload on Agents, Teams and Orgs pages) calls `AgentDefinitionService`
only. Base check: `origin/personal` fetched now is `9e5503e2d7`, ticket records only since `08e2a74b86`.
