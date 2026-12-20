# Documentation sync · autobyteus-882

**Final — DR-004: [v1.5.20-beta.4](https://github.com/AutoByteus/autobyteus-workspace/releases/tag/v1.5.20-beta.4) published and verified.** Earlier holds are historical. See [final release evidence](release-deployment-report.md#dr-004--release-resumed-under-sr-020--dec-021).

SR-005 / IR-002 / API-REV-001, Medium / Low, direct. Bootstrap and integrated origin/personal d206c7f151 at d197a291e0; no incoming commits. Strict cycles clean. Pass, see release-deployment-report.md.

| Document | Disposition | Knowledge verified against the integrated change |
| --- | --- | --- |
| GLOSSARY.md | Updated in implementation | An agent runtime's channel is distinct from AutoByteus beta updates. |
| autobyteus-server-ts/docs/modules/agent_runtimes.md | Updated in implementation | Own-channel latest remains authoritative. Optional anonymous unified check on stable/alpha, nullable fields, explicit server-owned switch, idle guards, recheck, and no automatic channel change. Replaces the single-source-only description. |
| autobyteus-web/docs/settings.md | Updated in implementation | Replaces ambiguous Grok status guidance; distinguishes Update from Switch, covers sign-in, progress, failure, retry and the remote command. |
| DESIGN.md | No change | No new storage or compatibility rule. |
| TESTING.md | No change | Existing deterministic, real-isolated and clean build practices cover this change. |
| RELEASE.md | No change | Ticket-specific account restrictions require a smoke decision, not a change of general release policy. |

Sources: requirements-doc.md, design-spec.md, implementation-handoff.md and proof in api-e2e-execution-coverage-report.md. No further durable edits necessary. Node-managed Grok distribution and signed-in testing remain separate (FU-001/002).

DR-002 addendum: separate user-directed DESIGN.md rule 14 at 6a0daa3006 supersedes the earlier no-change decision. Standard smoke may reuse the installed CLIs' existing logins in a clean environment when a release is requested. Isolated install/login/upgrade/switch testing remains separate. No change to RELEASE.md or TESTING.md.

## DR-003 — Grok 2.x agent runs

Verified against the integration of 758db973ff with fc9a8c2d01 at ec666803fc and authority-only SR-019 c1530c675e. Medium / High, independent review CRR-006 and CRR-008 passed, API-REV-005. Part one above stands for channels.

- Server docs/modules: implementation aligned agent_execution, agent_runtimes, agent_tools_mcp_server, grok_build_runtime, skill_update_notices and token_usage with per-open tool reads, continuation and incoming turns, plan limits and per-turn totals. Fixture notes and docs/design-cases.md describe the change. No persisted shape change.
- DESIGN.md rules 12 and 14 apply unchanged. TESTING.md and TEST-CATALOG.md now require the real lines with a local model. No further testing policy change.
- Delivery updated autobyteus-web/docs/agent_execution_architecture.md: distinguish the Grok 1.x reading from a 2.x total. Settings guidance still applies.
- RELEASE.md previously described only the installed line, not both installer rows or the separate real turn. Added clean existing sign-ins, plan guard, published line versions and mandatory independent signed-in Grok check under AC-030 / DEC-020. No workflow or build-path change.
