# Delivery evidence — autobyteus-710 (mcps-json-preserve-710)

All runs on the delivery worktree at merge commit `464db0830d` (ticket head `3fbdd269d0` + `origin/personal` `4a8c53c0f4`), 2026-12-03, in `/Users/normy/autobyteus_org/autobyteus-worktrees/mcps-json-preserve-710-delivery`. Each file starts with its commit, start time, machine load and command, and ends with its exit code. The machine was loaded (load 26 to 105); the load is in each file's header. Gated and E2E runs used `env -i` with a scratch `HOME` and `TMPDIR`, so the user's data folders and the environment were not touched.

| File | What ran | Result |
| --- | --- | --- |
| `DEL-01-install.txt` | `pnpm install --frozen-lockfile --offline` | exit 0 |
| `DEL-02-prepare-source.txt` | `autobyteus-server-ts prepare:source` | exit 0 |
| `DEL-03-server-typecheck.txt` | server typecheck | exit 0 |
| `DEL-04-web-typecheck.txt` | web typecheck | exit 0 |
| `DEL-05-web-codegen-check.txt` | web `codegen:check` (the base changed web files) | exit 0 |
| `DEL-06-guard-web-boundary.txt` | web `guard:web-boundary` | exit 0 |
| `DEL-07-guard-localization-boundary.txt` | web `guard:localization-boundary` | exit 0 |
| `DEL-08-audit-localization-literals.txt` | web `audit:localization-literals` | exit 0 |
| `DEL-09-ticket-unit-folders.txt` | `tests/unit/mcp-server-management`, `tests/unit/persistence` | 9 files, 67 tests passed |
| `DEL-10-mcp-integration.txt` | `tests/integration/mcp-server-management` | 13 passed, 4 skipped (the gated files), exit 0 |
| `DEL-11-work-journal-n1-fu003.txt` | `work-journal-run-updater.test.ts` | **exit 1, as expected**: N1 `TURN_STARTED has no valid turn origin (origin: null)`; 5 of 6 pass. This is `FU-003`, red on the base since autobyteus-695; the 73 base commits do not fix it. Not this ticket's file. |
| `DEL-12-server-build.txt` | server `build` (rebuilds the app the harness runs against) | exit 0 |
| `DEL-13-ac004-built-server-harness.txt` | `evidence/implementation/IMP-AC004-built-server.mjs` against the built server, through GraphQL | 16 checks `true`, 0 `false`; CRLF kept; unrelated keys and entries kept byte for byte |
| `DEL-14-mcp-e2e-files.txt` | `mcp-bulk-import`, `mcp-secrets-in-vault` E2E | 2 files, 5 tests passed |
| `DEL-15-sets-and-searches.txt` | the rerun plan's sets (own 5 files, incoming files by folder, both = none) and searches (importers of the changed E2E helper, incoming files naming a ticket symbol, the workflows a push can trigger) | the plan's input; no match for a ticket symbol in incoming files |
| `DEL-16-json-file-persistence-contract-e2e.txt` | `tests/e2e/agent-definitions/json-file-persistence-contract.e2e.test.ts` (the one E2E file that imports the changed base helper and saves an MCP server) | 1 file, 1 test passed |
| `DEL-17-workflow-runs.txt` | `gh run list` after the ticket-branch push and the push to `personal` | see the file |

## What to look for

- `DEL-09` and `DEL-10`: the ticket's own tests (unit 67/67, integration 13) on the integrated tree.
- `DEL-13`: the user's scenario on a built server of the integrated tree: edit, add and delete servers through the same GraphQL calls the Settings page makes, and the file's other bytes stay as they were.
- `DEL-11`: the one red; it is the base's, not the ticket's (compare `evidence/api-e2e/API-004b-work-journal-base-red.txt`).

## Not run, with the reason

- `check:contract-dist`: no contract package changed on either side (`DEL-15`).
- A fresh-start build of the base's own build inputs: none of the 5 product files is a build input (no lockfile, tsconfig or schema change); `DEL-12` rebuilt the server anyway.
- The whole server E2E suite: API/E2E ran it on the pre-merge base; delivery reran only where the base and the ticket meet (`DEL-14`, `DEL-16`).
