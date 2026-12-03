# Delivery Revision Record

The latest docs sync report, handoff summary and release/deployment report remain authoritative. This file records only the baseline or delivery delta and why.

## Revision Index

| Revision ID | Entry Point / Trigger | Prior Result | Current Result | Affected Canonical Artifacts |
| --- | --- | --- | --- | --- |
| DR-001 | API/E2E `API-REV-001` `Pass` 95 % on the direct route (Small / Low), ticket head `3fbdd269d0` (code `aaf76b73d1`) | N/A | Delivered: base `4a8c53c0f4` (73 commits) merged (clean, no file in both sets), rerun plan run, docs synced, ticket archived, finalized | `docs-sync-report.md`, `handoff-summary.md`, `release-deployment-report.md`, `release-notes.md`, `evidence/delivery/` |

## Revision Entries

### DR-001 — Saving an MCP server edits only that server's entry in `mcps.json`

- Delivery round and trigger: the ticket's only delivery round. Trigger: API/E2E `Pass` on ticket head `3fbdd269d0`, base `672d728198`; merge base with `origin/personal` `c91d5ce471`.
- Triggering upstream report, verification, or evidence: `api-e2e-execution-coverage-report.md` (API-001 to API-005), `evidence/api-e2e/`, `evidence/implementation/`.
- Prior authoritative result (`N/A` for `DR-001`): N/A.
- Current authoritative result: `Delivered` (see `release-deployment-report.md`, "Final Status", for the commits).
- Docs sync report: `docs-sync-report.md` (`Pass`: `mcp_server_management.md` new section kept from implementation, one sentence corrected by delivery).
- Handoff summary: `handoff-summary.md`.
- Release/publication/deployment report: `release-deployment-report.md`. Release decision: `No release` (none requested; the guide's default).
- Integration and post-integration verification: `origin/personal` `4a8c53c0f4` (73 commits since the merge base) merged into the delivery branch `delivery/mcps-json-preserve-710` as `464db0830d`, no conflicts, no file in both sets. The rerun plan (cheap gates, ticket unit folders, MCP integration, a rebuilt server with the AC-004 harness, three MCP E2E files) ran green; `work-journal-run-updater.test.ts` N1 is red as on the base (FU-003, `DEL-11`). Plan and results in the report; evidence `DEL-01` to `DEL-17`.
- Verification (evidence judgement or user check) and finalization state: verified from the evidence, no user check needed. Finalization: see the report.
- Terminal return to the Solution Designer: see the report ("Final Status").
- Terminal return message/reference: see the report.
- Why this baseline or delivery revision was recorded: the first and only delivery of the ticket.
- Next recipient/action: `/solution_designer` (terminal package).
- Remaining blockers, rollback concerns, or untested scope:
  - `FU-002` (a save resets a restricted `mcps.json` from `0600` to `0644`) and `FU-003` (the red work-journal test) are open, urgent, sent by API/E2E; neither is this ticket's change.
  - The Settings page was not driven (no UI change); a symlinked or read-only `mcps.json` and a file with comments or a byte-order mark were not tested.
  - Rollback: the change is code only and the stored format is unchanged, so reverting the merge restores the earlier behavior with no persisted-data step. (A file edited while the fix was live keeps its edits; it stays valid for the old writer.)
