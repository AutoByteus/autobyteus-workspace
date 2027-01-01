# Documentation sync — autobyteus-1070

DR-001 · Medium / High · independent architecture and source reviews. Pass.
CRR-004 followed API-REV-002. Bootstrap, initial refresh and verified target:
origin/personal c73c82f468, already integrated. See release-deployment-report.md
for the evidence audit and evidence/delivery-module-cycles.txt for the strict check.

## Long-lived documentation

Paths below the server modules directory are relative to autobyteus-server-ts/docs/modules/.

| Document | Result | What readers need to know |
| --- | --- | --- |
| agent_execution.md | Updated | The dispatch port takes a list, not the first available notice. Each source supplies at most one, owns settlement and cannot block another by throwing. The provider reads notices before the original input; the conversation puts the input first. |
| restart_resume.md | Updated | The wake carries other eligible notices without claiming its own reminder twice. |
| tool_list_updates.md | Updated | Tools precede skills when both are eligible. A change that needs a runtime reopen waits for a turn start. |
| skill_update_notices.md | Updated | Added IR-002's shared claim before file reads and retry semantics at delivery. Corrected builder vs run ownership of the published row. Already describes combined delivery and replay. |
| run_history.md and autobyteus-ts/docs/agent_memory_design.md | Updated | The transient notices array replaces the single preface. New native writes put the input first; replay recognizes older notice-first writers, not timestamps alone. No rewrite of history. |
| TEST-CATALOG.md and test-support/conversation-order/README.md | Updated | The running-agent-updates group and mixed history case describe multiple eligible notices. |
| docs/design-cases.md | Updated | Case 103 records why deferral to a hypothetical later message failed on restore. |
| DESIGN.md, TESTING.md, RELEASE.md | No change | Existing supported-behavior and stored-data rules apply. No new global test rule, build input, workflow or release procedure. |

Compared SR-003 and IR-002 with the composed sources, dispatch, skill claim, recording and replay changes and API-04–08. No further docs work. FU-001 in follow-ups.md is a separate native short-tool ordering issue, not a guarantee about tool rows added here.
