# Design Review Report

Ticket: autobyteus-884, the latest Grok on AutoByteus's Docker image and nodes. Round 4 (SR-006): **Pass**, 9.95, with one `Low` finding (AR-008).

> **Not handed to implementation.** When this round was finished, the user decided to remove "Use previous version" for all agent runtimes. SR-007 will include and replace SR-006. This result covers SR-006 only; do not build from it.

## Review Round Meta

- Upstream Requirements Doc: [requirements-doc.md](requirements-doc.md)
- Upstream Investigation Notes: [investigation-notes.md](investigation-notes.md)
- Upstream Solution Revision Record: [solution-revision-record.md](solution-revision-record.md)
- Reviewed Design Spec: [design-spec.md](design-spec.md)
- Supplemental Task Artifacts Reviewed: `evidence/*.txt`, `probes/*`, [follow-ups.md](follow-ups.md)
- Relevant Solution Revision IDs: `SR-006` (with `SR-004` and `SR-005`, which do not change the design)
- Architecture Review Revision Record: [architecture-review-revision-record.md](architecture-review-revision-record.md)
- Current Architecture Review Revision ID: `ARCH-REV-004`
- Current Review Round: `4`
- Trigger: `Architecture Design Complete` for SR-006, a removal on the implemented design
- Prior Review Round Reviewed: `3` (`ARCH-REV-003`)
- Latest Authoritative Round: `4`
- Current-State Evidence Basis: branch `codex/autobyteus-884-grok-node-managed-channels` at `7e112260c3`, with the implementation (base `150b52b217`); xAI's installer script, read and run; the local `:beta` image; my checks in [evidence/arch-rev-001-checks.txt](evidence/arch-rev-001-checks.txt), [evidence/arch-rev-002-checks.txt](evidence/arch-rev-002-checks.txt), [evidence/arch-rev-003-checks.txt](evidence/arch-rev-003-checks.txt) and [evidence/arch-rev-004-checks.txt](evidence/arch-rev-004-checks.txt)

`origin/personal` has moved by 100 commits since the base. It does not touch the node store or the image's system part. A trial merge has one conflict, in the generated `autobyteus-web/generated/graphql.ts`.

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Classification rationale reviewed: Docker image, system level, self-updating nodes, copies in existing data volumes
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: the image has the newest Grok 2.x, installed with xAI's installer. One rule names the channel and offers the Switch for every install, by the Grok that is installed. An update never changes the channel, and a restart changes nothing. The two faults of #882 are fixed. The code has no special case for Grok copies that an older AutoByteus installed from npm; losing them is the user's decision (DEC-012). The Switch and Grok 1.x on nodes stay, also by his decision.
- Relevant existing behavior and evidence confirmed: the node store, going back and skipping, adoption of an image copy at start, the row's channel and Switch, the end of an ACP turn, the compaction's trigger
- Scope guardrail confirmed: yes. UC-004 is now in scope as changed. Its rule sits in the shared store, so it holds for all five agent runtimes, and the requirements say so.
- Every prospective blocking `Design Impact` finding is traceable to an approved ID: `Yes` (none is open)
- Remaining material ambiguity: none
- Use cases missing from the design: none
- Statements the design relies on: they hold. One sentence of the guidance contradicts DEC-012 (AR-008)

| UC ID | UC Status | Design Alignment With Approved Intent | Approved Trigger / Contract And Current-State Evidence | Has Its Spines; Target Outcome / Path / Spine Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | Pass | Pass | Pass (DS-001) | Confirmed | - |
| UC-002 | Changed | Pass | Pass | Pass (DS-002) | Confirmed | - |
| UC-003 | Changed | Pass | Pass | Pass (DS-002) | Confirmed | - |
| UC-004 | Changed | Pass | Pass | Pass (DS-002) | Confirmed | AR-008, in passing |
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
| `state.json`, new optional `seenImage` | Pass: one writer and one reader, `reconcileCommand` | Pass: a missing field, an older server and an unreadable image are defined | Pass | Pass | Pass | Pass |
| `switchArgv` / `switchCommand`, nullable | Pass | Pass | Pass | Pass | Pass | Pass |
| Compaction trigger, set at the start and kept while it is open | Pass | Pass | Pass | Pass | Pass | Pass |

## Persisted-Data Transition Verdict (When Applicable)

| Area / Stored Subject | Approved Decision | Evidence Is Sufficient? | Choice Is Proportionate? | Migration Safety Is Complete If Required? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Grok copies from npm in the node's store | `Discard`, by the user (DEC-012) | Pass: four old states run with the real class | Pass: the existing rule for a missing copy does it; nothing names npm | N/A | Pass | The image's 2.x runs right after `open`, the old folders are removed and the row is checked again. Sign-in, settings and conversations are in `/root` and stay |
| `state.json` | Optional field, no migration | Pass | Pass | N/A | Pass | A file of an older server has no `seenImage`, so the image counts as new and a recreated node gets 2.x. The reader drops unknown and invalid fields already |

## Spine Inventory Verdict

| Spine ID | Scope | Readable? | Narrative Clear? | Facade Vs Governing Owner Clear? | Main Domain Subject Naming Clear? | One Owner Per Node, In Call Order? | Off-Spine Concerns Stay Off? | Secondary Spine Attached? | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |
| DS-002 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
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

Module graph of the current code: `scripts/module-cycles/check.mjs`, on a clone of `bbdc2e17b6` with the planned imports of SR-002 added (carried from `ARCH-REV-002`; SR-003 and SR-006 add no import). The change adds no reciprocal folder pair. The one new folder edge (`agent-runtime-installs` -> `runtime-management/grok`) lies inside a cyclic group that already exists. `grok-release-channels.ts` imports only `runtime-version.ts`.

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
| All rows of the design's file mapping | Pass | Pass | Pass | Pass | `user-installs.ts`, `node-installs-state.ts` and the harness were added |

## Subsystem / Folder / File Placement Verdict

| Path / Item | Placement Clear? | Folder Matches Owner? | Mixed-Layer Or Over-Split Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `src/runtime-management/grok/grok-release-channels.ts` | Pass | Pass | Low | Pass | - |
| `src/runtime-management/agent-runtime-installs/runtime-newest-version.ts` | Pass | Pass | Low | Pass | Keeps the 436-line owner from growing |

## Removal / Decommission Completeness Verdict

| Item / Area | Piece To Remove Named? | Replacement Clear? | Scope Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `earlierEntry`, `programOf`, the old-layout fixtures | Pass | Pass | Fail for one guidance sentence | Pass with a `Low` | AR-008 |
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

`Pass`. This round's walks, with the removal applied to the implemented class:

- **UC-004, an old volume with npm copies:** as active and previous copy, beside an image copy, and with a skipped version. In each case the image's 2.x runs from the first moment, the old references and folders go, and the row is checked again without a click.
- **UC-004, an old skipped 1.x version stays in the state:** it has no effect on 2.x.
- **UC-003, going back and restarting:** with copies in the new layout, the restart cases of AR-004 and AR-007 still pass.
- **UC-009:** a node of the new image normally has 2.x and nothing to switch to. The user was asked and keeps the shared rule (DEC-012).
- **UC-010:** the beta changes no code and no spine.

The other walks are unchanged from `ARCH-REV-003`.

## Material Premise Validation (Only When Needed)

None in this round. `MP-005` is answered: the implementation drops `seenImage` when the active image copy can't be read. `MP-001` to `MP-004` were answered by SR-002 and SR-003.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`. The behavior basis is confirmed, and every category is at least 9.5.

## Findings

AR-001 to AR-007 are resolved (see the revision record).

### AR-008 — The guidance still asks for tests with old-layout copies

- Type: `Design Impact` (writing)
- Severity and category: `Low`, category 10
- Protects: DEC-012, REQ-006, AC-005
- Scope status: `Within Approved Scope`
- Required update changes approved behavior: `No`
- Concrete problem: the unit-test sentence still says "the store with an old-layout copy as active and as previous copy (update, go back, reopen)". Two items below it, the same section says that no fixture with the old layout stays. The design also does not name the fixtures. They matter: six unit tests start from the old layout, among them the restart cases A, B and C. They must be moved to the new layout, not deleted with it.
- Evidence: [evidence/arch-rev-004-checks.txt](evidence/arch-rev-004-checks.txt), section 2; `grok-node-channels.test.ts` (`existing`), `tests/e2e/helpers/grok-node-installs.ts` (`seed`)
- Required update, in passing by implementation: change the path in `existing` to `grok/<version>/grok` and keep the tests. With that one change all 12 pass. Remove the old-layout `seed` of the container test and give its cases another start. AC-006 is a one-time check with a real container of the previous image.
- Why proportionate: one path in a unit fixture, and the fixture the user wants gone
- Recommended recipient: `/implementation_engineer`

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
| 10 | `Removal And Legacy` | 9.5 | AR-008 |
| 11 | `Design Walk` | 10 | - |

- Overall: **10.0 / 10** (9.95, one decimal). Categories 3 to 9 are carried from `ARCH-REV-003`.

## Classification

`N/A` (Pass)

## Recommended Recipient

`/implementation_engineer`

## Residual Risks

- **DEC-005:** the waiting message's own input record is also marked as failed, although Grok answered it. A refused message in such a turn already behaves this way. I found no concrete harm.
- **One skipped version:** after going back on 2.x, a stable version the user left earlier can be installed again by an automatic update. It stays within 1.x. The owner has always kept one skipped version.
- **RK-001:** a signed-in turn on a node stays unproven until delivery, as the design says.
- **RK-002 / FU-001:** disk growth in `~/.grok/runtime`.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall `10.0/10` (9.95); category 10: 9.5 (AR-008)
- Notes: the removal is safe. It was run on the implemented code with four kinds of old volumes.
