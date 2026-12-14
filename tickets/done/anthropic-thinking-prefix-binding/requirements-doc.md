# Requirements Document

## Document Status

- Status: `Approved`
- Current solution revision ID: SR-004
- Package identifier: `anthropic-thinking-prefix-binding`
- Request / ticket: Project Task autobyteus-102 (project_f34a9537-07d7-449a-b78f-16368f1aa619)
- Requested by: `/project_task_manager` (run `project_task_manager_5def73d0ea524e15bf96b1b228286a1b`), for the founder
- Requirements owner: Solution Designer (software engineering team)
- Date: 2026-12-14
- Approved by and reference: Solution Designer within the direction (user informed). Reference: my conversation message of 2026-12-14 announcing SR-001 approval; SR-002 approved the same way (recorded in `solution-revision-record.md` and the design handoff). The Task says "Decide the design yourselves"; no decision below needs the user except DEC-006 (release), which the user decided: SR-004, the user in my conversation on 2026-12-14 ("There should be a beta release for this ticket write in the requirement please").
- Exact approved requirements baseline / solution revision: this document at SR-004 (SR-001 baseline; SR-002 narrows REQ-002; SR-004 adds REQ-009 / AC-010 / DEC-006, a beta release, approved by the user; see `solution-revision-record.md`)
- Behavior-defining supplements and their approved versions: none

## Problem And Desired Outcome

- Problem: the native runtime keeps images in its history as file paths and re-reads them on every model request. When a file changes after the model saw it (a computer-use agent saves each screenshot to the same file), later requests send the new picture in place of the old one. On Claude, a kept thinking block after that message no longer matches its history: Anthropic rejects every following request with 400 "Invalid `signature` in `thinking` block … bound to a different conversation", and Continue fails the same way. The run is stuck until it is restored, and it fails again at the next such overwrite. Without kept thinking, the same edit silently changes what the model saw before, and the prompt cache restarts from that message.
- Affected actors: the founder's Job Application Team (computer_use_operator on claude-sonnet-5-5) and any native-runtime agent that reads images, on any provider (history truth and cache); on Anthropic also the hard failure.
- Desired outcome: the history replays exactly what the model saw. No run can stay stuck because a kept thinking block no longer matches its history, whatever the edit was. A run already stuck this way continues after the upgrade.
- Observable definition of success: the overwrite scenario (`evidence/probe-run3-overwrite-red.json`) passes on a built server with a real Claude request; a scripted test is red before and green after; a copy of the founder's stuck run continues on a scratch node.

## Stakeholders, Actors, And Outcomes

| Actor / Stakeholder | Goal Or Responsibility | Required Outcome | Important Constraint |
| --- | --- | --- | --- |
| Founder (run owner) | Long agent runs finish real work | Runs never stop for good on this error; Continue works | His run and personal data are not touched |
| Native-runtime agent | Reason over what it saw | Its earlier observations never change | — |
| Anthropic API | Enforces thinking binding | Requests keep thinking only under an unchanged prefix | Enforced by default on newer accounts |

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | System | A native-runtime agent takes an image (or audio/video) from a local file into its history: a tool result that returns an image, an attachment, an image in a message taken in mid-turn | The model sees the file → the file changes or disappears on disk → later requests of the run → each later request carries the same bytes in that message as the first time | A file too large to send inline (> 25 MB) or unreadable at intake keeps today's handling (not sent; the agent is told) | Changed | Later requests re-read the path: the new picture replaces the old; 400 under kept Anthropic thinking (Reproduced: run3; founder's run) | The history keeps the bytes the model first saw, for the life of the message in the history, also after a restart | Supported Normal Scenario: computer-use agents save screenshots to fixed paths (founder's run, rows 456/461) |
| UC-002 | System | Any request on Anthropic refused because a kept thinking block's history changed (an image, or any edit not yet known) | Refusal → the runtime drops all kept thinking from the history once (persisted) and sends again in the same turn → the turn continues | A second refusal in the same model call ends the turn with the provider's error, as today | New | No current supported behavior: the turn fails; every retry fails while the agent stays live (founder's run 13:37, 13:39) | One automatic recovery; the turn goes on; the recovery is recorded in the run's traces | Supported Normal Scenario: Anthropic's documented one-time recovery; Task "a long run must never end in a state where every request fails because of a stale thinking block" |
| UC-003 | User | The founder presses Continue, or sends a message, on a run that failed this way before the upgrade | After the upgrade the request goes through and the run continues | — | Changed | Same 400 while live; a stop and reopen recovers once (Reproduced: run3 restore step) | Continue works, with or without a restore in between | Supported: the founder's run; Task "a run already in this state should continue after the fix" |
| UC-004 | System | A restored run (server restart, stop and reopen) whose history holds images and kept thinking | Restore → first request drops kept thinking once (existing) → later requests keep new thinking | — | Passing through | `RetainedReasoningPrefixBinding` first-request strip | Same as current; pinned images restore with the run | Supported Normal Scenario |
| UC-005 | System | Compaction of a long native run (summary + kept tail) | Same as current; images in the kept tail stay pinned; pinned images dropped from the history are cleaned up | — | Passing through | autobyteus-90 behavior | Same as current | Supported |
| UC-006 | System | A request fails for another reason after an image input was taken in (the rollback drops the input's media) | Same as current | — | Passing through | `LlmRequestRecoveryBoundary.restore` drop | Same as current | Supported |
| UC-007 | System | Messages waiting in the intake are taken in at the next request (autobyteus-90) | Same as current, their images pinned | — | Passing through | assembler inputs | Same as current | Supported |
| UC-008 | User | Runtime switch into or out of the native runtime | Same as current | — | Passing through | switch builds a new history; first request binds | Same as current | Supported |
| UC-009 | System | Native runtime on other providers (OpenAI, Gemini, DeepSeek, …) reading images | Same requests as today, except that an earlier image keeps its first bytes | — | Changed (by UC-001 only) | Re-read per request | Pinned like UC-001; no other change | Supported |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence, Or What Would Settle It |
| --- | --- | --- | --- |
| An image given as a remote `http(s)` URL whose content changes later | Unclear | Not observed on this node; pinning would download at intake (new network failure mode). UC-002 still prevents a stuck run | FU candidate if observed |
| The model wants to see the current content of an old path | Technically Possible but Unsupported | A new observation is a new tool call (read_file again); history is a record, not a live view | — |

## Scope Guardrail (Mandatory)

### In Scope

UC-001, UC-002, UC-003, UC-009, and keeping UC-004..UC-008 unchanged. Correcting project rule-file or doc sentences this change makes wrong (founder, 2026-12-07). A beta release that carries this fix (REQ-009, DEC-006; the user, 2026-12-14). This replaces the Task's "No release in this Task".

### Out Of Scope

- autobyteus-83 (turn-failure card, Continue after a switch), autobyteus-44 (runtime switch reliability), autobyteus-92 (the renderer repeats the assistant's text in the tool-result turn).
- Remote URL media pinning (see Rejected).
- The Codex and Claude Agent SDK runtimes: their histories are kept by the provider's own client, not re-read by us.
- Using or changing the founder's live run.

### Non-Goals

- Choosing per-model thinking settings or effort.
- Pinning images in histories written before the upgrade (their original bytes are gone); UC-003 covers those runs.

### Preserved Behavior Boundary

UC-004..UC-008; append-only history (prompt caching, anthropic-prompt-caching ticket); the size-refusal path (DS-005 of autobyteus-90); the restore's first-request strip.

### Prerequisites

None.

### Review Authority

- Every blocking `Design Impact` or implementation-correction finding must cite an approved requirement, acceptance criterion, or use-case ID that it protects.
- A finding that would introduce new product behavior, policy, threat model, migration obligation, compatibility promise, or operational contract is a `Requirement Gap`; it requires explicit user approval before becoming authoritative.
- An adjacent concern outside the approved boundary may be recorded as a non-blocking risk, recommendation, or follow-up.
- A downstream reviewer comment does not amend this requirements basis.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Priority | Rationale | Feasibility Evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | When the native runtime takes a local media file (image, audio, video) into a run's history, the history keeps that file's content as it was at that moment. Every later request of the run, also after a restore, sends those bytes for that message, whatever happens to the original file. | UC-001, UC-009, UC-004, UC-007 | Must | Root cause; history truth; prompt cache | `N/A` (local file copy) | Task step 2; run3 |
| REQ-002 | Media that today is not sent inline because of the file itself (over 25 MB, or unreadable) keeps today's handling and is not copied. Media the current model does not accept is still kept (pinned) in the history and, as today, left out of each request for that model (SR-002). | UC-001 | Must | No change to size/capability rules; the history is model-neutral (a later model of the run may accept it) | N/A | media-input-sanitizer (per request, on a copy) |
| REQ-003 | When an Anthropic request is refused because a kept thinking block no longer matches its history, the runtime removes all kept prefix-bound reasoning from the history once (persisted), records the recovery in the run's traces, and sends the request again in the same turn. A second such refusal in the same model call ends the turn with the provider's error as today. | UC-002, UC-003 | Must | The class: no run stays stuck, whatever the edit | Strip-all accepted by the API: prompt-caching probe P3, run3 restore step | Task step 2 |
| REQ-004 | A run that failed this way before the upgrade continues on Continue or a new message after the upgrade, with no manual repair. | UC-003 | Must | The founder's run | REQ-003 + restore strip | Task step 2 |
| REQ-005 | Pinned media takes disk space only while a message in the run's history (or the request being retried) still refers to it, and it is removed with the run. | UC-001, UC-005 | Must | Long runs; disk | N/A | QR-001 |
| REQ-006 | Pinned media stays on this node: memory sync does not export it (today screenshots are not synced, only their paths). | UC-001 | Must | No new exposure of personal screenshots | N/A | DEC-004 |
| REQ-007 | Histories written before the upgrade load and run unchanged (their media paths stay as they are). | UC-003, UC-004 | Must | Data continuity | N/A | — |
| REQ-008 | UC-004..UC-008 behave as today, also on other providers of the native runtime. | UC-004..UC-009 | Must | autobyteus-68 lesson | N/A | Task step 3 |
| REQ-009 | After the fix is merged on `origin/personal`, a beta release (`vX.Y.Z-beta.N`, the next unused beta number per `RELEASE.md`) is cut from the merged state that contains it, following `RELEASE.md` (checks before tagging, cutting the release, watching the rollout). | UC-001..UC-003 | Must | The founder's node gets the fix through the beta channel | `RELEASE.md` Release Decision, Cutting The Release | The user, 2026-12-14 (DEC-006) |

## Acceptance Criteria

| AC ID | Requirement IDs | Use-Case IDs | Preconditions / Trigger | Observable Expected Outcome | Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | UC-001 | A run takes in a screenshot from path P; P is overwritten; another request follows | The second request carries the first bytes for the earlier message; the new screenshot appears only in its own new message | — | Unit test with a fake SDK, red on the base and green after; live probe (`probes/turn-replay-probe.ts`, overwrite task) on claude-sonnet-5-5: no 400 over 8 steps |
| AC-002 | REQ-001 | UC-004 | AC-001's run is restored (new memory manager from the snapshot) | The earlier message still carries the first bytes | — | Unit test |
| AC-003 | REQ-003 | UC-002 | A request is refused with the binding 400 (fake or real) | Kept thinking removed once and persisted; one trace records the recovery; the same turn resends and continues | A second binding refusal in the same call: the turn fails with the provider's message | Unit tests on the classifier (the observed texts) and the loop; live: the overwrite probe on the base code with only REQ-003 active continues |
| AC-004 | REQ-004 | UC-003 | A COPY of the founder's run's stored memory on a scratch node built from the fix; Continue | The request reaches Claude and is accepted (no 400) | — | Scratch node per DEC-005; evidence holds only status, ids, counts |
| AC-005 | REQ-002 | UC-001 | An over-25 MB or unreadable image at intake | Same diagnostics and omission as today; nothing copied | — | Unit test |
| AC-006 | REQ-005 | UC-005 | A compaction removes messages whose pinned media no other message uses; a run is deleted | The unused pinned files are gone; the run's folder is removed with the run | A file still used by a kept message stays | Unit tests |
| AC-007 | REQ-006 | UC-001 | Memory sync scans a run with pinned media | The pinned media is not in the export list | — | Server unit test on the scanner/path policy |
| AC-008 | REQ-007 | UC-003, UC-004 | A snapshot written by the base code with workspace image paths | Loads and runs; its paths unchanged | — | Unit test with a base-format snapshot |
| AC-009 | REQ-008 | UC-004..UC-009 | Existing suites for compaction, intake, request recovery, runtime switch, restore, other providers' renderers | Pass unchanged (or updated only where AC-001 intends) | — | The suites TESTING.md names for these areas; one live non-Anthropic image request |
| AC-010 | REQ-009 | UC-001..UC-003 | The fix is merged on `origin/personal` | A beta tag `vX.Y.Z-beta.N` exists on a commit that contains the fix's merge; its GitHub pre-release and release pipelines finished as `RELEASE.md` § Watching The Rollout requires | A failed pipeline is handled per `RELEASE.md` § Recovery before the ticket is reported done | Delivery engineer's release/deployment report: tag, commit, pre-release and pipeline results |

## UI, Interaction, And Experience Requirements

- Applicable: `No`. N/A — not applicable for all Product design fields. (The recovery of UC-002 is not shown as an error; the turn continues.)

## Quality And Non-Functional Requirements

| Quality ID | Related IDs | Area | Measurable Requirement Or Constraint | Conditions / Scope | Verification Intent |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-005, AC-006 | Operability | A run's pinned media is at most the media its current history (plus an open request rollback) refers to | Long runs with compaction | Unit test |
| QR-002 | REQ-001 | Performance | Intake adds at most one local file copy per media item (identical content stored once) | Per accepted input | Unit test / review |
| QR-003 | REQ-006 | Privacy | No pinned media leaves the node through memory sync | All runs | AC-007 |

## Data Continuity And Acceptable Loss

- Persisted or external data affected: `Yes` (new files in run memory folders; snapshot paths of new messages point at them).
- Must be preserved: every existing snapshot and its media paths; runs restore as today.
- Acceptable: images in histories written before the upgrade keep pointing at their original paths (whatever is there now).
- Privacy: pinned media stays in the run's own folder on this node and goes away with the run.

## External Contracts And Dependencies

| Contract / Dependency | Required Behavior Or Constraint | Evidence / Authority | Uncertainty Or Risk |
| --- | --- | --- | --- |
| Anthropic thinking binding | Kept thinking only under an unchanged prefix; strip-all is accepted as recovery | investigation notes (External Contracts) | Error wording may change (R-001) |

## Supplemental Artifacts

| Artifact Path | Purpose | Related IDs | Status | Approval Applicability |
| --- | --- | --- | --- | --- |
| `probes/turn-replay-probe.ts`, `evidence/probe-run3-overwrite-red.json`, `evidence/probe-run2-no-overwrite-green.json` | Reproduction and control | AC-001, AC-003 | Complete | Evidence only |

## Assumptions

| Assumption ID | Assumption | Why It Is Necessary | Validation Plan / Owner | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | The founder's node is upgraded by a server restart, which restores every live run | REQ-004 also holds through the restore strip | Starter log 11:18 shows the update restart and the restore | Confirmed |

## Decisions

| Decision ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Decision Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | Fix at the root (pin media) or only recover on the refusal? | A computer-use agent reuses screenshot paths routinely | (a) recover only; (b) pin only; (c) both | Recovery alone makes "strip everything and restart the cache" a steady state on every path reuse, which Anthropic warns against, and the model's earlier observations would still change silently on every provider. Pinning alone leaves any other unknown edit able to strand a run. **Both** (REQ-001 + REQ-003) | Solution Designer | Decided |
| DEC-002 | Use Anthropic's `drop_block` beta setting instead of our own recovery? | The Task suggests it as an option | drop_block needs the beta header and a `thinking` object on every request (the product sends none for sonnet-5-5 by default), drops silently (hides our bugs), is not available through every Anthropic-compatible endpoint; the prompt-caching ticket rejected it for these reasons | Keep our own classified, recorded, one-time recovery; it is provider-neutral in memory and visible in traces. Do not use drop_block | Solution Designer | Decided |
| DEC-003 | Which media is pinned? | Scope | Local files (observed); remote URLs (not observed, network at intake) | Local files only; remote URLs stay as today and are covered by REQ-003 | Solution Designer | Decided |
| DEC-004 | Do pinned copies sync to the memory hub? | Screenshots can hold personal data; today only paths are synced | Sync them (a restored copy elsewhere would show images) vs keep them local | Keep today's exposure: not synced. A run copied to another node shows the old paths, as today | Solution Designer | Decided |
| DEC-007 | Evidence for AC-009's "one live non-Anthropic image request" (API/E2E round 1 request, 2026-12-14) | The test vault holds only an Anthropic key; no other native-capable key may be used | (1) built-server emulation: a native run on a custom OpenAI-compatible provider pointed at a test-owned endpoint on 127.0.0.1 records what the real OpenAI chat renderer sends; (2) the user adds a real key; (3) accept as unverified | **(1), and the real provider's acceptance is an `Accepted Unverified Risk`.** The emulation proves the non-Anthropic bytes on the wire (the pinned path is read; the earlier image keeps its first bytes after the file is overwritten). A real provider's acceptance is unchanged by this ticket: the request shape (base64 part, mime from the lower-case extension) is untouched, and the only renderer change is dropping one `await`. Low risk; no key requested | Solution Designer (evidence decision within the direction; user informed 2026-12-14) | Decided |
| DEC-006 | Release this fix in this ticket? | The Task said "No release in this Task: tell the manager the commit and the first beta that will carry it" | No release (finalize only) vs. a beta vs. a stable | **Beta**, cut by the delivery engineer after the merge (REQ-009) | User (2026-12-14, my conversation) | Decided |
| DEC-005 | How to prove AC-004 on a copy of the founder's run safely? | The copy is a computer-use operator in the middle of a real job application; a continued copy could act on the real machine (browser, desktop, files) | Copy the run's memory (and its team record) into a scratch data dir; scratch server built from the fix; tools must not run: start with tool approval required (or deny every tool call) so the first request proves acceptance and nothing executes; stop right after. No content goes into evidence | Required as stated; the API/E2E engineer arranges it | Solution Designer | Decided |

## Traceability

| Requirement ID | Use-Case IDs | Acceptance-Criteria IDs | Supplemental Evidence |
| --- | --- | --- | --- |
| REQ-001 | UC-001, UC-004, UC-007, UC-009 | AC-001, AC-002 | run3 |
| REQ-002 | UC-001 | AC-005 | — |
| REQ-003 | UC-002, UC-003 | AC-003 | run3 restore step |
| REQ-004 | UC-003 | AC-004 | — |
| REQ-005 | UC-001, UC-005 | AC-006 | — |
| REQ-006 | UC-001 | AC-007 | — |
| REQ-007 | UC-003, UC-004 | AC-008 | — |
| REQ-008 | UC-004..UC-009 | AC-009 | — |
| REQ-009 | UC-001..UC-003 | AC-010 | `RELEASE.md` |

## Architecture Phase Input

- Approved use cases: UC-001..UC-009.
- Constraints: append-only history; the request boundary order of autobyteus-90 (prepare → compaction → intake → assemble); rollback semantics; restore strip; memory sync exposure.
- Deferred to design: where pinning happens and who owns the pinned files; the trace and loop shape of the recovery; cleanup triggers.
- Technical facts to verify: every writer of media into the working context; every reader of media paths; run deletion and run-copy paths; doc/rule sentences about image re-reading.
- Known risks: R-001 (error wording), R-002 (storage).

## Readiness Check

### Content Ready For Approval

- Every use case listed with status, current and desired behavior: `Yes`
- Scope and non-goals are clear: `Yes`
- Requirements and acceptance criteria are testable and traceable: `Yes`
- Each use case has a supported scenario basis; rejected scenarios recorded: `Yes`
- Product design and supplemental evidence integrated: `N/A`
- UI/UX approval basis: `N/A`
- Material assumptions and decisions visible with reasoning: `Yes`
- Content ready for approval: `Yes`
- Remaining content blocker: none

### Approved Basis Ready For Design

- Approval recorded: `Yes` (Solution Designer within the direction; user informed in my conversation, 2026-12-14)
- Exact requirements and supplement approval basis recorded: `Yes` (SR-004)
- Approved requirements package ready for architecture design: `Yes`
- Remaining blocker: none
