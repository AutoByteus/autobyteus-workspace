# Docs Sync Report · autobyteus-158 `refused-definition-saves`

## Scope

- Ticket: autobyteus-158, a refused AgentOrg or Team save leaves no folder and names the broken file
- Trigger: API/E2E Pass, API-REV-001
- Bootstrap base reference: `1afe212b18`
- Integrated base reference used for docs sync: `origin/personal` `f348a5a549`, merged by delivery as `c7c8fa6a89`
- Post-integration verification reference: [DEL-01-integration.log](evidence/DEL-01-integration.log)

## Why Docs Were Updated

- Summary: the change itself updates two server module documents. Delivery made no further edit.
- Why: the node now answers differently on a refused save: nothing is left on disk, and a broken definition file is named instead of a revision conflict. Delivery checked the new wording against `definition-package-transaction.ts` and `refused-definition-save.ts`: the first `try` of `commit` covers copy or create, write, validate and journal and removes the staging folder when any of them fails; a definition without a folder of its own keeps the writer's error.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/agent_team_definition.md` | Describes the atomic save and its refusals | `Updated` (in the change) | Matches the code. Org-owned Teams are covered by the sentence above the new paragraphs: they are changed only through their Org's save |
| `autobyteus-server-ts/docs/modules/agent_orgs.md` | Describes the Org save and its revision check | `Updated` (in the change) | Matches the code and points to the Team rule |
| `autobyteus-web/docs/agent_orgs.md`, `agent_teams.md` | The edit pages show the refusal | `No change` | They do not describe the text of a refused save; no web file changed |
| `TESTING.md`, `DESIGN.md`, `RELEASE.md`, `TEST-CATALOG.md` | Project rules | `No change` | No rule, command, build input or test group changes; the catalog check passed with the new test file |

A search of every `*.md` outside ticket folders for revision conflicts, the refusal wording and staging folders finds only the two module documents above.

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| "Changed after this draft was loaded" for a definition whose file is broken | A refusal that names the broken file and why, with the load issue's code | `agent_team_definition.md`, `agent_orgs.md` |
| Staging folder left by a refused save | The refused save removes its own staging folder | `agent_team_definition.md` |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: archive the ticket and finalize into `personal`.
