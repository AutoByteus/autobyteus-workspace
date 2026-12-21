# Design Review Report

Ticket: autobyteus-884, the latest Grok on AutoByteus's Docker image and nodes. Round 5 (SR-007, which includes SR-006): **Fail**, `Design Impact`, 9.8, with one `Medium` finding (AR-009). Everything else in SR-007 holds.

## Review Round Meta

- Upstream Requirements Doc: [requirements-doc.md](requirements-doc.md)
- Upstream Investigation Notes: [investigation-notes.md](investigation-notes.md)
- Upstream Solution Revision Record: [solution-revision-record.md](solution-revision-record.md)
- Reviewed Design Spec: [design-spec.md](design-spec.md)
- Supplemental Task Artifacts Reviewed: `evidence/*.txt`, `probes/*`, [follow-ups.md](follow-ups.md)
- Relevant Solution Revision IDs: `SR-007`, which includes and replaces `SR-006`
- Architecture Review Revision Record: [architecture-review-revision-record.md](architecture-review-revision-record.md)
- Current Architecture Review Revision ID: `ARCH-REV-005`
- Current Review Round: `5`
- Trigger: `Architecture Design Complete` for SR-007: "Use previous version" is removed
- Prior Review Round Reviewed: `4` (`ARCH-REV-004`)
- Latest Authoritative Round: `5`
- Current-State Evidence Basis: branch `codex/autobyteus-884-grok-node-managed-channels` at `0941846284`, with the implementation (base `150b52b217`); xAI's installer script, read and run; the local `:beta` image; my checks in [evidence/arch-rev-001-checks.txt](evidence/arch-rev-001-checks.txt), [evidence/arch-rev-002-checks.txt](evidence/arch-rev-002-checks.txt), [evidence/arch-rev-003-checks.txt](evidence/arch-rev-003-checks.txt), [evidence/arch-rev-004-checks.txt](evidence/arch-rev-004-checks.txt) and [evidence/arch-rev-005-checks.txt](evidence/arch-rev-005-checks.txt)

`origin/personal` has moved by 100 commits since the base. It does not touch the node store or the image's system part. A trial merge has one conflict, in the generated `autobyteus-web/generated/graphql.ts`.

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Classification rationale reviewed: Docker image, system level, self-updating nodes, copies in existing data volumes
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: the image has the newest Grok 2.x, installed with xAI's installer. One rule names the channel and offers the Switch for every install, by the Grok that is installed. An update never changes the channel, and a restart changes nothing. The two faults of #882 are fixed. The code has no special case for Grok copies that an older AutoByteus installed from npm; losing them is the user's decision (DEC-012). The Switch and Grok 1.x on nodes stay, also by his decision. "Use previous version" goes completely, for all five agent runtimes (DEC-013); removing an old copy must not break an agent that runs from it (REQ-013).
- Relevant existing behavior and evidence confirmed: the node store with its private Node, skipping, adoption of an image copy at start, the row's channel and Switch, the end of an ACP turn, the compaction's trigger
- Scope guardrail confirmed: yes. UC-004 is now in scope as changed. Its rule sits in the shared store, so it holds for all five agent runtimes, and the requirements say so.
- Every prospective blocking `Design Impact` finding is traceable to an approved ID: `Yes`: AR-009 protects REQ-013
- Remaining material ambiguity: none
- Use cases missing from the design: none
- Statements the design relies on: they hold, except that looking at the copy in use is enough for the private Node (AR-009)

| UC ID | UC Status | Design Alignment With Approved Intent | Approved Trigger / Contract And Current-State Evidence | Has Its Spines; Target Outcome / Path / Spine Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | Pass | Pass | Pass (DS-001) | Confirmed | - |
| UC-002 | Changed | Pass | Pass | Pass (DS-002) | Confirmed | - |
| UC-003 | Removed | Pass | Pass | Pass (DS-002) | Confirmed | - |
| UC-004 | Changed | Fail (REQ-013) | Pass | Fail (DS-002, the old copy) | Needs Correction | AR-009 |
| UC-005 | Passing through | Pass | Pass | Pass | Confirmed | - |
| UC-006 | Changed | Pass | Pass | Pass (DS-003) | Confirmed | - |
| UC-007 | Changed | Pass | Pass | Pass (DS-004) | Confirmed | - |
| UC-008 | Passing through | Pass | Pass | Pass (DS-005) | Confirmed | - |
| UC-009 | Changed | Pass | Pass | Pass (DS-005, DS-002) | Confirmed | - |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope Are Clear? | Linked To Relevant Core Artifacts? | Internally Complete? | Consistent With Related Core Artifacts? | Status And Approval Applicability Are Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/*.txt` | Pass | Pass | Pass | Pass | Pass | - |
| `probes/*` | Pass | Pass | Pass | Pass | Pass | - |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment is present for the current task posture | Pass | Behavior change and bug fix | - |
| Root-cause classification is explicit and evidence-backed | Pass | Also: the channel rule sat in the user installs' command code | - |
| Refactor needed now / no refactor needed / deferred decision is explicit | Pass | `Yes`, small: the channel rule and the newest-version reading get their own files | - |
| Refactor decision is supported by the concrete design sections | Pass | No command-name checks appear | - |

## Data Contract Verdict

| Record / Message | Each Field Has A Meaning, A Writer And A Reader? | Identities, Relationships And Lifecycle Are Explicit? | Each In-Scope Flow Walked Through It, With An Example Per Case? | Checked Against Existing Data And Real Dependencies? | The Layers Above Follow It? | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| Grok's catalog entry (`homeScript`, `entry`) | Pass | Pass | Pass | Pass: the script's arguments, its environment and the feed's plain text were read and run | Pass | Pass |
| `prompt_completed.failure` | Pass | Pass | Pass | Pass | Pass | Pass |
| Grok's channel, read from `grok --version` | Pass: `[unified]` or not; Grok 1.x's own tag is not used | Pass | Pass | Pass | Pass | Pass |
| `state.json`: `active` and `skipped` (`failedCheck` only) | Pass: `previous`, `wentBack` and `seenImage` lose writer and reader together | Pass: a replaced copy is only a folder; when it goes is defined | Pass | Pass: four released state files run with the real class | Pass | Pass |
| `switchArgv` / `switchCommand`, nullable | Pass | Pass | Pass | Pass | Pass | Pass |
| Compaction trigger, set at the start and kept while it is open | Pass | Pass | Pass | Pass | Pass | Pass |

## Persisted-Data Transition Verdict (When Applicable)

| Area / Stored Subject | Approved Decision | Evidence Is Sufficient? | Choice Is Proportionate? | Migration Safety Is Complete If Required? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Grok copies from npm in the node's store | `Discard`, by the user (DEC-012) | Pass: four old states run with the real class | Pass: the existing rule for a missing copy does it; nothing names npm | N/A | Pass | The image's 2.x runs right after `open`, the old folders are removed and the row is checked again. Sign-in, settings and conversations are in `/root` and stay |
| `state.json` | No migration; old values are ignored and dropped at the next write | Pass | Pass | N/A | Pass | A version the owner once went back from is a normal update again, as DEC-013 accepts |

## Spine Inventory Verdict

| Spine ID | Scope | Readable? | Narrative Clear? | Facade Vs Governing Owner Clear? | Main Domain Subject Naming Clear? | One Owner Per Node, In Call Order? | Off-Spine Concerns Stay Off? | Secondary Spine Attached? | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |
| DS-002 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass; the walk of its last part fails (AR-009) |
| DS-005 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-003 | Return-Event | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-004 | Return-Event | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Point Clear? | Internals Stay Internal? | Bypass Risk Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `AgentRuntimeNodeInstalls` | Pass | Pass | Pass | Pass | The place of a copy's program is decided in one function |
| ACP session and its Grok profile | Pass | Pass | Pass | Pass | The ACP layer stays free of Grok names |

## Existing Capability / Subsystem Reuse Verdict

| Need / Concern | Existing Area Checked? | Decision Sound? | New Piece Justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Run a vendor script | Pass | Pass | Pass | Pass | Extends `runtime-package-install.ts` |
| Failure text and failed turn | Pass | Pass | N/A | Pass | `describeAcpError`, `failTurn`, `settle` |
| Channel rule and xAI's addresses | Pass | Pass | Pass | Pass | One file, two users |
| Stop a process group | Pass | Pass | N/A | Pass | `signalProcessGroups` |
| Switch: row, mutation, refusals | Pass | Pass | N/A | Pass | #882's, unchanged; in a node's row `updatesHere` is true in every window |

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds Against The Code? | Problem It Causes, If Any |
| --- | --- | --- | --- | --- |
| Channel rule and feed addresses | Grok strategy, node installs | One owner | Pass | - |
| Installing in the image and on the node | Dockerfile, catalog | Separate owners | Pass | A test compares the addresses |

## Dependency Graph Verdict

Module graph of the current code: `scripts/module-cycles/check.mjs`, on a clone of `bbdc2e17b6` with the planned imports of SR-002 added (carried from `ARCH-REV-002`; SR-003, SR-006 and SR-007 add no import). The change adds no reciprocal folder pair. The one new folder edge (`agent-runtime-installs` -> `runtime-management/grok`) lies inside a cyclic group that already exists. `grok-release-channels.ts` imports only `runtime-version.ts`.

The planned graph is explicit: `Pass`. The users of `grok-release-channels.ts` are named, and so are the forbidden checks for a command or channel name.

| Common Dependency Break | The Change Adds Or Extends It? | Evidence | Ownership Cause And The Move That Removes It | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules | No | Checker, exit 0 | - | Pass |
| An edge pointing back against a spine | No | - | - | Pass |
| A shared or lower-level module depending on a feature | No | - | - | Pass |
| A boundary bypass | No | - | - | Pass |
| A hidden dependency | No | - | - | Pass |
| An unused or missing edge | No | - | - | Pass |

Each claim in the design about imports: `Pass`

## Interface Boundary Verdict

| Interface | Subject Clear? | Responsibility Singular? | Identity Shape Explicit? | Generic Boundary Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `RuntimeInstallSource` `homeScript` | Pass | Pass | Pass | Low | Pass |
| `RuntimeProcessOperation` `processGroup` | Pass | Pass | Pass | Low | Pass |
| `installVersion(…, channel, …)` with three named callers | Pass | Pass | Pass | Low | Pass |
| `isCompactCommand(text)`, `messageSent({ compactCommand })` | Pass | Pass | Pass | Low | Pass |
| `AcpTurnPrompts.promptEnded` | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `Pass`

## Subsystem / Capability-Area Allocation Verdict

| Subsystem / Capability Area | Allocation Clear? | Decision Sound? | Supports The Right Spine Owners? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Node installs, Grok facts, ACP session | Pass | Pass | Pass | Pass | - |

## Reusable Owned Structures Verdict

| Repeated Structure / Logic | Extraction Evaluated? | Shared File Sound? | Ownership Clear? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Download a vendor script | Pass | Pass | Pass | Pass | Shared by both script kinds |

## Shared Structure Tightness Verdict

| Shared Structure | One Clear Meaning Per Field? | Redundant Attributes Removed? | Overlap Risk Controlled? | Variant Decision Sound? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `RuntimeInstallSource` | Pass | Pass | Pass | Pass | Pass | `installEnvironment` goes |

- Derived consumers listed with a decision for each: `Pass`
- Each domain word keeps one meaning: `Pass`

## File Responsibility Mapping Verdict

| File | Responsibility Clear? | Matches The Owner? | Re-Tightened? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| All rows of the design's file mapping | Pass | Pass | Pass | Pass | The files that lose "Use previous version" are named, tests included |

## Subsystem / Folder / File Placement Verdict

| Path / Item | Placement Clear? | Folder Matches Owner? | Mixed-Layer Or Over-Split Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `src/runtime-management/grok/grok-release-channels.ts` | Pass | Pass | Low | Pass | - |
| `src/runtime-management/agent-runtime-installs/runtime-newest-version.ts` | Pass | Pass | Low | Pass | Keeps the 436-line owner from growing |

## Removal / Decommission Completeness Verdict

| Item / Area | Piece To Remove Named? | Replacement Clear? | Scope Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| "Use previous version": operation, API, stored values, row, texts, tests | Pass | N/A | Pass | Pass | Searched in the code: every user lies in a file the mapping names |
| `earlierEntry`, `programOf`, the old-layout fixtures | Pass | Pass | Pass | Pass | AR-008 resolved |
| npm source, `installEnvironment`, `.grok-home`, the Dockerfile's npm install | Pass | Pass | Pass | Pass | - |
| `newerUnified`; the throwing `startSwitchChannel` | Pass | Pass | Pass | Pass | - |
| The rule "no start frame means manual" | Pass | Pass | Pass | Pass | AR-003 resolved |

## Legacy / Backward-Compatibility Verdict

| Area | Compatibility Path Exists? | Clean-Cut Removal Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Copies installed from npm | No, removed | Pass | Pass | `earlierEntry` and `programOf` go; the folder layout has one form again |

## Change / Refactor Safety Verdict

| Area | Sequence Realistic? | Temporary Seams Explicit? | Cleanup Explicit? | Verdict |
| --- | --- | --- | --- | --- |
| Four steps | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic / Area | Needed? | Present And Clear? | Avoided Shape Explained? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Store after an update, Dockerfile step | Yes | Pass | N/A | Pass | - |

## Design Walk Verdict

`Fail`, for one walk. This round's walks used the designer's prototype on the implemented class ([evidence/arch-rev-005-checks.txt](evidence/arch-rev-005-checks.txt)):

- **UC-004, a new image replaces a copy that an agent has just started from:** `Fail`. The copy's folder stays, but its private Node is deleted (AR-009).
- **UC-002, an agent starts while the update downloads:** `Pass`. Nothing is deleted after the change. The next update is refused while agents run.
- **UC-002, UC-009, the new version does not start:** `Pass`. The copy in use is never deleted before the check, so the way back is there.
- **UC-003, a released state with a previous version and `wentBack`:** `Pass`, in four forms, also with the copy in use missing.
- **UC-004, the image's copy can't be read once:** `Pass`. The reference stays.
- **UC-004, a skipped version and a new image:** `Pass`. The image's newer copy is taken; a skip that is not newer is cleared.

The other walks are unchanged from `ARCH-REV-004`.

## Material Premise Validation (Only When Needed)

### `MP-006` — An agent runs from a DeepSeek Harness copy while a server start replaces that copy with the image's

- Related approved requirement or established contract: REQ-013, AC-016 ("An update or a new image replaces a copy")
- Relevant use case: UC-004
- Initiating basis kind: `Operational`
- Independent supported trigger: a container is recreated with a new image and its volumes, and agents were running before
- Forward path: `open` writes the launcher for the store copy; `reconcile` runs in the background; after listen, `resumeAfterRestart` and `runningRunRestorer.restore()` start the agents of before; `reconcileCommand` then takes the image's copy; `applyNodePin` runs last
- Preconditions: the store's `dsh` is in use and older than the image's, no store copy of Codex is in use, and the agent starts before `reconcile` is done. Nothing orders these two. On a fast computer `reconcile` is normally done first, so this is rare
- Consequence: the private Node is deleted under the running agent. Its later child processes fail with `ENOENT`; `dsh` starts its shell commands this way
- Independence: the trigger and the order come from existing server code, not from the proposed design
- Reachability: `Reachable`, rare. The design itself protects the copy's folder for the same case
- Review effect: supports AR-009

`MP-001` to `MP-005` were answered in earlier rounds.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Fail`, `Design Impact`. Category 11 is below 9.5 (AR-009).

## Findings

AR-001 to AR-008 are resolved (see the revision record).

### AR-009 — The old copy is spared at a server start, but the Node it runs on is deleted

- Type: `Design Impact`
- Severity and category: `Medium`, category 11
- Protects: REQ-013, AC-016 (UC-004)
- Scope status: `Within Approved Scope`
- Required update changes approved behavior: `No`
- Concrete problem: Codex and DeepSeek Harness copies run with the store's private Node. When a new image replaces such a copy, `reconcileCommand` spares its folder, because an agent can have started from it. The design then says "`applyNodePin` looks at the copy in use only". No store copy is in use any more, so that same start deletes the private Node. A running DeepSeek Harness agent can then start no child process, so its shell commands fail. Today `previous` keeps the Node.
- Evidence: [evidence/arch-rev-005-checks.txt](evidence/arch-rev-005-checks.txt), sections 1 to 4; `agent-runtime-node-installs.ts`, `applyNodePin`; [design-spec.md](design-spec.md), "DS-002, the old copy"; MP-006
- Ownership cause: the rule for when an old copy goes covers only a part of what the copy needs to run. Copy and Node have one owner already, so nothing has to move
- Required update: a spared copy and the private Node it runs on go together, at the start after. State this in place of the sentence on `applyNodePin`, and add the case to the unit tests. One way, tried: the Node also stays while a folder of a `node` runtime is left in the store after pruning. It needs no new state
- Why proportionate: one condition in a method the design changes anyway
- Recommended recipient: `/solution_designer`

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 10 | - |
| 2 | `Data Contract And Persisted Data` | 10 | - |
| 3 | `Data-Flow Spines` | 10 | - |
| 4 | `Boundary Encapsulation` | 10 | - |
| 5 | `Ownership Overlap And Reuse` | 10 | - |
| 6 | `Dependency Graph` | 10 | - |
| 7 | `Interface Boundaries` | 10 | - |
| 8 | `Shared Structures` | 10 | - |
| 9 | `Owner-To-File Mapping` | 10 | - |
| 10 | `Removal And Legacy` | 10 | - |
| 11 | `Design Walk` | 8 | AR-009 |

- Overall: **9.8 / 10**

## Classification

`Design Impact`. Task size `Medium` and architectural risk `High` stay.

## Recommended Recipient

`/solution_designer`

## Residual Risks

- **DEC-005:** the waiting message's own input record is also marked as failed, although Grok answered it. A refused message in such a turn already behaves this way. I found no concrete harm.
- **A new Node version in a new server:** the start then removes the older private Node, also today, even if an agent has just started with it. Removing no Node at a start that spared a copy would cover this too. A suggestion, not a condition.
- **Suggestion:** put the texts from the SR-006 message into the design's Guidance: the sentence on 1.x copies in `docs/modules/agent_runtimes.md:267-268` that goes, and what the release note says.
- **RK-001:** a signed-in turn on a node stays unproven until delivery, as the design says.
- **RK-002 / FU-001:** disk growth in `~/.grok/runtime`.

## Latest Authoritative Result

- Review Decision: `Fail`, `Design Impact`
- Material-Premise Gate: `Pass` (MP-006 is `Reachable`)
- Score: overall `9.8/10`; category 11: 8 (AR-009)
- Notes: the data contract, the start rule for all five runtimes, the removal list and the test list hold. One sentence of the design has to change.
