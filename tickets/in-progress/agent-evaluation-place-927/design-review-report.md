# Design Review Report

**Result of round 2: Fail (`Design Impact`), overall 9.5/10.** All nine findings of round 1 are resolved. The revision brings three new ones, all Medium: a new owner repeats an existing one (AR-010), one silent key service makes other keys look missing (AR-011), and settings the user added himself are dropped (AR-012). None changes approved behavior.

## Review Round Meta

- Upstream Requirements Doc: [requirements-doc.md](requirements-doc.md), part 1 only
- Upstream Investigation Notes: [investigation-notes.md](investigation-notes.md), E-28 to E-51
- Upstream Solution Revision Record: [solution-revision-record.md](solution-revision-record.md)
- Reviewed Design Spec: [design-spec.md](design-spec.md)
- Supplemental Task Artifacts Reviewed: [handoff-architecture-review.md](handoff-architecture-review.md), `probes/revision/`, `docs/design-cases.md` Case 96
- Relevant Solution Revision IDs: SR-048
- Architecture Review Revision Record: [architecture-review-revision-record.md](architecture-review-revision-record.md)
- Current Architecture Review Revision ID: `ARCH-REV-002`
- Current Review Round: 2
- Trigger: the design revised after ARCH-REV-001
- Prior Review Round Reviewed: 1
- Latest Authoritative Round: 2
- Current-State Evidence Basis: code and documents at `641a3ff653`; two small trials with the installed app's compiled code, 1.5.22-beta.7 (AR-011, AR-012), invented values only; the module-graph check with stub files in a throwaway copy. No product build, test suite, live vendor call, Linux or Windows run. The designer's trials E-50 and E-51 were read, not repeated.

Paths below are relative to `autobyteus-server-ts/src` unless they start with `docs/` or another package. Verdicts not touched by the revision are carried from ARCH-REV-001.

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
- Remaining material ambiguity: none in the requirements
- Use cases missing from the design: none
- Statements about existing code, opened at their lines: hold, except that keys can be put in side by side (AR-011)

| UC ID | UC Status | Alignment With Approved Intent | Trigger And Current-State Evidence | Spines And Target Outcome | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-014 | New | Pass | Pass | Pass | Confirmed | AR-012 |
| UC-008 | New | Pass | Pass | Pass | Confirmed | AR-011 |
| UC-007 | New | Pass | Pass | Pass | Confirmed | - |
| UC-009 | New | Pass | Pass | Pass | Confirmed | - |
| UC-011 | New | Pass | Pass | Pass | Confirmed | AR-010 |
| UC-012 | Passing through | Pass | Pass | Pass | Confirmed | - |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose Clear? | Linked? | Complete? | Consistent? | Status Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `probes/instance/`, `probes/revision/` | Pass | Pass | Pass | Pass | Pass | - |
| `investigation-notes.md` | Pass | Pass | Pass | Pass | Pass | - |
| `docs/design-cases.md`, Case 96 | Pass | Pass | Pass | Pass | Pass | - |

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
| `keysNotCopied` | Pass | Pass | Pass | Pass | Pass | Pass; how it is filled: AR-011 |
| The instance's environment | Pass | Pass | Fail | Fail | Pass | Fail (AR-012) |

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
| Chat IDs from disk | Pass | Pass | Pass | Pass | `RunRecords` uses the existing readers |
| Was this conversation stopped, archived or deleted? | Fail | Fail | Fail | Fail | AR-010 |

## Ownership Overlap Verdict

| Item | Owners | Design's verdict | Holds? | Problem |
| --- | --- | --- | --- | --- |
| Create, remove, sweep | `computers/`, `EvaluationInstances` | Separate | Pass | - |
| Server environment | `serverRuntimeEnv.ts`, `ModelAccess` | Separate | Pass | - |
| Account of a runtime | `RuntimeAccounts` | One | Pass | - |
| Ending what a server started | `ServerProcessShutdown` | One | Pass | - |
| Checking a package folder | `computers`, the instance's import | Separate | Pass | - |
| Whether a conversation has ended | `restart-resume/root-history.ts:32`, `InstanceCaller` | Not listed | Fail | AR-010 |

## Dependency Graph Verdict

Module graph: the project's `check.mjs --base HEAD~1`, type-only imports included, on `641a3ff653` with stub files for every import in the design's table. Exit 0, no new pair of folders that import each other; also with `RootHistory` in place of the history catalogs (AR-010). As in round 1, three findings need a recorded reason in the implementation.

The planned graph is explicit: `Pass`. AR-010 changes the row of `evaluation-instance-caller.ts`.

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
| Nine files in `evaluation-instances/` | Pass | Pass | N/A | Pass | - |
| Documents to change | Pass | Pass | N/A | Pass | - |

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
| The instance's environment | Yes | Pass | Pass | Pass | - |

## Design Walk Verdict

`Fail`: AR-011. The walks of UC-009 and UC-011 now hold, also for a sleeping run, a hanging stop and a tested team.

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
- Review consequence: AR-007, resolved; what a silent Qwen does to the other keys is AR-011

### MP-004 — The user saved a setting of his own that agents need

- Related requirement: REQ-013, AC-025
- Relevant use case: UC-014
- Initiating basis kind: `User`
- Independent trigger: Settings, the list of raw server settings, "Enter new setting key"
- Support evidence: `autobyteus-web/components/settings/ServerSettingsManager.vue:121`; `services/server-settings-service.ts` keeps it as "Custom user-defined setting"
- Forward path: the user saves `HTTPS_PROXY` → `AppConfig.set` writes the settings file and `process.env` → agents of the app start with it → an evaluation instance starts
- Preconditions and consequence: step 2 of the design's table removes every saved name, and step 3 does not bring this one back. The tested agent can't reach its model, although the runtime works in the app
- Reachability: `Reachable`
- Review consequence: AR-012

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Fail`

## Findings

AR-001 to AR-009 are resolved ([record](architecture-review-revision-record.md)). The three below are new, `Design Impact`, `Within Approved Scope`, change no approved behavior, and go to the Solution Designer.

### AR-010 — `InstanceCaller` decides again what `RootHistory` already answers

- Severity and category: `Medium`, 5. Protects: AC-023, UC-011
- Problem: the rule for "ended" is right, but the app already has one owner for it. With a second one, a later change of what counts as stopped reaches only one of them: the app would wake a conversation whose instance is gone, or the other way round. The overlap check does not name it.
- Evidence:
  - `restart-resume/root-history.ts:32`: "whether a root was stopped on purpose, archived or deleted". `stateOf(root)` returns `present`, `terminated`, `archived` or `gone`, from the same three catalogs and the same two fields.
  - An agent inside an Org: `compositions/runtime-account-restart-composition.ts:44` finds the Org with `containedInOf`; `RootHistory` then answers for it.
  - `build-studio-server.ts:402` already hands `restartResume.history` to another area.
- Required update: `InstanceCaller` keeps the calling root, with the Org for a run inside one, and asks `RootHistory.stateOf`, passed in by the composition. The imports of the three catalogs and of `RunOwnAgentsReader` go. Add the row to the overlap check.
- Proportionate because: it removes code and four imports. The graph check passes.

### AR-011 — One silent key service makes other keys look missing

- Severity and category: `Medium`, 11. Protects: REQ-012, AC-025, UC-008. Premise: MP-003
- Problem: "The keys are put in side by side, so one slow provider costs 10 s at most" does not hold. The instance's Key Vault makes one change after another, and Qwen's check runs inside its turn. When Qwen gives no answer, the keys behind it pass their 10 s too. They are named in `keysNotCopied` and stored a moment later, so the caller tells the user that a working key is missing.
- Evidence: `key-vault/key-vault.ts:59` (`serialized`) and `:176`; the check may wait 15 s (`autobyteus-ts/src/llm/openai-compatible-endpoint-discovery.ts:3`). Tried with the installed app's `KeyVault` and a Qwen check without an answer:

| Key | At 10 s | In the end |
| --- | --- | --- |
| Qwen | given up | not stored |
| OpenAI | given up | stored at 15 s |
| Anthropic | given up | stored at 15 s |

- Required update: an order and a limit that fit the queue, for example all other keys first and Qwen last. Say what `keysNotCopied` means when a key arrives after its limit, and that it fits into the 50 s of the start together with the custom providers, which ask their provider as well (`llm-provider-service.ts:120`).
- Proportionate because: an order and one sentence. Key Vault stays as it is.

### AR-012 — Settings the user added himself are missing in an instance

- Severity and category: `Medium`, 2. Protects: REQ-013, AC-025. Premise: MP-004
- Problem: step 2 removes every name in the settings file, and step 3 brings back a fixed list. The settings page also takes names of the user's own, and the app gives those to its agents. A proxy saved there is lost, against step 1, which wants proxies kept.
- Evidence: MP-004. Tried by applying the design's rule to invented settings, with the installed app's check of allowed names:

| Setting | Settings page accepts it | In the instance |
| --- | --- | --- |
| `HTTPS_PROXY`, `NODE_EXTRA_CA_CERTS` | yes | no |
| `CODEX_APP_SERVER_APPROVAL_POLICY` | yes | no |
| `MEDIA_OPERATION_TIMEOUT_MS` (a setting of the app) | yes | no |
| `OLLAMA_HOSTS` | yes | yes |

- Required update: remove the names the app itself knows and those that hold a secret (`isSensitiveSettingName`), and keep what the user added. Say which list decides. Add `MEDIA_OPERATION_TIMEOUT_MS` and `CODEX_APP_SERVER_APPROVAL_POLICY` to step 3, or say why not.
- Proportionate because: one changed rule in the table.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 10 | - |
| 2 | `Data Contract And Persisted Data` | 8 | AR-012 |
| 3 | `Data-Flow Spines` | 10 | - |
| 4 | `Boundary Encapsulation` | 10 | - (carried from ARCH-REV-001) |
| 5 | `Ownership Overlap And Reuse` | 8 | AR-010 |
| 6 | `Dependency Graph` | 10 | - |
| 7 | `Interface Boundaries` | 10 | - |
| 8 | `Shared Structures` | 10 | - (carried from ARCH-REV-001) |
| 9 | `Owner-To-File Mapping` | 10 | - |
| 10 | `Removal And Legacy` | 10 | - (carried from ARCH-REV-001) |
| 11 | `Design Walk` | 8 | AR-011 |

Overall: 9.5/10 (104 of 110).

## Classification

`Design Impact`

## Recommended Recipient

`/solution_designer`

## Residual Risks

Not findings; the design may take them up.

- **Applications:** an application can let a quiet agent sleep with `shutDownIfIdle`, and that is recorded as `terminatedAt` (`agent-run-service.ts:198`), so its instance goes. A member of an application's Team has no history row of its own, so by the rule its start would count as ended at once. No application with these tools is known. Refusing them there with `EVALUATION_INSTANCE_UNAVAILABLE` would settle both.
- **Model change:** the design's row holds. A user stops the conversation before he changes its model, and AC-023 lets the instance go after a stop.
- **Codex's `thread/delete`:** `CodexAppServerClientManager` takes the environment from the account it is given. Give it one with the stored folder and an ID of its own; with the ID of an account in use it may join that account's running client.
- **Settings in an instance:** limits such as the compaction ratio start with `AUTOBYTEUS_` and are removed, so a tested agent on the AutoByteus runtime uses the defaults.
- **Leftovers:** Claude may leave an empty project folder. A chat from before a change of runtime in the same run is not found, because its ID was replaced.
- **Long paths:** the instance's data path is too long for the local control socket. The code logs that and goes on.
- **File size:** `build-studio-server.ts` has 503 lines, 498 of them not empty. The planned line keeps it at the limit.
- **Linux and Windows** are untried. The design makes that a condition of delivery, which is right.

## Latest Authoritative Result

- Review Decision: `Fail` (ARCH-REV-002)
- Material-Premise Gate: `Pass`
- Score: overall 9.5/10; below 10: category 2 at 8 (AR-012), 5 at 8 (AR-010), 11 at 8 (AR-011)
- Notes: no finding needs new user approval.
