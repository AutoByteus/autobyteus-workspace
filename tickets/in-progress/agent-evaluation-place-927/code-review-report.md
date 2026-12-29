# Code Review Report

**Result of round 1 (CRR-001): Pass, overall 9.9/10.** Part 1 of autobyteus-927, the tools `start_evaluation_instance` and
`stop_evaluation_instance`. Three `Low` findings (CR-001 to CR-003): a message without its reason and two documentation gaps.

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (part 1 approved, SR-047)
- Investigation Notes Reviewed As Context: `investigation-notes.md`, the entries the design cites
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md` (SR-049)
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md`; `evidence/` IMP-03, IMP-09, IMP-11, IMP-12, IMP-16
- Relevant Solution Revision IDs: `SR-047`, `SR-049`
- Design Review Report Reviewed As Context: `design-review-report.md` (round 3, Pass)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: `ARCH-REV-003`
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: `IR-001`
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-001`
- Current Review Round: 1
- Review Scope: `Full Review`
- Review Scope Evidence (round >1): `N/A`
- Trigger: implementation handoff IR-001 (`Medium`, architectural risk `High`)
- Prior Review Round Reviewed: `None`
- Latest Authoritative Round: 1
- Failure-origin and delivery fields: `N/A`

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: confirmed. Keys go to a second server, processes are started and ended, and files in
  the user's home are deleted. Key Vault, node access rules and runtime accounts are read through their existing calls, unchanged.

## Review Scope

- Changed implementation and behavior reviewed: `git diff 91535cd232` at `246bf5c3e4` for `autobyteus-server-ts`, `GLOSSARY.md` and
  `TEST-CATALOG.md`
- Files / areas reviewed: every changed source, test and documentation file in full, and the existing owners they call (runtime accounts,
  root history, running agents, Codex client manager, node keyrings, run records)
- Explicit exclusions: parts 2 and 3 (not approved); vendor runtimes themselves

Own checks, beside reading:

| Check | Result |
| --- | --- |
| `vitest run tests/unit/evaluation-instances tests/unit/agent-tools/evaluation-instances tests/unit/shutdown --maxWorkers=2`, `env -i`, at HEAD | 10 files, 93 tests passed |
| `pnpm check:test-catalog` at HEAD | OK, 81 groups |
| `git diff 6d5ade92b9 HEAD -- ':!tickets'` | empty: the evidence made at `6d5ade92b9` holds for HEAD |
| `origin/personal` `6d2bf0d5a1` | merges clean; of the changed files only `GLOSSARY.md` changed there |
| Search for processes that open an `ipc` channel to the server | neither the desktop shell nor the Docker starter does, so the new `disconnect` reaction changes nothing for them |
| Read-only search of the vendors' files for the probe's marker after IMP-12 | the chat files are gone; one Antigravity database row stays (CR-003) |

Some evidence logs say "dirty: 2" or "dirty: 5" source paths without naming them. The tree is clean now and my own run at HEAD
passes, so nothing depends on it.

## Use Cases And Behavior Basis

- Approved requirements basis understood: a node starts a temporary second server for a test, with the model access the app uses now, and
  removes all of it. The user signs in nowhere.
- Design spec's use cases and production paths verified against the implementation: yes
- Design review report and round confirmed: round 3, ARCH-REV-003
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior, if any: `None`
- Remaining material ambiguity, if any: `None`

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Evidence |
| --- | --- | --- | --- |
| UC-014 | `Confirmed` | tool → `EvaluationInstances.start` → folder and credential → model access → process → `fillInstance` → answer; `stop` → the one `remove()`: end the process, vendor chats by complete ID, folder | — |
| UC-008 | `Confirmed` | refusals by code; `keysNotCopied` names a key; a missing login is named by the runtime at the tested agent's first message (IMP-15). A refusal for the place itself gives no reason: CR-001 | — |
| UC-007 | `Confirmed` | the limit is checked and the entry registered without an `await` between | — |
| UC-009 | `Confirmed` | `close()` at app close; `disconnect` → `ServerProcessShutdown.request()`; `sweepAtStart()` waits for the recorded process, removes the chats, then the folder | — |
| UC-011 | `Confirmed` | minute sweep, conversation ended twice in a row; an instance still starting is not swept but checked before its answer | — |
| UC-012 | `Confirmed` | the tools reach only agents that list them | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related Use-Case / Contract IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Supported Entry Surface / Event | Scenario Shape | Forward Production Path / Lifecycle | Expected Outcome / Consequence | Independent Evidence | Scenario Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-014 | `User` | an agent working for the user | test a version of an agent | the two tools | `Normal` | start → use → stop | nothing of the test stays | REQ-016, AC-012 | `Supported Normal Scenario` | `Use` |
| S-2 | UC-008 | `User` | an agent on a node that takes its models from another node (a computer) | the same, there | `start_evaluation_instance` | `Explicit Edge` | `isRelayed()` → refusal | he learns why it is not possible | REQ-012; the design's Refusals | `Supported Explicit Edge Scenario` | `Use` |
| S-3 | UC-009 | `System` | the user quits or kills the app during a test | — | app close, process end | `Explicit Edge` | `close()`, broken channel, start sweep | no instance is left | AC-013 | `Supported Explicit Edge Scenario` | `Use` |
| S-4 | UC-011 | `User` | the user stops or deletes the conversation | stop the test | conversation actions | `Normal` | minute sweep | the instance goes | AC-023 | `Supported Normal Scenario` | `Use` |
| S-5 | Documentation contract | `Contract` | whoever changes the tools or reads the limits | — | module documents | `Normal` | — | documents say what the code does | Core Principle 17; project documents | `Supported Normal Scenario` | `Use` |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Reality Check | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope, if promoted | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-1 | One sentence for four known reasons | S-2 | An agent in a computer lists the tool and is asked to test an agent; no coincidence | refused with "Evaluation instances are not available here."; the agent cannot tell the user why | `evaluation-instances.ts:58-59`, `:83`, `:85`; `evaluation-instance-tool-contract.ts:36` | `Promote` | `This ticket` | CR-001 |
| C-2 | The list of tool families lacks the new one | S-5 | Read by whoever adds a tool | the list says "covers" and is wrong now | `docs/modules/agent_tools_mcp_server.md`, "Supported Tool Families" | `Promote` | `This ticket` | CR-002 |
| C-3 | A vendor's database keeps the first prompt of a test chat | S-1 | Every Antigravity test; no coincidence | the row outlives the removal; the documents do not say so | read-only query after IMP-12 | `Promote` | `This ticket` | CR-003: say it; editing a vendor's database would be out of proportion |
| C-4 | Grok's `prompt_history.jsonl` is rewritten | S-1 | A line Grok adds in the moment between read and rename is lost: the user must send a prompt in the same folder within that moment, and the loss is one entry of the recall list | one recall entry, no chat | `vendor-chat-removal.ts` | `Reject` | — | Deviation recorded, reason holds (below) |
| C-5 | `close()` passes its 7 s while Codex deletes a chat, and the folder goes with chats left | S-3 | Needs a quit in the seconds of a removal and a slow vendor answer | a chat stays | `evaluation-instances.ts`, `close` and `remove` | `Reject` | — | Two coincidences; "logged and left" is the approved result |
| C-6 | `start()` races `close()` between two awaits | S-3 | Quit within milliseconds of a start | the process ends by its channel, the next start sweeps the folder | `start`, `bringUp`, `close` | `Reject` | — | Already handled by the start sweep |
| C-7 | Another local user plants a folder in a shared `/tmp` | — | Nobody's supported use | — | `evaluation-instance-folder.ts` | `Reject` | — | Not promised by the product |
| C-8 | The computer sleeps longer than 60 minutes and the instance goes on waking | S-4 | Happens, and is the approved rule | the instance is removed as idle | REQ-016, AC-023 | `Reject` | — | The rule says 60 minutes; named under Residual Risks |
| C-9 | `stop` answers `stopped` when deleting the folder failed | S-1 | Needs a detached program that holds files | the start sweep deletes it later | `remove` | `Reject` | — | Known limit E-45 |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness of each use case's changed path | 1 | `Pass` | Table above; every path traced, with its refusals and the overlap of start, stop, sweep and close | CR-001 (`Low`) |
| Approved behavior-defining supplemental artifacts | 1 | `N/A` | None for part 1 | — |
| Data contract followed | 2 | `Pass` | `instance.json` has one writer and one reader, the folder file; IDs are read from the existing run records | — |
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
| Dependency graph | 5 | `Pass — deviation recorded, reason holds` | IMP-09: exit 0, new reciprocal pairs 0; the group grows by the new area. See Module Cycles below | — |
| Visible dependencies | 5 | `Pass` | Passed in by the composition; tools reach the owner through `findEvaluationInstances()`, set before a run can start, and a missing one is a named refusal | — |
| Interface clarity | 6 | `Pass` | Two calls, one subject; only the run that started an instance stops it | — |
| Separation of concerns and file responsibility | 7 | `Pass` | One subject per file | — |
| File placement | 7 | `Pass` | As the design maps it, plus `evaluation-instance-contents.ts` | — |
| Flat-vs-over-split layout | 7 | `Pass` | Ten files for ten subjects | — |
| Naming | 8 | `Pass` | "Evaluation instance" has one meaning and a `GLOSSARY.md` entry | — |
| Patch-on-patch complexity | 9 | `Pass` | The later Grok fix sits inside the owner of vendor places | — |
| Test scenarios and assertions | 11 | `Pass` | Requirement-aligned; the use case and criterion numbers are right | — |
| Fixtures and test structure | 11 | `Pass` | — | — |
| No stale or compatibility-only tests | 11 | `Pass` | — | — |
| Plan: tests changed outside the picked groups | 11 | `Pass` | `None` | — |
| Plan: folder and name of each added test | 11 | `Pass` | Seven new files in `unit/evaluation-instances/` and `unit/agent-tools/evaluation-instances/`, names right | — |
| Plan: catalog entries and check | 11 | `Pass` | New group and folder lines; check OK | — |
| Plan: Group Evaluation | 11 | `Pass` | `evaluation-instances` 0 → 7 new group; `server-lifecycle` 51 and `others` 59 one feature each: right | — |
| API/E2E readiness | 11 | `Pass` | The probes can be reused; open areas are listed under Residual Risks | — |

### The Points The Implementation Asked About

**1. Rewriting Grok's `prompt_history.jsonl`: accepted.** Without it, the test's prompts stay in the user's home, which AC-012 does not
allow. A line goes only when its parsed `session_id` equals the complete ID of a test chat. Every other line, also one that cannot be
parsed, stays as it is. The file is replaced in one rename with its mode, and deleted only when nothing else is in it. Unit tests and a
run on real data (IMP-12) cover it. The worst case is one lost entry of Grok's recall list (C-4). Whether Grok keeps the file open was
not determined. The design's text on test chats should name this file; that is a note for the Solution Designer, not a finding.

**The five other choices: accepted.** The contents file avoids an owner with two subjects. The journal lines are required by an existing
completeness test. The 7 s limit keeps the app's close short. The order in the composition is needed for the node ID. The refusal
without a root is what the architecture review asked for.

**2. Module cycles: accepted.** No new reciprocal pair, and no edge points back against a spine. The new area joins the server's
existing group because `agent-tools` and `compositions` call it and it reads owners that are already in that group. A port for each of
them would only forward. Three imports are not in the design's table (the type `RootExecutionIdentity`, setting names from
`private-network/node-visibility`, and `runtime-kind-enum`). Each takes a type or constant from its owner and causes no problem.

## Source File Size And Structure Audit

New files have 0 lines before the change.

| Source File (`autobyteus-server-ts/src/`) | Before | After | `>500` Check | `>220` Delta Check | SoC / Ownership | Placement | Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `compositions/build-studio-server.ts` | 498 | 500 | `Pass` (at the limit) | +4 | `Pass` | `Pass` | — | Count again after the base is merged |
| `evaluation-instances/evaluation-instances.ts` | 0 | 240 | `Pass` | +263: one owner of one lifecycle, its contents step already split out | `Pass` | `Pass` | — | — |
| `startup/agent-tool-loader.ts` | 168 | 175 | `Pass` | +7 | `Pass` | `Pass` | — | — |
| `evaluation-instances/evaluation-instance-model-access.ts` | 0 | 147 | `Pass` | +162 | `Pass` | `Pass` | — | — |
| `evaluation-instances/vendor-chat-removal.ts` | 0 | 118 | `Pass` | +131 | `Pass` | `Pass` | — | — |
| `shutdown/server-process-shutdown.ts` | 106 | 111 | `Pass` | +6 | `Pass` | `Pass` | — | — |
| `evaluation-instances/evaluation-instance-process.ts` | 0 | 111 | `Pass` | +128 | `Pass` | `Pass` | — | — |
| `evaluation-instances/evaluation-instance-contents.ts` | 0 | 91 | `Pass` | +105 | `Pass` | `Pass` | — | — |
| the 13 other changed files | at most 35 | at most 77 | `Pass` | at most +92 | `Pass` | `Pass` | — | — |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | `Pass` | — |
| No legacy old-behavior retention in changed scope | `Pass` | — |
| Dead code removed in the touched files and modules | `Pass` | IMP-16; no export without a reader seen |

## Dead / Obsolete / Legacy Items Requiring Removal

`None`

## Docs-Impact Verdict

- Docs impact: `Yes`
- Why: the new module document, glossary, node access model and tool documents are written and match the code, except CR-002 and CR-003
- Files or areas likely affected: `docs/modules/agent_tools_mcp_server.md`, `docs/modules/evaluation_instances.md`

## Additional Material Premise Validation

### Upstream Design-Review Material-Premise Decisions

| Premise ID | Current Status | Changed Evidence / Reason |
| --- | --- | --- |
| MP-001 (no active run is not an ended conversation) | `Confirmed` | the caller asks `RootHistory.stateOf` for the conversation's record |
| MP-002 (an instance needs more than 10 s to stop) | `Confirmed` | stop limit 20 s |
| MP-003 (a key in use cannot be put in) | `Confirmed` | `keysNotCopied` |
| MP-004 (a setting of the user's own that agents need) | `Confirmed` | settings are given by rule; only names of the app's own state are removed |

New or reclassified premises: `None`

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 9.5 | CR-001 |
| 2 | `Data Contract And Data-Model Tightness` | 10 | — |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | — |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | — |
| 5 | `Dependency Graph And Direction` | 10 | — |
| 6 | `API / Interface / Query / Command Clarity` | 10 | — |
| 7 | `Separation Of Concerns And File Placement` | 10 | — |
| 8 | `Naming Quality And Local Readability` | 10 | — |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | — |
| 10 | `Cleanup Completeness` | 9.2 | CR-002, CR-003 |
| 11 | `Tests And API/E2E Readiness` | 10 | — |

Overall: 9.9/10. Every category reaches 9.2.

## Findings

### CR-001 — The refusal does not say why instances are not available

- Severity and category: `Low`, category 1
- Protects: UC-008, REQ-012; candidate C-1
- Problem: `EVALUATION_INSTANCE_UNAVAILABLE` always reads "Evaluation instances are not available here."
  (`src/evaluation-instances/evaluation-instances.ts:58-59`, thrown at `:83` and `:85`;
  `src/agent-tools/evaluation-instances/evaluation-instance-tool-contract.ts:36`). The code knows the reason at each place: the node takes
  its models from another node, an application's agent asks, the Studio does not run here, or the app is closing. An agent in a computer
  can only pass on "not available", not that a test works on the user's own node.
- Why `Low`: the refusal and its code are as designed, and the text of a missing login or key, which REQ-012 names, is right.
- Required action: a few words of reason for each place that throws it. No new code or field.
- Classification and owner: `Local Fix`, implementation. It does not block this pass; it can go with the next change.

### CR-002 — The list of tool families lacks the two new tools

- Severity and category: `Low`, category 10
- Protects: S-5; candidate C-2
- Problem: `autobyteus-server-ts/docs/modules/agent_tools_mcp_server.md`, "Supported Tool Families", lists what the default adapter set
  covers. `default-agent-tool-mcp-adapter-providers.ts` now also holds the evaluation instance tools.
- Required action: one line for `start_evaluation_instance` and `stop_evaluation_instance` from `src/agent-tools/evaluation-instances`.
- Classification and owner: `Local Fix`, implementation, or delivery's documentation sync.

### CR-003 — The documents understate what a vendor keeps of a test chat

- Severity and category: `Low`, category 10
- Protects: AC-012 as the user reads it; candidate C-3
- Problem: the handoff says vendor databases "mention a folder path", and `docs/modules/evaluation_instances.md:97-98` says that they are
  not edited. After the built removal ran on the probe's Antigravity control chat (IMP-12), its row was still in
  `~/.gemini/antigravity-cli/conversation_summaries.db`, with the first prompt's text and the folder. The chat's own files are gone.
- Required action: say in "Test Chats" that such a database can keep a chat's ID, its folder and its first prompt. The Solution Designer
  should add it to "Limits To Tell The User". Do not edit a vendor's database.
- Classification and owner: `Local Fix`, implementation, or delivery's documentation sync.

## Follow-ups

- Follow-ups this review added: `None`

## Classification

`Pass`. The three findings are `Low` and do not need another round.

## Recommended Recipient

- `/api_e2e_engineer` (primary pass rule); `/implementation_engineer` is informed.

## Residual Risks

Not tested yet, for API/E2E; each is a condition or a promise of part 1:

- **Windows** (the server runs in WSL). The design makes it a condition of delivery. It needs the WSL image that CI builds.
- **Linux with vendor runtimes**; only the joined run with a fake model ran there.
- **An added account in use**, for each runtime, including the Antigravity `agy` wrapper (AC-025).
- **A real key copied into an instance**, the DeepSeek Harness and the AutoByteus runtime with one. TESTING.md rule 4 forbids importing
  real keys into test instances, so this needs an evidence decision from the Solution Designer first.
- **A Team on vendor runtimes, then removed.** Members' chats were missed once in the design (AR-002); only a unit test covers it.
- **Signed-out Codex, Antigravity and Grok** (AC-025's last sentence).
- **Search by content, not by file name**, when judging AC-012. IMP-11 searched by name and ran before the Grok fix. The known rest is
  CR-003; no row was found for the instance's own Antigravity chat, only for the control chat.

Also to know:

- `build-studio-server.ts` is at exactly 500 non-empty lines; count again after the base is merged.
- A computer that sleeps longer than 60 minutes loses its instance on waking, by the approved rule.
- A test app needs `USER` in its environment, and the web type gate fails inside this worktree (FU-002).

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 9.9/10; category 1 at 9.5 (CR-001), category 10 at 9.2 (CR-002, CR-003)
- Failure Origin: `N/A`
- Recommended Recipient: `/api_e2e_engineer`
- Notes: part 1 only
