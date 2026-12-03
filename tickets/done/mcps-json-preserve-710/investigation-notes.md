# Investigation Notes

## Meta

- Package `mcps-json-preserve-710`, Task autobyteus-710: autobyteus-705's FU-001, the sibling of SIR-002's `.env` writer fix.
- Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/mcps-json-preserve-710`, branch `codex/mcps-json-preserve-710`, base origin/personal `c91d5ce471`.

## The writer, by code reading (to be reproduced: design step 1)

Everything is in `autobyteus-server-ts/src/mcp-server-management/providers/file-provider.ts`. All four writes go through `updateJsonFile` (`persistence/file/store-utils.ts`), which re-encodes the whole value as `JSON.stringify(value, null, 2) + "\n"` (atomic: temp file, then rename, under the file lock).

| Write | Caller | What it builds | What is lost |
| --- | --- | --- | --- |
| `create` | `configureMcpServer` (Settings; import of a new id) | `{ mcpServers: {...existing.mcpServers, [id]: toStandardEntry(config)} }` | **every other top-level key**; other entries' formatting |
| `update` | `configureMcpServer` (Settings edit, enable/disable; import of an existing id) | the same, with the entry replaced by `toStandardEntry(config)` | other top-level keys; **the updated entry's unknown fields** (`toStandardEntry` emits known keys only); formatting |
| `deleteByServerId` | `deleteMcpServer` | the same, without the id | other top-level keys; formatting |
| `replaceWithReferences` | `moveSecretsToVault` | the same, with values swapped for references | other top-level keys; formatting. Its backup keeps the old bytes |

- The other entries keep their keys and unknown fields as parsed objects, but are re-serialized: indentation, spacing, number spelling (`1.0` → `1`, integers above 2^53), duplicate keys, and the order of integer-like keys can change.
- **Not lost:** an unparsable file. `readJsonFile` throws on anything but ENOENT, so the write fails and the file stays as it was.
- **Known keys** (what the app and the core parser interpret): `command`, `args`, `env`, `cwd`, `url`, `token`, `headers`, `enabled`, `tool_name_prefix`, `transport_type` (and its alias `transportType`, read by `autobyteus-ts` `tools/mcp/config-service.ts:146`). Everything else in an entry is unknown to the app.
- Bulk import builds entries from the known keys only. Unknown fields **in the imported text** are not stored today: a new-entry behavior, out of scope.
- No dependency for editing JSON text exists in the workspace (no `jsonc-parser` in `pnpm-lock.yaml`).

## Other app-written files a user may edit (task item 3: list them; fix none here)

Candidates from `grep updateJsonFile|writeJsonFile` in `autobyteus-server-ts/src`, to confirm in implementation:
- `agent-definition/providers/file-agent-definition-provider.ts`: `agents/<id>/agent-config.json` and `agent.md`, written whole by `writeJsonFile` and `writeRawFile`.
- `llm-management/llm-providers/stores/custom-llm-provider-store.ts`: `custom-llm-providers.json`.
- `memory-sync/source/memory-sync-config-service.ts`: `memory-sync/memory-sync-config.json`.
- `remote-access/stores/remote-access-settings-store.ts`: `remote-access/settings.json`; `allowed-local-network-store.ts`: `allowed-local-networks.json`.
- Team definitions (`team-config.json`) and application packages' files, if they are written by the app.
- App-owned, not user-edited (per 705): `peers.json`; the credential stores; the Project and Task stores (`project.json`, `task.json`); `integrations/connections.json`.
