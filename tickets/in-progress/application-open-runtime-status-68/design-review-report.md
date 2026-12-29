# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (SR-001)
- Upstream Investigation Notes: `investigation-notes.md`
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md` (SR-002, commit 8fba2ec491)
- Supplemental Task Artifacts Reviewed: `probes/open-timing.mts`, `probes/slow-codex.mjs`, `evidence/baseline-server.json`; Case 92 in `docs/design-cases.md`
- Relevant Solution Revision IDs: SR-001, SR-002
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: ARCH-REV-001
- Current Review Round: 1
- Trigger: `Architecture Design Complete` from the Solution Designer
- Prior Review Round Reviewed: none
- Latest Authoritative Round: 1
- Current-State Evidence Basis: the code at the base commit, opened at the cited lines; two own probes and an own run of the import check (`evidence/architecture-review/`)

Paths: `LC/` = `autobyteus-server-ts/src/application-platform/launch-configuration/`; other server paths are under `autobyteus-server-ts/src/`, web paths under `autobyteus-web/`.

## Routing Classification Review

- Task size: Medium
- Architectural risk: High
- Classification rationale reviewed: yes; a shared field changes its meaning, new kept state with concurrent readers, a changed refusal rule
- Independent Architecture Review required by the classification: Yes
- Classification evidence or correction required: none

## Use Cases And Behavior Basis

- Overall Basis Status: Confirmed
- Approved requirements / intended behavior understood: opening reads only what is saved; the node keeps and shares each runtime's answer; an agent's start uses a good one and otherwise asks once
- Relevant existing behavior and evidence confirmed: yes. The validator asks per team and member; the view is the only thing both ways of opening wait for; Studio's `prepare()` uses only the package issues
- Scope guardrail confirmed: yes
- Approved change, preserved behavior, and outside scope understood: yes
- Every prospective blocking `Design Impact` finding is traceable: Yes
- Remaining material ambiguity: none
- Use cases missing from the design: none
- Statements about existing code, opened at their lines: they hold, except two. "Refused after the runtime's own limit" (walk, UC-004) is false for Claude, which has no limit (AR-001). "A failed start marks the answer outdated" is not true for teams (AR-004). The reader search for `readiness` was repeated over the whole repository: complete. `slots[].issues` is read by no page: confirmed

| UC ID | UC Status | Design Alignment With Approved Intent | Trigger / Contract And Current-State Evidence | Has Its Spines; Outcome / Path Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | Pass | Pass | Pass | Confirmed | none |
| UC-002 | Changed | Pass | Pass | Fail | Needs Correction | AR-002, AR-003 |
| UC-003 | Changed | Pass | Pass | Pass | Confirmed | none |
| UC-004 | Changed | Pass | Pass | Fail | Needs Correction | AR-001, AR-004 |
| UC-005 | Changed | Pass | Pass | Fail | Needs Correction | AR-001, AR-005 |
| UC-006 | Changed | Pass | Pass | Pass | Confirmed | none |
| UC-007 | Changed | Pass | Pass | Pass | Confirmed | none |
| UC-008 | Passing through | Pass | Pass | Pass | Confirmed | none |
| UC-009 | Passing through | Pass | Pass | Pass | Confirmed | none |
| UC-010 | Changed | Pass | Pass | Pass | Confirmed | none |

The rows to correct are design corrections; the use cases themselves are right.

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose Clear? | Linked? | Complete? | Consistent? | Status Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `probes/*`, `evidence/baseline-server.json` | Pass | Pass | Pass | Pass | Pass | none; it runs Codex only, see AR-001 |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | Performance and Behavior Change | none |
| Root cause explicit and evidence-backed | Pass | one field with two meanings; the reader table matches the code | none |
| Refactor decision explicit | Pass | yes, inside launch configuration | none |
| Decision supported by the design | Pass | unnecessary work is removed before the kept state is added (`DESIGN.md` rule 5) | none |

## Data Contract Verdict

| Record / Message | Fields: Meaning, Writer, Reader? | Identity And Lifecycle? | Flows Walked, Examples? | Checked Against Reality? | Layers Follow It? | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `ApplicationLaunchConfigurationView` | Pass | Pass | Pass | Pass | Pass | Pass |
| `?runtimes=again` | Pass | Pass | Pass | N/A | Pass | Pass |
| 409 `APPLICATION_SETUP_REQUIRED` | Pass | Pass | Pass | Pass | Pass | Pass |

Splitting the two questions into two fields is right. `HOST_CAPABILITY` still stands in `readiness` only in the refusal, and the design says so.

## Persisted-Data Transition Verdict

| Stored Subject | Decision | Evidence Sufficient? | Proportionate? | Migration Safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| saved overrides | Not Affected | Pass | Pass | N/A | Pass | the kept answers are in memory |

## Spine Inventory Verdict

| Spine ID | Scope | Readable? | Narrative? | Facade Vs Owner? | Naming? | One Owner Per Node, In Call Order? | Off-Spine Stays Off? | Attached? | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-002 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-003 | Return-Event | Pass | Fail | N/A | Pass | Fail | Pass | Pass | Fail (AR-002): the read that follows a check also starts checks |
| DS-004 | Primary | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |
| DS-005 | Bounded Local | Pass | Pass | N/A | Pass | Pass | Pass | Pass | Pass; its missing end is AR-001 |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Point Clear? | Internals Internal? | Bypass Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Configuration service | Pass | Pass | Pass | Pass | |
| Validator | Pass | Pass | Pass | Pass | |
| Answers | Pass | Pass | Pass | Pass | `markOutdated` for the launch owner is a narrowed type, recorded |

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked? | Decision Sound? | New Piece Justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Kept runtime answers | Pass | Pass | Pass | Pass | Searched again. The status service is filled by its page and has no models; the report service promises fresh reads and reads usage limits; neither exists in the standalone host |
| Sign-in, account and revision, `holdClient` | Pass | Pass | N/A | Pass | |
| The end of a question | Fail | Fail | N/A | Fail | `runtime-management/read-deadline.ts` exists for this and is not considered: AR-001 |

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds? | Problem |
| --- | --- | --- | --- | --- |
| "is this runtime signed in" | `AgentRuntimeSignInReader`; status rows; answers | separate | Pass | none |
| "is this model offered" | catalogs; answers | one each | Pass | none |
| when to ask again | validator | one | Pass | none |
| "may it be entered" | `readiness`; web gate | one per part | Fail | AR-003: the notice's text needs the whole and gets one part |

## Dependency Graph Verdict

Module graph: `pnpm check:module-cycles`, type-only imports included, on 8fba2ec491 with own stubs of the planned imports. Exit 0, no new reciprocal folder pair (61 at depth 1, unchanged), one cyclic group grows from 451 to 453 files. This is the design's own result.

The planned graph is explicit: Pass. Edges have paths and a use; the forbidden ones are listed; collaborators come from the composition root.

| Common Dependency Break | Adds Or Extends? | Evidence | Cause | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules | Extends one file group by the two new files | `check:module-cycles` | they take over imports the validator has in that group already | Pass — deviation recorded, reason holds |
| An edge pointing back against a spine | No | reader → validator forbidden; types live in the reader | — | Pass |
| A lower module depending on a higher one | No | — | — | Pass |
| A boundary bypass | No | — | — | Pass |
| A hidden dependency | No | `accountForRead` uses the process's accounts, set at start by both hosts (`build-studio-server.ts:123`, `start-standalone-application-host.ts:118`); a missing one throws | — | Pass |
| An unused or missing edge | No | — | — | Pass |

Claims about imports: Pass.

## Interface Boundary Verdict

| Interface | Subject? | Singular? | Identity? | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `getSavedLaunchSetup`, the view, `requireRunnableConfiguration`, `checkRuntimeProblems` | Pass | Pass | Pass | Low | Pass |
| validator `known`, `check`, `askAgain` | Pass | Pass | Pass | Low | Pass |
| answers, reader | Pass | Pass | Pass | Low | Pass |

Empty indirection check: Pass. Answers hold state; the reader combines four existing readers.

## Subsystem / Capability-Area Allocation Verdict

| Area | Clear? | Decision Sound? | Right Spine Owners? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| launch configuration; orchestration services; web gate and notice | Pass | Pass | Pass | Pass | |

## Reusable Owned Structures Verdict

| Structure | Extraction Evaluated? | File Sound? | Ownership Clear? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| question and answer types | Pass | Pass | Pass | Pass | in the lowest of the three files |

## Shared Structure Tightness Verdict

| Structure | One Meaning? | Redundancy Removed? | Overlap Controlled? | Core / Variant? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `ApplicationRuntimeQuestion`, `ApplicationRuntimeAnswer` | Pass | Pass | Pass | Pass | Pass | |

Derived consumers listed with a decision: Pass. Domain words: Pass, with the glossary entry the design plans.

## File Responsibility Mapping Verdict

| File | Singular? | Right Owner? | Re-Tightened? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| all rows of the file mapping | Pass | Pass | Pass | Pass | keeping and asking are rightly two files |

## Subsystem / Folder / File Placement Verdict

| Path | Clear? | Folder Matches? | Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `LC/application-runtime-{reader,answers}.ts` | Pass | Pass | Low | Pass | |

## Removal / Decommission Completeness Verdict

| Item | Named? | Replacement? | Scope? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| asking loop, `codex_workspace`, cache keys, host issues in Studio | Pass | Pass | Pass | Pass | |
| `evaluateApplicationReadiness` | Pass | N/A | Pass | Pass | no caller, searched again |

## Legacy / Backward-Compatibility Verdict

| Area | Compatibility Path? | Clean Cut? | Verdict | Notes |
| --- | --- | --- | --- | --- |
| view contract | No | Pass | Pass | `DESIGN.md` rule 9 |

## Change / Refactor Safety Verdict

| Area | Realistic? | Seams Explicit? | Cleanup Explicit? | Verdict |
| --- | --- | --- | --- | --- |
| the five steps | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed? | Clear? | Avoided Shape? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| view examples, `needsAsking`, `known` | Yes | Pass | Pass | Pass | |

## Design Walk Verdict

Fail. My own walk: UC-001, 003, 006 to 010 carry through. UC-004 does not end for a silent Claude (AR-001) and does not mark a team's failed start (AR-004). UC-005 has no rule for what the person sees while the node asks (AR-005). UC-002 with a missing required setting gives a false sentence (AR-003).

## Material Premise Validation

### MP-001 — Claude does not answer the model-list question

- Related approved requirement: REQ-006, DEC-006, UC-004 ("or no answer")
- Relevant use case(s): UC-001, UC-002, UC-004, UC-005
- Initiating basis kind: System
- Independent trigger: an agent runtime that does not answer. The requirements name it, and the Task has it from real use (with Codex)
- Support evidence: UC-004, AC-001; the Task's evidence quoted in the investigation notes
- Forward path: page or start → validator → answers `ask` → reader → `ModelCatalogService.runtimeModelSelectionCatalog(claude)` → `ClaudeSdkClient.listModels` without a deadline → `withClaudeControlQuery`, whose comment says "Without a deadline … `use` is not bounded here"
- Consequence: the question never ends; run with the real SDK and a CLI that never answers: still waiting after 300 s
- Reachability: Reachable
- Response: AR-001

### MP-002 — Two of an application's runtimes have a problem at the same time

- Related approved requirement: REQ-004, REQ-007, UC-002
- Relevant use case(s): UC-002, UC-005
- Initiating basis kind: System
- Independent trigger: a team whose members use two runtimes (Configure offers a runtime per member), and one cause, such as no network, or one runtime silent while the other is simply not signed in
- Support evidence: Configure's member profiles; the ticket's silent runtime
- Forward path: page open → `known()` starts both → the short reads call `known()` again every 2 s → an answer with a problem older than 10 s is asked anew while the other still runs
- Consequence: measured in a simulation of the written rules, see AR-002
- Reachability: Reachable
- Response: AR-002

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

**Fail** (Design Impact). The split of the saved setup from the runtimes' answers is right, and so are the contract, the owners and the dependencies. One question can stay open for ever and then blocks everybody; four rules are missing or wrong.

## Findings

### AR-001 — A question to Claude has no end, and everybody then joins it

- Type: Design Impact; severity High; category 11
- Protects: REQ-006, UC-004, UC-005, DEC-006; scope status: Within Approved Scope; changes approved behavior: No
- Problem: one question at a time is joined by all later callers, and only its end frees the place. Claude's model list has no limit when no deadline is given (`runtime-management/claude/client/claude-sdk-control-query.ts:25-29`, `claude-sdk-client.ts:166-184`). Once Claude does not answer one time, every start of an agent on Claude, in every application, waits for ever; Check again joins the same question; the pages read every 2 s without end. Only a restart of AutoByteus, a switch of the account or a new sign-in helps. Today the next try asks anew and works, so the change turns a passing fault into a lasting one.
- Evidence: MP-001; `evidence/architecture-review/silent-claude-probe.mjs`, still waiting after 300 s. The design's walk says "refused after the runtime's own limit"; there is none here. The ticket's probe and AC-001 use a scripted Codex, which has a limit (120 s), so they would not show it.
- Required update: every question ends. Name its owner (the reader) and write down the end for each runtime kind and for an AutoByteus model whose provider's list is loaded on demand. Where a reader has its own limit it stays; where it has none, the reader gives one. `ReadDeadline` (`runtime-management/read-deadline.ts`) is made for this: `runtimeModelSelectionCatalog(…, { deadline })` and the sign-in reader already take it, so the Claude client does not change. An ended question is an answer like any other failure ("could not be read"). Correct the UC-004 walk, and add a test with a Claude that never answers: the first start is refused, the next start asks anew.
- Proportionate because: it is one bound at the one place that asks, with an existing mechanism.
- Recipient: Solution Designer

### AR-002 — The reads that follow a check start new checks

- Type: Design Impact; severity Medium; category 3
- Protects: REQ-007 ("follow a check that is running"), REQ-004, UC-002, UC-005; Within Approved Scope; changes approved behavior: No
- Problem: `known()` both answers and starts questions, and the page's short read is the same call. The 10 s rule stops the circle for one runtime only. With two, the one that is finished gets asked again while the other still runs. Simulated with the limits in the code: Codex silent and another runtime signed out, 11 asks of the second in 2 minutes, each starting processes; Codex and Grok both silent, 15 minutes until `DONE`, 7 and 9 asks. This is the repeated asking the ticket removes, and the risk table says it cannot happen.
- Second cause, same effect: when the account file cannot be read, `accountForRead` throws, so the answer has no identity and is not kept. Each read then finds nothing kept, asks, and says `RUNNING`: the page reads for ever and never shows the problem. The walk row "account file unreadable: Fixed" does not hold.
- Evidence: MP-002; `evidence/architecture-review/short-reads-simulation.mjs` and `results.txt`; `runtime-accounts-file.ts` (an unreadable file is a state the product has, `accountsMode` "UNREADABLE")
- Required update: decide that only an opening, a start and Check again begin a question because of age or a problem. A read that follows a check begins one only when nothing is kept (after a switch of the account). The composable drives, in this order: first read, then following reads until `DONE`; the read says which of the two it is. Then look whether the 10 s rule is still needed for anything. And say how the unreadable account's answer is kept, for example under one fixed identity of its own.
- Recipient: Solution Designer

### AR-003 — "You can enter {app}" can be shown while the application cannot be entered

- Type: Design Impact; severity Medium; category 5
- Protects: REQ-007, REQ-002, AC-010, and the UI requirement "When the application itself cannot be entered, title, effect and the reason under Enter stay as today"; Within Approved Scope; changes approved behavior: No
- Problem: the notice is built from `readiness` and `runtimeProblems`. A missing required setting is in neither; it is in the application's own configuration, which only the gate knows (`utils/application/applicationSetupGate.ts:101`). A freshly installed application with a required key missing and a runtime that is not signed in is an ordinary first opening: `readiness` is `RUNNABLE`, so the page says "You can enter {app} and see what it has saved" while Enter is off. The notice cannot ask the gate either, because the gate takes its reason from the notice (`notRunnableReason`).
- Required update: name the one owner of "can the application itself be entered" for the notice's title and effect (package, saved choice, required settings), and give its result to the notice without a loop with the gate. Say what unsaved changes mean for the text, because the notice's own fix "choose another" makes some. Do it for the desktop, Configure and the phone's Configure, and add a test with a missing required setting and a signed-out runtime together.
- Recipient: Solution Designer

### AR-004 — A team's failed start does not mark the answer outdated

- Type: Design Impact; severity Medium; category 11
- Protects: REQ-005 ("and after a failed agent start"), UC-004; Within Approved Scope; changes approved behavior: No
- Problem: the mark is set after a failed `startAgent` or `startTeam` in `ApplicationRunBindingLaunchService`. Creating a team starts none of its members: each starts at its first input (`agent-team-execution/local/flat-team-execution-factory.ts:78-79`). That input is sent afterwards by the host service (`application-orchestration-host-service.ts:192-204`, `postRunInputInternal`). So for a team, the usual form of an application's agents, the refusal of Antigravity or Grok to start comes where nobody sets the mark. The kept good answer stays, the next start fails the same way, and the notice stays away for up to 5 minutes.
- Required update: set the mark where the start really fails, for an agent and for a team, the first input included. Say which failures of an input count as a failed start. The refusals before any runtime is touched (a definition error, a wrong input) need no mark. Correct the walk row.
- DEC-005 stays as it is: a turn that ends with "not signed in" (Codex, Claude) is not a failed start.
- Recipient: Solution Designer

### AR-005 — What a person sees between "Check again" and the answer is not decided

- Type: Design Impact; severity Medium; category 11
- Protects: REQ-007, UC-005, AC-006; Within Approved Scope; changes approved behavior: No
- Problem: today `checking` lasts as long as the request, which is as long as the check ("Checking…", button off). Now the request answers at once with the old problems and `RUNNING`. Built as written, the button is back after a few milliseconds with the same notice, and the person reads "still not fixed" while the node is asking, for up to two minutes with a slow runtime. The design only says "Check again → view → short reads until done"; the text "nothing shows while the node asks for the first time" is about another case.
- Required update: decide it in the composable: how long `checking` lasts (until `DONE` for a check the person started), what ends it otherwise (a Save, the page closing), and when "Couldn't check again" shows if a following read fails. Also say what the notice does after a sign-in with its own button: the account's revision changes, nothing is known, so the notice disappears at once and may come back (for example, the model is not offered).
- Recipient: Solution Designer

### AR-006 — The folder of Codex's model list is not named

- Type: Design Impact; severity Low; category 11
- Protects: REQ-004, AC-005; Within Approved Scope; changes approved behavior: No
- Problem: "on one held client" and "one Codex process per ask" are true only when the list, too, is read in the home folder. The catalog's default is the server's folder (`codex-model-catalog.ts:24-25`), and the client manager keeps one process per folder and account.
- Required update: one sentence in the reader's entry: the hold, the list and the sign-in all use the home folder, as `available-agent-runtimes-service.ts` does.
- Recipient: Solution Designer

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 10 | none |
| 2 | `Data Contract And Persisted Data` | 10 | none |
| 3 | `Data-Flow Spines` | 8 | AR-002 |
| 4 | `Boundary Encapsulation` | 10 | none |
| 5 | `Ownership Overlap And Reuse` | 8 | AR-003 |
| 6 | `Dependency Graph` | 10 | none |
| 7 | `Interface Boundaries` | 10 | none |
| 8 | `Shared Structures` | 10 | none |
| 9 | `Owner-To-File Mapping` | 10 | none |
| 10 | `Removal And Legacy` | 10 | none |
| 11 | `Design Walk` | 7 | AR-001, AR-004, AR-005, AR-006 |

Overall: 9.4.

## Classification

Design Impact. No requirement needs a change.

## Recommended Recipient

Solution Designer.

## Answers To The Three Questions Of The Handoff

1. `readiness`: the new meaning is sound, all its readers are listed. Only the notice needs more than it (AR-003).
2. Kept state: account and revision as identity, dropped late answers and the outdated mark hold. The end of a question (AR-001), the short reads (AR-002) and the place of the mark (AR-004) do not.
3. A start on a good kept answer, and refusing only for the asked entry: sound. Codex, Claude, Antigravity and Grok each end a signed-out start or turn with a clear error.

## Residual Risks

- Check again joins a question that was already running, so an answer from before the fix can come back once. The next press asks anew. Accepted.
- `application-orchestration-host-service.ts` already has 527 lines, over the 500-line limit. The change must not make it longer; AR-004 may touch it.
- DEC-005 (a sign-out in a terminal is noticed by the agent's own error for up to 5 minutes) is an approved decision.

## Latest Authoritative Result

- Review Decision: Fail
- Material-Premise Gate: Pass
- Score: 9.4/10; Data-Flow Spines 8 (AR-002), Ownership Overlap And Reuse 8 (AR-003), Design Walk 7 (AR-001, AR-004, AR-005, AR-006)
- Notes: the findings do not touch the split itself; the revision should be short
