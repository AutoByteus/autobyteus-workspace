# Implementation Handoff — message-sender-677 (autobyteus-677)

## Upstream Artifact Package

Paths are relative to `<worktree>/tickets/in-progress/message-sender-677`.

- Upstream review applicability and handoff-rule result: Large / High, so independent architecture review was selected (ARCH-REV-002, Pass). Implementation goes to `/code_reviewer`.
- Requirements doc: `requirements-doc.md` (SR-003, Approved; REQ-004 and DEC-002 by the founder).
- Investigation notes: `investigation-notes.md`.
- Solution revision record: `solution-revision-record.md` (SR-001 … SR-003).
- Design spec (required on every route): `design-spec.md` (SR-003; the editorial wording fix is commit `61c41d40d2`).
- Supplemental task artifacts: none.
- Design review report: `design-review-report.md` (ARCH-REV-002, Pass; N-2 … N-6 for implementation).
- Architecture review revision record: `architecture-review-revision-record.md`.
- Triggering rework report, revision record, or evidence, when applicable: N/A (initial).

## Current Implementation Summary

- Implementation cycle: `Rework` (IR-002, Local Fix CR-001 from CRR-002; IR-001 is the initial baseline).
- Implementation revision record: `implementation-revision-record.md`.
- Current implementation revision ID: `IR-002`.
- Related solution revision IDs: SR-001, SR-002, SR-003.
- Related architecture-review revision IDs: ARCH-REV-001, ARCH-REV-002.
- Related code-review revision IDs: CRR-001 (Pass), CRR-002 (failure-origin review of API/E2E F-1: CR-001, Local Fix).
- Related API/E2E revision IDs: API/E2E round 1 on IR-001 (Fail on F-1; `ddfbcdad91`).
- Related delivery revision IDs: N/A.
- Triggering finding IDs: CR-001 (IR-002). IR-001 applied ARCH-REV-002 notes N-2 … N-6.

A row says "You" and shows the person's picture only for a message this node's person wrote.

- **Delegation work packet.** It is presented as a "New task" notice (`system.task_delegation`) on every run kind, live and read back. The agent still reads the packet unchanged.
- **Peer owner's message.** A message another node's owner writes into a run here carries its node (`peer_owner_node` / `peerOwnerNode` / `sender_peer_node`). Its row shows "Owner of node <name>" with the default icon.
- **Stored runs.** Runs stored before this change are converted once at startup by `20261130_message_sender_marks`, with a copy of each file, deleted once the file verifies.

Commits on `codex/message-sender-677` (base `origin/personal` @ `a6fbab07eb`; design `bea44edeca`, `61c41d40d2`):

| Commit | What |
| --- | --- |
| `31475fac2b` | Server S-1 … S-5, S-7 and contracts (with dist): packet marking, `postAsNotice`, Team post options, recording, member adapter, peer owner marks, pending entries, replay |
| `9b1991be88` | Web W-1, W-2: "New task" label, "Owner of node <name>" rows on every path, browse pages, the phone demo |
| `2364d6ca8f` | S-6: the migration, its frozen shapes, fixtures and specs, registry entry |
| `15cf083fe1` | The built-server E2E (MS-E2E-001 … 004); the migration's byte pre-check |
| `03f263d9d4` | Docs and the rendered probe |
| `67f9349d08` | Dependent contract dist (collaboration stream), the earlier migrations' pinned lists, a demo type fix |
| `4e8f1d9fbf` | This handoff, the revision record, the migration checklist, follow-ups and the evidence |
| (IR-002) | CR-001: `peerOwnerNode` absent, not `null`, in native ingestion's options for this node's person; IMP-08 |

## Routing Classification (Mandatory)

- Task size: `Large`.
- Architecture risk: `High`.
- Design classification section / evidence reference: `design-spec.md` "Task Size And Architectural Risk".
- Classification confirmed or changed: `Confirmed`.
- Evidence and rationale for confirmation or change:
  - inputs are recorded and streamed differently on every runtime and stream kind;
  - three contract packages changed (tracked dist);
  - a registered migration rewrites stored traces.
- Selected route: `Code Review`.
- Lightweight implementation self-review completed for the direct route: `Not Applicable`.
- New design impact or escalation trigger: `None`.
  - **Trigger 1 did not fire:** no runtime records its input outside the two recording paths (native `MemoryIngestInputProcessor`, external `RuntimeMemoryEventAccumulator`).
  - **Trigger 2 did not fire:** every stream kind shows the notice once forwarded (the run's own stream; Team and Org through the member adapter's run-event path). Two choices below needed their own decision; both are recorded in Deviations for review.

## Reviewed Behavior Implementation Trace

| Behavior ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| S-1 | The packet is `present_as_notice` from `system.task_delegation`, with its own `message_id`; the delegation key and its helpers go | `task-execution-input.ts` (`buildTaskAssigneeWorkPacket`), `system-task-notification-senders.ts` (`TASK_DELEGATION_NOTICE_SENDER_ID`); `events/task-system-input-presentation.ts` deleted | Text unchanged (MS-E2E-001: the model's user message equals the recorded notice's content); the suppression key stays (native would emit its own notice otherwise) |
| S-2 | `postAsNotice(post, message)` publishes the notice once forwarded; Team/Org members through `post_message` with post options; usage-limit switch adopts it (N-2) | `agent-execution/input/post-as-notice.ts` (`presentAsNoticePostOptions`, `postAsNotice`); `agent-execution/services/run-notice-publication.ts` (`publishRunNotice`, `runNoticePublisher`; `showNotice` in `run-events-composition.ts` now calls it); `standalone-root-message-delivery.ts` (`postWorkPacket`); `team-run-message-delivery.ts` (`TeamMemberPost`, `postWorkPacket`); `root-team-run.ts` (the two lambdas use `executeAgentCommand` `post_message` with `postOptions`); `usage-limit-switch-listener.ts` | Org units reuse the standalone and Team roots. Signature deviation below |
| S-3 | The notice is recorded (external allow-list); native records present-as-notice inputs as notices | `runtime-memory-event-accumulator.ts` (`RECORDED_SYSTEM_NOTICE_SENDER_IDS`) | MS-E2E-001/002 traces: one notice trace, no user trace |
| S-4 | No delegation branch; a present-as-notice member input is not published; a peer owner's input carries `sender_peer_node` | `collaboration-agent-presentation-event-adapter.ts`; `member-input-presentation-event-builder.ts`; `team-member-input-event-builder.ts`; `live-agent-org-container.ts` (same rule on the Org direct-agent path); presentation/Team-stream projectors | The dead `receivedAtOf` helper removed |
| S-5 | `peer_owner { node_name }`; both recorders write `peer_owner_node` | `autobyteus-ts/agent/message/peer-owner-metadata.ts`; `run-agent-access.ts` (`remoteOwnerUserMessage`); `raw-trace-item.ts`, `raw-trace-ingestion.ts`, `memory-manager.ts`, `memory-ingest-input-processor.ts` (native); `external-runtime-memory-writer.ts`, `memory-recording-models.ts`, accumulator (external); replay: `raw-trace-record-normalizer.ts`, `models.ts`, `raw-trace-to-historical-replay-events.ts`, `historical-replay-event-types.ts`, `historical-replay-events-to-conversation.ts`, `run-projection-types.ts`; browse pages: `event-monitor-active-trace-page-*.ts`, GraphQL `EventMonitorUserVisual.peerOwnerNode` | The heading text stays (the agent reads it) |
| S-6 | One-time registered migration | `app-data-migrations/migrations/message-sender-marks/` (4 files + predecessors), registry entry last | `migration-checklist.md`; N-3 … N-6 below |
| S-7 | Pending entry `sender_peer_node` | `agent-input-state-dto.ts` (contracts); `agent-run-input-admission-state.ts` (`pendingSnapshot`) | MS-E2E-003: beta's live pending entry names alpha |
| W-1 | "New task" (en, zh-CN) | `SystemTaskNotificationSegment.vue`; `localization/messages/{en,zh-CN}/workspace.ts` | Team/Org notices now keep their `sender_id` (`teamStreamDtoAdapters.ts`; contracts) |
| W-2 | "Owner of node <name>" with the default icon; the picture and "You" only for the person's own, on runs of this node | `types/conversation.ts` (`peerOwnerNode`); `userMessageProjection.ts`, `userMessagePayloadTypes.ts`, `teamStreamDtoAdapters.ts`, `runProjectionConversation.ts`, `eventMonitorActiveTraceBrowsePresentation.ts`, `runHistoryQueries.ts`; `UserMessage.vue`; `AgentEventMonitor.vue` → `AgentConversationFeed.vue` → `EventMonitorLatestRow.vue` (`peerRun`) | Phone demo: delegated runs open with their packet as a notice (`demo/world/conversations.ts`) |
| REQ-005 | 674's privacy and architecture test | unchanged | 674's E2E folder in IMP-07 |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`.

## Key Files Or Areas

- Server: `agent-execution/input/post-as-notice.ts`, `agent-execution/services/run-notice-publication.ts`, the two deliveries, the member adapter, the recorders, replay.
- Server migration: `app-data-migrations/migrations/message-sender-marks/`.
- `autobyteus-ts`: `agent/message/peer-owner-metadata.ts`, the raw trace model and native ingestion.
- Contracts: agent-presentation (pending entry, member input, the system notice's sender), team-stream (member input), plus the collaboration-stream dist that inlines them.
- Web: `UserMessage.vue`, the feed chain, the stream adapters, read-back and browse, the notice label.

## Important Assumptions

- A paired peer may post owner messages only into a run linked to it (beta refused an unlinked run: "that run is not linked with the sender"). The two-node E2E and the probe therefore use alpha's delegation to beta, then alpha's owner's message.
- Memory Sync's `memory/imports/` is another node's mirror; that node converts its own runs and syncs them, so the migration leaves the mirror alone.

## Known Risks

- **The live Team/Org notice frame is proven by unit specs, not by the E2E.** The E2E opens the delegated run's or Team's stream only after the delegation, because the run does not exist before. The member adapter publishes the run event as `SYSTEM_TASK_NOTIFICATION` with its `sender_id`: `message-sender-runtime-marks.test.ts`, plus `messageSenderMarks.spec.ts` for the web adapter. On read-back the E2E and the probe show the notice.
- **A run another node runs keeps its rows as before.** Its marks name that node's peers, so this window's owner's own message there still shows "You" (see Deviations).
- **Startup cost on founder-size data:** about 22 s once, warm cache (IMP-05); cold cache was not measured.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: one mechanism (`present_as_notice`) replaces the delegation-only key; a structured sender for peer owners.
- Reviewed root-cause classification: the delegation mark had one live reader; recorded and standalone paths treated the packet as the person's.
- Reviewed refactor decision: `Refactor Needed Now`. The delegation key, its helpers and the adapter branch were removed.
- Implementation matched the reviewed assessment: `Yes`.
- If challenged, routed as `Design Impact`: `N/A`.
- Evidence / notes: the deleted module had two importers, both changed. `rg` finds no `task_delegation_system_task_notification` in `src/`; the migration's fixtures and README name it as a released field.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`. The runtime has no old-shape rule; old data is converted by the migration.
- Legacy old-behavior retained in scope: `No`.
- Dead code in the touched files and modules removed: `Yes`:
  - `task-system-input-presentation.ts`;
  - the adapter's `receivedAtOf`;
  - the 674-probe helpers copied into the new probe and not used there.
- Dead code found elsewhere, added to `follow-ups.md`: none. FU-001 is a gap, not dead code.
- Shared structures remain tight: `Yes`. `peerOwnerNode` / `sender_peer_node` / `peer_owner_node` each have one meaning.
- Canonical shared design guidance was reapplied during implementation: `Yes`.
- Deviations from a design principle decided during implementation, each with the principle and why the reason holds:
  1. **`postAsNotice(post, message, publish)`, not `postAsNotice(post, message)`.** The lifecycle observer carries no run, so the helper needs a way to publish into the target run. `publish` is that run's publisher: `runNoticePublisher(agentRunId)` over `publishRunNotice`, the same lookup `showNotice` used, moved into `agent-execution`; `showNotice` now calls it. The options builder (`presentAsNoticePostOptions`) is exported too, because the usage-limit switch posts through the root's switch, not a post function (N-2). One rule for "show once forwarded", no second copy.
  2. **System notices on Team and Org streams carry `sender_id`.** Contract: optional `sender_id` on the system sender. The design's data contract says the live notice carries `sender_id: "system.task_delegation"` on every stream kind, but the presentation contract had no field for it: a Team notice reached the web as `sender_id: 'system'` ("Platform notice"). Other platform notices in Team and Org members now get their labels live too (the labels they already got on reload). Please confirm this is acceptable under "existing platform notices preserved".
  3. **On a run another node runs, the web ignores `peerOwnerNode` (`peerRun`).** When this window's owner views a peer run, the remote node marks the owner's own message with the owner's node. Showing that mark would call the owner "Owner of node <own node>". The design's walks cover runs here; a peer run's view stays as before (674's scoping of the picture). Recorded for review.
  4. **`released-migration-order.json` is not edited** (N-6 asked to place the migration last there). The guideline and the order test say the release script records it (`migrations:record-released`). The registry entry is last, and the order test passes.
  5. **The Org direct-agent path also skips a present-as-notice input as member input** (`live-agent-org-container.ts`): the same S-4 rule on the third publisher of member input.
- Changed source implementation files stayed within size guardrails: `Yes`. `agent-run-input-admission-state.ts` went from 462 to 465 effective lines; `root-team-run.ts` stayed at 498.

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Migration Required` (DEC-002, the founder).
- Design-spec decision reference: S-6; ARCH-REV-002 N-3 … N-6.
- Implementation follows the approved decision without an unapproved migration or version-specific runtime fallback: `Yes`.
- Migration implementation and focused checks: `migration-checklist.md` (guideline §2 answered). Specs: 7 cases. MS-E2E-004: startup on a built node, then a second startup. IMP-05: cost.
  - **N-3:** the atomic writer is the commit; a converted file is recognized as current; a leftover copy is never restored; the backup folder is removed; no journal.
  - **N-4:** an unparseable file is preserved and counted (`SUCCEEDED_WITH_WARNINGS`); only a failed rewrite or re-read is `FAILED`.
  - **N-5:** frozen matchers; no current builder imported by the migration or its specs; the fixtures were generated once; the near miss stays `user`.
  - **N-6:** active and archived files at any depth; last in the registry; checklist answered; cost measured on synthetic data.
- Deviation from the reviewed transition decision: `None` (see deviation 4 about the released-order file).

## Environment Or Dependency Notes

- Run tests with `env -i PATH HOME TMPDIR USER`.
- Built-server E2E: `pnpm -C autobyteus-server-ts build` first.
- Probe: also `pnpm -C autobyteus-web build:mobile-web`.
- The touched E2E folders use the scripted AGY CLI: `RUN_AGY_FAILURE_E2E=1 ANTIGRAVITY_CLI_COMMAND=<worktree>/autobyteus-server-ts/tests/fixtures/agy-failure-cli.mjs`.

## Checks Run

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | New and changed specs: server `message-sender-runtime-marks`, `message-sender-recording`, the migration spec; `autobyteus-ts` `present-as-notice-memory`; web `AgentEventMonitor.messageSender`, `messageSenderMarks`, `SystemTaskNotificationSegment`, settings/demo | `67f9349d08` | darwin-arm64, node 22 | the units above | S-1…S-7, W-1, W-2 | Pass | `evidence/implementation/IMP-01-specs.md` | counts per suite |
| IMP-02 | Red on base: the new specs against the base sources | sources at `bea44edeca`, specs at HEAD | same | as IMP-01 | as IMP-01 | Red as expected (server 3 files fail, `autobyteus-ts` fails to load, web 9 of 36 fail) | `evidence/implementation/IMP-02-red-on-base.md`, `IMP-02/` | the failing assertions |
| IMP-03 | Full suites and checks (server unit, integration, `autobyteus-ts` unit and tsc, web nuxt and electron, both typechecks, guards, audit, codegen, `check:contract-dist`, demo build) | `67f9349d08` | same | whole repo | all | Pass (`tracked-imports` timed out under load and two web flakes, each green alone) | `evidence/implementation/IMP-03-checks.md`, `IMP-03/` | totals |
| IMP-04 | Built-server E2E `tests/e2e/agent-collaboration/message-sender-built-server.e2e.test.ts` | `15cf083fe1` (titles at `03f263d9d4`) | same | delivery → recording → replay; two nodes; startup migration | AC-001, AC-003, AC-004 | Pass 4/4 | `IMP-04/message-sender-built-server.json`, `IMP-04-built-server-e2e.md` | the receipt's records |
| IMP-05 | Migration cost on a synthetic founder-size root | `15cf083fe1` dist | same | the migration | AC-004 (§9) | 21.6 s first, 15.3 s retry | `IMP-05-migration-cost.txt`, `.mjs` | `"firstConversion"` |
| IMP-06 | Rendered probe `autobyteus-web/tests/e2e/message-sender-probe.mjs` | `03f263d9d4` | two built nodes, `nuxt dev`, phone bundle, headless Chrome | the rows, desktop and phone | AC-001, AC-002, AC-003 | Pass 4/4 | `IMP-06/` (9 screenshots, `evidence.json`), `IMP-06-probe.md` | the screenshots named there |
| IMP-07 | Touched E2E folders (person-profile, agent-collaboration, app-data-migrations, run-events, remote-collaboration, projects, agent-team-runs, agent-org-runs) | `67f9349d08` | same, scripted AGY CLI | as named | AC-005 and regressions | Pass for 677 (326 passed); 7 Org failures that fail identically on base `a6fbab07eb` | `IMP-07-e2e-folders.md`, `IMP-07/` | `Tests 7 failed \| 326 passed \| 24 skipped (357)`; base: `Tests 7 failed \| 20 passed \| 3 skipped (30)` |

| IMP-08 | IR-002 (CR-001): `pnpm -C autobyteus-ts test` (unit and integration) after the fix; the golden test before it | IR-002 commit (on `c6e56b54f6`) | darwin-arm64, node 22 | native ingestion (`memory-ingest-input-processor.ts`) | S-5, CR-001 | Pass: 403 files, 2511 tests (golden 12/12); before the fix 12/12 golden failed; `tsc` exit 0 | `IMP-08/green-autobyteus-ts-full.txt`, `IMP-08/red-golden.log` | `Tests  2511 passed \| 111 skipped (2622)`; red: `"peerOwnerNode": null` |

- Not run, and why: cold-cache migration cost (macOS page cache cannot be dropped without sudo); real user data (never used).
- Base condition found: seven Org-root E2E tests fail on `origin/personal` too (IMP-07): `no member at /ceo_agent`, "a released Org tree that was not converted", and others. Another agent's test-maintenance worktree may already own these; they are not 677's.

## Frontend Rendered-Result Check (When Applicable)

- **Affected surfaces / journeys:** the conversation of a delegated agent run, of a delegated Team's coordinator, and of a run a peer delegated, with its owner's message; desktop and phone; live and after a reload.
- **Approved references:** REQ-001 … REQ-003, AC-001 … AC-003, W-1, W-2.
- **Existing components reviewed:** the 585 notice row (`SystemTaskNotificationSegment.vue`), 674's `PersonAvatar`, the feed chain.
- **Rendered surface used:** two built nodes, `nuxt dev` (1440×900), and the phone bundle at 390×844 (the 674 probe stack).
- **States inspected:**
  - a "New task" notice row (info icon, label, the packet text);
  - the person's own message with the picture and "You" (36 / 22 px);
  - the peer owner's message: default icon; "Owner of node alpha" as its name, and on the phone as its speaker line;
  - each after a page reload.
- **Issues found and corrected:** none in the product. The probe's first run selected the lead's run (its own message also held the marker); the fixed probe selects the delegated runs.
- **Evidence and remaining limitations:** IMP-06. The desktop shows no speaker line by design, so "Owner of node alpha" is the accessible name there and the heading text is visible. A Team member's peer owner row was not rendered (the E2E covers it).

## Downstream Coverage Hints / Suggested Scenarios

- An Org-hosted Team or Org agent unit receiving a delegation: the same command path; walked, not rendered.
- A peer owner's message to an Org unit (`commandAgentUnit`): the same builders.
- The usage-limit switch on a Team member: the notice through the helper.
- A real upgrade from the newest beta with delegated runs stored: should show "New task" after the first start.

## API / E2E / Executable Coverage Investigation And Execution Still Required

- Independent API/E2E validation after code review, including the live Team/Org notice frame if a way to observe a run before its creation is found.
- The broader remote-collaboration and delegation suites as API/E2E chooses.
