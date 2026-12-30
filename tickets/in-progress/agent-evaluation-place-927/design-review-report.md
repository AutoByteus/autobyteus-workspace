# Design Review Report

**Result of round 5: Pass, overall 9.95/10.** The user decided that a runtime's other files stay (DEC-040), so the design is the one passed in round 3 with one part less and its limit named. AR-013 to AR-016 are closed. One Low remains, a sentence under Limits (AR-017). The design is ready for implementation.

## Review Round Meta

- Upstream Requirements Doc: [requirements-doc.md](requirements-doc.md), part 1 only
- Upstream Investigation Notes: [investigation-notes.md](investigation-notes.md), E-28 to E-57
- Upstream Solution Revision Record: [solution-revision-record.md](solution-revision-record.md)
- Reviewed Design Spec: [design-spec.md](design-spec.md)
- Supplemental Task Artifacts Reviewed: [handoff-architecture-review.md](handoff-architecture-review.md), [code-review-report.md](code-review-report.md) (CR-001 to CR-004), `probes/revision/`
- Relevant Solution Revision IDs: SR-053 (SR-051 and SR-052 are withdrawn)
- Architecture Review Revision Record: [architecture-review-revision-record.md](architecture-review-revision-record.md)
- Current Architecture Review Revision ID: `ARCH-REV-005`
- Current Review Round: 5
- Trigger: the user's answer to DEC-040, and the design changed by it
- Prior Review Round Reviewed: 4
- Latest Authoritative Round: 5
- Current-State Evidence Basis: documents and built code at `f707d33dde`, compared with the version passed in round 3 (`4ca65a35a2`); a search of the product code for readers of the files that stay; a count of prompts per chat in Grok's own list on this Mac. No product build, test suite, live vendor call, Linux or Windows run.

Paths below are relative to `autobyteus-server-ts/src` unless they start with `docs/` or another package. Verdicts not touched by the revision are carried from ARCH-REV-003.

## Routing Classification Review

- Task size: `Medium`. Architectural risk: `High`
- Classification rationale reviewed: yes. Keys go to a second server, processes are started and ended, files in the user's home are deleted
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: REQ-007, 012, 013, 016, the instance part of REQ-009 and 023; AC-012, 013, 023, 025
- Relevant existing behavior and evidence confirmed: server shutdown, key resolution, runtime accounts, temporary computers, tool wiring, run records
- Scope guardrail confirmed: yes. DEC-024 and DEC-032 to DEC-035 were not reopened. `keysNotCopied` follows from REQ-012
- Approved change, preserved behavior, and outside scope understood: yes. Parts 2 and 3 were not reviewed
- Every prospective blocking `Design Impact` finding is traceable to an approved ID: `Yes`
- Remaining material ambiguity: none for the design. DEC-039 is open, but it concerns the app's own server after a force quit, and holds up only the delivery
- Use cases missing from the design: none
- Statements about existing code, opened at their lines: hold. The app reads none of the files that stay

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
| `vendorFolders` and the chat IDs | Pass | Pass | Pass | Pass | Pass | Pass |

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
| Removing test chats | Pass | Pass | N/A | Pass | Codex's own `thread/delete`; entries by ID for the others |
| Chat IDs from disk | Pass | Pass | Pass | Pass | `RunRecords` uses the existing readers |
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

Module graph: SR-053 adds no import; the private home and its import are withdrawn. The check of ARCH-REV-003 stands: exit 0, no new pair of folders that import each other.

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
| `VendorChats.remove(chats, vendorFolders)` | Pass | Pass | Pass | Low | Pass |
| `InstanceCaller.rootOf`, `.hasEnded`; `RunRecords.chats`, `.newestChange` | Pass | Pass | Pass | Low | Pass |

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
| `removeGrokPrompts` with `chatIdOf` and their tests | Pass | N/A | Pass | Pass | Nothing replaces it: the user wants no editing of a vendor's files |

## Legacy / Backward-Compatibility Verdict

| Area | Exists? | Clean cut? | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Whole change | No | Pass | Pass | - |

## Change / Refactor Safety Verdict

| Area | Sequence realistic? | Seams explicit? | Cleanup explicit? | Verdict |
| --- | --- | --- | --- | --- |
| Shutdown first, then area, tools, proof | Pass | Pass | Pass | Pass |
| SR-053 on the built code | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed? | Present? | Avoided shape? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Tool calls | Yes | Pass | Pass | Pass | - |
| The instance's environment | Yes | Pass | Pass | Pass | - |

## Design Walk Verdict

`Pass`. Walked for SR-053, UC-014:

| Situation | Result |
| --- | --- |
| Long output, background server or image, then stop | Chat, programs and folder go; saved output stays, as decided |
| Grok without `removeGrokPrompts` | The chat's files go by ID. The prompts stay in Grok's list for that folder (AR-017) |
| The user has a Grok sandbox profile | Works as in the app: Grok uses the user's own home |
| A chat of the user in the same working folder | Not touched; only complete IDs from the instance's records match |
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
- Review consequence: AR-015, closed. The image stays by the user's decision (DEC-040)

## Unresolved Approved-Behavior Or Current-State Gaps

None for the design. DEC-039 waits for the user before the delivery.

## Review Decision

`Pass`

## Findings

AR-001 to AR-016 are closed ([record](architecture-review-revision-record.md)).

### AR-017 — Grok's own list keeps every message of a test, not only the first

- Type, severity and category: `Design Impact`, `Low`, 1. Protects: AC-012 (its known limit)
- Scope status: `Within Approved Scope`. Changes approved behavior: `No`; AC-012 already covers "an entry in its own list"
- Where: Limits, "the first message in Antigravity's and Grok's own lists"
- Problem: for Grok this says too little. Without `removeGrokPrompts`, `prompt_history.jsonl` keeps each message sent to the tested agent. On this Mac 167 of 681 chats have more than one line there, up to 11.
- Required update: say "the messages sent in the test, in Grok's own list; the first one in Antigravity's", in the design and in `docs/modules/evaluation_instances.md`. The implementation can write it so in the module document; no new round is needed.
- Recommended recipient: `/implementation_engineer` for the module document, `/solution_designer` for the design

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 9.5 | AR-017 |
| 2 | `Data Contract And Persisted Data` | 10 | - |
| 3 | `Data-Flow Spines` | 10 | - (carried from ARCH-REV-003) |
| 4 | `Boundary Encapsulation` | 10 | - (carried from ARCH-REV-003) |
| 5 | `Ownership Overlap And Reuse` | 10 | - |
| 6 | `Dependency Graph` | 10 | - |
| 7 | `Interface Boundaries` | 10 | - (carried from ARCH-REV-003) |
| 8 | `Shared Structures` | 10 | - (carried from ARCH-REV-003) |
| 9 | `Owner-To-File Mapping` | 10 | - |
| 10 | `Removal And Legacy` | 10 | - |
| 11 | `Design Walk` | 10 | - |

Overall: 9.95/10 (109.5 of 110).

## Classification

`Pass`. The one Low is a wording point.

## Recommended Recipient

`/implementation_engineer`, and a short note to `/solution_designer`

## Residual Risks

Not findings.

- **What stays may be more than the list:** Limits names what was seen (E-53 to E-57). The user accepted this kind of rest as a whole.
- **No root:** when `RunningAgents.rootOf` answers `null` for an agent that is not an application's, the design does not say what happens. No supported case is known. Refuse the start with `EVALUATION_INSTANCE_UNAVAILABLE`; an instance without a known owner could never be seen as ended.
- **Settings without the prefix:** I went through all names the server reads and found none that must be stopped and has no row. `APP_ENV` only names the database file in the instance's own folder. The debug switches of the runtimes go along and may write to the folder a developer named.
- **Proxy:** the user's proxy setting reaches the instance; that a vendor program then uses it was not tried.
- **Leftovers:** Claude may leave an empty project folder. A chat from before a change of runtime in the same run is not found, because its ID was replaced.
- **Long paths:** the instance's data path is too long for the local control socket. The code logs that and goes on.
- **File size:** `build-studio-server.ts` has 503 lines, 498 of them not empty. The planned line keeps it at the limit.
- **Linux and Windows** are untried, and so are real added accounts in an instance. Linux is a condition of delivering part 1, a real Windows PC one of part 2 (DEC-038).

## Latest Authoritative Result

- Review Decision: `Pass` (ARCH-REV-005)
- Material-Premise Gate: `Pass`
- Score: overall 9.95/10; below 10: category 1 at 9.5 (AR-017)
- Notes: ready for implementation. DEC-039 holds up the delivery. Only part 1 was reviewed; parts 2 and 3 are not approved.
