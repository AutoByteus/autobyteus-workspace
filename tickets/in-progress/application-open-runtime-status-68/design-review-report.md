# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (SR-001)
- Upstream Investigation Notes: `investigation-notes.md`
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md` (SR-003, commit 413383e58d)
- Supplemental Task Artifacts Reviewed: `probes/open-timing.mts`, `probes/slow-codex.mjs`, `probes/reading-rules.mjs`, `probes/silent-claude-with-end.mjs`, `evidence/baseline-server.json`, `evidence/design-revision-checks.txt`; Cases 92 and 93 in `docs/design-cases.md`
- Relevant Solution Revision IDs: SR-001, SR-003
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: ARCH-REV-002
- Current Review Round: 2
- Trigger: SR-003, the revision after round 1
- Prior Review Round Reviewed: 1 (ARCH-REV-001, Fail)
- Latest Authoritative Round: 2
- Current-State Evidence Basis: the code at the base commit, opened at the cited lines; own probes, the designer's probes run again, and an own run of the import check with the revised plan (`evidence/architecture-review/`)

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
- Statements about existing code, opened at their lines: they hold, except one. "The next start asks anew, and works when the runtime answers again" (walk, UC-004) is false for a local model server (AR-007)

| UC ID | UC Status | Design Alignment With Approved Intent | Trigger / Contract And Current-State Evidence | Has Its Spines; Outcome / Path Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | Pass | Pass | Pass | Confirmed | none |
| UC-002 | Changed | Pass | Pass | Pass | Confirmed | none |
| UC-003 | Changed | Pass | Pass | Pass | Confirmed | none |
| UC-004 | Changed | Pass | Pass | Fail | Needs Correction | AR-007 |
| UC-005 | Changed | Pass | Pass | Fail | Needs Correction | AR-007 |
| UC-006 | Changed | Pass | Pass | Pass | Confirmed | none |
| UC-007 | Changed | Pass | Pass | Pass | Confirmed | none |
| UC-008 | Passing through | Pass | Pass | Pass | Confirmed | none |
| UC-009 | Passing through | Pass | Pass | Pass | Confirmed | none |
| UC-010 | Changed | Pass | Pass | Pass | Confirmed | none |

The rows to correct are design corrections; the use cases themselves are right.

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose Clear? | Linked? | Complete? | Consistent? | Status Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `probes/*`, `evidence/baseline-server.json` | Pass | Pass | Pass | Pass | Pass | none |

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
| `?runtimes=again\|follow` | Pass | Pass | Pass | N/A | Pass | Pass |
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
| DS-003 | Return-Event | Pass | Pass | N/A | Pass | Pass | Pass | Pass | Pass: a following read begins nothing for a kept answer |
| DS-004 | Primary | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |
| DS-005 | Bounded Local | Pass | Pass | N/A | Pass | Pass | Pass | Pass | Pass: every question ends, and the reader owns the end |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Point Clear? | Internals Internal? | Bypass Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Configuration service | Pass | Pass | Pass | Pass | |
| Validator | Pass | Pass | Pass | Pass | |
| Answers | Pass | Pass | Pass | Pass | `markOutdated` reaches the execution profile as a function, given at construction |

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked? | Decision Sound? | New Piece Justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Kept runtime answers | Pass | Pass | Pass | Pass | Searched again. The status service is filled by its page and has no models; the report service promises fresh reads and reads usage limits; neither exists in the standalone host |
| Sign-in, account and revision, `holdClient` | Pass | Pass | N/A | Pass | |
| The end of a question | Pass | Pass | N/A | Pass | `ReadDeadline`, `raceDeadline` |
| Seeing a failed start | Pass | Pass | Pass | Pass | see "The place of the mark" below |

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds? | Problem |
| --- | --- | --- | --- | --- |
| "is this runtime signed in" | `AgentRuntimeSignInReader`; status rows; answers | separate | Pass | none |
| "is this model offered" | catalogs; answers | one each | Pass | none |
| when to ask again | validator | one | Pass | none |
| "may it be entered" | `savedSetupAllowsEntry`; the gate adds drafts and saves | one per question | Pass | none; notice and gate no longer depend on each other in a loop |
| the end of a question | the reader; the clients for their own requests | one | Pass | none |

## Dependency Graph Verdict

Module graph: `pnpm check:module-cycles`, type-only imports included, on 413383e58d with own stubs of the revised plan. Exit 0, no new reciprocal folder pair, one cyclic group grows from 451 to 453 files. This is the design's own result.

The planned graph is explicit, except one type edge (AR-008, Low). Edges have paths and a use; the forbidden ones are listed; collaborators come from the composition root.

| Common Dependency Break | Adds Or Extends? | Evidence | Cause | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules | Extends one file group by the two new files | `check:module-cycles` | they take over imports the validator has in that group already | Pass — deviation recorded, reason holds |
| An edge pointing back against a spine | No | reader → validator forbidden; types live in the reader | — | Pass |
| A lower module depending on a higher one | No | — | — | Pass |
| A boundary bypass | No | — | — | Pass |
| A hidden dependency | No | `accountForRead` uses the process's accounts, set at start by both hosts (`build-studio-server.ts:123`, `start-standalone-application-host.ts:118`); a missing one throws | — | Pass |
| An unused or missing edge | One missing in the table | the profile builder's code example names `AgentRunBackendFactory` | written omission | Pass, AR-008 (Low) |
| A connection made after construction | No | the answers are built before the execution scope, in `build-application-platform-runtime.ts`; both hosts build through it | — | Pass |

Claims about imports: Pass.

### The place of the mark (AR-004), looked at closely

The execution profile is a better place than the one the finding suggested. Checked in the code:

- Every start of an application's agent takes its factory from the Application profile: `AgentRunManager.beginActivation` is the only caller, and the run's own record decides the profile (`agent-run-manager.ts:145-152`). That holds for a new run, a member's first input, a teammate's message, a restore and a continued run.
- All backend factories build their preparation with `createBackendPreparation`, a plain object whose methods do not use `this`. The wrapper in the design keeps `cancel` and `release`.
- `prepare()` answers the same promise when called again. A second mark would change nothing.
- Normal runs use the General profile and are not touched. The host service and the launch service stay as they are.
- `onStartFailed` is given at construction; the profile does not import launch configuration. No lookup, no cycle.

## Interface Boundary Verdict

| Interface | Subject? | Singular? | Identity? | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `getSavedLaunchSetup`, the view, `requireRunnableConfiguration`, `checkRuntimeProblems` | Pass | Pass | Pass | Low | Pass |
| validator `known(…, reading)`, `check` | Pass | Pass | Pass | Low | Pass |
| answers, reader, `onStartFailed` | Pass | Pass | Pass | Low | Pass |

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
| `LC/application-runtime-{reader,answers}.ts`, `application-platform/runtime/create-application-runtime-answers.ts` | Pass | Pass | Low | Pass | |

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
| view examples, `mustAsk`, `known`, the ends, the wrapped factories | Yes | Pass | Pass | Pass | |

## Design Walk Verdict

Fail, for one runtime. My own walk: UC-001 to 003 and 006 to 010 carry through. UC-004 and UC-005 carry through for Codex, Claude, Antigravity, Grok and DeepSeek Harness, a silent one, an account switch, an unreadable account file, two entries and a team's members included. For an AutoByteus model of a local model server they do not: a fixed problem is never seen (AR-007).

## Material Premise Validation

### MP-003 — A local model server is not running when an application asks for its model, and is started afterwards

- Related approved requirement: REQ-005, REQ-007, UC-004, UC-005, DEC-003
- Relevant use case(s): UC-004, UC-005
- Initiating basis kind: User
- Independent trigger: a person uses a model of Ollama or LM Studio for an application, opens it before that program runs, reads the notice, starts the program and presses "Check again"
- Support evidence: Ollama and LM Studio are AutoByteus's own on-demand providers; the design has them in its table of ends and in its walk
- Forward path: page or start → validator → answers `ask` → reader → current-model policy → `ModelAvailabilityService.ensureModelAvailable` → `ModelCatalogService.ensureProviderModelCatalog` → `DynamicModelSourceLifecycle.ensure(spec, false)`, which returns the earlier attempt's result, or the request still open
- Consequence: run with the server's own services, no request is sent any more (`evidence/architecture-review/results.txt`, round 2)
- Reachability: Reachable
- Response: AR-007

MP-001 (a silent Claude) and MP-002 (two runtimes with a problem) of round 1 are answered by the design; see the revision record.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

**Fail** (Design Impact). All six findings of round 1 are resolved. One new finding is `Medium`: for a model of a local model server the design promises, and demands a test for, something the code it leaves alone does not do. One is `Low`.

## Findings

### AR-007 — A local model server is never asked again after a failed or lost ask

- Type: Design Impact; severity Medium; category 11
- Protects: REQ-005 ("renewed … when it says something is wrong"), REQ-007 ("Check again" asks anew), UC-004, UC-005, DEC-003 ("so a fixed problem never blocks a start"); Within Approved Scope; changes approved behavior: No
- Problem: the design says of a failed answer "the next opening and every start ask again", and in the walk of UC-004 for a local model server: "the next start asks anew, and works when the runtime answers again". The answers do ask the reader again, but the question stops one step further down. `DynamicModelSourceLifecycle.ensure` (`llm-management/services/dynamic-model-source-lifecycle.ts:62-65`) keeps its own state for each provider: while a request is open every caller joins it, and after one failed attempt it returns that result without a request, until somebody loads the provider by force. A custom endpoint is loaded the same way. So:
  - Ollama not running at the first opening, then started: Check again, a new opening and every start still say that the model is not offered. This is the ordinary case.
  - Ollama silent: after the reader's 120 s the next start joins the same lost request, waits another 120 s, and is refused also when Ollama answers again.
- The design leaves the model catalogs alone and asks for a test ("The same for a local model server that accepts and does not answer": the next start "asks anew and goes on once it answers"). Both together cannot be built; implementation would have to decide.
- Today's code has the same weakness, and round 1 did not see it. It belongs here because the ticket promises that a fixed problem is seen, and this runtime is one of its kinds.
- Evidence: MP-003; `evidence/architecture-review/local-model-server-recovery.mjs`
- Required update: a question about an on-demand AutoByteus model that is not registered loads its provider by force, so that a failed or lost attempt does not answer for it. The mechanism exists: `ModelCatalogService.reloadProviderModelCatalog`, which `available-agent-runtimes-service.ts:426-428` uses with a deadline to read the models as they are now. In the probe it helped in both cases, also while the lost request was still open. Say which owner turns the model's identifier into its provider: `ModelAvailabilityService` does it today, privately, and the reader should not repeat it. The other callers of `ensureModelAvailable` (media tools, the building of a model for a run) keep their behavior. A registered model asks nothing, as today. Add the walk row and the test "not running, then started, Check again".
- Proportionate because: it is the choice between two existing calls at one place, and the agent's own start then finds the model registered.
- If you judge that this runtime should stay as it is today, that is an exception to REQ-005 and REQ-007 and belongs in the requirements; the walk row and the test then have to go.
- Recipient: Solution Designer

### AR-008 — One type edge is missing in the Dependency Rules

- Type: Design Impact; severity Low; category 6
- Protects: REQ-005, UC-004; Within Approved Scope; changes approved behavior: No
- Problem: the code example of the wrapped factories names `AgentRunBackendFactory`. That is a new type import from `application-platform/execution` to `agent-execution/backends`. The table lists only what is forbidden for the profile builder. The checker accepts the edge (exit 0, no new pair).
- Required update: one row, or take the type from `AgentRunBackendFactories` in `agent-run-execution-profile.ts`, which the builder imports already.
- Recipient: Solution Designer

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 10 | none |
| 2 | `Data Contract And Persisted Data` | 10 | none |
| 3 | `Data-Flow Spines` | 10 | none (AR-002 resolved) |
| 4 | `Boundary Encapsulation` | 10 | none |
| 5 | `Ownership Overlap And Reuse` | 10 | none (AR-003 resolved) |
| 6 | `Dependency Graph` | 9.5 | AR-008 |
| 7 | `Interface Boundaries` | 10 | none |
| 8 | `Shared Structures` | 10 | none |
| 9 | `Owner-To-File Mapping` | 10 | none |
| 10 | `Removal And Legacy` | 10 | none |
| 11 | `Design Walk` | 8 | AR-007 |

Overall: 9.8.

## Classification

Design Impact. No requirement needs a change.

## Recommended Recipient

Solution Designer.

## Answers To The Four Points Of The Handoff

1. AR-004 in the execution profile: sound, and better than the place round 1 suggested ("The place of the mark").
2. "Who begins a question" and the table of ends: sound. The ends hold; what follows after the end does not for a local model server (AR-007).
3. "What the person sees": complete. A fixed problem stays visible until the slowest runtime has ended; the design says so, and nobody waits for it to enter or to start an agent.
4. `savedSetupAllowsEntry`: sound, no loop. Unsaved changes rightly do not change a text about what is saved.

## Residual Risks

- Check again joins a question that was already running, so an answer from before the fix can come back once. The next press asks anew. Accepted.
- `application-orchestration-host-service.ts` already has 527 lines, over the 500-line limit. The design says that it must not grow.
- A start that fails for a reason of its own after the runtime was reached, or that was cancelled, marks the answer too. It costs one more ask, as the design says.
- `createApplicationRuntimeAnswers` is best called before the tool assembly begins in `build-application-platform-runtime.ts`; an error there would otherwise leave the assembly open. For implementation.
- DEC-005 (a sign-out in a terminal is noticed by the agent's own error for up to 5 minutes) is an approved decision.

## Latest Authoritative Result

- Review Decision: Fail
- Material-Premise Gate: Pass
- Score: 9.8/10; Dependency Graph 9.5 (AR-008), Design Walk 8 (AR-007)
- Notes: only AR-007 blocks; the rest of the design is ready
