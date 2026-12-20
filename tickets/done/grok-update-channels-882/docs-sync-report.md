# Documentation sync · autobyteus-882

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
