# API/E2E Coverage Investigation — autobyteus-379

## Investigation Meta

- Requirements Doc: `tickets/in-progress/autobyteus-379-status-memory-paths/requirements-doc.md`
- Investigation Notes: `.../investigation-notes.md`
- Solution Revision Record: `.../solution-revision-record.md` (SR-002: adds one beta release after the merge; behavior unchanged from SR-001)
- Design Spec: `.../design-spec.md`
- Supplemental Task Artifacts: `.../follow-ups.md` (FU-001)
- Design Review Report: `N/A — not applicable`
- Architecture Review Revision Record: `N/A — not applicable`
- Implementation Handoff: `.../implementation-handoff.md`
- Implementation Revision Record: `.../implementation-revision-record.md` (IR-001)
- Code Review Report: `N/A — not applicable` (direct route, `Small` + `Low`)
- Code Review Revision Record: `N/A — not applicable`
- Delivery Revision Record: `N/A`
- Relevant Delivery Revision IDs: `N/A`
- API/E2E Revision Record: `.../api-e2e-revision-record.md` (created after the first result)
- Current API/E2E Revision ID: `N/A`
- Current Investigation Round: 1
- Trigger: implementation engineer's handoff for direct API/E2E
- Prior Investigation Reviewed: `None` (first round)
- Latest Authoritative Investigation: this file

## Current Requirement And Design Basis

`get_agent_status` gives each single agent and each Team member up to three paths beside what it gave before:
`episodic_catalog`, `semantic_memory_folder`, `work_journal_folder` (REQ-001). A place that is not there, or can't
be checked, is left out; the second is logged (REQ-002). The paths are those of the run's own memory home
(REQ-003). The tool's description ends with an added text (REQ-004). Status, `reason`, `waiting_for_user`,
refusals and "starts nothing, writes nothing" stay (REQ-005). Acceptance criteria AC-001 to AC-007. SR-002 arrived
during execution (commit `f0cb191bd4`, documents only): REQ-006 / AC-008 / DEC-006 require one beta release after the
merge. AC-008 belongs to Delivery and changes nothing in this validation.

## Supported Scenarios And Real Usage

- Designer use cases covered: UC-001 to UC-006 (UC-005 preserved).
- Real-use scenarios added from investigating the implemented behavior: DSR-E2E-012 (a delegated Team whose
  members are its own local agents; falls under UC-002 and UC-003).
- Scenarios that fit no listed use case: `None`.
- Designer-rejected contrived scenarios: none recorded.

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 live agent reads paths | Changed | REQ-001, AC-001 | New fields proven on the built server |
| UC-002 live Team, per member | Changed | REQ-001, AC-001 | Same, each member |
| UC-003 stopped / after restart | Changed | REQ-001, AC-002 | Same paths; nothing started or written |
| UC-004 a place is missing | New | REQ-002, AC-003 | Omission and logging |
| UC-005 refusals | Passing through | REQ-005, AC-005 | Unchanged words, no path |
| UC-006 run in an application's home | Changed | REQ-003, AC-004 | Paths in that home (unit; see RC table) |
| Tool description (native, MCP) | Changed | REQ-004, AC-006 | Ends with the added text |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | `DelegatedAgentStatus`, `AgentMemoryLocationService.memoryPathsOf` / `listTeamMemberLocations` | Unit tests on real temporary folders | Definition ID in the stored Team tree differing from the one a member's memory is filed under (two paths would drop silently) for team-local members | Built-server case (DSR-E2E-012) |
| API / transport / contract | Yes | Tool answer shape and description, native and MCP | Unit; built-server suite (both routes) | None beyond the above | Built-server suite |
| Frontend component / state | No | — | — | — | — |
| Browser integration / user journey | No | — | — | — | — |
| Authentication / session / permissions | No | Refusals unchanged | Unit | — | — |
| Desktop renderer / shell | No | — | — | — | — |
| Process / lifecycle | Yes (read only) | Reading a stopped run, also after restart | Built-server suite (restart) | — | Built-server suite |
| Persisted-data transition | No | Read-only use of existing files | Unit "creates nothing" | — | — |
| Worker / queue / distributed | No | Other-node runs stay refused | Unit | — | — |
| External integration | No | Runtime CLIs receive only a longer description and result text | — | None material | — |

## Project Execution Discovery

- Assigned worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-379-status-memory-paths`, branch
  `codex/autobyteus-379-status-memory-paths`, HEAD `aedbd7df02` at the start (later `f0cb191bd4`, documents only),
  0 behind `origin/personal` (`ab1bd81e79`), so no merge.
- Stack: Node 22, pnpm workspace; server TypeScript; vitest.
- Testing guideline: root `TESTING.md`; `TEST-CATALOG.md`; root `AGENTS.md`.
- Conflicting or unclear instructions: none found.
- Changed build-input paths: `None` (changed paths are server `src`, `tests`, `docs` and ticket files; no new
  workspace-package import), so no fresh-start build case.
- Secrets needed: `N/A` (scripted models only).

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` | Layers, commands, environments | Build the server before built-server suites; one heavy run at a time; record load; E2E under `env -i` with an empty HOME; never the user's node or data |
| `TEST-CATALOG.md` | Group pick and upkeep | `pnpm check:test-catalog`; evaluate groups with changed tests |
| `AGENTS.md` | Repo rules | Public repository: no secrets; test keys only from the vault (not needed here) |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Server build | repo root | `pnpm -C autobyteus-server-ts build` | Creates `dist/` (removed by implementer; I remove what I create) | Exit 0, `dist/app.js` | Delete the build output I created |
| Built-server suite | `autobyteus-server-ts` | `env -i PATH HOME=<empty> TMPDIR pnpm exec vitest run <file> --no-watch` | Own data root under a temp folder; scripted LM Studio, Codex, AGY stand-ins | `/rest/health` | Suite stops the server and removes its root |

| Data / Fixture / Identity Need | Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Agents, Teams, runs, memory | Created by the suite through the server's GraphQL and tools | Never a real journal or memory folder | Removed with the suite's data root |
| Agent package with team-local members | Written by DSR-E2E-012 under the suite's temp root, imported with `importAgentPackage` | Same | Same |

## Persisted Data Transition Coverage Basis

Not applicable: no stored data changes; the tool only reads.

## Independent Group Pick

Disclosure: I had already read the implementation handoff, including its Test Impact Plan, before this pick. The
pick below is made from the changed files and `TEST-CATALOG.md`, but it is not blind.

| Group | Reason | Cross-cutting kind |
| --- | --- | --- |
| `collaboration` | The tool, its answer and description, the status reader, the built-server suite | 3 (answer shape, description) |
| `memory` | `AgentMemoryLocationService`, its domain types and unit tests | — |
| `others` | Runs on every ticket | — |
| `teams` | Search hit: `agent-team-run-manager.integration.test.ts` builds the changed owner | search |
| `agent-runs` | Search hit: `turn-failures/status-carriers.test.ts` builds the changed owner | search |
| `server-lifecycle` | Search hit: `compositions/run-status-agents.test.ts` builds the changed owner | search |
| `work-journal` | Search hit: `platform-tool-converters.test.ts` renders `get_agent_status` results | search / 3 |

Union, after reading the Test Impact Plan:

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| `collaboration` | Both | Reuse IMP-05; run the built-server suite with DSR-E2E-012 |
| `memory` | Both | Reuse IMP-05 |
| `others` | Both | Reuse IMP-05, IMP-16 to IMP-18 |
| `projects` (delegated-copy E2E only) | Implementation only | Reuse IMP-09 |
| `teams`, `agent-runs`, `server-lifecycle`, `work-journal` (one search-hit file each) | API/E2E only | Run those four files (API-005). They use methods whose signatures did not change, so this is a cheap confirmation, not a whole-group run |

`runtime-account-switch-agents.e2e.test.ts` also builds `AgentMemoryLocationService` but uses only methods that did
not change; it is a gated runtime suite and the server typecheck (IMP-13) covers its signatures. Not run.

The two web probes that call `get_agent_status` (`phone/mobile-shell-probe.mjs`,
`user-action-requests/mobile-request-cases.mjs`) read only named fields (`name`, `status`, `waiting_for_user`), so
the added fields make none of their assertions untrue. Not run.

### Group Evaluation

| Group | Test Files Now | Your Answer | Reason | The Plan's Answer | Where They Differ |
| --- | --- | --- | --- | --- | --- |
| `collaboration` | Changed: the built-server suite (renamed and extended by this ticket, plus DSR-E2E-012) and `unit/agent-tools/delegated-agents/delegated-agent-tools.test.ts` | Still one feature | Both prove what a delegator reads with `get_agent_status` about a run it delegated, which is delegation | Still one feature | No difference |
| `memory` | Changed: `unit/agent-memory/agent-memory-location-service.test.ts` | Still one feature | The added tests prove where an agent's memory is | Still one feature | No difference |

`pnpm check:test-catalog` passes (API-006).

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related | Validity | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/agent-collaboration/delegated-agent-status-built-server.e2e.test.ts` (DSR-E2E-001 to 011) | Exact answers on the built server: reasons and paths; live, stopped, restart, MCP, native runtime, first turn | AC-001, 002, 006, 007; UC-001 to 004 | `Still Valid` (updated by this ticket) | Read; IMP-12 11/11 at `bcf7c20f50` | Run with the added case |
| `.../tests/unit/agent-memory/agent-memory-location-service.test.ts` | Three places present, each missing, not a folder, unreadable, application home, creates nothing, Team members from one tree read in both homes | AC-003, AC-004 | `Still Valid` | Read | Reuse IMP-05 |
| `.../tests/unit/agent-tools/delegated-agents/delegated-agent-tools.test.ts` | Description; paths beside `reason` and `waiting_for_user`; field order; no placement; refusals | AC-003, 005, 006, 007 | `Still Valid` | Read | Reuse IMP-05 |
| `.../tests/e2e/projects/projects/delegated-copy-model-change.e2e.test.ts` | Delegated run model change; reads status; refusals | AC-005, passing through | `Still Valid` | IMP-09 20/20 | Reuse |

Gap found: every Team in the built-server suite has only shared member agents, so nothing shows, across the real
boundary, that the definition ID in the stored Team tree is the one a team-local member's memory is filed under.
The unit test gives the ID to the service directly. Decision: `Add Durable Coverage` (DSR-E2E-012).

## Planned Cases

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| API-001 | AC-003 to AC-007 | `No user sequence` | Server unit and architecture groups | Reused | IMP-05 (195 files, 1576 tests, `8a1c74a92a`) | Since then only a test rename, documents and evidence changed |
| API-002 | AC-007, AC-005 passing through | `No user sequence` | Delegated-copy E2E | Reused | IMP-09 (20/20, `8a1c74a92a`) | Same |
| API-003 | — | `No user sequence` | Gates, typechecks, cycles, web and script tests | Reused | IMP-06, 07, 08, 10, 13 to 18 | Same; DSR-E2E-012 adds a test file change, checked again in API-006 |
| API-004 | — | `No user sequence` | Server build of this worktree | Existing Test | `pnpm -C autobyteus-server-ts build` | The built-server suite needs it |
| API-005 | UC-001 passing through | `No user sequence` | Search-hit tests outside IMP-05 | Existing Test | vitest on the four files | They build the changed owner or render this tool |
| DSR-E2E-001..011 | AC-001, 002, 006, 007; UC-001 to 004 | `UC-*, as written` | Built server | Existing Test | The whole suite file | Independent run of the critical criteria; the file changes |
| DSR-E2E-012 | AC-001, AC-002; REQ-001, REQ-003; UC-002, UC-003 | `Passed` | Built server, imported package, native members | Durable | New case in the same file | Closes the team-local gap above |
| API-006 | — | `No user sequence` | After the test change | Existing Test | Server typecheck, `pnpm check:test-catalog`, secrets check | Rules after a test change |

- Test progress log needed: `Yes`

### Reality Checks

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts | Result | For `Drop`: The True Observation |
| --- | --- | --- | --- | --- | --- | --- |
| DSR-E2E-012 | A user imports an agent package whose Team has its own local agents; an agent delegates work to that Team, twice (two Tasks); the members work; the delegator reads the Team's status, then the user stops it and it is read again | The user installs Team packages with local agents (this node's software engineering team is one); a delegator reads the status to read or pass on the members' memory | 0 | Model answers are scripted and instant; real ones take seconds, which changes nothing here | `Passed` | — |
| X-APPHOME (not planned) | A delegated run whose memory is in an application's home is read through `get_agent_status` in the running product | Nobody by any way I found. Delegated runs carry no application binding, so only an application-owned definition puts one in an application home; the delegation catalog offers shared definitions only; an application-bound run's catalog is empty and it may not delegate to its teammates; the Org editor adds shared members only (`addMember`, `refScope: 'SHARED'`) | It needs a hand-written Org configuration with an `application_owned` member | — | `Drop` | UC-006 has no ordinary product path that I could find; its approved proof is the unit test (AC-004), which covers both kinds of home |

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| DSR-E2E-012 | `autobyteus-server-ts/tests/e2e/agent-collaboration/delegated-agent-status-built-server.e2e.test.ts` | A change to how member definition IDs are stored or how memory folders are named would drop paths for the most common kind of installed Team, with no error |

## Durable Coverage To Update

None.

## Durable Coverage To Remove

None.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| A real model or real runtime CLI reading the answer | No criterion depends on model behaviour; the change is server output | Negligible | No | None |
| Application-home run through the product | Reality check `Drop` (X-APPHOME) | Negligible; unit covered | No | None |
| Windows, Linux | Not available; paths come from `path.join` / `path.resolve`; the suite skips Windows | Low | No | None |
| `waiting_for_user` on a built server (MSP-1016-9 phone probe) | The change does not touch the request lookup; unit tests assert it beside the paths | Negligible | No | None |

## Ambiguities Or Reroute Triggers

None.

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Moved / Removed: `Yes` (one case added)
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: —
- Notes: FU-001 (a failed turn on an external runtime writes no Work Journal) is pre-existing and recorded; it is not
  in this ticket.
