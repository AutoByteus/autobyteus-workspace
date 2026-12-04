# Handoff Summary — autobyteus-710 (mcps-json-preserve-710)

## Summary Meta

- Ticket: `mcps-json-preserve-710` (Project Task `autobyteus-710`, requested by `/project_task_manager`).
- Date: `2026-12-03`
- Classification: `task_size: Small`, `architectural_risk: Low`; route: direct (code review `Not Applicable`; API/E2E `API-REV-001` `Pass` 95 %).
- Current Status: `Delivered` (see `release-deployment-report.md`, "Final Status", for the merge commit and the user's checkout).
- Delivery branch: `delivery/mcps-json-preserve-710` in `/Users/normy/autobyteus_org/autobyteus-worktrees/mcps-json-preserve-710-delivery`; ticket head `3fbdd269d0` (code `aaf76b73d1`), `origin/personal` `4a8c53c0f4` merged in as `464db0830d`.
- Delivery round: `DR-001`.
- Release decision: `No release`. One is available when the user asks (no migration, no action for users).

## Delivery Summary

- **The defect:** every save of an MCP server (add, edit, delete, import, move secrets to the vault) re-encoded the whole `mcps.json`. It dropped the user's other top-level keys and every unknown field of the server being edited, and it normalized the indentation, line endings, compact entries and number spellings (`1.0` became `1`). Reproduced first on a built server through GraphQL (`IMP-01`), and again by API/E2E's probe on a base build (19 failed byte checks).
- **The fix:** `FileMcpServerConfigProvider`'s four writes edit the file's text under the file lock. A new helper, `providers/mcps-json-text.ts`, finds members' spans (at most three levels deep) and does three edits: replace a member's value, remove a member, insert a member. An edit sets the fields the app knows and keeps the others; a save that changes nothing writes nothing; a file that is not JSON, or lists the server (or `mcpServers`) twice, is refused with the reason and left as it is. Each edited text is parsed again and compared before it is written. An additive `updateRawFile` in `persistence/file/store-utils.ts` does the locked read-modify-write. No dependency; the stored format is unchanged.
- **Docs:** the module doc's new section "What the app changes in `mcps.json`" (implementation) and one corrected sentence about the vault move (delivery). User-facing notes: `release-notes.md` (one fix).
- **The audit** (REQ-005): other files the app rewrites whole and a user may hand-edit (`agent.md`, `agent-config.json`, Team and Org definition files, `custom-llm-providers.json`, three settings files), listed in `implementation-handoff.md` and filed as `FU-001`. Fixed nothing there, as scoped.

## Verification Summary

- Verified from evidence by delivery (no user check needed): AC-001 to AC-005 `Proven` (table in `release-deployment-report.md`). I opened the red-first run (`10 failed (10)` on the base's writer, `10 passed (10)` on the fix), the probe outputs on the fix (32 checks true, 0 false) and on a base build (19 false), and the harness run.
- Integrated state (`464db0830d`, base `4a8c53c0f4`, 73 commits): the merge's rerun plan ran, all green: both typechecks at baseline, `codegen:check`, the web guards, the ticket's unit folders (67/67), the MCP integration files (13 passed, 4 gated skips), a rebuilt server with the AC-004 harness (16 checks true, 0 false, CRLF kept), and three MCP E2E files (`mcp-secrets-in-vault`, `mcp-bulk-import`, `json-file-persistence-contract`; 6 tests). Details: `release-deployment-report.md`, `evidence/delivery/README.md`.
- Not tested: the Settings page itself (no UI change; the page's server calls are the GraphQL mutations exercised); a symlinked or read-only `mcps.json`; a `mcps.json` with comments or a byte-order mark.

## Residual Risks

- **FU-002 (urgent, security; not caused by this change):** any save resets a restricted `mcps.json` from `0600` to `0644`, on the base too (the write is a temp file plus rename). The file can hold plain tokens. API/E2E sent it to the Solution Designer at once; delivery did not change it.
- **FU-003 (urgent, a test red on the base):** `work-journal-run-updater.test.ts` N1 (`TURN_STARTED has no valid turn origin (origin: null)`), red since autobyteus-695's `4ee91427f6`. Delivery reran it on the merged tree (`DEL-11`): still red, so the 73 base commits do not fix it. API/E2E sent it at once; this ticket touches no work-journal or agent-execution file.
- Layout: an update of a compact entry keeps it on one line, and a new entry takes the file's own indentation step (the shortest leading whitespace: tabs, 2 or 4 spaces) and line ending; unit tests cover a tab-indented file, CRLF and compact entries. In a file whose indentation is irregular, a new entry may not match its neighbors; every existing line stays as it was.
- The code was not independently reviewed (direct route); delivery read the helper and the doc against each other, and API/E2E's probe and the red-first run are the proof.

## Follow-ups

- `FU-001` (implementation, the audit, not urgent): not sent by delivery.
- `FU-002`, `FU-003` (API/E2E, urgent): already sent to `/solution_designer` by API/E2E on 2026-12-03; `follow-ups.md` records them.
- No new follow-up from delivery.

## Paths

- The ticket folder was `tickets/in-progress/mcps-json-preserve-710/` while the teammates wrote their documents; paths in the implementation handoff and the API/E2E report name that folder and were true when written. It is `tickets/done/mcps-json-preserve-710/` from this delivery on.

## Release

- No release requested. Nothing needs to be done by users.
