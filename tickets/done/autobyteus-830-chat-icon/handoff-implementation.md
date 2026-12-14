# Handoff: autobyteus-830 → Implementation

- Classification: **Architecture Design Complete**, `task_size` Small, `architectural_risk` Low → direct implementation (no architecture review).
- Request: the founder wants Lead Radar's "Chat with the agent" button to be just a message icon, and the grey line "Runs on your own runtime · nothing is posted" removed. The chat hint cut off on the phone is fixed too. His go: "very very simple tickets … work on this immediately". **Build only: publish, tag or release nothing.**
- Approval: requirements approved by the Solution Designer within the direction (SR-001).
- Worktrees:
  - AutoByteus SDK and ticket: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-830-chat-icon`, branch `codex/autobyteus-830-chat-icon`, base `origin/personal` @ `cc354be40b`.
  - Lead Radar: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-830-lead-radar`, branch `codex/autobyteus-830-chat-icon`, base `origin/main` @ `245a813` (`v1.2.0`).
- Documents (ticket folder `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-830-chat-icon/tickets/in-progress/autobyteus-830-chat-icon`): `requirements-doc.md`, `investigation-notes.md`, `design-spec.md`, `solution-revision-record.md`, `evidence/solution/` (the founder's screenshots, the hint probe).
- What to build: design-spec "The Launcher" and "Lead Radar".
- Build and test Lead Radar against locally packed SDK tarballs. Commit the `^0.4.2` ranges and lockfile only after publication.
- Expected output:
  - the code on both branches;
  - the SDK and Lead Radar tests;
  - the screenshots listed under Verification, for the founder.
- Constraints:
  - isolated nodes and test data only, never the founder's node or apps;
  - one heavy job at a time, with no waiting on machine load;
  - no secrets.

## Route

Sent 2026-12-13 to `/implementation_engineer` (run `implementation_engineer_66deef42527d42fa95502a8066baf870`) by the handoff rule for Small/Medium and Low.
