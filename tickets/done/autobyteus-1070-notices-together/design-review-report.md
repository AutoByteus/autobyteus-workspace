# Design Review Report

Paths: `S/` = `autobyteus-server-ts/src/`, `C/` = `autobyteus-ts/src/agent/`, `T/` = this ticket folder. "Prototype" = my own build of SR-001 in a copy outside the repository, in round 1, also run with the replay rule SR-002 now specifies.

## Review Round Meta

- Upstream Requirements Doc: `T/requirements-doc.md` (SR-002, Approved)
- Upstream Investigation Notes: `T/investigation-notes.md`
- Upstream Solution Revision Record: `T/solution-revision-record.md`
- Reviewed Design Spec: `T/design-spec.md` at commit `6fcba3cc35`
- Supplemental Task Artifacts Reviewed: `T/probes/` (2), `T/evidence/reproduction-before.txt`, `T/evidence/prototype-after.txt`
- Relevant Solution Revision IDs: `SR-001`, `SR-002`
- Architecture Review Revision Record: `T/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-002`
- Current Review Round: `2`
- Trigger: `Architecture Design Complete`, SR-002, answering AR-001 and AR-002
- Prior Review Round Reviewed: `1` (ARCH-REV-001, Fail)
- Latest Authoritative Round: `2`
- Current-State Evidence Basis: the code at `6fcba3cc35` (source equal to base `c73c82f468`; SR-002 changed documents and one probe only), opened at the cited lines; the prototype (production typecheck 0 errors); probes and results in `T/evidence/arch-rev-001/`

## Routing Classification Review

- Task size: `Medium`. Architectural risk: `High`
- Classification rationale reviewed: it changes the message contract between two packages and the path of every input of every runtime. This holds.
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none. User approval of the design: `Not required`.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: an input carries every waiting notice, also when it is itself a notice; each notice keeps its identity; the conversation shows the same rows and order live and reopened.
- Relevant existing behavior and evidence confirmed: the composite gives one notice; `canCarryPreface` refuses a tagged input; exactly five writers use `originalContent: null`.
- Scope guardrail confirmed: in scope UC-001 to UC-006; preserved UC-007 to UC-009.
- Approved change, preserved behavior, and outside scope understood: yes
- Every prospective blocking `Design Impact` finding is traceable to an approved requirement, acceptance criterion, or use-case ID: `Yes`
- Remaining material ambiguity: none. SR-002 clarifies UC-006 and AC-007; REQ-004 already asked for this order, so intended behavior is unchanged
- Use cases missing from the design: none. The scenario wrongly rejected in SR-001 is now part of UC-006 and AC-007.
- Statements about existing code the design relies on: confirmed. For SR-002 I checked the writers of user records: all 38 versions of `runtime-memory-event-accumulator.ts` in git wrote `AgentRun.postUserMessage`, or the row's event name since autobyteus-688 (`f35b649a9a`); native has one writer, with `LLMUserMessageReadyEvent`. I did not repeat the scan of 12,177 stored files.

| UC ID | UC Status | Design Alignment With Approved Intent | Approved Trigger / Contract And Current-State Evidence | Has Its Spines; Target Outcome / Path / Spine Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | Pass | Pass | Pass | Confirmed | None |
| UC-002 | Changed | Pass | Pass | Pass | Confirmed | None |
| UC-003 | Changed | Pass | Pass | Pass | Confirmed | None |
| UC-004 | Changed | Pass | Pass | Pass | Confirmed | None |
| UC-005 | Changed | Pass | Pass | Pass | Confirmed | None |
| UC-006 | Changed | Pass | Pass | Pass | Confirmed | None |
| UC-007 | Passing through | Pass | Pass | Pass | Confirmed | None |
| UC-008 | Passing through | Pass | Pass | Pass | Confirmed | None |
| UC-009 | Passing through | Pass | Pass | Pass | Confirmed | None |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope Are Clear? | Linked To Relevant Core Artifacts? | Internally Complete? | Consistent With Related Core Artifacts? | Status And Approval Applicability Are Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `probes/all-notices…` | Pass | Pass | Pass | Pass | Pass | None |
| `probes/native-several-notices…` | Pass | Pass | Pass | Pass | Pass | None; it now uses a fixed clock. Nobody has run it in this form yet |
| `evidence/` (2 files) | Pass | Pass | Pass | Pass | Pass | None |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment is present for the current task posture | Pass | Bug fix, design issue found | None |
| Root-cause classification is explicit and evidence-backed | Pass | Missing invariant; the tag's `null` case | None |
| Refactor needed now / no refactor needed / deferred decision is explicit | Pass | D-3, all five writers | None |
| Refactor decision is supported by the concrete design sections or residual-risk rationale | Pass | One form for "the input is a notice" | None |

## Data Contract Verdict

| Record / Message | Each Field Has A Meaning, A Writer And A Reader? | Identities, Relationships And Lifecycle Are Explicit? | Each In-Scope Flow Walked Through It, With An Example Per Case? | Checked Against Existing Data And Real Dependencies It Relies On? | The Layers Above Follow It Without Mappings, Recomputed Facts Or Second Copies? | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `platform_input_preface` with `notices[]` | Pass | Pass | Pass | Pass | Pass | Pass |
| `present_as_notice` + `message_id` | Pass | Pass | Pass | Pass | Pass | Pass |
| Stored order of raw traces, told by `source_event` ("Which Stored Order") | Pass | Pass | Pass | Pass | Pass | Pass |

The tag is sound: one writer, `original_content` always a string, and one function joins and strips.

## Persisted-Data Transition Verdict (When Applicable)

| Area / Stored Subject | Approved Decision | Representative Reader / Semantic / Invariant Evidence Is Sufficient? | Direct Use, Rebuild, Or Migration Choice Is Proportionate? | Migration Safety Is Complete If Required? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Native raw traces | Directly Usable — No Migration | Pass | Pass | N/A | Pass | Old records are read by the rule made for them, all others stay in place. The 11 tests of old shapes pass with it |

## Spine Inventory Verdict

| Spine ID | Scope | Spine Is Readable? | Narrative Is Clear? | Facade Vs Governing Owner Is Clear? | Main Domain Subject Naming Is Clear? | One Owner Per Node, In Call Order? | Off-Spine Concerns Stay Off Main Line? | Secondary Spine Attached At A Named Node? | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-002 | Return | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-003 | Return | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Authoritative Public Entry Point Is Clear? | Internal Owned Mechanisms Stay Internal? | Caller Bypass Risk Is Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `AgentRunInputPreface` (port) and the composite | Pass | Pass | Pass | Pass | Sources are reached only through the composite, in all three compositions |
| Core tag module | Pass | Pass | Pass | Pass | Writers and readers use its functions |

## Existing Capability / Subsystem Reuse Verdict

| Need / Concern | Existing Capability Area Was Checked? | Reuse / Extension Decision Is Sound? | New Support Piece Is Justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| An input that is a notice and carries others | Pass | Pass | N/A | Pass | `present_as_notice` already does it for an account change |

## Ownership Overlap Verdict

| Item | Owners (`path:line`) | Design's Verdict | Holds Against The Code? | Problem It Causes, If Any |
| --- | --- | --- | --- | --- |
| "This input is a notice" | tag with `null`; `present_as_notice` | One owner | Pass | None; all five senders are in `RECORDED_SYSTEM_NOTICE_SENDER_IDS` |
| No member input row for a notice | `configured-agent-execution-handle.ts:152,168`; presentation adapter :61; Org container :178 | One owner per stream | Pass | None; the adapter is the only reader of `member_input` |
| The joined text; the shown hand-over text | server; core | One owner (core) | Pass | None |
| How many notices go | composite; `canCarryPreface`; the source's turn-start rule | Separate owners | Pass | None |

Every source gives nothing while its own notice is in flight, so a source's own notice as input is not repeated.

## Dependency Graph Verdict

Module graph of the current code: `scripts/module-cycles/check.mjs` (TypeScript and Vue parsers), prototype as one commit over `58402826c1`. Existing reciprocal pairs: 61, 105 and 122 in the server and 2, 41 and 46 in `autobyteus-ts` at depths 1, 2 and 3. New pairs: 0. No edge of the design closes or extends a cycle.

The planned graph is explicit: `Pass`

| Common Dependency Break (Principle 11) | The Change Adds Or Extends It? | Evidence (Edge, `path:line`) | Ownership Cause And The Move That Removes It | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules, directly or through a third | No | Checker, 0 new pairs | N/A | Pass |
| An edge pointing back against a spine whose need none of Principle 11's cases resolves | No | The three services already import the port's module; now the source type beside it | N/A | Pass |
| A shared, core, or lower-level module depending on a feature or higher-level module | No | Core imports nothing of the server | N/A | Pass |
| A boundary bypass | No | See Boundary Encapsulation | N/A | Pass |
| A hidden dependency | No | Composition roots pass the composite | N/A | Pass |
| An unused edge, or a missing edge | No | The handle's import of the tag goes | N/A | Pass |

Each claim in the design about imports: `Pass`

## Interface Boundary Verdict

| Interface / API / Query / Command / Method | Subject Is Clear? | Responsibility Is Singular? | Identity Shape Is Explicit? | Generic Boundary Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `AgentRunInputPreface.takePrefaces` | Pass | Pass | Pass | Low | Pass |
| `prefaceDelivered` / `prefaceReturned` | Pass | Pass | Pass | Low | Pass |
| `AgentRunPlatformNoticeSource.takePreface` | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `N/A`, nothing is added. Two types are right here: the port gives many, a source at most one.

## Subsystem / Capability-Area Allocation Verdict

| Subsystem / Capability Area | Ownership Allocation Is Clear? | Reuse / Extend / Create-New Decision Is Sound? | Supports The Right Spine Owners? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Agent execution, core message and ingest | Pass | Pass | Pass | Pass | Existing owners stay |

## Reusable Owned Structures Verdict

| Repeated Structure / Logic | Extraction Need Was Evaluated? | Shared File Choice Is Sound? | Ownership Of Shared Structure Is Clear? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Joining and stripping the text | Pass | Pass | Pass | Pass | Core |

## Shared Structure Tightness Verdict

| Shared Structure / Type / Schema | One Clear Meaning Per Field? | Redundant Attributes Removed? | Overlapping Representation Risk Is Controlled? | Shared Core Vs Specialized Variant / Composition Decision Is Sound? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `PlatformNotice`, `PlatformInputPreface` | Pass | Pass | Pass | Pass | Pass | No nullable field left |

Derived consumers of a changed structure listed with a decision for each (Principle 14): `Pass`. The replay rule is listed as changed.

Each domain word keeps one meaning (Principle 9): `Pass`

## File Responsibility Mapping Verdict

| File | Responsibility Is Singular And Clear? | Responsibility Matches The Intended Owner/Boundary? | Responsibilities Were Re-Tightened After Shared-Structure Extraction? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| The 18 mapped production files | Pass | Pass | Pass | Pass | `agent-run.ts` stays at 498 non-blank lines in the prototype |
| The compositions | Pass | Pass | N/A | Pass | Three are listed as comment-only; the application profile builder states no such rule and stays |

## Subsystem / Folder / File Placement Verdict

| Path / Item | Target Placement Is Clear? | Folder Matches Owning Boundary? | Mixed-Layer Or Over-Split Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| All items | Pass | Pass | Low | Pass | No new file |

## Removal / Decommission Completeness Verdict

| Item / Area | Redundant / Obsolete Piece To Remove Is Named? | Replacement Owner / Structure Is Clear? | Removal / Decommission Scope Is Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Notice-only form and its branches, the handle's filter, singular names | Pass | Pass | Pass | Pass | No other reader of the old shape in production source |

## Legacy / Backward-Compatibility Verdict

| Area | Compatibility Wrapper / Dual-Path / Legacy Retention Exists? | Clean-Cut Removal Is Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- |
| The tag | No | Pass | Pass | Never stored; both packages ship together |
| Replay of old records | No | Pass | Pass | A reader of stored data, decided in autobyteus-628 |

## Change / Refactor Safety Verdict

| Area | Sequence Is Realistic? | Temporary Seams Are Explicit? | Cleanup / Removal Is Explicit? | Verdict |
| --- | --- | --- | --- | --- |
| Core with the replay rule in the same step, then server, writers, tests | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic / Area | Example Was Needed? | Example Is Present And Clear? | Bad / Avoided Shape Is Explained When Helpful? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| The tag on a woken run; asking the sources | Yes | Pass | Pass | Pass | |

## Design Walk Verdict

`Pass`. Round 2: I walked UC-006, UC-007 and UC-009 again through the replay step, for each of the four kinds of stored records in the Data Contract. I walked every use case through the code, refusals included: a source that throws, an undelivered input, a requeued input (`entry.message` stays untagged, so it takes fresh notices), a wake that carries the hand-over, and the tool notice waiting for a turn start.

## Material Premise Validation (Only When Needed)

### `PREM-001` — A person's message is stored right after a notice, in the same turn and the same millisecond

- Related approved requirement or established contract: REQ-004, REQ-005, AC-007
- Relevant use case(s): UC-003, UC-004, UC-006, UC-007
- Initiating basis kind: `User`
- Independent product-supported initiating trigger or applicable governing contract: a person sends a message to an agent that is working, as the app offers on every conversation
- Support evidence: UC-004 (`Supported Normal`), and AC-007: "also when a person added a message to the woken turn"
- Forward current or approved target production caller/event path that exercises the initiating basis and reaches the claimed state:
  - Native: while one tool call runs, two inputs arrive (two messages, the first carrying a notice; or a skill notice sent to the busy run, then a message). Both wait in the turn's intake. `LlmPhase.takeInputsAndAssemble` takes all of them at the next request and ingests them one after another. They need not arrive together: the tool call gathers them.
  - External: a message is sent while the wake is starting. `AgentRun` queues it and adds it to the turn right after the wake's rows are published.
- Lifecycle preconditions and material consequence at the claimed point: a notice is waiting, and two inputs fall within one tool call. The reopened conversation then shows the notice under the wrong message.
- Reachability: `Reachable`. Native: 30 of 40 runs in each of two cases, through the real agent loop. External: 84 of 100, but with a fake backend that answers at once; the rate on a real runtime was not measured and will be lower.
- Review consequence / proportionate response: it drove AR-001, now resolved. SR-002 adds that the user himself often sends two messages in a row.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`

## Findings

AR-001 and AR-002 are resolved; see ARCH-REV-002 in the revision record.

### AR-003 — The requirements doc names the earlier version as its approved baseline

- Type: wording only. Severity: `Low`. Category: 1, Use Cases And Behavior Basis
- Protects: AC-007
- Scope status: `Within Approved Scope`. Changes approved behavior: `No`
- Problem: "Exact approved requirements baseline: this document at `SR-001`" (`requirements-doc.md:13`), while the status line and the design name SR-002. The clarified AC-007, with two messages in a row, stands only in SR-002.
- Required update: name SR-002 there, when the document is next touched. Until then the current text of AC-007 is the one to build and test.
- Recommended recipient: `/solution_designer`; nothing for implementation to change

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 9.5 | AR-003 |
| 2 | `Data Contract And Persisted Data` | 10 | |
| 3 | `Data-Flow Spines` | 10 | |
| 4 | `Boundary Encapsulation` | 10 | |
| 5 | `Ownership Overlap And Reuse` | 10 | |
| 6 | `Dependency Graph` | 10 | |
| 7 | `Interface Boundaries` | 10 | |
| 8 | `Shared Structures` | 10 | |
| 9 | `Owner-To-File Mapping` | 10 | |
| 10 | `Removal And Legacy` | 10 | |
| 11 | `Design Walk` | 10 | |

Categories 3 to 8, 10: carried from ARCH-REV-001; 1, 2, 9 and 11 scored again.

Overall: `9.95/10`. Every category meets the bar of 9.5.

## Classification

`N/A` (Pass)

## Recommended Recipient

`/implementation_engineer`

## Residual Risks

- R-1 of the design stays open: no real runtime has run with several notices in one input. API/E2E covers it (AC-001, AC-003).
- The native probe with the fixed clock has not been run against an implementation. The same rule was right in every run of my round 1 probes, in which many records had equal times.
- The external order was checked with a fake backend only.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass` (`PREM-001` is `Reachable`)
- Score: overall `9.95/10`; category 1 `9.5` (AR-003), all others `10`
- Notes: ready for implementation.
