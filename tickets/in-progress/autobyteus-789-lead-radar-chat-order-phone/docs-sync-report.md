# Docs sync — autobyteus-789-lead-radar-chat-order-phone

DR-001 · Large / High · independent architecture, source and test-code review, API/E2E.
**Blocked before sync**, not a no-impact decision. CRR-007 → integration at 22179edc85 (origin/personal a8d348cd22 → c76435dee5 → ef4ec629c4); Lead Radar origin/main bbf2ced current. See [integration gate](release-deployment-report.md).

No long-lived edits on the rejected tree. TESTING.md now requires the strict dependency check. The planned SDK entry and server history port create new direct cycles (see DESIGN.md and docs/design-cases.md case 45). Solution Designer must revisit placement before docs describe the final structure.

After repair, review both projects' DESIGN.md, TESTING.md and RELEASE.md, SDK and app docs against the integrated source. Carry API-17: application_communication_model.md must describe one end per failed turn (ERROR projected from TURN_FAILED, not raw ERROR). Preserve the contract-7 rebuild guidance; add the SDK 0.4.0 compatibility row only at release with the actual minimum. Keep FU-002/005/006 distinct from approved rule changes.
