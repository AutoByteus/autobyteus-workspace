# Docs sync report — autobyteus-1032

Small / Low, direct; independent reviews not applicable. API-REV-001 → DR-001.
Bootstrap `952947ea34`, refreshed `origin/personal` at `9e355bd872`, integrated
`39c63f9ab6`. [Rerun plan and verification](release-deployment-report.md#integration-and-checks).

## Long-lived docs reviewed

| Path | Result | Reason |
| --- | --- | --- |
| `autobyteus-web/docs/agent_orgs.md` | Updated | The shared Team/Org drawer had described a count and row labels that no longer appear. Documents the two states, field and row resets, workspace order and where to read individual settings. |
| `autobyteus-web/docs/applications.md` | Updated | Application Team configuration now describes effective settings and Reset, not marks. It still omits tool approval. |
| `autobyteus-web/docs/{agent_teams,chat,agent_execution_architecture,settings}.md` | No change | Descriptions of customization as internal override or inheritance state still apply. Shared UI guidance points to Member Settings. |
| `DESIGN.md` | No change | Reused one summary and changed the name at its source, without a compatibility shim or data migration. |
| `TESTING.md` | No change | Existing gates and probes; six test updates, no new harness. Used a separate checkout for typechecking as in IMP-09. |
| `RELEASE.md` | No change | Existing finalization and secret checks apply. No release or guide deviation. |

## Durable behavior and removals

IR-001 updated both feature docs. Delivery checked those edits against the integrated
code and added the shared summary and Codex name/default distinction to Member
Settings. [Design DS-001 and DS-002](design-spec.md) and [the acceptance
proof](api-e2e-execution-coverage-report.md#acceptance-criteria-proof) are the basis.

- The desktop duplicate formatter, phone comparison prop, child count and old
  status strings are gone. The rows use `settingSummary`. Reset still depends on
  actual overrides, not a string. Expand a placed team to see its members.
- The server no longer appends a reasoning note to the Codex name. The schema
  carries the default; the row shows the active level when available.

**Pass.** No documentation blocker or follow-up. Proceed with finalization only.
