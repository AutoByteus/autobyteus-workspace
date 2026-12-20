# Grok ACP wire fixtures

Recorded `grok agent stdio` (Grok CLI 1.0.41) ACP traffic from the
`grok-build-runtime-support` design probes, sanitized for tests: one JSON-RPC frame per
line as `{"dir":"in"|"out","msg":{...}}` (`in` = agent to client), with user paths,
host name, agent ids and response signatures removed.

| File | Scenario |
| --- | --- |
| `handshake.jsonl` | `initialize` + `session/new` (no prompt) |
| `prompt.jsonl` | one turn: `list_dir`, reply, two model calls (yolo) |
| `permission.jsonl` | shell command behind `session/request_permission` (allow once) |
| `mcp.jsonl` | HTTP MCP server unreachable (`server_status: unavailable`) |
| `mcp2.jsonl` | HTTP MCP via `search_tool` then `use_tool`, four model calls |
| `load.jsonl` | `session/load` replay then a follow-up turn |
| `cancel.jsonl` | `session/cancel` during the first model call |
| `compaction-auto.jsonl` | Grok 1.0.46: three automatic compactions (`auto_compact_started` → `auto_compact_completed`) |
| `compaction-manual.jsonl` | Grok 1.0.46: `/compact` reporting only `auto_compact_completed` |
| `compaction-cancel-auto.jsonl` | Grok 1.0.46: `session/cancel` during an automatic compaction (start without completion), then a new pair |
| `compaction-cancel-manual.jsonl` | Grok 1.0.46: `session/cancel` during `/compact` (no compaction notification) |
| `compaction-noop.jsonl` | Grok 1.0.46: `/compact` with nothing to compact (completion with equal token counts) |

The `compaction-*` files come from the grok-compaction-analysis probes. Each one combines
`handshake.jsonl`'s `initialize` exchange, a minimal `session/new` result with the recorded
session id, and the recorded traffic. Notifications this layer ignores (`_x.ai/queue/changed`,
`_x.ai/sessions/changed`, `available_commands_update`) are omitted, and the probe's cancel
action is written as the client's `session/cancel`.

The replay agent reads the supplied HTTP tool lists on open and acknowledges session config
choices unless the recording scripts them itself. A recording's version describes the captured
frames, not the current fake CLI version. The 1.x prompt recording reports per-call usage.
`turn-total.jsonl` is a reduced Grok 2.0.25 tool turn (local stand-in, autobyteus-882,
`turn-totals-tool-2x.txt`): zero call report, then a positive total and no MCP status.
Append it after the open and substitute the fixture session ID.

`acp-grok-turn-replay.test.ts` builds fake-agent scripts from the wake, goal and
watched-output frame shapes and ordering in autobyteus-882's
`self-started-turns-2x.txt`. IDs, text and usage totals are synthetic. Test
requests gate the exact order of joins, refusals and cancellation without sleeps.
