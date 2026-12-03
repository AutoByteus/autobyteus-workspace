# Docs Sync Report — autobyteus-710 (mcps-json-preserve-710)

## Scope

- Ticket: `mcps-json-preserve-710` (Project Task `autobyteus-710`, requested by `/project_task_manager`).
- Trigger: API/E2E `API-REV-001` (`Pass`, 95 %), direct route, `task_size: Small`, `architectural_risk: Low`. Code review: `Not Applicable` (direct route).
- Bootstrap base reference: `c91d5ce471` (the ticket's merge base).
- Integrated base reference used for docs sync: `origin/personal` `4a8c53c0f4`, merged into the delivery branch as `464db0830d` (73 base commits).
- Post-integration verification reference: `evidence/delivery/DEL-01` to `DEL-17` (see `release-deployment-report.md`, rerun plan).

## Why Docs Were Updated

- Summary: saving an MCP server now edits only that server's entry in `mcps.json` instead of re-encoding the whole file. The module doc says so in a new section (written by implementation). Delivery read the rest of the doc against the code and found one sentence that still described the old behavior.
- Why this should live in long-lived project docs: users hand-edit `mcps.json`, and what the app promises to leave alone is a contract (what a save may and may not change) that later changes to the provider must keep.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/mcp_server_management.md` | the provider's module doc | `Updated` (implementation: new section "What the app changes in `mcps.json`"; delivery: one sentence) | The new section's known-field list (`command`, `args`, `env`, `cwd`, `url`, `token`, `headers`, `enabled`, `tool_name_prefix`) equals `KNOWN_KEYS` in `file-provider.ts`. Delivery corrected the "Move to vault" bullet, which said the provider "rewrites the file with the references": it now says the move replaces only each changed server's entry and points to the new section. The rest of the doc (the transport rule, the secret rules, the backup mode) is unchanged by the ticket and stays true. |
| `autobyteus-server-ts/docs/modules/secret_management.md` | names `mcps.json` as holding the references | `No change` | Says only that `mcps.json` holds the reference; still true. |
| `autobyteus-web/docs/tools_and_mcp.md` | the web's MCP doc: import format, the move's backup | `No change` | Describes the backup of "the previous `mcps.json`" and the import format; the ticket changes neither. |
| `GLOSSARY.md` | `vaultSecretId` entry | `No change` | |
| `DESIGN.md`, `TESTING.md`, `RELEASE.md` | project rule files | `No change` | Read. Nothing in this change contradicts them. Each also changed on the base through other tickets (autobyteus-46's applications listing); this ticket does not touch them. |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/mcp_server_management.md` | Behavior contract | the new section (implementation); the "Move to vault" bullet (delivery) | the writes are text edits of the target entry |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Why `mcps.json` is edited as text | An entry's unknown fields and the file's other keys, indentation, line endings and number spellings are the user's. `providers/mcps-json-text.ts` finds members' spans (at most three levels deep) and does three edits (replace a value, remove a member, insert a member); each edited text is parsed again and compared before it is written. No dependency. | `design-spec.md`, `implementation-handoff.md` | `mcp_server_management.md` (the section; the helper's own header comment) |
| The audit of other files the app rewrites whole | `agent.md`, `agent-config.json`, Team and Org definition files, `custom-llm-providers.json`, and three rarely edited settings files | `implementation-handoff.md` (audit table) | not promoted: it is code-read, not reproduced, and is the Task's follow-up `FU-001` |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| the provider's four writes re-encoding the whole file (`updateJsonFile` of the parsed object) | text edits of the target entry under the file lock (`updateRawFile`, `mcps-json-text.ts`) | `mcp_server_management.md` |

`updateJsonFile` stays in use for reads of other stores; a grep of the long-lived docs for `updateRawFile` and `mcps-json-text` finds only the new section.

## Proposals (not made)

- None for `DESIGN.md`, `TESTING.md` or `RELEASE.md`.

## No-Impact Decision

Not used: the module doc needed text.

## Delivery Continuation

- Result: `Pass`
- Next delivery action: verify the integrated state, archive (done), finalize.
- Notes: FU-002 (file mode reset by any save; urgent) and FU-003 (a red test on the base; urgent) were found by API/E2E and sent to the Solution Designer by API/E2E; delivery does not repeat them.
