# Release Request: stable v1.5.15 (autobyteus-756)

- Classification: `Release Requested`. The software is already merged; there is no change to it unless the gate fails.
- Task: autobyteus-756, Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`.
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), for the founder.
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/release-stable-1-5-15-756`. Branch `codex/autobyteus-756-release-stable-1-5-15`, base `origin/personal` @ `7bba46634d` (v1.5.15-beta.14 plus autobyteus-685 Round H and the SDK version files), fetched 2026-12-07. Finalization target `origin/personal`.

## The founder's words (2026-12-07)

- "do you think we could release a stable version now? i think its worth it right?"
- After the PM's answer: "anyways, they will be in next beta. but now lets release a stable version first". "They" are the two old upgrade defects, autobyteus-708 Round 2 and autobyteus-713.
- The PM's terms, which he accepted:
  - first one upgrade test;
  - if it passes, release without asking him again;
  - if it fails, the PM tells him what broke.

## Step 1: upgrade test (a gate; report the result before tagging)

- **Make the test data with the released stable 1.5.14**, in its own throwaway data folder and ports.
- **Then start the release candidate on that data.**
- **The new data steps since v1.5.14** (from the Task; check the list yourself, including database migrations and the desktop's own stored data):
  - application-short-folders (`20261204_application_short_folders`);
  - extension-private-network-tailscale-id;
  - message-sender-marks;
  - peer-private-network-provider;
  - peers-to-node-keys.
- **Cover what they touch with made-up data:**
  - an installed application with settings and data;
  - a private network setting;
  - a paired phone and a paired node;
  - agent, Team and Org runs with messages and attached files;
  - Projects and Tasks.
- **Pass:** every step succeeds, everything still opens and works, and nothing is lost.
- **NEVER** use the founder's data, desktop app or nodes.
- **If anything fails or is lost:** stop. Do not release. Report it to the PM (and to me: a fix would be a software change, which comes back to the Solution Designer).

## Step 2: release (only if step 1 passes)

- Stable `v1.5.15` per `RELEASE.md` from `origin/personal`, with all its checks before tagging.
- Curated release notes in plain words for users since 1.5.14. `.github/release-notes/release-notes.md` is still the 1.5.14 one.
- "What you need to do": update the desktop app and every node together, plus anything else the upgrade test shows a user must do.
- One item the 732 record requires: going back to an older version is not supported once the application folder migration has run. The release must also record `20261204_application_short_folders` in `released-migration-order.json` (732's release obligation, kept on the PM's board).

## Know before you start (from the Task)

- autobyteus-708 Round 2 and autobyteus-713 are NOT part of this release; do not merge them. Both defects are already in v1.5.14.
- **iOS:** 1.5.15 (380) is in Apple's review, and the tag's iOS workflow uploads 1.5.15 again. If Apple has approved 380 by then, Apple refuses the upload. Triage that as expected, say so in the report, and do nothing in App Store Connect (no submission, no release, no cancel).
- Do not update the founder's desktop or any of his nodes. Report what is published; the PM handles the updates with him.

## Done when

- The upgrade test result is recorded.
- v1.5.15 is published:
  - as GitHub Latest with all assets;
  - Docker `:latest` and `:1.5.15`;
  - the Android APK;
  - every workflow's result stated.
- It is checked from the public side.
- The records are finalized, and the worktrees, branches and temp files are removed.
- The follow-ups are recorded in one list (`follow-ups.md` in this folder).

## Route

Handoff rule "Release Requested" → `/delivery_engineer`.

- Sent 2026-12-07 with `send_message_to` to `/delivery_engineer` (run `delivery_engineer_92b33494b4ba4d00838f4a46b758a40b`): delivered.
