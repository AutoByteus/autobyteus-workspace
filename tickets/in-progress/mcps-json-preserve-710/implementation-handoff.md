# Implementation Handoff

## Upstream Artifact Package

- Route: direct (`Small` / `Low`), SR-001. Goes to `/api_e2e_engineer`.
- Requirements doc: `requirements-doc.md` (REQ-001…005, AC-001…005). Investigation notes: `investigation-notes.md`. Design spec: `design-spec.md`. Solution revision record: `solution-revision-record.md`.

## Current Implementation Summary

**Reproduced first** (AC-004 base run, IMP-01). On the built base server, through GraphQL, every save re-encoded `mcps.json`:
- **Create:** dropped the top-level key `myNotes` and re-serialized every entry, with 2 spaces and LF; the compact entry was expanded and `1.0` became `1`.
- **Update:** dropped `alpha`'s unknown field `x-note`.
- **Delete:** the same re-encoding.
- The API's server list matched each request. No other writer of `mcps.json` was seen, and none exists in `src/`; the other hits are comments.

**The fix** (`aaf76b73d1`):
- **`providers/mcps-json-text.ts`** (new, in the owner, 144 lines):
  - a string- and escape-aware scan of one JSON object's members, used at most three levels deep (top level → `mcpServers` → an entry);
  - three edits: replace a member's value; remove a member, with its separating comma and the whitespace before it; insert a member at the end, on the object's line when its members share one line, else indented like its siblings, with the file's line ending;
  - `memberOf` refuses a duplicate key at the edited path.
- **`providers/file-provider.ts`:** the four writes edit the text under the file lock.
  - **create:** inserts into `mcpServers`, or adds `mcpServers` at the top level when it's missing. A missing file is created as before.
  - **update:** builds the existing entry with the known keys set or removed and the unknown keys kept in place. An explicit `transport_type`/`transportType` is set to the new transport, and new known keys are appended. An explicit default (`"enabled": true`, `[]`, `{}`) that the standard entry omits is kept. If nothing changed, it writes nothing. Otherwise it replaces only that entry's value, on one line if the entry was compact, else in the file's own indentation and line ending.
  - **delete:** removes the member. A missing server or file writes nothing.
  - **The vault move:** replaces only the changed entries. The backup is unchanged.
  - **Every write:**
    - the text is `JSON.parse`d first, and a file that isn't JSON, or isn't an object, fails with the reason and isn't changed;
    - the edited text is parsed again and must equal the expected value before it is written.
- **`persistence/file/store-utils.ts`:** an additive `updateRawFile`, a locked read-modify-write of text that writes nothing when the text is unchanged or `null`. `writeRawFile` takes the same lock, so it can't be called inside one.
- **No new dependency** and no stored-format change.

**Module doc:** `docs/modules/mcp_server_management.md` has a new section, "What the app changes in `mcps.json`".

**Release-note line** (for delivery's `release-notes.md`): "Editing, adding or removing an MCP server no longer drops other settings you added to `mcps.json`, or fields of a server the app does not know."

**Stop conditions:** none was hit.
- The helper has the three edits at depth ≤ 3; the vault move replaces a whole entry rather than editing inside `env`.
- No caller relies on the re-serialized output; callers get `parseEntry` of the saved entry, as before.
- The built server showed no other writer.

### The audit (item 3): other app-written files a user may edit; none fixed here; one follow-up

| File | Writer | Rewrites the whole file? | Plausibly hand-edited? | What a save loses |
| --- | --- | --- | --- | --- |
| `agents/<id>/agent.md` | `agent-definition/providers/file-agent-definition-provider.ts` (`writeRawFile` of `serializeAgentMd(...)`) | Yes: re-rendered from the definition | **Yes** (the user's agent instructions file) | Any formatting or content the serializer does not carry; front-matter details to confirm in the follow-up |
| `agents/<id>/agent-config.json` | the same (`writeJsonFile` of `mergeAgentConfigRecord(existing, def)`) | Yes, re-encoded | Yes | Unknown keys are kept (merged); formatting is normalized |
| `agent_teams/<id>/team-config.json` (and its `.md`) | `agent-team-definition/providers/file-agent-team-definition-provider.ts` (`transaction.commit` of rendered files) | Yes: rendered from the definition | Yes | To confirm: formatting, and fields the renderer does not carry |
| Org definition files | `agent-org-definition/providers/file-agent-org-definition-provider.ts` (the same pattern) | Yes | Yes | As for Teams |
| `custom-llm-providers.json` | `llm-management/llm-providers/stores/custom-llm-provider-store.ts` (`updateJsonFile`) | Yes, re-encoded | Possibly | Formatting; what its strict parser (`parseCurrentConfig`) does not keep |
| `memory-sync/memory-sync-config.json` | `memory-sync/source/memory-sync-config-service.ts` (`writeJsonFile`) | Yes | Rarely | Formatting; keys outside its record |
| `remote-access/settings.json` | `remote-access/stores/remote-access-settings-store.ts` (`writeJsonFile`/`updateJsonFile`) | Yes | Rarely | Formatting; keys outside its settings |
| `allowed-local-networks.json` | `remote-access/stores/allowed-local-network-store.ts` (`updateJsonFile`) | Yes | Rarely | Formatting; other keys |
| App-owned, not user-edited (as 705 found) | `peers.json`, credential stores, Project and Task stores, `integrations/connections.json`, sandboxes, run history | — | No | — |

- **Follow-up:** check the four definition writers and `custom-llm-providers.json` first, since those are the files users plausibly hand-edit, with the same "change only what was asked" rule.
- The "to confirm" cells are code-read only; no file was reproduced.

## Routing Classification (Mandatory)

- Task size `Small`, architecture risk `Low`: confirmed. One owner, the stored format unchanged, no migration, no new dependency.
- Lightweight self-review:
  - error paths keep the file unchanged (a throw in the updater means no write);
  - the integrity check runs before every write;
  - no dead code: `updateJsonFile` and `EMPTY_FILE` stay in use for reads;
  - file sizes are fine: the provider has 326 non-empty lines, the helper 144.
- Route: `/api_e2e_engineer`.

## Reviewed Behavior Implementation Trace

| Behavior ID | Change | Path | Result |
| --- | --- | --- | --- |
| REQ-001 / AC-001 | Bytes outside the target entry unchanged, for all four writes | `file-provider.ts`, `mcps-json-text.ts`, `store-utils.ts` (`updateRawFile`) | spec 10/10, red 10/10 on the base writer (IMP-02); built server (IMP-04) |
| REQ-002 / AC-002 | Unknown keys kept; known keys set or removed; transport switch; enable and disable | `file-provider.ts` `updatedEntry` | spec |
| REQ-003, REQ-004 / AC-003 | No-op writes nothing (same inode); missing file and missing `mcpServers`; invalid JSON and duplicates refused | `file-provider.ts`, `mcps-json-text.ts` `memberOf` | spec |
| AC-004 | Built server, GraphQL create, update and delete | the harness `IMP-AC004-built-server.mjs` | base: every check false; fixed: every check true; CRLF kept; the API list matches |
| REQ-005 / AC-005 | Doc, release-note line, audit | `docs/modules/mcp_server_management.md`; above | done |

## Checks Run

| Check ID | Command Or Steps | Commit Tested | Environment | Result | Evidence |
| --- | --- | --- | --- | --- | --- |
| IMP-00 | install (filtered) and the server's build | `bed76e31a3` (base + docs) | macOS | Pass | `evidence/implementation/IMP-00-setup-build.log` |
| IMP-01 | AC-004 on the built base server: GraphQL create, update, delete on the synthetic fixture | `bed76e31a3` build | env -i, data dir `/tmp/imp710/base` | defect shown (every byte check false) | `IMP-01-ac004-base.txt`, `IMP-AC004-built-server.mjs` |
| IMP-02 | the preserve spec on the base writer (the two source files stashed) | base source + the spec | macOS | 10 Fail (expected red) | `IMP-02-spec-red-base.txt` |
| IMP-03 | the server's build | `aaf76b73d1` | macOS | Pass | `IMP-03-build.log` |
| IMP-04 | AC-004 on the built fixed server | `aaf76b73d1` build | env -i, data dir `/tmp/imp710/fixed` | every check true; CRLF kept; API list per step `[alpha, beta, gamma, delta]` → the same → `[alpha, gamma, delta]` | `IMP-04-ac004-fixed.txt` |
| IMP-05 | `vitest run tests/unit/mcp-server-management tests/unit/persistence` (the new spec included); narrow tsc of the changed files | `aaf76b73d1` | macOS | 67/67; tsc exit 0 | `IMP-05-unit.txt` |

- Not run: the whole server suites (API/E2E's).
- No Docker; synthetic files only, never a real `mcps.json`; `/tmp/imp710` removed afterwards.
