# Handoff — autobyteus-719: release v1.5.15-beta.8 (Release Requested)

- **Classification:** Release Requested. No change to the software; nothing to design.
- **Task:** autobyteus-719 (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`), requested by `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`) on the founder's go.
- **The founder's go, in his words (condensed by the PM, 2026-12-03):** "just release from the latest origin/personal; you plan step by step; I trust you." He also confirmed in the Solution Designer's conversation (2026-12-03) that the beta is cut from the head of `origin/personal` at the start of the release, after the merge freeze.
- **What it covers:** the beta `v1.5.15-beta.8`, a pre-release. GitHub Latest stays `v1.5.14`.
- **What it does NOT cover:**
  - a stable release;
  - any waiver of a smoke scenario or check: a waiver needs his own words; if a check cannot run or fails, STOP and report to the PM;
  - the application-SDK npm tag (`application-sdk-v*`): do NOT push it;
  - any Docker command against the real daemon;
  - touching the founder's vault or data.
- **Worktree:** `/Users/normy/autobyteus_org/autobyteus-worktrees/release-v1.5.15-beta.8`, branch `codex/release-v1.5.15-beta.8`, created at `origin/personal` = `ca6f2adb64` (2026-12-03). Delivery fetches again after the PM's merge freeze and records the exact head it releases from; if personal moved, release from the new head and say so.
- **Scope (merged on personal):**
  - autobyteus-685 Rounds E/E2/E3, autobyteus-39 Round A, autobyteus-623, 696, 704, 705;
  - autobyteus-45 (SDK publishing prepared; npm publishing NOT in this release);
  - test and docs work: 697, 701, 702, 707, 708 round 1, 698's rules.
- **NOT in it** (held or not merged; merge nothing): 688 Part B, 219, 695, 718, 708 round 2, 713, 706 and every branch in flight.
- **Migrations:** no sealed migration changed since beta.7 (PM-checked), so rolling back to beta.7 stays safe.
- **Existing user-facing notes:**
  - `tickets/done/followups-685/release-notes.md`
  - `tickets/done/org-task-root-696/release-notes.md`
  - `tickets/done/org-lookups-704/release-notes.md`
  - `tickets/done/base-reds-705/release-notes.md`
  - `tickets/done/autobyteus-623-test-data-isolation/release-notes.md`
  - the application-configuration-follow-ups folder's `release-notes.md` (in-progress on personal)
  - any in the application-sdk-npm-publishing folder
- **Steps:** the Task's 1–7 and RELEASE.md, with the beta.6 and beta.7 records as the procedure:
  - `/Users/normy/autobyteus_org/autobyteus-delivery-records/release-v1.5.15-beta.6-autobyteus-689-20261201/`
  - `/Users/normy/autobyteus_org/autobyteus-delivery-records/autobyteus-661-private-network-autobyteus-661-20261201/`

  In short:
  1. freeze and record the head;
  2. pre-tag checks: secret gate, signing readiness, both typechecks, the fresh-start build proof, the Windows launcher workflow on that head, the FULL release smoke 13/13 including the 3 Codex scenarios for real, no waiver;
  3. notes: generated plus "What you need to do" items (a)–(d) from the Task;
  4. tag and push, then watch all four workflows (Desktop, Android, iOS, Server Docker): `latest*.yml` after the six server packages; Docker `:beta` moves, `:latest` does not; never move or delete a published tag; stop and tell the PM before any retry that changes the release;
  5. verify like the beta.6/beta.7 records: pre-release flag, 27 assets, 4/4 green, `:beta` digest = `:1.5.15-beta.8`, the TestFlight build, the updater metadata, the notes; Latest stays v1.5.14;
  6. the founder's checkout: fetch and `--ff-only`, never touching his uncommitted entries;
  7. record copy, cleanup (named items only, never a glob over /tmp), report to the PM.
- **Notes item (a), Docker users: OPTIONAL, not required** (PM correction, 2026-12-03). Suggested wording: "Docker nodes: no action needed. The existing launcher works with this server, and the in-app node update updates each node's server. Optional: run `autobyteus-docker install` to get the new launcher. Each node is then recreated once at its next `autobyteus-docker upgrade`, to add an ownership label; its name, data volumes, ports and workspaces stay the same." Never worded as required.
- **PM addition for the notes (2026-12-03):** a short "Known problems in this beta" in the hand-written section, if RELEASE.md allows it. If it doesn't, tell the PM. Two items, with **no internal ticket numbers and nothing about other nodes**:
  1. with Antigravity CLI (agy) 1.5.22, continuing a run whose Antigravity conversation is gone fails with a generic error instead of continuing on a fresh session;
  2. a message sent right after the notice "Claude started a turn on its own." can fail with "Provider input result conflicted with the canonical turn identity".
- **Known blocker to check first:** the test vault's OpenAI key is expired (401; FU-707-02, DEC-219-02). The 3 Codex smoke scenarios may need it. If they cannot pass, STOP and tell the PM; no waiver.
- **Machine:** one heavy run at a time, no wait loops. Tell the PM when the smoke window starts and ends. One result per round; finish background tasks first.
- **Route:** 2026-12-03 → `/delivery_engineer` (rule: Release Requested).
