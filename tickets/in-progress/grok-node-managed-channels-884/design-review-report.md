# Design Review Report

Ticket: autobyteus-884, the latest Grok on AutoByteus's Docker image and nodes. Round 2 (SR-002): **Fail**, `Design Impact`, 9.4.

## Review Round Meta

- Upstream Requirements Doc: [requirements-doc.md](requirements-doc.md)
- Upstream Investigation Notes: [investigation-notes.md](investigation-notes.md)
- Upstream Solution Revision Record: [solution-revision-record.md](solution-revision-record.md)
- Reviewed Design Spec: [design-spec.md](design-spec.md)
- Supplemental Task Artifacts Reviewed: `evidence/*.txt`, `probes/*`, [follow-ups.md](follow-ups.md)
- Relevant Solution Revision IDs: `SR-002`
- Architecture Review Revision Record: [architecture-review-revision-record.md](architecture-review-revision-record.md)
- Current Architecture Review Revision ID: `ARCH-REV-002`
- Current Review Round: `2`
- Trigger: `Architecture Design Complete` for SR-002
- Prior Review Round Reviewed: `1` (`ARCH-REV-001`)
- Latest Authoritative Round: `2`
- Current-State Evidence Basis: branch `codex/autobyteus-884-grok-node-managed-channels` at `bbdc2e17b6` (base `150b52b217`); xAI's installer script, read and run; the local `:beta` image; my checks in [evidence/arch-rev-001-checks.txt](evidence/arch-rev-001-checks.txt) and [evidence/arch-rev-002-checks.txt](evidence/arch-rev-002-checks.txt)

`origin/personal` has moved by 10 commits since the base. Outside `tickets/` they change only `docs/modules/embeddings.md`.

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Classification rationale reviewed: Docker image, system level, self-updating nodes, copies in existing data volumes
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none

## Use Cases And Behavior Basis

- Overall Basis Status: `Contradicted` in one external fact (AR-005); the rest is `Confirmed`
- Approved requirements / intended behavior understood: the image has the newest Grok 2.x, installed with xAI's installer. One rule names the channel and offers the Switch for every install, by the Grok that is installed. An update never changes the channel. The two faults of #882 are fixed.
- Relevant existing behavior and evidence confirmed: the node store, going back and skipping, adoption of an image copy at start, the row's channel and Switch, the end of an ACP turn, the compaction's trigger
- Scope guardrail confirmed: yes. The Task's "never silently switch" and the user's words number 6 are met by the requirements.
- Every prospective blocking `Design Impact` finding is traceable to an approved ID: `Yes`
- Remaining material ambiguity: none
- Use cases missing from the design: none. The restart after a second going back is missing from the walk (AR-004).
- Statements the design relies on: "`grok --version` says it, so it can't disagree with the program that runs" is false for Grok 1.x (AR-005). The others hold.

| UC ID | UC Status | Design Alignment With Approved Intent | Approved Trigger / Contract And Current-State Evidence | Has Its Spines; Target Outcome / Path / Spine Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | Pass | Pass | Pass (DS-001) | Confirmed | - |
| UC-002 | Changed | Pass | Fail | Fail: the check can fail on 1.x | Needs Correction | AR-005 |
| UC-003 | Changed | Pass | Pass | Fail: does not always hold over a restart | Needs Correction | AR-004 |
| UC-004 | Passing through | Pass | Pass | Pass | Confirmed | - |
| UC-005 | Passing through | Pass | Pass | Pass | Confirmed | - |
| UC-006 | Changed | Pass | Pass | Pass (DS-003) | Confirmed | - |
| UC-007 | Changed | Pass | Pass | Pass (DS-004) | Confirmed | - |
| UC-008 | Passing through | Pass | Pass | Pass (DS-005) | Confirmed | - |
| UC-009 | Changed | Pass | Fail | Fail: no Switch when the check fails | Needs Correction | AR-004, AR-005 |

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
| Grok's catalog entry (`homeScript`, `entry`, `earlierEntry`) | Pass | Pass | Pass | Pass: the script's arguments, its environment and the feed's plain text were read and run | Pass | Pass |
| `prompt_completed.failure` | Pass | Pass | Pass | Pass | Pass | Pass |
| Grok's channel, read from `grok --version` | Fail: on 1.x its source is Grok's cache, not the program | Pass | Pass | Fail: AR-005 | Pass | Fail |
| `state.json`, "Not Affected" | Fail: the one `skipped` field can't also say "this image was already refused" | Fail: AR-004 | Fail | Pass | Pass | Fail |
| `switchArgv` / `switchCommand`, nullable | Pass | Pass | Pass | Pass | Pass | Pass with a `Low` (AR-006) |
| Compaction trigger, set at the start and kept while it is open | Pass | Pass | Pass | Pass | Pass | Pass |

## Persisted-Data Transition Verdict (When Applicable)

| Area / Stored Subject | Approved Decision | Evidence Is Sufficient? | Choice Is Proportionate? | Migration Safety Is Complete If Required? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Grok copies in the node's store | `Directly Usable — No Migration` | Pass | Pass | N/A | Pass | `open`, `reconcileCommand`, `prune` and `startUsePrevious` were walked with an npm copy as active and as previous copy. All go through `copyExists` or `runArgv`, so `earlierEntry` is enough. What a restart may do after going back is AR-004. |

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

Module graph of the current code: `scripts/module-cycles/check.mjs`, on a clone of `bbdc2e17b6` with the planned imports of SR-002 added. The change adds no reciprocal folder pair. The one new folder edge (`agent-runtime-installs` -> `runtime-management/grok`) lies inside a cyclic group that already exists. `grok-release-channels.ts` imports only `runtime-version.ts`.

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
| All rows of the design's file mapping | Pass | Pass | Pass | Pass with a `Low` | `user-installs.ts` is missing (AR-006) |

## Subsystem / Folder / File Placement Verdict

| Path / Item | Placement Clear? | Folder Matches Owner? | Mixed-Layer Or Over-Split Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `src/runtime-management/grok/grok-release-channels.ts` | Pass | Pass | Low | Pass | - |
| `src/runtime-management/agent-runtime-installs/runtime-newest-version.ts` | Pass | Pass | Low | Pass | Keeps the 436-line owner from growing |

## Removal / Decommission Completeness Verdict

| Item / Area | Piece To Remove Named? | Replacement Clear? | Scope Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| npm source, `installEnvironment`, `.grok-home`, the Dockerfile's npm install | Pass | Pass | Pass | Pass | - |
| `newerUnified`; the throwing `startSwitchChannel` | Pass | Pass | Pass | Pass | - |
| The rule "no start frame means manual" | Pass | Pass | Pass | Pass | AR-003 resolved |

## Legacy / Backward-Compatibility Verdict

| Area | Compatibility Path Exists? | Clean-Cut Removal Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- |
| `earlierEntry` | Yes, one data field | Pass | Pass | The address of existing data that UC-003 needs; it goes with 1.x (FU-002) |

## Change / Refactor Safety Verdict

| Area | Sequence Realistic? | Temporary Seams Explicit? | Cleanup Explicit? | Verdict |
| --- | --- | --- | --- | --- |
| Four steps | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic / Area | Needed? | Present And Clear? | Avoided Shape Explained? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Store after an update, Dockerfile step | Yes | Pass | N/A | Pass | - |

## Design Walk Verdict

`Fail`: UC-003 with a restart (AR-004) and the check on 1.x (AR-005). Both are scored in the categories that own their cause. My other walks hold:

- **DS-002, the Switch:** the moved skip check is right. An update never takes a skipped version; the user's Switch may. A Switch that does not start is undone and can be pressed again.
- **DEC-008:** a Switch to the kept copy runs `startUsePrevious`. It then marks 1.x as skipped, as pressing "Use previous version" twice does today. Nothing reads that mark on 2.x, and the next going back replaces it.
- **DS-002, the queue:** a target that is older than the active copy is read again on the active copy's channel. While a check runs, no version is offered, so a version of the old channel is not used after a change.
- **DS-005:** the row, the refusal while agents run, the mutation and the remote window need no change. Updates and notifications read only `latestVersion`.
- **DS-003 and DS-004:** unchanged from round 1. A `/compact` that fails on 1.x without a start frame is now covered, too.

## Material Premise Validation (Only When Needed)

### `MP-003` — `A user on Grok 1.x goes back a second time, then the container restarts`

- Related approved requirement or established contract: REQ-003, REQ-006, AC-005
- Relevant use case(s): UC-003, UC-009, UC-002
- Initiating basis kind: `User`
- Independent product-supported initiating trigger or applicable governing contract: the buttons Switch and "Use previous version", then a normal container restart
- Support evidence: UC-009 (Switch), UC-003 ("also after a restart"), AC-012 followed by AC-005
- Forward path: the image has 2.0.25 -> the user goes back to 1.x (skipped: 2.0.25) -> Switch to a newer 2.0.26 -> "Use previous version" (skipped: 2.0.26) -> restart -> `reconcileCommand`: the image is newer than the active copy, and the skipped version is not the image's -> the image's 2.0.25 becomes active
- Lifecycle preconditions and material consequence: the image is the same as before. Nobody chose 2.x, but agents run on it.
- Reachability: `Reachable` (run with the real class)
- Review consequence / proportionate response: AR-004

### `MP-004` — `A node's Grok 1.x is newer than the version in Grok's own cache`

- Related approved requirement or established contract: REQ-002, REQ-004
- Relevant use case(s): UC-002, UC-009
- Initiating basis kind: `System`
- Independent product-supported initiating trigger or applicable governing contract: the node updates its Grok copy, while the cache `/root/.grok/version.json` keeps an older version
- Support evidence: servers from v1.5.8-beta.2 until v1.5.17-beta.5 ran `grok update --check --json` on nodes, and that command writes the cache. Since then the node reads npm and starts Grok with its updater switched off, and neither an agent start nor `grok models` refreshes the cache. `/root` is a kept volume. A user who runs that check in the node's terminal writes the cache as well.
- Forward path: an older server's check writes `stable_version` X -> the node later installs a newer 1.x -> the check reads `grok --version` -> "[alpha]" -> not in `source.channels` -> the check fails
- Lifecycle preconditions and material consequence: the row says "Check failed". It offers no update and no Switch, and automatic updates stop.
- Reachability: `Reachable`. The output was reproduced. I did not look at a live node, so how many nodes have such a cache is unknown.
- Review consequence / proportionate response: AR-005

`MP-001` and `MP-002` of round 1 are answered by SR-002.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Fail`: two `High` findings. Both corrections are small, and both concern Grok 1.x on a node.

## Findings

AR-001, AR-002 and AR-003 are resolved (see the revision record).

### AR-004 — A restart can move a node from 1.x to 2.x by itself

- Type: `Design Impact`
- Severity and category: `High`, category 2
- Protects: REQ-003 ("The channel changes only when the user presses Switch, uses the previous version, or starts a new image"), REQ-006, UC-003, UC-004, AC-005
- Scope status: `Within Approved Scope`
- Required update changes approved behavior: `No`
- Affected behavior: the version the user went back to stays in use after a restart
- Concrete problem:
  - At each start, `reconcileCommand` takes the image's copy when it is newer than the active one, unless its version is the skipped one. There is only one skipped version. As soon as another version takes that place, the next plain restart takes the image's 2.x.
  - Case A: back to 1.x, Switch to a newer 2.0.26, back again, restart. The node runs the image's 2.0.25.
  - Case B: back to 1.x, a stable update, back again, restart. The same happens. A stable update that fails its start check also takes the place.
  - Until now this could only change a version within 1.x. With a 2.x image it changes the channel without the user.
- Evidence: [evidence/arch-rev-002-checks.txt](evidence/arch-rev-002-checks.txt), section 2; `agent-runtime-node-installs.ts`, `reconcileCommand`, `startUsePrevious`, `setSkipped`
- Material premise: MP-003
- Required update:
  1. The data contract must let the store tell "a new image" from "the same image again". One way: keep, per command, the image version that was already considered, and take the image's copy only when its version differs from it. This is a new field in `state.json`, which the design names as its own escalation trigger.
  2. Say what a state file without the field means. An existing node that is recreated must still get the image's 2.x (UC-004). Say also what an older server does with the field.
  3. Comparing the image's version with the skipped one by "not newer" is not enough: it covers case A, not case B.
  4. Add both cases to the walk and the unit tests. The container test on `:beta` can't show them, because its image has 1.x. Add case A or B to the check on the built image.
- Why proportionate: one stored version and one condition in the existing owner
- Recommended recipient: `/solution_designer`

### AR-005 — On Grok 1.x, `grok --version` does not name the program's channel

- Type: `Design Impact`
- Severity and category: `High`, category 1
- Protects: UC-002, UC-009, REQ-002, REQ-004, AC-002, AC-005, AC-012
- Scope status: `Within Approved Scope`
- Required update changes approved behavior: `No`
- Affected behavior: checks, updates and the Switch on a node with Grok 1.x
- Concrete problem: the design reads the channel from the tag and fails the check for any channel other than `stable` and `unified`. Grok 1.x computes its tag from its own cache in `~/.grok/version.json`. When the running version is newer than the cached one, a stable copy prints `[alpha]`. On such a node the check fails: no update, no automatic update, and no Switch.
- Evidence: [evidence/arch-rev-002-checks.txt](evidence/arch-rev-002-checks.txt), section 1. A stable 1.0.116 with a cache of 1.0.112 prints `[alpha]`, also after an agent start. Grok 2.0.25 printed `[unified]` in every case I tried. The design's evidence (row 14) used homes without this file.
- Material premise: MP-004
- Required update: say how a node's 1.x copy gets its channel without Grok's cache. A simple way: `[unified]` means `unified`, and every other readable version means `stable`, because a node installs only from these two channels. Then the row for an unknown channel goes, and the statement "it can't disagree with the program that runs" is corrected. Add the `[stable]` and `[alpha]` outputs to the unit tests, and a stale `version.json` to the container test.
- Why proportionate: one rule in the new shared file. The user installs are not affected, because `grok update --check --json` names their channel.
- Recommended recipient: `/solution_designer`

### AR-006 — `user-installs.ts` is called unchanged, but the new type changes it

- Type: `Design Impact` (writing)
- Severity and category: `Low`, category 9
- Protects: UC-008
- Scope status: `Within Approved Scope`
- Required update changes approved behavior: `No`
- Concrete problem: `UserInstalls.startSwitchChannel` runs `newerChannel.switchArgv` as a command. When the type becomes nullable, this no longer compiles. The design leaves `UserInstalls` alone and does not list the file. The test helper `tests/e2e/helpers/agent-runtimes-e2e-harness.ts:179` types `switchCommand` as a string, too.
- Evidence: `user-installs.ts:29-34`, `agent-runtime-types.ts:43`
- Required update: add the file, and one sentence on what it does with null (it can't occur there, so it fails loudly)
- Why proportionate: one sentence and one line
- Recommended recipient: `/solution_designer`

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 7 | AR-005 |
| 2 | `Data Contract And Persisted Data` | 7 | AR-004 |
| 3 | `Data-Flow Spines` | 10 | - |
| 4 | `Boundary Encapsulation` | 10 | - |
| 5 | `Ownership Overlap And Reuse` | 10 | - |
| 6 | `Dependency Graph` | 10 | - |
| 7 | `Interface Boundaries` | 10 | - |
| 8 | `Shared Structures` | 10 | - |
| 9 | `Owner-To-File Mapping` | 9.5 | AR-006 |
| 10 | `Removal And Legacy` | 10 | - |
| 11 | `Design Walk` | 10 | - (its failed walks are AR-004 and AR-005, each scored once) |

- Overall: **9.4 / 10**. The pass bar of 9.5 is missed in categories 1 and 2.

## Classification

`Design Impact`

## Recommended Recipient

`/solution_designer`

## Residual Risks

- **DEC-005:** the waiting message's own input record is also marked as failed, although Grok answered it. A refused message in such a turn already behaves this way. I found no concrete harm.
- **One skipped version:** after going back on 2.x, a stable version the user left earlier can be installed again by an automatic update. It stays within 1.x. The owner has always kept one skipped version.
- **RK-001:** a signed-in turn on a node stays unproven until delivery, as the design says.
- **RK-002 / FU-001:** disk growth in `~/.grok/runtime`.

## Latest Authoritative Result

- Review Decision: `Fail`
- Material-Premise Gate: `Pass` (MP-003 and MP-004 are reachable)
- Score: overall `9.4/10`; category 1: 7 (AR-005); category 2: 7 (AR-004); category 9: 9.5 (AR-006)
- Notes: what the Solution Designer asked about: the shared rule's place (DS-005) is right, but its reading of 1.x is not (AR-005). The Switch path with the moved skip check holds. The Switch to the kept copy (DEC-008) holds. The round 1 findings are resolved.
