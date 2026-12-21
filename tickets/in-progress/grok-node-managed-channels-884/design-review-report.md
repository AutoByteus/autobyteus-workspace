# Design Review Report

Ticket: autobyteus-884, the latest Grok on AutoByteus's Docker image and nodes. Round 1: **Fail**, `Design Impact`, 9.6.

> This result covers `SR-001` only. While it was being written, the Solution Designer announced `SR-002`: the user wants the same channel and Switch logic on nodes and on user installs. The review pauses until `SR-002` arrives. The findings concern parts that stay.

## Review Round Meta

- Upstream Requirements Doc: [requirements-doc.md](requirements-doc.md)
- Upstream Investigation Notes: [investigation-notes.md](investigation-notes.md)
- Upstream Solution Revision Record: [solution-revision-record.md](solution-revision-record.md)
- Reviewed Design Spec: [design-spec.md](design-spec.md)
- Supplemental Task Artifacts Reviewed: `evidence/*.txt`, `probes/*`, [follow-ups.md](follow-ups.md)
- Relevant Solution Revision IDs: `SR-001`
- Architecture Review Revision Record: [architecture-review-revision-record.md](architecture-review-revision-record.md)
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: `1`
- Trigger: `Architecture Design Complete` from the Solution Designer
- Prior Review Round Reviewed: `N/A`
- Latest Authoritative Round: `1`
- Current-State Evidence Basis: branch `codex/autobyteus-884-grok-node-managed-channels` at `1a66f6c94b` (base `150b52b217`); xAI's installer script, read and run; the local `:beta` image; my checks in [evidence/arch-rev-001-checks.txt](evidence/arch-rev-001-checks.txt)

`origin/personal` has moved by 10 commits since the base. Outside `tickets/` they change only `docs/modules/embeddings.md`.

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Classification rationale reviewed: Docker image, system level, self-updating nodes, copies in existing data volumes
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`, with one correction (AR-002)
- Approved requirements / intended behavior understood: images and nodes always run the newest Grok 2.x, installed with xAI's installer. Nodes get no channel switch. Two faults of #882 are fixed: a failed turn that Grok started itself, and the trigger of a typed `/compact`.
- Relevant existing behavior and evidence confirmed: the node store, its checks, going back and skipping; the row's channel text; the end of an ACP turn; the compaction's trigger
- Scope guardrail confirmed: yes. User installs (#882) stay as they are. No paid call, no release, no change to the user's containers.
- Every prospective blocking `Design Impact` finding is traceable to an approved ID: `Yes`
- Remaining material ambiguity: none that needs a new decision. AR-002 asks for the documents and the user's understanding to match DEC-004.
- Use cases missing from the design: none missing. UC-002's time-out and cancel path is named but does not hold (AR-001).
- Statements about existing code opened at their cited lines: they hold, except "If the script fails or is cancelled, the owner removes the staging folder, as today" (AR-001) and "the local `:beta` image … is a real 'old node'" (AR-002).

| UC ID | UC Status | Design Alignment With Approved Intent | Approved Trigger / Contract And Current-State Evidence | Has Its Spines; Target Outcome / Path / Spine Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | Pass | Pass | Pass (DS-001) | Confirmed | - |
| UC-002 | Changed | Pass | Fail: the 1.x node it starts from can't run this server | Fail: time-out and cancel | Needs Correction | AR-001, AR-002 |
| UC-003 | Changed | Pass | Pass | Pass (DS-002) | Confirmed | - |
| UC-004 | Passing through | Pass | Pass | Pass | Confirmed | - |
| UC-005 | Passing through | Pass | Pass | Pass | Confirmed | - |
| UC-006 | Changed | Pass | Pass | Pass (DS-003) | Confirmed | - |
| UC-007 | Changed | Pass | Pass | Pass (DS-004) | Confirmed | - |
| UC-008 | Passing through | Pass | Pass | Pass | Confirmed | - |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope Are Clear? | Linked To Relevant Core Artifacts? | Internally Complete? | Consistent With Related Core Artifacts? | Status And Approval Applicability Are Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/*.txt` | Pass | Pass | Pass | Pass | Pass | - |
| `probes/*` | Pass | Pass | Pass | Pass | Pass | - |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment is present for the current task posture | Pass | Behavior change and bug fix | - |
| Root-cause classification is explicit and evidence-backed | Pass | "Script source means Antigravity's script" is true in three places | - |
| Refactor needed now / no refactor needed / deferred decision is explicit | Pass | `No`, with a source kind of its own | - |
| Refactor decision is supported by the concrete design sections | Pass | No command-name checks appear | - |

## Data Contract Verdict

| Record / Message | Each Field Has A Meaning, A Writer And A Reader? | Identities, Relationships And Lifecycle Are Explicit? | Each In-Scope Flow Walked Through It, With An Example Per Case? | Checked Against Existing Data And Real Dependencies? | The Layers Above Follow It? | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| Grok's catalog entry (`homeScript`, `entry`, `earlierEntry`) | Pass | Pass | Pass | Pass: the script's arguments, its environment and the feed's plain text were read and run | Pass | Pass |
| `prompt_completed.failure` | Pass | Pass | Pass | Pass | Pass | Pass |
| Compaction trigger, set at the start and kept while it is open | Pass | Pass | Pass | Pass | Pass | Pass |

## Persisted-Data Transition Verdict (When Applicable)

| Area / Stored Subject | Approved Decision | Evidence Is Sufficient? | Choice Is Proportionate? | Migration Safety Is Complete If Required? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Grok copies in the node's store | `Directly Usable — No Migration` | Pass | Pass | N/A | Pass | `open`, `reconcileCommand`, `prune` and `startUsePrevious` were walked with an npm copy as active and as previous copy. All go through `copyExists` or `runArgv`, so `earlierEntry` is enough. |

## Spine Inventory Verdict

| Spine ID | Scope | Readable? | Narrative Clear? | Facade Vs Governing Owner Clear? | Main Domain Subject Naming Clear? | One Owner Per Node, In Call Order? | Off-Spine Concerns Stay Off? | Secondary Spine Attached? | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |
| DS-002 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass (its error path: AR-001) |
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
| Address of xAI's feed | Pass | Pass | Pass | Pass | One file, two readers |

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds Against The Code? | Problem It Causes, If Any |
| --- | --- | --- | --- | --- |
| Feed address | Grok strategy, catalog | One owner | Pass | - |
| Installing in the image and on the node | Dockerfile, catalog | Separate owners | Pass | A test compares the addresses |

## Dependency Graph Verdict

Module graph of the current code: `scripts/module-cycles/check.mjs`, on a clone of `1a66f6c94b` with the planned imports added. There are 76, 220 and 254 pairs at depths 1 to 3. The change adds none. The one new folder edge (`agent-runtime-installs` -> `runtime-management/grok`) lies inside a cyclic group that already exists. The new file imports nothing.

The planned graph is explicit: `Pass`. The two importers of `grok-release-feed.ts` are named, and so are the forbidden checks for a command name.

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
| All rows of the design's file mapping | Pass | Pass | Pass | Pass | AR-001 adds `runtime-process-operation.ts` |

## Subsystem / Folder / File Placement Verdict

| Path / Item | Placement Clear? | Folder Matches Owner? | Mixed-Layer Or Over-Split Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `src/runtime-management/grok/grok-release-feed.ts` | Pass | Pass | Low | Pass | - |

## Removal / Decommission Completeness Verdict

| Item / Area | Piece To Remove Named? | Replacement Clear? | Scope Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| npm source, `installEnvironment`, `.grok-home`, the Dockerfile's npm install | Pass | Pass | Pass | Pass | - |
| The rule "no start frame means manual" | Pass | Pass | Fail for the documents | Pass with a `Low` | AR-003 |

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

`Fail`. UC-002 does not hold when the download hangs, runs into the time-out or is stopped (AR-001). My other walks hold:

- **DS-003:** Grok's own prompt fails alone: the turn fails. It fails while a message waits: the message is answered, then the turn fails. Stop: interrupted.
- **DS-004:** on 2.x, `queue/changed` names the client's prompt before `auto_compact_started`, so the running prompt can carry the fact.
- **UC-003 and UC-004:** all four rows of the design's data table hold with old and new copies.

## Material Premise Validation (Only When Needed)

### `MP-001` — `A Grok download on a node hangs, or is stopped, while xAI's script runs`

- Related approved requirement or established contract: REQ-006; `RuntimeProcessOperation`'s own contract ("it always ends — on its own exit, on cancel, on its time-out or on server close"); `docs/modules/agent_runtimes.md:76-78`
- Relevant use case(s): UC-002
- Initiating basis kind: `System`
- Independent product-supported initiating trigger or applicable governing contract: the node's update pass, or the user's Update, starts a download from xAI over the node's network. The design names a failed and a cancelled download itself.
- Support evidence: UC-002 and AC-004. The time-out and the stop on server close exist in the code for this case (`agent-runtime-status-service.ts`, `close()`).
- Forward path: update pass -> `startUpdate` -> `installVersion` -> `RuntimeProcessOperation(["bash", …])` -> the script starts 8 `curl` processes -> the connection stalls or is slow -> time-out -> `stop()` signals only `bash` -> the `curl` processes keep the output pipes open -> no `close` event -> `finished` does not settle
- Lifecycle preconditions and material consequence: the row stays on "installing". Update, "Use previous version" and Grok's queue wait until the downloads end.
- Reachability: `Reachable` (measured with the real script and the real class)
- Review consequence / proportionate response: AR-001

### `MP-002` — `A node whose image has Grok 1.x runs this server`

- Related approved requirement or established contract: REQ-003, DEC-004, the system level rule
- Relevant use case(s): UC-002
- Initiating basis kind: `Operational`
- Independent product-supported initiating trigger or applicable governing contract: a container on an older image gets a server update
- Support evidence: `docker/starter/package-store.mjs:162-176`, `system-facts.mjs:18`
- Forward path: a level 4 package on a level 3 image -> `misfitReason` -> `NEEDS_NEW_IMAGE`; the server does not start. This holds for an installed and for a built-in package.
- Lifecycle preconditions and material consequence: a node that runs this server has an image with Grok 2.x. Grok 1.x is active on it only after "Use previous version".
- Reachability: `Not Reachable`
- Review consequence / proportionate response: AR-002. The design's walk and its container test start from this state.

## Unresolved Approved-Behavior Or Current-State Gaps

None beyond AR-002.

## Review Decision

`Fail`: two `Medium` findings. Both are small to correct.

## Findings

### AR-001 — The new installer does not end on its time-out or on cancel

- Type: `Design Impact`
- Severity and category: `Medium`, category 11
- Protects: UC-002, REQ-006, AC-004
- Scope status: `Within Approved Scope`
- Required update changes approved behavior: `No`
- Affected behavior: today an npm install of Grok is one process, and stopping it ends it. The design says "If the script fails or is cancelled, the owner removes the staging folder, as today".
- Concrete problem:
  - xAI's script starts 8 parallel `curl` processes and gives them no time limit. `RuntimeProcessOperation` signals only `bash`, then waits until every child has closed the output. So a stalled download is not ended by the 10-minute time-out. The Grok row stays on "installing", and Update and "Use previous version" are refused until the downloads end or the server restarts.
  - The failure text gets worse, too. The script always prints "Installing Grok …", and `describe` prefers any output over "timed out". The row would show "Installing Grok 2.0.25..." as the reason.
- Evidence: [evidence/arch-rev-001-checks.txt](evidence/arch-rev-001-checks.txt), section 1. With a time-out of 6 s and hanging downloads, the operation ended only after 46 s, when the stand-in downloads ended. After a cancel, the 8 real downloads ran on for 11.5 s. Code: `runtime-process-operation.ts` (`stop`, `close`), `runtime-package-install.ts` (`describe`).
- Material premise: MP-001
- Required update:
  1. `RuntimeProcessOperation` stays the one owner of stopping. Say in DS-002 how `stop()` ends the script and everything it started: first SIGTERM, then SIGKILL after 3 s, sent to the script's own process group. State whether this applies to every operation or only to vendor scripts, and what happens on Windows, where user installs use the same class and process groups do not exist.
  2. Say that a time-out shows as a time-out in the row.
  3. Add `runtime-process-operation.ts` to the file mapping, and a unit test with a script that leaves a background child holding the output.
- Why proportionate: it is a change of a few lines in the existing owner. With it, my same check ended after 6.0 s with no download left. Antigravity's script has the same weakness and is fixed by it as well.
- Recommended recipient: `/solution_designer`

### AR-002 — UC-002 and its container test start from a node that can't run this server

- Type: `Design Impact`
- Severity and category: `Medium`, category 1
- Protects: UC-002, REQ-003, AC-002, AC-003, AC-005, AC-007
- Scope status: `Within Approved Scope`
- Required update changes approved behavior: `No`. DEC-004 already decides the behavior; the other texts contradict it.
- Affected behavior: how a node on Grok 1.x gets 2.x, and how that is proven
- Concrete problem:
  - The container test can't run as designed. It mounts this branch's server package into `:beta`, "a real 'old node'". This branch's package needs level 4, and `:beta` provides level 3, so the image's starter refuses to start the server. AC-002, AC-005 and AC-007 rest on this test, and AC-003 partly.
  - UC-002 and REQ-003 promise "A node on 1.x goes to 2.x as a normal update, automatic when automatic updates are on". By DEC-004 that does not happen on existing nodes. They keep the old server, which reads npm, and stay on 1.x until the container is recreated. The recreated node has 2.x from its image (UC-004). The update path from 1.x runs only on a node whose user went back to 1.x, when a newer 2.x appears.
  - The notes do not record that the user was told this. They record only "through a new image and through the normal automatic update".
- Evidence: [evidence/arch-rev-001-checks.txt](evidence/arch-rev-001-checks.txt), section 2 (`it needs system level 4, this image provides 3`, `NEEDS_NEW_IMAGE`); `package-store.mjs:162-176`; design spec lines 275-276
- Material premise: MP-002
- Required update:
  1. Correct UC-002, REQ-003 and the example's title ("after an update from an old node") to the real paths: recreating the container, and the next newer version after going back. Tell the user plainly that existing nodes get 2.x only when they are recreated, and record it.
  2. Say how the container test makes its node. One way: mount a one-line level file (`4`) over `/opt/autobyteus/system-level` in `:beta`, and say what that stands for. Also check UC-004 once on an image built from this branch, with a store that holds an npm copy, because that is the path existing users will take.
  3. The other tests that mount a worktree's package into `:beta` (`running-runs-docker-node`, `github-private-repository-docker-node`, `codex-login-token-relay-docker`, and the computer tests) meet the same refusal until a level 4 image is published. Put the answer into `TESTING.md` (Docker server nodes) and into the file mapping.
- Why proportionate: only texts and one test mount change. Without them the main acceptance test stops at the start.
- Recommended recipient: `/solution_designer`

### AR-003 — The file mapping omits documents that state the replaced rules

- Type: `Design Impact` (writing)
- Severity and category: `Low`, category 10
- Protects: UC-006, UC-007
- Scope status: `Within Approved Scope`
- Required update changes approved behavior: `No`
- Concrete problem: these texts would be wrong after the change, and the mapping does not name them:
  - `docs/modules/grok_build_runtime.md:364-398`: "manual `/compact`: only `auto_compact_completed` (no start)", "A completion without a start is a manual compaction", the table's start row without a trigger, and "A cancelled manual `/compact` … records nothing"
  - `docs/modules/agent_memory.md:667`: "`auto_compact_started` for automatic compaction only"
  - the same file `grok_build_runtime.md`, "Turns Grok starts itself": it needs the failed end
  - the comments at `acp-session-update-converter.ts:160-164` and in `grok-build-compaction-status-payload.ts`
- Evidence: the lines above
- Required update: add them to the mapping
- Why proportionate: text only
- Recommended recipient: `/solution_designer`

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 8 | AR-002 |
| 2 | `Data Contract And Persisted Data` | 10 | - |
| 3 | `Data-Flow Spines` | 10 | - |
| 4 | `Boundary Encapsulation` | 10 | - |
| 5 | `Ownership Overlap And Reuse` | 10 | - |
| 6 | `Dependency Graph` | 10 | - |
| 7 | `Interface Boundaries` | 10 | - |
| 8 | `Shared Structures` | 10 | - |
| 9 | `Owner-To-File Mapping` | 10 | - |
| 10 | `Removal And Legacy` | 9.5 | AR-003 |
| 11 | `Design Walk` | 8 | AR-001 |

- Overall: **9.6 / 10**. The pass bar of 9.5 is missed in categories 1 and 11.

## Classification

`Design Impact`

## Recommended Recipient

`/solution_designer`

## Residual Risks

- **DEC-005:** the waiting message's own input record is also marked as failed, although Grok answered it (`observeTurnFailure`). A refused message in such a turn already behaves this way. I found no concrete harm.
- **UC-007 on Grok 1.x:** a `/compact` that fails there without a start frame has no trigger today. AC-010 covers only 2.x. If the running prompt decides here too, it is covered.
- **RK-001:** a signed-in turn on a node stays unproven until delivery, as the design says.
- **RK-002 / FU-001:** disk growth in `~/.grok/runtime`.

## Latest Authoritative Result

- Review Decision: `Fail`
- Material-Premise Gate: `Pass` (MP-001 reachable; MP-002 not reachable, and the design must stop starting from it)
- Score: overall `9.6/10`; category 1: 8 (AR-002); category 10: 9.5 (AR-003); category 11: 8 (AR-001)
- Notes: the four points the Solution Designer asked about: the new source and what it leaves in the store hold; `earlierEntry` holds; DEC-005 holds; the level change is right but has the consequences in AR-002.
