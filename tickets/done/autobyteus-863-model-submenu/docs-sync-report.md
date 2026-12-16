# Docs sync — autobyteus-863

Small / Low, direct; independent reviews N/A. API-REV-001 on 5a267c7d37, bootstrap and refreshed origin/personal d3474a7b99. Already current. See release-deployment-report.md for the evidence audit.

| Document | Result | Reason |
| --- | --- | --- |
| autobyteus-web/docs/settings.md | Updated in 04ad2a2354ec; verified in delivery | Settings card now distinguishes editable runtimes (models appear in place; Back returns to runtimes) from the locked single-runtime list. |
| autobyteus-web/docs/chat.md | No change | Its desktop side flyout describes New chat, not settings. |
| DESIGN.md | No change | Reuses the existing menu mode; no new state owner, contract or general rule. |
| TESTING.md | No change | The new MENU-863 case is discoverable in the catalog and package test script. No layer or testing rule changed. |
| RELEASE.md | No change | Standard app release; no packaging or distribution change. |

The old nested-or-catalog condition was removed at RunSettingsCard. No component was retired. The shared menu still owns navigation; its flyout remains available outside settings. Sources: design-spec.md DS-001/002, implementation-handoff.md and API-03. No further edit needed. Pass; proceed with finalization. Follow-ups FU-001–003 remain separate.

DR-003: SR-003 authorizes a higher release base with the documented --base option. No change to product behavior, testing policy or release process. The version-floor check lives with the ticket; permanent prevention is FU-004. The initial direct route stands; CRR-001 was a focused review of the later upload failure, not a source review.
