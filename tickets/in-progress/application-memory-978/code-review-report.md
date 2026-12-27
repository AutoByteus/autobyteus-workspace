# Code Review Report

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (SR-009, DEC-005)
- Investigation Notes Reviewed As Context: `investigation-notes.md`
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md` (SR-009)
- Supplemental Task Artifacts Reviewed As Context: `data-contract.md`, `follow-ups.md`
- Relevant Solution Revision IDs: SR-009 (earlier rounds: SR-005 to SR-008)
- Design Review Report Reviewed As Context: `design-review-report.md`
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-004 (earlier rounds: ARCH-REV-001 to ARCH-REV-003)
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-004 (earlier rounds: IR-002, IR-003)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: CRR-004
- Current Review Round: 4
- Review Scope: `Targeted Delta Review`
- Review Scope Evidence (round >1): `git diff 54dbb1589f dd5a9c8e0a`, tickets left out, holds eight documents and one new test (9 files, +183/-16). No product source changed since `2a1320d736`, the commit CRR-002 passed.
- Trigger: Implementation Engineer, IR-004 ready (answers CRR-003 through SR-009)
- Prior Review Round Reviewed: 3 (CRR-003)
- Latest Authoritative Round: 4
- Relevant API/E2E Revision IDs: API-REV-001 (Fail; its evidence for API-07 and API-08 is the proof the documents are checked against)
- Failure-origin and delivery fields: `N/A`

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: confirmed; none

## Review Scope

- Changed implementation and behavior reviewed: the delta `54dbb1589f..dd5a9c8e0a`. Round 1 reviewed the whole change at `9e58c88572`, round 2 the corrections at `2a1320d736`.
- Files / areas reviewed: the eight changed documents, the new test, SR-009 with DEC-005, ARCH-REV-004, IMP-24, IMP-25, the IR-004 test plan. All tracked documents and source texts were searched again for a statement that search or the node's global folder covers every agent, and for a statement that a continued conversation gets the current instructions.
- Checks run by the reviewer: the searches only. IMP-24 and IMP-25 are clear and cover the committed files, so they were not rerun.
- Explicit exclusions: nothing was run on Windows. `personal` is still at `6711554fb0` and not merged; the only conflict is in `docs/design-cases.md`.

## Use Cases And Behavior Basis

- Approved requirements basis understood: each application's memory lives in its own folder, existing memory moves there at the first start, and everything the user can do with runs today keeps working (REQ-005, REQ-007).
- Design spec's use cases and production paths verified against the implementation: yes, all of them. UC-006, UC-007 and UC-013 now reach the approved outcome for runs with media and files.
- Design review report and round confirmed: ARCH-REV-004 Pass
- Behavior-basis status: `Confirmed`. SR-008 corrected the premise MP-CR-001, SR-009 the premise MP-CR-002.
- Changed or newly discovered behavior, if any: none new. REQ-003 and AC-003 now say what holds for a conversation begun before the update
- Remaining material ambiguity, if any: none

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Evidence |
| --- | --- | --- | --- |
| UC-001, 002, 003, 012 | `Confirmed` | `agent-run-provisioning-service.ts` and `agent-team-run-manager.ts` are the only creators; both call `placeNewRun` before the path is used. Both hosts bind the rule before they serve | - |
| UC-004, 005 | `Confirmed` | The run's folder gives the home; the scope is in the SQL and before the embedding cut | - |
| UC-006 | `Confirmed` | History, open, delete and containment follow the layout by run ID. On resume AutoByteus passes the application's folders on every runtime that composes at resume; what the runtime then tells the model is the table of DEC-005, and each of its rows agrees with API-07 or API-08 | - (round 1: CR-001, round 3: CR-003; both resolved) |
| UC-007 | `Confirmed` | Moves, then `correctStoredRunPaths` over every run of every application's home; an attempt stopped after the renames is finished by the next | - (round 1: CR-001, resolved) |
| UC-008, 009, 010, 011 | `Confirmed` | Record A keeps the folder; sync folders per home; phone path policy; platform prompt unchanged | - |
| UC-013 | `Confirmed` | `received-files.ts` `planFor` uses the run's home | - (`referenceFiles` corrected) |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related IDs | Kind | Actor / Initiator | Goal Or Event | Supported Entry Surface | Shape | Forward Production Path / Lifecycle | Expected Outcome | Independent Evidence | Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-006, UC-007; REQ-005, REQ-007; AC-008, AC-011 | `User` | A user of an application whose agent runs on the native runtime | Continue a conversation, begun before the update, that contains an image | Update, start, open the run, send a message | `Normal` | Image enters history and is pinned; update; the migration moves the run; restore from the snapshot; next request | The model still sees the image, as today | `docs/modules/agent_memory.md:138`; requirements UC-006, UC-007 | `Supported Normal Scenario` | `Use` |
| S-2 | UC-006, UC-013 | `User` | The same user, or one who worked with a paired node | Look at an attached or received file in an old conversation | Run history, conversation view | `Normal` | The raw trace or message log names the file by absolute path; the run moves | The file opens, as today | requirements UC-006, UC-013 | `Supported Normal Scenario` | `Use` |
| S-3 | Principle 17; D-3 | `Contract` | - | The folder is the only fact of where a run is | - | - | - | No second source stays in the code | `DESIGN.md`; design-spec D-3 | `Supported Normal Scenario` | `Use` |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation | Scenario | Reality Check | Consequence | Evidence | Disposition | Scope | Reason |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-1 | The move leaves absolute paths into the old run folder in the run's own files | S-1, S-2 | A user attaches a picture, updates the product, and later writes on in the same conversation. No coincidence: every such run moves at the first start | The model silently no longer gets the image; old files do not open | `evidence/CRR-001-pinned-media-after-the-move.txt`; code in CR-001 | `Promote` | This ticket | CR-001, resolved in round 2 |
| C-2 | `storedMemoryDir` is still a parameter of `getStandaloneLocation` | S-3 | Structure; not needed | Two sources for one fact, one always equal to the other | CR-002 | `Promote` | This ticket | CR-002, resolved in round 2 |
| C-3 | Reading an agent's memory folder can add an application's row to record A (`folderOf` to `allocate`) | S-3 | - | One row with the name the application would get anyway; no folder is made | design-spec, `MemoryHomeRule` boundary ("adds a row when the application has none") | `Reject` | - | Decided in the design; no problem results |
| C-4 | `application-bundles/utils` joins the large cyclic folder group at depths 2 and 3 | Dependency Rules | Structure | No new mutual pair; the module pair already existed | IMP-09; design-spec Dependency Rules, `application-of-definition.ts` row | `Reject` | - | A planned edge |
| C-5 | Until the start-up index pass, moved runs keep old keys in the search index | UC-004 | - | Rebuilt by the existing pass | design-spec Migration Plan | `Reject` | - | Accepted in the design |
| C-6 | A rewritten trace or log no longer matches a size, offset or hash stored elsewhere | S-1 | Same as C-1 | None: the archive manifest and the journal manifest hold record counts only; the message log keeps no offset; the search index reads changed journals; the prefix digest covers instructions and tools only | `raw-trace-archive-manager.ts`; `work-journal-service.ts:237-276`; `llm-request-prefix-digest.ts` | `Reject` | - | Nothing depends on the bytes. Memory Sync uploads a corrected file once more, as UC-009 now says |
| C-7 | An old conversation's text still names old paths, and an old conversation can keep the old knowledge folders | S-1 | - | Limits stated in the requirements and release note text | requirements, "Accepted", DEC-005 | `Reject` | - | Decided upstream |
| C-8 | A resumed Claude Code conversation is told the old folders | S-1 | A user has a long conversation with an application's agent on Claude Code, updates, and goes on: ordinary use, no coincidence | What it learns from then on lies in the platform's folders, the platform's global one included, until Claude Code compacts the conversation | `evidence/API-07-*.txt`; the SDK probe run again by the reviewer, same result | `Promote` | This ticket | CR-003, resolved in round 4 by DEC-005 |
| C-9 | Two documents still say that search and the global folder cover every agent | REQ-008, AC-013 | Not needed | A reader is told the wrong thing about application agents | `agent_tools.md:115-118`, `collaboration_model.md:173` | `Promote` | This ticket | CR-004, resolved in round 4 |
| C-10 | A changed agent or team instruction does not reach any resumed Claude Code conversation | - | A user edits an agent and goes on in an old conversation: ordinary | The edit has no effect, although the documents promise it | `prompt_engineering.md:55-61`, `custom-application-development.md:610`; the same probe | `Promote` | Follow-up | FU-008: exists without this ticket. The documents no longer promise it |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | `Pass` | Traced: move, correction, restore, request. On v1.5.21 data the resumed Agent run and Team member send the picture again; with step 7 off they do not (IMP-19). Round 4: no source changed; what a moved Claude run is given at resume is shown by IMP-24, and the limit is approved (DEC-005) | None |
| Behavior-defining supplemental artifacts | 1 | `Pass` | Prompt texts equal DEC-002; platform text unchanged | None |
| Data contract followed | 2 | `Pass` | `data-contract.md` 9.1 lists the corrected fields; `storedFileNamed` and the four field lists match it exactly | None |
| Persisted-data transition decision followed | 2 | `Pass` | As D-9: listed fields only, words untouched, one-step replacement that keeps mode and time, no marker, retry from disk | None |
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
| Dependency graph | 5 | `Pass` | IMP-09, IMP-10: 61 module pairs before and after; IMP-23: 0 new mutual pairs, the same three findings (C-4). The two new files are used only inside the migration's folder | None |
| Visible dependencies | 5 | `Pass` | Unbound rule and folders throw | None |
| Interface clarity | 6 | `Pass` | `ofPath`, `ofRunKey`, `list` each take one identity | None |
| File responsibility | 7 | `Pass` | - | None |
| File placement | 7 | `Pass` | As in the design's file plan | None |
| Flat vs over-split | 7 | `Pass` | - | None |
| Naming | 8 | `Pass` | "Memory home" is used throughout and is in `GLOSSARY.md` | None |
| Patch-on-patch | 9 | `Pass` | - | None |
| Test scenarios and assertions | 11 | `Pass` | F-1 to F-12, scope before limit, real starts on released data. F-13 to F-18 use the product's own writers and readers up to the request body; one test fails for any unlisted string that names an old folder. Round 4: the new Claude test runs the real migration, activation, factory, session and SDK client, and stands in only for the SDK's `query`; it says what it does not prove. Without the migration it fails (IMP-24) | None |
| Fixtures reusable | 11 | `Pass` | `memory-folders-on-disk.ts`, `platform-memory-homes.ts` | None |
| No stale tests | 11 | `Pass` | - | None |
| Tests outside the picked groups | 11 | `Pass` | None; the round 4 test is in the picked group `claude-runtime` | None |
| Added tests placed and named | 11 | `Pass` | Folder and name fit the groups | None |
| Catalog entries and check | 11 | `Pass` | IMP-23, IMP-25: `check:test-catalog` OK | None |
| API/E2E readiness | 11 | `Pass` | Ready | None |

## Source File Size And Structure Audit (If Applicable)

Non-empty lines at the head. No changed source file is over 500; the ones over 300 that grew, and the files of round 2:

| Source File | Added / Removed | After | `>500` | `>220` Delta | SoC / Ownership | Placement | Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `agent-episodic-catalog/services/episodic-catalog.ts` | +90 / -39 | 336 | `Pass` | Pass | Pass | Pass | - | None |
| `agent-memory/services/run-folder-discovery.ts` | +38 / -28 | 346 | `Pass` | Pass | Pass | Pass | - | None |
| `agent-execution/services/agent-run-provisioning-service.ts` | +23 / -14 | 326 | `Pass` | Pass | Pass | Pass | - | None |
| `agent-team-execution/services/agent-team-run-manager.ts` | +6 / -0 | 465 | `Pass` | Pass | Pass | Pass | - | None |
| `embeddings/embedding-index.ts` | +9 / -4 | 407 | `Pass` | Pass | Pass | Pass | - | None |
| `standalone-application-host/start-standalone-application-host.ts` | +2 / -0 | 434 | `Pass` | Pass | Pass | Pass | - | None |
| `app-data-migrations/migrations/application-memory-folders/stored-run-paths.ts` | new | 218 | `Pass` | Pass | Pass: one subject | Pass | - | None |
| `app-data-migrations/migrations/application-memory-folders/application-memory-folders-migration.ts` | new in this ticket | 224 | `Pass` | Pass | Pass | Pass | - | None |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | `Pass` | The stored `memoryDir` is still written for waiting migrations: recorded deviation, reason holds |
| No legacy old-behavior retention in changed scope | `Pass` | - |
| Dead code removed in the touched files and modules (Core Principle 17) | `Pass` | CR-002 resolved |

## Dead / Obsolete / Legacy Items Requiring Removal

None. `storedMemoryDir` (CR-002) is gone from source, tests and documents.

## Docs-Impact Verdict

- Docs impact: `Yes`, done in this round
- Why: `prompt_engineering.md` ("When The Texts Are Read") holds the table per runtime; `agent_memory.md`, `agent_team_execution.md`, `application_orchestration.md` and `docs/custom-application-development.md` agree with it. `agent_tools.md` and `collaboration_model.md` name the scope of search and of the global folder. The two qualifiers outside the design's file mapping are needed: both files made the same claim. `docs/design-cases.md` case 88 has the lesson.
- Files or areas likely affected: none found by the searches named in Review Scope

## Additional Material Premise Validation (When Required)

### Upstream Design-Review Material-Premise Decisions

| Premise ID | Current Status | Changed Evidence / Reason |
| --- | --- | --- |
| MP-001, MP-002, MP-003 | `Confirmed` | - |

### `MP-CR-001`: a run folder holds absolute paths into itself, apart from `run_metadata.json.memoryDir`

- Status in round 2: `Confirmed`, and answered by SR-008 (D-9)
- Origin: `New` in round 1; the design then assumed the opposite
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
- Review consequence: CR-001, resolved

### `MP-CR-002`: a resumed Claude Code conversation gets the instructions passed at resume

- Origin: `New`. The design's walk (UC-006, "resume a moved run on each runtime") and ARCH-REV-003 ("the instructions are composed again at each start") assumed it
- Related requirement: REQ-003; UC-006
- Scenario validity: `Supported Normal Scenario`; initiating basis `User`: goes on in a conversation begun before the update
- Status in round 4: answered by SR-009 (DEC-005): the limit is accepted, and AC-003 asks for what AutoByteus composes and passes
- Finding: **false.** AutoByteus composes and passes the new instructions (`claude-session-query-options.ts:59`, `claude-sdk-client.ts:305`), but Claude Code uses the ones it recorded at the first request until it compacts the conversation
- Reachability: `Reachable`
- Review consequence: CR-003, resolved

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 10 | - |
| 2 | `Data Contract And Data-Model Tightness` | 10 | - |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | - |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | - |
| 5 | `Dependency Graph And Direction` | 10 | - |
| 6 | `API / Interface / Query / Command Clarity` | 10 | - |
| 7 | `Separation Of Concerns And File Placement` | 10 | - |
| 8 | `Naming Quality And Local Readability` | 10 | - |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | - |
| 10 | `Cleanup Completeness` | 10 | - |
| 11 | `Tests And API/E2E Readiness` | 10 | - |

Overall: 10. Categories 1, 10 and 11 were scored again in round 4; 2 and 5 are carried from CRR-002, the others from CRR-001.

## Findings

None open. CR-001 to CR-004 are resolved; the evidence is in `code-review-revision-record.md`, CRR-002 and CRR-004.

## Follow-ups

- Follow-ups this review added: None in this round. FU-008 (CRR-003) stays: the behavior exists without this ticket; the documents now describe it.

## Classification

`N/A` (Pass)

## Recommended Recipient

- `/api_e2e_engineer`; then a note to `/implementation_engineer`

## Residual Risks

- The new test shows what AutoByteus passes to the Claude SDK. What Claude Code and the other runtimes do with it is their own behavior and can change with their versions; API-07 and API-08 are the proof for the versions used there.
- Received and changed files are now proven on data a released build wrote (API-03, API-04).
- The Windows path forms are checked on the pure function only.
- The branch needs `personal` at `097c173c09` or later before delivery; the only conflict today is in `docs/design-cases.md`.
- Eight document commits and `935bf81a3f` carry an author identity with a computer name (handoff, Known Risks); delivery decides on rewriting them.

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: 10; no category below 10
- Failure Origin: `N/A`
- Recommended Recipient: `/api_e2e_engineer`
- Notes: round 4, CRR-004. No `Low` findings are passed along.
