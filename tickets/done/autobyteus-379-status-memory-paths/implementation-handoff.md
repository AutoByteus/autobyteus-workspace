# Implementation Handoff: autobyteus-379

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: architecture review not selected (`Small` + `Low`, direct route).
- Requirements doc: `requirements-doc.md` (`SR-001`, approved)
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md`
- Design spec: `design-spec.md`
- Supplemental task artifacts: none
- Design review report / architecture review revision record: `N/A — not applicable`
- Triggering rework report: `N/A`

All in `tickets/in-progress/autobyteus-379-status-memory-paths/`.

## Current Implementation Summary

`get_agent_status` now also says where each delegated agent's memory is. Each single agent and each Team member can
hold `episodic_catalog`, `semantic_memory_folder` and `work_journal_folder` (absolute paths in the run's own memory
home); a field is left out when nothing is there; the Team itself has none. The tool's description ends with the fixed
added text. `reason` and `waiting_for_user` are as before.

- Implementation cycle: `Initial`
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-001`
- Related solution revision IDs: `SR-001`
- Related architecture-review / code-review / API/E2E / delivery revision IDs: `N/A`
- Triggering finding IDs: `N/A`
- Branch: `codex/autobyteus-379-status-memory-paths`, base `origin/personal` at `ab1bd81e79` (unchanged on the last fetch,
  2027-01-01). Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-379-status-memory-paths`
- Code commits: `0a303a1e14` (the change), `84d676230a` (built-server expectations), `8a1c74a92a` (removal of one unread
  type; the final runtime code), `bcf7c20f50` (the built-server suite renamed; test file only). Documents and evidence
  are committed after them.

## Routing Classification (Mandatory)

- Task size: `Small`
- Architecture risk: `Low`
- Design classification section: `design-spec.md`, Task Size And Architectural Risk
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale: four existing source files (all under 500 non-blank lines, largest change 48 lines), no new
  module dependency, no stored data, access rule, start or stop behavior touched. The escalation triggers (a new module
  dependency, wider access, a change to another tool) did not occur.
- Selected route: `Direct API/E2E`
- Lightweight implementation self-review completed for the direct route: `Yes`
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | Paths of a live delegated agent | `DelegatedAgentStatus.read` → the live run's `config` → `AgentMemoryLocationService.memoryPathsOf` | Done |
| UC-002 | Paths per Team member | → `listTeamMemberLocations` (one read of the stored tree), matched by run ID → `memoryPathsOf` per member | Done |
| UC-003 | The same when stopped and after a restart | Single: saved metadata; Team: the stored tree. Nothing is started | Done |
| UC-004 | A place that is not there is left out | `episodicCatalogOfRun`, and `folderIfThere` for the two folders | Done |
| UC-005 | Refusals unchanged, no path | `DelegatedRunResolver.ownRun` runs before any lookup (unchanged) | Preserved |
| UC-006 | An application run's paths are in its home | The run's folder gives the home (`MemoryHomes.ofPath`); a member's folder comes from the home-aware layout | Done; proven by unit cases only, as AC-004 asks |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

Under `autobyteus-server-ts/`:

- `src/agent-collaboration/execution/task/delegated-agent-status.ts`: one source per agent for `reason` and paths.
- `src/agent-memory/services/agent-memory-location-service.ts`: `listTeamMemberLocations`, `memoryPathsOf`.
- `src/agent-memory/domain/agent-memory-location.ts`: `AgentMemoryPaths`.
- `src/agent-tools/delegated-agents/agent-status-contract.ts`: the added description text.
- `docs/modules/agent_tools.md`, `run_events.md`, and one sentence in `agent_episodic_catalog.md` (the catalog lookup
  has a second caller).

## Important Assumptions

- A delegated run's memory folder is the one its live config or its saved metadata names (the metadata store takes it
  from where the record lies).

## Known Risks

- FU-001 (`follow-ups.md`, not urgent): a failed turn on an external runtime leaves no Work Journal, so a run whose only
  turn failed has no `work_journal_folder` while its raw traces exist. That is the approved "left out when nothing is
  there"; the delegator of a failed run may expect a journal.
- A journal is written after a turn that was completed or interrupted, and after a compaction; the catalog follows some
  seconds after a journal of that definition changed. Until then the field is left out.
- A Team's status now reads its stored tree on every call; before, only when a member was stopped or in error.
- A catalog that can't be checked logs `EPISODIC_CATALOG_NOT_TOLD`, not `AGENT_MEMORY_PATH_NOT_TOLD`: the design uses
  `episodicCatalogOfRun` and leaves it unchanged, and that lookup has its own warning. The two folders log the new code.
- A Team's answer grows by about 2,000 characters (DEC-003).

## Task Design Health Assessment Implementation Check

- Reviewed change posture: Feature
- Reviewed root-cause classification: `No Design Issue Found`
- Reviewed refactor decision: `No Refactor Needed`
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`
- Evidence / notes: the location service already composes run folders; the status service already adds details per agent.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed: `Yes`. The unread union `AgentMemoryLocation` in a touched file is
  gone; `listRootAgentMemoryDirs` keeps its other users (IMP-10)
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight: `Yes`
- Canonical shared design guidance was reapplied: `Yes`
- Deviations from a design principle: `None`
- Changed source implementation files stayed within size guardrails: `Yes`

## Persisted Data Transition Check

- Approved decision: `Not Affected` (`design-spec.md`, Data Contract; Persisted Data). No stored data is written or changed.

## Environment Or Dependency Notes

- `pnpm install --frozen-lockfile` was run in the worktree; no dependency changed. The untracked `dist/` that the
  server build leaves in the two application SDK packages was removed after the last run: build the server before
  running the built-server suite.
- The branch is not pushed. The two Solution Designer commits on it (`4a3ed352ca`, `395c29c781`) carry git's guessed
  author address, which holds this computer's name, and the repository is public. Their author and committer should be
  set to a `@localhost` address before the first push. My commits already are.

## Test Impact Plan

Written before the first source edit. The built-server suite has since been renamed (Group Evaluation); the rows use
its new name.

Picked groups:

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `collaboration` | `delegated-agent-status.ts` and the status tool's description | 3 (the answer's shape grows); 1 (a constructor input of `DelegatedAgentStatus` changes) |
| `memory` | Two methods and one type in `agent-memory` | — |
| `others` | Runs on every ticket | — |

Unaffected areas: every other group. Kinds 2 and 8 do not apply: no tool is added or taken from any run and no prompt changes; only one tool's description grows. Kinds 4, 6, 9 and 10 do not apply: no status value, stored data, startup order or runtime availability changes. `agent-memory` gains methods only, so its other users (`server-lifecycle`, `agent-runs`, `teams`, `runtime-accounts`) call unchanged code.

Search (all tests, gated files included):

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| The tool and its answer | `get_agent_status` | `delegated-agent-tools.test.ts`, `delegated-agent-status-built-server.e2e.test.ts`, `delegated-copy-model-change.e2e.test.ts`, `platform-tool-converters.test.ts`, `mobile-request-cases.mjs`, `mobile-shell-probe.mjs` |
| `DelegatedAgentStatus` (constructor input) | `DelegatedAgentStatus` | `delegated-agent-tools.test.ts` |
| The description's old words | `Starts nothing`, `you may remind the user` | `delegated-agent-status-built-server.e2e.test.ts` |
| `AgentMemoryLocationService` | `AgentMemoryLocationService`, `listRootAgentMemoryDirs` | `agent-memory-location-service.test.ts`, `run-status-agents.test.ts`, `status-carriers.test.ts`, `agent-team-run-manager.integration.test.ts`, `runtime-account-switch-agents.e2e.test.ts`, `application-framework-boundaries.test.ts` |

Coverage decisions:

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `tests/unit/agent-tools/delegated-agents/delegated-agent-tools.test.ts` | `collaboration` | `Needs Update` + `Add` | AC-001, 003, 005, 006, 007 | Its fake supplies `listRootAgentMemoryDirs`; "an idle one is not looked up" pins the old lookup; add paths, left-out fields, refusals without a path, the description natively and over MCP |
| `tests/unit/agent-memory/agent-memory-location-service.test.ts` | `memory` | `Add` | AC-003, AC-004, UC-004 | `memoryPathsOf` and `listTeamMemberLocations`: all there, each missing, unreadable and logged, an application's home, nothing created |
| `tests/e2e/agent-collaboration/delegated-agent-status-built-server.e2e.test.ts` | `collaboration` | `Needs Update` + `Add` | AC-001, 002, 007, UC-004 | Exact answers gain the paths; its description literal is older than the current text; add one case: each path opens and the journal is the run's own, and a first turn has no journal |
| `tests/e2e/projects/projects/delegated-copy-model-change.e2e.test.ts` | `projects` | `Still Valid` | — | Matches parts of the answer only; its refusals assert no `status` |
| `autobyteus-web/tests/e2e/user-action-requests/mobile-request-cases.mjs` | `user-action-requests` | `Still Valid` | — | Reads `name`, `status`, `waiting_for_user` |
| `autobyteus-web/tests/e2e/phone/mobile-shell-probe.mjs` | `phone` | `Still Valid` | — | Only lists the tool's name in a definition |
| `tests/agent-work-journal/rendering/work-journal/platform-tool-converters.test.ts` | `work-journal` | `Still Valid` | — | The journal line uses the target's name only; the design leaves it |
| `run-status-agents.test.ts`, `status-carriers.test.ts`, `agent-team-run-manager.integration.test.ts`, `runtime-account-switch-agents.e2e.test.ts` | `server-lifecycle`, `agent-runs`, `teams`, `runtime-accounts` | `Still Valid` | — | They call `listRootAgentMemoryDirs` / `resolveRootAgentMemoryDir` or construct the service; none of these change |
| `tests/architecture/others/application-framework-boundaries.test.ts` | `others` | `Still Valid` | — | Names the service as a process owner; run with `others` |

- Selected to run: the picked groups' server unit and integration files (IMP-05); the built-server suite (IMP-12);
  the delegated-copy file, a search hit (IMP-09); the other layers of `others` (IMP-14 to IMP-18) and the repository
  gates (IMP-06, IMP-07, IMP-08, IMP-13).

### Group Evaluation

| Group | Test Files Before → After | Answer | Reason |
| --- | --- | --- | --- |
| `collaboration` | 159 → 159 | Still one feature; one file renamed | The changed unit file and suite prove what a delegator reads and does about a delegated run. The suite was `delegated-agent-failure-reason-built-server`; it now checks the whole status answer, so it is `delegated-agent-status-built-server` (evidence variable `DELEGATED_STATUS_E2E_EVIDENCE_DIR`) |
| `memory` | 83 → 83 | Still one feature | Cases added to the location service's own file; memory places belong to agent memory |

## Checks Run

All on macOS (Darwin 25.6.0 arm64), Node 22.23.1, pnpm 10.28.2, under `env -i`, with the machine's load between 25 and 58.
Evidence files are in `evidence/`. `bcf7c20f50` differs from `8a1c74a92a` only by the suite's new name and its evidence
variable, so results on `8a1c74a92a` stand.

| Check ID | Command Or Steps | Commit Tested | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- |
| BASE | The built-server suite (then named `…failure-reason…`) on the unchanged base code, after a server build | `395c29c781` | base | — | `Fail` (2 of 10): already red on base | `BASE-e2e-delegated-status.log` | `2 failed \| 8 passed (10)`: DSR-E2E-001 and -009 compare a description literal older than the current text |
| IMP-02 | The built-server suite, first run with the change | `0a303a1e14` | server `dist`, the suite | AC-001, 002, 007 | `Fail` (9 of 11): my cases waited for a journal after failed turns | `IMP-02-e2e-delegated-status.log` | `9 failed \| 2 passed (11)`; led to FU-001 and to `84d676230a` |
| IMP-05 | `vitest run --maxWorkers=2` on the picked groups' server unit and integration files | `8a1c74a92a` | server source, the two changed unit files | AC-001, 003–007 | `Pass` | `IMP-05-groups-server.log`, `IMP-05-groups-server-files.txt` | `195 passed (195)`, `1576 passed (1576)` |
| IMP-06 | `check:test-catalog`, licensing, artifact hygiene, the three web guards, `git diff --check` | `8a1c74a92a` | repository | — | `Pass` | `IMP-06-gates.log` | `3826 test files in 83 groups, 775 folder lines; OK` |
| IMP-07 | `pnpm check:module-cycles --ticket` | `8a1c74a92a` | module graph | — | `Pass` | `IMP-07-module-cycles.log` | `new reciprocal folder pairs: 0`, `review: no finding` |
| IMP-08 | `pnpm -C autobyteus-web typecheck` (heap 12 GB) | `8a1c74a92a` | web, cross-package tests | — | `Pass` | `IMP-08-typecheck-web.log` | `production errors: 0; test-file errors: 84 in 34 files (baseline 84 in 34 files)` |
| IMP-09 | `delegated-copy-model-change.e2e.test.ts` with `RUN_AGY_FAILURE_E2E=1` and the scripted AGY CLI | `8a1c74a92a` | status of live and stopped delegated copies, its refusals, in a running server | AC-005, REQ-005 | `Pass` | `IMP-09-e2e-copy-model-change.log` | `20 passed (20)` |
| IMP-10 | `unread-names.py` and `tsc --noUnusedLocals --noUnusedParameters` on the build and test projects | `8a1c74a92a` | the 4 changed source and 3 changed test files | Core Principle 17 | `Pass` | `IMP-10-unread-names.log` | `in changed files: 0` for both projects (control: 35 and 224 findings elsewhere) |
| IMP-11 | `pnpm -C autobyteus-server-ts build` | `bcf7c20f50` | server | — | `Pass` | `IMP-11-server-build.log` | `exit 0` |
| IMP-12 | The built-server suite (scripted Codex, fake LM Studio, scripted AGY CLI) | `bcf7c20f50` | server `dist`, `autobyteus-server-ts/tests/e2e/agent-collaboration/delegated-agent-status-built-server.e2e.test.ts` | AC-001, 002, 007, UC-004 | `Pass` | `IMP-12-e2e-delegated-status.log`, `IMP-12-status-answers.json` | `11 passed (11)` |
| IMP-13 | `pnpm -C autobyteus-server-ts typecheck` | `bcf7c20f50` | server source and tests | — | `Pass` | `IMP-13-typecheck-server.log` | `production errors: 0; test-file errors: 711 in 242 files (baseline 711 in 242 files)` |
| IMP-14 | `pnpm test:conversation-order` | `bcf7c20f50` | server modules the harness imports, web conversation views | — | `Pass` | `IMP-14-conversation-order.log` | `85 passed (85)` |
| IMP-15 | `pnpm test:native-input-history` | `bcf7c20f50` | native history to web | — | `Pass` | `IMP-15-native-input-history.log` | `2 passed (2)` |
| IMP-16 | `test:nuxt scripts/__tests__/others tests/integration/others` in `autobyteus-web` | `bcf7c20f50` | repository-wide web guards | — | `Pass` | `IMP-16-others-web-specs.log` | `18 passed (18)` |
| IMP-17 | `node --test` on the module-cycle and test-catalog script tests | `bcf7c20f50` | `scripts/` | — | `Pass` | `IMP-17-others-scripts.log` | `# pass 116`, `# fail 0` |
| IMP-18 | `vitest run tests/unit/others` in `autobyteus-ts` | `bcf7c20f50` | `autobyteus-ts` test setup | — | `Pass` | `IMP-18-others-core-setup.log` | `4 passed (4)` |

- Base merged this round: `No` (`origin/personal` still at `ab1bd81e79` on the last fetch, 2027-01-01).
- Not run, and why (left to API/E2E):
  - Live runtimes and real providers.
  - An application-owned run on a built server: AC-004 is proven by unit cases, as it asks.
  - Windows and Linux.
  - Web specs and browser probes of `collaboration` and `memory`, and the `others` probe module `native-video-node.mjs`:
    no web source, GraphQL schema or contract changed.
  - The other server E2E files of `collaboration` and `memory`: none names `get_agent_status` (the two server E2E files
    that do are IMP-09 and IMP-12).
  - The whole server unit suite: only the picked groups' files.

## Frontend Rendered-Result Check

`Not Applicable`: server-only change. No screen reads `get_agent_status`; its answer and description go to agents.

## Downstream Coverage Hints / Suggested Scenarios

- A delegator on a real runtime reads the status of an agent and a Team that finished a turn, then opens the three paths.
  Reason: the built-server suite proves this with a scripted Codex, a fake LM Studio and a scripted AGY CLI only.
- A path passed on to a second agent that reads it. Reason: it is the use the request names (an agent that evaluates a
  run). Which files an agent may open is out of scope and was not changed.
- The first status after a delegated agent's first finished turn: the journal is there at once, the catalog some seconds
  later. Reason: a delegator reads the status as soon as its agent reports back.

## API / E2E / Executable Coverage Investigation And Execution Still Required

- The independent group pick and the coverage investigation, and the API/E2E verdict.
- Live runtimes (Claude, Codex, Antigravity, Grok, native with a real provider): none was run.
- An application-owned run on a built server: proven by unit cases only (AC-004).
- Windows and Linux: not run. The change composes paths with `path.join` and the existing layout owners.
