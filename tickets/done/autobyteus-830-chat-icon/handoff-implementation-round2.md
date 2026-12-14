# Handoff: autobyteus-830 round 2 → Implementation

- Classification: **Architecture Design Complete**, Small / Low, direct implementation. SR-005.
- Request: the founder wants Lead Radar's and Proofline's own top row (icon and name) removed: "it takes extra space but doesn't give any usage … for both application". AutoByteus's own bar stays. **Build only: publish nothing**; the release waits for his word (DEC-007).
- Worktrees:
  - Lead Radar `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-830-lead-radar-top-row`, branch `codex/autobyteus-830-top-row`, base `origin/main` @ `3725266`;
  - Proofline `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-830-proofline`, branch `codex/autobyteus-830-top-row`, base `origin/main` @ `4d543c3`;
  - ticket documents `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-830-top-row/tickets/in-progress/autobyteus-830-chat-icon`, branch `codex/autobyteus-830-top-row`, base `origin/personal` @ `b8485fcf1b`. Write your round-2 implementation documents here.
- What to build: `design-spec.md` § "Round 2: No Own Top Row".
- Expected output: the code on both app branches, their tests, and the screenshots the § Verification lists (both apps, desktop and phone) for the founder.
- Constraints:
  - isolated nodes and test data only, never the founder's node or apps;
  - one heavy job at a time, with no waiting on machine load;
  - no secrets. Proofline's real Nebius key is never held; use the saved examples.
