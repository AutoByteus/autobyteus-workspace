# Code Review Report

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md`
- Investigation Notes Reviewed As Context: `investigation-notes.md`
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md` (SR-007 wins where it differs)
- Supplemental Task Artifacts Reviewed As Context: `data-contract.md`, `follow-ups.md`
- Relevant Solution Revision IDs: SR-005, SR-006, SR-007
- Design Review Report Reviewed As Context: `design-review-report.md`
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-001, ARCH-REV-002
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-002
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: CRR-001
- Current Review Round: 1
- Review Scope: `Full Review`
- Review Scope Evidence (round >1): `N/A`
- Trigger: Implementation Engineer, IR-002 ready
- Prior Review Round Reviewed: `N/A`
- Latest Authoritative Round: 1
- Failure-origin and delivery fields: `N/A`

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: confirmed; none

## Review Scope

- Changed implementation and behavior reviewed: `git diff 23ac2b2fac HEAD` at `9e58c88572`, tickets excluded (150 files, +3537/-863)
- Files / areas reviewed: memory homes and rule, run creation, five backends and the prompt, search and embeddings, episodic catalogs, run history, context and received files, Memory Sync, phone access, both host startups, the migration with its frozen parts, Web texts, docs, tests. Also the unchanged code that writes and reads paths inside a run folder.
- Explicit exclusions: no suite was rerun; the recorded results IMP-01 to IMP-16 were read. `personal` at `097c173c09` is not merged: a trial merge conflicts only in `docs/design-cases.md`, no source file is changed by both sides, and the incoming source adds no use of the changed memory names.

## Use Cases And Behavior Basis

- Approved requirements basis understood: each application's memory lives in its own folder, existing memory moves there at the first start, and everything the user can do with runs today keeps working (REQ-005, REQ-007).
- Design spec's use cases and production paths verified against the implementation: yes, all twelve. UC-006 and UC-007 do not reach the approved outcome for some runs (CR-001).
- Design review report and round confirmed: ARCH-REV-002 Pass
- Behavior-basis status: `Confirmed`. The requirements are clear; a premise of the design is wrong (MP-CR-001).
- Changed or newly discovered behavior, if any: none
- Remaining material ambiguity, if any: none

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Evidence |
| --- | --- | --- | --- |
| UC-001, 002, 003, 012 | `Confirmed` | `agent-run-provisioning-service.ts` and `agent-team-run-manager.ts` are the only creators; both call `placeNewRun` before the path is used. Both hosts bind the rule before they serve | - |
| UC-004, 005 | `Confirmed` | The run's folder gives the home; the scope is in the SQL and before the embedding cut | - |
| UC-006 | `Confirmed` | History, open, delete and containment follow the layout by run ID | Resume: the approved outcome is missed for runs with media (CR-001) |
| UC-007 | `Confirmed` | `ApplicationMemoryFoldersMigration.moveRuns`: rename only | The run's files still name the old folder (CR-001) |
| UC-008, 009, 010, 011 | `Confirmed` | Record A keeps the folder; sync folders per home; phone path policy; platform prompt unchanged | - |
| UC-013 | `Confirmed` | `received-files.ts` `planFor` uses the run's home | Files received before the move: see CR-001 |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related IDs | Kind | Actor / Initiator | Goal Or Event | Supported Entry Surface | Shape | Forward Production Path / Lifecycle | Expected Outcome | Independent Evidence | Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-006, UC-007; REQ-005, REQ-007; AC-008, AC-011 | `User` | A user of an application whose agent runs on the native runtime | Continue a conversation, begun before the update, that contains an image | Update, start, open the run, send a message | `Normal` | Image enters history and is pinned; update; the migration moves the run; restore from the snapshot; next request | The model still sees the image, as today | `docs/modules/agent_memory.md:138`; requirements UC-006, UC-007 | `Supported Normal Scenario` | `Use` |
| S-2 | UC-006, UC-013 | `User` | The same user, or one who worked with a paired node | Look at an attached or received file in an old conversation | Run history, conversation view | `Normal` | The raw trace or message log names the file by absolute path; the run moves | The file opens, as today | requirements UC-006, UC-013 | `Supported Normal Scenario` | `Use` |
| S-3 | Principle 17; D-3 | `Contract` | - | The folder is the only fact of where a run is | - | - | - | No second source stays in the code | `DESIGN.md`; design-spec D-3 | `Supported Normal Scenario` | `Use` |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation | Scenario | Reality Check | Consequence | Evidence | Disposition | Scope | Reason |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-1 | The move leaves absolute paths into the old run folder in the run's own files | S-1, S-2 | A user attaches a picture, updates the product, and later writes on in the same conversation. No coincidence: every such run moves at the first start | The model silently no longer gets the image; old files do not open | `evidence/CRR-001-pinned-media-after-the-move.txt`; code in CR-001 | `Promote` | This ticket | CR-001 |
| C-2 | `storedMemoryDir` is still a parameter of `getStandaloneLocation` | S-3 | Structure; not needed | Two sources for one fact, one always equal to the other | CR-002 | `Promote` | This ticket | CR-002 |
| C-3 | Reading an agent's memory folder can add an application's row to record A (`folderOf` to `allocate`) | S-3 | - | One row with the name the application would get anyway; no folder is made | design-spec, `MemoryHomeRule` boundary ("adds a row when the application has none") | `Reject` | - | Decided in the design; no problem results |
| C-4 | `application-bundles/utils` joins the large cyclic folder group at depths 2 and 3 | Dependency Rules | Structure | No new mutual pair; the module pair already existed | IMP-09; design-spec Dependency Rules, `application-of-definition.ts` row | `Reject` | - | A planned edge |
| C-5 | Until the start-up index pass, moved runs keep old keys in the search index | UC-004 | - | Rebuilt by the existing pass | design-spec Migration Plan | `Reject` | - | Accepted in the design |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | `Fail` | CR-001 | CR-001 |
| Behavior-defining supplemental artifacts | 1 | `Pass` | Prompt texts equal DEC-002; platform text unchanged | None |
| Data contract followed | 2 | `Pass` | Code writes what `data-contract.md` says; the contract itself is incomplete, scored in category 1 (CR-001) | With CR-001 |
| Persisted-data transition decision followed | 2 | `Pass` | Renames only, retry safe, two prerequisites, capability held back, as designed. The decision is incomplete (CR-001) | With CR-001 |
| Reusable owned structures | 2 | `Pass` | One `MemoryHomes`, one folder-name rule | None |
| Shared-structure tightness | 2 | `Pass` | `MemoryHome` has one subject | None |
| Data-flow spine preserved | 3 | `Pass` | DS-001 to DS-005 traced | None |
| Off-spine concern clarity | 3 | `Pass` | Sync folders and capability attach at the hosts | None |
| Task design health preserved | 4 | `Pass` | One lookup, one rule | None |
| Ownership boundary | 4 | `Pass` | No path composition outside the homes and migrations | None |
| Capability reuse | 4 | `Pass` | Record A's `allocate`, existing index pass | None |
| Repeated coordination | 4 | `Pass` | Both creators call one rule | None |
| No unjustified duplication | 4 | `Pass` | Frozen copies are migration rules | None |
| Empty indirection | 4 | `Pass` | The two process bindings each break a real cycle | None |
| Authoritative Boundary Rule | 4 | `Pass` | No caller uses homes and their internals together | None |
| Dependency graph | 5 | `Pass` | IMP-09, IMP-10: 61 module pairs before and after, 0 new mutual pairs; new edges are in the design's table (C-4) | None |
| Visible dependencies | 5 | `Pass` | Unbound rule and folders throw | None |
| Interface clarity | 6 | `Pass` | `ofPath`, `ofRunKey`, `list` each take one identity | None |
| File responsibility | 7 | `Pass` | - | None |
| File placement | 7 | `Pass` | As in the design's file plan | None |
| Flat vs over-split | 7 | `Pass` | - | None |
| Naming | 8 | `Pass` | "Memory home" is used throughout and is in `GLOSSARY.md` | None |
| Patch-on-patch | 9 | `Pass` | - | None |
| Test scenarios and assertions | 11 | `Pass` | F-1 to F-12, scope before limit, real starts on released data. No case holds a path into the run's own folder; required with CR-001 | With CR-001 |
| Fixtures reusable | 11 | `Pass` | `memory-folders-on-disk.ts`, `platform-memory-homes.ts` | None |
| No stale tests | 11 | `Pass` | - | None |
| Tests outside the picked groups | 11 | `Pass` | None | None |
| Added tests placed and named | 11 | `Pass` | Folder and name fit the groups | None |
| Catalog entries and check | 11 | `Pass` | IMP-09: `check:test-catalog` OK | None |
| API/E2E readiness | 11 | `Pass` | Structure is ready; the stage waits for CR-001 | After CR-001 |

## Source File Size And Structure Audit (If Applicable)

Non-empty lines at the head. No changed source file is over 500; the ones over 300 that grew:

| Source File | Added / Removed | After | `>500` | `>220` Delta | SoC / Ownership | Placement | Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `agent-episodic-catalog/services/episodic-catalog.ts` | +90 / -39 | 336 | `Pass` | Pass | Pass | Pass | - | None |
| `agent-memory/services/run-folder-discovery.ts` | +38 / -28 | 346 | `Pass` | Pass | Pass | Pass | - | None |
| `agent-execution/services/agent-run-provisioning-service.ts` | +23 / -14 | 326 | `Pass` | Pass | Pass | Pass | - | None |
| `agent-team-execution/services/agent-team-run-manager.ts` | +6 / -0 | 465 | `Pass` | Pass | Pass | Pass | - | None |
| `embeddings/embedding-index.ts` | +9 / -4 | 407 | `Pass` | Pass | Pass | Pass | - | None |
| `standalone-application-host/start-standalone-application-host.ts` | +2 / -0 | 434 | `Pass` | Pass | Pass | Pass | - | None |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | `Pass` | The stored `memoryDir` is still written for waiting migrations: recorded deviation, reason holds |
| No legacy old-behavior retention in changed scope | `Pass` | - |
| Dead code removed in the touched files and modules (Core Principle 17) | `Fail` | CR-002 |

## Dead / Obsolete / Legacy Items Requiring Removal

| Item / Path | Type | Evidence | Why It Must Be Removed | Required Action |
| --- | --- | --- | --- | --- |
| `storedMemoryDir` in `agent-memory/services/agent-memory-location-service.ts:47-53` and its four callers | `LegacyBranch` | CR-002 | It always equals the path the layout gives | Remove the parameter and the arguments |

## Docs-Impact Verdict

- Docs impact: `Yes`
- Why: `docs/modules/agent_memory.md` says in its new section that the migration changes no file (Memory Homes, "Renames only"), and at line 138 that a migration that moves run folders must rewrite media strings. Lines 118-123 still speak of "consuming already-persisted run metadata" for a run's path.
- Files or areas likely affected: `autobyteus-server-ts/docs/modules/agent_memory.md`; `data-contract.md`; the migration rule added to `data_migration_guideline.md`

## Additional Material Premise Validation (When Required)

### Upstream Design-Review Material-Premise Decisions

| Premise ID | Current Status | Changed Evidence / Reason |
| --- | --- | --- |
| MP-001, MP-002, MP-003 | `Confirmed` | - |

### `MP-CR-001`: a run folder holds absolute paths into itself, apart from `run_metadata.json.memoryDir`

- Origin: `New`; the design assumes the opposite (design-spec, Migration Plan and reference check 8: "Attachments are relative to the run folder")
- Related requirement: REQ-005, REQ-007
- Relevant use cases: UC-006, UC-007, UC-013
- Coherent product goal: continue or read a conversation begun before the update
- Scenario validity: `Supported Normal Scenario`
- Initiating basis kind: `Operational` (first start after the update), then `User` (opens and continues the run)
- Independent trigger: the update itself; it happens once to every existing application run
- Support evidence: UC-006, UC-007; the written rule in `agent_memory.md:138`, `collaboration_model.md:187-191` and `autobyteus-ts/docs/agent_memory_design.md` (section 6, end)
- Forward path: `MemoryManagerWorkingContextController.pinMedia`, `working_context_snapshot.json`, the move, restore, `sanitizeMediaInputMessages`
- Lifecycle preconditions and consequence: the run exists before the update; its media is left out of every later request
- Reachability: `Reachable`
- Review consequence: CR-001. The design's own escalation trigger covers it ("a stored absolute run path other than `run_metadata.json.memoryDir`").

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 7 | CR-001 |
| 2 | `Data Contract And Data-Model Tightness` | 10 | - |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | - |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | - |
| 5 | `Dependency Graph And Direction` | 10 | - |
| 6 | `API / Interface / Query / Command Clarity` | 10 | - |
| 7 | `Separation Of Concerns And File Placement` | 10 | - |
| 8 | `Naming Quality And Local Readability` | 10 | - |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | - |
| 10 | `Cleanup Completeness` | 8 | CR-002 |
| 11 | `Tests And API/E2E Readiness` | 10 | - |

Overall: 9.5. The pass bar (9.2 in every category) is missed in categories 1 and 10.

## Findings

### CR-001: After the move, a run's files still name its old folder, so its images are lost to the model (High, category 1)

- Protects: UC-006, UC-007, UC-013; REQ-005, REQ-007; AC-008, AC-011. Gate: C-1, MP-CR-001.
- **Problem.** `moveRuns` (`app-data-migrations/migrations/application-memory-folders/application-memory-folders-migration.ts`) renames the folder and rewrites nothing. A native run's `working_context_snapshot.json` names its pinned images, audio and video by absolute path (`autobyteus-ts/src/memory/store/working-context-snapshot-store.ts:82-98`, `memory-manager-working-context-controller.ts:107-115`). After the move those paths lead nowhere.
- **Reproduced** on made-up data with the real store, migration and sanitizer: the migration reports `SUCCEEDED`, the file is in the new folder, the snapshot names the old one, and the images in the request go from 1 to 0 (`evidence/CRR-001-pinned-media-after-the-move.txt`). The user sees no error. Team members use the same store.
- **It breaks a written rule:** `autobyteus-server-ts/docs/modules/agent_memory.md:138`, "A migration that moves run folders must rewrite media strings that name the run's own media folder, or those images are left out of each request." The same is in `docs/design/collaboration_model.md:187-191` and `autobyteus-ts/docs/agent_memory_design.md`.
- **Other absolute paths into the run folder** (found by reading the code, not run):
  - Raw traces of native runs. Attached images, audio and video are resolved to a local path first (`agent-execution/input/agent-run-provider-input-normalizer.ts:29`) and stored so (`autobyteus-ts/src/memory/raw-trace-ingestion.ts:149-170`). The conversation view gives that path to the page (`run-history/projection/history-run-events.ts:53-56`).
  - Message logs. `referenceFiles` holds absolute paths, for files received from another node `<agent folder>/received_files/...` (`remote-collaboration/inbound/received-files.ts:169-178`, `run-history/store/message-log.ts:35`). `message-reference-content-reader.ts:68-76` then answers "The referenced file is not available."
  - Text already in a conversation that names a non-image attachment by its path (`autobyteus-ts/src/agent/message/context-file-reference-section.ts:115`). The agent cannot open that file again under the old path. For Claude and Codex this text is in the provider's own session.
- **Required.** Revise the design and the data contract:
  1. List every absolute path a run folder stores into itself, with writer and reader, and decide for each one: rewritten, resolved by the reader, or accepted with its reason.
  2. Pinned media must keep reaching the model. Two possible ways: the migration rewrites the old prefix, or the store resolves the run's own media by its last two path segments, as `pinnedFileNameOf` already does for cleaning. The second fits D-3 ("the folder is the fact") and changes the written rule. The choice is the designer's.
  3. If the migration rewrites, a stop between rename and rewrite must be repaired by the next start. Today the migration looks only at what is still in `memory/`, so it would never see that run again.
  4. Tests: a media shape in the inventory (an Agent run and a Team member), an interrupted attempt if files are rewritten, and a resumed moved run whose request still carries the image. "Every file unchanged" in F-1 and F-2 changes accordingly if the migration rewrites.
  5. Correct "Renames only: no file changes" in `agent_memory.md`, and the three places that hold the rule if it changes.
- Proportionate: every existing application run moves once, with no way back to the old folder.
- Classification and owner: `Design Impact`, Solution Designer. The code follows the approved design; the design's premise is wrong.

### CR-002: `storedMemoryDir` is a second source for a run's folder that D-3 made pointless (Medium, category 10)

- Protects: D-3 ("a run's `memoryDir` is the folder it is in") and Core Principle 17. Gate: C-2.
- **Problem.** `AgentMemoryLocationService.getStandaloneLocation` still prefers `storedMemoryDir` over the layout (`agent-memory/services/agent-memory-location-service.ts:47-53`). Four callers pass `stored.memoryDir`: `compositions/collaboration-composition.ts:388`, `compositions/failed-turn-continuation-composition.ts:31`, `compositions/run-failure-facts.ts:26`, `agent-execution/runtime/application-conversation-runs.ts:59`. Since D-3 that value is the layout's own path, so the branch decides nothing, and its name says the opposite of the new comments in two of these files. The design's Removal Plan names the same argument only in `agent-run-status-projection-service.ts`.
- **Required.** Remove the parameter and the four arguments; the callers keep their check that the record exists. Correct `docs/modules/agent_memory.md:118-123`, which still offers "consuming already-persisted run metadata" as a source of the path. The handoff's "Dead code ... removed: Yes" then holds.
- Classification and owner: `Local Fix`, Implementation Engineer, in the round after the design revision.

## Follow-ups

- Follow-ups this review added: None

## Classification

`Design Impact` (CR-001), with one `Local Fix` (CR-002) for the implementation round that follows.

## Recommended Recipient

- `/solution_designer`

## Residual Risks

- The branch needs `personal` at `097c173c09` or later before delivery; the only conflict today is in `docs/design-cases.md`.
- Eight document commits carry the computer's default author identity (handoff, Known Risks); delivery decides on rewriting them.
- FU-004, FU-006 and FU-007 are recorded as failing on the base too; read, not rerun.

## Latest Authoritative Result

- Review Decision: `Fail`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Fail` (MP-CR-001 contradicts a design premise)
- Score: 9.5; category 1 is 7 (CR-001), category 10 is 8 (CR-002)
- Failure Origin: `N/A`
- Recommended Recipient: `/solution_designer`
- Notes: apart from these two findings the change follows the design in structure, ownership, dependencies and tests.
