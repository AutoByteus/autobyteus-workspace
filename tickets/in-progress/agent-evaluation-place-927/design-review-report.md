# Design Review Report

**Result of round 4: Fail, overall 9.4/10.** The new rule for test chats is right: output goes into the instance's folder, and only the rest is deleted by ID. Three points stop it. Grok refuses to start with linked settings when the user has a sandbox profile (AR-014). Codex's own delete leaves generated images (AR-015). The approved AC-012 does not allow what stays in Antigravity's list until the user agrees (AR-016). Tools, start, keys and lifecycle keep their verdicts from round 3.

## Review Round Meta

- Upstream Requirements Doc: [requirements-doc.md](requirements-doc.md), part 1 only
- Upstream Investigation Notes: [investigation-notes.md](investigation-notes.md), E-28 to E-55
- Upstream Solution Revision Record: [solution-revision-record.md](solution-revision-record.md)
- Reviewed Design Spec: [design-spec.md](design-spec.md)
- Supplemental Task Artifacts Reviewed: [handoff-architecture-review.md](handoff-architecture-review.md), [code-review-report.md](code-review-report.md) (CR-001 to CR-004), `probes/revision/`
- Relevant Solution Revision IDs: SR-051
- Architecture Review Revision Record: [architecture-review-revision-record.md](architecture-review-revision-record.md)
- Current Architecture Review Revision ID: `ARCH-REV-004`
- Current Review Round: 4
- Trigger: the rule for test chats, revised after CR-004
- Prior Review Round Reviewed: 3
- Latest Authoritative Round: 4
- Current-State Evidence Basis: code and documents at `9c29b7a710`; Grok's guide on this Mac; two own trials in private folders without a sign-in (`probes/architecture-review/`), Grok 2.0.31 and Codex 0.180.0 on macOS; a count, by name only, of chat IDs in the vendors' folders here; the module-graph check with the new import in a throwaway copy. No product build, test suite, live vendor call, Linux or Windows run.

Paths below are relative to `autobyteus-server-ts/src` unless they start with `docs/` or another package. Verdicts not touched by the revision are carried from ARCH-REV-001 to ARCH-REV-003.

## Routing Classification Review

- Task size: `Medium`. Architectural risk: `High`
- Classification rationale reviewed: yes. Keys go to a second server, processes are started and ended, files in the user's home are deleted
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`, except one open approval (AR-016)
- Approved requirements / intended behavior understood: REQ-007, 012, 013, 016, the instance part of REQ-009 and 023; AC-012, 013, 023, 025
- Relevant existing behavior and evidence confirmed: server shutdown, key resolution, runtime accounts, temporary computers, tool wiring, run records
- Scope guardrail confirmed: yes. DEC-024 and DEC-032 to DEC-035 were not reopened. `keysNotCopied` follows from REQ-012
- Approved change, preserved behavior, and outside scope understood: yes. Parts 2 and 3 were not reviewed
- Every prospective blocking `Design Impact` finding is traceable to an approved ID: `Yes`
- Remaining material ambiguity: DEC-040 is open (AR-016). DEC-039 is open too, but it concerns the app's own server, not this design
- Use cases missing from the design: none
- Statements about existing code, opened at their lines: hold. Statement about Codex's `thread/delete`: does not hold (AR-015)

| UC ID | UC Status | Alignment With Approved Intent | Trigger And Current-State Evidence | Spines And Target Outcome | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-014 | New | Fail | Fail | Fail | Open | AR-014, AR-015, AR-016 |
| UC-008 | New | Pass | Pass | Pass | Confirmed | - |
| UC-007 | New | Pass | Pass | Pass | Confirmed | - |
| UC-009 | New | Pass | Pass | Pass | Confirmed | - |
| UC-011 | New | Pass | Pass | Pass | Confirmed | - |
| UC-012 | Passing through | Pass | Pass | Pass | Confirmed | - |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose Clear? | Linked? | Complete? | Consistent? | Status Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `probes/instance/`, `probes/revision/` | Pass | Pass | Pass | Pass | Pass | - |
| `investigation-notes.md` | Pass | Pass | Fail | Pass | Pass | E-54 covers two kinds of output; Codex needs a third (AR-015) |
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
| Grok's private home (linked settings) | Pass | Pass | Fail | Fail | Pass | Fail (AR-014) |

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
| Links to the user's settings | Pass | Fail | N/A | Fail | `linkSettings` fits Claude and Codex, not Grok's settings files (AR-014) |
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

Module graph: the project's `check.mjs --base HEAD~1`, type-only imports included, on the built code at `9c29b7a710` with the one new import (`evaluation-instance-folder.ts` → `account-folders/link-shared-entries`). Exit 0, no new pair of folders that import each other, no finding. The result for the other imports is in ARCH-REV-003.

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
| Deleting and rewriting in the user's Grok home, `prompt_history.jsonl` included | Pass | Pass | Pass | Pass | Replaced by the private home |

## Legacy / Backward-Compatibility Verdict

| Area | Exists? | Clean cut? | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Whole change | No | Pass | Pass | - |

## Change / Refactor Safety Verdict

| Area | Sequence realistic? | Seams explicit? | Cleanup explicit? | Verdict |
| --- | --- | --- | --- | --- |
| Shutdown first, then area, tools, proof | Pass | Pass | Pass | Pass |
| The new rule on the built code | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed? | Present? | Avoided shape? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Tool calls | Yes | Pass | Pass | Pass | - |
| The instance's environment | Yes | Pass | Pass | Pass | - |

## Design Walk Verdict

`Fail`. Walked for the new rule, UC-014:

| Situation | Result |
| --- | --- |
| Long output or background command, four runtimes | Nothing left (E-54) |
| The tested agent on Codex makes an image | The image stays (AR-015) |
| Grok, and the user has a sandbox profile | The tested agent does not start (AR-014) |
| The first message of a test on Antigravity | Its beginning stays; approval open (AR-016) |
| DeepSeek Harness, AutoByteus | Their chats lie in the instance's data and go with it |
| An instance inside an instance | It takes both Grok settings from the outer one; works |
| Crash, then the next start | Grok's home and Claude's output go with the folder |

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
- Review consequence: AR-014

### MP-006 — A tested agent on Codex makes an image

- Related requirement: REQ-016, AC-012
- Relevant use case: UC-014
- Initiating basis kind: `User`
- Independent trigger: a test task that asks for an image; Codex has an image tool
- Support evidence: `~/.codex/generated_images` here holds 22 folders named by a chat ID; 3 belong to chats that AutoByteus started. The installed Codex 0.180.0 still names this folder
- Forward path: the agent makes an image → Codex saves it in `generated_images/<chat ID>/` → stop → `thread/delete` answers without an error → the folder is still there
- Preconditions and consequence: output of the tested agent stays in the user's home for good
- Reachability: `Reachable`
- Review consequence: AR-015

## Unresolved Approved-Behavior Or Current-State Gaps

DEC-040, asked on 2026-12-30 (AR-016).

## Review Decision

`Fail`

## Findings

AR-001 to AR-013 are resolved ([record](architecture-review-revision-record.md)).

### AR-014 — Grok refuses to start with linked settings when a sandbox profile is set

- Type, severity and category: `Design Impact`, `Medium`, 2. Protects: REQ-013, AC-025
- Scope status: `Within Approved Scope`. Changes approved behavior: `No`
- Where: "Grok's private home gets links to the user's settings"; environment step 5
- Problem: with a sandbox profile, Grok accepts these settings only as real files. It ends with "could not apply the 'workspace' sandbox profile ... Refusing to start". The same user's Grok agents start in the app.
- Evidence: `probes/architecture-review/grok-links.mjs`, macOS, started as the product starts it:

| Entry in the private home, profile `workspace` | Result |
| --- | --- |
| Real `config.toml`, no links | starts |
| Linked: `config.toml`, `sandbox.toml`, `requirements.toml`, `managed_config.toml`, `hooks`, `hooks-paths`, `disabled-hooks`, `team_hooks.json` (each tried alone) | refuses |
| Linked: `skills`, `managed-skills`, `plugins`, `installed-plugins`, `agents`, `rules`, `AGENTS.md` | starts |
| All files and `hooks` real, the other folders linked | starts |

  Not tried: `lsp.json`, `workflows`, `roles`, `personas`. By the guide (`18-sandbox.md:150`), the two `.sig.json` files may be neither a symbolic nor a hard link on macOS.
- Required update: the settings files and `hooks` become real copies in the private home; folders that Grok accepts as links can stay links. State the two groups in the design. The copies go with the instance's folder.
- Please also check: under a profile, Grok may write only in the working folder, its own home and the temporary folders (`18-sandbox.md`, Built-in Profiles). The user's `auth.json` then lies outside. State whether a sign-in can still be read under `strict` and renewed under `workspace`, or name it under Limits. I did not try this.
- Recommended recipient: `/solution_designer`

### AR-015 — Codex's own delete is not complete: generated images stay

- Type, severity and category: `Design Impact`, `Medium`, 11. Protects: REQ-016, AC-012
- Scope status: `Within Approved Scope`. Changes approved behavior: `No`
- Where: the table per runtime, "its own delete is complete (E-54)"
- Problem: `thread/delete` leaves `generated_images/<chat ID>/`. E-54 tried a long output and a background command, not an image. By the design's Limits the user would be told that no output of the tested agent stays.
- Evidence: `probes/architecture-review/codex-delete.mjs`: after a successful `thread/delete`, `generated_images/<ID>/` and `visualizations/<year>/<month>/<day>/<ID>/` were still there. The files were placed by hand, because the scripted model did not make Codex save one. That real chats make them: MP-006; for `visualizations`, 63 folders here, 1 of an AutoByteus chat.
- Required update: rule 2 already covers it. After `thread/delete`, delete the entries with the complete ID in these two folders, as for Claude and Antigravity, and correct the table.
- Same check for Antigravity: `annotations/` also has the chat ID in its file names, 15 of them from AutoByteus chats, the newest from 2026-10-14; newer chats have none. Add the folder or say why not.
- Recommended recipient: `/solution_designer`

### AR-016 — What stays in Antigravity's list is not approved yet

- Type, severity and category: `Requirement Gap`, `High`, 1. Concerns: AC-012, DEC-040
- Scope status: `Within Approved Scope`. Changes approved behavior: `Yes`, it narrows AC-012
- Problem: AC-012 as approved says that the chats of the test runs are gone. The design leaves one row with the beginning of the first message and does not edit that database. The package says the design does not depend on the user's answer. That holds for a yes. After a no, the design for Antigravity has to change.
- The question is asked and the recommendation is reasonable. I only can't pass a design against the approved text.
- Required update: the user's answer to DEC-040, recorded in AC-012. A yes closes this finding without a change of the design.
- DEC-039 is no finding: the instance itself ends with its server, as the design says. Delivery waits for that answer.
- Recommended recipient: `/solution_designer`

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 7 | AR-016 |
| 2 | `Data Contract And Persisted Data` | 8 | AR-014 |
| 3 | `Data-Flow Spines` | 10 | - (carried from ARCH-REV-003) |
| 4 | `Boundary Encapsulation` | 10 | - (carried from ARCH-REV-003) |
| 5 | `Ownership Overlap And Reuse` | 10 | - |
| 6 | `Dependency Graph` | 10 | - |
| 7 | `Interface Boundaries` | 10 | - (carried from ARCH-REV-003) |
| 8 | `Shared Structures` | 10 | - (carried from ARCH-REV-003) |
| 9 | `Owner-To-File Mapping` | 10 | - |
| 10 | `Removal And Legacy` | 10 | - |
| 11 | `Design Walk` | 8 | AR-015 |

Overall: 9.4/10 (103 of 110).

## Classification

`Design Impact` (AR-014, AR-015), and one `Requirement Gap` (AR-016) that waits for the user's answer.

## Recommended Recipient

`/solution_designer`

## Residual Risks

Not findings.

- **Other kinds of output:** the trials cover long output, background commands and, here, Codex's images. The rule limits the damage: what is missed stays, nothing of the user is deleted.
- **Renewal of the Grok sign-in** from two homes was not seen for real; the shared lock was (E-53). Private Grok homes on Linux, with an added account and with nobody signed in are checked with the built app.
- **Table per runtime:** one sentence that DeepSeek Harness and AutoByteus keep their chats in the instance's data would complete it.
- **No root:** when `RunningAgents.rootOf` answers `null` for an agent that is not an application's, the design does not say what happens. No supported case is known. Refuse the start with `EVALUATION_INSTANCE_UNAVAILABLE`; an instance without a known owner could never be seen as ended.
- **Settings without the prefix:** I went through all names the server reads and found none that must be stopped and has no row. `APP_ENV` only names the database file in the instance's own folder. The debug switches of the runtimes go along and may write to the folder a developer named.
- **Proxy:** the user's proxy setting reaches the instance; that a vendor program then uses it was not tried.
- **Leftovers:** Claude may leave an empty project folder. A chat from before a change of runtime in the same run is not found, because its ID was replaced.
- **Long paths:** the instance's data path is too long for the local control socket. The code logs that and goes on.
- **File size:** `build-studio-server.ts` has 503 lines, 498 of them not empty. The planned line keeps it at the limit.
- **Linux and Windows** are untried, and so are real added accounts in an instance. Linux is a condition of delivering part 1, a real Windows PC one of part 2 (DEC-038).

## Latest Authoritative Result

- Review Decision: `Fail` (ARCH-REV-004)
- Material-Premise Gate: `Pass`; MP-005 and MP-006 are reachable
- Score: overall 9.4/10; below the bar: category 1 at 7 (AR-016), category 2 at 8 (AR-014), category 11 at 8 (AR-015)
- Notes: the direction of the new rule stands. Only part 1 was reviewed; parts 2 and 3 are not approved.
