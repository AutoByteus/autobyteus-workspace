# Design Review Report

**Result: Fail (`Design Impact`), overall 9.2/10.** The main decisions hold: one owner, copied keys, no watcher process, chats deleted by complete ID, folder outside the app's data. Seven rules or connections are missing or do not work as written (all Medium), and two points are Low. None changes approved behavior.

## Review Round Meta

- Upstream Requirements Doc: [requirements-doc.md](requirements-doc.md), part 1 only
- Upstream Investigation Notes: [investigation-notes.md](investigation-notes.md), E-28 to E-48
- Upstream Solution Revision Record: [solution-revision-record.md](solution-revision-record.md)
- Reviewed Design Spec: [design-spec.md](design-spec.md)
- Supplemental Task Artifacts Reviewed: [handoff-architecture-review.md](handoff-architecture-review.md), `probes/instance/`, [follow-ups.md](follow-ups.md)
- Relevant Solution Revision IDs: SR-043 to SR-047
- Architecture Review Revision Record: [architecture-review-revision-record.md](architecture-review-revision-record.md)
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1
- Trigger: Solution Designer's handoff of part 1, SR-047
- Prior Review Round Reviewed: none
- Latest Authoritative Round: 1
- Current-State Evidence Basis: code and documents at `2c24c63cb2`; two small trials (AR-003, AR-004) and one module-graph check with stub files, all in a throwaway copy. No product build, test suite, live vendor call, Linux or Windows run.

Paths below are relative to `autobyteus-server-ts/src` unless they start with `docs/` or another package.

## Routing Classification Review

- Task size: `Medium`. Architectural risk: `High`
- Classification rationale reviewed: yes. Keys go to a second server, processes are started and ended, files in the user's home are deleted
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: REQ-007, 012, 013, 016, the instance part of REQ-009 and 023; AC-012, 013, 023, 025
- Relevant existing behavior and evidence confirmed: server shutdown, key resolution, runtime accounts, temporary computers, tool wiring, run records
- Scope guardrail confirmed: yes. DEC-024 and DEC-032 to DEC-035 were not reopened
- Approved change, preserved behavior, and outside scope understood: yes. Parts 2 and 3 were not reviewed
- Every prospective blocking `Design Impact` finding is traceable to an approved ID: `Yes`
- Remaining material ambiguity: none in the requirements
- Use cases missing from the design: none
- Statements about existing code, opened at their lines: hold, except the file-tool protection (AR-003) and the stop limit (AR-005)

| UC ID | UC Status | Alignment With Approved Intent | Trigger And Current-State Evidence | Spines And Target Outcome | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-014 | New | Pass | Pass | Fail | Confirmed | AR-002 |
| UC-008 | New | Pass | Pass | Pass | Confirmed | AR-007 |
| UC-007 | New | Pass | Pass | Pass | Confirmed | - |
| UC-009 | New | Pass | Pass | Pass | Confirmed | AR-005 |
| UC-011 | New | Pass | Pass | Pass | Confirmed | AR-006 |
| UC-012 | Passing through | Pass | Pass | Pass | Confirmed | - |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose Clear? | Linked? | Complete? | Consistent? | Status Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `probes/instance/` | Pass | Pass | Pass | Pass | Pass | - |
| `investigation-notes.md` header | Pass | Pass | Pass | Fail | Fail | AR-009 |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment is present | Pass | Design, Task Design Health Assessment | - |
| Root cause is explicit and backed | Pass | `shutdown/server-process-shutdown.ts` has no reaction to a broken channel (E-42 confirmed) | - |
| Refactor decision is explicit | Pass | `No` | - |
| Refactor decision is supported | Pass | New area with one owner; the composition gets its own file | - |

## Data Contract Verdict

| Record / Message | Fields: meaning, writer, reader | Identity and lifecycle | Flows walked | Checked against real dependencies | Followed above | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| Two tools | Pass | Pass | Pass | Pass | Pass | Pass |
| `instance.json` | Pass | Pass | Pass | Pass | Pass | Pass |
| The instance's environment and `.env` | Fail | Pass | Fail | Fail | Pass | Fail (AR-004) |

## Persisted-Data Transition Verdict

| Area | Decision | Evidence sufficient? | Choice proportionate? | Migration safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| This node's data | `Not Affected` | Pass | Pass | N/A | Pass | The new folder is temporary data only |

## Spine Inventory Verdict

| Spine | Readable? | Narrative? | Governing owner? | Naming? | One owner per node? | Off-spine stays off? | Attached? | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-002 | Pass | Pass | Pass | Pass | Fail | Pass | N/A | Fail (AR-002) |
| DS-003 | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-004 | Pass | Pass | Pass | Pass | Fail | Pass | Pass | Fail (AR-002, same step) |

## Boundary Encapsulation Verdict

| Boundary | Entry point clear? | Internals stay internal? | Bypass controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `EvaluationInstances` | Pass | Pass | Pass | Pass | The tools have one way in |
| The instance's owner API | Pass | Pass | Pass | Pass | Keys and packages use existing routes |

## Existing Capability / Subsystem Reuse Verdict

| Need | Existing area checked? | Decision sound? | New piece justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Account in use | Pass | Pass | N/A | Pass | `RuntimeAccounts.launchFor(kind).build(base)` |
| Keys in use | Pass | Pass | N/A | Pass | `NodeKeyrings.resolve` |
| End of a server | Pass | Pass | N/A | Pass | One reaction in the existing owner |
| Lifecycle | Pass | Pass | Pass | Pass | Computers have containers, pairing and a relay |

## Ownership Overlap Verdict

| Item | Owners | Design's verdict | Holds? | Problem |
| --- | --- | --- | --- | --- |
| Create, remove, sweep | `computers/`, `EvaluationInstances` | Separate | Pass | - |
| Server environment | `serverRuntimeEnv.ts`, `ModelAccess` | Separate | Pass | - |
| Account of a runtime | `RuntimeAccounts` | One | Pass | - |
| Ending what a server started | `ServerProcessShutdown` | One | Pass | The forced path is open (AR-005) |
| Checking a package folder | `computers`, the instance's import | Separate | Pass | - |

## Dependency Graph Verdict

Module graph: the project's `check.mjs --base HEAD~1`, type-only imports included, on `2c24c63cb2` with stub files for the planned imports and for the edges missing in AR-001. Exit 0, no new pair of folders that import each other. `evaluation-instances` joins the existing cyclic group (80 → 81 folders at depth 1), as any area does that uses core and is used by a feature. The check asks for a recorded reason for three findings; implementation records it.

The planned graph is explicit: `Fail` (AR-001).

| Common Dependency Break | Added? | Evidence | Cause and move | Verdict |
| --- | --- | --- | --- | --- |
| Cycle between modules | No | Graph check above | - | Pass |
| Edge against a spine | No | - | - | Pass |
| Lower level depends on a feature | No | - | - | Pass |
| Boundary bypass | No | - | - | Pass |
| Hidden dependency | No | Same binding as `findAvailableAgentRuntimesService`; unset gives a clear answer | - | Pass |
| Unused or missing edge | Yes | AR-001 | List the edges, or pass the facts in from the composition | Fail |

Claims about imports: `Fail`. "Only in `evaluation-instance-model-access.ts`" is not enough for the spines (AR-001).

## Interface Boundary Verdict

| Interface | Subject clear? | Singular? | Identity explicit? | Generic risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `start(runId, agentPackages)`, `stop(runId, instanceId)` | Pass | Pass | Pass | Low | Pass |
| `sweepAtStart()`, `close()` | Pass | Pass | Pass | Low | Pass |
| `VendorChats.remove(chats, vendorFolders)` | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `Pass`.

## Subsystem / Capability-Area Allocation Verdict

| Area | Ownership clear? | Decision sound? | Supports the owners? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `evaluation-instances/` | Pass | Pass | Pass | Pass | - |
| `agent-tools/evaluation-instances/` | Pass | Pass | Pass | Pass | - |

## Reusable Owned Structures Verdict

| Structure | Evaluated? | File sound? | Ownership clear? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Tool names, limits, refusals | Pass | Pass | Pass | Pass | One contract file, one calls file |

## Shared Structure Tightness Verdict

| Structure | One meaning per field? | No redundancy? | No overlap? | Core or variant? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `instance.json` | Pass | Pass | Pass | N/A | Pass | Two fields, both needed after a crash |

Derived consumers: `N/A`. Domain words: `Pass`; the glossary's "Launch credential" needs its new meaning (AR-008).

## File Responsibility Mapping Verdict

| File | Singular? | Matches owner? | Re-tightened? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Seven files in `evaluation-instances/` | Pass | Pass | N/A | Pass | - |
| `server-runtime.ts` | Pass | Pass | N/A | Pass | The planned change itself fails under AR-003 |
| Documents to change | Fail | Pass | N/A | Fail | AR-008, Low |

## Subsystem / Folder / File Placement Verdict

| Path | Clear? | Folder matches? | Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| All planned paths | Pass | Pass | Low | Pass | - |

## Removal / Decommission Completeness Verdict

| Item | Named? | Replacement? | Scope explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Nothing replaced | Pass | N/A | Pass | Pass | - |

## Legacy / Backward-Compatibility Verdict

| Area | Exists? | Clean cut? | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Whole change | No | Pass | Pass | - |

## Change / Refactor Safety Verdict

| Area | Sequence realistic? | Seams explicit? | Cleanup explicit? | Verdict |
| --- | --- | --- | --- | --- |
| Shutdown first, then area, tools, proof | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed? | Present? | Avoided shape? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Tool calls | Yes | Pass | Pass | Pass | - |
| The instance's environment | Yes | Fail | N/A | Fail | Part of AR-004 |

## Design Walk Verdict

`Fail`: AR-003, AR-005, AR-006, AR-007.

## Material Premise Validation

### MP-001 — A run that nobody stopped or deleted has no active run

- Related requirement: REQ-016, AC-023
- Relevant use case: UC-011
- Initiating basis kind: `System`
- Independent trigger: the idle shutdown of delegated runs, after 10 minutes by default
- Support evidence: `docs/modules/agent_team_execution.md:606` ("Every delegated run has its own"); `config/task-execution-idle-shutdown-setting.ts`
- Forward path: an agent delegates work to an agent that has the tools → it starts an instance → it ends its turn, for example with a question or an interim result → 10 quiet minutes → `DelegatedRunIdleShutdown.shutDownIfQuiet` ends the live run → the minute sweep runs twice
- Preconditions and consequence: no running background task is reported. The next message restores the conversation, but its instance and unsaved results may be gone after about 12 minutes instead of 60
- Reachability: `Reachable`
- Review consequence: AR-006

### MP-002 — An instance needs more than 10 s to stop

- Related requirement: REQ-016, AC-012
- Relevant use case: UC-014
- Initiating basis kind: `Contract`
- Independent governing contract: "Bounded server shutdown", `docs/modules/agent_execution.md:365`: 10 s for the cleanup, then always a process sweep; worst case about 14.5 s
- Support evidence: the instance is this same server, so the contract applies to it
- Forward path: `stop_evaluation_instance` → stop request → cleanup uses its full 10 s → the design's force comes at the same moment, before the sweep
- Preconditions and consequence: normally a stop takes about a second. When the cleanup hangs, programs in their own process group stay, such as Codex's app-server (`runtime-management/codex/client/codex-app-server-client.ts:113`, `detached: true`)
- Reachability: `Reachable`
- Review consequence: AR-005

### MP-003 — A key in use cannot be put into the instance

- Related requirement: REQ-012, AC-025
- Relevant use case: UC-008
- Initiating basis kind: `System`
- Independent trigger: a start while a provider or the connected key node does not answer, or after a saved Qwen key expired
- Support evidence: `key-vault/key-vault.ts:176` asks Qwen before it stores a key; `secret-management/keyrings/node-keyrings.ts:106` asks the connected node
- Forward path: the user has a Qwen key and a Claude subscription → `start_evaluation_instance` for a Claude agent → the Qwen key is put in → the check fails
- Preconditions and consequence: the test needs no Qwen key, but the design does not say whether the start fails
- Reachability: `Reachable`
- Review consequence: AR-007

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Fail`

## Findings

All are `Design Impact`, `Within Approved Scope`, change no approved behavior, and go to the Solution Designer.

### AR-001 — The planned dependency graph misses edges the spines need

- Severity and category: `Medium`, 6. Protects: REQ-016
- Problem: the table lets the new area import only keyrings, `llm-management`, `runtime-accounts` and `config`, all from one file. Implementation would have to break the table or decide the graph itself.
- Evidence, spine steps without an edge:
  - whether the calling run still exists (DS-001, DS-004): agent execution
  - this node's ID in the folder name (DS-001, DS-004): `remote-access/services/node-identity-service`
  - chat IDs and the newest change in run records (DS-002, DS-004): `run-history`
  - `thread/delete` (DS-002): `runtime-management/codex/client`
  - the check whether a left `pid` is ours (DS-004): `utils/process-tree`
- Required update: list each edge with its file and spine step, or say which fact the composition passes in. Computers already get `isRunActive` that way (`compositions/computer-composition.ts`).
- Proportionate because: table rows only. With these edges the graph check still passes.

### AR-002 — No owner reads the chat IDs, and those of team members lie elsewhere

- Severity and category: `Medium`, 3. Protects: AC-012, REQ-016
- Problem: `VendorChats.remove(chats, …)` receives the IDs, but no owner, file or spine step collects them. Read as in E-43, from `run_metadata.json`, a tested team's chats stay in the user's home.
- Evidence: E-43 tried single agents only. A team member's `platformAgentRunId` is in the team's execution tree (`run-history/store/run-execution-tree-shared-record-schemas.ts:102`), which I also saw in real data.
- Required update:
  - name the owner and file that read the IDs from disk, for agents, team members and runs the tested agents delegate, and draw the step in DS-002 and DS-004
  - say with which account folder `thread/delete` runs, also in the sweep after a restart, when another account may be in use
- Proportionate because: one reading step. Without it AC-012 fails for every tested team.

### AR-003 — The file-tool protection cannot be built as written

- Severity and category: `Medium`, 11. Protects: REQ-016, and rule NA-8, which this design changes
- Problem: `server-runtime.ts` sets the closed paths once at start, but instances appear later. Calling the function again for an instance replaces the list and opens this node's own key database to file tools.
- Evidence: `autobyteus-ts/src/tools/file/workspace-path-utils.ts` keeps one list of exact paths, without patterns. Tried with that file:

| Call | Instance's credential | This node's database |
| --- | --- | --- |
| List set at start, with a name pattern | allowed | closed |
| Second call with the instance's path | closed | **allowed** |

- Required update: choose one.
  - Drop the row, and say in NA-8 what protects the files: owner-only rights, a credential for this instance only, removal with the instance. The calling agent's script must read `credential` anyway, and DEC-024 accepts the user's rights.
  - Or name an owner that adds and removes paths. That also changes `autobyteus-ts`, which the scope excludes today. The whole folder can't be closed, because the caller reads `memoryFolder`.
- Proportionate because: the first choice removes work.

### AR-004 — The instance's environment and `.env` are not a contract

- Severity and category: `Medium`, 2. Protects: REQ-012, REQ-013, AC-025, UC-008
- Problem: "without AutoByteus's settings and variables" and "the few settings by which models are reached" leave the names open, and the obvious reading, the prefix `AUTOBYTEUS_` as in the prototype, is wrong in both directions.
- Evidence:
  - This node loads its `.env` into `process.env`, and many settings have no common prefix, such as `OLLAMA_HOSTS`, `LMSTUDIO_HOSTS`, `DEFAULT_*` and `ENABLE_UPDATE_CHECKS`.
  - An inherited value beats the instance's `.env`: `config/app-config.ts:450` reads `process.env` first, and `dotenv` does not replace a set value (tried).
  - Some must stay: `CLAUDE_CONFIG_DIR`, `CODEX_HOME`, and command settings such as `CODEX_APP_SERVER_COMMAND`.
  - On nodes that run from our image (Docker, and Windows), an instance would by default check for and install agent runtime updates itself (`runtime-management/agent-runtime-installs/agent-runtime-node-policy.ts:25`). A test could then run on another version than the app. Temporary computers are already excluded there.
- Required update: a table with the names or groups that are removed, kept and written, the writer of each, and which source wins. Turn update checks and runtime updates off in an instance. Say that `agy` applies all that `RuntimeAccounts` returns for Antigravity, including the credential variables it removes, not only `HOME`.
- Proportionate because: one table and one more setting.

### AR-005 — The forced stop comes before the instance has ended its programs

- Severity and category: `Medium`, 11. Protects: AC-012, AC-013. Premise: MP-002
- Problem: the design forces the stop after 10 s, but the server may use 10 s for its cleanup alone and ends its programs only after that. A force on the server alone leaves Codex's app-server running, outside the known limit in AC-012. The start sweep's "else end it" has the same gap.
- Evidence: MP-002. The desktop waits 20 s for the same server, and its `forceStop` records and ends the descendants too (`autobyteus-web/electron/server/baseServerManager.ts`).
- Required update: a limit above the documented worst case, for example the desktop's 20 s. Say that force ends the recorded process tree, by which existing function, and that the start sweep does the same.
- Proportionate because: one number and one rule. Closing the app is already covered by this node's own process sweep.

### AR-006 — "The run has ended" is not defined, and a sleeping run may count as ended

- Severity and category: `Medium`, 11. Protects: AC-023, UC-011. Premise: MP-001
- Problem: the design writes "ended (stopped, deleted)" but names no fact the sweep reads. The obvious one, "no active run", is also true for a delegated run after its idle shutdown. Seeing it twice covers a change of account, not this.
- Evidence: MP-001. AC-023 and DEC-036 name stop, delete, 60 minutes without activity, and a crash or restart, not this case.
- Required update: name the fact and its owner, so that stop and delete remove the instance and an idle shutdown leaves it to the 60-minute rule. Add the case to the lifecycle table and the walk.
- Proportionate because: one definition, no new mechanism.

### AR-007 — A key that cannot be put in has no rule

- Severity and category: `Medium`, 11. Protects: REQ-012, AC-025, UC-008. Premise: MP-003
- Problem: the design says a runtime without a key is no refusal, but not what happens when an existing key can't be read or stored at that moment. One failing key could then refuse a test that does not need it, or be left out silently.
- Evidence: MP-003. The list of keyrings also contains test-only entries (`secret-management/catalog/provider-credential-catalog.ts:20`).
- Required update: say whether the start continues without that key, and how the caller learns its name, which REQ-012 asks for. Exclude the test-only keyrings.
- Proportionate because: one rule, and one sentence in the contract.

### AR-008 — Two documents to change are missing

- Severity and category: `Low`, 9. Protects: REQ-016
- Problem: two documents would say something untrue after this change.
- Evidence: `docs/modules/agent_execution.md:365` describes what ends a server. `GLOSSARY.md:156` says a launch credential comes from the desktop app and is "never stored".
- Required update: add both to the file mapping.
- Proportionate because: two rows.

### AR-009 — The header of the investigation notes is old

- Severity and category: `Low`, 1. Protects: none; a stale reference only
- Problem: it says SR-023 and "architecture not started".
- Required update: correct the header.
- Proportionate because: two lines.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 9.5 | AR-009 |
| 2 | `Data Contract And Persisted Data` | 8 | AR-004 |
| 3 | `Data-Flow Spines` | 8 | AR-002 |
| 4 | `Boundary Encapsulation` | 10 | - |
| 5 | `Ownership Overlap And Reuse` | 10 | - |
| 6 | `Dependency Graph` | 8 | AR-001 |
| 7 | `Interface Boundaries` | 10 | - |
| 8 | `Shared Structures` | 10 | - |
| 9 | `Owner-To-File Mapping` | 9.5 | AR-008 |
| 10 | `Removal And Legacy` | 10 | - |
| 11 | `Design Walk` | 8 | AR-003, AR-005, AR-006, AR-007 |

Overall: 9.2/10.

## Classification

`Design Impact`

## Recommended Recipient

`/solution_designer`

## Residual Risks

Not findings; the design may take them up.

- **Slow start:** a start may take 120 s, but tool calls of agents on Antigravity, Grok and DeepSeek Harness are assumed to end after 60 s (`agent-execution/backends/agent-tools-call-bound.ts`). Measured are 3 s without packages, so this matters only for a very slow start.
- **Relayed node:** the design does not say what the tools do on a node that takes its models through another node's relay (`AUTOBYTEUS_PROVIDER_RELAY_PEER`). One sentence would do.
- **Instance inside an instance:** its folder carries the inner node's ID. After a power failure no later start finds it, so its encrypted keys stay until the computer empties its temporary folder.
- **Leftovers:** Claude may leave an empty project folder. A chat from before a change of runtime in the same run is not found, because its ID was replaced.
- **Long paths:** the instance's data path is too long for the local control socket. The code logs that and goes on.
- **File size:** `build-studio-server.ts` has 503 lines, 498 of them not empty. The planned line keeps it at the limit.
- **Linux and Windows** are untried. The design makes that a condition of delivery, which is right.

## Latest Authoritative Result

- Review Decision: `Fail`
- Material-Premise Gate: `Pass`
- Score: overall 9.2/10; below 10: category 1 at 9.5 (AR-009), 2 at 8 (AR-004), 3 at 8 (AR-002), 6 at 8 (AR-001), 9 at 9.5 (AR-008), 11 at 8 (AR-003, AR-005, AR-006, AR-007)
- Notes: no finding needs new user approval as proposed. For AR-003, dropping the row is the smaller choice.
