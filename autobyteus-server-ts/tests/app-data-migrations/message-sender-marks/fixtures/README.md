# Released-shape raw traces (autobyteus-677 N-5)

Generated once (2026-11-30) by the released recorders, from inputs with their released metadata, then frozen. The
migration's tests read only these files; they never import the current builders.

- `native-*.jsonl`: `MemoryIngestInputProcessor` → `MemoryManager` (native runtime: `source_event`
  `LLMUserMessageReadyEvent`, empty `media`, `rt_<ms>` ids).
- `external-*.jsonl`: `RuntimeMemoryEventAccumulator.recordForwardedUserMessage` → `ExternalRuntimeMemoryWriter`
  (Claude Agent SDK, Codex and AGY: `source_event` `AgentRun.postUserMessage`, no `media`).

Inputs:

- `*-conversation.jsonl`, in order: a work packet (address form, described work); the person's own message; a near miss
  (the person quotes a packet's first line); a peer owner's message (`From the owner of node "studio":`); an
  agent-to-agent delivery carrying a packet's text (`sender_id`).
- `*-task-packets.jsonl`, in order: a saved Task's packet (run id form, Task lines, comments, reference files); a peer
  node's packet with the v1.5.14-beta.7 reply line; the same with the v1.5.8 … v1.5.14-beta.2 reply line; the
  v1.4.91 … v1.4.99 header (`Task delegator address:`), with reference files.

The packets carried `task_delegation_system_task_notification` and `suppress_system_task_notification` (no
`present_as_notice`); the peer message carried `input_origin`, `message_id` and `dedupe_key` (no `peer_owner`).
