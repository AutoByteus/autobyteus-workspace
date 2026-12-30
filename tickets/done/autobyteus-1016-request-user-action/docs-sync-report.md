# Docs sync — autobyteus-1016-request-user-action

Large / High · independent review · DR-001. CRR-006 → integrated be0c5cf1af (origin/personal 5760ed3e30; bootstrap 554a1c0a34). Pass; see release-deployment-report.md for integrated gates and evidence.

## Reviewed and updated

The feature crosses runtimes, the node's stored state, and two clients. An open request is not a new run status. Checked the integrated documents against SR-017, D-15, the production code and the cases in the execution report.

| Long-lived paths | Result and rationale |
|---|---|
| DESIGN.md, TESTING.md, RELEASE.md | No change: existing storage, validation and finalization rules apply. New feature tests use existing layers, not a new release step. |
| GLOSSARY.md, TEST-CATALOG.md | Branch updates retained: raised hand, ordinary input, new tests and ownership. Independent base edits retained. |
| docs/design-cases.md | Preserved base Case 98; ticket 98–100 are 99–101 with pre-merge aliases and both references corrected. Four senders must report the same outcome; marks must lead to a row; archive must reach an already open form too. |
| autobyteus-server-ts/docs/modules/{agent_tools,agent_tools_mcp_server,antigravity_cli_runtime,applications,run_events}.md | Retained automatic exposure, action contract, runtime presentation and application collision exception. Status and read events are distinct. |
| Server docs/design/node_access_model.md and docs/features/remote_access.md | Retained paired permission for an ID-only feed, not tool arguments. |
| Server docs/modules/{remote_collaboration,run_history}.md | Synchronized both readers of ClosedDelegations and when remote requests resurface (API-16-tree, case 12). Archive ends the subtree's requests, delete ends only the deleted run's; stop and Task closure do not answer. |
| autobyteus-web/docs/{agent_execution_architecture,projects,remote_access,workspace_layout}.md | Retained sender failure semantics, pagination, folded marks, peer limitations and group refusal reasons. |

## Replaced assumptions

A resolved send alone no longer signals success: the outcome controls dismissal. The earlier archive proposal (keep the request and rely on row removal) is not the shipped behavior. A refusal no longer yields just a count when the node has a reason. No legacy request format or migration; the prior prototype did not ship. No new follow-up or documentation blocker. Proceed to archive and finalize without release.
