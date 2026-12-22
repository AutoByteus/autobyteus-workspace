# Code Review Report

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (Approved, SR-011)
- Investigation Notes Reviewed As Context: `investigation-notes.md`
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md` (SR-011)
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md`; `phone-credential-secrets.md` is not part of this ticket
- Relevant Solution Revision IDs: SR-001 to SR-011
- Design Review Report Reviewed As Context: `design-review-report.md`
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-003 (ARCH-REV-004 and 005 cover DS-005, which left the ticket)
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-001
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: CRR-001
- Current Review Round: 1
- Review Scope: `Full Review`
- Trigger: implementation complete, IR-001, from the Implementation Engineer
- Prior Review Round Reviewed: none
- Latest Authoritative Round: 1
- Coverage, execution, API/E2E, delivery records and failing cases: N/A

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: confirmed. The tool contract gains an input, a tool and a refusal, and one agent's stop now meets other agents' commands. No stored shape, route, permission or deployment changes.

## Review Scope

- Reviewed: `git diff 2adb47d78c..HEAD -- . ':!tickets'` at `c26532ce44`. The last source or test commit is `e57f6d014c`; the code at HEAD is identical to it.
- Areas: `src/computers`, `src/agent-tools/computers`, the MCP adapter comment, the work-journal lines, the web store, panel, texts and settings sheet, four documents, and every changed test.
- Exclusions: DS-005 (not built, DEC-014). `origin/personal` at `29e970cd9c` is not merged.
- Server paths below are under `autobyteus-server-ts/src/computers/` unless they say otherwise.

## Use Cases And Behavior Basis

- Approved requirements basis understood: Yes
- Design spec's use cases and production paths verified against the implementation: Yes, each one traced in the code
- Design review report and round confirmed: ARCH-REV-003
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior: None
- Remaining material ambiguity: None

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence |
| --- | --- | --- |
| UC-001 | Confirmed | `computer-manager.ts:136-163`: `requireUsable`, then `asCommand` counts the command, then the record is read in a step, a stopped or starting one is started with `wait`, then Docker exec. No record or `removing` gives `COMPUTER_NOT_FOUND` |
| UC-002 | Confirmed | `computer-manager.ts:169-184` to `computer-kept.ts:239-256`. A stopped one makes no change and is answered as it is. `remaining` (`computer-kept.ts:135-138`) reads the answer; `usableComputerOf` shows it as `list_computers` does |
| UC-003 | Confirmed | `admit` (`computer-manager.ts:175-180`) is called synchronously inside the stop's own step (`computer-kept.ts:240-244`), so it and a command's step meet in one queue. A command counts before its step, so an agent's stop cannot end one. The user's Stop and the idle stop pass no `admit` |
| UC-004 | Confirmed | `computer-manager.ts:171-174`: `COMPUTER_ARGUMENT_INVALID`, names `destroy_computer` |
| UC-005 | Confirmed | `computer-manager.ts:122-129`, `shared-folders.ts:241-262`, `computer-kept.ts:112-132` and `144-186`. The limits, the name and the run are checked in the step that writes the record; the folders are made after it. `name` with `autobyteus` is refused at the parser |
| UC-006, UC-007 | Confirmed | The record is an ordinary `owner.kind: "user"` one: the list, name lookup, restart sweep and the app's actions read it unchanged |
| UC-008 | Confirmed | `computer-kept.ts:117-128`. A failure runs `takeBack` (`189-193`) and throws the first error. `COMPUTER_START_INTERRUPTED` keeps what remains and says which of the two happened. `remaining` counts `removing` as gone |
| UC-009 | Confirmed | `computer-temporary.ts` unchanged but for the shared answer (`:198`, `name: null`) and the refusal text (`:108`) |
| UC-010 | Confirmed | A named creation is refused at `computer-manager.ts:124-126`; the user's computers at `requireUsable` (`482-495`) |
| UC-011 | Confirmed | The user's paths are unchanged. `maxKept: 8` (`computer-settings.ts:12`). A user's creation whose folders cannot be made now leaves nothing (AC-006 a) |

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
| C-1 | Two comments still say a kept computer is one the user made | S-4 | A reader thinks agents never make one; the owner rule beside them is about the user's computers, whoever made them | `autobyteus-web/stores/managedComputersStore.ts:32`; `autobyteus-server-ts/src/application-computers/studio-application-computer-service.ts:30` | Promote | This ticket | CR-001, `Low` |
| C-2 | After a failed creation with the engine down, the container and volumes stay until the engine's next start | S-3 | Disk only; no record, place or folder is held | `computer-kept.ts:292-297` | Reject | - | The same rule as the user's Delete, with its owner and sweep |
| C-3 | `computer-refusal.ts` now imports `computer-settings.ts`; the design's Dependency Rules do not list it | Design contract | None | Import comparison below | Reject | - | The Overlap Check asks for it: `runningFullForCreation()` there, the number from `COMPUTER_LIMITS`. No cycle |
| C-4 | A named creation makes `takeBack` run when another start takes the last running place between its two steps | S-3 | None | `computer-kept.ts:121-123` | Reject | - | One general cleanup for any failed start, not machinery for this timing |
| C-5 | Folders that cannot be made give the raw error as `COMPUTER_TOOL_FAILED` | UC-008 (a) | The agent gets the reason; nothing is left | `computer-kept.ts:178-184` | Reject | - | The documented catch-all |
| C-6 | Two new unit cases use a real `chmod` and fail when the tests run as root | Test contract | Red only as root, which `TESTING.md` does not promise for unit tests | `computer-agent-kept.test.ts:189`, `computer-kept.test.ts:112` | Reject | - | Suggestion only: other tests here skip as root (`process.getuid?.() === 0`) |
| C-7 | `computer-manager.ts` is at 476 non-empty lines | Size limit | None now | Size audit | Reject | - | Under 500. The handoff already says the next addition needs a split |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness of each use case | 1 | Pass | Table above | None |
| Matches behavior-defining supplements | 1 | N/A | There are none | None |
| Data contract followed | 2 | Pass | `name` in input and answer, one `UsableComputer` from stop, `COMPUTER_IN_USE`: as designed. The record holds list names, as Settings writes them | None |
| Persisted-data decision followed | 2 | Pass | Not Affected: no new field, value or state | None |
| Reusable owned structures | 2 | Pass | `createdComputerOf` (`computer-views.ts:132-141`) serves both kinds; one selector parser for run and stop | None |
| Shared-structure tightness | 2 | Pass | `CreateComputerInput` is a union of the two forms, so `name` with `autobyteus` cannot be expressed | None |
| Data-flow spines preserved | 3 | Pass | DS-001 to DS-004 run in the designed order | None |
| Off-spine concerns | 3 | Pass | Journal lines and the tab's refresh stay off the main line | None |
| Task design health preserved | 4 | Pass | No new owner; both planned removals done | None |
| Ownership boundaries | 4 | Pass | Commands counted only in `ComputerManager` (`:68`); the lifecycle stays in `KeptComputers`; list matching in `SharedFolders` | None |
| Existing capability reuse | 4 | Pass | `KeptComputers.stop`, `delete`, `start` and `resolveForComputer` are reused | None |
| Repeated coordination ownership | 4 | Pass | One `add`, one `takeBack`, one `remaining` | None |
| No duplication | 4 | Pass | `folderInRoot` and `notListed` were extracted for both lookups | None |
| Empty indirection | 4 | Pass | None added | None |
| Authoritative Boundary Rule | 4 | Pass | The tools import only the binding and types; none imports `computer-kept.ts` | None |
| Dependency graph | 5 | Pass | Base and branch imports of the three folders compared: 4 new edges, `computer-views.ts` to `computer-calls.ts` and `computer-container-spec.ts` (allowed as new), `computer-tool-contract.ts` to `computer-calls.ts` (type), `computer-refusal.ts` to `computer-settings.ts` (C-3). No file cycle before or after. IMP-02: `new reciprocal folder pairs: 0` | None |
| Visible dependencies | 5 | Pass | `isRunActive` and `admit` are passed in; no new global binding | None |
| Interface clarity | 6 | Pass | One subject each; ID or name explicit | None |
| Separation of concerns | 7 | Pass | Files keep the designed responsibilities | None |
| File placement | 7 | Pass | No new source file | None |
| Layout judgment | 7 | Pass | Readable | None |
| Naming | 8 | Pass | `stopIn`, `createForRun`, `remaining`, `takeBack` say what they do; the glossary entry was changed with the code | None |
| Patch-on-patch control | 9 | Pass | None | None |
| Test scenarios and assertions | 11 | Pass | 21 new cases cover each row of AC-002 to AC-007, with held steps for both orders of stop and command. The single-stop case keeps its assertions and gets the real lifecycle service. NAS-83 to 85 and 87 to 89 are named only where the test proves the row. NAS-86 is named nowhere | None |
| Fixtures and helpers | 11 | Pass | The harness gains `named()` and a typed temporary input | None |
| No stale tests | 11 | Pass | The fifth-computer case became the ninth | None |
| Tests changed outside the picked groups | 11 | Pass | None | None |
| Test folder and name | 11 | Pass | `tests/unit/computers/computer-agent-kept.test.ts` is in group `computers` | None |
| Catalog | 11 | Pass | No entry needed; IMP-02 `check:test-catalog` OK | None |
| API/E2E readiness | 11 | Pass | The real-engine case (AC-001, AC-002) is left to API/E2E, as the design's step 4 allows | API/E2E writes and runs it |

## Source File Size And Structure Audit (If Applicable)

Non-empty lines at `2adb47d78c` and at HEAD. No file changed by more than 220 lines.

| Source File | Before | After | `>500` Check | `>220` Delta Check | SoC / Ownership | Placement | Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `computer-manager.ts` | 432 | 476 | Pass | Pass | Pass | Pass | None | None |
| `computer-kept.ts` | 378 | 436 | Pass | Pass | Pass | Pass | None | None |
| `shared-folders.ts` | 373 | 404 | Pass | Pass | Pass | Pass | None | None |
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

None. The two outdated comments are CR-001.

## Docs-Impact Verdict

- Docs impact: `Yes`, done in this change
- Why: a new tool, a new input, a new limit
- Files: `GLOSSARY.md`, `autobyteus-server-ts/docs/modules/computers.md`, `autobyteus-web/docs/workspace_layout.md`, `docs/custom-application-development.md`. They match the code.

## Additional Material Premise Validation (When Required)

### Upstream Design-Review Material-Premise Decisions

The premises of ARCH-REV-003 hold in the code. None is reclassified.

New or reclassified premises: None.

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 10 | |
| 2 | `Data Contract And Data-Model Tightness` | 10 | |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | |
| 5 | `Dependency Graph And Direction` | 10 | |
| 6 | `API / Interface / Query / Command Clarity` | 10 | |
| 7 | `Separation Of Concerns And File Placement` | 10 | |
| 8 | `Naming Quality And Local Readability` | 10 | |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | |
| 10 | `Cleanup Completeness` | 9.5 | CR-001 |
| 11 | `Tests And API/E2E Readiness` | 10 | |

- Pass bar `9.2` in every category: met. Overall: 10.0 (the mean is 9.95).

## Findings

### CR-001 — two comments still say only the user makes a computer that stays

- Severity: `Low`, category 10
- Protects: Core Principle 17 and the approved glossary meaning of a kept computer (candidate C-1)
- Problem: since this change a kept computer is the user's, made by him or by an agent. Two comments still give the old rule:
  - `autobyteus-web/stores/managedComputersStore.ts:32`: "the kept computers the user made" (a file this change edits)
  - `autobyteus-server-ts/src/application-computers/studio-application-computer-service.ts:30-31`: "a computer the user made"
- Required action: say "the user's". One word group each; no behavior changes. It does not hold up API/E2E: do it with the next change to this branch.
- Classification and owner: `Local Fix`, Implementation Engineer. The review passes with it open.

`NodeRow.vue:44` and `:361` stay correct: they speak of computers With AutoByteus, which only the user makes.

## Follow-ups

- Follow-ups this review added: None. FU-910-01 to FU-910-08 were already recorded.

## Classification

N/A: the review passes.

## Recommended Recipient

- `/api_e2e_engineer`; then an informational note to `/implementation_engineer`.

## Residual Risks

- AC-001 and AC-002 are not yet proven on a real Computer Engine: files and a login after a stop, and after a node restart.
- From the design review: "Open computer" on the create card, used in a browser, leads to a Computers tab; check there that it shows a named computer.
- `node-access-boundaries.test.ts` is red for NAS-86 alone, as on the base (FU-910-06). FU-910-07 and FU-910-08 are red on the base too.
- The branch does not contain `origin/personal` at `29e970cd9c`.

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10.0 (mean 9.95); category 10 at 9.5 (CR-001)
- Recommended Recipient: `/api_e2e_engineer`
- Notes: I ran no tests. The recorded checks cover the code as it is, because later commits change only tests, four text-size classes and ticket documents. I compared the imports and the file sizes with the base myself.
