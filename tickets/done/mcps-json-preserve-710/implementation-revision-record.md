# Implementation Revision Record

The current code and `implementation-handoff.md` are authoritative.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer, design spec SR-001 (direct); Round 1 | 705 FU-001 | `Initial Baseline` | SR-001 | `mcps.json` writes change only the target entry; reproduced on the built server, spec red then green, built server fixed; doc, release-note line, audit |

## Revision Entries

### IR-001 — Round 1

- Triggering role, report path, and round: the Solution Designer, `design-spec.md` (SR-001), direct route; Round 1.
- Triggering finding IDs: autobyteus-705 FU-001.
- Classification: `Initial Baseline`.
- Prior authoritative result: N/A.
- Current authoritative result:
  - create, update, delete and the vault move edit the file's text and change only the target entry;
  - unknown keys of an updated entry are kept;
  - a no-op writes nothing;
  - invalid JSON and duplicate keys are refused without a change.
- Related solution revision IDs: SR-001.
- Related architecture-review, code-review, API/E2E and delivery revision IDs: N/A.
- Why this baseline is recorded: the initial implementation.
- Approved behavior or requirement IDs affected: REQ-001…005.
- Implementation delta: `aaf76b73d1`.
  - `providers/mcps-json-text.ts` (new) and `providers/file-provider.ts`;
  - `persistence/file/store-utils.ts` (`updateRawFile`, additive);
  - `tests/unit/mcp-server-management/file-provider.preserve.test.ts`.
  - The module doc is in the documents commit.
- Local validation and result: `implementation-handoff.md`, Checks Run.
- Next recipient or routing: `/api_e2e_engineer`.
- Remaining limitations or risks: the audited files are not fixed (one follow-up). Unknown fields inside an imported text are not stored for new entries, as before (out of scope).
