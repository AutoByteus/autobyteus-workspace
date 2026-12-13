# Docs sync — autobyteus-789-lead-radar-chat-order-phone

DR-004 · Large / High · independent architecture, source and durable test-code review; API/E2E.
CRR-009 after SR-013, IR-005 and API-REV-004. Integration: origin/personal a8d348cd22 → c76435dee5 → ef4ec629c4, already in 6a3b5e5209; Lead Radar 01b4d07 contains origin/main bbf2ced. [Strict delivery check](evidence/delivery/dr-002/check-module-cycles.log) passed before edits.

## Reviewed and changed

| Path | Result and reason |
|---|---|
| AutoByteus DESIGN.md, docs/design-cases.md case 45 | No rule change. The two direct cycles are removed; the longer paths are recorded as FU-010/011. Corrected the measured counts in design-spec.md (C-R7-1) without changing the design. |
| AutoByteus TESTING.md, RELEASE.md | No rule change: strict integration gate, credential restrictions, secret gate, branch verification and release order still apply. |
| autobyteus-server-ts/docs/modules/application_communication_model.md | Updated per API-17, SR-009, projector and turn-end filter: TURN_FAILED becomes the one ERROR end per failed turn for agents and team members, not raw diagnostic ERROR or a failure followed by a second end. |
| autobyteus-application-{sdk-contracts,backend-sdk,frontend-sdk}/README.md | Corrected the obsolete event lists (API-05/05c): tool activity, not tool results; only one terminal event. Public /agent-chat remains unchanged. |
| docs/custom-application-development.md | Added contract-6 to 7 migration steps; API-19 demonstrated rejection of 6. SDK 0.4.0 compatibility row added after the release per SR-012. |
| Lead Radar DESIGN.md | Chat, idle shutdown, queues and new tools already covered. No rule change. |
| Lead Radar README.md | Replaced the old beta.2 minimum with contract 7, described the paired upgrade, qualified the age/date claim based on the live model evidence (DEC-019). Now names v1.5.16-beta.7. |
| Lead Radar TESTING.md, RELEASE.md | Needs follow-up: FU-002 real-mode credential path conflicts with vault-only testing; FU-005 macOS tar entry visibility; FU-006 cross-app coverage. No unilateral project-rule edits. |

Release notes: release-notes.md (includes user action), lead-radar-release-notes.md. No lead count or unverified provider claim. CR-009 left as a low-priority comment placement issue; no source changes. Both worktrees passed `git diff --check`. Docs reflect the integrated behavior; The first beta and SDK published before Lead Radar was held at DR-003; the patch and app are now released. See [delivery report](release-deployment-report.md).

DR-003: real Tavily search confirmed by the founder. No claim about date frequency. FU-002 remains a test-automation follow-up. Lead Radar notes link the 1.1.0 fallback for contract-6 nodes. FU-005 addressed for the checked bytes, not yet in the packer. No guide changes.

DR-004: after the beta.8 base refresh and IR-006 verification, clarified the single catch-up read on close and lack of automatic reconnection in docs/custom-application-development.md (FU-014). No changes to API, contracts, architecture, test rules or release rules. The release helper set 0.4.1 minimum 1.5.16-beta.9 at 0904b27461. Added the compatibility row and patch note, clarifying that the minimum is for the devkit; the prebuilt app works on beta.7 as verified. Lead Radar uses the published SDK 0.4.1. RELEASE.md and TESTING.md reviewed again; existing checks stand. [Patch notes](panel-release-notes.md) supersede earlier SDK guidance for the new release. Original beta.7 notes remain a historical record.
