# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (SR-006)
- Upstream Investigation Notes: `investigation-notes.md`
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md` (SR-006, commit 465d5ff6ed)
- Supplemental Task Artifacts Reviewed: `probes/open-timing.mts`, `slow-codex.mjs`, `start-without-check.mts`, `codex-exits-at-once.mjs`; `evidence/baseline-server.json`, `evidence/start-without-check.json`, `evidence/model-not-offered.json`; Case 92 in `docs/design-cases.md`
- Relevant Solution Revision IDs: SR-005 (replaces SR-002 to SR-004), SR-006
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: ARCH-REV-004
- Current Review Round: 4
- Trigger: SR-006, the revision after round 3; the changed parts were reviewed, the rest is carried from ARCH-REV-003
- Prior Review Round Reviewed: 3 (ARCH-REV-003, Fail)
- Latest Authoritative Round: 4
- Current-State Evidence Basis: the code at the base commit, opened at the cited lines; an own run of the built server; a prototype of the Codex client part; an own run of the import check (`evidence/architecture-review/results.txt`, rounds 3 and 4)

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
- Statements about existing code, opened at their lines: they hold. The statement of round 3 that was false is corrected in the design, the walk and finding 12

| UC ID | UC Status | Design Alignment With Approved Intent | Trigger / Contract And Current-State Evidence | Has Its Spines; Outcome / Path Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | Pass | Pass | Pass | Confirmed | none |
| UC-002 | Changed | Pass | Pass | Pass | Confirmed | none |
| UC-003 | Changed | Pass | Pass | Pass | Confirmed | none |
| UC-004 | Changed | Pass | Pass | Pass | Confirmed | none; AR-011 is wording |
| UC-005 | Changed | Pass | Pass | Pass | Confirmed | none |
| UC-006 | Changed | Pass | Pass | Pass | Confirmed | none |
| UC-007 | Changed | Pass | Pass | Pass | Confirmed | none |
| UC-008 | Passing through | Pass | Pass | Pass | Confirmed | none |
| UC-009 | Passing through | Pass | Pass | Pass | Confirmed | none |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose Clear? | Linked? | Complete? | Consistent? | Status Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `probes/*`, `evidence/*.json` | Pass | Pass | Pass | Pass | Pass | none |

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
| Refusal of a model that is not offered | Pass | Pass | N/A | Pass | used where it is today; a single agent's first start leaves it to the runtime (DEC-003) |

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

Pass. UC-001 to UC-009 carry through. For UC-004 with a model that is no longer offered I walked each runtime at a single agent's first start:

| Runtime | What happens | How I checked it |
| --- | --- | --- |
| Codex, Claude | the first message fails and names the model; the provider was asked for exactly the saved model | the designer's run with the real programs, `evidence/model-not-offered.json`, and its probe read |
| Antigravity | the start is refused; a program that took another model is refused too | `agy-agent-run-backend-factory.ts:196, 234-242`: both the list and the model the program reports are compared |
| Grok | the start fails with Grok's message | `acp-agent-session.ts:158` passes the refusal on; the live test in `grok-build-real-versions.e2e.test.ts` expects it |
| DeepSeek Harness | the start fails: "unknown model option: …" with the model's name | own run of the published program, `evidence/architecture-review/dsh-unknown-model.mjs` |
| AutoByteus | refused before the start | `application-current-model-selection-policy.ts:33-57` |

A team's member is refused by the run's own check, for Codex and Claude measured.

## Material Premise Validation

None. The case is named by UC-004 and AC-007.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

**Pass.** AR-009 and AR-010 are resolved. One new `Low` finding is wording and does not hold up implementation.

## Findings

### AR-011 — REQ-004 promises more than AC-007 for a model that is no longer offered

- Type: Design Impact; severity Low; category 1
- Protects: REQ-004, AC-007, UC-004; Within Approved Scope; changes approved behavior: No
- Problem: REQ-004 says that the application gets "the sentence that says what is wrong and where to fix it". For a single agent whose model is gone, the runtime's words name the model but no place to fix it, and AC-007 now asks for the name only. AC-007 and DEC-003 are the newer and more exact words, so nothing else is to be built.
- Required update: in REQ-004, add that for a model that is no longer offered AC-007 says what the application gets. Implementation follows AC-007 and adds no text of its own.
- Recipient: Solution Designer, when the requirements are touched next

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 9.5 | AR-011 |
| 2 | `Data Contract And Persisted Data` | 10 | none |
| 3 | `Data-Flow Spines` | 10 | none |
| 4 | `Boundary Encapsulation` | 10 | none |
| 5 | `Ownership Overlap And Reuse` | 10 | none |
| 6 | `Dependency Graph` | 10 | none |
| 7 | `Interface Boundaries` | 10 | none |
| 8 | `Shared Structures` | 10 | none |
| 9 | `Owner-To-File Mapping` | 10 | none |
| 10 | `Removal And Legacy` | 10 | none |
| 11 | `Design Walk` | 10 | none (AR-009, AR-010 resolved) |

Overall: 10.0 (9.95). Categories 2 to 10 are carried from ARCH-REV-003.

## Classification

N/A (Pass).

## Recommended Recipient

Implementation Engineer.

## Answers To The Three Points Of The Handoff

1. Finding 21 is enough, together with my run of DeepSeek Harness, the one runtime that rested on a comment only. No runtime takes another model.
2. AC-007, DEC-003 and the walk row agree with each other and with the code. The requirements decide the case, within the user's direction and with the user told; that is the right place for it. REQ-004 needs one more half sentence (AR-011).
3. The order of the remembered error is written and is the one that held at every timing in the prototype.

## Residual Risks

- Codex's text reaches the chat as the provider sends it, `{"detail":"The '…' model is not supported …"}`. It names the model; that is what every Codex run shows today.
- The words of a real provider for a missing Codex model come from public reports; the run used a provider on this computer.
- The refusal for a team's member ends with "Stop it, then choose a runtime and model for … in Settings", while an application's choice is made in its own setup. The text exists today; a suggestion, not a finding.
- `codex-app-server-client.test.ts` imports `describeCodexAppServerSpawnFailure` from the client's file; the import moves with the function.
- `TEST-CATALOG.md:59,75` and some comments speak of the application's launch readiness. They stay true for the standalone host; look at them when the documents are changed.
- Exit code 127 for another reason is an accepted risk of the design.

## Latest Authoritative Result

- Review Decision: Pass
- Material-Premise Gate: Pass
- Score: 10.0/10 (9.95); Use Cases And Behavior Basis 9.5 (AR-011)
- Notes: ready for implementation
