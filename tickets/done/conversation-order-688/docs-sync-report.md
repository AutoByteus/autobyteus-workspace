# Docs Sync Report — conversation-order-688 (autobyteus-688)

Part A (finalized on `personal`, `4b36098b6c`) first, then Part B (DR-002, below).

# Part A

## Scope

- Ticket: `conversation-order-688` (autobyteus-688), Part A of two. `task_size: Medium`, `architectural_risk: Low`, route `Direct API/E2E` (architecture review, source review and test-code review: `Not Applicable`).
- Trigger: API/E2E's API-REV-001 Pass (94%) on the direct route.
- Bootstrap base reference: `origin/personal` @ `373d9e42cd` (the beta.6 release records).
- Integrated base reference used for docs sync: `origin/personal` @ `a337db18e7` (28 commits of autobyteus-685 Rounds B and C, merged as `eeaab8671b`). No file was changed by both sides; the base moved no build input (`typecheck-baseline.json` of the server did, which the typecheck rerun used). Docs edits started only after this integration.
- Post-integration verification reference: `release-deployment-report.md` § Initial Delivery Integration Refresh and `evidence/DEL-post-integration/`.
- Part B is a later package of this ticket (`handoff-part-b.md`); this report covers Part A only.

## Why Docs Were Updated

- Summary: Part A adds a test layer (the conversation order invariant), moves the run list's live activity time from the viewer's clock to the node's time, names what the stored window reads, and gives a direct `send_message_to` the one origin name every reader knows.
- Why this should live in long-lived project docs: the new layer needs its place and command in `TESTING.md`, and the stored window's contents are a rule the next change to the recorder or the reader must not guess. The ticket's implementer and API/E2E wrote both; delivery checked them against the code.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `DESIGN.md` | Project design rules | No change | No rule added. Rule 11 (no production hook only for a test) was followed: the harness drives the real recorder, reader and handlers. |
| `TESTING.md` | The new layer and its command; the base's new rules | Updated (ticket) | Row "Conversation order invariant" (`2486e69e5a`): what it plays, that it runs under `env -i` because it imports server code, that known defects are `it.fails` cases named with their finding, and `pnpm test:conversation-order`. It matches the root `package.json` script. Delivery added nothing. |
| `RELEASE.md` | Finalization and release rules | No change | Followed as written. |
| `GLOSSARY.md` | Terms | No change | No term added. |
| `autobyteus-web/docs/agent_execution_architecture.md` | § Bounded Recent Event Monitor Window (REQ-A3); the paragraph on `test-support/native-input-history` (line ~2323) | Updated (ticket) | The stored window's sentence now says it reads the runtime-switch segments, then `raw_traces_active.jsonl` (`memory-file-store.ts` `readChatRawTraces`; compaction segments are not read). Delivery checked it against `readChatRawTraces`. The `native-input-history` paragraph is about the input-history boundary only and needs no mention of the new layer. |
| `test-support/conversation-order/README.md` | The layer's own guide (ticket) | Reviewed, no change | Names the histories (H-long, H-handover, H-toolheavy, H-mixed), the real node parts and the web parts it uses. It matches `syntheticRunHistory.ts` and `conversationEntryPoints.ts`. |
| `autobyteus-web/docs/workspace_layout.md` (line 19) | The run list is "newest first by the server's last activity (`lastActivityAt`)" | No change | A-2 moves only the live frame's time to the node's time; the sentence stays true. No doc says the viewer's clock sets it. |
| `autobyteus-server-ts/docs/modules/agent_communication.md` § Sender Of An Agent-To-Agent Message (RD-004) | F-1: the direct delivery's origin name | No change | It says a `send_message_to` delivery reaches the receiver with `input_origin: inter_agent_delivery` and `sender_agent_id`. F-1 makes that true on the router's direct fallback too; before, only the cross-run path wrote it. |
| `autobyteus-server-ts/docs/modules/run_history.md` (line ~960), `autobyteus-ts/docs/agent_memory_design.md` (line ~481), `autobyteus-web/docs/chat.md` (line ~562) | Each names `inter_agent_delivery` and the stored sender | No change | The F-1 line makes the code match them. Traces stored before the fix keep no sender (REQ-A5) and these docs already say so. |
| `docs/design-cases.md` | Case record of the 674 design | No change | A record of a past case; not touched. |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `TESTING.md` | Update (implementation, `2486e69e5a`) | The "Conversation order invariant" layer row | REQ-A1 |
| `autobyteus-web/docs/agent_execution_architecture.md` | Update (implementation, REQ-A3) | What the stored window reads | REQ-A3 |
| `test-support/conversation-order/README.md` | New (implementation) | The layer's guide | REQ-A1 |

Delivery edited no long-lived doc: the three above were checked against the code and are accurate on the integrated state.

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Every way of opening a conversation must show the same rows | One synthetic history is played through every entry point; a known divergence is an `it.fails` case named with its finding (F-2, F-3, F-4), so the harness stays green and the next ticket that fixes one turns the case red until its marker is removed | `requirements-doc.md` (REQ-A1, DEC-008), `design-spec.md` | `TESTING.md`, `test-support/conversation-order/README.md` |
| What the stored window reads | The runtime-switch segments, then the active file; compaction segments are not read | `investigation-notes.md`, REQ-A3 | `agent_execution_architecture.md` |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| The viewer's clock as the run list's live activity time (`conversationMutationEffects`' `new Date()` default) | The node's time of the frame (`occurred_at`, `received_at`, `accepted_at`), or none | `agentStreamMutationEffects.ts` doc comment; the projector spec |
| The origin name `direct_inter_agent_delivery` | `inter_agent_delivery` | `global-agent-run-message-runtime-builders.ts` comment; `agent_communication.md` RD-004 (already read so) |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: verify from the evidence (done: `release-deployment-report.md` § Verification); the merge into `personal` waits for the condition of REQ-A4 (see `release-deployment-report.md` § Repository Finalization).
- Notes: no out-of-scope doc problem found; `follow-ups.md` is the Solution Designer's and is unchanged by delivery.

---

# Part B (DR-002)

## Scope

- Ticket: `conversation-order-688` (autobyteus-688), Part B, the last part. `task_size: Large`, `architectural_risk: High`; the reviewed route (architecture review ARCH-REV-001…004 Pass at 9, source review rounds 1–14 Pass at 9.4, API/E2E API-REV-002…010 Pass, test-code review CRR-009/010/016/018/019 Pass).
- Trigger: the code reviewer's handoffs of 2026-12-02 and 2026-12-03 (the last: CRR-019, `e8e815dce2`), and API/E2E's round 9 (API-REV-010), which closed delivery's own evidence request.
- Integrated base used for docs sync: `origin/personal` @ `8b912c1ee4`, merged into my delivery branch as `39aba82481`, now `c37d226ce0` after the rebuild on the ticket tip `a99c95bdff` (clean, no conflict). Docs edits started after the integration.
- Docs sync commit: `1226fc91a1`, now `b674526ea2` (on `delivery/conversation-order-688-part-b`; the base merge came after it and touches none of these files).

## Why Docs Were Updated

- Summary: Part B replaced the projection bundle with one history read. A run's stored history reaches every view as history frames in the agent stream's snapshot (`agentRunHistoryPage` for earlier turns); a Team or Org member shows from its own stream; the pending input waits in a tray; the node's time for the run list comes on `/ws/run-status`. About 33 source files, six GraphQL operations and the peer `agentProjection` chain are gone.
- The implementation engineer wrote the new sections (the web architecture doc's "Event Monitor Window And Earlier History", `run_history.md`'s "History Read", `agent_websocket_streaming_protocol.md`, `agent_streaming.md`, `chat.md`, `workspace_layout.md`). Delivery checked every long-lived doc against the integrated code for what the change made false, and fixed those passages.

## Method (so the next reader can repeat it)

1. Every deleted source file's base name, kebab-case and camelCase, searched across the long-lived docs (`*.md` outside `tickets/` and `docs/design-cases.md`): two names remained (`team-communication-message-event-processor.ts`, `memberRunStateHydration.ts`).
2. Every removed GraphQL operation name searched case-insensitively (the web's `GetFoo` and the server's `getFoo`): one remained (`GetTeamMemberRunProjection`).
3. The words that describe the removed flow (projection, hydration, replay bundle, browse) read in context against the code, and rewritten where false. Passages that are still true were left (listed below).

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `DESIGN.md` | Project design rules; the base added rule 9's third exception and a stop-rule case | No change | Part B adds no rule. Rule 9 (no compatibility between versions) is why the wire contracts change as a clean cut; the release notes say so. Rule 11 was followed (the harness drives the real recorder, reader and handlers). |
| `TESTING.md` | New layer rows, the base's rerun-by-impact rules | No change | The Part A row for the conversation order layer is still accurate. Its sentence "Known defects are `it.fails` cases named with their finding" is a convention; the harness has none now (the `KNOWN` map is empty, F-2…F-4 are ordinary cases). |
| `RELEASE.md` | Finalization, Secret Gate, SDK section the base added | No change | Followed as written; see the release/deployment report. |
| `GLOSSARY.md` | Terms | No change | No term added by the ticket. |
| `autobyteus-web/docs/agent_execution_architecture.md` | The main doc of the web conversation | Updated (ticket sections kept; delivery fixed eight passages) | Team stream recovery's replacement parts; the mounted task context and fresh Team open (`GetTeamMemberRunProjection` named; "fail-fast" projection); historical conversation content ("replay bundle", "newest 100 canonical replay events", "retain uncovered terminal native Activity"); the reasoning replay sentence; "Run Reopen Projection Hydration" (now "Run Reopen": one snapshot, one fold); the Recorded Non-Media Attachment sentence; the Thinking-block sentence. |
| `autobyteus-web/docs/agent_teams.md` | Team open and delegated-child selection | Updated | The open no longer fetches an exact member projection through `memberRunStateHydration.ts`: the focused member shows from its own stream, its Artifacts are read when the snapshot is applied, and a failed read is logged, not an open failure. Delegated-child selection commits at the stream's first snapshot (DEC-016). |
| `autobyteus-web/docs/agent_orgs.md` | Org hydration and history refresh | Updated | `agentOrgContextHydration.ts` builds the context from the execution view; members' conversations and Artifacts come from their own stream and its snapshot; "member projection requests" no longer exist. |
| `autobyteus-web/docs/agent_artifacts.md` | The artifact owners table | Updated | The row for `memberRunStateHydration.ts` (deleted) became the member file-change read on open (`agentStreamSnapshotApplication.ts` with `runFileChangeHydrationService.ts`). |
| `autobyteus-web/docs/chat.md`, `workspace_layout.md`, `agent_management.md` | Edited by the ticket | Checked, no change | The ticket's edits match the code (the inter-agent row, the run list's node time, D2's peer-owner rule). |
| `autobyteus-server-ts/docs/modules/run_history.md` | The history read | Updated | "Local replay normalization" now ends in history frames and names the chat's records (runtime-switch segments, then the active file); the RD-004 bullet describes the `INTER_AGENT_MESSAGE` history frame (no `senderAddress`); the system instruction is a `SYSTEM_INSTRUCTIONS_SUPPLIED` frame and always in the window; the Team message log is written by the root's persistence coordinator and published by `RunMessagesFeed` (the deleted processor is gone from the text). |
| `autobyteus-server-ts/docs/modules/agent_artifacts.md` | A file list | Updated | The deleted `team-communication-message-event-processor.ts` removed from the list. |
| `autobyteus-server-ts/docs/modules/codex_integration.md` | History read policy | Updated | "local replay projection" became "reads a run's history from local memory". |
| `autobyteus-server-ts/docs/design/agent_websocket_streaming_protocol.md`, `modules/agent_streaming.md`, `modules/agent_team_execution.md`, `modules/remote_collaboration.md`, `modules/agent_orgs.md`, `design/codex_raw_event_mapping.md`, `PROJECT_OVERVIEW.md`, `features/artifact_file_serving_design.md`, `autobyteus-web/docs/...` | Edited by the ticket or naming `TEAM_COMMUNICATION_MESSAGE` and member projections | Checked, no change | `TEAM_COMMUNICATION_MESSAGE` and `MEMBER_INPUT_MESSAGE` still exist as Team stream frames, as these docs say; "member projection" in the Org and file-change docs means the Org execution tree's public view, which stays. |
| `test-support/conversation-order/README.md` | The layer's guide (edited by the ticket) | Checked, no change | Matches the harness (4 histories, E1–E6, full equality). |
| `docs/design-cases.md` | The Solution Designer's design-case record | Not touched | Delivery neither writes nor edits it. The base's Case 37 is the Solution Designer's. |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-web/docs/agent_execution_architecture.md` | Update (delivery) | Eight stale passages (above) | They named a removed query and the removed projection flow |
| `autobyteus-web/docs/agent_teams.md` | Update (delivery) | Team open, artifact read, delegated selection | Same |
| `autobyteus-web/docs/agent_orgs.md` | Update (delivery) | Org hydration, request list | Same |
| `autobyteus-web/docs/agent_artifacts.md` | Update (delivery) | One table row | A deleted file |
| `autobyteus-server-ts/docs/modules/run_history.md` | Update (delivery) | Eight passages | The replay bundle, the provider's read, RD-004, system instruction, the message log's writer |
| `autobyteus-server-ts/docs/modules/agent_artifacts.md` | Update (delivery) | One list line | A deleted file |
| `autobyteus-server-ts/docs/modules/codex_integration.md` | Update (delivery) | One sentence | "projection" wording |
| the ticket's own doc edits (17 files, listed in `implementation-handoff.md`) | Update (implementation) | The new design | Part B itself |

## Left As Written, On Purpose

- The general words "saved projection" (`agent_execution_architecture.md` line 17 and the Saved Input Identity section) and "projection" for navigation and execution trees: they name other things and stay true.
- `run_history.md`'s tool-projection bullet ("the transformer emits one conversation tool item and one Activity per lifecycle"): it describes the replay transformer, which still exists as the step before the history frames. I did not verify its Activity wording against the transformer and did not rewrite it. If it is wrong, it is old wording from before Part B.

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| One owner per fact: a conversation is its run's events, folded once | History frames, the snapshot, the member's own stream, the pending tray, the node's times | `design-spec.md` Part B, `implementation-handoff.md` | `agent_execution_architecture.md`, `run_history.md`, `agent_streaming.md`, `agent_websocket_streaming_protocol.md` (the ticket's own edits) |
| A refresh of the base for a big removal | Search deleted file and operation names across the docs, then read the passages describing the removed flow | this report | Not promoted to a project doc: it is a delivery habit, kept in the delivery engineer's own notes |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| `getRunProjection`'s view use, `getTeamMemberRunProjection`, `getAgentOrgMemberRunProjection`, the three event-monitor page queries, the peer `agentProjection` | `agentRunHistoryPage` (optional `before`) and the snapshot's `frames` | `run_history.md` "History Read", `agent_execution_architecture.md` "Event Monitor Window And Earlier History" |
| The projection's `conversation`/`activities` bundle and the member merge | One fold of history frames by the live handlers | `agent_execution_architecture.md` "Run Reopen" |
| `memberRunStateHydration.ts`, `runProjectionConversation.ts`, `runProjectionActivityHydration.ts` and the other deleted web files | The member's own stream; the snapshot application reads the file changes | `agent_teams.md`, `agent_orgs.md`, `agent_artifacts.md` |
| `TeamCommunicationMessageProcessor` and its run event | `RunMessagesFeed` at commit | `run_history.md`, `artifact_file_serving_design.md` (the ticket's edit) |
| The browse view of earlier events | Earlier turns folded into the one conversation | `agent_execution_architecture.md` |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: verified from the evidence (`release-deployment-report.md` § Verification, Part B); the merge into `personal` is held by DEC-019.
- Notes: no out-of-scope doc problem was found that is not already a follow-up; I added no row to `follow-ups.md` (it is the Solution Designer's). FU-006 and the follow-up statuses are in the handoff summary.

## DR-003 (2026-12-04): after refreshes 4 to 7

- Trigger: the founder lifted the hold (DEC-022); four more base refreshes (`c91d5ce471`, `bade199959`, `464bda0e9b` by implementation, `cea3d26c5b` by delivery), the last `origin/personal` `464bda0e9b`. Docs edits were made after that state was the integrated one.
- Method repeated on the final tree: every file the ticket deletes (against `origin/personal`) by basename, every removed GraphQL operation name (case-insensitive), and the words of the removed flow ("replay bundle", "projection", "hydration", "agentProjection", `teammate-message-envelope`, `memberRunStateHydration`) across the long-lived docs.
- Found and fixed: three lines that still said the history is a "replay bundle": `run_history.md` (the responsibilities list and the sentence about the `agent-memory` subsystem) and `agent_memory.md` line 7. They now say historical replay events sent as history frames. The base's own new docs (the applications catalog, `agent_work_journal.md`, the delegated-restore sections of `agent_memory.md` and `agent_orgs.md`, `GLOSSARY.md`) name nothing that Part B removed; I did not edit them.
- Left as written: the two names that appear in docs from deletions by the base's own tickets (`utils/github-repository-source.ts`, `extensions/catalog/extension-catalog.ts`); they are not this ticket's.
- Rule files: the ticket changed none of `DESIGN.md`, `TESTING.md`, `RELEASE.md`, `AGENTS.md`, `GLOSSARY.md`. The base changed `TESTING.md` and `RELEASE.md` (its tickets' work); I followed the merged TESTING.md's "Rerun by impact" for the plan.
- Docs sync commits: the DR-002 docs sync (seven docs) and the DR-003 commit "delivery docs sync after the last refreshes: three more replay bundle passages" (two docs).
- Delivery Continuation: `Pass`. No out-of-scope doc problem was found that is not already a follow-up; I added no row to `follow-ups.md`.

