# IMP-01 — New and changed specs (autobyteus-677)

- Commit: `67f9349d08`; `env -i PATH HOME TMPDIR USER`; darwin-arm64, node 22; 2026-11-30.
- Each spec below also passes inside the full suites (IMP-03).

| Spec | Command | Result | What it shows |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/unit/agent-collaboration/message-sender/message-sender-runtime-marks.test.ts` | `pnpm -C autobyteus-server-ts exec vitest run <file>` | 7/7 | S-1: the packet's tag, id and suppression key, its text unchanged. S-2: only `forwarded` publishes, with the message's id, text and turn; the helper refuses an untagged or unidentified input; the publication path; a run that is gone. S-4: a packet is `not_presented` as member input, and the notice frame carries `sender_id`; a peer owner's member input carries `sender_peer_node` (both builders). S-7: pending entries |
| `tests/unit/agent-memory/message-sender-recording.test.ts` | same | 3/3 | External runtime: no user trace for the packet; one notice trace from `system.task_delegation` with its id; a peer message's user trace has `peer_owner_node`; read back as `peerOwnerNode`; the person's own message has none |
| `tests/unit/run-events/usage-limit-switch-listener.test.ts` (changed) | same | pass | N-2: through the helper, the same message id, turn and suppression key; an earlier fact publishes nothing |
| `tests/app-data-migrations/message-sender-marks/message-sender-marks-app-data-migration.test.ts` | same | 7/7 | S-6, N-3 … N-6 (see `migration-checklist.md`) |
| `autobyteus-ts/tests/unit/agent/present-as-notice-memory.test.ts` (3 new cases) | `cd autobyteus-ts && pnpm exec vitest run <file>` | pass | Native: the tag round-trips; one user trace named by its node (`peer_owner_node`); the model reads it as any input; no key on the person's own or on other trace types |
| `autobyteus-web/components/workspace/agent/__tests__/AgentEventMonitor.messageSender.spec.ts` | `cd autobyteus-web && pnpm exec vitest run <file>` | 2/2 | A run here: "New task", then "Owner of node studio" with the icon, then "You" with the picture. A peer run: rows as before |
| `services/agentStreaming/handlers/__tests__/messageSenderMarks.spec.ts` | same | 5/5 | Every path carries the peer node: the pending entry (strict contract parse), Team and Org member input (both adapters), read-back, an earlier trace page; Team and Org notices keep `sender_id` |
| `components/conversation/segments/__tests__/SystemTaskNotificationSegment.spec.ts` (1 new case) | same | pass | "New task" in en and "新任务" in zh-CN, by sender |
| `demo/__tests__/demoWorld.spec.ts` (1 new case) | same | pass | The demo's delegated runs open with their packet as a notice |
| Changed existing specs | — | pass | `configured-agent-execution-handle`, `run-agent-access`, `standalone-remote-delegation`, `team-execution-view-projector` and `memory-ingest-input-processor` updated for the new mark. Three earlier migrations' pinned lists name the new migration |
