# Code Review Report

**Result of round 3 (CRR-003): Pass, overall 10/10.** Part 1 of autobyteus-927, the tools `start_evaluation_instance` and
`stop_evaluation_instance`, with IR-002 and IR-003 together. No open finding: CR-001 to CR-003 are fixed. CR-004 fell away, because the
user decided that the app deletes nothing in the folders of Claude, Codex, Grok and Antigravity (DEC-040, AC-012 changed).

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (part 1: AC-012 and AC-013 as changed in SR-054)
- Investigation Notes Reviewed As Context: `investigation-notes.md`, the entries the design cites
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md` (SR-054)
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md`; `evidence/` IMP-25 to IMP-33
- Relevant Solution Revision IDs: `SR-047`, `SR-049`, `SR-053`, `SR-054`
- Design Review Report Reviewed As Context: `design-review-report.md` (round 6, Pass)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: `ARCH-REV-003`, `ARCH-REV-005`, `ARCH-REV-006`
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: `IR-001`, `IR-002`, `IR-003`
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-003`
- Current Review Round: 3
- Review Scope: `Full Re-Audit`
- Review Scope Evidence (round >1): the change shortens two spines (DS-002, DS-004), changes the shape of `instance.json` and removes a
  file. All structural checks and the scorecard were done again. Files without a change since round 1 were not read again in full
- Trigger: implementation handoff IR-003
- Prior Review Round Reviewed: 2 (CRR-002) and 1 (CRR-001)
- Latest Authoritative Round: 3
- Failure-origin and delivery fields: `N/A`
- Relevant API/E2E Revision IDs: `API-REV-001`

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: confirmed. Keys go to a second server, and processes are started and ended. No file
  outside the instance's own folder is written or deleted any more. Key Vault, node access rules and runtime accounts are read through their existing calls, unchanged.

## Review Scope

- Changed implementation and behavior reviewed: `git diff 246bf5c3e4 556e7b04d2 -- . ':!tickets'` (HEAD `e580780392` adds only ticket
  files), and the resulting whole against `91535cd232`
- Files / areas reviewed: every changed source, test and document
- Explicit exclusions: parts 2 and 3 (not approved); vendor runtimes; the full test-code review of API/E2E's
  `evaluation-instance-lifecycle.e2e.test.ts`, which follows a passing API/E2E round. Only its changed type line was judged

Own checks, beside reading. I reran none of IMP-25 to IMP-33: they ran on the reviewed source with a clean tree.

| Check | Result |
| --- | --- |
| Search for everything that served the chat removal (vendor chats and folders, `antigravityHome`, log codes, "test chats") | nothing left in source, tests or catalog; the document's section "Test Chats" says the new rule |
| Search for code of the app that deletes a runtime's chat | none, as the module document says |
| Exports of the feature that only their own file uses | four types; the tests use each of them |
| `origin/personal` `952947ea34` | merges clean; only `GLOSSARY.md` changed on both sides; `build-studio-server.ts` stays at 500 non-empty lines; `docs/design-cases.md` keeps its numbering |

## Use Cases And Behavior Basis

- Approved requirements basis understood: a node starts a temporary second server for a test, with the model access the app uses now, and
  removes its process and its folder. What the runtimes keep in their own folders stays (DEC-040). The user signs in nowhere.
- Design spec's use cases and production paths verified against the implementation: yes
- Design review report and round confirmed: round 6, ARCH-REV-006
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior, if any: `None`
- Remaining material ambiguity, if any: `None`

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Evidence |
| --- | --- | --- | --- |
| UC-014 | `Confirmed` | tool → `EvaluationInstances.start` → folder and credential → model access → process → `fillInstance` → answer; `stop` → the one `remove()`: end the process, delete the folder (IMP-29, IMP-30) | — |
| UC-008 | `Confirmed` | refusals by code; the refusal for the place itself now names its reason; `keysNotCopied` names a key; a missing login is named by the runtime (IMP-15, API-09) | — |
| UC-007 | `Confirmed` | the limit is checked and the entry registered without an `await` between | — |
| UC-009 | `Confirmed` | `close()` at app close; `disconnect` → `ServerProcessShutdown.request()`; `sweepAtStart()` ends the recorded process, then deletes the folder. The force quit of the desktop app is a named limit of AC-013 (DEC-039) | — |
| UC-011 | `Confirmed` | minute sweep, conversation ended twice in a row; an instance still starting is not swept but checked before its answer | — |
| UC-012 | `Confirmed` | the tools reach only agents that list them | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related Use-Case / Contract IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Supported Entry Surface / Event | Scenario Shape | Forward Production Path / Lifecycle | Expected Outcome / Consequence | Independent Evidence | Scenario Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-014 | `User` | an agent working for the user | test a version of an agent | the two tools | `Normal` | start → use → stop | the instance and its folder go | REQ-016, AC-012 | `Supported Normal Scenario` | `Use` |
| S-2 | UC-008 | `User` | an agent on a node that takes its models from another node (a computer) | the same, there | `start_evaluation_instance` | `Explicit Edge` | `isRelayed()` → refusal | he learns why it is not possible | REQ-012; the design's Refusals | `Supported Explicit Edge Scenario` | `Use` |
| S-3 | UC-009 | `System` | the user quits or kills the app during a test | — | app close, process end | `Explicit Edge` | `close()`, broken channel, start sweep | no instance is left | AC-013 | `Supported Explicit Edge Scenario` | `Use` |
| S-4 | UC-011 | `User` | the user stops or deletes the conversation | stop the test | conversation actions | `Normal` | minute sweep | the instance goes | AC-023 | `Supported Normal Scenario` | `Use` |
| S-5 | Documentation contract | `Contract` | whoever changes the tools or reads the limits | — | module documents | `Normal` | — | documents say what the code does | Core Principle 17; project documents | `Supported Normal Scenario` | `Use` |

### Candidate Finding And Mechanism Gate

The candidates of rounds 1 and 2 are settled: C-1 to C-3 and C-10 were findings and are closed below; C-4, C-5 and C-11 were about files
of the runtimes, which the app no longer touches; C-12 is FU-004 and a named limit of AC-013 (DEC-039); C-6 to C-9 stay rejected.

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Reality Check | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope, if promoted | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-13 | While the app closes, the tools say "the Studio … does not run on this server" instead of "is closing", because the binding is cleared first | S-3 | An agent calls the tool in the last seconds of the app; the app ends the agent too | nobody can act on the text | `evaluation-instance-composition.ts`, `closeEvaluationInstances` | `Reject` | — | One coincidence, but no consequence |
| C-14 | An application's agent and a run without a live root get one text | S-2 | An application's agent lists the tool | "your run has no conversation that could be stopped or deleted, as an application's agent has none": true in both cases | `evaluation-instances.ts:85-88` | `Reject` | — | Accepted: the caller answers both the same way, and a second answer would need a new shape for a case nobody knows |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness of each use case's changed path | 1 | `Pass` | Table above; every path traced, with its refusals and the overlap of start, stop, sweep and close | — |
| Approved behavior-defining supplemental artifacts | 1 | `N/A` | None for part 1 | — |
| Data contract followed | 2 | `Pass` | `instance.json` has one writer and one reader, the folder file; its shape is `{pid}` in code, test and document; no released version wrote another one | — |
| Persisted-data transition decision followed | 2 | `Pass` | `Not Affected`: no stored data of the node changes | — |
| Reusable owned structures | 2 | `Pass` | Limits, refusals and answer types live once in `evaluation-instance-calls.ts`; both tool forms share one contract file | — |
| Shared-structure tightness | 2 | `Pass` | No overlapping shapes | — |
| Data-flow spine preserved | 3 | `Pass` | DS-001 to DS-004 run through the designed owners in order | — |
| Off-spine concern clarity | 3 | `Pass` | Journal lines, logging and catalog entries stay outside the area | — |
| Task design health assessment preserved | 4 | `Pass` | The missing invariant is fixed by one reaction in `ServerProcessShutdown`; no watcher | — |
| Ownership boundaries | 4 | `Pass` | One owner of state, timer and removal: `EvaluationInstances` | — |
| Existing capability reuse | 4 | `Pass` | Process tree sweep, runtime accounts, key catalog, root history and run records are reused | — |
| Repeated coordination ownership | 4 | `Pass` | One `remove()` serves stop, failed start, sweep and close; the start sweep repeats only its order for a folder with no entry | — |
| No unjustified duplication | 4 | `Pass` | — | — |
| Empty indirection | 4 | `Pass` | The dependencies passed in are functions with a real test and wiring use | — |
| Authoritative Boundary Rule | 4 | `Pass` | Tools use only `EvaluationInstances`; the composition alone sees the other owners | — |
| Dependency graph | 5 | `Pass — deviation recorded, reason holds` | IMP-31: exit 0, new reciprocal pairs 0; the group grows by the new area. See the points below | — |
| Visible dependencies | 5 | `Pass` | Passed in by the composition; tools reach the owner through `findEvaluationInstances()`, set before a run can start, and a missing one is a named refusal | — |
| Interface clarity | 6 | `Pass` | Two calls, one subject; only the run that started an instance stops it | — |
| Separation of concerns and file responsibility | 7 | `Pass` | One subject per file | — |
| File placement | 7 | `Pass` | As the design maps it, plus `evaluation-instance-contents.ts` | — |
| Flat-vs-over-split layout | 7 | `Pass` | Nine files for nine subjects | — |
| Naming | 8 | `Pass` | "Evaluation instance" has one meaning and a `GLOSSARY.md` entry | — |
| Patch-on-patch complexity | 9 | `Pass` | The removal was taken out whole, with the step that only forwarded to it | — |
| Test scenarios and assertions | 11 | `Pass` | Requirement-aligned; the use case and criterion numbers are right | — |
| Fixtures and test structure | 11 | `Pass` | — | — |
| No stale or compatibility-only tests | 11 | `Pass` | — | — |
| Plan: tests changed outside the picked groups | 11 | `Pass` | `None` | — |
| Plan: folder and name of each added test | 11 | `Pass` | No test file added or moved by IR-002 and IR-003; one removed with its subject. The E2E file lies in the group's new folder | — |
| Plan: catalog entries and check | 11 | `Pass` | The group's text and its E2E folder line; check OK (IMP-33) | — |
| Plan: Group Evaluation | 11 | `Pass` | `evaluation-instances` 8 → 7 (6 unit, 1 E2E), still one feature: right | — |
| API/E2E readiness | 11 | `Pass` | The probes can be reused; open areas are listed under Residual Risks | — |

### The Points The Implementation Asked About

- **The type line in API/E2E's test: accepted.** `nodes` is only used to dispose the nodes, and its new type says that. What the test does
  is the same. A failing typecheck gate is a good reason to change it here.
- **One text for two refusals: accepted** (C-14).
- **The choices kept from IR-001 and the module cycles: accepted** as in round 1. The same three review findings and no new pair (IMP-31).
  The area has fewer edges now: the Codex client and the run-history stores are gone.

## Source File Size And Structure Audit

New files have 0 lines before the change.

| Source File (`autobyteus-server-ts/src/`) | Before | After | `>500` Check | `>220` Delta Check | SoC / Ownership | Placement | Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `compositions/build-studio-server.ts` | 498 | 500 | `Pass` (at the limit) | +4 | `Pass` | `Pass` | — | Count again after the base is merged |
| `evaluation-instances/evaluation-instances.ts` | 0 | 231 | `Pass` | +253: one owner of one lifecycle, its contents step already split out | `Pass` | `Pass` | — | — |
| `startup/agent-tool-loader.ts` | 168 | 175 | `Pass` | +7 | `Pass` | `Pass` | — | — |
| `evaluation-instances/evaluation-instance-model-access.ts` | 0 | 142 | `Pass` | +157 | `Pass` | `Pass` | — | — |
| `shutdown/server-process-shutdown.ts` | 106 | 111 | `Pass` | +6 | `Pass` | `Pass` | — | — |
| `evaluation-instances/evaluation-instance-process.ts` | 0 | 111 | `Pass` | +128 | `Pass` | `Pass` | — | — |
| `evaluation-instances/evaluation-instance-contents.ts` | 0 | 91 | `Pass` | +105 | `Pass` | `Pass` | — | — |
| the 13 other changed files | at most 35 | at most 77 | `Pass` | at most +91 | `Pass` | `Pass` | — | — |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | `Pass` | — |
| No legacy old-behavior retention in changed scope | `Pass` | — |
| Dead code removed in the touched files and modules | `Pass` | IMP-28 and my own search; nothing that only served the chat removal is left |

## Dead / Obsolete / Legacy Items Requiring Removal

`None`

## Docs-Impact Verdict

- Docs impact: `Yes`, done
- Why: the module document, tool documents, catalog and design cases say what the code does now
- Files or areas likely affected: none left

## Additional Material Premise Validation

### Upstream Design-Review Material-Premise Decisions

| Premise ID | Current Status | Changed Evidence / Reason |
| --- | --- | --- |
| MP-001 (no active run is not an ended conversation) | `Confirmed` | the caller asks `RootHistory.stateOf` for the conversation's record |
| MP-002 (an instance needs more than 10 s to stop) | `Confirmed` | stop limit 20 s |
| MP-003 (a key in use cannot be put in) | `Confirmed` | `keysNotCopied` |
| MP-004 (a setting of the user's own that agents need) | `Confirmed` | settings are given by rule; only names of the app's own state are removed |
| MP-005 (Grok with a sandbox profile), MP-006 (Codex makes an image) | `No Longer Relevant` | there is no private Grok home, and what a runtime saved stays (DEC-040) |

New or reclassified premises: `None`

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 10 | — |
| 2 | `Data Contract And Data-Model Tightness` | 10 | — |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | — |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | — |
| 5 | `Dependency Graph And Direction` | 10 | — |
| 6 | `API / Interface / Query / Command Clarity` | 10 | — |
| 7 | `Separation Of Concerns And File Placement` | 10 | — |
| 8 | `Naming Quality And Local Readability` | 10 | — |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | — |
| 10 | `Cleanup Completeness` | 10 | — |
| 11 | `Tests And API/E2E Readiness` | 10 | — |

Overall: 10/10. Categories 1 and 10 rose because their findings are resolved, verified in the current code and documents.

## Findings

`None`. The closed findings are in `code-review-revision-record.md`, CRR-003.

## Follow-ups

- Follow-ups this review added: `None`. FU-004 (force quit) and FU-005 (two older tools missing in a list) are right as follow-ups.

## Classification

`Pass`.

## Recommended Recipient

- `/api_e2e_engineer` (primary pass rule); `/implementation_engineer` is informed.

## Residual Risks

For API/E2E:

- **No vendor runtime and no built desktop app has run on the changed code.** The start is the same as in API-REV-001, except that
  `instance.json` holds less, but the removal is new: after a stop, a quit and a kill, no process and no folder of the instance may be
  left (AC-012, AC-013, AC-023).
- **API-22 falls away.** `probes/api-e2e/` still expects test chats to go and must be changed to the new AC-012: they stay.
- **The reason in the refusal** was tested by unit tests only. A node that takes its models from another node's relay is the case a user
  meets.
- Accepted or for the user only: a real copied key (DEC-037), a real Windows PC (DEC-038, condition of part 2), a second signed-in Grok or
  added Claude account.

Also to know:

- `build-studio-server.ts` is at exactly 500 non-empty lines, also after a merge of today's base; count again after the next one.
- A computer that sleeps longer than 60 minutes loses its instance on waking, by the approved rule.

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10/10; no category below `10`
- Failure Origin: `N/A`
- Recommended Recipient: `/api_e2e_engineer`
- Notes: part 1 only
