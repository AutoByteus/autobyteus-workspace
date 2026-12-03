# Requirements Document

## Document Status

- Status: `Approved`. SR-001.
- Requested by `/project_task_manager`, Task autobyteus-710. Approved by the Solution Designer within the Task's stated direction ("the app changes only what it was asked to change … preserves everything else byte for byte where possible"), with the user informed.

## Plain-words behavior

When you add, edit or remove an MCP server in Settings, import servers, or move secrets to the vault, the app changes **only that server's entry** in `mcps.json`:
- everything else in the file stays exactly as it was, byte for byte: your other top-level keys, the other servers' entries with their formatting, and the file's indentation and line endings;
- when it edits a server, the app sets the fields it knows and leaves any field it does not know in that entry;
- if the file cannot be read as JSON, the app changes nothing and says why, as today.

## Scope Guardrail

- **In scope:** `FileMcpServerConfigProvider`'s four writes; the module doc; the audit list (item 3).
- **Out of scope:**
  - other files' writers (one follow-up);
  - unknown fields inside an imported text (new entries carry the known fields, as today);
  - JSON with comments;
  - any migration: none is needed, because stored files are not changed by this fix;
  - a release.

## Requirements

| ID | Requirement |
| --- | --- |
| REQ-001 | Create, update, delete and the vault move leave every byte outside the target entry unchanged, including top-level keys other than `mcpServers`, other entries, whitespace, line endings and the final newline |
| REQ-002 | Update and the vault move keep the target entry's unknown fields (keys outside the known list in the investigation notes) and their values. Known keys are set to the new value or removed when the new config has none. A changed transport removes the old transport's known keys, and a stale explicit `transport_type`/`transportType` is updated or removed |
| REQ-003 | A write whose result equals the file's current content writes nothing |
| REQ-004 | An unreadable or duplicate-keyed target changes nothing and fails with a reason. Duplicate-keyed means the target id appears twice in `mcpServers`, or `mcpServers` appears twice at the top level. A missing file is created as today. A missing `mcpServers` is added as a new top-level member without changing the existing bytes |
| REQ-005 | The module doc and the release notes say it in plain words. The audit lists the other app-rewritten files a user may edit, as one follow-up |

## Acceptance Criteria

| AC | REQ | Expected | Verification |
| --- | --- | --- | --- |
| AC-001 | 001, 002 | **Red first:** specs on a fixture with an extra top-level key, an unknown field on two entries, unusual formatting (tabs or 4 spaces, CRLF, compact one-line entry, `1.0`): create, update, delete and the vault move each fail on the base writer, and after the fix the file outside the target entry is byte-identical and the target's unknown fields remain | Unit test log on the base, then green |
| AC-002 | 002 | Update cases: clear `cwd`, switch stdio → HTTP with `transport_type` present, disable/enable | Unit tests |
| AC-003 | 003, 004 | No-op update, missing file, missing `mcpServers`, invalid JSON, duplicate id: as stated | Unit tests |
| AC-004 | 001 | **Built server** (`env -i`, synthetic data dir): through GraphQL, create, update and delete other servers on the fixture file. The `cmp` of the bytes outside the target entry, and the reload in Settings (the API's server list), match the request | Evidence log, base run (reproduction) and fixed run |
| AC-005 | 005 | Doc, release-note line, audit table | Diff, report |
