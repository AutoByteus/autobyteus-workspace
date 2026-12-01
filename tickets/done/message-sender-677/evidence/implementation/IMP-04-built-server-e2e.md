# IMP-04 — Built-server E2E (AC-001, AC-003, AC-004)

- File: `autobyteus-server-ts/tests/e2e/agent-collaboration/message-sender-built-server.e2e.test.ts`.
- Command: `env -i PATH HOME=<temp> TMPDIR USER MESSAGE_SENDER_E2E_EVIDENCE_DIR=<this folder>/IMP-04 pnpm -C autobyteus-server-ts exec vitest run <file> --no-watch`.
- Run at commit `15cf083fe1`; the case titles were reworded later (`03f263d9d4`) and passed again in IMP-07. Built `dist/`; darwin-arm64; 2026-11-30.
- Result: **4 of 4 pass**. The receipt is `IMP-04/message-sender-built-server.json` (data root redacted).

| Case | Shows | Look for in the receipt |
| --- | --- | --- |
| MS-E2E-001 | A standalone agent delegates to an agent. The child's trace has one `system_task_notification` from `system.task_delegation` with a `message_id`. The model's user message equals that content. The child's stream on opening carries the sender. Read back: one notice, no user entry | `agentDelegation.trace.trace_type: "system_task_notification"`; `readBack[0].senderId: "system.task_delegation"` |
| MS-E2E-002 | Delegation to a Team. The coordinator's trace is a notice; there is no `MEMBER_INPUT_MESSAGE` for the packet; read back: one notice | `teamDelegation.readBack` |
| MS-E2E-003 | Two paired nodes. alpha delegates to an agent and to a Team on beta, and both remote packets are notices on beta. alpha's owner then writes into each: beta's live pending entry has `sender_peer_node: "alpha"`, the member input carries it, the trace has `peer_owner_node: "alpha"`, the reload has `peerOwnerNode: "alpha"`, and the model reads the heading | `peerOwner.pendingEntry.sender_peer_node: "alpha"`; `memberInputs` |
| MS-E2E-004 | A stored run in the released shapes (fixture), with the migration's ledger row removed (as before an upgrade). At startup the migration converts it: a notice, a marked peer message, other lines byte-identical, no backup folder. A second startup changes nothing (same bytes, same attempts) | `startupMigration.ledger.status: "SUCCEEDED"`; `records` |
