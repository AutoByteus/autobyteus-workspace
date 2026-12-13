# Documentation sync — autobyteus-820 / DR-001

Medium / High, independent architecture, source and test reviews. Bootstrap 631ac539d6; final integration 45770899fb including a6fbea3367. AC-001..009 and integration evidence in release-deployment-report.md.

| Path | Result and reason |
|---|---|
| DESIGN.md, docs/design-cases.md | Principles unchanged. Implementation added case 53 once: publish the committed launch to its readers and reconcile edits per scope. |
| TESTING.md, RELEASE.md | The founder's impact guidance was already present on both sides, identical blob; no additional global rule. Standard beta process plus ticket notes. |
| autobyteus-server-ts/docs/design/agent_websocket_streaming_protocol.md | Replaced the runtime/model-only switch shape with optional model settings, defaults and validation. |
| autobyteus-server-ts/docs/modules/run_events.md | Documented notification after both committed outcomes and the distinction between requester and observers. |
| autobyteus-web/docs/agent_execution_architecture.md, remote_access.md | Replaced the menu-only description with the desktop and phone Settings controls, runnable list and refusal behavior. |
| autobyteus-web/docs/settings.md | Documented follow while open, per-row draft conflicts and Refresh, and why router switches have a reason but no delegation decision link. |

Checked the switch DTO, validator, live-agent-root reporting, Settings readers and both picker branches against SR-003, DEC-004..008 and API-09 evidence. No new persisted source kind or migration; the prior launch remains visible in its historical delegation receipt, not as the current Settings source. Pass; release note in release-notes.md.
