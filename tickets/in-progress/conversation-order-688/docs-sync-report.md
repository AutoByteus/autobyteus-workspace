# Docs Sync Report — conversation-order-688 (autobyteus-688), Part A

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
