# Design Review Report

**Result of round 6: Pass, overall 9.95/10.** The app now deletes nothing in the folders of Claude, Codex, Grok and Antigravity, by the user's decision (DEC-040). The revision only takes parts out, and nothing that stays needs them. One Low is new: a tool description still promises that the chats go (AR-018). The design is ready for implementation.

## Review Round Meta

- Upstream Requirements Doc: [requirements-doc.md](requirements-doc.md), part 1 only
- Upstream Investigation Notes: [investigation-notes.md](investigation-notes.md), E-28 to E-58
- Upstream Solution Revision Record: [solution-revision-record.md](solution-revision-record.md)
- Reviewed Design Spec: [design-spec.md](design-spec.md)
- Supplemental Task Artifacts Reviewed: [handoff-architecture-review.md](handoff-architecture-review.md), [code-review-report.md](code-review-report.md) (CR-001 to CR-004), `probes/revision/`
- Relevant Solution Revision IDs: SR-054
- Architecture Review Revision Record: [architecture-review-revision-record.md](architecture-review-revision-record.md)
- Current Architecture Review Revision ID: `ARCH-REV-006`
- Current Review Round: 6
- Trigger: the user's decision that test chats stay too (SR-054)
- Prior Review Round Reviewed: 5
- Latest Authoritative Round: 6
- Current-State Evidence Basis: documents at `4beefcb3d0`, compared with the version passed in round 5 (`f707d33dde`); the built code of SR-053 (`6a9c931d61`, `562f897c63`), every use of the parts that go searched. No product build, test suite, live vendor call, Linux or Windows run.

Paths below are relative to `autobyteus-server-ts/src` unless they start with `docs/` or another package. Verdicts not touched by the revision are carried from ARCH-REV-003.

## Routing Classification Review

- Task size: `Medium`. Architectural risk: `High`
- Classification rationale reviewed: yes. Keys go to a second server, processes are started and ended. Files in the user's home are no longer deleted
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: REQ-007, 012, 013, 016, the instance part of REQ-009 and 023; AC-012, 013, 023, 025
- Relevant existing behavior and evidence confirmed: server shutdown, key resolution, runtime accounts, temporary computers, tool wiring, run records
- Scope guardrail confirmed: yes. DEC-024 and DEC-032 to DEC-035 were not reopened. `keysNotCopied` follows from REQ-012
- Approved change, preserved behavior, and outside scope understood: yes. Parts 2 and 3 were not reviewed
- Every prospective blocking `Design Impact` finding is traceable to an approved ID: `Yes`
- Remaining material ambiguity: none. DEC-039 and DEC-040 are decided
- Use cases missing from the design: none
- Statements about existing code, opened at their lines: hold. The product deletes a runtime's chat only in `vendor-chat-removal.ts` (E-58)

| UC ID | UC Status | Alignment With Approved Intent | Trigger And Current-State Evidence | Spines And Target Outcome | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-014 | New | Pass | Pass | Pass | Confirmed | - |
| UC-008 | New | Pass | Pass | Pass | Confirmed | - |
| UC-007 | New | Pass | Pass | Pass | Confirmed | - |
| UC-009 | New | Pass | Pass | Pass | Confirmed | - |
| UC-011 | New | Pass | Pass | Pass | Confirmed | - |
| UC-012 | Passing through | Pass | Pass | Pass | Confirmed | - |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose Clear? | Linked? | Complete? | Consistent? | Status Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `probes/instance/`, `probes/revision/` | Pass | Pass | Pass | Pass | Pass | - |
| `investigation-notes.md` | Pass | Pass | Pass | Pass | Pass | - |
| `docs/design-cases.md`, Case 97 | Pass | Pass | Pass | Pass | Pass | - |
| `code-review-report.md` | Pass | Pass | Pass | Pass | Pass | CR-001 to CR-003 are taken up in the design |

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
| `keysNotCopied` | Pass | Pass | Pass | Pass | Pass | Pass |
| The instance's environment | Pass | Pass | Pass | Pass | Pass | Pass |
| `vendorFolders`, chat IDs and `antigravityHome` leave | Pass | Pass | Pass | Pass | Pass | Pass |

## Persisted-Data Transition Verdict

| Area | Decision | Evidence sufficient? | Choice proportionate? | Migration safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| This node's data | `Not Affected` | Pass | Pass | N/A | Pass | The new folder is temporary data only |

## Spine Inventory Verdict

| Spine | Readable? | Narrative? | Governing owner? | Naming? | One owner per node? | Off-spine stays off? | Attached? | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-002 | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-003 | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-004 | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |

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
| `newestChange` for the 60-minute rule | Pass | Pass | N/A | Pass | Stays; it uses none of the readers that go |
| Was this conversation stopped, archived or deleted? | Pass | Pass | N/A | Pass | `RootHistory.stateOf`, asked by `InstanceCaller` |

## Ownership Overlap Verdict

| Item | Owners | Design's verdict | Holds? | Problem |
| --- | --- | --- | --- | --- |
| Create, remove, sweep | `computers/`, `EvaluationInstances` | Separate | Pass | - |
| Server environment | `serverRuntimeEnv.ts`, `ModelAccess` | Separate | Pass | - |
| Account of a runtime | `RuntimeAccounts` | One | Pass | - |
| Ending what a server started | `ServerProcessShutdown` | One | Pass | - |
| Checking a package folder | `computers`, the instance's import | Separate | Pass | - |
| Whether a conversation has ended | `restart-resume/root-history.ts:32` | One | Pass | - |
| Which setting holds a secret | `services/server-setting-secret-names.ts` | One | Pass | - |

## Dependency Graph Verdict

Module graph: SR-054 only takes imports out (the Codex client, `run-history/store`). The check of ARCH-REV-003 stands: no new pair of folders that import each other.

The planned graph is explicit: `Pass`. `RunningAgents`, `RootHistory` and the Org containers come in as functions, as in `runtime-account-restart-composition.ts`.

| Common Dependency Break | Added? | Evidence | Cause and move | Verdict |
| --- | --- | --- | --- | --- |
| Cycle between modules | No | Graph check above | - | Pass |
| Edge against a spine | No | - | - | Pass |
| Lower level depends on a feature | No | - | - | Pass |
| Boundary bypass | No | - | - | Pass |
| Hidden dependency | No | Same binding as `findAvailableAgentRuntimesService`; unset gives a clear answer | - | Pass |
| Unused or missing edge | No | Every edge names its spine step | - | Pass |

Claims about imports: `Pass`.

## Interface Boundary Verdict

| Interface | Subject clear? | Singular? | Identity explicit? | Generic risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `start(runId, agentPackages)`, `stop(runId, instanceId)` | Pass | Pass | Pass | Low | Pass |
| `sweepAtStart()`, `close()` | Pass | Pass | Pass | Low | Pass |
| `VendorChats.remove`, `RunRecords.chats` | - | - | - | - | Removed |
| `InstanceCaller.rootOf`, `.hasEnded`; `RunRecords.newestChange` | Pass | Pass | Pass | Low | Pass |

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

Derived consumers: `N/A`. Domain words: `Pass`.

## File Responsibility Mapping Verdict

| File | Singular? | Matches owner? | Re-tightened? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Files in `evaluation-instances/` | Pass | Pass | N/A | Pass | - |
| Documents to change | Pass | Pass | N/A | Pass | - |

## Subsystem / Folder / File Placement Verdict

| Path | Clear? | Folder matches? | Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| All planned paths | Pass | Pass | Low | Pass | - |

## Removal / Decommission Completeness Verdict

| Item | Named? | Replacement? | Scope explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `vendor-chat-removal.ts` with the Codex client; `RunRecords.chats`; `vendorFolders`; `antigravityHome` | Pass | N/A | Pass | Pass | Complete for the code. One text is missing: AR-018 |

## Legacy / Backward-Compatibility Verdict

| Area | Exists? | Clean cut? | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Whole change | No | Pass | Pass | - |

## Change / Refactor Safety Verdict

| Area | Sequence realistic? | Seams explicit? | Cleanup explicit? | Verdict |
| --- | --- | --- | --- | --- |
| Shutdown first, then area, tools, proof | Pass | Pass | Pass | Pass |
| SR-054 on the built code | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed? | Present? | Avoided shape? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Tool calls | Yes | Pass | Pass | Pass | - |
| The instance's environment | Yes | Pass | Pass | Pass | - |

## Design Walk Verdict

`Pass`. Walked for SR-054:

| Situation | Result |
| --- | --- |
| Stop | Process ends, then the folder goes; the chats in the runtimes' folders stay |
| The app was killed; next start | `pid` is enough: the left process ends, then the folder goes |
| The app ended before the process was started | No `instance.json`; the folder goes |
| 60 minutes without activity | `newestChange` reads only the instance's own files; unchanged |
| An added Antigravity account | The `agy` file is still written; only the returned home goes |
| DeepSeek Harness, AutoByteus | Their chats lie in the instance's data and go with it |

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
- Review consequence: AR-006, resolved

### MP-002 — An instance needs more than 10 s to stop

- Related requirement: REQ-016, AC-012
- Relevant use case: UC-014
- Initiating basis kind: `Contract`
- Independent governing contract: "Bounded server shutdown", `docs/modules/agent_execution.md:365`: 10 s for the cleanup, then always a process sweep; worst case about 14.5 s
- Support evidence: the instance is this same server, so the contract applies to it
- Forward path: `stop_evaluation_instance` → stop request → cleanup uses its full 10 s → the design's force comes at the same moment, before the sweep
- Preconditions and consequence: normally a stop takes about a second. When the cleanup hangs, programs in their own process group stay, such as Codex's app-server (`runtime-management/codex/client/codex-app-server-client.ts:113`, `detached: true`)
- Reachability: `Reachable`
- Review consequence: AR-005, resolved

### MP-003 — A key in use cannot be put into the instance

- Related requirement: REQ-012, AC-025
- Relevant use case: UC-008
- Initiating basis kind: `System`
- Independent trigger: a start while a provider or the connected key node does not answer, or after a saved Qwen key expired
- Support evidence: `key-vault/key-vault.ts:176` asks Qwen before it stores a key; `secret-management/keyrings/node-keyrings.ts:106` asks the connected node
- Forward path: the user has a Qwen key and a Claude subscription → `start_evaluation_instance` for a Claude agent → the Qwen key is put in → the check fails
- Preconditions and consequence: the test needs no Qwen key, but the design does not say whether the start fails
- Reachability: `Reachable`
- Review consequence: AR-007, resolved; AR-011, resolved

### MP-004 — The user saved a setting of his own that agents need

- Related requirement: REQ-013, AC-025
- Relevant use case: UC-014
- Initiating basis kind: `User`
- Independent trigger: Settings, the list of raw server settings, "Enter new setting key"
- Support evidence: `autobyteus-web/components/settings/ServerSettingsManager.vue:121`; `services/server-settings-service.ts` keeps it as "Custom user-defined setting"
- Forward path: the user saves `HTTPS_PROXY` → `AppConfig.set` writes the settings file and `process.env` → agents of the app start with it → an evaluation instance starts
- Preconditions and consequence: step 2 of the design's table removes every saved name, and step 3 does not bring this one back. The tested agent can't reach its model, although the runtime works in the app
- Reachability: `Reachable`
- Review consequence: AR-012, resolved

### MP-005 — The user runs Grok with a sandbox profile

- Related requirement: REQ-013, AC-025
- Relevant use case: UC-014
- Initiating basis kind: `User`
- Independent trigger: `[sandbox] profile` in Grok's `config.toml`, or `GROK_SANDBOX`; both documented
- Support evidence: Grok's guide, `18-sandbox.md`; own trial `probes/architecture-review/grok-links.mjs`
- Forward path: the user sets the profile `workspace` → Grok agents of the app start with it → an instance gets a Grok home with a linked `config.toml` → Grok refuses to start
- Preconditions and consequence: tried on macOS with `workspace`. Every Grok test fails, although Grok starts with the same settings as real files
- Reachability: `Reachable`
- Review consequence: AR-014. It no longer applies: SR-053 has no private Grok home

### MP-006 — A tested agent on Codex makes an image

- Related requirement: REQ-016, AC-012
- Relevant use case: UC-014
- Initiating basis kind: `User`
- Independent trigger: a test task that asks for an image; Codex has an image tool
- Support evidence: `~/.codex/generated_images` here holds 22 folders named by a chat ID; 3 belong to chats that AutoByteus started. The installed Codex 0.180.0 still names this folder
- Forward path: the agent makes an image → Codex saves it in `generated_images/<chat ID>/` → stop → `thread/delete` answers without an error → the folder is still there
- Preconditions and consequence: output of the tested agent stays in the user's home for good
- Reachability: `Reachable`
- Review consequence: AR-015, closed. The image and the chat stay by the user's decision (DEC-040)

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`

## Findings

AR-001 to AR-017 are closed ([record](architecture-review-revision-record.md)).

### AR-018 — The stop tool still tells the agent that the test chats go

- Type, severity and category: `Design Impact`, `Low`, 10. Protects: AC-012
- Scope status: `Within Approved Scope`. Changes approved behavior: `No`
- Where: `src/agent-tools/evaluation-instances/evaluation-instance-tool-contract.ts:22`: "delete it: its server, its data and the chats its test runs made."
- Problem: after SR-054 this is wrong, and every agent that has the tool reads it. Guidance 5 names the code and "the text in the documents", but not this description.
- Required update: end the sentence after "its data", and add the file to Guidance 5. The implementation can do it now; no new round is needed.
- Recommended recipient: `/implementation_engineer`

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 10 | - |
| 2 | `Data Contract And Persisted Data` | 10 | - |
| 3 | `Data-Flow Spines` | 10 | - (carried from ARCH-REV-003) |
| 4 | `Boundary Encapsulation` | 10 | - (carried from ARCH-REV-003) |
| 5 | `Ownership Overlap And Reuse` | 10 | - |
| 6 | `Dependency Graph` | 10 | - |
| 7 | `Interface Boundaries` | 10 | - (carried from ARCH-REV-003) |
| 8 | `Shared Structures` | 10 | - (carried from ARCH-REV-003) |
| 9 | `Owner-To-File Mapping` | 10 | - |
| 10 | `Removal And Legacy` | 9.5 | AR-018 |
| 11 | `Design Walk` | 10 | - |

Overall: 9.95/10 (109.5 of 110).

## Classification

`Pass`. The one Low is one sentence in a tool description.

## Recommended Recipient

`/implementation_engineer`, and a short note to `/solution_designer`

## Residual Risks

Not findings.

- **The proof "no code of the app writes or deletes in a runtime's folder"** (Guidance 5) is meant for this feature. Runtime accounts write there today, for example.
- **DEC-039** rests on one "Yeah" to two questions. The Solution Designer told the user how he read it.
- **No root:** when `RunningAgents.rootOf` answers `null` for an agent that is not an application's, the design does not say what happens. No supported case is known. Refuse the start with `EVALUATION_INSTANCE_UNAVAILABLE`; an instance without a known owner could never be seen as ended.
- **Settings without the prefix:** I went through all names the server reads and found none that must be stopped and has no row. `APP_ENV` only names the database file in the instance's own folder. The debug switches of the runtimes go along and may write to the folder a developer named.
- **Proxy:** the user's proxy setting reaches the instance; that a vendor program then uses it was not tried.
- **Comments:** the texts at the top of `evaluation-instance-folder.ts`, `evaluation-instance-run-records.ts` and at `remove` in `evaluation-instances.ts` still speak of test chats.
- **Long paths:** the instance's data path is too long for the local control socket. The code logs that and goes on.
- **File size:** `build-studio-server.ts` has 503 lines, 498 of them not empty. The planned line keeps it at the limit.
- **Linux and Windows** are untried, and so are real added accounts in an instance. Linux is a condition of delivering part 1, a real Windows PC one of part 2 (DEC-038).

## Latest Authoritative Result

- Review Decision: `Pass` (ARCH-REV-006)
- Material-Premise Gate: `Pass`
- Score: overall 9.95/10; below 10: category 10 at 9.5 (AR-018)
- Notes: ready for implementation. No question to the user is open for part 1. Parts 2 and 3 were not reviewed and are not approved.
