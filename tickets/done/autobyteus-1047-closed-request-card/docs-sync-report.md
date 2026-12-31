# Docs sync — autobyteus-1047-closed-request-card

DR-001 · Large / High, independent review. CRR-003 to personal 92f0f92b86 (bootstrap 8121047481). See release-deployment-report.md for integrated gates. Pass.

| Long-lived paths reviewed | Result |
|---|---|
| DESIGN.md, TESTING.md, RELEASE.md | Unchanged: feature tests use existing layers and credentials, no new packaging or project procedure. |
| GLOSSARY.md, TEST-CATALOG.md | Kept implementation updates to selection, action names, feature paths and tests. |
| autobyteus-server-ts/docs/modules/{agent_tools,agent_tools_mcp_server,antigravity_cli_runtime,applications}.md | Checked tool-text.md and selection rules. Explicit agent/Team selection in user chats replaces automatic exposure; no application tool takeover. Review accepts links, files or both. |
| autobyteus-server-ts/docs/modules/run_history.md | Retired review_files remains history only, invalid open request skipped. Other valid open requests don't require reselection to answer. API-10. |
| autobyteus-web/docs/{agent_execution_architecture,remote_access}.md | Replaced the gray closed line and question echo with a tool card and answers. Distinguishes form Send from chat, replacement and recommendation ownership. Phone Activity and loopback restrictions match API-05 and 08D. |

Branch documents already cover the lasting changes. No further module edits, removals or new follow-ups needed. The beta notes combine the user action for this change with the earlier Windows guidance (SR-034).
