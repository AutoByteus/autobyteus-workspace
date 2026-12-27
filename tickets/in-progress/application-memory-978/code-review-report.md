# Code Review Report

## Review Round Meta

- Review Entry Point: `API/E2E Failure-Origin Review` (round 3). The source review of round 2 (CRR-002) stands below, except where CR-003 and CR-004 change it
- Requirements Doc Reviewed As Context: `requirements-doc.md`
- Investigation Notes Reviewed As Context: `investigation-notes.md`
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md` (SR-008)
- Supplemental Task Artifacts Reviewed As Context: `data-contract.md`, `follow-ups.md`
- Relevant Solution Revision IDs: SR-008 (round 1: SR-005, SR-006, SR-007)
- Design Review Report Reviewed As Context: `design-review-report.md`
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-003 (round 1: ARCH-REV-001, ARCH-REV-002)
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-003 (round 1: IR-002)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: CRR-003
- Current Review Round: 3
- Review Scope: `N/A` (failure-origin round). Round 2 was a `Targeted Delta Review`
- Review Scope Evidence (round >1): `git diff 9e58c88572 2a1320d736` holds the correction of stored paths inside the migration's own folder (CR-001), the removed argument and its four callers (CR-002), their tests and documents. No spine, shared interface or stored shape changes. Other checks are carried from CRR-001.
- Trigger: API/E2E Engineer, API-REV-001 Fail
- Prior Review Round Reviewed: 2 (CRR-002)
- Latest Authoritative Round: 3
- Coverage Investigation Reviewed: `api-e2e-coverage-investigation.md`
- Execution Coverage Report Reviewed: `api-e2e-execution-coverage-report.md`
- API/E2E Revision Record Reviewed: `api-e2e-revision-record.md`
- Relevant API/E2E Revision IDs: API-REV-001
- Delivery fields: `N/A`
- Failing Case IDs: API-07 (AC-003, REQ-003; UC-006), API-13 (AC-013, REQ-008). API-08 passed and is to be decided with API-07
- Exact Failing Commands / Execution Mode: in the headers of `evidence/API-07-real-clis-across-update.txt` and `evidence/API-07-claude-resume-prompt.txt`; API-13 is a reading check
- Failure Evidence Paths: `evidence/API-07-*.txt`, `evidence/API-08-deepseek-resume.txt`, `evidence/API-13-texts.txt`, `evidence/probes/`
- Reality check of each failing case:
  - **API-07: real.** A user has a long conversation with an application's agent on Claude Code, updates, and goes on. That is ordinary use, with no coincidence. Nothing is held or delayed; only the model's replies are scripted, and the case looks at what the model is sent.
  - **API-13: no check needed**, it is a sentence in a document.

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: confirmed; none

## Review Scope

- Changed implementation and behavior reviewed: the delta `9e58c88572..2a1320d736` (16 files, +911/-73); `ebdd555c2f` is documents only. Round 1 reviewed the whole change at `9e58c88572`.
- Files / areas reviewed: `stored-run-paths.ts`, `memory-folders.ts`, the migration, `getStandaloneLocation` and its callers, all changed tests and documents. Also the code that could hold a size, offset or hash of a rewritten file: raw-trace manifest, work journal, message log, Memory Sync, search index, request prefix digest.
- Check run by the reviewer: the migration folder's tests and the sync test on the committed tree, 32 of 32 passed. The recorded checks IMP-17 to IMP-23 were read, not rerun.
- Explicit exclusions: nothing was run on Windows. `personal` at `6711554fb0` is not merged: a trial merge conflicts only in `docs/design-cases.md`, and no source file is changed by both sides.

## Use Cases And Behavior Basis

- Approved requirements basis understood: each application's memory lives in its own folder, existing memory moves there at the first start, and everything the user can do with runs today keeps working (REQ-005, REQ-007).
- Design spec's use cases and production paths verified against the implementation: yes, all of them. UC-006, UC-007 and UC-013 now reach the approved outcome for runs with media and files.
- Design review report and round confirmed: ARCH-REV-003 Pass
- Behavior-basis status: `Confirmed`. SR-008 corrected the design's wrong premise (MP-CR-001).
- Changed or newly discovered behavior, if any: a resumed Claude Code conversation keeps the instructions of its first request (MP-CR-002, round 3)
- Remaining material ambiguity, if any: none

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Evidence |
| --- | --- | --- | --- |
| UC-001, 002, 003, 012 | `Confirmed` | `agent-run-provisioning-service.ts` and `agent-team-run-manager.ts` are the only creators; both call `placeNewRun` before the path is used. Both hosts bind the rule before they serve | - |
| UC-004, 005 | `Confirmed` | The run's folder gives the home; the scope is in the SQL and before the embedding cut | - |
| UC-006 | `Confirmed` | History, open, delete and containment follow the layout by run ID | Resume on Claude Code: the model is still told the platform's knowledge folders (CR-003). Round 1: CR-001, resolved |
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
| C-7 | An old conversation's text still names old paths, and an old Antigravity or Grok Build conversation keeps the old knowledge folder | S-1 | - | Limits stated in the requirements and release note text | requirements, "Accepted"; AR-010 | `Reject` | - | Decided upstream |
| C-8 | A resumed Claude Code conversation is told the old folders | S-1 | See the review meta, API-07 | What it learns from then on lies in the platform's folders, the platform's global one included, until Claude Code compacts the conversation | `evidence/API-07-*.txt`; the SDK probe run again by the reviewer, same result | `Promote` | This ticket | CR-003 |
| C-9 | Two documents still say that search and the global folder cover every agent | REQ-008, AC-013 | Not needed | A reader is told the wrong thing about application agents | `agent_tools.md:115-118`, `collaboration_model.md:173` | `Promote` | This ticket | CR-004 |
| C-10 | A changed agent or team instruction does not reach any resumed Claude Code conversation | - | A user edits an agent and goes on in an old conversation: ordinary | The edit has no effect, although the documents promise it | `prompt_engineering.md:55-61`, `custom-application-development.md:610`; the same probe | `Promote` | Follow-up | FU-008: exists without this ticket |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | `Pass` | Traced: move, correction, restore, request. On v1.5.21 data the resumed Agent run and Team member send the picture again; with step 7 off they do not (IMP-19) | None |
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
| Test scenarios and assertions | 11 | `Pass` | F-1 to F-12, scope before limit, real starts on released data. F-13 to F-18 use the product's own writers and readers up to the request body; one test fails for any unlisted string that names an old folder | None |
| Fixtures reusable | 11 | `Pass` | `memory-folders-on-disk.ts`, `platform-memory-homes.ts` | None |
| No stale tests | 11 | `Pass` | - | None |
| Tests outside the picked groups | 11 | `Pass` | None | None |
| Added tests placed and named | 11 | `Pass` | Folder and name fit the groups | None |
| Catalog entries and check | 11 | `Pass` | IMP-23: `check:test-catalog` OK | None |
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

- Docs impact: `Yes`
- Why: CR-004. CRR-002 said that nothing was left; that was wrong. CR-003 also touches `agent_memory.md` (lines 219-221, which runtimes keep the folders of a conversation's start) and, if Claude's behavior stays, `prompt_engineering.md:60-61` and `docs/custom-application-development.md:611`.
- Files or areas likely affected: `autobyteus-server-ts/docs/modules/agent_tools.md`, `autobyteus-server-ts/docs/design/collaboration_model.md`, and those named above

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
- Finding: **false.** AutoByteus composes and passes the new instructions (`claude-session-query-options.ts:59`, `claude-sdk-client.ts:305`), but Claude Code uses the ones it recorded at the first request until it compacts the conversation
- Reachability: `Reachable`
- Review consequence: CR-003

## Review Scorecard (Mandatory)

This is the scorecard of round 2 (CRR-002). A failure-origin round does not score again; CR-003 (category 1) and CR-004 (category 10) are open against it.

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

Overall: 10. Categories 1, 2, 5, 10 and 11 were scored again; the others are carried from CRR-001.

## Findings

CR-001 and CR-002 are resolved (CRR-002).

### CR-003: a Claude Code conversation begun before the update keeps the platform's knowledge folders (High, category 1)

- Protects: REQ-003, AC-003; UC-006. Gate: C-8, MP-CR-002. Case API-07.
- **Problem.** After the update the resumed run is still told `<data>/memory/semantic/<definition>`, which has moved away, and `<data>/memory/semantic-global`. The application's new runs do not read what it writes there, and the platform's agents do.
- **Origin.** Not in the code of this ticket: AutoByteus passes the right folders on resume, and the ticket does not change the Claude session code. Claude Code records the instructions of a conversation's first request and reuses them until compaction. The reviewer ran the SDK probe again: begun with A, resumed with B, the model received A; with `snapshot: false` it received B; resumed again without it, A.
- **Design premise wrong:** the design accepted this limit for Antigravity and Grok Build and passed Claude as right.
- **Not seen in source review, and why:** the repository's code and documents say the instructions are read at each start. Only the running program, or Anthropic's page, shows otherwise. The review took over the design's statement without asking for proof with the real program.
- **Severity:** `High` by the scorecard's definition, because an approved outcome is missed on a supported path. Its weight in use is smaller: nothing old is lost, new conversations are right, and the same limit is already accepted for two runtimes.
- **Required: a decision, then the documents and a test that follow it.**
  - *Accept it as a limit*, as for Antigravity and Grok Build: name Claude in the requirements, the design's Risks, the release note and the documents. No code.
  - *Pass `snapshot: false`.* From the probe: it holds for one launch only, so every launch of such a conversation needs it. To check first: what it does to the prompt cache when the instructions did not change, and to signed thinking that belongs to the old instructions.
  - *Tell the agent the new folders in the conversation.* Not tried.
- **DeepSeek Harness (API-08), to decide together:** a resumed run gets the old instructions and then the current ones. The two copies are sent in v1.5.21 too; since the move they name different folders. Not a separate finding.
- Classification and owner: `Design Impact`, Solution Designer.

### CR-004: two documents still describe search and global memory as they were (Low, category 10)

- Protects: REQ-008, AC-013. Gate: C-9. Case API-13.
- **Problem.** `autobyteus-server-ts/docs/modules/agent_tools.md:115-118` says `search_memory` "searches every agent's semantic memory, the global one and the past work of every run". Found in this round, same kind: `autobyteus-server-ts/docs/design/collaboration_model.md:173`, "the node's global semantic memory, shared by every agent". Neither holds for an application's agents.
- **Review gap.** Both could have been seen in source review with a search for the old wording over all documents. CRR-002 looked only at the files in the diff.
- **Required.** Say that a run searches its own memory home, and that the node's global folder is not the applications'. The reviewer searched the tracked documents and source texts for the same statement and found no third place.
- Classification and owner: `Local Fix`, Implementation Engineer, in the round that follows the decision on CR-003.

## Follow-ups

- Follow-ups this review added: FU-008 (a changed instruction does not reach a resumed Claude Code conversation). It exists without this ticket. If CR-003 is solved with `snapshot: false` for every launch, FU-008 is solved with it.

## Classification

`Design Impact` (CR-003), with one `Local Fix` (CR-004) for the implementation round that follows.

## Recommended Recipient

- `/solution_designer`

## Residual Risks

- Received and changed files are now proven on data a released build wrote (API-03, API-04).
- The Windows path forms are checked on the pure function only.
- The branch needs `personal` at `097c173c09` or later before delivery; the only conflict today is in `docs/design-cases.md`.
- Eight document commits carry a personal git identity (handoff, Known Risks); delivery decides on rewriting them.

## Latest Authoritative Result

- Review Decision: `Fail`
- Review Entry Point: `API/E2E Failure-Origin Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Fail` (MP-CR-002 contradicts a design premise)
- Score: not scored in this round; CR-003 and CR-004 are open against the scorecard of CRR-002
- Failure Origin: API-07: runtime-only behavior of Claude Code that the design did not know (design impact). API-13: review gap, a stale document sentence
- Recommended Recipient: `/solution_designer`
- Notes: round 3, CRR-003. Everything else in API-REV-001 passed.
