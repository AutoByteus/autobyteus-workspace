# Docs sync • autobyteus-729

Large / High • reviewed • CRR-009 → DR-001. Base 37759a4616 → origin/personal 201d765e88. Reviewed integrated 93b0c1a93e after checks passed ([report](release-deployment-report.md)). Pass.

|Project document|Result and durable behavior|
|---|---|
|autobyteus-web/docs/settings.md|Updated. Desktop and phone: stop the subject before editing, live Team vs stopped members, preview, reset, override confirmation and sequential copy saves. DC-12: the delegated member card lacks router attribution; use the conversation notice.|
|autobyteus-web/docs/agent_teams.md and agent_execution_architecture.md|Updated stale fixed-runtime and original-links-only descriptions. A saved difference is not a permanent opt-out. Undo restores untouched rows; same-draft exceptions survive. A member can wake on a message. Reset is to Team choice, not definition.|
|autobyteus-server-ts/docs/modules/agent_team_execution.md and run_history.md|Updated. stopTeamRunMember, updateTeamRunSelections instead of updateStoppedTeamRunSelections, exact addresses and atomic save. Root edits require a stopped Team. Activation waits for commit. No migration.|
|Same modules folder: agent_communication.md, agent_tools.md, agent_tools_mcp_server.md|Updated. Last local delegator, opt-in reads/change, validation before interruption, native and MCP parity. A message can resume a stopped delegation. Asking before send is an instruction, not a software guarantee.|
|DESIGN.md, TESTING.md, RELEASE.md|No changes. Existing ownership, scoped test selection, runtime switch, clean environment, module and release rules apply. No new global rule or release step.|

Authority: requirements-doc.md (especially DEC-005/017–019), agent-tools-proposal.md, design-spec.md, validation cases and the integrated code. No claim that the separate manager instructions are installed. FU-729-15…17 remain in follow-ups.md.
