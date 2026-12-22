# Code Review Report

## Review Round Meta

- Review Entry Point: `Implementation Review` (round 3)
- Requirements Doc Reviewed As Context: `requirements-doc.md` (Approved, SR-013)
- Investigation Notes Reviewed As Context: `investigation-notes.md`
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md` (SR-013)
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md`; `phone-credential-secrets.md` is not part of this ticket
- Relevant Solution Revision IDs: SR-001 to SR-013
- Design Review Report Reviewed As Context: `design-review-report.md`
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-003 (DS-001 to DS-004) and ARCH-REV-006 (DS-006). ARCH-REV-004 and 005 cover DS-005, which left the ticket
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-001, IR-002
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: CRR-003
- Current Review Round: 3
- Review Scope: `Targeted Delta Review`
- Review Scope Evidence (round >1): the source change since round 2 is one commit, `e5dec70f34`. It stays in the behavior of CR-002 (`KeptComputers.stop`) and the two comments of CR-001. No shared interface or data shape changes. Every structural check was applied to the delta; the rest is carried from CRR-001
- Trigger: IR-002 from the Implementation Engineer, answering CR-002 and CR-001
- Prior Review Round Reviewed: 2 (CRR-002, Fail, failure origin of API-REV-001)
- Latest Authoritative Round: 3
- Coverage, execution and API/E2E records: read in round 2; API-REV-001
- Delivery records: N/A

## Round 3: What Changed And What I Traced

Every Stop of a computer that stays now closes its browser first, so that Chromium writes a fresh login to disk (DS-006).

| Point | Result | Evidence |
| --- | --- | --- |
| Which stops do it | The agent's, the user's, the idle stop and Restart: all go through `KeptComputers.stop` | `computer-kept.ts:241-264`; `computer-manager.ts:175`, `:254`, `:367` |
| A refused agent's stop | Closes nothing: `admit` refuses in the step before it | `computer-kept.ts:242-246` |
| A computer that was still starting | No closing: `claimed` is the record before the change, so its state is `starting` | `computer-kept.ts:257` |
| Order | The closing and `docker stop` are one item in the engine's queue; nothing comes between them | `computer-kept.ts:255-262`; `computer-engine.ts:95-101` |
| The browser does not run, fails or hangs | A warning, then the computer stops as before. At most 10 s: a timed-out command answers exit code `null`, which throws | `computer-browser-close.ts:30-36`; `computer-docker.ts:281-293` |
| The engine goes away meanwhile | Both commands fail and are logged; the record ends `stopped` | `computer-kept.ts:262-263` |
| The user deletes it meanwhile | The record is `removing`; the last step changes only a `stopping` one | `computer-kept.ts:263` |
| The script | The same as the measured probe, plus its `existsSync` import and without its log line. The probe kept the login 5 of 5 times on each of the two images, and lost it without the closing | `evidence/DES-01-close-browser-before-stop/` |

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: confirmed. The tool contract gains an input, a tool and a refusal, and one agent's stop now meets other agents' commands. No stored shape, route, permission or deployment changes.

## Review Scope

- Round 3: `e5dec70f34`, the only source or test commit since API/E2E's test commit `2d4bda1151`; HEAD `8da533b327` adds documents.
- Round 1: `git diff 2adb47d78c..HEAD -- . ':!tickets'` at `c26532ce44`. Line numbers of round 1 in `computer-kept.ts` have moved by one, and by a few more after `stop`.
- Areas: `src/computers`, `src/agent-tools/computers`, the MCP adapter comment, the work-journal lines, the web store, panel, texts and settings sheet, four documents, and every changed test.
- Exclusions: DS-005 (not built, DEC-014). `origin/personal` at `29e970cd9c` is not merged.
- Server paths below are under `autobyteus-server-ts/src/computers/` unless they say otherwise.

## Use Cases And Behavior Basis

- Approved requirements basis understood: Yes
- Design spec's use cases and production paths verified against the implementation: Yes, each one traced in the code
- Design review report and round confirmed: ARCH-REV-003 and ARCH-REV-006
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior: None
- Remaining material ambiguity: None

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence |
| --- | --- | --- |
| UC-001 | Confirmed | `computer-manager.ts:136-163`: `requireUsable`, then `asCommand` counts the command, then the record is read in a step, a stopped or starting one is started with `wait`, then Docker exec. No record or `removing` gives `COMPUTER_NOT_FOUND` |
| UC-002 | Confirmed; DS-006 in the code answers CR-002, the real-engine run is still to come | `computer-manager.ts:169-184` to `computer-kept.ts:239-256`. A stopped one makes no change and is answered as it is. `remaining` (`computer-kept.ts:135-138`) reads the answer; `usableComputerOf` shows it as `list_computers` does |
| UC-003 | Confirmed | `admit` (`computer-manager.ts:175-180`) is called synchronously inside the stop's own step (`computer-kept.ts:240-244`), so it and a command's step meet in one queue. A command counts before its step, so an agent's stop cannot end one. The user's Stop and the idle stop pass no `admit` |
| UC-004 | Confirmed | `computer-manager.ts:171-174`: `COMPUTER_ARGUMENT_INVALID`, names `destroy_computer` |
| UC-005 | Confirmed | `computer-manager.ts:122-129`, `shared-folders.ts:241-262`, `computer-kept.ts:112-132` and `144-186`. The limits, the name and the run are checked in the step that writes the record; the folders are made after it. `name` with `autobyteus` is refused at the parser |
| UC-006, UC-007 | Confirmed, as UC-002 | The record is an ordinary `owner.kind: "user"` one: the list, name lookup, restart sweep and the app's actions read it unchanged |
| UC-008 | Confirmed | `computer-kept.ts:117-128`. A failure runs `takeBack` (`189-193`) and throws the first error. `COMPUTER_START_INTERRUPTED` keeps what remains and says which of the two happened. `remaining` counts `removing` as gone |
| UC-009 | Confirmed | `computer-temporary.ts` unchanged but for the shared answer (`:198`, `name: null`) and the refusal text (`:108`) |
| UC-010 | Confirmed | A named creation is refused at `computer-manager.ts:124-126`; the user's computers at `requireUsable` (`482-495`) |
| UC-011 | Confirmed | The user's paths are unchanged, except that Stop, Restart and the idle stop keep a fresh login (DEC-017). `maxKept: 8` (`computer-settings.ts:12`). A user's creation whose folders cannot be made now leaves nothing (AC-006 a) |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related IDs | Kind | Initiator | Goal Or Event | Entry | Shape | Path / Consequence | Independent Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-005, 006, 001, 002 | User | User, through an agent | A computer to come back to | `create_computer`, `run_in_computer`, `stop_computer` | Normal | Create, use, stop, use later | Ryan's words in the requirements | Supported Normal Scenario | Use |
| S-2 | UC-003 | System | Two agents of the user | Shared use of the user's computers | `stop_computer` during a command | Explicit Edge | Refused, the command ends normally | 808 REQ-022; REQ-002 | Supported Explicit Edge Scenario | Use |
| S-3 | UC-008 | System | Engine, user, or AutoByteus closing | A start that does not finish | The start inside a named creation | Explicit Edge | Nothing left, or stopped and said so | REQ-005 | Supported Explicit Edge Scenario | Use |
| S-4 | Clean Up The Touched Area (Core Principle 17) | Contract | Maintainer | Comments describe the code as it is | Changed scope | Normal | A reader learns a rule that no longer holds | The approved GLOSSARY change | Supported Normal Scenario | Use |

### Candidate Finding And Mechanism Gate

| ID | Observation Or Mechanism | Basis | Consequence | Evidence | Disposition | Scope | Reason / Response |
| --- | --- | --- | --- | --- | --- | --- | --- |
| C-1 | Two comments still say a kept computer is one the user made | S-4 | A reader thinks agents never make one; the owner rule beside them is about the user's computers, whoever made them | `autobyteus-web/stores/managedComputersStore.ts:32`; `autobyteus-server-ts/src/application-computers/studio-application-computer-service.ts:30` | Promote | This ticket | CR-001, `Low`; resolved in round 3 |
| C-2 | After a failed creation with the engine down, the container and volumes stay until the engine's next start | S-3 | Disk only; no record, place or folder is held | `computer-kept.ts:292-297` | Reject | - | The same rule as the user's Delete, with its owner and sweep |
| C-3 | `computer-refusal.ts` now imports `computer-settings.ts`; the design's Dependency Rules do not list it | Design contract | None | Import comparison below | Reject | - | The Overlap Check asks for it: `runningFullForCreation()` there, the number from `COMPUTER_LIMITS`. No cycle |
| C-4 | A named creation makes `takeBack` run when another start takes the last running place between its two steps | S-3 | None | `computer-kept.ts:121-123` | Reject | - | One general cleanup for any failed start, not machinery for this timing |
| C-5 | Folders that cannot be made give the raw error as `COMPUTER_TOOL_FAILED` | UC-008 (a) | The agent gets the reason; nothing is left | `computer-kept.ts:178-184` | Reject | - | The documented catch-all |
| C-6 | Two new unit cases use a real `chmod` and fail when the tests run as root | Test contract | Red only as root, which `TESTING.md` does not promise for unit tests | `computer-agent-kept.test.ts:189`, `computer-kept.test.ts:112` | Reject | - | Suggestion only: other tests here skip as root (`process.getuid?.() === 0`) |
| C-8 (round 2) | A stop ends Chromium before it has written a fresh sign-in to disk | S-1 | The login that AC-001 and the tool text promise is gone | `api-e2e-execution-coverage-report.md`, API-13 | Promote | This ticket | CR-002, `High`; resolved in round 3 |
| C-9 (round 3) | The module document's list of files does not name the new `computer-browser-close.ts` | S-4 | The list names every other file of the folder, so a reader looking there misses the new owner | `autobyteus-server-ts/docs/modules/computers.md:21-61` | Promote | This ticket | CR-003, `Low` |
| C-10 (round 3) | `supervisord` may start Chromium again between the closing and `docker stop` | S-1 | None seen: the login was there after all 10 measured stops | `evidence/DES-01-close-browser-before-stop/` | Reject | - | Nothing is lost |
| C-11 (round 3) | A browser that hangs holds the engine's queue up to 10 s | S-1 | Another start or stop waits | `computer-browser-close.ts:5` | Reject | - | The design's limit; `docker stop` may already hold it for 60 s |
| C-12 (round 3) | `server-package-contents.test.ts` fails when the server is built | Test contract | A red test unrelated to this change | Follow-ups below | Promote | Follow-up | FU-910-12 |
| C-7 | `computer-manager.ts` is at 476 non-empty lines | Size limit | None now | Size audit | Reject | - | Under 500. The handoff already says the next addition needs a split |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness of each use case | 1 | Pass | Round 3 table and use-case table | API/E2E proves DS-006 on the real engine |
| Matches behavior-defining supplements | 1 | N/A | There are none | None |
| Data contract followed | 2 | Pass | `name` in input and answer, one `UsableComputer` from stop, `COMPUTER_IN_USE`: as designed. The record holds list names, as Settings writes them | None |
| Persisted-data decision followed | 2 | Pass | Not Affected: no new field, value or state | None |
| Reusable owned structures | 2 | Pass | `createdComputerOf` (`computer-views.ts:132-141`) serves both kinds; one selector parser for run and stop | None |
| Shared-structure tightness | 2 | Pass | `CreateComputerInput` is a union of the two forms, so `name` with `autobyteus` cannot be expressed | None |
| Data-flow spines preserved | 3 | Pass | DS-001 to DS-004 and DS-006 run in the designed order | None |
| Off-spine concerns | 3 | Pass | Journal lines and the tab's refresh stay off the main line | None |
| Task design health preserved | 4 | Pass | No new owner; both planned removals done | None |
| Ownership boundaries | 4 | Pass | Commands counted only in `ComputerManager` (`:68`); the lifecycle stays in `KeptComputers`; list matching in `SharedFolders`. `KeptComputers` decides when the browser closes, `closeBrowser` how, and `computer-readiness.ts` keeps the DevTools address | None |
| Existing capability reuse | 4 | Pass | `KeptComputers.stop`, `delete`, `start` and `resolveForComputer` are reused | None |
| Repeated coordination ownership | 4 | Pass | One `add`, one `takeBack`, one `remaining` | None |
| No duplication | 4 | Pass | `folderInRoot` and `notListed` were extracted for both lookups | None |
| Empty indirection | 4 | Pass | None added | None |
| Authoritative Boundary Rule | 4 | Pass | The tools import only the binding and types; none imports `computer-kept.ts` | None |
| Dependency graph | 5 | Pass | Base and branch imports of the three folders compared: 4 new edges, `computer-views.ts` to `computer-calls.ts` and `computer-container-spec.ts` (allowed as new), `computer-tool-contract.ts` to `computer-calls.ts` (type), `computer-refusal.ts` to `computer-settings.ts` (C-3). No file cycle before or after. IMP-02: `new reciprocal folder pairs: 0`. Round 3: `computer-kept.ts` to the new file, and the new file to `computer-docker.ts` (type) and `computer-readiness.ts`, all allowed as new; IMP-21: `new reciprocal folder pairs: 0` | None |
| Visible dependencies | 5 | Pass | `isRunActive` and `admit` are passed in; no new global binding | None |
| Interface clarity | 6 | Pass | One subject each; ID or name explicit | None |
| Separation of concerns | 7 | Pass | Files keep the designed responsibilities | None |
| File placement | 7 | Pass | One new file, `computer-browser-close.ts`, beside `computer-readiness.ts` as designed | None |
| Layout judgment | 7 | Pass | Readable | None |
| Naming | 8 | Pass | `stopIn`, `createForRun`, `remaining`, `takeBack` say what they do; the glossary entry was changed with the code | None |
| Patch-on-patch control | 9 | Pass | None | None |
| Test scenarios and assertions | 11 | Pass | 21 new cases cover each row of AC-002 to AC-007, with held steps for both orders of stop and command. The single-stop case keeps its assertions and gets the real lifecycle service. NAS-83 to 85 and 87 to 89 are named only where the test proves the row. NAS-86 is named nowhere. Round 3: the closing comes before Docker's stop for all four ways to stop; three failures still stop, with a warning; the sent script runs against a stand-in DevTools and waits for the process to end. The three changed assertions keep their meaning now that a closing is an `exec` too | None |
| Fixtures and helpers | 11 | Pass | The harness gains `named()` and a typed temporary input | None |
| No stale tests | 11 | Pass | The fifth-computer case became the ninth | None |
| Tests changed outside the picked groups | 11 | Pass | None | None |
| Test folder and name | 11 | Pass | `tests/unit/computers/computer-agent-kept.test.ts` and `computer-browser-close.test.ts` are in group `computers` | None |
| Catalog | 11 | Pass | No entry needed; IMP-02 `check:test-catalog` OK | None |
| API/E2E readiness | 11 | Pass | The real-engine case (AC-001, AC-002) exists as MKC-01 to MKC-04 | API/E2E runs them again |

## Source File Size And Structure Audit (If Applicable)

Non-empty lines at `2adb47d78c` and at HEAD. No file changed by more than 220 lines.

| Source File | Before | After | `>500` Check | `>220` Delta Check | SoC / Ownership | Placement | Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `computer-manager.ts` | 432 | 476 | Pass | Pass | Pass | Pass | None | None |
| `computer-kept.ts` | 378 | 444 | Pass | Pass | Pass | Pass | None | None |
| `shared-folders.ts` | 373 | 404 | Pass | Pass | Pass | Pass | None | None |
| `computer-browser-close.ts` (new) | - | 33 | Pass | Pass | Pass | Pass | None | None |
| `computer-readiness.ts` | 34 | 34 | Pass | Pass | Pass | Pass | None | None |
| `computer-temporary.ts` | 216 | 206 | Pass | Pass | Pass | Pass | None | None |
| `computer-views.ts` | 121 | 133 | Pass | Pass | Pass | Pass | None | None |
| `computer-calls.ts` | 40 | 45 | Pass | Pass | Pass | Pass | None | None |
| `computer-refusal.ts` | 23 | 30 | Pass | Pass | Pass | Pass | None | None |
| `computer-settings.ts` | 15 | 15 | Pass | Pass | Pass | Pass | None | None |
| `src/agent-tools/computers/computer-tool-contract.ts` | 140 | 170 | Pass | Pass | Pass | Pass | None | None |
| `src/agent-tools/computers/computer-tool-manifest.ts` | 72 | 84 | Pass | Pass | Pass | Pass | None | None |
| `src/agent-tools/computers/computer-native-tools.ts` | 52 | 59 | Pass | Pass | Pass | Pass | None | None |
| `src/agent-tools/mcp/providers/computer-tools-mcp-adapter-provider.ts` | 20 | 21 | Pass | Pass | Pass | Pass | None | None |
| `src/agent-work-journal/rendering/platform/computer-tool-converters.ts` | 23 | 27 | Pass | Pass | Pass | Pass | None | None |
| `autobyteus-web/pages/settings.vue` | 459 | 459 | Pass | Pass | Pass | Pass | None | None |
| `autobyteus-web/stores/managedComputersStore.ts` | 253 | 253 | Pass | Pass | Pass | Pass | None | None |
| `autobyteus-web/components/workspace/tools/ComputersPanel.vue` | 177 | 178 | Pass | Pass | Pass | Pass | None | None |
| `autobyteus-web/utils/computerToolResult.ts` | 18 | 19 | Pass | Pass | Pass | Pass | None | None |
| `autobyteus-web/localization/messages/{en,zh-CN}/sharedFolders.ts` | 149, 148 | 149, 148 | Pass | Pass | Pass | Pass | None | None |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | No alias for the changed input |
| No legacy old-behavior retention in changed scope | Pass | |
| Dead code removed in the touched files and modules | Pass | The answer built in `startTemporary` and the early `mkdir` are gone |

## Dead / Obsolete / Legacy Items Requiring Removal (Mandatory If Any Exist)

None.

## Docs-Impact Verdict

- Docs impact: `Yes`, done in this change
- Why: a new tool, a new input, a new limit
- Files: `GLOSSARY.md`, `autobyteus-server-ts/docs/modules/computers.md`, `autobyteus-web/docs/workspace_layout.md`, `docs/custom-application-development.md`. They match the code; one list misses the new file (CR-003).

## Additional Material Premise Validation (When Required)

### Upstream Design-Review Material-Premise Decisions

The premises of ARCH-REV-003 hold in the code. None is reclassified.

New or reclassified premises: None.

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 10 (7 in CRR-002) | |
| 2 | `Data Contract And Data-Model Tightness` | 10 | |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | |
| 5 | `Dependency Graph And Direction` | 10 | |
| 6 | `API / Interface / Query / Command Clarity` | 10 | |
| 7 | `Separation Of Concerns And File Placement` | 10 | |
| 8 | `Naming Quality And Local Readability` | 10 | |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | |
| 10 | `Cleanup Completeness` | 9.5 | CR-003 |
| 11 | `Tests And API/E2E Readiness` | 10 | |

- Scored again: categories 1, 3, 4, 5, 7, 10 and 11, which the delta touches. The others are carried from CRR-001.
- Category 1 returns to 10 because the cause of CR-002 is removed in the code. The proof on a real engine is API/E2E's.
- Pass bar `9.2` in every category: met. Overall: 10.0 (the mean is 9.95).

## Findings

### CR-003 — the module document's file list misses the new file

- Severity: `Low`, category 10
- Protects: the project's module document as the map of `src/computers` (candidate C-9)
- Problem: `autobyteus-server-ts/docs/modules/computers.md:21-61` names every file of the folder with its job, except the new `computer-browser-close.ts`. The file is mentioned only further down, under "Kept across stops".
- Required action: one line in that list, for example after `computer-readiness.ts`: closes a kept computer's browser over DevTools before its stop.
- Classification and owner: `Local Fix`. The review passes with it open; it needs no separate round. Delivery can add it with its documentation sync.

Resolved in this round: CR-001 and CR-002. See CRR-003 in `code-review-revision-record.md`.

## Follow-ups

- Follow-ups this review added: FU-910-12 (urgent: a test that is red without this change too)

## Classification

N/A: the review passes. CR-003 (`Low`) is a `Local Fix`.

## Recommended Recipient

- `/api_e2e_engineer`; then an informational note to `/implementation_engineer`.

## Residual Risks

- DS-006 has not run in a real node. MKC-02 and MKC-04 were red before it and have to turn green.
- A login followed at once by the user's own Stop is not in the durable suite yet.
- The Computer Engine's own stops (AutoByteus quits, Restart now, Off, Update) still lose a login of the last half minute (FU-910-11, DEC-017).
- A login that a site keeps only for the browser's session ends with a stop, as before.
- Whether a real model picks the right tool from the texts has not been observed.
- From the design review: in a browser, the create card's "Open computer" button leads to a tab without the computer.
- `node-access-boundaries.test.ts` is red for NAS-86 alone, as on the base (FU-910-06). FU-910-07 and FU-910-08 are red on the base too.
- The branch does not contain `origin/personal`, now at `e19bc82c07`.

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`, round 3
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10.0 (mean 9.95); category 10 at 9.5 (CR-003)
- Recommended Recipient: `/api_e2e_engineer`
- Notes: I ran `tests/architecture`, which round 2 of the implementation had not run, with the two directly changed unit files: 112 passed, 5 skipped. The known NAS-86 case is red, and `server-package-contents.test.ts` could not run (FU-910-12). I did not rerun IMP-19 to IMP-22.
