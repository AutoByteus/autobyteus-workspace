# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (SR-005)
- Upstream Investigation Notes: `investigation-notes.md`
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md` (SR-005, commit 38a0e3503b)
- Supplemental Task Artifacts Reviewed: `probes/open-timing.mts`, `slow-codex.mjs`, `start-without-check.mts`, `codex-exits-at-once.mjs`; `evidence/baseline-server.json`, `evidence/start-without-check.json`; Case 92 in `docs/design-cases.md`
- Relevant Solution Revision IDs: SR-005 (replaces SR-002 to SR-004)
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: ARCH-REV-003
- Current Review Round: 3
- Trigger: SR-005, a new and smaller design after the user's decision of 2026-12-29
- Prior Review Round Reviewed: 2 (ARCH-REV-002, Fail)
- Latest Authoritative Round: 3
- Current-State Evidence Basis: the code at the base commit, opened at the cited lines; an own run of the built server; a prototype of the Codex client part; an own run of the import check (`evidence/architecture-review/results.txt`, round 3)

Paths: `LC/` = `autobyteus-server-ts/src/application-platform/launch-configuration/`; other server paths are under `autobyteus-server-ts/src/`, web paths under `autobyteus-web/`.

## Routing Classification Review

- Task size: Medium
- Architectural risk: High
- Classification rationale reviewed: yes; the promise of `requireRunnable` to every application changes, and an optional field leaves a shared contract
- Independent Architecture Review required by the classification: Yes
- Classification evidence or correction required: none

## Use Cases And Behavior Basis

- Overall Basis Status: Confirmed
- Approved requirements / intended behavior understood: opening and `requireRunnable` read the disk only; the start or the first message says what is wrong with a runtime; Codex that is not installed says so in plain words and never ends the server; the standalone host's start still checks
- Relevant existing behavior and evidence confirmed: yes
- Scope guardrail confirmed: yes
- Approved change, preserved behavior, and outside scope understood: yes
- Every prospective blocking `Design Impact` finding is traceable: Yes
- Remaining material ambiguity: none
- Use cases missing from the design: none
- Statements about existing code, opened at their lines: they hold, except one. "both start paths check that the saved model is still offered" is false for the first start of a single agent (AR-009). One path is written short: `agent-runtime-installs/runtime-shim.ts` is under `runtime-management/`

| UC ID | UC Status | Design Alignment With Approved Intent | Trigger / Contract And Current-State Evidence | Has Its Spines; Outcome / Path Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | Pass | Pass | Pass | Confirmed | none |
| UC-002 | Changed | Pass | Pass | Pass | Confirmed | none |
| UC-003 | Changed | Pass | Pass | Pass | Confirmed | none |
| UC-004 | Changed | Pass | Pass | Fail | Needs Correction | AR-009 |
| UC-005 | Changed | Pass | Pass | Pass | Confirmed | none |
| UC-006 | Changed | Pass | Pass | Pass | Confirmed | none |
| UC-007 | Changed | Pass | Pass | Pass | Confirmed | none |
| UC-008 | Passing through | Pass | Pass | Pass | Confirmed | none |
| UC-009 | Passing through | Pass | Pass | Pass | Confirmed | none |

The row to correct is a design correction; the use case itself is right.

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose Clear? | Linked? | Complete? | Consistent? | Status Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `probes/*`, `evidence/*.json` | Pass | Pass | Pass | Pass | Pass | none; no case has a model that is no longer offered (AR-009) |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | behavior change with removal | none |
| Root cause explicit and evidence-backed | Pass | a check in a view that needs only the disk | none |
| Refactor decision explicit | Pass | the removal is the repair | none |
| Decision supported by the design | Pass | nothing is kept, nothing new runs | none |

## Data Contract Verdict

| Record / Message | Fields: Meaning, Writer, Reader? | Identity And Lifecycle? | Flows Walked, Examples? | Checked Against Reality? | Layers Follow It? | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `ApplicationLaunchConfigurationView`, `readiness` | Pass | N/A | Pass | Pass | Pass | Pass |
| `ApplicationLaunchIssue` without `cause` | Pass | N/A | Pass | Pass | Pass | Pass |

`readiness` gets one meaning: the package and the saved choices are valid. The status name `HOST_REQUIREMENT_MISSING` now says less than its words. The design defines it and keeps it, so stored or published readers do not change; that reason holds. An invalid package leaves every `effectiveConfiguration` empty, so the standalone check is not asked then, as today.

## Persisted-Data Transition Verdict

| Stored Subject | Decision | Evidence Sufficient? | Proportionate? | Migration Safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| saved overrides | Not Affected | Pass | Pass | N/A | Pass | |

## Spine Inventory Verdict

| Spine ID | Scope | Readable? | Narrative? | Facade Vs Owner? | Naming? | One Owner Per Node, In Call Order? | Off-Spine Stays Off? | Attached? | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-002 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-003 | Return-Event | Pass | Pass | N/A | Pass | Pass | Pass | Pass | Pass |
| DS-004 | Primary | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Point Clear? | Internals Internal? | Bypass Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Configuration service | Pass | Pass | Pass | Pass | |
| Codex client | Pass | Pass | Pass | Pass | the new file is used by the client only |

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked? | Decision Sound? | New Piece Justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Error of a failed start or turn | Pass | Pass | N/A | Pass | sign-in and send again is covered by the account-change machinery, also for application runs |
| Guard for the closed stdin | Pass | Pass | N/A | Pass | as `runtime-management/acp/acp-agent-process.ts:35` |
| Refusal of a model that is not offered | Pass | Pass | N/A | Pass | the right mechanism; where it is called is AR-009 |

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds? | Problem |
| --- | --- | --- | --- | --- |
| "can this runtime run it now" | the start; the standalone host's start, on purpose | one in AutoByteus | Pass | none |
| how the Codex process ended | Codex client | one | Pass | none |

## Dependency Graph Verdict

Module graph: `pnpm check:module-cycles`, type-only imports included, on 38a0e3503b with own stubs of the planned edges. Exit 0, no new reciprocal folder pair.

The planned graph is explicit: Pass.

| Common Dependency Break | Adds Or Extends? | Evidence | Cause | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules | No | the checker; `LC/` does not import `application-platform/runtime` | — | Pass |
| An edge pointing back against a spine | No | — | — | Pass |
| A lower module depending on a higher one | No | `@autobyteus/agent-presentation-contracts` imports only its schema library | — | Pass |
| A boundary bypass | No | — | — | Pass |
| A hidden dependency | No | the validator is a required constructor argument | — | Pass |
| An unused or missing edge | No | — | — | Pass |

Claims about imports: Pass.

## Interface Boundary Verdict

| Interface | Subject? | Singular? | Identity? | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| all rows of the design's Interface Boundary Mapping | Pass | Pass | Pass | Low | Pass |

Empty indirection check: Pass; none is added.

## Subsystem / Capability-Area Allocation Verdict

| Area | Clear? | Decision Sound? | Right Spine Owners? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| application platform; Codex client; web applications area | Pass | Pass | Pass | Pass | |

## Reusable Owned Structures Verdict

| Structure | Extraction Evaluated? | File Sound? | Ownership Clear? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| text of an ended or unstartable Codex process | Pass | Pass | Pass | Pass | |

## Shared Structure Tightness Verdict

| Structure | One Meaning? | Redundancy Removed? | Overlap Controlled? | Core / Variant? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `ApplicationLaunchIssue`, `readiness` | Pass | Pass | Pass | N/A | Pass | |

Derived consumers listed with a decision: Pass. Domain words: Pass.

## File Responsibility Mapping Verdict

| File | Singular? | Right Owner? | Re-Tightened? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| all rows of the file mapping | Pass | Pass | Pass | Pass | |

## Subsystem / Folder / File Placement Verdict

| Path | Clear? | Folder Matches? | Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `runtime-management/codex/client/codex-app-server-process-failure.ts` | Pass | Pass | Low | Pass | |

## Removal / Decommission Completeness Verdict

| Item | Named? | Replacement? | Scope? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| the runtime question in the view, `cause`, `missing`, `evaluateApplicationReadiness` | Pass | Pass | Pass | Pass | searched in the whole repository: only the readers the design lists |
| the web's sign-in fix, notice kinds, "Check again", `adoptCheckedLaunchView` | Pass | Pass | Pass | Pass | `checkOnRebind` and the three `check…` texts have other users and stay |

## Legacy / Backward-Compatibility Verdict

| Area | Compatibility Path? | Clean Cut? | Verdict | Notes |
| --- | --- | --- | --- | --- |
| view contract | No | Pass | Pass | |

## Change / Refactor Safety Verdict

| Area | Realistic? | Seams Explicit? | Cleanup Explicit? | Verdict |
| --- | --- | --- | --- | --- |
| the five steps | Pass | Pass | Pass | Pass: the Codex texts are there before the check goes |

## Example Adequacy Verdict

| Topic | Needed? | Clear? | Avoided Shape? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| readiness from the slots' issues | Yes | Pass | Pass | Pass | |

## Design Walk Verdict

Fail, for one refusal. UC-001 to UC-003 and UC-005 to UC-009 carry through. UC-004 carries through for a runtime that is signed out, not installed, without its key or silent. For a model that is no longer offered it carries through for a team's member, not for a single agent (AR-009).

## Material Premise Validation

None. AR-009 rests on UC-004 and AC-007, which name the case themselves.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

**Fail** (Design Impact). The new design is sound: it removes the cause, its meaning of `readiness` holds, nothing else reads what is removed, and the Codex part works in a prototype. One approved refusal is lost for a single agent.

## Findings

### AR-009 — A single agent starts on a model that is no longer offered

- Type: Design Impact; severity High (an approved acceptance criterion is not met on a supported path, and a refusal of today goes away); category 11
- Protects: AC-007, REQ-003, UC-004; Within Approved Scope; changes approved behavior: No
- Problem: the design calls AC-007 done "without a change", because "both start paths check that the saved model is still offered". The refusal is called at three kinds of start only:
  - every start of a team's member, the first included (`agent-collaboration/execution/backends/configured-agent-execution-handle.ts:433`);
  - a single agent that was started before (`agent-execution/services/standalone-agent-run-lifecycle-service.ts:271`, in `activateStarted`);
  - not the first start of a single agent: `activateOnce` goes to `activatePrepared` (`:258`, `:280`), which has no such check. An application's `startAgent` takes this way. `requireCurrentSelection` before it checks AutoByteus models only.

  So today only the check that this design removes refuses it.
- Evidence: `evidence/architecture-review/start-model-not-offered.mts`, the built server with a scripted Codex that does not offer the saved model:

  | Build | Single agent | Team |
  | --- | --- | --- |
  | as it is | refused, "… is not offered by Codex App Server now …" | refused, the same |
  | check taken out, as the design plans | **starts; the first turn is sent with the missing model** | refused, "probe can't start: its saved model … is not offered by Codex App Server now. …" |

  With a real Codex the turn would probably fail with the provider's text; I did not test that. AC-007 asks for a refused start with the run's own words. The agent did not change to another model, so that half of AC-007 holds here.
- Required update: say which owner refuses this at a single agent's first start, and correct the evidence row, the walk row and "Deliberately left alone: … the start services". Two places fit:
  1. `StandaloneAgentRunLifecycleService`, before `activatePrepared` on the first start. It owns this rule for single agents already, and a team's member has it at every start. Consequence to state: it holds for every single agent, not only for applications, and each first start then reads the runtime's list (at most 8 s; a list that cannot be read lets the start go on).
  2. `ApplicationRunBindingLaunchService.startAgent`, beside `requireCurrentSelection`. It changes applications only, but gives the rule a second caller for single agents.

  I prefer the first. A run without a conversation goes from `activateStarted` to `activatePrepared` too, so the check should stand where it is not asked twice.
- Name both subjects in the test of AC-007: a single agent and a team's member. The actual words are "is not offered by … now", not "isn't offered".
- If you judge that a single agent's turn may report this instead, that changes AC-007 and belongs in the requirements first, with evidence of what each runtime says.
- Proportionate because: the rule, its text and its collaborators exist in that service; it is one more call.
- Recipient: Solution Designer

### AR-010 — The order of the remembered error is not written

- Type: Design Impact; severity Low; category 11
- Protects: REQ-005, AC-006, UC-004; Within Approved Scope; changes approved behavior: No
- Problem: the remembered error is thrown "instead of 'Codex app server client is not started.' when there is one". That sentence is thrown today only when the process object is gone. After `error` and before `close` the object is still there. A build that looks at the remembered error only in that branch lets a request made in this moment wait for its time limit (120 s). In the prototype this happened for a missing program at two of 18 timings. Checked first, every timing gave the right sentence. The client manager does not reach this moment today, because it asks in the same step as it starts; so this is wording, not a broken path.
- Required update: "`ensureStarted` and `writeFrame` look at the remembered error first, before they look at the process."
- Recipient: Solution Designer

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 10 | none |
| 2 | `Data Contract And Persisted Data` | 10 | none |
| 3 | `Data-Flow Spines` | 10 | none |
| 4 | `Boundary Encapsulation` | 10 | none |
| 5 | `Ownership Overlap And Reuse` | 10 | none |
| 6 | `Dependency Graph` | 10 | none (AR-008 obsolete) |
| 7 | `Interface Boundaries` | 10 | none |
| 8 | `Shared Structures` | 10 | none |
| 9 | `Owner-To-File Mapping` | 10 | none |
| 10 | `Removal And Legacy` | 10 | none |
| 11 | `Design Walk` | 7 | AR-009, AR-010 (AR-007 obsolete) |

Overall: 9.7. The whole design is new, so every category was scored anew.

## Classification

Design Impact. No requirement needs a change, unless you choose to let the turn report it (AR-009).

## Recommended Recipient

Solution Designer.

## Answers To The Three Points Of The Handoff

1. The Codex client: sound. In the prototype, exit code 127 always gave the "isn't installed" sentence, exit code 1 always "closed unexpectedly (…)", a missing folder kept today's text, and nothing ended the process. Only the order of the remembered error has to be written (AR-010).
2. The meaning of `readiness`: sound, one meaning, and each reader needs only that.
3. Readers of what is removed: none beyond the design's list.

## Residual Risks

- The refusal for a team's member ends with "Stop it, then choose a runtime and model for … in Settings", while an application's choice is made in its own setup. The text exists today; a suggestion, not a finding.
- `codex-app-server-client.test.ts` imports `describeCodexAppServerSpawnFailure` from the client's file; the import moves with the function.
- `TEST-CATALOG.md:59,75` and some comments speak of the application's launch readiness. They stay true for the standalone host; look at them when the documents are changed.
- Exit code 127 for another reason is an accepted risk of the design.

## Latest Authoritative Result

- Review Decision: Fail
- Material-Premise Gate: Pass
- Score: 9.7/10; Design Walk 7 (AR-009, AR-010)
- Notes: only AR-009 blocks; the rest of the design is ready
