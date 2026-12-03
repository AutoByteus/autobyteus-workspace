# Design Spec

## Task Size And Architectural Risk

- `task_size`: **Small**: one provider plus a small text-edit helper, with tests.
- `architectural_risk`: **Low**: one owner; the stored format is unchanged; no migration and no new dependency.
- Route: **direct**.

## Design

1. **Reproduce first (AC-004 base run):**
   - Use the built base server, `env -i` with an allowlist, a synthetic data dir under `/tmp/imp710` (never under `~/.autobyteus`), and a fixture `mcps.json`.
   - Through GraphQL, create, update and delete another server and record the before/after bytes.
   - One run; no Docker.
2. **Edit the file's text, not a re-encoded object.** Add one module beside the provider, `providers/mcps-json-text.ts`, a bounded in-owner helper. It finds members' spans in valid JSON text: a string- and escape-aware scan of one object level, at most three levels deep (top level → `mcpServers` → an entry), and offers three edits:
   - **replace a member's value**, keeping the key's bytes;
   - **remove a member**, with its separating comma and the whitespace before it, so the neighbors read as before;
   - **insert a member** at the end of an object, with the file's own indentation (detected from the object's existing members, else 2 spaces) and line ending (CRLF if the file uses it).

   It refuses duplicate keys at the path it edits (REQ-004). The text is always `JSON.parse`d first (as today), and the edited text is parsed again before the write, as an integrity check.
   - **Why not a dependency (`jsonc-parser`):** the three edits on one known shape are small. A new package would change the lockfile, which makes every stage rerun the server's own tests and the fresh-start build (TESTING.md), for no gain here (DESIGN.md rule 5).
3. **Provider writes** (still under `withFilePathLock`, temp file and rename; a new `updateRawFile`-style read-modify-write in `store-utils.ts`, or the provider's own locked read then `writeRawFile` inside one lock):
   - **create:**
     - insert `"<id>": <entry>` into `mcpServers`;
     - if `mcpServers` is absent, insert `"mcpServers": {…}` at the top level;
     - if the file is missing, write today's standard file.
   - **update:** the new entry is **the existing entry object, with known keys set or removed** from `toStandardEntry(config)`; unknown keys keep their position, and new known keys are appended.
     - If it deep-equals the existing entry, write nothing (REQ-003).
     - Otherwise replace only that entry's value span, serialized at its nesting with the detected indentation.
   - **delete:** remove the member.
   - **vault move:** per changed entry, the same replace as update (only the moved field changes).
   - The backup keeps today's byte copy.
4. **Docs:** `docs/modules/mcp_server_management.md` gets a short section, "What the app changes in `mcps.json`". The release-note line: "Editing, adding or removing an MCP server no longer drops other settings you added to `mcps.json`, or fields of a server the app does not know."
5. **Audit (item 3):** confirm each candidate in investigation-notes.md:
   - whether the app rewrites it whole;
   - whether a user plausibly edits it;
   - what it would lose.

   Return the table for one follow-up. Fix nothing else.

## Change Scope

- **Changed:**
  - `src/mcp-server-management/providers/file-provider.ts`;
  - a new `providers/mcps-json-text.ts`;
  - possibly a locked raw read-modify-write in `src/persistence/file/store-utils.ts` (additive);
  - tests under `tests/unit/mcp-server-management/`;
  - the module doc.
- **Not changed:** the stored format, the GraphQL API, the web, other stores, any project rule file.

## Stop And Send A Design Impact If

- the text helper needs more than these three edits or deeper paths;
- a caller relies on the re-serialized output;
- the built-server check shows another writer of `mcps.json`.
