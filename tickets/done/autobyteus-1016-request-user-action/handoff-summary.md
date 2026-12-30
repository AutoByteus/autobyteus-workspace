# autobyteus-1016-request-user-action — handoff

Large / High · reviewed route · DR-001 · 2026-12-30

Agents in user chats can ask questions, request file review, or ask for another action. A raised hand leads to the request on desktop and paired phone. Answer in the card or write in chat; filled answers travel with the message. The latest request survives stop and restart. A failed send keeps the answers available to retry. Group archive now names the working delegate when a run must stay.

Requirements approved at SR-016; SR-017 covers the evidence decision. ARCH-REV-004 passed, IR-003 implemented, CRR-004 passed (10/10), API-REV-003 passed (96.3% coverage confidence), CRR-006 passed. Delivery checked all 19 criteria and the integrated gates after merging personal through 5760ed3e30 into be0c5cf1af. See release-deployment-report.md and docs-sync-report.md. Live calls when needed: Codex 20/21, Claude and Gemini each 21/21. Each avoided calling in all nine controls. No unverified criterion.

Limits: a peer chat can be answered, but no cross-node hand or remote waiting status (DEC-016). Another Workspaces window can keep an older archived row without its hand or form (D-15). The archive guard only checks immediate children; a working deeper descendant could ask again out of sight (FU-005). Route FU-001 through FU-005 in follow-ups.md. No release requested; available for a later release. No migration or operator action.

The archived evidence/ directory is authoritative for files named by the reports; absolute in-progress paths in earlier records refer to their original execution locations.
